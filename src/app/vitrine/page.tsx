import type { Metadata } from "next";
import Link from "next/link";
import { VitrineEditor } from "@/components/VitrineEditor";

export const metadata: Metadata = { title: "Minha vitrine", robots: { index: false } };

export default function VitrinePage() {
  return (
    <div className="container-page max-w-3xl py-8">
      <header className="mb-6">
        <p className="text-xs font-bold tracking-[0.2em] text-wood-600 uppercase">Vitrine</p>
        <h1 className="mt-1 text-3xl text-bark-900 sm:text-4xl">Sua página para conseguir clientes</h1>
        <p className="mt-2 text-bark-600">
          Monte um portfólio com fotos dos seus trabalhos e um botão &quot;pedir orçamento&quot; que cai direto no seu WhatsApp. Divulgue o link no Instagram, no status e para quem pedir indicação.{" "}
          <Link href="/marceneiros/" className="font-semibold underline">
            Ver marceneiros por cidade
          </Link>
        </p>
      </header>
      <VitrineEditor />
    </div>
  );
}
