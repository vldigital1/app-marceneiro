// API de desbloqueio para a VERCEL (mesma lógica de server/api/*.php da Hostinger).
// Só entra no build quando VERCEL=1 (ver pageExtensions em next.config.ts).
// Configuração por variáveis de ambiente no painel da Vercel:
//   SENHAS (ou SENHA) → senha(s) de desbloqueio, separadas por vírgula
//   SEGREDO (opcional) → texto aleatório longo (24+ caracteres) que assina o cookie
//   DIAS     → validade do desbloqueio em dias (padrão 365)
// Contas (login Google, cortesias e assinaturas): ver src/lib/conta.server.ts
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { acessoDoEmail, clienteGoogle, contaAtiva, cookieSairConta, cookieSessao, darCortesia, ehAdmin, emailDaSessao, listarTudo, registrarAssinatura, removerCortesia, verificarGoogle } from "@/lib/conta.server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const COOKIE = "adm_acesso";
const DADOS = join(process.cwd(), "dados-protegidos");
// SENHAS (ou SENHA): senha(s) de desbloqueio, separadas por vírgula.
const SENHAS = (process.env.SENHAS ?? process.env.SENHA ?? "").split(",").map((s) => s.trim()).filter(Boolean);
// SEGREDO é opcional: sem ele, a chave de assinatura é derivada da própria senha (que é secreta).
// Quem não tem a senha não consegue forjar o acesso; trocar a senha invalida os acessos antigos.
const SEGREDO =
  process.env.SEGREDO && process.env.SEGREDO.length >= 24
    ? process.env.SEGREDO
    : SENHAS.length
      ? createHash("sha256").update(`app-do-marceneiro|${SENHAS.join(",")}`).digest("hex")
      : "";
const DIAS = Math.max(1, Number(process.env.DIAS ?? 365) || 365);
const DOMINIOS = (process.env.NEXT_PUBLIC_DOMINIOS ?? "").split(",").map((d) => d.trim().toLowerCase()).filter(Boolean);
const tentativas = new Map<string, { n: number; t: number }>();

const b64u = (b: Buffer | string) => Buffer.from(b).toString("base64url");
const hmac = (txt: string) => createHmac("sha256", SEGREDO).update(txt);
const igual = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const marca = (s: string) => hmac(s.toUpperCase()).digest("hex").slice(0, 20);
const idOk = (s: string) => /^[a-z0-9][a-z0-9-]{0,120}$/.test(s);

