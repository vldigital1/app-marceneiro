// Assinatura por Pix (Stripe), para quem chega pelo link do WhatsApp (loja.appmarceneiro.online/assinar).
// Só roda no servidor da Vercel (importado pela rota de API). Mesma arquitetura do Neolingo, trocando o
// Supabase pelo que este app já usa: Redis (Upstash) e a conta identificada pelo e-mail do Google.
//
//   • Mensal: R$ 9,90 no Pix Automático. O 1º Pix paga o mês e autoriza o débito no banco (teto de R$ 20/mês);
//     depois a Stripe cobra sozinha todo mês. Se o débito falhar, vira past_due → canceled e o app bloqueia.
//   • Anual: pagamento único de R$ 19,90 por Pix, 365 dias de acesso, sem renovação automática.
//
// Quem libera o app é o webhook (/api/pix-webhook.php). A página também confere o pagamento a cada 4 s
// (/api/pix.php, acao "status"), e essa conferência, feita direto na Stripe, também libera, para não depender
// só do aviso chegar.
//
// Variáveis de ambiente (Vercel → projeto da loja → Settings → Environment Variables), nunca no código:
//   STRIPE_SECRET_KEY        sk_test_... (teste) ou sk_live_... (real)
//   STRIPE_WEBHOOK_SECRET    whsec_... do endpoint do webhook
//   STRIPE_PRODUTO           prod_... do produto "Marceneiro PRO" (para a assinatura mensal)
//   PRECO_CENTAVOS           opcional, padrão 990 (R$ 9,90 por mês)
//   PRECO_ANUAL_CENTAVOS     opcional, padrão 1990 (R$ 19,90 por ano)
//
// No Redis:
//   pix_mensal  e-mail → { status, sub, customer, ate, cancela, at }   (uma linha por pessoa)
//   pix_anual   e-mail → { ate, pi, at }
//   pix_pi      id do pagamento anual → e-mail                        (não aplica o mesmo Pix duas vezes)
//   stripe_cli  e-mail → id do cliente na Stripe
import { createHmac, timingSafeEqual } from "node:crypto";
import { hdel, hget, hgetall, hset, hsetnx, normEmail } from "./conta.server";

const VERSAO_PIX = "2026-04-22.dahlia"; // o Pix Automático só existe nesta versão da API
const APP = "marceneiro"; // marca no metadata: a conta da Stripe pode ter outros produtos (ex.: Neolingo)
import { NOME_PLANO } from "./plano";
const COM_PLANO = ["active", "trialing", "past_due"];

export const precoMensal = () => Math.max(100, Number(process.env.PRECO_CENTAVOS) || 990);
export const precoAnual = () => Math.max(100, Number(process.env.PRECO_ANUAL_CENTAVOS) || 1990);
export const pixConfigurado = () => Boolean(process.env.STRIPE_SECRET_KEY);

const parse = <T>(s: string | null | undefined): T | null => {
  try {
    return s ? (JSON.parse(s) as T) : null;
  } catch {
    return null;
  }
};

// ───────────────────────── API da Stripe (form-urlencoded, sem biblioteca) ─────────────────────────
// { a: { b: [1] } } → a[b][0]=1
function formulario(obj: Record<string, unknown>, prefixo = "", out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const chave = prefixo ? `${prefixo}[${k}]` : k;
    if (Array.isArray(v)) v.forEach((x, i) => (typeof x === "object" && x ? formulario(x as Record<string, unknown>, `${chave}[${i}]`, out) : out.append(`${chave}[${i}]`, String(x))));
    else if (typeof v === "object") formulario(v as Record<string, unknown>, chave, out);
    else out.append(chave, String(v));
  }
  return out;
}

type Obj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

