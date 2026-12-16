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
import { adminMdf, adminVitrinesComDenuncias, apagarInforme, apagarLoja, apagarVitrine, cidadesMdf, corrigirInforme, denunciarVitrine, excluirDadosDoEmail, informarPreco, lancamentoAtivo, lerConfig, lerFoto, listarVitrines, limparDenuncias, lojasDaCidade, marcarVitrine, minhaVitrine, resumoMdf, salvarConfig, salvarLoja, salvarVitrine, vitrinePorSlug } from "@/lib/recursos.server";
import { desinscrever, enviarProxima, inscrever, resumoAvisos } from "@/lib/avisos.server";
import { calcular, tipoPorId, valoresPadrao } from "@/lib/configurador";
import { CORES } from "@/lib/configurador-meta";
import { estimateCost } from "@/data/gen/kit";
import { cpfValido, gerarPixAnual, gerarPixMensal, pixConfigurado, pixMensalAtivo, pixPago, webhookStripe } from "@/lib/pix.server";
import { acessoDoEmail, avisoPlay, clienteGoogle, contaAtiva, cookieSairConta, cookieSessao, darCortesia, derrubarSessoes, ehAdmin, emailDaSessao, excluirRegistrosDaConta, listarTudo, normEmail, registrarAssinatura, removerCortesia, verificarGoogle } from "@/lib/conta.server";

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

// Versão da loja: catálogo de projetos e aulas são grátis para todos; o resto é para assinantes.
// Lançamento (tudo liberado): NEXT_PUBLIC_LANCAMENTO=1 ou a chave do painel /admin/.
const LOJA = process.env.NEXT_PUBLIC_LOJA === "1";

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
  const email = (await emailDaSessao(req));
  if (await lancamentoAtivo()) return { liberado: true, motivo: "lancamento", email };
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

const DENUNCIAS_IP = new Map<string, number[]>();
const PIX_IP = new Map<string, number[]>();

