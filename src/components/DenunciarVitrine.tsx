"use client";

// Botão "Denunciar esta vitrine" (conteúdo de usuário precisa de canal de denúncia).
import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/acesso";
import { MOTIVOS_DENUNCIA } from "@/lib/config-app";

export function DenunciarVitrine({ slug }: { slug: string }) {
  const [aberto, setAberto] = useState(false);
  const [motivo, setMotivo] = useState(MOTIVOS_DENUNCIA[0]);
  const [detalhe, setDetalhe] = useState("");
  const [estado, setEstado] = useState<"" | "enviando" | "ok" | string>("");

  const enviar = async () => {
    setEstado("enviando");
    try {
      const r = await fetch(api("denunciar.php"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, motivo, detalhe }) });
      const j = (await r.json()) as { ok?: boolean; erro?: string };
      setEstado(j.ok ? "ok" : (j.erro ?? "Não foi possível enviar."));
    } catch {
      setEstado("Sem conexão. Tente de novo.");
    }
  };

  if (estado === "ok") return <p className="mt-3 text-center text-xs font-semibold text-leaf-700">Denúncia enviada. Vamos analisar em até 24 horas. Obrigado!</p>;
  if (!aberto)
    return (
      <p className="mt-3 text-center">
        <button type="button" onClick={() => setAberto(true)} className="text-xs text-bark-500 underline underline-offset-2">
          Denunciar esta vitrine
        </button>
      </p>
    );
  return (
    <div className="mt-3 space-y-2 rounded-2xl border border-bark-900/10 bg-white p-4 text-sm">
      <p className="font-semibold text-bark-900">Por que você quer denunciar?</p>
      {MOTIVOS_DENUNCIA.map((m) => (
        <label key={m} className="flex items-center gap-2 text-bark-700">
          <input type="radio" name="motivo" checked={motivo === m} onChange={() => setMotivo(m)} className="accent-bark-900" />
          {m}
        </label>
      ))}
      <textarea value={detalhe} onChange={(e) => setDetalhe(e.target.value)} maxLength={300} rows={2} placeholder="Detalhes (opcional)" className="w-full rounded-xl border border-bark-900/20 px-3 py-2" />
      <div className="flex gap-2">
        <button type="button" disabled={estado === "enviando"} onClick={() => void enviar()} className="rounded-xl bg-bark-900 px-4 py-2 font-semibold text-white disabled:opacity-60">
          {estado === "enviando" ? "Enviando…" : "Enviar denúncia"}
        </button>
        <button type="button" onClick={() => setAberto(false)} className="btn-ghost py-2 text-sm">
          Cancelar
        </button>
      </div>
      {estado && estado !== "enviando" && <p className="font-semibold text-red-600">{estado}</p>}
      <p className="text-xs text-bark-500">
        Veja as{" "}
        <Link href="/termos/#vitrine" className="underline">
          regras da vitrine
        </Link>
        .
      </p>
    </div>
  );
}
