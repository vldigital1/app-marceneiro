"use client";

import { useState } from "react";

/** Formulário curto da vitrine: monta a mensagem e abre o WhatsApp do marceneiro. */
export function PedirOrcamento({ whatsapp, marcenaria }: { whatsapp: string; marcenaria: string }) {
  const [nome, setNome] = useState("");
  const [movel, setMovel] = useState("");
  const [bairro, setBairro] = useState("");
  const texto = `Olá, ${marcenaria}! Vi sua vitrine no App do Marceneiro e gostaria de um orçamento.${nome ? `\nNome: ${nome}` : ""}${movel ? `\nO que preciso: ${movel}` : ""}${bairro ? `\nBairro/cidade: ${bairro}` : ""}`;
  const campo = "w-full rounded-xl border border-bark-900/15 bg-white px-3.5 py-3 text-[15px] text-bark-900 placeholder:text-bark-500/70 focus:border-wood-500 focus:outline-none";
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        window.open(`https://wa.me/${whatsapp}?text=${encodeURIComponent(texto)}`, "_blank", "noopener");
      }}
      className="space-y-2"
    >
      <input className={campo} placeholder="Seu nome" value={nome} onChange={(e) => setNome(e.target.value)} />
      <input className={campo} placeholder="O que você precisa? (ex.: cozinha planejada)" value={movel} onChange={(e) => setMovel(e.target.value)} />
      <input className={campo} placeholder="Bairro / cidade" value={bairro} onChange={(e) => setBairro(e.target.value)} />
      <button className="w-full rounded-2xl bg-[#25D366] px-5 py-4 text-lg font-semibold text-white shadow-lg shadow-emerald-500/25">Pedir orçamento pelo WhatsApp</button>
      <p className="text-center text-xs text-bark-500">A conversa é direto com {marcenaria}. O orçamento é sem compromisso.</p>
    </form>
  );
}
