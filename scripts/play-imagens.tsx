// Imagens da ficha da Google Play: ícone 512, imagem de destaque 1024×500 e 6 telas 1080×1920 com legenda.
//   npx tsx scripts/play-imagens.tsx   (depois de node scripts/prints-loja.mjs)
import { Resvg } from "@resvg/resvg-js";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { lookResolverFor, projectDefs } from "../src/data";
import { renderAssembled } from "../src/lib/render3d";

const DIR = join(process.cwd(), "docs", "play");
const F = "Segoe UI, Arial, Helvetica, sans-serif";
const SERIF = "Georgia, 'Times New Roman', serif";
const png = (svg: string, w: number) => Buffer.from(new Resvg(svg, { fitTo: { mode: "width", value: w }, font: { loadSystemFonts: true, defaultFontFamily: "Segoe UI" } }).render().asPng());
const b64 = (arq: string) => `data:image/png;base64,${readFileSync(arq).toString("base64")}`;

const DEFS = `
<linearGradient id="fundo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b1d12"/><stop offset="1" stop-color="#140d08"/></linearGradient>
<radialGradient id="luz" cx="50%" cy="62%" r="55%"><stop offset="0" stop-color="#cd9a54" stop-opacity=".35"/><stop offset="1" stop-color="#cd9a54" stop-opacity="0"/></radialGradient>
<linearGradient id="madeira" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2b46e"/><stop offset=".55" stop-color="#cd9a54"/><stop offset="1" stop-color="#a8742f"/></linearGradient>
<pattern id="veio" width="1200" height="20" patternUnits="userSpaceOnUse"><path d="M0 10 C 300 3, 600 17, 1200 9" stroke="#fff" stroke-opacity=".03" stroke-width="2" fill="none"/></pattern>`;

const logo = (x: number, y: number, s: number) => `
<g transform="translate(${x} ${y}) scale(${s / 64})">
  <rect width="64" height="64" rx="15" fill="url(#madeira)"/>
  <path d="M12 22c11-4.2 29-4.2 40 0M12 32c11-4.2 29-4.2 40 0M12 42c11-4.2 29-4.2 40 0" stroke="#5a3d26" stroke-width="3.2" fill="none" stroke-linecap="round"/>
  <path d="M19 53 L45 11" stroke="#fbf6ee" stroke-width="5" stroke-linecap="round"/>
  <path d="M45 11 L48.5 5.5" stroke="#2f7d4a" stroke-width="5" stroke-linecap="round"/>
</g>`;

function render3d(slug: string, px: number) {
  const d = projectDefs.find((p) => p.slug === slug)!;
  const svg = renderAssembled(d.parts!, lookResolverFor(d), 800, 600, { claro: true, frame: false })
    .replace(/<rect width="800" height="600" fill="url\(#bg[^"]*\)"\/>/, "")
    .replace(/<g stroke="#9a6528"[^>]*>.*?<\/g>/s, "");
  return `data:image/png;base64,${Buffer.from(new Resvg(svg, { fitTo: { mode: "width", value: px }, background: "rgba(0,0,0,0)" }).render().asPng()).toString("base64")}`;
}

// ── ícone 512 (a Google arredonda os cantos sozinha) ──
writeFileSync(
  join(DIR, "icone-512.png"),
  png(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><defs>${DEFS}</defs>
<rect width="512" height="512" fill="url(#fundo)"/><rect width="512" height="512" fill="url(#luz)"/>
${logo(96, 96, 320)}</svg>`, 512),
);

// ── imagem de destaque 1024×500 ──
{
  const gr = render3d("guarda-roupa-5-portas-4-gavetas", 700);
  const ap = render3d("aparador-retro-pes-palito", 500);
  writeFileSync(
    join(DIR, "destaque-1024x500.png"),
    png(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1024" height="500" viewBox="0 0 1024 500"><defs>${DEFS}
<radialGradient id="luz2" cx="75%" cy="55%" r="50%"><stop offset="0" stop-color="#cd9a54" stop-opacity=".4"/><stop offset="1" stop-color="#cd9a54" stop-opacity="0"/></radialGradient></defs>
<rect width="1024" height="500" fill="url(#fundo)"/><rect width="1024" height="500" fill="url(#veio)"/><rect width="1024" height="500" fill="url(#luz2)"/>
${logo(56, 58, 64)}
<text x="136" y="101" font-family="${F}" font-size="30" font-weight="700" fill="#fbf6ee">App do Marceneiro</text>
<text x="56" y="215" font-family="${SERIF}" font-size="50" font-weight="700" fill="#fbf6ee">Projetos, orçamento</text>
<text x="56" y="275" font-family="${SERIF}" font-size="50" font-weight="700" fill="#cd9a54">e plano de corte</text>
<text x="56" y="335" font-family="${F}" font-size="24" fill="#e8d9c0">335 projetos com 3D e lista de corte,</text>
<text x="56" y="367" font-family="${F}" font-size="24" fill="#e8d9c0">móveis sob medida e orçamento em PDF.</text>
<image x="560" y="20" width="520" height="390" xlink:href="${gr}"/>
<image x="500" y="250" width="320" height="240" xlink:href="${ap}"/>
</svg>`, 1024),
  );
}

