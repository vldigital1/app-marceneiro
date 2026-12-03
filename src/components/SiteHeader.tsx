"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { withBase } from "@/lib/base";
import { Logo } from "./Logo";
import { LOJA } from "@/lib/loja";
import { LINK_PLAY } from "@/lib/loja";
import { useConfigApp } from "@/lib/config-cliente";
import { useAcesso } from "@/lib/acesso";

// "Plano de corte" é uma página independente (standalone/plano-de-corte/index.html), por isso <a> comum
const NAV = [
  { href: "/catalogo", label: "Projetos" },
  { href: "/configurador", label: "Sob medida" },
  { href: "/aulas", label: "Aulas" },
  { href: "/orcamento", label: "Orçamento" },
  { href: "/vitrine", label: "Vitrine" },
  { href: "/precos-mdf", label: "Preço do MDF", extra: true },
  { href: "/videos", label: "Vídeos", extra: true },
  { href: "/plano-de-corte/", label: "Plano de corte", plain: true },
  { href: "/oferta", label: "Desbloquear" },
].filter((n) => !LOJA || (n.href !== "/oferta" && n.href !== "/videos"));

export function SiteHeader() {
  const pathname = usePathname();
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const { lancamento } = useConfigApp();
  const { liberado } = useAcesso();

  return (
    <header className="wood-grain sticky top-0 z-40 border-b border-black/30 text-wood-50">
      <div className="container-page flex h-14 items-center lg:h-16 justify-between gap-4">
        <Link href="/" className="shrink-0 whitespace-nowrap text-wood-50" aria-label="Página inicial">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Principal">
          {NAV.map((n) => {
            // telas médias (1024 px): esconde os itens "extra" para o menu caber numa linha
            const cls = `${"extra" in n && n.extra ? "hidden xl:block" : ""} rounded-md px-2 py-2 text-[13px] font-medium whitespace-nowrap transition-colors xl:px-3 xl:text-sm ${
              isActive(n.href) ? "bg-white/10 text-wood-300" : "text-wood-100/85 hover:bg-white/5 hover:text-wood-50"
            }`;
            return n.plain ? (
              <a key={n.href} href={withBase(n.href)} className={cls}>
                {n.label}
              </a>
            ) : (
              <Link key={n.href} href={n.href} className={cls}>
                {n.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Link href="/membro/" className="btn-wood py-2 whitespace-nowrap">
            Minha oficina
          </Link>
        </div>

        {lancamento ? (
          <a href={LINK_PLAY} target="_blank" rel="noopener noreferrer" className="rounded-full bg-wood-400 px-4 py-2 text-sm font-semibold text-bark-950 md:hidden">
            Avaliar
          </a>
        ) : (
          <Link href={LOJA ? "/membro/" : "/oferta/#pix"} className="rounded-full bg-wood-400 px-4 py-2 text-sm font-semibold text-bark-950 md:hidden">
            {LOJA ? (liberado ? "Minha conta" : "Assinar") : "Desbloquear"}
          </Link>
        )}
      </div>
    </header>
  );
}
