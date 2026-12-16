// Contas, cortesias e assinaturas (só roda no servidor da Vercel, importado pela rota de API).
//
// Quem pode ver o conteúdo bloqueado (além da senha antiga do PIX):
//   • e-mail na lista de CORTESIAS (painel /admin/)
//   • e-mail com ASSINATURA ativa na Google Play (3 dias grátis + mensal/anual)
//
// Variáveis de ambiente (Vercel):
//   KV_REST_API_URL + KV_REST_API_TOKEN   → banco Upstash Redis (aba Storage da Vercel)
//   GOOGLE_CLIENT_ID (ou NEXT_PUBLIC_…)   → "ID de cliente" do login com Google
//   ADMIN_EMAILS                           → e-mails que podem abrir o painel (separe por vírgula)
//   PLAY_SA_JSON                           → chave da conta de serviço que consulta a Google Play (assinaturas)
//   PLAY_SKUS                              → ids das assinaturas (padrão: assinatura_mensal,assinatura_anual)
import { createHash, createHmac, createSign, timingSafeEqual } from "node:crypto";
import { acessoPix, apagarPixDaConta, listarPix } from "./pix.server";

const EM_PRODUCAO = Boolean(process.env.VERCEL_ENV);
const REDIS_URL = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL ?? "";
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN ?? "";
const CLIENT_ID = process.env.GOOGLE_CLIENT_ID ?? process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";
const PACOTE = process.env.TWA_PACOTE || "online.appmarceneiro.app";
const SKUS = (process.env.PLAY_SKUS ?? "assinatura_mensal,assinatura_anual").split(",").map((s) => s.trim()).filter(Boolean);
const DIAS_SESSAO = 30;

const COOKIE = "adm_conta";
const SEGREDO =
  process.env.SEGREDO && process.env.SEGREDO.length >= 24
    ? process.env.SEGREDO
    : createHash("sha256").update(`conta|${REDIS_TOKEN}|${process.env.PLAY_SA_JSON ?? ""}|${process.env.ADMIN_EMAILS ?? ""}`).digest("hex");

const b64u = (b: Buffer | string) => Buffer.from(b).toString("base64url");
const hmac = (txt: string) => createHmac("sha256", SEGREDO).update(txt).digest();
const igual = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const parse = <T>(s: string | null | undefined): T | null => {
  try {
    return s ? (JSON.parse(s) as T) : null;
  } catch {
    return null;
  }
};

/** A conta só funciona se houver onde guardar os dados (em produção, o Redis é obrigatório). */
export const contaAtiva = () => Boolean(CLIENT_ID) && (Boolean(REDIS_URL && REDIS_TOKEN) || !EM_PRODUCAO);
export const clienteGoogle = () => CLIENT_ID;

// ───────────────────────── armazenamento (Redis REST; na máquina local, memória) ─────────────────────────
// (global: a API e as páginas do servidor são pacotes separados e precisam ver os mesmos dados no teste local)
const mem: Map<string, Map<string, string>> = ((globalThis as { __amcMem?: Map<string, Map<string, string>> }).__amcMem ??= new Map());

async function redis(cmd: (string | number)[]): Promise<unknown> {
  const r = await fetch(REDIS_URL, { method: "POST", headers: { Authorization: `Bearer ${REDIS_TOKEN}`, "Content-Type": "application/json" }, body: JSON.stringify(cmd), cache: "no-store" });
  const j = (await r.json()) as { result?: unknown; error?: string };
  if (!r.ok || j.error) throw new Error(j.error ?? `redis ${r.status}`);
  return j.result;
}
const usaRedis = () => Boolean(REDIS_URL && REDIS_TOKEN);

