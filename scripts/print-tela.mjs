// Print de uma tela do app num Chrome sem janela (celular 390 px, página inteira).
//   node scripts/print-tela.mjs <url> <arquivo.png> [largura]
import { spawn } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
const [url, saida, larg = "390"] = process.argv.slice(2);
const CHROME = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORTA = 9334;
const perfil = join(process.env.TEMP ?? ".", `chrome-print-${Date.now()}`);
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${PORTA}`, `--user-data-dir=${perfil}`, "--hide-scrollbars", "--no-first-run", "about:blank"], { stdio: "ignore" });
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
for (let i = 0; i < 40 && !ws; i++) {
  try {
    const pg = (await (await fetch(`http://127.0.0.1:${PORTA}/json`)).json()).find((t) => t.type === "page");
    if (pg) ws = new WebSocket(pg.webSocketDebuggerUrl);
  } catch {}
  if (!ws) await dormir(250);
}
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let seq = 0;
const pend = new Map();
ws.addEventListener("message", (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pend.has(m.id)) (pend.get(m.id)(m), pend.delete(m.id));
});
const cdp = (method, params = {}) => new Promise((ok) => { const id = ++seq; pend.set(id, (m) => ok(m.result)); ws.send(JSON.stringify({ id, method, params })); });
await cdp("Page.enable");
await cdp("Emulation.setDeviceMetricsOverride", { width: Number(larg), height: 844, deviceScaleFactor: 2, mobile: Number(larg) < 700 });
await cdp("Page.navigate", { url });
await dormir(6000);
const r = await cdp("Runtime.evaluate", { expression: "(async()=>{for(let y=0;y<document.body.scrollHeight;y+=400){scrollTo(0,y);await new Promise(r=>setTimeout(r,120))}scrollTo(0,0);await new Promise(r=>setTimeout(r,600));return document.documentElement.scrollHeight})()", awaitPromise: true, returnByValue: true });
const h = Math.min(r.result.value, 6000);
await cdp("Emulation.setDeviceMetricsOverride", { width: Number(larg), height: h, deviceScaleFactor: 2, mobile: Number(larg) < 700 });
await dormir(800);
const { data } = await cdp("Page.captureScreenshot", { format: "png" });
mkdirSync(dirname(saida), { recursive: true });
writeFileSync(saida, Buffer.from(data, "base64"));
console.log("print", saida, h);
chrome.kill();
process.exit(0);
