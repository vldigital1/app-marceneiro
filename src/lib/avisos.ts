"use client";

// Liga/desliga as notificações no celular (Web Push). O servidor guarda a inscrição e dispara o banco de mensagens.
import { useEffect, useState } from "react";
import { api } from "./acesso";
import { withBase } from "./base";

// chave pública (não é segredo); a privada fica só na Vercel (VAPID_PRIVATE)
const CHAVE = process.env.NEXT_PUBLIC_VAPID_PUBLIC || "BHzP7qe2Jg-b9Vm8W9PKAM0UKsm_oNdugieEU6924JIPxVamdIKGbS-35kGli0e2DKECsfRGbfp8VytrwUSNqVU";

const paraBytes = (b64: string) => {
  const s = atob((b64 + "=".repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
};

const suporta = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window && Boolean(CHAVE);

async function registro() {
  return navigator.serviceWorker.register(withBase("/sw-avisos.js"), { scope: withBase("/") });
}

export function useAvisos() {
  const [suportado, setSuportado] = useState(false);
  const [ligado, setLigado] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [negado, setNegado] = useState(false);

  useEffect(() => {
    if (!suporta()) return;
    setSuportado(true);
    setNegado(Notification.permission === "denied");
    void navigator.serviceWorker.getRegistration(withBase("/")).then(async (r) => setLigado(Boolean(await r?.pushManager.getSubscription())));
  }, []);

  const ligar = async () => {
    setOcupado(true);
    try {
      const permissao = await Notification.requestPermission();
      if (permissao !== "granted") {
        setNegado(permissao === "denied");
        return;
      }
      const r = await registro();
      await navigator.serviceWorker.ready;
      const sub = (await r.pushManager.getSubscription()) ?? (await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: paraBytes(CHAVE) }));
      const resp = await fetch(api("avisos.php"), { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ inscricao: sub.toJSON() }) });
      setLigado(resp.ok);
    } catch {
      setLigado(false);
    } finally {
      setOcupado(false);
    }
  };

  const desligar = async () => {
    setOcupado(true);
    try {
      const r = await navigator.serviceWorker.getRegistration(withBase("/"));
      const sub = await r?.pushManager.getSubscription();
      if (sub) {
        await fetch(api("avisos.php"), { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ acao: "sair", endpoint: sub.endpoint }) });
        await sub.unsubscribe();
      }
      setLigado(false);
    } finally {
      setOcupado(false);
    }
  };

  return { suportado, ligado, ocupado, negado, alternar: () => void (ligado ? desligar() : ligar()) };
}