async function tratar(req: Request, nome: string) {
  // ── avisos da Stripe (é isto que libera o app sozinho quando o Pix é pago) ──
  if (nome === "pix-webhook.php") {
    if (req.method !== "POST") return new Response(null, { status: 405 });
    const st = await webhookStripe(await req.text(), req.headers.get("stripe-signature") ?? "");
    return new Response(st === 200 ? '{"recebido":true}' : null, { status: st, headers: { "Content-Type": "application/json" } });
  }

  // ── avisos em tempo real da Google Play (reembolso, revogação, cancelamento) ──
  if (nome === "play-aviso.php") {
    if (req.method !== "POST") return new Response(null, { status: 405 });
    const st = await avisoPlay(await req.text(), new URL(req.url).searchParams.get("chave") ?? "");
    return new Response(null, { status: st });
  }

  if (!origemOk(req)) return json({ ok: false, erro: "Origem não autorizada." }, 403);
  const url = new URL(req.url);

  // ── assinatura por Pix (página /assinar, aberta pelo link do WhatsApp, com ou sem login) ──
  if (nome === "pix.php") {
    if (req.method !== "POST") return json({ ok: false, erro: "Método não permitido." }, 405);
    if (!pixConfigurado() || !contaAtiva()) return json({ ok: false, erro: "O pagamento por Pix ainda não está configurado." }, 503);
    const b = await corpo<{ acao: string; id: string; plano: string; email: string; nome: string; cpf: string }>(req);
    if (b.acao === "status") {
      const pago = await pixPago(String(b.id ?? ""));
      return json({ ok: true, pago });
    }
    const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "127.0.0.1";
    const agora = Date.now();
    const lista = (PIX_IP.get(ip) ?? []).filter((t) => agora - t < 3600e3);
    if (lista.length >= 12) return json({ ok: false, erro: "Muitas tentativas seguidas. Tente de novo daqui a pouco." }, 429);
    PIX_IP.set(ip, [...lista, agora]);

    // quem é: a conta logada neste navegador ou o e-mail digitado (o mesmo da conta Google do app)
    const logado = (await emailDaSessao(req));
    const email = logado ?? normEmail(String(b.email ?? ""));
    if (!email) return json({ ok: false, erro: "Digite o e-mail da conta Google que você usa no App do Marceneiro." }, 400);
    const cpf = String(b.cpf ?? "").replace(/\D/g, "");
    if (!cpfValido(cpf)) return json({ ok: false, erro: "Confira o CPF: o banco pede o CPF de quem paga o Pix." }, 400);
    const nomePagador = String(b.nome ?? "").trim().slice(0, 100);
    if (nomePagador.length < 3) return json({ ok: false, erro: "Digite o nome de quem vai pagar." }, 400);
    // "já tem o plano" só aparece para a própria conta logada; para um e-mail digitado, a resposta não pode
    // contar se aquela pessoa é assinante (senão qualquer um descobre quem assina).
    const acesso = await acessoDoEmail(email);
    if (acesso.liberado && logado) return json({ ok: false, ja_tem: true, erro: "Essa conta já tem o plano ativo. É só abrir o app." }, 409);
    if (acesso.liberado && b.plano !== "anual" && (await pixMensalAtivo(email))) {
      // não abre uma 2ª assinatura mensal (cobraria duas vezes); a resposta é a mesma de uma falha comum
      return json({ ok: false, erro: "Não consegui gerar o Pix agora. Tente de novo em instantes." }, 500);
    }
    try {
      const pedido = { email, nome: nomePagador, cpf, ip, navegador: (req.headers.get("user-agent") ?? "App do Marceneiro").slice(0, 300) };
      const pix = b.plano === "anual" ? await gerarPixAnual(pedido) : await gerarPixMensal(pedido);
      return json({ ok: true, ...pix });
    } catch (e) {
      console.error("[pix] gerar", e, (e as { stripe?: unknown }).stripe);
      const msg = String((e as Error).message ?? "");
      if (/pix/i.test(msg) && /(not|activated|enabled|available)/i.test(msg)) return json({ ok: false, erro: "O Pix ainda não está ativado na conta de pagamento." }, 500);
      return json({ ok: false, erro: "Não consegui gerar o Pix agora. Tente de novo em instantes." }, 500);
    }
  }

  // ── Sob medida: o cálculo das peças só sai daqui, e completo só para quem tem o app liberado ──
  if (nome === "sob-medida.php") {
    if (req.method !== "POST") return json({ ok: false }, 405);
    const b = await corpo<{ tipo: string; v: Record<string, number | string | boolean>; cx: string; fr: string }>(req);
    const tipo = tipoPorId(String(b.tipo ?? ""));
    if (!tipo) return json({ ok: false, erro: "Móvel não encontrado." }, 400);
    const cor = (c: unknown, padrao: string) => (CORES.some((x) => x.look === c) ? String(c) : padrao);
    const cx = cor(b.cx, tipo.coresPadrao[0]);
    const fr = cor(b.fr, tipo.coresPadrao[1]);
    const completo = LOJA ? await liberado(req) : tipo.livre || (await liberado(req));
    // sem acesso: só a prévia 3D do modelo padrão (sem lista de corte, ferragens nem custo)
    const r = calcular(tipo, completo && b.v && typeof b.v === "object" ? b.v : valoresPadrao(tipo), cx, fr);
    const base = { completo, parts: r.parts, materials: r.materials.map((m) => ({ key: m.key, look: m.look })), dims: r.dims };
    if (!completo) return json({ ...base, avisos: [], cut: [], hardware: [], grupos: [], custo: 0 });
    return json({ ...base, avisos: r.avisos, cut: r.cut, hardware: r.hardware, grupos: r.grupos, custo: estimateCost(r.materials, r.cut, 0)[1] });
  }

  if (nome === "status.php") {
    const s = await situacao(req);
    return json({ ...s, loja: LOJA, conta: contaAtiva(), clienteGoogle: contaAtiva() ? clienteGoogle() : "", admin: ehAdmin(s.email) });
  }

  // ── configurações públicas (aviso, lançamento, mensagens prontas) ──
  if (nome === "config.php") {
    const c = await lerConfig();
    return json({ aviso: c.aviso, lancamento: await lancamentoAtivo(), mensagens: c.mensagens, produtosMdf: c.produtosMdf });
  }

  // ── fotos da vitrine (públicas; o id é aleatório e nunca muda) ──
  if (nome === "foto.php") {
    const f = await lerFoto(url.searchParams.get("id") ?? "");
    if (!f) return new Response(null, { status: 404 });
    return new Response(new Uint8Array(f.dados), { headers: { "Content-Type": f.tipo, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
  }

  // ── vitrine do marceneiro ──
  if (nome === "vitrine.php") {
    if (req.method === "GET") {
      if (url.searchParams.get("lista")) return json({ ok: true, vitrines: await listarVitrines({ uf: url.searchParams.get("uf") ?? "", cidade: url.searchParams.get("cidade") ?? "" }) });
      if (url.searchParams.get("minha")) {
        const email = (await emailDaSessao(req));
        if (!email) return json({ ok: false, erro: "Entre com sua conta Google." }, 401);
        const v = await minhaVitrine(email);
        return json({ ok: true, vitrine: v ? { ...v, email: undefined } : null });
      }
      const v = await vitrinePorSlug(url.searchParams.get("m") ?? "");
      return v ? json({ ok: true, vitrine: v }) : json({ ok: false, erro: "Vitrine não encontrada." }, 404);
    }
    const s = await situacao(req);
    if (!s.email) return json({ ok: false, erro: "Entre com sua conta Google para publicar a vitrine." }, 401);
    if (!s.liberado) return json({ ok: false, erro: "A vitrine é para assinantes do App do Marceneiro." }, 403);
    const b = await corpo<Record<string, unknown> & { aceite: boolean }>(req);
    if (b.aceite !== true) return json({ ok: false, erro: "Para publicar, aceite as regras da vitrine." }, 400);
    const r = await salvarVitrine(s.email, b as Parameters<typeof salvarVitrine>[1]);
    return json(r, r.ok ? 200 : 400);
  }

  // ── preço do MDF ──
  if (nome === "mdf.php") {
    const acao = url.searchParams.get("acao") ?? "";
    const uf = url.searchParams.get("uf") ?? "";
    const cidade = url.searchParams.get("cidade") ?? "";
    if (req.method === "GET" && acao === "cidades") return json({ ok: true, cidades: await cidadesMdf() });
    if (req.method === "GET" && acao === "lojas") return json({ ok: true, lojas: await lojasDaCidade(uf, cidade) });
    if (req.method === "GET" && acao === "resumo") {
      if (!(await liberado(req))) return json({ ok: false, erro: "O preço do MDF da sua cidade é para assinantes." }, 403);
      return json({ ok: true, ...(await resumoMdf(uf, cidade)) });
    }
    if (req.method === "POST") {
      const email = (await emailDaSessao(req));
      if (!email) return json({ ok: false, erro: "Entre com sua conta Google para informar preços." }, 401);
      const r = await informarPreco(email, await corpo(req));
      return json(r, r.ok ? 200 : 400);
    }
    return json({ ok: false, erro: "Pedido inválido." }, 400);
  }
  // ── denunciar uma vitrine (qualquer visitante) ──
  if (nome === "denunciar.php") {
    if (req.method !== "POST") return json({ ok: false, erro: "Método não permitido." }, 405);
    const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "?";
    const agora = Date.now();
    const lista = (DENUNCIAS_IP.get(ip) ?? []).filter((t) => agora - t < 3600e3);
    if (lista.length >= 10) return json({ ok: false, erro: "Muitas denúncias seguidas. Tente mais tarde." }, 429);
    DENUNCIAS_IP.set(ip, [...lista, agora]);
    const b = await corpo<{ slug: string; motivo: string; detalhe: string }>(req);
    const r = await denunciarVitrine(String(b.slug ?? ""), String(b.motivo ?? ""), String(b.detalhe ?? ""));
    return json(r, r.ok ? 200 : 400);
  }

  // ── excluir a própria conta (exigência da Google Play) ──
  if (nome === "excluir-conta.php") {
    if (req.method !== "POST") return json({ ok: false, erro: "Método não permitido." }, 405);
    const email = (await emailDaSessao(req));
    if (!email) return json({ ok: false, erro: "Entre com sua conta Google para excluir a conta." }, 401);
    const { confirmar } = await corpo<{ confirmar: string }>(req);
    if (confirmar !== "EXCLUIR") return json({ ok: false, erro: "Confirme a exclusão." }, 400);
    await excluirDadosDoEmail(email);
    await excluirRegistrosDaConta(email);
    return json({ ok: true }, 200, [cookie("", 0), cookieSairConta()]);
  }

  if (nome === "sair.php") return json({ ok: true }, 200, [cookie("", 0), cookieSairConta()]);

  // ── sair de todos os aparelhos (derruba as sessões da conta em todo lugar) ──
  if (nome === "sair-todos.php") {
    if (req.method !== "POST") return json({ ok: false, erro: "Método não permitido." }, 405);
    const email = await emailDaSessao(req);
    if (!email) return json({ ok: false, erro: "Entre com sua conta Google." }, 401);
    await derrubarSessoes(email);
    return json({ ok: true }, 200, [cookie("", 0), cookieSairConta()]);
  }

  // ── conta (login com Google) ──
  if (nome === "entrar.php") {
    if (req.method !== "POST") return json({ ok: false, erro: "Método não permitido." }, 405);
    if (!contaAtiva()) return json({ ok: false, erro: "Login ainda não está configurado neste servidor." }, 503);
    const { credential } = await corpo<{ credential: string }>(req);
    const email = await verificarGoogle(String(credential ?? ""));
    if (!email) return json({ ok: false, erro: "Não consegui confirmar sua conta Google. Tente de novo." }, 401);
    const cabecalhos = [await cookieSessao(email)];
    const a = await acessoDoEmail(email);
    return json({ ok: true, email, liberado: (await lancamentoAtivo()) || a.liberado, motivo: a.motivo, ate: a.ate ?? null, admin: ehAdmin(email) }, 200, cabecalhos);
  }

  // ── assinatura da Google Play ──
  if (nome === "assinar.php") {
    if (req.method !== "POST") return json({ ok: false, erro: "Método não permitido." }, 405);
    const email = (await emailDaSessao(req));
    if (!email || !contaAtiva()) return json({ ok: false, erro: "Entre com sua conta Google antes de assinar." }, 401);
    const { sku, token } = await corpo<{ sku: string; token: string }>(req);
    const r = await registrarAssinatura(email, String(sku ?? ""), String(token ?? ""));
    return json(r, r.ok ? 200 : 400);
  }

  // ── painel do administrador ──
  // notificações no celular: inscrever/desinscrever (o próprio aparelho) e disparo automático (cron da Vercel)
  if (nome === "avisos.php") {
    if (req.method !== "POST") return json({ ok: false }, 405);
    if (!origemOk(req)) return json({ ok: false }, 403);
    const b = await corpo<{ acao: string; inscricao: unknown; endpoint: string }>(req);
    if (b.acao === "sair") {
      await desinscrever(b.endpoint);
      return json({ ok: true });
    }
    return json({ ok: await inscrever(b.inscricao) });
  }
  if (nome === "avisos-cron.php") {
    const cron = process.env.CRON_SECRET ?? "";
    if (!cron || req.headers.get("authorization") !== `Bearer ${cron}`) return json({ ok: false }, 401);
    return json(await enviarProxima());
  }

  if (nome === "admin.php") {
    if (req.method !== "POST") return json({ ok: false, erro: "Método não permitido." }, 405);
    const email = (await emailDaSessao(req));
    if (!ehAdmin(email)) return json({ ok: false, erro: "Sem permissão." }, 403);
    const b = await corpo<{ acao: string; emails: string; email: string; nota: string; dias: number | string; config: object; id: string; preco: number; loja: object; slug: string; oculta: boolean; destaque: boolean }>(req);
    if (b.acao === "config") return json({ ok: true, config: await lerConfig() });
    if (b.acao === "avisos") return json({ ok: true, ...(await resumoAvisos()) });
    if (b.acao === "avisos-enviar") return json({ ...(await enviarProxima()), ...(await resumoAvisos()) });
    if (b.acao === "config-salvar") return json({ ok: true, config: await salvarConfig((b.config ?? {}) as object) });
    if (b.acao === "mdf") return json({ ok: true, ...(await adminMdf()) });
    if (b.acao === "mdf-apagar") {
      await apagarInforme(String(b.id ?? ""));
      return json({ ok: true, ...(await adminMdf()) });
    }
    if (b.acao === "mdf-corrigir") {
      await corrigirInforme(String(b.id ?? ""), Number(b.preco));
      return json({ ok: true, ...(await adminMdf()) });
    }
    if (b.acao === "loja-salvar") {
      const r = await salvarLoja((b.loja ?? {}) as object);
      return json({ ...r, ...(await adminMdf()) }, r.ok ? 200 : 400);
    }
    if (b.acao === "loja-apagar") {
      await apagarLoja(String(b.id ?? ""));
      return json({ ok: true, ...(await adminMdf()) });
    }
    if (b.acao === "vitrines") return json({ ok: true, vitrines: await adminVitrinesComDenuncias() });
    if (b.acao === "vitrine-marcar" || b.acao === "vitrine-apagar" || b.acao === "denuncias-limpar") {
      if (b.acao === "vitrine-apagar") {
        await apagarVitrine(String(b.slug ?? ""));
        await limparDenuncias(String(b.slug ?? ""));
      } else if (b.acao === "denuncias-limpar") await limparDenuncias(String(b.slug ?? ""));
      else await marcarVitrine(String(b.slug ?? ""), { oculta: b.oculta, destaque: b.destaque });
      return json({ ok: true, vitrines: await adminVitrinesComDenuncias() });
    }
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
    // na loja, projetos e aulas são grátis
    if (!(LOJA && tipo !== "video") && !(await liberado(req))) return json({ erro: "Conteúdo bloqueado." }, 401);
    const f = join(DADOS, tipo, `${id}.json`);
    if (!existsSync(f)) return json({ erro: "Não encontrado." }, 404);
    return new Response(readFileSync(f), { headers: { ...HEAD, "Content-Type": "application/json; charset=utf-8" } });
  }

  if (nome === "arquivo.php") {
    const tipo = url.searchParams.get("tipo") ?? "";
    const id = url.searchParams.get("id") ?? "";
    const v = url.searchParams.get("v") ?? "";
    if (!idOk(id) || !["pdf", "render"].includes(tipo) || (tipo === "render" && !["explodida", "vistas"].includes(v))) return new Response(null, { status: 400 });
    if (!LOJA && !(await liberado(req))) return new Response("Conteúdo bloqueado. Entre na sua conta ou digite a senha de desbloqueio no app.", { status: 401, headers: { ...HEAD, "Content-Type": "text/plain; charset=utf-8" } });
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
