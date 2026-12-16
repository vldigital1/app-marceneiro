// Banner de destaque da Google Play (1024×500) com foto do Flow de fundo + texto nítido por cima.
//   npx tsx scripts/play-banner-novo.ts  → docs/play/novo/destaque-oficina.png e destaque-sala.png
import { Resvg } from "@resvg/resvg-js";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const DIR = join(process.cwd(), "docs", "play", "novo");
const F = "Segoe UI, Arial, Helvetica, sans-serif";
const SERIF = "Georgia, 'Times New Roman', serif";
const foto = (arq: string) => `data:image/jpeg;base64,${readFileSync(join(DIR, arq)).toString("base64")}`;

const logo = (x: number, y: number, s: number) => `
<g transform="translate(${x} ${y}) scale(${s / 64})">
  <rect width="64" height="64" rx="15" fill="#cd9a54"/>
  <path d="M12 22c11-4.2 29-4.2 40 0M12 32c11-4.2 29-4.2 40 0M12 42c11-4.2 29-4.2 40 0" stroke="#5a3d26" stroke-width="3.2" fill="none" stroke-linecap="round"/>
  <path d="M19 53 L45 11" stroke="#fbf6ee" stroke-width="5" stroke-linecap="round"/>
</g>`;

function banner(fundo: string, escuro: boolean) {
  const txt = escuro ? "#fbf6ee" : "#24180f";
  const sub = escuro ? "#e8d9c0" : "#4a3526";
  const destaque = escuro ? "#e2b46e" : "#9a6528";
  const veu = escuro
    ? `<linearGradient id="v" x1="0" x2="1"><stop offset="0" stop-color="#140d08" stop-opacity=".88"/><stop offset=".45" stop-color="#140d08" stop-opacity=".55"/><stop offset=".7" stop-color="#140d08" stop-opacity="0"/></linearGradient>`
    : `<linearGradient id="v" x1="0" x2="1"><stop offset="0" stop-color="#efe6d8" stop-opacity=".55"/><stop offset=".45" stop-color="#efe6d8" stop-opacity=".25"/><stop offset=".6" stop-color="#efe6d8" stop-opacity="0"/></linearGradient>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="500" viewBox="0 0 1024 500">
<defs>${veu}</defs>
<image href="${foto(fundo)}" x="0" y="-38" width="1024" height="576" preserveAspectRatio="xMidYMid slice"/>
<rect width="1024" height="500" fill="url(#v)"/>
${logo(56, 60, 48)}
<text x="120" y="93" font-family="${F}" font-size="24" font-weight="600" fill="${txt}">App do Marceneiro</text>
<text x="56" y="210" font-family="${SERIF}" font-size="50" font-weight="700" fill="${txt}">Projetos, orçamento</text>
<text x="56" y="268" font-family="${SERIF}" font-size="50" font-weight="700" fill="${destaque}">e plano de corte</text>
<text x="56" y="330" font-family="${F}" font-size="21" fill="${sub}">2.000 projetos com medidas e lista de corte,</text>
<text x="56" y="360" font-family="${F}" font-size="21" fill="${sub}">móveis sob medida e orçamento em PDF</text>
</svg>`;
  return Buffer.from(new Resvg(svg, { fitTo: { mode: "width", value: 1024 }, font: { loadSystemFonts: true, defaultFontFamily: "Segoe UI" } }).render().asPng());
}

writeFileSync(join(DIR, "destaque-oficina-2000.png"), banner("fundo-oficina.jpg", true));

console.log("ok");