async function stripe(caminho: string, metodo: "GET" | "POST" | "DELETE", corpo?: Record<string, unknown>): Promise<Obj> {
  const r = await fetch(`https://api.stripe.com/v1${caminho}`, {
    method: metodo,
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "Stripe-Version": VERSAO_PIX,
    },
    body: corpo ? formulario(corpo) : undefined,
    cache: "no-store",
  });
  const d = (await r.json()) as Obj;
  if (!r.ok) throw Object.assign(new Error(d?.error?.message || `stripe ${r.status}`), { stripe: d?.error });
  return d;
}

// ───────────────────────── validações ─────────────────────────
/** CPF com os dígitos verificadores certos. */
export function cpfValido(v: string) {
  const c = v.replace(/\D/g, "");
  if (c.length !== 11 || /^(\d)\1{10}$/.test(c)) return false;
  const dv = (n: number) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += Number(c[i]) * (n + 1 - i);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return dv(9) === Number(c[9]) && dv(10) === Number(c[10]);
}

// ───────────────────────── estado salvo ─────────────────────────
type Mensal = { status: string; sub: string; customer: string; ate: string | null; cancela: boolean; at: string };
type Anual = { ate: string; pi: string; at: string };

/** Acesso pelo Pix (mensal no Pix Automático ou anual pago). Usado por acessoDoEmail. */
export async function acessoPix(email: string): Promise<{ liberado: boolean; ate?: string | null }> {
  const an = parse<Anual>(await hget("pix_anual", email));
  if (an && Date.parse(an.ate) > Date.now()) return { liberado: true, ate: an.ate };
  const m = parse<Mensal>(await hget("pix_mensal", email));
  if (m && COM_PLANO.includes(m.status)) return { liberado: true, ate: m.ate };
  return { liberado: false };
}

/** Já tem uma assinatura mensal por Pix valendo (para não abrir outra e cobrar duas vezes). */
export async function pixMensalAtivo(email: string): Promise<boolean> {
  const m = parse<Mensal>(await hget("pix_mensal", email));
  return Boolean(m && COM_PLANO.includes(m.status));
}

const data = (s?: number | null) => (s ? new Date(s * 1000).toISOString() : null);

/** Salva o estado da assinatura mensal (só as do App do Marceneiro). Devolve o e-mail se for nossa. */
async function guardarAssinatura(sub: Obj): Promise<string | null> {
  if (sub?.metadata?.app !== APP) return null; // assinatura de outro produto da conta
  const email = normEmail(String(sub.metadata?.email ?? ""));
  if (!email) {
    console.warn(`[pix] assinatura ${sub.id} sem e-mail no metadata; ignorada`);
    return null;
  }
  const item = sub.items?.data?.[0];
  const fim = item?.current_period_end ?? sub.current_period_end ?? null; // nas versões novas o fim do período fica no item
  const linha: Mensal = {
    status: String(sub.status),
    sub: String(sub.id),
    customer: typeof sub.customer === "string" ? sub.customer : String(sub.customer?.id ?? ""),
    ate: data(fim),
    cancela: Boolean(sub.cancel_at_period_end || sub.cancel_at),
    at: new Date().toISOString(),
  };
  // uma assinatura antiga (ex.: tentativa cancelada) não pode apagar a que está valendo
  const atual = parse<Mensal>(await hget("pix_mensal", email));
  if (atual && atual.sub !== linha.sub && COM_PLANO.includes(atual.status) && !COM_PLANO.includes(linha.status)) return email;
  await hset("pix_mensal", email, JSON.stringify(linha));
  return email;
}

/** Aplica um pagamento anual pago (uma vez só por pagamento). Devolve o e-mail se for nosso. */
async function guardarAnual(pi: Obj): Promise<string | null> {
  if (pi?.metadata?.app !== APP || pi.metadata?.plano !== "anual" || pi.status !== "succeeded") return null;
  const email = normEmail(String(pi.metadata?.email ?? ""));
  if (!email) return null;
  if (!(await hsetnx("pix_pi", String(pi.id), email))) return email; // já aplicado
  const atual = parse<Anual>(await hget("pix_anual", email));
  const base = Math.max(Date.now(), atual ? Date.parse(atual.ate) || 0 : 0); // pagou antes de vencer: soma
  const ate = new Date(base + 365 * 86400e3).toISOString();
  await hset("pix_anual", email, JSON.stringify({ ate, pi: String(pi.id), at: new Date().toISOString() } satisfies Anual));
  return email;
}

