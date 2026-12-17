// Mede em quanto tempo o conteúdo fica VISÍVEL num celular lento simulado (CPU 6x mais lenta, 3G).
//   node scripts/medir-visivel.mjs <url> [url...]
import { spawn } from "node:child_process";
import { join } from "node:path";
const CHROME = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORTA = 9335;
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${PORTA}`, `--user-data-dir=${join(process.env.TEMP ?? ".", "chrome-medir-" + Date.now())}`, "about:blank"], { stdio: "ignore" });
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
ws.addEventListener("message", (ev) => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) (pend.get(m.id)(m.result), pend.delete(m.id)); });
const cdp = (method, params = {}) => new Promise((ok) => { const id = ++seq; pend.set(id, ok); ws.send(JSON.stringify({ id, method, params })); });
await cdp("Page.enable"); await cdp("Network.enable");
await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await cdp("Emulation.setCPUThrottlingRate", { rate: 6 });
await cdp("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
const SONDA = `(() => { const el = document.querySelector('main h1, main h2, main article'); if (!el) return 0; let o = 1; for (let n = el; n && n.nodeType === 1; n = n.parentElement) o *= Number(getComputedStyle(n).opacity); return o; })()`;
for (const url of process.argv.slice(2)) {
  await cdp("Network.clearBrowserCache");
  const t0 = Date.now();
  cdp("Page.navigate", { url });
  let visivel = null;
  while (Date.now() - t0 < 25000) {
    const r = await cdp("Runtime.evaluate", { expression: SONDA, returnByValue: true });
    if ((r?.result?.value ?? 0) > 0.9) { visivel = Date.now() - t0; break; }
    await dormir(50);
  }
  console.log(`${visivel ? (visivel / 1000).toFixed(1) + " s" : "mais de 25 s"}  ${url}`);
  await dormir(1500);
}
chrome.kill();
process.exit(0);
