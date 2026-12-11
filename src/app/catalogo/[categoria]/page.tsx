// Página de cada categoria: lista no HTML (o Google lê) com medidas de cada projeto.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { getCards } from "@/data";
import { CATEGORIA_SEO, ldTrilha } from "@/lib/seo";
import { CATEGORIES, DIFFICULTIES, MATERIALS, dims, label } from "@/lib/taxonomy";

export const dynamicParams = false;

type P = { params: Promise<{ categoria: string }> };

const daCategoria = (c: string) => getCards().filter((p) => p.category === c);

export function generateStaticParams() {
  return Object.keys(CATEGORIA_SEO)
    .filter((c) => daCategoria(c).length)
    .map((categoria) => ({ categoria }));
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const c = (await params).categoria;
  const s = CATEGORIA_SEO[c];
  if (!s) return {};
  return { title: { absolute: s.titulo }, description: `${daCategoria(c).length} projetos com medidas, material e nível de dificuldade. ${s.intro}`.slice(0, 158) };
}

export default async function CategoriaPage({ params }: P) {
  const c = (await params).categoria;
  const s = CATEGORIA_SEO[c];
  const itens = daCategoria(c);
  if (!s || !itens.length) notFound();
  const nome = label(CATEGORIES, c);
  const faceis = itens.filter((p) => p.difficulty === "iniciante").length;
  const livres = itens.filter((p) => !p.locked).length;
  return (
    <div className="container-page py-8">
      <JsonLd dados={ldTrilha([["Catálogo", "/catalogo/"], [nome, `/catalogo/${c}/`]])} />
      <nav className="mb-5 text-sm text-bark-600" aria-label="Trilha">
        <Link href="/catalogo/" className="hover:text-wood-600">
          Catálogo
        </Link>
        <span className="mx-2">/</span>
        {nome}
      </nav>
      <h1 className="text-3xl lg:text-4xl">{s.titulo}</h1>
      <p className="mt-3 max-w-2xl text-bark-700">{s.intro}</p>
      <p className="mt-2 max-w-2xl text-bark-700">
        São {itens.length} projetos{faceis ? `, ${faceis} para iniciantes` : ""}
        {livres ? ` e ${livres} ${livres === 1 ? "liberado" : "liberados"} de graça` : ""}.
      </p>
      <Link href={`/catalogo/?categoria=${c}`} className="btn-cta mt-5">
        Filtrar no catálogo
      </Link>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {itens.map((p) => (
          <li key={p.slug}>
            <Link href={`/projetos/${p.slug}/`} className="card flex h-full gap-4 p-4 transition hover:shadow-(--shadow-lift)">
              {p.images[0] && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.images[0]} alt={`Desenho 3D: ${p.title}`} width={96} height={72} loading="lazy" className="h-18 w-24 shrink-0 rounded-lg bg-wood-100 object-cover" />
              )}
              <span>
                <span className="block font-semibold text-bark-900">{p.title}</span>
                <span className="num mt-1 block text-sm text-bark-700">{dims(p.heightMm, p.widthMm, p.depthMm)}</span>
                <span className="mt-1 block text-xs text-bark-600">
                  {label(MATERIALS, p.primaryMaterial)} · {label(DIFFICULTIES, p.difficulty)}
                  {p.locked ? "" : " · grátis"}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