// ───────────────────────── gerar o Pix ─────────────────────────
type Pedido = { email: string; nome: string; cpf: string; ip: string; navegador: string };
export type Pix = { id: string; copia_e_cola: string; imagem: string | null; expira_em: number | null; valor: number; email: string };

const qrDe = (pi: Obj) => {
  const q = pi?.next_action?.pix_display_qr_code ?? {};
  return { copia_e_cola: (q.data as string) || "", imagem: (q.image_url_png as string) || null, expira_em: (q.expires_at as number) || null };
};

async function clienteStripe(email: string, nome: string): Promise<string> {
  const salvo = await hget("stripe_cli", email);
  if (salvo) return salvo;
  const c = await stripe("/customers", "POST", { email, name: nome || undefined, metadata: { user_id: email, app: APP } });
  await hset("stripe_cli", email, String(c.id));
  return String(c.id);
}

/** Mensal: cria a assinatura com Pix Automático e devolve o QR do 1º pagamento. */
export async function gerarPixMensal(p: Pedido): Promise<Pix> {
  const produto = process.env.STRIPE_PRODUTO;
  if (!produto) throw new Error("STRIPE_PRODUTO não configurado");
  const customer = await clienteStripe(p.email, p.nome);

  // tentativa anterior que não foi paga: cancela para não ficar duas assinaturas abertas
  const abertas = await stripe(`/subscriptions?customer=${customer}&status=incomplete&limit=10`, "GET").catch(() => null);
  for (const s of abertas?.data ?? []) if (s.metadata?.app === APP) await stripe(`/subscriptions/${s.id}`, "DELETE").catch(() => null);

  const centavos = precoMensal();
  const teto = Math.ceil((centavos * 2) / 1000) * 1000; // limite que o banco mostra na autorização (R$ 20)
  const sub = await stripe("/subscriptions", "POST", {
    customer,
    payment_behavior: "default_incomplete",
    description: `${NOME_PLANO} (Pix Automático)`,
    payment_settings: {
      save_default_payment_method: "on_subscription",
      payment_method_types: ["pix"],
      payment_method_options: { pix: { mandate_options: { amount: teto, payment_schedule: "monthly" } } },
    },
    items: [{ price_data: { currency: "brl", product: produto, unit_amount: centavos, recurring: { interval: "month", interval_count: 1 } } }],
    metadata: { user_id: p.email, email: p.email, app: APP, plano: "pro", periodo: "mensal" },
    expand: ["latest_invoice.payments"],
  });

  const fatura = sub.latest_invoice ?? {};
  const piId = fatura.payments?.data?.[0]?.payment?.payment_intent ?? fatura.payment_intent;
  if (!piId) throw new Error("A Stripe não devolveu o pagamento da 1ª fatura");

  // aceite de quem paga (exigido no Pix Automático): IP e navegador
  const pi = await stripe(`/payment_intents/${typeof piId === "string" ? piId : piId.id}/confirm`, "POST", {
    payment_method_data: { type: "pix", billing_details: { name: p.nome || undefined, email: p.email, tax_id: p.cpf } },
    mandate_data: { customer_acceptance: { type: "online", online: { ip_address: p.ip, user_agent: p.navegador } } },
  });
  const qr = qrDe(pi);
  if (!qr.copia_e_cola) throw new Error("Pix sem QR Code");
  console.log(`[pix] mensal ${p.email} sub=${sub.id}`);
  return { id: String(sub.id), ...qr, valor: centavos / 100, email: p.email };
}

