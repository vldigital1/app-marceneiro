// Rodar: npx tsx scripts/teste-sessoes.ts — sessões: sair de todos e excluir a conta derrubam todos os aparelhos.
process.env.GOOGLE_CLIENT_ID = "x";
process.env.NEXT_PUBLIC_LOJA = "1";
const { cookieSessao, emailDaSessao } = await import("../src/lib/conta.server");
const { POST } = await import("../src/app/api/[nome]/route.vercel");
let falhas = 0;
const ok = (c: boolean, n: string) => (console.log(`${c ? "OK  " : "FALHOU"} ${n}`), c || falhas++);
const req = (cookie: string, nome = "status.php", body?: unknown) =>
  new Request(`https://x/api/${nome}`, { method: "POST", headers: { cookie, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
const quem = async (cookie: string) => emailDaSessao(req(cookie));
const ck = async (e: string) => (await cookieSessao(e)).split(";")[0];
const chamar = (cookie: string, nome: string, body?: unknown) => POST(req(cookie, nome, body), { params: Promise.resolve({ nome }) });

const celular = await ck("joao@gmail.com");
const computador = await ck("joao@gmail.com");
ok((await quem(celular)) === "joao@gmail.com" && (await quem(computador)) === "joao@gmail.com", "dois aparelhos logados na mesma conta");
const outra = await ck("maria@gmail.com");

const r = await chamar(celular, "sair-todos.php");
ok(r.status === 200, "sair de todos os aparelhos respondeu ok");
ok((await quem(celular)) === null, "celular foi derrubado");
ok((await quem(computador)) === null, "computador também foi derrubado");
ok((await quem(outra)) === "maria@gmail.com", "a conta de outra pessoa continua logada");
const novo = await ck("joao@gmail.com");
ok((await quem(novo)) === "joao@gmail.com", "entrar de novo funciona");
ok((await chamar("", "sair-todos.php")).status === 401, "sem login não dá para derrubar ninguém");

// cookie antigo (antes desta mudança, sem versão) continua valendo até a conta derrubar as sessões
const { createHmac, createHash } = await import("node:crypto");
const SEG = createHash("sha256").update(`conta|${process.env.KV_REST_API_TOKEN ?? ""}|${process.env.PLAY_SA_JSON ?? ""}|${process.env.ADMIN_EMAILS ?? ""}`).digest("hex");
const payload = Buffer.from(JSON.stringify({ u: "ana@gmail.com", e: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url");
const antigo = `adm_conta=${payload}.${createHmac("sha256", SEG).update(payload).digest().toString("base64url")}`;
ok((await quem(antigo)) === "ana@gmail.com", "cookie antigo (sem versão) não desloga ninguém na atualização");

const r2 = await chamar(antigo, "excluir-conta.php", { confirmar: "EXCLUIR" });
ok(r2.status === 200, "excluir a conta respondeu ok");
ok((await quem(antigo)) === null, "excluir a conta derruba todos os aparelhos");

console.log(falhas ? `\n${falhas} FALHA(S)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);

export {};
