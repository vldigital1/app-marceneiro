import type { CutRow } from "@/data/model";
import { withBase } from "./base";

/** Link que abre o plano de corte já com as peças de chapa da lista (agrupadas por material). */
export function urlPlanoDeCorte(titulo: string, cutList: CutRow[]): string | null {
  const grupos = new Map<string, (string | number)[][]>();
  for (const c of cutList.filter((c) => c.isSheet)) {
    const g = grupos.get(c.material) ?? [];
    g.push([c.pieceName, c.quantity, c.length, c.width, c.grainDirection === "livre" ? 1 : 0]);
    grupos.set(c.material, g);
  }
  if (!grupos.size) return null;
  return `${withBase("/plano-de-corte/")}#d=${encodeURIComponent(JSON.stringify({ t: titulo, g: [...grupos].map(([m, pc]) => ({ m, p: pc })) }))}`;
}
