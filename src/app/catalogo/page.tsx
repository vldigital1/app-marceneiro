import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CatalogView } from "@/components/CatalogView";
import { GridSkeleton } from "@/components/Skeletons";
import { getCards } from "@/data";
import { familiaDoProjeto } from "@/data/familias";
import { CATEGORIES } from "@/lib/taxonomy";

export const metadata: Metadata = {
  title: "Projetos de móveis com medidas e lista de corte",
  description: "Projetos de marcenaria com lista de corte, materiais e montagem. Filtre por categoria, material, nível e ambiente.",
};

export default function CatalogoPage() {
  const items = getCards().map((c) => {
    const f = familiaDoProjeto(c.slug);
    return f ? { ...c, familia: f.id, familiaTotal: f.total } : c;
  });
  return (
    <div className="container-page py-6 lg:py-10">
      <header className="mb-5 lg:mb-8">
        <h1 className="text-3xl lg:text-4xl">Catálogo de projetos</h1>
        <p className="mt-2 max-w-2xl text-bark-700">
          Cada ficha traz medidas finais, lista de material com perda, lista de corte com sentido do veio, ferragens e montagem passo a passo.
        </p>
      </header>
      {/* os filtros leem a URL no navegador; o skeleton aparece enquanto isso carrega */}
      <Suspense
        fallback={
          <div className="grid gap-8 lg:grid-cols-[250px_1fr]">
            <div className="hidden space-y-4 lg:block">
              {Array.from({ length: 5 }, (_, i) => (
                <div key={i} className="h-14 animate-pulse rounded-lg bg-wood-100" />
              ))}
            </div>
            <GridSkeleton />
          </div>
        }
      >
        <CatalogView items={items} />
      </Suspense>
      {/* índice simples: leva o Google (e quem preferir lista) a todos os projetos */}
      <section className="mt-16">
        <h2 className="mb-4 text-2xl">Todos os projetos por categoria</h2>
        <div className="space-y-2">
          {Object.entries(CATEGORIES)
            .map(([k, nome]) => ({ k, nome, lista: items.filter((p) => p.category === k) }))
            .filter((g) => g.lista.length)
            .map((g) => (
              <details key={g.k} className="app-card p-4">
                <summary className="cursor-pointer font-semibold">
                  {g.nome} ({g.lista.length})
                </summary>
                <Link href={`/catalogo/${g.k}/`} prefetch={false} className="mt-3 inline-block text-sm font-semibold text-wood-600 hover:underline">
                  Ver a página de {g.nome.toLowerCase()} →
                </Link>
                <ul className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
                  {g.lista.map((p) => (
                    <li key={p.slug}>
                      <Link href={`/projetos/${p.slug}/`} prefetch={false} className="hover:underline">
                        {p.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
        </div>
      </section>
    </div>
  );
}
