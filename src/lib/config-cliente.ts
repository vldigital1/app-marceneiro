"use client";

// Lê as configurações do painel (/api/config.php) uma vez por visita. Sem servidor, usa o padrão.
import { useSyncExternalStore } from "react";
import { CONFIG_PADRAO, mesclarConfig, type ConfigApp } from "./config-app";
import { api } from "./acesso";
import { LANCAMENTO } from "./loja";

type Estado = { config: ConfigApp; lancamento: boolean; carregado: boolean };
const INICIAL: Estado = { config: CONFIG_PADRAO, lancamento: LANCAMENTO, carregado: false };
let estado = INICIAL;
let pedido = false;
const ouvintes = new Set<() => void>();

async function buscar() {
  try {
    const r = await fetch(api("config.php"), { cache: "no-store" });
    if (!r.ok) throw new Error();
    const j = (await r.json()) as Partial<ConfigApp> & { lancamento?: boolean };
    estado = { config: mesclarConfig({ ...j, lancamento: "env" }), lancamento: Boolean(j.lancamento), carregado: true };
  } catch {
    estado = { ...estado, carregado: true };
  }
  ouvintes.forEach((l) => l());
}

export function useConfigApp() {
  return useSyncExternalStore(
    (cb) => {
      ouvintes.add(cb);
      if (!pedido && typeof window !== "undefined") {
        pedido = true;
        void buscar();
      }
      return () => ouvintes.delete(cb);
    },
    () => estado,
    () => INICIAL,
  );
}
