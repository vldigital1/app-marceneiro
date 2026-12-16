"use client";

import { useAvisos } from "@/lib/avisos";

/** Botão discreto para ligar as notificações no celular (projetos, dicas e novidades). */
export function AtivarAvisos({ className = "" }: { className?: string }) {
  const { suportado, ligado, ocupado, negado, alternar } = useAvisos();
  if (!suportado) return null;
  return (
    <div className={`flex items-center justify-between gap-3 rounded-xl border border-bark-900/10 bg-white px-4 py-3 ${className}`}>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-bark-900">Avisos no celular</p>
        <p className="text-xs text-bark-600">{negado ? "Bloqueados nas configurações do celular" : "Projetos, dicas e novidades, poucas vezes por semana"}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={ligado}
        aria-label="Avisos no celular"
        disabled={ocupado || negado}
        onClick={alternar}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-50 ${ligado ? "bg-leaf-600" : "bg-bark-900/20"}`}
      >
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${ligado ? "translate-x-6" : "translate-x-1"}`} />
      </button>
    </div>
  );
}
