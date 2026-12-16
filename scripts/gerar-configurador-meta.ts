// Gera src/lib/configurador-meta.json (o que o navegador pode saber do Sob medida, sem o cálculo das peças).
//   npx tsx scripts/gerar-configurador-meta.ts   (o build-assets também roda isto)
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { TIPOS } from "../src/lib/configurador";

export function gerarConfiguradorMeta() {
  const meta = TIPOS.map(({ id, nome, descricao, livre, usaCores, params, coresPadrao }) => ({ id, nome, descricao, livre, usaCores, params, coresPadrao }));
  writeFileSync(join(process.cwd(), "src", "lib", "configurador-meta.json"), `${JSON.stringify(meta, null, 1)}\n`);
  return meta.length;
}

if (process.argv[1]?.endsWith("gerar-configurador-meta.ts")) console.log("tipos:", gerarConfiguradorMeta());
