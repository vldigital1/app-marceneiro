import type { Metadata } from "next";
import { pix } from "@/content/oferta";
import { site } from "@/lib/site";
import Link from "next/link";
import { LANDING } from "@/lib/loja";

export const metadata: Metadata = { title: "Política de privacidade", description: `Como o ${site.name} trata os seus dados.` };

const ATUALIZADA = "5 de dezembro de 2026";

export default function PrivacidadePage() {
  const zap = pix.whatsapp ? `+${pix.whatsapp.slice(0, 2)} (${pix.whatsapp.slice(2, 4)}) ${pix.whatsapp.slice(4, 9)}-${pix.whatsapp.slice(9)}` : "";
  return (
    <div className="container-page max-w-3xl py-10">
      {LANDING && (
        <Link href="/" className="mb-6 inline-block text-sm font-semibold text-wood-600 hover:underline">
          ← App do Marceneiro
        </Link>
      )}
      <h1 className="text-4xl">Política de privacidade</h1>
      <p className="mt-2 text-sm text-bark-500">Última atualização: {ATUALIZADA}</p>

      <div className="prose-post mt-6">
        <p>
          Esta política explica como o <strong>{site.name}</strong> (aplicativo e site appmarceneiro.online), mantido por {pix.favorecido}, CNPJ {pix.chaveFormatada}, trata
          as informações de quem usa o app, conforme a Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018).
        </p>

        <h2>1. Conta (opcional)</h2>
        <p>
          Para usar o app não é preciso criar cadastro: não pedimos nome, telefone, documento ou localização. A única exceção é a <strong>assinatura</strong> e o <strong>acesso cortesia</strong>: para
          liberar o conteúdo exclusivo, você entra com a sua conta Google e nós recebemos e guardamos apenas o seu <strong>endereço de e-mail</strong>, para saber se a sua assinatura (ou cortesia) está
          ativa. Não recebemos a sua senha do Google nem acesso aos seus outros dados.
        </p>

        <h2>2. O que fica salvo no seu aparelho</h2>
        <p>Para o app lembrar o que você fez, algumas informações ficam guardadas <strong>somente no seu próprio aparelho</strong> (armazenamento local do navegador):</p>
        <ul>
          <li>projetos favoritos, projetos que você está fazendo e o checklist de montagem;</li>
          <li>móveis montados no Sob medida e salvos com o nome do cliente que você digitou;</li>
          <li>progresso e pontos das aulas;</li>
          <li>a sua escolha de ativar ou não o sininho de novidades.</li>
        </ul>
        <p>Essas informações não são enviadas para nós. Você pode apagá-las a qualquer momento limpando os dados do navegador ou desinstalando o app.</p>

        <h2>3. Orçamentos e clientes</h2>
        <p>
          Os dados que você cadastra no gerador de orçamentos — nome, logo e contatos da sua marcenaria, e nome, telefone, e-mail e endereço dos seus clientes — ficam salvos{" "}
          <strong>somente no seu aparelho</strong>. Eles só saem dele quando você mesmo exporta ou envia um orçamento (PDF ou imagem) pelo WhatsApp ou outro app. Você é
          responsável por ter autorização dos seus clientes para guardar esses contatos.
        </p>

        <h2>4. Respostas por voz</h2>
        <p>
          No assistente de orçamento você pode responder falando. A voz é transformada em texto pelo serviço de reconhecimento de voz do seu próprio aparelho ou navegador
          (por exemplo, o Google no Android), conforme a política dele. O app não grava nem envia o áudio para nós; o texto fica só no seu aparelho.
        </p>

        <h2>5. Senha de acesso, login e assinatura</h2>
        <p>
          Quando você digita a senha de acesso, ela é conferida no nosso servidor e o app grava um cookie de acesso no seu aparelho, assinado digitalmente, só para lembrar que o
          conteúdo está liberado. Esse cookie não contém dados pessoais e expira automaticamente.
        </p>
        <p>
          Quando você entra com o Google, o app grava um cookie de sessão com o seu e-mail e guardamos no nosso banco de dados o e-mail e a situação da sua assinatura (plano e data de
          validade). A cobrança é feita inteiramente pela Google Play: <strong>não recebemos nem guardamos dados de cartão ou de pagamento</strong>. Esses dados são usados somente para liberar o
          conteúdo e nunca são vendidos ou compartilhados com terceiros para publicidade.
        </p>

        <h3>Vitrine e preço do MDF</h3>
        <p>
          Se você publicar uma <strong>vitrine</strong>, os dados que você colocar nela (nome da marcenaria, cidade, WhatsApp, Instagram, texto e fotos dos trabalhos) ficam{" "}
          <strong>públicos</strong> na internet, para clientes encontrarem você. Você pode alterar ou apagar a vitrine quando quiser. Ao <strong>informar o preço do MDF</strong>, guardamos a
          cidade, a loja, o tipo de chapa, o preço e o seu e-mail (para evitar informes falsos); para os outros usuários aparecem só as médias e os nomes das lojas, nunca o seu e-mail.
        </p>

        <h2>6. Hospedagem e segurança</h2>
        <p>
          O app é hospedado por provedores de nuvem que, como qualquer servidor da internet, registram dados técnicos das conexões (como endereço IP, data e hora e tipo de
          navegador) para segurança e funcionamento. Usamos esses registros apenas para proteger o serviço, por exemplo contra tentativas repetidas de senha.
        </p>

        <h2>7. Vídeos do YouTube</h2>
        <p>
          Os vídeos são exibidos pelo player do YouTube, um serviço do Google. Ao assistir, o YouTube pode tratar dados conforme a{" "}
          <a href="https://policies.google.com/privacy?hl=pt-BR" target="_blank" rel="noopener noreferrer">
            Política de Privacidade do Google
          </a>
          .
        </p>

        <h2>8. Notificações</h2>
        <p>Se você ativar o sininho, o app pede permissão do aparelho para mostrar avisos de projetos novos. Você pode desativar a qualquer momento no app ou nas configurações do celular.</p>

        <h2>9. O que não fazemos</h2>
        <ul>
          <li>Não exibimos anúncios.</li>
          <li>Não vendemos nem compartilhamos dados com terceiros para publicidade.</li>
          <li>Não coletamos dados de crianças. O app é destinado a maiores de 18 anos.</li>
        </ul>

        <h2>10. Seus direitos</h2>
        <p>
          Você pode pedir informações, correção ou exclusão de dados a qualquer momento. Os dados guardados no aparelho você apaga limpando os dados do app. Para apagar o seu e-mail
          do nosso banco de dados, peça pelo contato abaixo.
        </p>

        <h2 id="excluir-conta">Como excluir sua conta e seus dados</h2>
        <p>
          <strong>Pelo app:</strong> abra <em>Mais → Minha oficina</em>, toque em <strong>Excluir minha conta</strong> e confirme. A exclusão é feita na hora.
        </p>
        <p>
          <strong>Sem o app:</strong>
        </p>
        <ol>
          <li>Mande uma mensagem pelo WhatsApp do contato abaixo pedindo a exclusão da conta, informando o e-mail Google que você usa no App do Marceneiro.</li>
          <li>Em até 7 dias apagamos do nosso banco de dados: o seu e-mail, a situação da assinatura ou cortesia, a sua vitrine (fotos e textos) e o e-mail ligado aos preços de MDF que você informou.</li>
          <li>Os preços de MDF informados continuam apenas como números anônimos nas médias da cidade. Registros de pagamento podem ser guardados pelo prazo exigido por lei.</li>
          <li>Orçamentos e clientes ficam só no seu aparelho: apague limpando os dados do app ou desinstalando.</li>
        </ol>
        <p>Para cancelar a assinatura, use a Google Play (Pagamentos e assinaturas). Excluir a conta não cancela a cobrança sozinho.</p>

        <h2>11. Contato</h2>
        <p>Dúvidas sobre esta política ou sobre os seus dados: {zap ? <>WhatsApp {zap}</> : "pelo contato informado na loja de aplicativos"}.</p>

        <p>Esta política pode ser atualizada. A data da última versão fica no topo desta página.</p>
      </div>
    </div>
  );
}