const HEAD = { "Cache-Control": "no-store, private", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex, nofollow" };
const json = (dados: unknown, status = 200, cookies: string[] = []) => {
  const h = new Headers({ ...HEAD, "Content-Type": "application/json; charset=utf-8" });
  cookies.forEach((c) => h.append("Set-Cookie", c));
  return new Response(JSON.stringify(dados), { status, headers: h });
};

function cookie(valor: string, maxAge: number) {
  return `${COOKIE}=${valor}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
}

// Lançamento na loja: tudo aberto para todos (NEXT_PUBLIC_LOJA=1 + NEXT_PUBLIC_LANCAMENTO=1)
const LANCAMENTO = process.env.NEXT_PUBLIC_LOJA === "1" && process.env.NEXT_PUBLIC_LANCAMENTO === "1";

/** Desbloqueio pela senha antiga (PIX). */
function porSenha(req: Request) {
  if (!SEGREDO || !SENHAS.length) return false;
  const c = (req.headers.get("cookie") ?? "").split(/;\s*/).find((x) => x.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1) ?? "";
  const [payload, sig] = c.split(".");
  if (!payload || !sig || !igual(b64u(hmac(payload).digest()), sig)) return false;
  try {
    const d = JSON.parse(Buffer.from(payload, "base64url").toString()) as { m: string; e: number };
    return d.e > Date.now() / 1000 && SENHAS.some((s) => igual(marca(s), String(d.m)));
  } catch {
    return false;
  }
}

type Situacao = { liberado: boolean; motivo?: "lancamento" | "senha" | "cortesia" | "assinatura"; ate?: string | null; email: string | null };

async function situacao(req: Request): Promise<Situacao> {
  const email = emailDaSessao(req);
  if (LANCAMENTO) return { liberado: true, motivo: "lancamento", email };
  if (porSenha(req)) return { liberado: true, motivo: "senha", email };
  if (email && contaAtiva()) {
    const a = await acessoDoEmail(email);
    if (a.liberado) return { liberado: true, motivo: a.motivo, ate: a.ate, email };
  }
  return { liberado: false, email };
}

const liberado = async (req: Request) => (await situacao(req)).liberado;

function origemOk(req: Request) {
  const h = req.headers.get("origin") ?? req.headers.get("referer");
  if (!h || !DOMINIOS.length) return true;
  try {
    return DOMINIOS.includes(new URL(h).hostname.toLowerCase());
  } catch {
    return false;
  }
}

async function corpo<T>(req: Request): Promise<Partial<T>> {
  try {
    return (await req.json()) as Partial<T>;
  } catch {
    return {};
  }
}

async function tratar(req: Request, nome: string) {
  if (!origemOk(req)) return json({ ok: false, erro: "Origem não autorizada." }, 403);
  const url = new URL(req.url);

  if (nome === "status.php") {
    const s = await situacao(req);
    return json({ ...s, conta: contaAtiva(), clienteGoogle: contaAtiva() ? clienteGoogle() : "", admin: ehAdmin(s.email) });
  }
  if (nome === "sair.php") return json({ ok: true }, 200, [cookie("", 0), cookieSairConta()]);

  // ── conta (login com Google) ──
  if (nome === "entrar.php") {
    if (req.method !== "POST") return json({ ok: false, erro: "Método não permitido." }, 405);
    if (!contaAtiva()) return json({ ok: false, erro: "Login ainda não está configurado neste servidor." }, 503);
    const { credential } = await corpo<{ credential: string }>(req);
    const email = await verificarGoogle(String(credential ?? ""));
    if (!email) return json({ ok: false, erro: "Não consegui confirmar sua conta Google. Tente de novo." }, 401);
    const cabecalhos = [cookieSessao(email)];
    const a = await acessoDoEmail(email);
    return json({ ok: true, email, liberado: LANCAMENTO || a.liberado, motivo: a.motivo, ate: a.ate ?? null, admin: ehAdmin(email) }, 200, cabecalhos);
  }

  // ── assinatura da Google Play ──
  if (nome === "assinar.php") {
    if (req.method !== "POST") return json({ ok: false, erro: "Método não permitido." }, 405);
    const email = emailDaSessao(req);
    if (!email || !contaAtiva()) return json({ ok: false, erro: "Entre com sua conta Google antes de assinar." }, 401);
    const { sku, token } = await corpo<{ sku: string; token: string }>(req);
    const r = await registrarAssinatura(email, String(sku ?? ""), String(token ?? ""));
    return json(r, r.ok ? 200 : 400);
  }

  // ── painel do administrador ──
  if (nome === "admin.php") {
    if (req.method !== "POST") return json({ ok: false, erro: "Método não permitido." }, 405);
    const email = emailDaSessao(req);
    if (!ehAdmin(email)) return json({ ok: false, erro: "Sem permissão." }, 403);
    const b = await corpo<{ acao: string; emails: string; email: string; nota: string; dias: number | string }>(req);
    if (b.acao === "dar") {
      const lista = String(b.emails ?? "").split(/[\s,;]+/).filter(Boolean);
      const dias = Number(b.dias);
      const r = await darCortesia(lista, String(b.nota ?? ""), Number.isFinite(dias) && dias > 0 ? Math.min(dias, 3650) : null);
      return json({ ok: true, ...r, ...(await listarTudo()) });
    }
    if (b.acao === "remover") await removerCortesia(String(b.email ?? ""));
    return json({ ok: true, ...(await listarTudo()) });
  }

  if (nome === "desbloquear.php") {
    if (req.method !== "POST") return json({ ok: false, erro: "Método não permitido." }, 405);
    if (!SEGREDO || !SENHAS.length) return json({ ok: false, erro: "Servidor sem senha configurada." }, 500);
    const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "?";
    const t = tentativas.get(ip);
    if (t && t.n >= 8 && Date.now() - t.t < 900e3) return json({ ok: false, erro: "Muitas tentativas. Aguarde 15 minutos e tente de novo." }, 429);
    let senha = "";
    try {
      senha = String(((await req.json()) as { senha?: string }).senha ?? "").trim().toUpperCase();
    } catch {}
    const ok = SENHAS.find((s) => senha && igual(s.toUpperCase(), senha));
    if (!ok) {
      const cur = t && Date.now() - t.t < 900e3 ? t : { n: 0, t: Date.now() };
      tentativas.set(ip, { n: cur.n + 1, t: cur.t });
      await new Promise((r) => setTimeout(r, 600));
      return json({ ok: false, erro: "Senha incorreta. Confira a senha que chegou no WhatsApp." }, 401);
    }
    tentativas.delete(ip);
    const exp = Math.floor(Date.now() / 1000) + 86400 * DIAS;
    const payload = b64u(JSON.stringify({ m: marca(ok), e: exp }));
    return json({ ok: true }, 200, [cookie(`${payload}.${b64u(hmac(payload).digest())}`, 86400 * DIAS)]);
  }

  if (nome === "conteudo.php") {
    const tipo = url.searchParams.get("tipo") ?? "";
    const id = url.searchParams.get("id") ?? "";
    if (!["projeto", "aula", "video"].includes(tipo) || !idOk(id)) return json({ erro: "Pedido inválido." }, 400);
    if (!(await liberado(req))) return json({ erro: "Conteúdo bloqueado." }, 401);
    const f = join(DADOS, tipo, `${id}.json`);
    if (!existsSync(f)) return json({ erro: "Não encontrado." }, 404);
    return new Response(readFileSync(f), { headers: { ...HEAD, "Content-Type": "application/json; charset=utf-8" } });
  }

  if (nome === "arquivo.php") {
    const tipo = url.searchParams.get("tipo") ?? "";
    const id = url.searchParams.get("id") ?? "";
    const v = url.searchParams.get("v") ?? "";
    if (!idOk(id) || !["pdf", "render"].includes(tipo) || (tipo === "render" && !["explodida", "vistas"].includes(v))) return new Response(null, { status: 400 });
    if (!(await liberado(req))) return new Response("Conteúdo bloqueado. Entre na sua conta ou digite a senha de desbloqueio no app.", { status: 401, headers: { ...HEAD, "Content-Type": "text/plain; charset=utf-8" } });
    const f = tipo === "pdf" ? join(DADOS, "pdf", `${id}.pdf`) : join(DADOS, "render", id, `${v}.svg`);
    if (!existsSync(f)) return new Response(null, { status: 404 });
    return new Response(readFileSync(f), {
      headers: { ...HEAD, "Content-Type": tipo === "pdf" ? "application/pdf" : "image/svg+xml", ...(tipo === "pdf" ? { "Content-Disposition": `attachment; filename="${id}.pdf"` } : {}) },
    });
  }

  return new Response(null, { status: 404 });
}

type Ctx = { params: Promise<{ nome: string }> };
export async function GET(req: Request, ctx: Ctx) {
  return tratar(req, (await ctx.params).nome);
}
export async function POST(req: Request, ctx: Ctx) {
  return tratar(req, (await ctx.params).nome);
}
