// Vitrine pública do marceneiro (só na Vercel: lê o banco a cada visita).
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DenunciarVitrine } from "@/components/DenunciarVitrine";
import { PedirOrcamento } from "@/components/PedirOrcamento";
import { vitrinePorSlug } from "@/lib/recursos.server";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };
const foto = (id: string) => `/api/foto.php?id=${id}`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const v = await vitrinePorSlug((await params).slug).catch(() => null);
  if (!v) return { title: "Vitrine não encontrada" };
  const titulo = `${v.nome} — Marcenaria em ${v.cidade}/${v.uf}`;
  const desc = v.sobre || `Móveis planejados e sob medida em ${v.cidade}/${v.uf}. Veja os trabalhos e peça seu orçamento pelo WhatsApp.`;
  const img = v.fotos[0] ?? v.logo;
  return { title: titulo, description: desc.slice(0, 160), openGraph: { title: titulo, description: desc.slice(0, 160), images: img ? [foto(img)] : undefined } };
}

export default async function VitrinePublica({ params }: Props) {
  const v = await vitrinePorSlug((await params).slug).catch(() => null);
  if (!v) notFound();
  return (
    <div className="pb-16">
      <section className="wood-grain text-wood-50">
        <div className="container-page max-w-4xl py-10 sm:py-14">
          <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
            {v.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={foto(v.logo)} alt={`Logo ${v.nome}`} className="h-24 w-24 rounded-2xl bg-white object-contain p-2" />
            ) : (
              <span className="flex h-24 w-24 items-center justify-center rounded-2xl bg-wood-400 font-display text-4xl text-bark-950">{v.nome.slice(0, 1)}</span>
            )}
            <div>
              <h1 className="font-display text-4xl text-wood-50 sm:text-5xl">{v.nome}</h1>
              <p className="mt-1 text-wood-100/85">
                Marcenaria em {v.cidade}/{v.uf}
                {v.instagram && (
                  <>
                    {" · "}
                    <a href={`https://instagram.com/${v.instagram}`} target="_blank" rel="noopener noreferrer" className="underline">
                      @{v.instagram}
                    </a>
                  </>
                )}
              </p>
              {v.servicos.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {v.servicos.map((s) => (
                    <span key={s} className="rounded-full bg-white/10 px-3 py-1 text-sm">
                      {s}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="container-page grid max-w-4xl gap-8 py-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {v.sobre && <p className="text-lg leading-relaxed whitespace-pre-line text-bark-800">{v.sobre}</p>}
          {v.fotos.length > 0 ? (
            <div className="grid grid-cols-2 gap-2 sm:gap-3">
              {v.fotos.map((f, i) => (
                <a key={f} href={foto(f)} target="_blank" rel="noopener noreferrer" className={`overflow-hidden rounded-2xl bg-stone-100 ${i === 0 ? "col-span-2 aspect-[16/10]" : "aspect-square"}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={foto(f)} alt={`Trabalho de ${v.nome}`} loading={i > 1 ? "lazy" : "eager"} className="h-full w-full object-cover" />
                </a>
              ))}
            </div>
          ) : (
            <p className="rounded-2xl bg-wood-50 p-6 text-center text-bark-600">Fotos dos trabalhos em breve.</p>
          )}
        </div>
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-3xl border border-bark-900/10 bg-white p-5 shadow-[0_8px_30px_-12px_rgba(36,24,15,0.25)]">
            <h2 className="font-display text-2xl text-bark-900">Peça seu orçamento</h2>
            <p className="mt-1 mb-4 text-sm text-bark-600">Conte o que precisa e fale direto com {v.nome}.</p>
            <PedirOrcamento whatsapp={v.whatsapp} marcenaria={v.nome} />
          </div>
          <p className="mt-4 text-center text-xs text-bark-500">
            Vitrine criada no{" "}
            <Link href="/" className="font-semibold underline">
              App do Marceneiro
            </Link>
            {" · "}
            <Link href={`/marceneiros/?uf=${v.uf}`} className="underline">
              outros marceneiros em {v.uf}
            </Link>
          </p>
          <DenunciarVitrine slug={v.slug} />
        </aside>
      </div>
    </div>
  );
}
