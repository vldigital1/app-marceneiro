import type { Metadata } from "next";
import Link from "next/link";
import { pix } from "@/content/oferta";
import { site } from "@/lib/site";
import { LANDING } from "@/lib/loja";

export const metadata: Metadata = { title: "Termos de uso", description: `Regras de uso do ${site.name}, da vitrine e da assinatura.` };

export default function TermosPage() {
  const zap = pix.whatsapp ? `+${pix.whatsapp.slice(0, 2)} (${pix.whatsapp.slice(2, 4)}) ${pix.whatsapp.slice(4, 9)}-${pix.whatsapp.slice(9)}` : "";
  return (
    <div className="container-page max-w-3xl py-10">
      {LANDING && (
        <Link href="/" className="mb-6 inline-block text-sm font-semibold text-wood-600 hover:underline">
          ← App do Marceneiro
        </Link>
      )}
      <h1 className="text-4xl">Termos de uso</h1>
      <p className="mt-2 text-sm text-bark-500">Última atualização: 5 de dezembro de 2026</p>

      <div className="prose-post mt-6">
        <p>
          Ao usar o <strong>{site.name}</strong>, mantido por {pix.favorecido}, CNPJ {pix.chaveFormatada}, você concorda com estas regras. O app é destinado a maiores de 18 anos.
        </p>

        <h2>1. Projetos e medidas</h2>
        <p>
          Os projetos, listas de corte e planos de corte são referências. Confira sempre as medidas no local e na loja de chapas antes de cortar. Não nos responsabilizamos por perdas de
          material causadas por medidas não conferidas.
        </p>

        <h2 id="vitrine">2. Regras da vitrine</h2>
        <p>A vitrine é uma página pública com o seu nome, cidade, WhatsApp e fotos. Ao publicar, você declara e concorda que:</p>
        <ul>
          <li>as fotos e os textos são dos seus próprios trabalhos, ou você tem autorização para usá-los;</li>
          <li>não vai publicar conteúdo ofensivo, sexual, violento, discriminatório, enganoso, ilegal ou que copie outra empresa;</li>
          <li>as informações de contato são suas e verdadeiras.</li>
        </ul>
        <p>
          Temos <strong>tolerância zero</strong> com conteúdo impróprio. Qualquer pessoa pode tocar em <em>Denunciar esta vitrine</em>. Analisamos as denúncias em até 24 horas e podemos
          ocultar ou apagar a vitrine e bloquear o acesso de quem descumprir estas regras, sem aviso prévio.
        </p>

        <h2>3. Preço do MDF</h2>
        <p>Informe apenas preços reais que você pagou ou consultou. Informes falsos ou repetidos podem ser apagados.</p>

        <h2>4. Assinatura</h2>
        <ul>
          <li>Projetos, aulas e o plano de corte básico são grátis. As ferramentas profissionais fazem parte da assinatura mensal ou anual, cobrada pela Google Play.</li>
          <li>O período grátis de teste, quando oferecido, vira assinatura paga no fim do prazo se você não cancelar antes.</li>
          <li>A assinatura renova sozinha até você cancelar na Play Store, em Pagamentos e assinaturas. Reembolsos seguem as regras da Google Play.</li>
        </ul>

        <h2>5. Conta e dados</h2>
        <p>
          O tratamento dos seus dados está na <Link href="/privacidade/">política de privacidade</Link>. Você pode excluir a sua conta a qualquer momento em <em>Minha oficina → Excluir minha
          conta</em>.
        </p>

        <h2>6. Contato</h2>
        <p>Dúvidas, denúncias ou pedidos: {zap ? <>WhatsApp {zap}</> : "pelo contato informado na loja de aplicativos"}.</p>
      </div>
    </div>
  );
}
