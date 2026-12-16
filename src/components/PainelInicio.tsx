"use client";

// Topo da tela inicial no estilo de app: saudação, busca, ferramentas em ícones e o que fazer hoje.
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAcesso } from "@/lib/acesso";
import { LOJA } from "@/lib/loja";
import { brl, totais, useOrcamentos } from "@/lib/orcamentos";
import { GradeFerramentas, usePendencias } from "./Ferramentas";
import { SearchBox } from "./SearchBox";

function saudacao() {
  const h = new Date().getHours();
  return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}

export function PainelInicio({ projetos }: { projetos: number }) {
  const { empresa, orcamentos } = useOrcamentos();
  const { liberado, carregando, motivo } = useAcesso();
  const pend = usePendencias();
  const [oi, setOi] = useState("Olá");
  useEffect(() => setOi(saudacao()), []);

  const abertos = orcamentos.filter((o) => o.status === "enviado");
  const fechados = orcamentos.filter(
    (o) => o.status === "aprovado" || o.status === "entregue",
  );
  const vendido = fechados.reduce((s, o) => s + totais(o).total, 0);

  return (
    <section className="relative">
      {/* faixa escura com saudação e busca */}
      <div className="wood-grain text-wood-50">
        <div className="container-page pt-6 pb-20 sm:pt-10 sm:pb-24">
          <p className="text-sm text-wood-200/80">{oi} 👋</p>
          <h1 className="mt-1 font-display text-3xl leading-tight sm:text-4xl">
            {empresa.nome ? empresa.nome : "O que vamos fazer hoje?"}
          </h1>
          <p className="mt-1 text-sm text-wood-100/75">
            {projetos.toLocaleString("pt-BR")} projetos, orçamento, vitrine e plano de corte num só app.
          </p>
          <div className="mt-5">
            <SearchBox size="md" />
          </div>
        </div>
      </div>

      {/* cartão das ferramentas, sobreposto à faixa */}
      <div className="container-page -mt-14 sm:-mt-16">
        <div className="rounded-3xl border border-bark-900/[0.07] bg-white p-3 shadow-(--shadow-lift) sm:p-5">
          <div className="mb-1 flex items-center justify-between px-1">
            <h2 className="font-display text-lg text-bark-900">Ferramentas</h2>
            {LOJA && !carregando && !liberado && (
              <Link
                href="/membro/"
                className="rounded-full bg-wood-500 px-3 py-1 text-xs font-bold text-white"
              >
                3 dias grátis
              </Link>
            )}
            {LOJA && motivo === "lancamento" && (
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">
                Tudo liberado no lançamento
              </span>
            )}
          </div>
          <GradeFerramentas sem={["oficina"]} />
        </div>

        {/* o que fazer hoje */}
        {pend > 0 && (
          <Link
            href="/orcamento/?aba=retornos"
            className="mt-4 flex items-center gap-4 rounded-3xl bg-[#25D366] p-4 text-white shadow-lg shadow-emerald-500/25 active:scale-[0.99]"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 font-display text-2xl">
              {pend}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">
                {pend === 1
                  ? "1 cliente esperando mensagem"
                  : `${pend} clientes esperando mensagem`}
              </span>
              <span className="block text-sm text-white/85">
                Mensagens prontas para mandar no WhatsApp
              </span>
            </span>
            <span className="text-2xl" aria-hidden>
              →
            </span>
          </Link>
        )}

        {orcamentos.length > 0 && (
          <Link
            href="/orcamento/"
            className="mt-4 grid grid-cols-3 gap-2 rounded-3xl border border-bark-900/[0.07] bg-white p-3 text-center shadow-(--shadow-card)"
          >
            {[
              ["Em aberto", String(abertos.length)],
              ["Fechados", String(fechados.length)],
              ["Vendido", brl(vendido)],
            ].map(([k, v]) => (
              <span key={k}>
                <span className="block truncate font-display text-lg text-bark-900 sm:text-2xl">
                  {v}
                </span>
                <span className="block text-[11px] font-semibold tracking-wide text-bark-500 uppercase">
                  {k}
                </span>
              </span>
            ))}
          </Link>
        )}
      </div>
    </section>
  );
}
