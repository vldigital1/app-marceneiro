// loja.appmarceneiro.online/assinar/anual: pagamento único por Pix, 1 ano de acesso (sem renovação automática).
import type { Metadata } from "next";
import { AssinarPix } from "@/components/AssinarPix";
import { NOME_PLANO } from "@/lib/plano";

export const metadata: Metadata = {
  title: `${NOME_PLANO} por 1 ano`,
  description: "1 ano do App do Marceneiro com pagamento único no Pix.",
  robots: { index: false, follow: false },
};

const valor = (Number(process.env.PRECO_ANUAL_CENTAVOS) || 1990) / 100;

export default function AssinarAnualPage() {
  return <AssinarPix plano="anual" valor={valor} />;
}