export async function hget(k: string, f: string): Promise<string | null> {
  if (usaRedis()) return ((await redis(["HGET", k, f])) as string | null) ?? null;
  return mem.get(k)?.get(f) ?? null;
}
export async function hset(k: string, f: string, v: string) {
  if (usaRedis()) await redis(["HSET", k, f, v]);
  else (mem.get(k) ?? mem.set(k, new Map()).get(k)!).set(f, v);
}
/** Grava só se o campo ainda não existir (true = gravou agora). Evita aplicar o mesmo pagamento duas vezes. */
export async function hsetnx(k: string, f: string, v: string): Promise<boolean> {
  if (usaRedis()) return Number(await redis(["HSETNX", k, f, v])) === 1;
  const m = mem.get(k) ?? mem.set(k, new Map()).get(k)!;
  if (m.has(f)) return false;
  m.set(f, v);
  return true;
}
export async function hdel(k: string, f: string) {
  if (usaRedis()) await redis(["HDEL", k, f]);
  else mem.get(k)?.delete(f);
}
export async function hgetall(k: string): Promise<Record<string, string>> {
  if (usaRedis()) {
    const arr = ((await redis(["HGETALL", k])) as string[] | null) ?? [];
    const o: Record<string, string> = {};
    for (let i = 0; i + 1 < arr.length; i += 2) o[arr[i]] = arr[i + 1];
    return o;
  }
  return Object.fromEntries(mem.get(k) ?? []);
}

// ───────────────────────── e-mail ─────────────────────────
/** Minúsculas; no Gmail, pontos e "+etiqueta" não mudam a conta, então são ignorados. */
export function normEmail(e: string): string {
  const s = e.trim().toLowerCase();
  const m = s.match(/^([^@\s]+)@([^@\s]+\.[^@\s]+)$/);
  if (!m) return "";
  let [, local, dominio] = m;
  if (dominio === "gmail.com" || dominio === "googlemail.com") {
    dominio = "gmail.com";
    local = local.split("+")[0].replace(/\./g, "");
  }
  return `${local}@${dominio}`;
}
const admins = () => (process.env.ADMIN_EMAILS ?? "").split(",").map(normEmail).filter(Boolean);
export const ehAdmin = (email: string | null) => Boolean(email) && admins().includes(email!);

// ───────────────────────── sessão (cookie assinado com o e-mail + versão da sessão) ─────────────────────────
// A versão fica no Redis ("sessao": e-mail → número). Subir a versão derruba TODOS os aparelhos daquela conta
// (sair de todos, excluir a conta). Cookies antigos, sem versão, contam como versão 0.
const K_SESSAO = "sessao";
const versoes = new Map<string, { v: number; t: number }>();

async function versaoSessao(email: string): Promise<number> {
  const c = versoes.get(email);
  if (c && Date.now() - c.t < 30e3) return c.v;
  const v = Number((await hget(K_SESSAO, email)) ?? 0) || 0;
  versoes.set(email, { v, t: Date.now() });
  return v;
}

/** Derruba todas as sessões da conta (em no máximo ~30 s nos outros servidores). */
export async function derrubarSessoes(email: string) {
  const v = (await versaoSessao(email)) + 1;
  await hset(K_SESSAO, email, String(v));
  versoes.set(email, { v, t: Date.now() });
}

export async function cookieSessao(email: string): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + 86400 * DIAS_SESSAO;
  const payload = b64u(JSON.stringify({ u: email, e: exp, v: await versaoSessao(email) }));
  return `${COOKIE}=${payload}.${b64u(hmac(payload))}; Path=/; Max-Age=${86400 * DIAS_SESSAO}; HttpOnly; Secure; SameSite=Lax`;
}
export const cookieSairConta = () => `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;

export async function emailDaSessao(req: Request): Promise<string | null> {
  const c = (req.headers.get("cookie") ?? "").split(/;\s*/).find((x) => x.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1) ?? "";
  const [payload, sig] = c.split(".");
  if (!payload || !sig || !igual(b64u(hmac(payload)), sig)) return null;
  const d = parse<{ u: string; e: number; v?: number }>(Buffer.from(payload, "base64url").toString());
  if (!d || !(d.e > Date.now() / 1000) || !d.u) return null;
  try {
    if ((d.v ?? 0) !== (await versaoSessao(d.u))) return null; // sessão derrubada
  } catch {
    // banco fora do ar: vale a assinatura do cookie (não desloga todo mundo por um erro de rede)
  }
  return d.u;
}

// ───────────────────────── login com Google ─────────────────────────
export async function verificarGoogle(credential: string): Promise<string | null> {
  // atalho só para testes na máquina local (nunca existe na Vercel, que sempre define VERCEL_ENV)
  if (!EM_PRODUCAO && process.env.LOGIN_TESTE === "1" && credential.startsWith("teste:")) return normEmail(credential.slice(6)) || null;
  if (!CLIENT_ID || !credential) return null;
  try {
    const r = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`, { cache: "no-store" });
    if (!r.ok) return null;
    const j = (await r.json()) as { aud?: string; email?: string; email_verified?: string | boolean; iss?: string };
    if (j.aud !== CLIENT_ID || !/^(https:\/\/)?accounts\.google\.com$/.test(j.iss ?? "")) return null;
    if (String(j.email_verified) !== "true") return null;
    return normEmail(j.email ?? "") || null;
  } catch {
    return null;
  }
}

