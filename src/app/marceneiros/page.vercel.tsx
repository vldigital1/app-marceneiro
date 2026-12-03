// Diretório público: clientes encontram marceneiros da cidade (só na Vercel).
import type { Metadata } from "next";
import Link from "next/link";
import { UFS } from "@/lib/config-app";
import { listarVitrines } from "@/lib/recursos.server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Encontre um marceneiro na sua cidade", description: "Marcenarias com portfólio de trabalhos e orçamento direto pelo WhatsApp." };

type Props = { searchParams: Promise<{ uf?: string; cidade?: string }> };

export default async function Marceneiros({ searchParams }: Props) {
  const { uf = "", cidade = "" } = await searchParams;
  const ufOk = UFS.includes(uf.toUpperCase()) ? uf.toUpperCase() : "";
  const lista = await listarVitrines({ uf: ufOk, cidade: ufOk ? cidade : "" }).catch(() => []);
  return (
    <div className="container-page max-w-5xl py-10">
      <h1 className="text-4xl text-bark-900">Encontre um marceneiro</h1>
      <p className="mt-2 max-w-2xl text-bark-700">Veja o portfólio de marcenarias da sua região e peça orçamento direto pelo WhatsApp.</p>
      <form className="mt-6 flex flex-col gap-2 sm:flex-row" action="/marceneiros/">
        <select name="uf" defaultValue={ufOk} className="rounded-xl border border-bark-900/15 bg-white px-3 py-3">
          <option value="">Todos os estados</option>
          {UFS.map((u) => (
            <option key={u}>{u}</option>
          ))}
        </select>
        <input name="cidade" defaultValue={cidade} placeholder="Cidade (opcional)" className="flex-1 rounded-xl border border-bark-900/15 bg-white px-3 py-3" />
        <button className="btn-cta rounded-xl px-6 py-3">Buscar</button>
      </form>
      {lista.length === 0 ? (
        <p className="mt-8 rounded-2xl bg-wood-50 p-8 text-center text-bark-600">Nenhuma marcenaria encontrada aqui ainda.</p>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {lista.map((v) => (
            <Link key={v.slug} href={`/m/${v.slug}/`} className="group overflow-hidden rounded-3xl border border-bark-900/10 bg-white shadow-sm transition-shadow hover:shadow-lg">
              <div className="relative aspect-[16/10] bg-stone-100">
                {v.fotos[0] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/api/foto.php?id=${v.fotos[0]}`} alt="" loading="lazy" className="h-full w-full object-cover" />
                )}
                {v.destaque && <span className="absolute top-3 left-3 rounded-full bg-wood-400 px-3 py-1 text-xs font-bold text-bark-950">⭐ Destaque</span>}
              </div>
              <div className="p-4">
                <p className="font-display text-xl text-bark-900 group-hover:text-wood-600">{v.nome}</p>
                <p className="text-sm text-bark-600">
                  {v.cidade}/{v.uf}
                </p>
                {v.servicos.length > 0 && <p className="mt-1 line-clamp-1 text-xs text-bark-500">{v.servicos.join(" · ")}</p>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
