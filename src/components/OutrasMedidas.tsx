"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FamiliaResumo, Variacao } from "@/data/familias";
import { buscarBloqueado, useAcesso } from "@/lib/acesso";
import { LOJA } from "@/lib/loja";
import { urlPlanoDeCorte } from "@/lib/plano-url";
import { GRAIN_LABEL, costRange, dims } from "@/lib/taxonomy";
import { UnlockBox } from "./UnlockBox";

const INICIAL = 9;
const cm = (mm: number) => (mm / 10).toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** "Outros tamanhos e cores": as variações do PDF de 2.000 projetos ligadas a este modelo. */
export function OutrasMedidas({ familia }: { familia: FamiliaResumo }) {
  const acesso = useAcesso();
  const livre = acesso.liberado || LOJA;
  const [filtro, setFiltro] = useState("");
  const [todas, setTodas] = useState(false);
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const [dados, setDados] = useState<Variacao[] | null>(null);
  const [falhou, setFalhou] = useState(false);
  const painel = useRef<HTMLDivElement>(null);

  const lista = useMemo(() => {
    const termos = semAcento(filtro).split(/\s+/).filter(Boolean);
    if (!termos.length) return familia.opcoes;
    return familia.opcoes.filter((o) => {
      const t = semAcento(`${o.title} ${o.w / 10} ${o.h / 10} ${o.w} ${o.h}`);
      return termos.every((x) => t.includes(x));
    });
  }, [filtro, familia.opcoes]);
  const visiveis = todas || filtro ? lista : lista.slice(0, INICIAL);

  useEffect(() => {
    if (!escolhida || !livre || dados || falhou) return;
    void buscarBloqueado<Variacao[]>("projeto", `var-${familia.id}`).then((r) => (r ? setDados(r) : setFalhou(true)));
  }, [escolhida, livre, dados, falhou, familia.id]);

  const escolher = (slug: string) => setEscolhida(slug);

  const v = escolhida && dados ? dados.find((x) => x.slug === escolhida) : null;

  // depois que a ficha aparece, leva a tela até ela (no celular a lista é comprida)
  useEffect(() => {
    if (v) painel.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [v]);

  return (
    <section id="medidas" className="mt-12 scroll-mt-24 border-t border-bark-900/10 pt-8">
      <h2 className="text-2xl">Outros tamanhos e cores</h2>
      <p className="mt-1 text-bark-700">
        Mais <span className="num font-semibold text-bark-900">{familia.total}</span> medidas prontas deste modelo, cada uma com a sua lista de corte
      </p>

      <label className="mt-5 block max-w-md">
        <span className="sr-only">Filtrar medidas</span>
        <input type="search" value={filtro} onChange={(e) => setFiltro(e.target.value)} placeholder="Filtrar: 80, carvalho, 2 portas" className="input text-base sm:text-sm" />
      </label>

      <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {visiveis.map((o) => (
          <li key={o.slug}>
            <button
              type="button"
              onClick={() => escolher(o.slug)}
              aria-pressed={escolhida === o.slug}
              className={`w-full rounded-lg border px-4 py-3 text-left transition-colors ${escolhida === o.slug ? "border-wood-500 bg-wood-100" : "border-bark-900/10 bg-white hover:border-wood-400"}`}
            >
              <span className="block text-sm font-medium text-bark-900">{o.title}</span>
              <span className="num mt-0.5 block text-xs text-bark-600">
                larg. {cm(o.w)} · alt. {cm(o.h)} · prof. {cm(o.d)} cm
              </span>
            </button>
          </li>
        ))}
      </ul>
      {!filtro && !todas && lista.length > INICIAL && (
        <button type="button" onClick={() => setTodas(true)} className="btn-ghost mt-3">
          Ver todas as {lista.length} medidas
        </button>
      )}
      {filtro && lista.length === 0 && <p className="mt-3 text-sm text-bark-600">Nenhuma medida com esse filtro</p>}

      <div ref={painel} className="scroll-mt-24">
        {escolhida && !livre && !acesso.carregando && (
          <div className="mt-8 max-w-2xl">
            <UnlockBox titulo="Medidas do app completo" texto="A lista de corte, os materiais e a montagem de cada medida fazem parte do app completo." />
          </div>
        )}
        {escolhida && livre && !v && !falhou && <div className="mt-8 h-72 animate-pulse rounded-xl bg-wood-100" />}
        {falhou && <p className="mt-8 rounded-xl bg-wood-100 p-5">Não foi possível carregar esta medida. Verifique sua internet e tente de novo.</p>}
        {v && <FichaVariacao v={v} />}
      </div>
    </section>
  );
}

function FichaVariacao({ v }: { v: Variacao }) {
  const plano = urlPlanoDeCorte(v.title, v.cutList);
  const pecas = v.cutList.reduce((s, c) => s + c.quantity, 0);
  return (
    <article className="mt-8 rounded-xl border border-bark-900/10 bg-white p-4 sm:p-6">
      <div className="grid gap-6 md:grid-cols-[minmax(0,240px)_1fr]">
        {v.images[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={v.images[0]} alt={`${v.title} em 3D`} className="mx-auto aspect-square w-full max-w-[240px] rounded-lg bg-[#fbf8f2] object-contain" loading="lazy" />
        ) : null}
        <div className="min-w-0">
          <h3 className="text-xl">{v.title}</h3>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            {[
              ["Medidas finais", dims(v.heightMm, v.widthMm, v.depthMm)],
              ["Custo estimado", costRange(v.costMin, v.costMax)],
              ["Tempo estimado", v.estimatedTime],
              ["Peças no corte", `${pecas} peças`],
            ].map(([k, val]) => (
              <div key={k} className="rounded-lg border border-bark-900/10 p-3">
                <dt className="text-xs text-bark-600">{k}</dt>
                <dd className="num mt-0.5 font-semibold text-bark-900">{val}</dd>
              </div>
            ))}
          </dl>
          {plano && (
            <a href={plano} className="btn-ghost mt-4 w-full sm:w-auto">
              Otimizar corte desta medida
            </a>
          )}
        </div>
      </div>

      <h4 className="mt-8 mb-3 text-lg">Lista de corte</h4>
      <ul className="divide-y divide-bark-900/10 rounded-xl border border-bark-900/10 sm:hidden">
        {v.cutList.map((c, i) => (
          <li key={i} className="px-4 py-3">
            <div className="flex items-baseline justify-between gap-3">
              <p className="min-w-0 font-medium text-bark-900">{c.pieceName}</p>
              <p className="num shrink-0 text-sm text-bark-600">{c.quantity}×</p>
            </div>
            <p className="num mt-1 text-lg font-semibold text-bark-900">
              {c.length} × {c.width} <span className="text-sm font-normal text-bark-600">× {c.thickness} mm</span>
            </p>
            <p className="text-sm text-bark-600">
              {c.material} · veio {GRAIN_LABEL[c.grainDirection].toLowerCase()}
            </p>
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto rounded-xl border border-bark-900/10 sm:block">
        <table className="table-tech">
          <thead>
            <tr>
              <th>Peça</th>
              <th className="text-right">Qtd</th>
              <th className="text-right">Compr.</th>
              <th className="text-right">Larg.</th>
              <th className="text-right">Esp.</th>
              <th>Veio</th>
              <th>Material</th>
            </tr>
          </thead>
          <tbody>
            {v.cutList.map((c, i) => (
              <tr key={i}>
                <td className="font-medium">{c.pieceName}</td>
                <td className="num text-right">{c.quantity}</td>
                <td className="num text-right">{c.length}</td>
                <td className="num text-right">{c.width}</td>
                <td className="num text-right">{c.thickness}</td>
                <td>{GRAIN_LABEL[c.grainDirection]}</td>
                <td className="text-bark-600">{c.material}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-8 grid gap-8 md:grid-cols-2">
        <div>
          <h4 className="mb-3 text-lg">Materiais</h4>
          <ul className="space-y-2 text-sm">
            {v.materialsList.map((m) => (
              <li key={m.item + m.material}>
                <span className="font-medium text-bark-900">{m.item}</span>
                <span className="text-bark-700"> · {m.material}</span>
                <span className="num block text-bark-600">{m.quantity}</span>
              </li>
            ))}
          </ul>
        </div>
        {v.hardware.length > 0 && (
          <div>
            <h4 className="mb-3 text-lg">Ferragens</h4>
            <ul className="space-y-1 text-sm">
              {v.hardware.map((h) => (
                <li key={h.item} className="flex justify-between gap-4 border-b border-bark-900/10 py-1.5">
                  <span className="text-bark-800">{h.item}</span>
                  <span className="num shrink-0 text-bark-600">{h.quantity}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {v.assemblySteps.length > 0 && (
        <details className="mt-8 rounded-lg border border-bark-900/10 p-4">
          <summary className="cursor-pointer font-medium text-bark-900">Montagem passo a passo ({v.assemblySteps.length} passos)</summary>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-bark-800">
            {v.assemblySteps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        </details>
      )}
    </article>
  );
}
