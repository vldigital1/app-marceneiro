"use client";

import { useEffect, useRef, useState } from "react";

type GIS = { accounts: { id: { initialize(o: object): void; renderButton(el: HTMLElement, o: object): void } } };

let carregando: Promise<void> | null = null;
function carregarGoogle() {
  carregando ??= new Promise<void>((ok, erro) => {
    if ((window as unknown as { google?: GIS }).google?.accounts) return ok();
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = () => ok();
    s.onerror = () => {
      carregando = null;
      erro(new Error("gsi"));
    };
    document.head.appendChild(s);
  });
  return carregando;
}

/** Botão oficial "Entrar com o Google". `onCredential` recebe o token para o servidor conferir. */
export function GoogleBotao({ clientId, onCredential }: { clientId: string; onCredential: (credential: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const cb = useRef(onCredential);
  cb.current = onCredential;
  const [falhou, setFalhou] = useState(false);

  useEffect(() => {
    let vivo = true;
    carregarGoogle()
      .then(() => {
        if (!vivo || !ref.current) return;
        const g = (window as unknown as { google: GIS }).google;
        g.accounts.id.initialize({ client_id: clientId, callback: (r: { credential: string }) => cb.current(r.credential), auto_select: false, ux_mode: "popup" });
        g.accounts.id.renderButton(ref.current, { type: "standard", theme: "outline", size: "large", text: "signin_with", shape: "pill", locale: "pt-BR", width: Math.min(300, ref.current.clientWidth || 300) });
      })
      .catch(() => vivo && setFalhou(true));
    return () => {
      vivo = false;
    };
  }, [clientId]);

  if (falhou) return <p className="text-sm text-red-500">Não foi possível carregar o login do Google. Verifique sua internet e recarregue a página.</p>;
  return <div ref={ref} className="flex min-h-[44px] w-full justify-center" />;
}
