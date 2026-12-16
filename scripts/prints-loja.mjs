// Tira os prints da versão loja num Chrome sem janela (1080 × 1920) para a ficha da Google Play.
//   node scripts/prints-loja.mjs   → docs/play/raw/*.png
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.APP_URL ?? "https://loja.appmarceneiro.online";
const CHROME = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const SAIDA = join(process.cwd(), "docs", "play", "raw");
const PORTA = 9333;
mkdirSync(SAIDA, { recursive: true });

const perfil = join(process.env.TEMP ?? ".", `chrome-prints-${Date.now()}`);
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${PORTA}`, `--user-data-dir=${perfil}`, "--hide-scrollbars", "--no-first-run", "--no-default-browser-check", "about:blank"], { stdio: "ignore" });
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

async function alvo() {
  for (let i = 0; i < 40; i++) {
    try {
      const lista = await (await fetch(`http://127.0.0.1:${PORTA}/json`)).json();
      const pg = lista.find((t) => t.type === "page");
      if (pg) return pg.webSocketDebuggerUrl;
    } catch {}
    await dormir(250);
  }
  throw new Error("Chrome não abriu");
}

const ws = new WebSocket(await alvo());
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let seq = 0;
const pend = new Map();
ws.addEventListener("message", (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pend.has(m.id)) {
    pend.get(m.id)(m);
    pend.delete(m.id);
  }
});
const cdp = (method, params = {}) =>
  new Promise((ok, erro) => {
    const id = ++seq;
    pend.set(id, (m) => (m.error ? erro(new Error(`${method}: ${m.error.message}`)) : ok(m.result)));
    ws.send(JSON.stringify({ id, method, params }));
  });
