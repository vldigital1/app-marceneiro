// Parte do Sob medida que pode ir para o navegador: nomes, medidas permitidas, cores e valores padrão.
// O cálculo das peças (lista de corte, ferragens) fica só no servidor: src/lib/configurador.ts,
// chamado pela API /api/sob-medida.php, que confere se a pessoa tem o app liberado.
// configurador-meta.json é gerado a partir de configurador.ts (scripts/gerar-configurador-meta.ts, também no build).
import type { Cut, MaterialDef } from "@/data/types";
import type { Part } from "./model3d";
import { LOOKS } from "./render3d";
import META from "./configurador-meta.json";

export type Valores = Record<string, number | string | boolean>;

export type Param =
  | { key: string; label: string; kind: "mm"; min: number; max: number; step?: number; def: number }
  | { key: string; label: string; kind: "count"; min: number; max: number; def: number }
  | { key: string; label: string; kind: "select"; options: { value: string; label: string }[]; def: string }
  | { key: string; label: string; kind: "toggle"; def: boolean };

export type Cor = { look: string; nome: string };

export type TipoMeta = { id: string; nome: string; descricao: string; livre: boolean; usaCores: boolean; params: Param[]; coresPadrao: [string, string] };

/** Paleta de chapas (MDF BP) — a mesma para caixa e frentes. */
export const CORES: Cor[] = [
  { look: "branco", nome: "Branco" },
  { look: "offwhite", nome: "Off-white" },
  { look: "cristal", nome: "Cinza cristal" },
  { look: "grafite", nome: "Grafite" },
  { look: "preto", nome: "Preto" },
  { look: "louro", nome: "Louro freijó" },
  { look: "carvalho", nome: "Carvalho" },
  { look: "mel", nome: "Mel" },
  { look: "nogueira", nome: "Nogueira" },
  { look: "salvia", nome: "Sálvia" },
  { look: "oliva", nome: "Verde oliva" },
  { look: "petroleo", nome: "Azul petróleo" },
  { look: "marinho", nome: "Azul marinho" },
  { look: "mostarda", nome: "Mostarda" },
  { look: "rosa", nome: "Rosa antigo" },
];
export const corHex = (look: string) => LOOKS[look]?.base ?? "#ccc";

export const TIPOS_META = META as TipoMeta[];
export const tipoMetaPorId = (id: string) => TIPOS_META.find((t) => t.id === id);

export const valoresPadrao = (tipo: { params: Param[] }): Valores => Object.fromEntries(tipo.params.map((p) => [p.key, p.def]));

/** Mantém cada valor dentro da faixa permitida. */
export function normalizar(tipo: { params: Param[] }, v: Valores): Valores {
  const out: Valores = {};
  for (const p of tipo.params) {
    const raw = v[p.key] ?? p.def;
    if (p.kind === "mm" || p.kind === "count") out[p.key] = Math.min(p.max, Math.max(p.min, Math.round(Number(raw) || p.def)));
    else if (p.kind === "toggle") out[p.key] = Boolean(raw);
    else out[p.key] = p.options.some((o) => o.value === String(raw)) ? String(raw) : p.def;
  }
  return out;
}

/** O que a API devolve. Sem acesso: só a prévia do modelo padrão (completo = false, sem lista de corte). */
export type ResultadoSobMedida = {
  completo: boolean;
  parts: Part[];
  materials: Pick<MaterialDef, "key" | "look">[];
  dims: [number, number, number];
  avisos: string[];
  cut: Cut[];
  hardware: { item: string; qtd: string }[];
  grupos: { key: string; nome: string; cor: string; pecas: number; linhas: Cut[] }[];
  custo: number;
};