/** Anual: pagamento único por Pix (sem renovação automática). */
export async function gerarPixAnual(p: Pedido): Promise<Pix> {
  const customer = await clienteStripe(p.email, p.nome);
  const centavos = precoAnual();
  const pi = await stripe("/payment_intents", "POST", {
    amount: centavos,
    currency: "brl",
    customer,
    description: `${NOME_PLANO} anual (Pix, pagamento único)`,
    payment_method_types: ["pix"],
    payment_method_options: { pix: { expires_after_seconds: 1800 } },
    payment_method_data: { type: "pix", billing_details: { name: p.nome || undefined, email: p.email, tax_id: p.cpf } },
    confirm: true,
    metadata: { user_id: p.email, email: p.email, app: APP, plano: "anual" },
  });
  const qr = qrDe(pi);
  if (!qr.copia_e_cola) throw new Error("Pix sem QR Code");
  console.log(`[pix] anual ${p.email} pi=${pi.id}`);
  return { id: String(pi.id), ...qr, valor: centavos / 100, email: p.email };
}

/** A página pergunta se já pagou. Confere na Stripe e, se pagou, já libera (não espera o webhook). */
export async function pixPago(id: string): Promise<boolean> {
  if (/^sub_[A-Za-z0-9]+$/.test(id)) {
    const sub = await stripe(`/subscriptions/${id}`, "GET").catch(() => null);
    if (!sub || sub.metadata?.app !== APP || !["active", "trialing"].includes(sub.status)) return false;
    await guardarAssinatura(sub);
    return true;
  }
  if (/^pi_[A-Za-z0-9]+$/.test(id)) {
    const pi = await stripe(`/payment_intents/${id}`, "GET").catch(() => null);
    return Boolean(pi && (await guardarAnual(pi)));
  }
  return false;
}

// ───────────────────────── webhook ─────────────────────────
/** Confere a assinatura do aviso (cabeçalho Stripe-Signature: t=...,v1=...), com tolerância de 5 minutos. */
function avisoAutentico(corpo: string, cabecalho: string, segredo: string): boolean {
  const partes = cabecalho.split(",").map((x) => x.trim().split("="));
  const t = partes.find(([k]) => k === "t")?.[1] ?? "";
  const v1 = partes.filter(([k]) => k === "v1").map(([, v]) => v ?? "");
  if (!t || !v1.length || Math.abs(Date.now() / 1000 - Number(t)) > 300) return false;
  const esperado = createHmac("sha256", segredo).update(`${t}.${corpo}`).digest("hex");
  return v1.some((v) => v.length === esperado.length && timingSafeEqual(Buffer.from(v), Buffer.from(esperado)));
}

/** Reembolso total ou contestação de um Pix: tira o acesso que aquele pagamento deu (uma vez só por pagamento).
 *  Anual: desconta os 365 dias daquele pagamento. Mensal: cancela a assinatura na Stripe na hora. */
async function estorno(charge: Obj, contestacao: boolean) {
  if (!contestacao && !charge.refunded) return; // reembolso parcial: mantém o acesso
  const piId = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
  if (!piId || !(await hsetnx("pix_estorno", String(piId), new Date().toISOString()))) return; // já tratado
  const pi = await stripe(`/payment_intents/${piId}`, "GET");

  if (pi.metadata?.app === APP && pi.metadata?.plano === "anual") {
    const email = normEmail(String(pi.metadata?.email ?? ""));
    const an = email ? parse<Anual>(await hget("pix_anual", email)) : null;
    if (!an) return;
    const ate = new Date(Math.max(Date.now(), (Date.parse(an.ate) || 0) - 365 * 86400e3)).toISOString();
    await hset("pix_anual", email, JSON.stringify({ ...an, ate, at: new Date().toISOString() } satisfies Anual));
    console.log(`[pix] ${contestacao ? "contestação" : "reembolso"} do anual ${piId}: acesso ajustado`);
    return;
  }

  // mensal: acha a assinatura deste cliente (só as do App do Marceneiro ficam em pix_mensal)
  const customer = typeof charge.customer === "string" ? charge.customer : charge.customer?.id;
  if (!customer) return;
  const todos = await hgetall("pix_mensal");
  for (const [email, v] of Object.entries(todos)) {
    const m = parse<Mensal>(v);
    if (!m || m.customer !== customer || !COM_PLANO.includes(m.status)) continue;
    await stripe(`/subscriptions/${m.sub}`, "DELETE").catch((e) => console.error("[pix] não consegui cancelar após estorno", e));
    await hset("pix_mensal", email, JSON.stringify({ ...m, status: "canceled", at: new Date().toISOString() } satisfies Mensal));
    console.log(`[pix] ${contestacao ? "contestação" : "reembolso"} do mensal ${piId}: assinatura cancelada`);
  }
}

