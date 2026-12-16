"use client";

// Acesso ao conteúdo bloqueado. Quem decide é o servidor (api/*.php na Hostinger, rota de API na Vercel):
// a senha / a conta é conferida lá e o navegador só recebe um cookie assinado, que o JavaScript não lê.
import { useCallback, useSyncExternalStore } from "react";
import { withBase } from "./base";

export type Motivo = "lancamento" | "senha" | "cortesia" | "assinatura";
type Estado = {
  carregando: boolean;
  liberado: boolean;
  offline: boolean;
  motivo: Motivo | null;
  email: string | null;
  ate: string | null;
  /** o login com Google está configurado neste servidor? */
  conta: boolean;
  clienteGoogle: string;
  admin: boolean;
};

const VAZIO: Estado = { carregando: true, liberado: false, offline: false, motivo: null, email: null, ate: null, conta: false, clienteGoogle: "", admin: false };
let estado: Estado = VAZIO;
const ouvintes = new Set<() => void>();
let iniciado = false;

function set(next: Partial<Estado>) {
  estado = { ...estado, ...next };
  ouvintes.forEach((l) => l());
}

export const api = (arquivo: string) => withBase(`/api/${arquivo}`);

type Resposta = { liberado?: boolean; motivo?: Motivo; email?: string | null; ate?: string | null; conta?: boolean; clienteGoogle?: string; admin?: boolean };

export async function consultar() {
  try {
    const r = await fetch(api("status.php"), { credentials: "same-origin", cache: "no-store" });
    const j = (await r.json()) as Resposta;
    set({ carregando: false, liberado: Boolean(j.liberado), offline: false, motivo: j.motivo ?? null, email: j.email ?? null, ate: j.ate ?? null, conta: Boolean(j.conta), clienteGoogle: j.clienteGoogle ?? "", admin: Boolean(j.admin) });
  } catch {
    // sem backend (ex.: aberto direto do disco): tudo bloqueado continua bloqueado
    set({ carregando: false, liberado: false, offline: true });
  }
}

function subscribe(cb: () => void) {
  ouvintes.add(cb);
  if (!iniciado && typeof window !== "undefined") {
    iniciado = true;
    void consultar();
  }
  return () => ouvintes.delete(cb);
}

export function useAcesso() {
  const s = useSyncExternalStore(
    subscribe,
    () => estado,
    () => VAZIO,
  );

  const desbloquear = useCallback(async (senha: string): Promise<string | null> => {
    try {
      const r = await fetch(api("desbloquear.php"), {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ senha: senha.trim() }),
      });
      const j = (await r.json()) as { ok?: boolean; erro?: string };
      if (j.ok) {
        await consultar();
        return null;
      }
      return j.erro ?? "Senha incorreta.";
    } catch {
      return "Não foi possível falar com o servidor. Verifique sua internet.";
    }
  }, []);

  /** Recebe o token do botão "Entrar com Google" e abre a sessão no servidor. */
  const entrarGoogle = useCallback(async (credential: string): Promise<string | null> => {
    try {
      const r = await fetch(api("entrar.php"), { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ credential }) });
      const j = (await r.json()) as { ok?: boolean; erro?: string };
      if (!j.ok) return j.erro ?? "Não foi possível entrar.";
      await consultar();
      return null;
    } catch {
      return "Não foi possível falar com o servidor. Verifique sua internet.";
    }
  }, []);

  /** Manda ao servidor uma compra feita na Google Play para ele conferir e liberar. */
  const confirmarCompra = useCallback(async (sku: string, token: string): Promise<string | null> => {
    try {
      const r = await fetch(api("assinar.php"), { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sku, token }) });
      const j = (await r.json()) as { ok?: boolean; erro?: string };
      if (!j.ok) return j.erro ?? "Não foi possível confirmar a compra.";
      await consultar();
      return null;
    } catch {
      return "Não foi possível falar com o servidor. Verifique sua internet.";
    }
  }, []);

  const sair = useCallback(async () => {
    try {
      await fetch(api("sair.php"), { method: "POST", credentials: "same-origin" });
    } finally {
      await consultar();
    }
  }, []);

  /** Derruba a conta em todos os aparelhos (celular perdido, computador emprestado) e sai deste. */
  const sairTodos = useCallback(async () => {
    try {
      await fetch(api("sair-todos.php"), { method: "POST", credentials: "same-origin" });
    } finally {
      await consultar();
    }
  }, []);

  /** Exclui a conta: apaga do servidor o e-mail, a vitrine e os vínculos de acesso, e sai. */
  const excluirConta = useCallback(async (): Promise<string | null> => {
    try {
      const r = await fetch(api("excluir-conta.php"), { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirmar: "EXCLUIR" }) });
      const j = (await r.json()) as { ok?: boolean; erro?: string };
      if (!j.ok) return j.erro ?? "Não foi possível excluir a conta.";
      await consultar();
      return null;
    } catch {
      return "Não foi possível falar com o servidor. Verifique sua internet.";
    }
  }, []);

  return { ...s, desbloquear, entrarGoogle, confirmarCompra, sair, sairTodos, excluirConta };
}

/** Busca um conteúdo bloqueado (projeto, aula ou vídeo). Só responde com cookie válido. */
export async function buscarBloqueado<T>(tipo: "projeto" | "aula" | "video", id: string): Promise<T | null> {
  try {
    const r = await fetch(`${api("conteudo.php")}?tipo=${tipo}&id=${encodeURIComponent(id)}`, { credentials: "same-origin", cache: "no-store" });
    if (!r.ok) return null;
    return (await r.json()) as T;
  } catch {
    return null;
  }
}
