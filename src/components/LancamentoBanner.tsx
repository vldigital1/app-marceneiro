"use client";

// Faixas do topo (início e catálogo):
//   • aviso escrito no painel /admin/ (texto + botão opcional)
//   • lançamento: tudo liberado por tempo limitado + convite para avaliar
// Sem prometer nada em troca da avaliação (regra da Google Play).
import { useConfigApp } from "@/lib/config-cliente";
import { LINK_PLAY } from "@/lib/loja";

export function LancamentoBanner({ className = "" }: { className?: string }) {
  const { config, lancamento } = useConfigApp();
  const aviso = config.aviso;
  if (!lancamento && !(aviso.ativo && aviso.texto)) return null;
  return (
    <div className={`space-y-2 ${className}`}>
      {aviso.ativo && aviso.texto && (
        <div className="flex flex-col gap-3 rounded-2xl border border-wood-400/50 bg-wood-50 p-4 text-bark-900 sm:flex-row sm:items-center">
          <p className="min-w-0 flex-1 text-sm font-semibold">{aviso.texto}</p>
          {aviso.link && aviso.rotulo && (
            <a href={aviso.link} className="shrink-0 rounded-full bg-bark-900 px-5 py-2.5 text-center text-sm font-semibold text-wood-50" {...(aviso.link.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
              {aviso.rotulo}
            </a>
          )}
        </div>
      )}
      {lancamento && (
        <div className="flex flex-col gap-3 rounded-2xl bg-bark-900 p-4 text-wood-50 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="font-display text-lg leading-tight">Lançamento: tudo liberado grátis</p>
            <p className="mt-0.5 text-sm text-wood-100/80">Sob medida, orçamentos, vitrine e preço do MDF estão abertos por tempo limitado. Aproveite!</p>
          </div>
          <a href={LINK_PLAY} target="_blank" rel="noopener noreferrer" className="shrink-0 rounded-full bg-wood-400 px-5 py-2.5 text-center text-sm font-semibold text-bark-950">
            Avaliar o app na Play Store
          </a>
        </div>
      )}
    </div>
  );
}
