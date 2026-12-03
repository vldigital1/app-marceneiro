import type { Metadata } from "next";
import { PrecosMdf } from "@/components/PrecosMdf";

export const metadata: Metadata = { title: "Preço do MDF na sua cidade", description: "Preço médio da chapa de MDF na sua cidade, a loja mais barata e aviso de reajuste — informado pelos próprios marceneiros." };

export default function PrecosMdfPage() {
  return (
    <div className="container-page max-w-3xl py-8">
      <header className="mb-6">
        <p className="text-xs font-bold tracking-[0.2em] text-wood-600 uppercase">Preço do MDF</p>
        <h1 className="mt-1 text-3xl text-bark-900 sm:text-4xl">Quanto está a chapa na sua cidade</h1>
        <p className="mt-2 text-bark-600">Preço médio dos últimos 30 dias, a loja mais barata e aviso quando houver reajuste — informado pelos próprios marceneiros que usam o app.</p>
      </header>
      <PrecosMdf />
    </div>
  );
}
