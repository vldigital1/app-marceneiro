// Famílias de projetos: liga as ~1.665 variações do PDF "2.000 projetos" ao projeto do app
// do mesmo modelo (ex.: todos os "Armário aéreo"). As variações NÃO viram páginas próprias:
// aparecem em "Outros tamanhos e cores" na página de cada projeto da família.
// Roda só no build (importa ./index, que usa node:fs).
import type { Project } from "./model";
import { montarProjeto, projectDefs } from "./index";
import type { ProjectDef } from "./types";
import { variacoes } from "./variacoes";

/** Variação como ela é entregue pelo servidor (arquivo protegido "var-<familia>.json"). */
export type Variacao = Pick<
  Project,
  | "slug"
  | "title"
  | "heightMm"
  | "widthMm"
  | "depthMm"
  | "estimatedTime"
  | "materialsList"
  | "cutList"
  | "hardware"
  | "assemblySteps"
  | "costMin"
  | "costMax"
  | "images"
>;

/** Lista leve (vai no HTML da página) para escolher a medida. */
export type OpcaoVariacao = { slug: string; title: string; h: number; w: number; d: number };
export type FamiliaResumo = { id: string; total: number; opcoes: OpcaoVariacao[] };

const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** "Armário aéreo 80 × 70 cm — MDF cinza" → "armario aereo"; "Baú de brinquedos 60 cm" → "bau brinquedos". */
export function chaveFamilia(titulo: string): string {
  let k = semAcento(titulo).split(/\s\d|\s—|\s\(|:/)[0];
  k = k.replace(/\s(em|de)\s(pinus|tauari|cambara|eucalipto tratado)$/, "");
  k = k.replace(/\b(de|para)\b/g, " ").replace(/\b(solteiro|casal|queen|king)\b/g, " ");
  return k.replace(/\s+/g, " ").trim();
}

const idDe = (chave: string) =>
  chave
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 100);

type Familias = {
  /** slug do projeto do app → id da família (só famílias com variações) */
  porProjeto: Map<string, string>;
  /** id da família → variações (definições completas) */
  defs: Map<string, ProjectDef[]>;
};

let cache: Familias | null = null;

export function getFamilias(): Familias {
  if (cache) return cache;
  const doApp = new Set(projectDefs.map((p) => p.slug));
  const extras = variacoes(2000).filter((p) => !doApp.has(p.slug));

  // chaves dos projetos do app (completa e só a primeira palavra, para o "plano B")
  const paisPorChave = new Map<string, string[]>();
  const paisPorPalavra = new Map<string, string[]>();
  for (const p of projectDefs) {
    const k = chaveFamilia(p.title);
    paisPorChave.set(k, [...(paisPorChave.get(k) ?? []), p.slug]);
    const w = k.split(" ")[0];
    paisPorPalavra.set(w, [...(paisPorPalavra.get(w) ?? []), p.slug]);
  }

  const porProjeto = new Map<string, string>();
  const defs = new Map<string, ProjectDef[]>();
  for (const v of extras) {
    const k = chaveFamilia(v.title);
    let chave = k;
    let pais = paisPorChave.get(k);
    if (!pais) {
      chave = k.split(" ")[0];
      pais = paisPorPalavra.get(chave);
    }
    if (!pais) continue; // sem projeto parecido no app: fica só no PDF
    // se o projeto já tem família (ex.: "baú banco de entrada" caindo em "baú"), junta nela
    const id = pais.map((s) => porProjeto.get(s)).find(Boolean) ?? idDe(chave);
    defs.set(id, [...(defs.get(id) ?? []), v]);
    for (const s of pais) if (!porProjeto.has(s)) porProjeto.set(s, id);
  }
  for (const lista of defs.values()) lista.sort((a, b) => a.dims[1] - b.dims[1] || a.dims[0] - b.dims[0] || a.title.localeCompare(b.title, "pt-BR"));
  cache = { porProjeto, defs };
  return cache;
}

export function familiaDoProjeto(slug: string): FamiliaResumo | null {
  const { porProjeto, defs } = getFamilias();
  const id = porProjeto.get(slug);
  const lista = id ? defs.get(id) : undefined;
  if (!id || !lista?.length) return null;
  return { id, total: lista.length, opcoes: lista.map((p) => ({ slug: p.slug, title: p.title, h: p.dims[0], w: p.dims[1], d: p.dims[2] })) };
}

/** Todas as variações de uma família, no formato entregue pelo servidor. */
export function variacoesDaFamilia(id: string): Variacao[] {
  return (getFamilias().defs.get(id) ?? []).map((def) => {
    const p = montarProjeto(def, Number.MAX_SAFE_INTEGER); // sempre "exclusiva": sem PDF nem vistas públicas
    return {
      slug: p.slug,
      title: p.title,
      heightMm: p.heightMm,
      widthMm: p.widthMm,
      depthMm: p.depthMm,
      estimatedTime: p.estimatedTime,
      materialsList: p.materialsList,
      cutList: p.cutList,
      hardware: p.hardware,
      assemblySteps: p.assemblySteps,
      costMin: p.costMin,
      costMax: p.costMax,
      images: p.images.filter((i) => i.endsWith("/3d.svg")),
    };
  });
}

export function totalVariacoes(): number {
  let n = 0;
  for (const l of getFamilias().defs.values()) n += l.length;
  return n;
}
