// Rodar: npx tsx scripts/teste-estorno.ts
// Teste local (Google e Stripe simulados, banco em memória): reembolso e cancelamento tiram o acesso.
import { createHmac, generateKeyPairSync } from "node:crypto";

const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
process.env.PLAY_SA_JSON = JSON.stringify({ client_email: "t@t", private_key: privateKey.export({ type: "pkcs8", format: "pem" }) });
process.env.PLAY_RTDN_CHAVE = "chave-teste-123";
process.env.STRIPE_SECRET_KEY = "sk_test_x";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_teste";
process.env.GOOGLE_CLIENT_ID = "x";

let estadoGoogle = "SUBSCRIPTION_STATE_ACTIVE";
let googleFora = false;
let chamadasGoogle = 0;
const stripeLog: string[] = [];
const PIS: Record<string, unknown> = {
  pi_anual1: { id: "pi_anual1", metadata: { app: "marceneiro", plano: "anual", email: "ana@gmail.com" }, status: "succeeded" },
  pi_mensal1: { id: "pi_mensal1", metadata: {} },
};
globalThis.fetch = (async (u: string | URL, init?: RequestInit) => {
  const url = String(u);
  const resp = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status });
  if (url.includes("oauth2.googleapis.com/token")) return resp({ access_token: "at", expires_in: 3600 });
  if (url.includes("subscriptionsv2")) {
    chamadasGoogle++;
    if (googleFora) throw new Error("rede");
    return resp({ subscriptionState: estadoGoogle, acknowledgementState: "ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED", lineItems: [{ productId: "assinatura_anual", expiryTime: new Date(Date.now() + (estadoGoogle.endsWith("EXPIRED") ? -1 : 300) * 86400e3).toISOString() }] });
  }
  if (url.includes("api.stripe.com")) {
    stripeLog.push(`${init?.method} ${url.replace("https://api.stripe.com/v1", "")}`);
    const m = url.match(/payment_intents\/(pi_\w+)/);
    if (m) return resp(PIS[m[1]]);
    if (url.includes("/charges/ch_disp")) return resp({ id: "ch_disp", payment_intent: "pi_mensal1", customer: "cus_bia" });
    return resp({ id: "ok", status: "canceled" });
  }
  throw new Error("fetch inesperado " + url);
}) as typeof fetch;

const { acessoDoEmail, avisoPlay, hset, hget } = await import("../src/lib/conta.server");
const { webhookStripe } = await import("../src/lib/pix.server");
const { createHash } = await import("node:crypto");

let falhas = 0;
const ok = (cond: boolean, nome: string) => {
  console.log(`${cond ? "OK  " : "FALHOU"} ${nome}`);
  if (!cond) falhas++;
};
const limpar = () => (globalThis as { __amcMem?: Map<string, unknown> }).__amcMem!.clear();
const assin = (email: string, diasAte: number, chkHorasAtras: number, token = "tok-" + email) =>
  hset("assin", email, JSON.stringify({ sku: "assinatura_anual", token, ate: new Date(Date.now() + diasAte * 86400e3).toISOString(), chk: Date.now() - chkHorasAtras * 3600e3 }));

// ── Google Play ──
limpar();
await assin("a1@gmail.com", 200, 1);
chamadasGoogle = 0;
ok((await acessoDoEmail("a1@gmail.com")).liberado && chamadasGoogle === 0, "Play: em dia e conferida há 1 h → liberado sem perguntar à Google");

await assin("a2@gmail.com", 200, 30);
estadoGoogle = "SUBSCRIPTION_STATE_EXPIRED";
ok(!(await acessoDoEmail("a2@gmail.com")).liberado, "Play: reembolsada/revogada (Google diz EXPIRED) → acesso retirado na conferência diária");

await assin("a3@gmail.com", 200, 30);
googleFora = true;
ok((await acessoDoEmail("a3@gmail.com")).liberado, "Play: Google fora do ar → mantém quem pagou");
googleFora = false;

await assin("a4@gmail.com", 200, 30);
estadoGoogle = "SUBSCRIPTION_STATE_CANCELED"; // cancelou a renovação, mas o período pago ainda vale
ok((await acessoDoEmail("a4@gmail.com")).liberado, "Play: cancelou a renovação → continua até o fim do período pago");
estadoGoogle = "SUBSCRIPTION_STATE_ACTIVE";

