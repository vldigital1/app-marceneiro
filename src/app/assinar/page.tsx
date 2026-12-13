// loja.appmarceneiro.online/assinar: link do WhatsApp. Assinatura mensal no Pix Automático (Stripe).
// Não colocar link para esta página dentro do app da Google Play (lá a cobrança é pela Play).
import type { Metadata } from "next";
import { AssinarPix } from "@/components/AssinarPix";
import { NOME_PLANO } from "@/lib/plano";

export const metadata: Metadata = {
  title: `Assinar o ${NOME_PLANO}`,
  description: "Assine o App do Marceneiro no Pix Automático.",
  robots: { index: false, follow: false },
};

const valor = (Number(process.env.PRECO_CENTAVOS) || 990) / 100;

export default function AssinarPage() {
  return <AssinarPix plano="mensal" valor={valor} />;
}