// ───────────────────────── Google Play (assinaturas) ─────────────────────────
type ContaServico = { client_email: string; private_key: string; token_uri?: string };
let tokenPlay: { v: string; exp: number } | null = null;

async function acessoPlay(): Promise<string | null> {
  if (tokenPlay && tokenPlay.exp > Date.now() + 60e3) return tokenPlay.v;
  const sa = parse<ContaServico>(process.env.PLAY_SA_JSON?.replace(/^﻿/, "").trim());
  if (!sa?.client_email || !sa.private_key) {
    console.error("[play] PLAY_SA_JSON inválido: não achei client_email/private_key");
    return null;
  }
  const uri = sa.token_uri ?? "https://oauth2.googleapis.com/token";
  const agora = Math.floor(Date.now() / 1000);
  const corpo = `${b64u(JSON.stringify({ alg: "RS256", typ: "JWT" }))}.${b64u(JSON.stringify({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/androidpublisher", aud: uri, iat: agora, exp: agora + 3300 }))}`;
  const assinatura = createSign("RSA-SHA256").update(corpo).sign(sa.private_key).toString("base64url");
  const r = await fetch(uri, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${corpo}.${assinatura}` }) });
  const j = (await r.json()) as { access_token?: string; expires_in?: number; error?: string; error_description?: string };
  if (!j.access_token) {
    console.error(`[play] token recusado (${r.status}): ${j.error ?? ""} ${j.error_description ?? ""}`);
    return null;
  }
  tokenPlay = { v: j.access_token, exp: Date.now() + (j.expires_in ?? 3000) * 1000 };
  return tokenPlay.v;
}

type Compra = { valida: boolean; ate: string; produto: string; reconhecida: boolean };

async function consultarCompra(token: string): Promise<Compra | null> {
  const at = await acessoPlay();
  if (!at) return null;
  const r = await fetch(`https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACOTE}/purchases/subscriptionsv2/tokens/${encodeURIComponent(token)}`, { headers: { Authorization: `Bearer ${at}` }, cache: "no-store" });
  if (!r.ok) {
    console.error(`[play] consulta da compra falhou (${r.status}): ${(await r.text()).slice(0, 400)}`);
    return null;
  }
  const j = (await r.json()) as { subscriptionState?: string; acknowledgementState?: string; lineItems?: { productId?: string; expiryTime?: string }[] };
  const item = j.lineItems?.[0];
  if (!item?.expiryTime || !item.productId) {
    console.error(`[play] compra sem expiryTime/productId, estado ${j.subscriptionState ?? "?"}`);
    return null;
  }
  const ate = item.expiryTime;
  const estado = j.subscriptionState ?? "";
  const valida = estado === "SUBSCRIPTION_STATE_ACTIVE" || estado === "SUBSCRIPTION_STATE_IN_GRACE_PERIOD" || (estado === "SUBSCRIPTION_STATE_CANCELED" && Date.parse(ate) > Date.now());
  return { valida, ate, produto: item.productId, reconhecida: j.acknowledgementState === "ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED" };
}

async function reconhecer(produto: string, token: string) {
  const at = await acessoPlay();
  if (!at) return;
  // a Google devolve o dinheiro depois de 3 dias se a compra não for reconhecida
  await fetch(`https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACOTE}/purchases/subscriptions/${encodeURIComponent(produto)}/tokens/${encodeURIComponent(token)}:acknowledge`, {
    method: "POST",
    headers: { Authorization: `Bearer ${at}`, "Content-Type": "application/json" },
    body: "{}",
  })
    .then(async (r) => {
      if (!r.ok) console.error(`[play] reconhecer falhou (${r.status}): ${(await r.text()).slice(0, 300)}`);
    })
    .catch((e) => console.error("[play] reconhecer erro", e));
}

type Assin = { sku: string; token: string; ate: string; chk: number };
const hashToken = (t: string) => createHash("sha256").update(t).digest("hex").slice(0, 40);

/** Confere a compra na Google e vincula ao e-mail. */
export async function registrarAssinatura(email: string, sku: string, token: string): Promise<{ ok: boolean; erro?: string; ate?: string }> {
  if (!SKUS.includes(sku) || !token || token.length > 600) return { ok: false, erro: "Compra inválida." };
  if (!process.env.PLAY_SA_JSON) return { ok: false, erro: "Cobrança ainda não configurada no servidor." };
  const c = await consultarCompra(token);
  if (!c) return { ok: false, erro: "Não consegui confirmar a compra na Google Play. Tente de novo em instantes." };
  if (!c.valida || c.produto !== sku) return { ok: false, erro: "Esta assinatura não está ativa." };
  const dono = await hget("tok", hashToken(token));
  if (dono && dono !== email) return { ok: false, erro: "Esta assinatura já está vinculada a outra conta." };
  await hset("tok", hashToken(token), email);
  await hset("assin", email, JSON.stringify({ sku, token, ate: c.ate, chk: Date.now() } satisfies Assin));
  if (!c.reconhecida) await reconhecer(c.produto, token);
  cache.delete(email);
  return { ok: true, ate: c.ate };
}

/** Aviso em tempo real da Google Play (RTDN, via Pub/Sub push em /api/play-aviso.php?chave=...).
 *  Reembolso (voidedPurchase) tira o acesso na hora; os outros avisos fazem a assinatura ser conferida de novo.
 *  Devolve o status HTTP: 2xx confirma; 500 faz o Pub/Sub tentar de novo. */
export async function avisoPlay(corpo: string, chave: string): Promise<number> {
  const esperada = process.env.PLAY_RTDN_CHAVE ?? "";
  if (!esperada || !igual(chave, esperada)) return 401;
  const msg = parse<{ message?: { data?: string } }>(corpo);
  const d = parse<{ subscriptionNotification?: { purchaseToken?: string; notificationType?: number }; voidedPurchaseNotification?: { purchaseToken?: string }; testNotification?: unknown }>(
    msg?.message?.data ? Buffer.from(msg.message.data, "base64").toString() : "",
  );
  if (!d) return 400;
  const token = d.voidedPurchaseNotification?.purchaseToken ?? d.subscriptionNotification?.purchaseToken ?? "";
  if (!token) return 204; // aviso de teste ou de outro tipo
  try {
    const email = await hget("tok", hashToken(token));
    const a = email ? parse<Assin>(await hget("assin", email)) : null;
    if (!email || !a || a.token !== token) return 204; // compra que não está ligada a nenhuma conta
    let ate = a.ate;
    if (d.voidedPurchaseNotification) {
      ate = new Date().toISOString(); // reembolso ou estorno: acaba agora
      console.log(`[play] reembolso: acesso retirado de ${hashToken(email).slice(0, 8)}`);
    } else {
      const n = await consultarCompra(token);
      if (!n) return 500; // Google não respondeu: o Pub/Sub manda de novo
      ate = n.valida ? n.ate : new Date(Math.min(Date.parse(n.ate) || Date.now(), Date.now())).toISOString();
    }
    await hset("assin", email, JSON.stringify({ ...a, ate, chk: Date.now() } satisfies Assin));
    cache.delete(email);
    return 200;
  } catch (e) {
    console.error("[play] aviso em tempo real", e);
    return 500;
  }
}

// ───────────────────────── quem tem acesso ─────────────────────────
export type Acesso = { liberado: boolean; motivo?: "cortesia" | "assinatura"; ate?: string | null };
type RegCortesia = { nota?: string; ate?: string | null; criado: string };

const cache = new Map<string, { t: number; v: Acesso }>();

export async function acessoDoEmail(email: string): Promise<Acesso> {
  const c = cache.get(email);
  if (c && Date.now() - c.t < 20e3) return c.v;
  const v = await calcular(email);
  cache.set(email, { t: Date.now(), v });
  return v;
}

async function calcular(email: string): Promise<Acesso> {
  try {
    const cort = parse<RegCortesia>(await hget("cortesia", email));
    if (cort && (!cort.ate || Date.parse(cort.ate) > Date.now())) return { liberado: true, motivo: "cortesia", ate: cort.ate ?? null };

    const a = parse<Assin>(await hget("assin", email));
    if (a) {
      let emDia = Date.parse(a.ate) > Date.now();
      // Pergunta à Google: se venceu (renovou?), no máximo a cada 10 min; se ainda está no prazo, 1 vez por dia,
      // para pegar reembolso ou revogação mesmo sem o aviso em tempo real chegar.
      if (Date.now() - a.chk > (emDia ? 24 * 3600e3 : 10 * 60e3)) {
        const n = await consultarCompra(a.token).catch((e) => (console.error("[play] conferência falhou", e), null));
        if (n) {
          const ate = n.valida ? n.ate : new Date(Math.min(Date.parse(n.ate) || Date.now(), Date.now())).toISOString();
          await hset("assin", email, JSON.stringify({ ...a, ate, chk: Date.now() } satisfies Assin));
          if (n.valida) return { liberado: true, motivo: "assinatura", ate: n.ate };
          emDia = false; // reembolsada, revogada ou vencida: segue para conferir o Pix
        }
        // Google fora do ar: mantém o que já sabia (não tira o acesso de quem pagou por um erro de rede)
      }
      if (emDia) return { liberado: true, motivo: "assinatura", ate: a.ate };
    }

    // Pix pela Stripe (link do WhatsApp): mensal no Pix Automático ou anual
    const pix = await acessoPix(email);
    if (pix.liberado) return { liberado: true, motivo: "assinatura", ate: pix.ate ?? null };
  } catch {
    // banco fora do ar: não libera nada por engano
  }
  return { liberado: false };
}

// ───────────────────────── painel do administrador ─────────────────────────
export type LinhaCortesia = { email: string; nota: string; ate: string | null; criado: string };
export type LinhaAssinante = { email: string; plano: string; ate: string };

export async function listarTudo() {
  const [c, a] = await Promise.all([hgetall("cortesia"), hgetall("assin")]);
  const cortesias: LinhaCortesia[] = Object.entries(c)
    .map(([email, v]) => ({ email, v: parse<RegCortesia>(v) }))
    .filter((x) => x.v)
    .map(({ email, v }) => ({ email, nota: v!.nota ?? "", ate: v!.ate ?? null, criado: v!.criado }))
    .sort((x, y) => y.criado.localeCompare(x.criado));
  const assinantes: LinhaAssinante[] = Object.entries(a)
    .map(([email, v]) => ({ email, v: parse<Assin>(v) }))
    .filter((x) => x.v)
    .map(({ email, v }) => ({ email, plano: v!.sku.includes("anual") ? "Anual" : "Mensal", ate: v!.ate }))
    .concat(await listarPix(hgetall))
    .sort((x, y) => y.ate.localeCompare(x.ate));
  return { cortesias, assinantes };
}

/** Libera cortesia para vários e-mails de uma vez. `dias` vazio = sem data para acabar. */
export async function darCortesia(emails: string[], nota: string, dias: number | null) {
  const validos = [...new Set(emails.map(normEmail).filter(Boolean))].slice(0, 200);
  const ate = dias && dias > 0 ? new Date(Date.now() + dias * 86400e3).toISOString() : null;
  for (const e of validos) {
    await hset("cortesia", e, JSON.stringify({ nota: nota.slice(0, 120), ate, criado: new Date().toISOString() } satisfies RegCortesia));
    cache.delete(e);
  }
  return { liberados: validos.length, ignorados: emails.length - validos.length };
}

export async function removerCortesia(email: string) {
  const e = normEmail(email);
  if (!e) return;
  await hdel("cortesia", e);
  cache.delete(e);
}

/** Exclusão de conta pedida pelo próprio usuário: apaga cortesia, assinatura e o vínculo da compra.
 *  A assinatura na Google Play continua até a pessoa cancelar lá (Pagamentos e assinaturas).
 *  A do Pix Automático é cancelada na Stripe (o banco para de debitar). */
export async function excluirRegistrosDaConta(email: string) {
  const e = normEmail(email);
  if (!e) return;
  await hdel("cortesia", e);
  await hdel("assin", e);
  const toks = await hgetall("tok");
  for (const [h, dono] of Object.entries(toks)) if (dono === e) await hdel("tok", h);
  await apagarPixDaConta(e);
  cache.delete(e);
  await derrubarSessoes(e);
}