/** Trata um aviso da Stripe. Devolve o status HTTP (500 faz a Stripe tentar de novo). */
export async function webhookStripe(corpo: string, cabecalho: string): Promise<number> {
  const segredo = process.env.STRIPE_WEBHOOK_SECRET;
  if (!segredo || !pixConfigurado()) return 500;
  if (!avisoAutentico(corpo, cabecalho, segredo)) return 400;
  const evento = parse<Obj>(corpo);
  if (!evento?.type) return 400;
  const obj = evento.data?.object ?? {};
  try {
    if (String(evento.type).startsWith("customer.subscription.")) {
      // busca de novo na Stripe: os avisos podem chegar fora de ordem
      const sub = await stripe(`/subscriptions/${obj.id}`, "GET");
      await guardarAssinatura(sub);
    } else if (evento.type === "invoice.paid") {
      const subId = obj.parent?.subscription_details?.subscription ?? obj.subscription;
      if (subId) await guardarAssinatura(await stripe(`/subscriptions/${subId}`, "GET"));
    } else if (evento.type === "payment_intent.succeeded") {
      if (obj.metadata?.app === APP && obj.metadata?.plano === "anual") await guardarAnual(await stripe(`/payment_intents/${obj.id}`, "GET"));
    } else if (evento.type === "charge.refunded" || evento.type === "charge.dispute.created") {
      await estorno(evento.type === "charge.dispute.created" ? await stripe(`/charges/${obj.charge}`, "GET") : obj, evento.type === "charge.dispute.created");
    }
  } catch (e) {
    console.error(`[pix] erro no aviso ${evento.type}`, e);
    return 500;
  }
  return 200;
}

/** Para o painel do administrador. */
export async function listarPix(todos: (k: string) => Promise<Record<string, string>>) {
  const [m, a] = await Promise.all([todos("pix_mensal"), todos("pix_anual")]);
  const linhas: { email: string; plano: string; ate: string }[] = [];
  for (const [email, v] of Object.entries(m)) {
    const x = parse<Mensal>(v);
    if (x && COM_PLANO.includes(x.status)) linhas.push({ email, plano: x.status === "past_due" ? "Pix mensal (débito atrasado)" : "Pix mensal", ate: x.ate ?? "" });
  }
  for (const [email, v] of Object.entries(a)) {
    const x = parse<Anual>(v);
    if (x && Date.parse(x.ate) > Date.now()) linhas.push({ email, plano: "Pix anual", ate: x.ate });
  }
  return linhas;
}

/** Exclusão da conta: cancela o Pix Automático na Stripe (o banco para de debitar) e apaga os registros. */
export async function apagarPixDaConta(email: string) {
  const m = parse<Mensal>(await hget("pix_mensal", email));
  if (m?.sub && pixConfigurado() && !["canceled", "incomplete_expired"].includes(m.status)) {
    await stripe(`/subscriptions/${m.sub}`, "DELETE").catch((e) => console.error("[pix] não consegui cancelar na exclusão da conta", e));
  }
  await hdel("pix_mensal", email);
  await hdel("pix_anual", email);
  await hdel("stripe_cli", email);
}