// aviso em tempo real
const hashTok = (t: string) => createHash("sha256").update(t).digest("hex").slice(0, 40);
const corpoAviso = (o: unknown) => JSON.stringify({ message: { data: Buffer.from(JSON.stringify(o)).toString("base64") } });
await assin("a5@gmail.com", 200, 1, "TOK5");
await hset("tok", hashTok("TOK5"), "a5@gmail.com");
ok((await avisoPlay(corpoAviso({ voidedPurchaseNotification: { purchaseToken: "TOK5" } }), "errada")) === 401, "Aviso Play: chave errada → recusado (401)");
ok((await avisoPlay(corpoAviso({ voidedPurchaseNotification: { purchaseToken: "TOK5" } }), "chave-teste-123")) === 200, "Aviso Play: reembolso aceito (200)");
ok(!(await acessoDoEmail("a5@gmail.com")).liberado, "Aviso Play: depois do reembolso → acesso retirado na hora");
ok((await avisoPlay(corpoAviso({ voidedPurchaseNotification: { purchaseToken: "DESCONHECIDO" } }), "chave-teste-123")) === 204, "Aviso Play: compra sem conta → ignorado (204)");
ok((await avisoPlay(corpoAviso({ testNotification: { version: "1.0" } }), "chave-teste-123")) === 204, "Aviso Play: aviso de teste do Console → aceito sem mexer em nada");

// ── Stripe ──
const assinar = (corpo: string) => {
  const t = Math.floor(Date.now() / 1000);
  return `t=${t},v1=${createHmac("sha256", "whsec_teste").update(`${t}.${corpo}`).digest("hex")}`;
};
const evento = (type: string, object: unknown) => {
  const c = JSON.stringify({ type, data: { object } });
  return webhookStripe(c, assinar(c));
};
await hset("pix_anual", "ana@gmail.com", JSON.stringify({ ate: new Date(Date.now() + 365 * 86400e3).toISOString(), pi: "pi_anual1", at: "" }));
ok((await acessoDoEmail("ana@gmail.com")).liberado, "Pix anual: pago → liberado");
ok((await evento("charge.refunded", { id: "ch1", refunded: false, payment_intent: "pi_anual1", customer: "cus_ana" })) === 200, "Pix anual: reembolso parcial aceito");
ok((await acessoDoEmail("ana@gmail.com")).liberado, "Pix anual: reembolso parcial → mantém o acesso");
await new Promise((r) => setTimeout(r, 20));
ok((await evento("charge.refunded", { id: "ch1", refunded: true, payment_intent: "pi_anual1", customer: "cus_ana" })) === 200, "Pix anual: reembolso total aceito");
const an = JSON.parse((await hget("pix_anual", "ana@gmail.com"))!);
ok(Date.parse(an.ate) <= Date.now() + 1000, "Pix anual: reembolso total → os 365 dias daquele pagamento saem");
await evento("charge.refunded", { id: "ch1", refunded: true, payment_intent: "pi_anual1", customer: "cus_ana" });
ok(JSON.parse((await hget("pix_anual", "ana@gmail.com"))!).ate === an.ate, "Pix anual: mesmo aviso repetido → não desconta duas vezes");

await hset("pix_mensal", "bia@gmail.com", JSON.stringify({ status: "active", sub: "sub_bia", customer: "cus_bia", ate: new Date(Date.now() + 20 * 86400e3).toISOString(), cancela: false, at: "" }));
stripeLog.length = 0;
ok((await evento("charge.dispute.created", { id: "dp1", charge: "ch_disp" })) === 200, "Pix mensal: contestação aceita");
ok(stripeLog.includes("DELETE /subscriptions/sub_bia"), "Pix mensal: contestação → assinatura cancelada na Stripe");
ok(!(await acessoDoEmail("bia@gmail.com")).liberado, "Pix mensal: contestação → acesso retirado");

ok((await webhookStripe(JSON.stringify({ type: "charge.refunded", data: { object: {} } }), "t=1,v1=falsa")) === 400, "Stripe: aviso sem assinatura válida → recusado");

console.log(falhas ? `\n${falhas} FALHA(S)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
