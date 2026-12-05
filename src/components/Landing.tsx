// Página de apresentação do app (appmarceneiro.online): fala do app e manda para a Google Play.
import Link from "next/link";
import { withBase } from "@/lib/base";
import { LINK_PLAY, URL_APP_WEB } from "@/lib/loja";
import { Logo } from "./Logo";

const img = (f: string) => withBase(`/landing/${f}`);

function BotaoPlay({ grande = false }: { grande?: boolean }) {
  return (
    <a
      href={LINK_PLAY}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-3 rounded-2xl bg-black text-white shadow-xl ring-1 ring-white/15 transition hover:-translate-y-0.5 hover:bg-neutral-900 ${grande ? "px-6 py-3.5" : "px-5 py-2.5"}`}
    >
      <svg viewBox="0 0 24 24" className={grande ? "h-8 w-8" : "h-6 w-6"} aria-hidden>
        <path fill="#34A853" d="M3.6 2.3 13.5 12l-9.9 9.7c-.4-.2-.6-.7-.6-1.2V3.5c0-.5.2-1 .6-1.2z" />
        <path fill="#FBBC04" d="M17 8.5 13.5 12 17 15.5l3.9-2.2c1.1-.6 1.1-2.1 0-2.7z" />
        <path fill="#4285F4" d="M3.6 21.7 13.5 12l3.5 3.5-11.5 6.6c-.7.4-1.4.2-1.9-.4z" />
        <path fill="#EA4335" d="M3.6 2.3c.5-.6 1.2-.8 1.9-.4L17 8.5 13.5 12z" />
      </svg>
      <span className="text-left leading-tight">
        <span className={`block font-medium tracking-wide text-white/80 uppercase ${grande ? "text-[11px]" : "text-[10px]"}`}>Baixar no</span>
        <span className={`block font-semibold ${grande ? "text-2xl" : "text-lg"}`}>Google Play</span>
      </span>
    </a>
  );
}

const RECURSOS = [
  { icone: "📐", titulo: "335 projetos prontos", texto: "Guarda-roupas, cozinhas, racks, cômodas, móveis de pallet e muito mais, com 3D, medidas e montagem passo a passo." },
  { icone: "✂️", titulo: "Lista e plano de corte", texto: "Peça por peça, em milímetros, e o melhor encaixe na chapa de 2750 × 1830 mm descontando a serra." },
  { icone: "🛠️", titulo: "Sob medida", texto: "Monte guarda-roupa, armário, cozinha e outros nas medidas do cliente e veja o 3D e a lista de corte na hora." },
  { icone: "🧾", titulo: "Orçamento profissional", texto: "Com a sua logo, 6 modelos e envio em PDF ou imagem pelo WhatsApp em 1 minuto." },
  { icone: "💬", titulo: "Mensagens que fecham serviço", texto: "O app avisa quem não respondeu o orçamento e já deixa a mensagem pronta para mandar." },
  { icone: "🛡️", titulo: "Pós-venda e garantia", texto: "Certificado de garantia com a sua marca, pedido de avaliação no Google e indicação." },
  { icone: "🖼️", titulo: "Sua vitrine", texto: "Página com fotos dos seus trabalhos e botão para o cliente pedir orçamento no seu WhatsApp." },
  { icone: "📊", titulo: "Preço do MDF", texto: "Quanto está a chapa na sua cidade, a loja mais barata e aviso de reajuste." },
];

const PERGUNTAS = [
  { p: "O app é pago?", r: "Você baixa de graça na Google Play. O catálogo de projetos, as aulas e o plano de corte básico são grátis. As ferramentas profissionais (Sob medida, Orçamento, Vitrine e Preço do MDF) fazem parte da assinatura, com 3 dias grátis para testar." },
  { p: "Funciona em qualquer celular?", r: "Funciona em celulares Android. Também dá para usar no navegador do computador." },
  { p: "Preciso de internet na oficina?", r: "Para abrir os projetos sim. Dá para baixar o PDF do projeto e levar para a oficina." },
  { p: "Meus orçamentos e clientes ficam com quem?", r: "Ficam salvos no seu próprio celular. Você só manda para o cliente quando quiser." },
];

export function Landing({ projetos, pecas }: { projetos: number; pecas: number }) {
  return (
    <div className="bg-paper text-bark-900">
      {/* topo */}
      <header className="wood-grain sticky top-0 z-40 border-b border-black/30 text-wood-50">
        <div className="container-page flex h-14 items-center justify-between gap-4 lg:h-16">
          <Logo />
          <a href={LINK_PLAY} target="_blank" rel="noopener noreferrer" className="rounded-full bg-wood-400 px-4 py-2 text-sm font-semibold whitespace-nowrap text-bark-950">
            Baixar o app
          </a>
        </div>
      </header>

      {/* hero */}
      <section className="wood-grain relative overflow-hidden text-wood-50">
        <div className="container-page grid items-center gap-10 py-12 md:grid-cols-[1.15fr_1fr] md:py-20">
          <div>
            <p className="mb-3 text-sm font-semibold tracking-widest text-wood-300 uppercase">O app do marceneiro</p>
            <h1 className="text-4xl leading-tight sm:text-5xl">
              Projeto, orçamento e cliente novo, <span className="text-wood-300">tudo no celular.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-wood-100/85">
              {projetos} projetos com lista de corte, móveis sob medida, orçamento profissional com a sua logo, mensagens prontas para fechar mais serviços e uma vitrine para conseguir
              clientes.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <BotaoPlay grande />
              <a href={URL_APP_WEB} className="text-sm font-semibold text-wood-200 underline-offset-4 hover:underline">
                ou usar no navegador →
              </a>
            </div>
            <p className="mt-4 text-sm text-wood-200/70">Grátis para baixar · 3 dias grátis nas ferramentas profissionais</p>
          </div>
          <div className="relative mx-auto w-full max-w-[300px]">
            <div className="absolute inset-0 -m-10 rounded-full bg-wood-400/20 blur-3xl" />
            <div className="relative overflow-hidden rounded-[2.5rem] border-[10px] border-black bg-black shadow-2xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img("app-inicio.webp")} alt="Tela inicial do App do Marceneiro com as ferramentas" width={540} height={960} className="block h-auto w-full" />
            </div>
          </div>
        </div>
      </section>

      {/* números */}
      <section className="border-b border-bark-900/10 bg-wood-100">
        <div className="container-page grid grid-cols-3 gap-4 py-8 text-center">
          {[
            [`+${projetos}`, "projetos completos"],
            [`+${pecas.toLocaleString("pt-BR")}`, "peças já calculadas"],
            ["6", "modelos de orçamento"],
          ].map(([n, l]) => (
            <div key={l}>
              <p className="font-display text-3xl font-bold sm:text-4xl">{n}</p>
              <p className="mt-1 text-xs text-bark-700 sm:text-sm">{l}</p>
            </div>
          ))}
        </div>
      </section>

      {/* recursos */}
      <section className="container-page py-14 sm:py-20">
        <p className="app-kicker">Tudo o que tem no app</p>
        <h2 className="mt-1 max-w-2xl text-3xl sm:text-4xl">Da lista de corte ao cliente satisfeito</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {RECURSOS.map((r) => (
            <div key={r.titulo} className="app-card p-5">
              <span className="text-3xl" aria-hidden>
                {r.icone}
              </span>
              <h3 className="app-title mt-2 text-xl">{r.titulo}</h3>
              <p className="mt-1 text-sm text-bark-700">{r.texto}</p>
            </div>
          ))}
        </div>
      </section>

      {/* telas */}
      <section className="wood-grain py-14 text-wood-50 sm:py-20">
        <div className="container-page">
          <h2 className="text-3xl sm:text-4xl">Veja o app por dentro</h2>
          <p className="mt-2 text-wood-100/80">Arraste para o lado.</p>
        </div>
        <div className="mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 [scrollbar-width:none] sm:px-8">
          {[1, 2, 3, 4, 5, 6, 7].map((n) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={n} src={img(`tela-${n}.webp`)} alt={`Tela ${n} do App do Marceneiro`} width={540} height={960} loading="lazy" className="h-[440px] w-auto shrink-0 snap-center rounded-3xl shadow-2xl sm:h-[520px]" />
          ))}
        </div>
      </section>

      {/* para quem é */}
      <section className="container-page grid gap-8 py-14 sm:py-20 md:grid-cols-2">
        <div>
          <h2 className="text-3xl sm:text-4xl">Feito para quem vive de marcenaria</h2>
          <ul className="mt-5 space-y-3 text-lg text-bark-800">
            <li>✓ Marceneiro profissional que quer ganhar tempo no corte e no orçamento</li>
            <li>✓ Quem está começando e precisa de projetos certos para seguir</li>
            <li>✓ Quem quer conseguir mais clientes e fechar mais serviços</li>
          </ul>
          <div className="mt-8">
            <BotaoPlay grande />
          </div>
        </div>
        <div className="space-y-3">
          {PERGUNTAS.map((q) => (
            <details key={q.p} className="app-card group p-5">
              <summary className="cursor-pointer list-none font-semibold">
                <span className="mr-2 text-wood-600 group-open:hidden">+</span>
                <span className="mr-2 hidden text-wood-600 group-open:inline">−</span>
                {q.p}
              </summary>
              <p className="mt-2 text-bark-700">{q.r}</p>
            </details>
          ))}
        </div>
      </section>

      {/* chamada final */}
      <section className="container-page pb-16">
        <div className="wood-grain rounded-3xl p-8 text-center text-wood-50 sm:p-12">
          <h2 className="text-3xl sm:text-4xl">Baixe agora e comece hoje</h2>
          <p className="mx-auto mt-3 max-w-xl text-wood-100/80">Projetos, orçamento e clientes novos, tudo num app só.</p>
          <div className="mt-6 flex justify-center">
            <BotaoPlay grande />
          </div>
        </div>
      </section>

      <footer className="border-t border-bark-900/10 py-8 text-center text-sm text-bark-600">
        <p>© {new Date().getFullYear()} App do Marceneiro</p>
        <p className="mt-2 space-x-4">
          <Link href="/privacidade/" className="hover:underline">
            Política de privacidade
          </Link>
          <a href={URL_APP_WEB} className="hover:underline">
            Usar no navegador
          </a>
        </p>
      </footer>
    </div>
  );
}
