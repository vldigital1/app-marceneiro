"use client";

// As ferramentas do app em ícones grandes (início e menu "Mais"), no estilo de app de celular.
import Link from "next/link";
import { useMemo } from "react";
import { useAcesso } from "@/lib/acesso";
import { withBase } from "@/lib/base";
import { LOJA } from "@/lib/loja";
import { useOrcamentos } from "@/lib/orcamentos";
import { calcularPendencias } from "./orcamento/Acompanhamento";

const P = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export const ICONES = {
  projetos: (
    <svg viewBox="0 0 24 24" {...P}>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
    </svg>
  ),
  medida: (
    <svg viewBox="0 0 24 24" {...P}>
      <path d="m4 20 3-1 13-13-2-2L5 17z" />
      <path d="M7 17l2 2M10 14l2 2M13 11l2 2M16 8l2 2" />
    </svg>
  ),
  orcamento: (
    <svg viewBox="0 0 24 24" {...P}>
      <path d="M7 3h7l4 4v14H7z" />
      <path d="M14 3v4h4M10 12h5M10 16h5" />
    </svg>
  ),
  retornos: (
    <svg viewBox="0 0 24 24" {...P}>
      <path d="M20 12a8 8 0 1 1-3-6.2" />
      <path d="M20 4v5h-5" />
      <path d="M9 12h6M12 9v6" />
    </svg>
  ),
  vitrine: (
    <svg viewBox="0 0 24 24" {...P}>
      <path d="M3 9.5 5 4h14l2 5.5" />
      <path d="M3 9.5a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
      <path d="M5 12v8h14v-8M10 20v-5h4v5" />
    </svg>
  ),
  mdf: (
    <svg viewBox="0 0 24 24" {...P}>
      <path d="M4 20V10M10 20V4M16 20v-8M22 20H2" />
      <path d="m3 7 5-3 6 4 7-5" />
    </svg>
  ),
  plano: (
    <svg viewBox="0 0 24 24" {...P}>
      <rect x="3" y="4" width="18" height="16" rx="1.5" />
      <path d="M3 12h10M13 4v16M13 9h8" />
    </svg>
  ),
  aulas: (
    <svg viewBox="0 0 24 24" {...P}>
      <path d="M3 8.5 12 4l9 4.5-9 4.5z" />
      <path d="M7 10.6V15c0 1.4 2.2 3 5 3s5-1.6 5-3v-4.4M21 8.5V14" />
    </svg>
  ),
  oficina: (
    <svg viewBox="0 0 24 24" {...P}>
      <path d="M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z" />
    </svg>
  ),
  garantia: (
    <svg viewBox="0 0 24 24" {...P}>
      <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  ),
  videos: (
    <svg viewBox="0 0 24 24" {...P}>
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="m10 9.2 5 2.8-5 2.8z" fill="currentColor" />
    </svg>
  ),
  cadeado: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
    >
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  ),
};

export type Ferramenta = {
  id: keyof typeof ICONES;
  href: string;
  nome: string;
  desc: string;
  cor: string;
  novo?: boolean;
  pago?: boolean;
  plain?: boolean;
  badge?: "retornos";
};

// cores: fundo suave + ícone forte (sem roxo/rosa)
export const FERRAMENTAS: Ferramenta[] = [
  {
    id: "projetos",
    href: "/catalogo/",
    nome: "Projetos",
    desc: "2.000 projetos com lista de corte",
    cor: "bg-amber-100 text-amber-800",
  },
  {
    id: "medida",
    href: "/configurador/",
    nome: "Sob medida",
    desc: "Monte nas medidas do cliente",
    cor: "bg-orange-100 text-orange-700",
    pago: true,
  },
  {
    id: "orcamento",
    href: "/orcamento/",
    nome: "Orçamento",
    desc: "PDF com a sua logo",
    cor: "bg-stone-200 text-stone-800",
    pago: true,
  },
  {
    id: "retornos",
    href: "/orcamento/?aba=retornos",
    nome: "Retornos",
    desc: "Mensagens prontas",
    cor: "bg-emerald-100 text-emerald-700",
    novo: true,
    pago: true,
    badge: "retornos",
  },
  {
    id: "vitrine",
    href: "/vitrine/",
    nome: "Vitrine",
    desc: "Sua página de clientes",
    cor: "bg-sky-100 text-sky-700",
    novo: true,
    pago: true,
  },
  {
    id: "mdf",
    href: "/precos-mdf/",
    nome: "Preço do MDF",
    desc: "Na sua cidade",
    cor: "bg-lime-100 text-lime-800",
    novo: true,
    pago: true,
  },
  {
    id: "plano",
    href: "/plano-de-corte/",
    nome: "Plano de corte",
    desc: "Otimize a chapa",
    cor: "bg-yellow-100 text-yellow-800",
    plain: true,
  },
  {
    id: "aulas",
    href: "/aulas/",
    nome: "Aulas",
    desc: "7 módulos com pontos",
    cor: "bg-teal-100 text-teal-700",
  },
  {
    id: "garantia",
    href: "/orcamento/?aba=retornos",
    nome: "Garantia",
    desc: "Certificado e pós-venda",
    cor: "bg-cyan-100 text-cyan-800",
    novo: true,
    pago: true,
  },
  ...(LOJA
    ? []
    : [
        {
          id: "videos" as const,
          href: "/videos/",
          nome: "Vídeos",
          desc: "Aulas em vídeo",
          cor: "bg-red-100 text-red-700",
        },
      ]),
  {
    id: "oficina",
    href: "/membro/",
    nome: "Minha oficina",
    desc: "Favoritos e salvos",
    cor: "bg-stone-100 text-bark-800",
  },
];