// ── telas 1080×1920 com legenda ──
const TELAS: [string, string, string][] = [
  ["01-inicio", "Todas as ferramentas", "num só app"],
  ["03-projeto", "Cada móvel em 3D,", "antes de cortar"],
  ["04-lista-de-corte", "Lista de corte", "peça por peça"],
  ["05-sob-medida", "Monte sob medida", "para o seu cliente"],
  ["07-orcamento-pdf", "Orçamento profissional", "em PDF ou imagem"],
  ["11-retornos", "Mensagens prontas", "para fechar o serviço"],
  ["09-plano-de-corte", "Plano de corte que", "economiza chapa"],
];
const SUB: Record<string, string> = {
  "01-inicio": "Projetos, orçamento, vitrine e preço do MDF",
  "03-projeto": "Vista explodida e vistas técnicas de cada projeto",
  "04-lista-de-corte": "Medidas finais em milímetros, pronta para a oficina",
  "05-sob-medida": "Mude medidas, cores, portas e prateleiras",
  "07-orcamento-pdf": "Com a sua logo, 6 modelos e envio pelo WhatsApp",
  "11-retornos": "O app avisa quem não respondeu e cuida do pós-venda",
  "09-plano-de-corte": "Peças encaixadas na chapa de 2750 × 1830 mm",
};

TELAS.forEach(([arq, l1, l2], i) => {
  const W = 1080;
  const H = 1920;
  const sw = 820;
  const sh = Math.round((sw * 1920) / 1080);
  const x = (W - sw) / 2;
  const y = 470;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${DEFS}
<clipPath id="tela"><rect x="${x}" y="${y}" width="${sw}" height="${sh}" rx="48"/></clipPath>
<filter id="sombra" x="-20%" y="-10%" width="140%" height="130%"><feDropShadow dx="0" dy="30" stdDeviation="34" flood-color="#000" flood-opacity=".55"/></filter></defs>
<rect width="${W}" height="${H}" fill="url(#fundo)"/><rect width="${W}" height="${H}" fill="url(#veio)"/><rect width="${W}" height="${H}" fill="url(#luz)"/>
<text x="${W / 2}" y="190" text-anchor="middle" font-family="${SERIF}" font-size="78" font-weight="700" fill="#fbf6ee">${l1}</text>
<text x="${W / 2}" y="285" text-anchor="middle" font-family="${SERIF}" font-size="78" font-weight="700" fill="#cd9a54">${l2}</text>
<text x="${W / 2}" y="370" text-anchor="middle" font-family="${F}" font-size="36" fill="#e8d9c0">${SUB[arq]}</text>
<rect x="${x - 14}" y="${y - 14}" width="${sw + 28}" height="${sh + 28}" rx="62" fill="#0b0b0d" filter="url(#sombra)"/>
<image x="${x}" y="${y}" width="${sw}" height="${sh}" clip-path="url(#tela)" preserveAspectRatio="xMidYMin slice" xlink:href="${b64(join(DIR, "raw", `${arq}.png`))}"/>
</svg>`;
  writeFileSync(join(DIR, `tela-${i + 1}.png`), png(svg, W));
  console.log("tela", i + 1, arq);
});
console.log("ícone, destaque e telas prontos em docs/play");
