// Telas da Google Play (1080×1920): foto da oficina (Flow) de fundo + print do app num celular + título.
//   npx tsx scripts/play-telas-novo.ts → docs/play/novo/tela-N.png
import { Resvg } from "@resvg/resvg-js";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const DIR = join(process.cwd(), "docs", "play");
const F = "Segoe UI, Arial, Helvetica, sans-serif";
const SERIF = "Georgia, 'Times New Roman', serif";
const b64 = (arq: string, tipo = "png") => `data:image/${tipo};base64,${readFileSync(arq).toString("base64")}`;
const fundo = b64(join(DIR, "novo", "fundo-telas.jpg"), "jpeg");

const TELAS: [string, string, string, string][] = [
  ["01-inicio", "Todas as ferramentas", "num só app", "Projetos, orçamento, plano de corte e aulas"],
  ["02-catalogo", "2.000 projetos", "de marcenaria prontos", "Medidas, materiais e montagem passo a passo"],
  ["03-projeto", "Cada móvel em 3D,", "antes de cortar", "Vista explodida e vistas técnicas de cada projeto"],
  ["12-variacoes", "Outros tamanhos", "e cores", "Escolha a medida e veja a lista de corte dela"],
  ["04-lista-de-corte", "Lista de corte", "peça por peça", "Medidas finais em milímetros, pronta para a oficina"],
  ["05-sob-medida", "Monte sob medida", "para o seu cliente", "Mude medidas, cores, portas e prateleiras"],
  ["07-orcamento-pdf", "Orçamento profissional", "em PDF ou imagem", "Com a sua logo e envio pelo WhatsApp"],
  ["09-plano-de-corte", "Plano de corte que", "economiza chapa", "Peças encaixadas na chapa de 2750 × 1830 mm"],
];

TELAS.forEach(([arq, l1, l2, sub], i) => {
  const W = 1080, H = 1920, sw = 820, sh = Math.round((sw * 1920) / 1080), x = (W - sw) / 2, y = 470;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>
<linearGradient id="v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#140d08" stop-opacity=".82"/><stop offset=".28" stop-color="#140d08" stop-opacity=".55"/><stop offset=".6" stop-color="#140d08" stop-opacity=".15"/><stop offset="1" stop-color="#140d08" stop-opacity=".35"/></linearGradient>
<clipPath id="tela"><rect x="${x}" y="${y}" width="${sw}" height="${sh}" rx="48"/></clipPath>
<filter id="sombra" x="-20%" y="-10%" width="140%" height="130%"><feDropShadow dx="0" dy="30" stdDeviation="34" flood-color="#000" flood-opacity=".6"/></filter></defs>
<image x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice" xlink:href="${fundo}"/>
<rect width="${W}" height="${H}" fill="url(#v)"/>
<text x="${W / 2}" y="190" text-anchor="middle" font-family="${SERIF}" font-size="78" font-weight="700" fill="#fbf6ee">${l1}</text>
<text x="${W / 2}" y="285" text-anchor="middle" font-family="${SERIF}" font-size="78" font-weight="700" fill="#e2b46e">${l2}</text>
<text x="${W / 2}" y="370" text-anchor="middle" font-family="${F}" font-size="36" fill="#efe3cf">${sub}</text>
<rect x="${x - 14}" y="${y - 14}" width="${sw + 28}" height="${sh + 28}" rx="62" fill="#0b0b0d" filter="url(#sombra)"/>
<image x="${x}" y="${y}" width="${sw}" height="${sh}" clip-path="url(#tela)" preserveAspectRatio="xMidYMin slice" xlink:href="${b64(join(DIR, "raw", `${arq}.png`))}"/>
</svg>`;
  const png = new Resvg(svg, { fitTo: { mode: "width", value: W }, background: "#140d08", font: { loadSystemFonts: true, defaultFontFamily: "Segoe UI" } }).render().asPng();
  writeFileSync(join(DIR, "novo", `tela-${i + 1}.png`), png);
});
console.log("telas prontas");