/** Quantos clientes esperam mensagem (orçamentos salvos neste aparelho). */
export function usePendencias() {
  const { orcamentos, clientes } = useOrcamentos();
  return useMemo(
    () => calcularPendencias(orcamentos, clientes).length,
    [orcamentos, clientes],
  );
}

function Bloco({
  f,
  bloqueado,
  contagem,
  compacto,
}: {
  f: Ferramenta;
  bloqueado: boolean;
  contagem: number;
  compacto: boolean;
}) {
  const corpo = (
    <>
      <span
        className={`relative flex items-center justify-center rounded-2xl ${f.cor} ${compacto ? "h-14 w-14" : "h-16 w-16 sm:h-[72px] sm:w-[72px]"} shadow-sm transition-transform group-active:scale-95 group-hover:-translate-y-0.5`}
      >
        <span className={compacto ? "h-7 w-7" : "h-8 w-8"}>{ICONES[f.id]}</span>
        {contagem > 0 && (
          <span className="absolute -top-1.5 -right-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-[#25D366] px-1.5 text-xs font-bold text-white ring-2 ring-white">
            {contagem}
          </span>
        )}
        {bloqueado && contagem === 0 && (
          <span className="absolute -right-1 -bottom-1 flex h-5 w-5 items-center justify-center rounded-full bg-bark-900 p-1 text-wood-300 ring-2 ring-white">
            {ICONES.cadeado}
          </span>
        )}
        {f.novo && !bloqueado && contagem === 0 && (
          <span className="absolute -top-2 -right-2 rounded-full bg-wood-500 px-1.5 py-0.5 text-[9px] font-extrabold tracking-wide text-white uppercase ring-2 ring-white">
            novo
          </span>
        )}
      </span>
      <span className="mt-2 block text-center text-[13px] leading-tight font-semibold text-bark-900">
        {f.nome}
      </span>
      {!compacto && (
        <span className="mt-0.5 hidden text-center text-[11px] leading-tight text-bark-500 sm:block">
          {f.desc}
        </span>
      )}
    </>
  );
  const cls =
    "group flex flex-col items-center rounded-2xl px-1 py-2 focus-visible:ring-2 focus-visible:ring-wood-400 focus-visible:outline-none";
  return f.plain ? (
    <a href={withBase(f.href)} className={cls}>
      {corpo}
    </a>
  ) : (
    <Link href={f.href} className={cls}>
      {corpo}
    </Link>
  );
}

/** Grade de ícones. `compacto` = versão do menu "Mais". */
export function GradeFerramentas({
  compacto = false,
  sem = [],
}: {
  compacto?: boolean;
  sem?: string[];
}) {
  const { liberado, carregando } = useAcesso();
  const pend = usePendencias();
  const lista = FERRAMENTAS.filter((f) => !sem.includes(f.id));
  return (
    <div
      className={`grid gap-x-1 gap-y-3 ${compacto ? "grid-cols-4" : "grid-cols-3 sm:grid-cols-5 lg:grid-cols-9"}`}
    >
      {lista.map((f) => (
        <Bloco
          key={f.id}
          f={f}
          compacto={compacto}
          bloqueado={LOJA && Boolean(f.pago) && !liberado && !carregando}
          contagem={f.badge === "retornos" ? pend : 0}
        />
      ))}
    </div>
  );
}