const js = async (expr) => (await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.value;

await cdp("Page.enable");
await cdp("Runtime.enable");
await cdp("Emulation.setDeviceMetricsOverride", { width: 432, height: 768, deviceScaleFactor: 2.5, mobile: true });
await cdp("Emulation.setUserAgentOverride", { userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36" });
await cdp("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });

async function abrir(caminho, esperar = 3500) {
  await cdp("Page.navigate", { url: BASE + caminho });
  await dormir(esperar);
}
async function foto(nome) {
  await dormir(700);
  const { data } = await cdp("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  writeFileSync(join(SAIDA, `${nome}.png`), Buffer.from(data, "base64"));
  console.log("print", nome);
}

// dados de exemplo do orçamento (ficam só neste Chrome temporário)
const agora = new Date().toISOString();
const diasAtras = (n) => new Date(Date.now() - n * 864e5).toISOString();
const exemplo = {
  empresa: { nome: "Marcenaria Silva", responsavel: "João Silva", telefone: "(47) 99999-0000", email: "contato@marcenariasilva.com", cidade: "Joinville - SC", documento: "", instagram: "marcenariasilva", pix: "", logo: "", cor: "#475569" },
  clientes: [{ id: "c2", nome: "Carlos Pereira", telefone: "47977776666", email: "", endereco: "Bairro América", criadoEm: agora }, { id: "c1", nome: "Maria Souza", telefone: "47988887777", email: "", endereco: "Rua das Flores, 120 - Centro", criadoEm: agora }],
  orcamentos: [
    {
      id: "o1", numero: 1, criadoEm: diasAtras(6), atualizadoEm: diasAtras(5), enviadoEm: diasAtras(5), clienteId: "c1",
      cliente: { nome: "Maria Souza", telefone: "47988887777", endereco: "Rua das Flores, 120 - Centro", email: "" },
      titulo: "Quarto de casal",
      itens: [
        { id: "i1", descricao: "Guarda-roupa 3 portas", detalhes: "2,10 × 1,80 × 0,55 m · MDF branco 18 mm · puxadores pretos", quantidade: 1, unidade: "un", valorUnitario: 3800 },
        { id: "i2", descricao: "Cômoda 4 gavetas", detalhes: "0,85 × 1,00 × 0,45 m · MDF freijó", quantidade: 1, unidade: "un", valorUnitario: 1200 },
        { id: "i3", descricao: "Mesa de cabeceira", detalhes: "com 1 gaveta", quantidade: 2, unidade: "un", valorUnitario: 450 },
      ],
      desconto: { tipo: "%", valor: 5 }, adicional: { nome: "Entrega e instalação", valor: 250 },
      prazoDias: 25, validadeDias: 15, pagamento: "50% de entrada e 50% na entrega",
      observacoes: "Medidas a conferir no local antes da produção. Garantia de 1 ano.", template: "moderno", status: "enviado",
    },
    {
      id: "o2", numero: 2, criadoEm: diasAtras(40), atualizadoEm: diasAtras(10), enviadoEm: diasAtras(38), entregueEm: diasAtras(10), clienteId: "c2",
      cliente: { nome: "Carlos Pereira", telefone: "47977776666", endereco: "Bairro América", email: "" },
      titulo: "Cozinha planejada",
      itens: [{ id: "i9", descricao: "Cozinha planejada", detalhes: "MDF branco e freijó · 3,20 m", quantidade: 1, unidade: "un", valorUnitario: 9800 }],
      desconto: { tipo: "%", valor: 0 }, adicional: { nome: "Instalação", valor: 0 },
      prazoDias: 30, validadeDias: 15, pagamento: "50% de entrada e 50% na entrega", observacoes: "", template: "moderno", status: "entregue",
    },
  ],
  proximo: 3,
};

const SO = process.env.SO;
try {
  if (SO === "plano") {
    await abrir(BASE.includes("localhost") ? "/plano-de-corte/index.html" : "/plano-de-corte/", 4000);
    await js("(() => { document.getElementById('example')?.click(); return true; })()");
    await dormir(1500);
    await js("(() => { const e = document.getElementById('sheets'); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 160); return true; })()");
    await foto("09-plano-de-corte");
    throw new Error("ok");
  }
  await abrir("/", 4500);
  await js(`localStorage.setItem('amc-orcamentos-v1', ${JSON.stringify(JSON.stringify(exemplo))}); true`);
  await abrir("/", 4500);
  await foto("01-inicio");

  await abrir("/catalogo/");
  await js("window.scrollTo(0, document.querySelector('a[href*=\"/projetos/\"]').getBoundingClientRect().top + scrollY - 90); true");
  await foto("02-catalogo");

  await abrir("/projetos/guarda-roupa-5-portas-4-gavetas/");
  await foto("03-projeto");
  await js("(() => { const h = [...document.querySelectorAll('h2')].find((x) => /Lista de corte/i.test(x.textContent)); if (h) window.scrollTo(0, h.getBoundingClientRect().top + scrollY - 80); return true; })()");
  await foto("04-lista-de-corte");
  await js("(() => { document.documentElement.style.scrollBehavior = 'auto'; const s = document.getElementById('medidas'); if (s) window.scrollTo(0, s.getBoundingClientRect().top + scrollY - 70); return true; })()");
  await foto("12-variacoes");

  await abrir("/configurador/guarda-roupa/", 5000);
  await js("window.scrollTo(0, 150); true");
  await foto("05-sob-medida");

  await abrir("/orcamento/", 4000);
  await foto("06-orcamentos");
  await js("[...document.querySelectorAll('button')].find((b) => b.innerText.includes('Maria Souza')).click(); true");
  await dormir(2000);
  await js("(() => { const h = [...document.querySelectorAll('h3')].find((x) => x.innerText === 'Prévia e envio'); window.scrollTo(0, h.getBoundingClientRect().top + scrollY - 70); return true; })()");
  await foto("07-orcamento-pdf");
  await js("(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText.startsWith('Premium escuro')); b.click(); return true; })()");
  await dormir(800);
  await js("(() => { const h = [...document.querySelectorAll('h3')].find((x) => x.innerText === 'Modelo do orçamento'); window.scrollTo(0, h.getBoundingClientRect().top + scrollY - 70); return true; })()");
  await foto("08-modelos");

  await abrir(BASE.includes("localhost") ? "/plano-de-corte/index.html" : "/plano-de-corte/", 4000);
  await js("(() => { document.getElementById('example')?.click(); return true; })()");
  await dormir(1500);
  await js("(() => { const e = document.getElementById('sheets'); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 160); return true; })()");
  await foto("09-plano-de-corte");

  await abrir("/aulas/", 4000);
  await foto("10-aulas");

  await abrir("/orcamento/?aba=retornos", 4000);
  await js("(() => { const h = [...document.querySelectorAll('h3')].find((x) => /Cobrar resposta/.test(x.textContent)); if (h) window.scrollTo(0, h.getBoundingClientRect().top + scrollY - 90); return true; })()");
  await foto("11-retornos");
} finally {
  ws.close();
  chrome.kill();
}
