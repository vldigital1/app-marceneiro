"use client";

// Página de assinatura por Pix (link do WhatsApp). Funciona com ou sem login:
// sem login, a pessoa digita o e-mail da conta Google que usa no app e o plano fica nesse e-mail.
// Quem libera o app é o servidor (webhook da Stripe + conferência na Stripe); aqui só mostramos o Pix e a festa.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { api, consultar, useAcesso } from "@/lib/acesso";

import { NOME_PLANO } from "@/lib/plano";
type Plano = "mensal" | "anual";
type Pix = { id: string; copia_e_cola: string; imagem: string | null; valor: number; email: string };

const real = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const mascaraCpf = (v: string) =>
  v
    .replace(/\D/g, "")
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");

const INTERVALO = 4000;
const LIMITE = 30 * 60e3;

export function AssinarPix({ plano, valor }: { plano: Plano; valor: number }) {
  const { carregando, liberado, motivo, email: logado } = useAcesso();
  const [email, setEmail] = useState("");
  const [nome, setNome] = useState("");
  const [cpf, setCpf] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [pix, setPix] = useState<Pix | null>(null);
  const [pago, setPago] = useState(false);
  const [jaTem, setJaTem] = useState(false);
  const [expirou, setExpirou] = useState(false);
  const [copiado, setCopiado] = useState(false);

  // confere o pagamento a cada 4 s, por até 30 min
  useEffect(() => {
    if (!pix || pago) return;
    const inicio = Date.now();
    let parado = false;
    const t = setInterval(async () => {
      if (parado) return;
      if (Date.now() - inicio > LIMITE) {
        clearInterval(t);
        setExpirou(true);
        return;
      }
      try {
        const r = await fetch(api("pix.php"), { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ acao: "status", id: pix.id }) });
        const j = (await r.json()) as { pago?: boolean };
        if (j.pago && !parado) {
          parado = true;
          clearInterval(t);
          setPago(true);
          void consultar();
        }
      } catch {
        // sem internet por um instante: tenta de novo no próximo ciclo
      }
    }, INTERVALO);
    return () => {
      parado = true;
      clearInterval(t);
    };
  }, [pix, pago]);

  async function gerar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      const r = await fetch(api("pix.php"), {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ acao: "gerar", plano, email: logado ? undefined : email.trim(), nome: nome.trim(), cpf }),
      });
      const j = (await r.json()) as Partial<Pix> & { ok?: boolean; erro?: string; ja_tem?: boolean };
      if (j.ja_tem) setJaTem(true);
      else if (!j.ok || !j.id || !j.copia_e_cola) setErro(j.erro ?? "Não consegui gerar o Pix. Tente de novo.");
      else {
        setExpirou(false);
        setPix(j as Pix);
      }
    } catch {
      setErro("Sem conexão com o servidor. Confira sua internet e tente de novo.");
    } finally {
      setEnviando(false);
    }
  }

  async function copiar() {
    if (!pix) return;
    try {
      await navigator.clipboard.writeText(pix.copia_e_cola);
    } catch {
      const area = document.getElementById("pix-codigo") as HTMLTextAreaElement | null;
      area?.select();
      document.execCommand("copy");
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  }

  const contaDoPlano = pix?.email ?? logado ?? email.trim();
  const mensal = plano === "mensal";

  if (pago)
    return (
      <Cartao>
        <Confete />
        <svg viewBox="0 0 24 24" className="mx-auto h-12 w-12 text-leaf-600" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        <h1 className="mt-2 font-display text-3xl font-bold text-bark-900">Bem-vindo ao {NOME_PLANO}</h1>
        <p className="mt-3 text-bark-700">Pagamento confirmado. O app já está liberado{contaDoPlano ? <> para a conta <b>{contaDoPlano}</b></> : null}.</p>
        <p className="mt-2 text-sm text-bark-600">Abra o App do Marceneiro e entre com essa mesma conta Google.</p>
        {mensal && <p className="mt-2 text-sm text-bark-600">Nos próximos meses, o banco debita {real(valor)} sozinho. Você não precisa fazer nada.</p>}
        <Link href="/baixar/" className="btn-cta mt-6 w-full">
          Abrir o App do Marceneiro
        </Link>
      </Cartao>
    );

  if (jaTem || (!carregando && liberado && motivo !== "lancamento"))
    return (
      <Cartao>
        <svg viewBox="0 0 24 24" className="mx-auto h-12 w-12 text-leaf-600" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        <h1 className="mt-2 font-display text-2xl font-bold text-bark-900">Você já tem o plano ativo</h1>
        <p className="mt-3 text-bark-700">Essa conta já está liberada. É só abrir o App do Marceneiro e entrar com a sua conta Google.</p>
        <Link href="/baixar/" className="btn-cta mt-6 w-full">
          Abrir o App do Marceneiro
        </Link>
      </Cartao>
    );

  if (pix)
    return (
      <Cartao>
        <h1 className="font-display text-2xl font-bold text-bark-900">Pague o Pix de {real(pix.valor)}</h1>
        <p className="mt-1 text-sm text-bark-600">
          O plano fica na conta <b>{pix.email}</b>.
        </p>
        {pix.imagem && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={pix.imagem} alt="QR Code do Pix" className="mx-auto mt-4 aspect-square w-60 rounded-xl border border-bark-900/10 bg-white p-2" />
        )}
        <p className="mt-4 text-left text-xs font-medium text-bark-700">Pix copia e cola</p>
        <textarea id="pix-codigo" readOnly value={pix.copia_e_cola} rows={3} onFocus={(e) => e.currentTarget.select()} className="input mt-1 resize-none font-mono text-xs break-all" />
        <button onClick={copiar} className="btn-cta mt-3 w-full text-base">
          {copiado ? "✓ Código copiado" : "Copiar código Pix"}
        </button>
        <ol className="mt-5 space-y-1.5 text-left text-sm text-bark-700">
          <li>1. Abra o app do seu banco e escolha <b>Pix copia e cola</b> (ou leia o QR Code).</li>
          {mensal ? (
            <li>
              2. Confirme o pagamento e a <b>autorização do Pix Automático</b>. Depois, o banco debita {real(pix.valor)} sozinho todo mês.
            </li>
          ) : (
            <li>2. Confirme o pagamento. É uma vez só: vale por 1 ano e não renova sozinho.</li>
          )}
          <li>3. Volte para esta página: ela libera o app assim que o pagamento chegar.</li>
        </ol>
        {expirou ? (
          <div className="mt-5 rounded-xl bg-wood-100 p-3 text-sm text-bark-800">
            Ainda não vi o pagamento. Se você já pagou, abra o app daqui a pouco: ele libera sozinho.{" "}
            <button onClick={() => setPix(null)} className="font-semibold underline">
              Gerar outro Pix
            </button>
          </div>
        ) : (
          <p className="mt-5 flex items-center justify-center gap-2 text-sm text-bark-600">
            <span className="inline-block size-2.5 animate-ping rounded-full bg-wood-500" /> Esperando o pagamento…
          </p>
        )}
      </Cartao>
    );

  return (
    <Cartao>
      <p className="app-kicker">{mensal ? "Pix Automático" : "Pagamento único"}</p>
      <h1 className="mt-1 font-display text-3xl font-bold text-bark-900">{NOME_PLANO}</h1>
      <p className="mt-2 text-4xl font-bold text-bark-900">
        {real(valor)}
        <span className="text-base font-semibold text-bark-600">{mensal ? " por mês" : " por 1 ano"}</span>
      </p>
      <p className="mt-3 text-sm text-bark-700">
        {mensal
          ? `Você autoriza uma vez no app do seu banco; depois o banco debita ${real(valor)} sozinho todo mês. Cancela quando quiser.`
          : `Paga uma vez só, por Pix, e tem 1 ano inteiro de app liberado. Não renova sozinho e não tem cobrança depois.`}
      </p>
      <ul className="mt-4 space-y-1 text-left text-sm text-bark-800">
        <li>✓ Todos os projetos, aulas e ferramentas liberados</li>
        <li>✓ Preço do MDF na sua cidade e vitrine do marceneiro</li>
        <li>✓ Libera na hora, assim que o Pix cai</li>
      </ul>

      <form onSubmit={gerar} className="mt-5 space-y-3 text-left">
        {logado ? (
          <p className="rounded-xl bg-wood-100 p-3 text-sm text-bark-800">
            O plano vai ficar na sua conta <b>{logado}</b>.
          </p>
        ) : (
          <div>
            <label className="label" htmlFor="pix-email">
              E-mail da sua conta no app
            </label>
            <input id="pix-email" type="email" inputMode="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="seuemail@gmail.com" className="input py-3 text-base" />
            <p className="mt-1 text-xs text-bark-600">O mesmo e-mail do Google com que você entra no App do Marceneiro.</p>
          </div>
        )}
        <div>
          <label className="label" htmlFor="pix-nome">
            Nome de quem paga
          </label>
          <input id="pix-nome" autoComplete="name" required value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome completo" className="input py-3 text-base" />
        </div>
        <div>
          <label className="label" htmlFor="pix-cpf">
            CPF de quem paga
          </label>
          <input id="pix-cpf" inputMode="numeric" required value={cpf} onChange={(e) => setCpf(mascaraCpf(e.target.value))} placeholder="000.000.000-00" className="input py-3 text-base" />
          <p className="mt-1 text-xs text-bark-600">O banco exige o CPF no Pix{mensal ? " Automático" : ""}.</p>
        </div>
        {erro && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{erro}</p>}
        <button type="submit" disabled={enviando} className="btn-cta w-full py-4 text-lg disabled:opacity-60">
          {enviando ? "Gerando o Pix…" : `Gerar Pix de ${real(valor)}`}
        </button>
        <p className="text-center text-xs text-bark-500">Pagamento seguro processado pela Stripe.</p>
      </form>
    </Cartao>
  );
}

function Cartao({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-8">
      <div className="app-card relative overflow-hidden p-6 text-center">{children}</div>
    </div>
  );
}

/** Confete simples em canvas (sem biblioteca). */
function Confete() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const W = (c.width = c.offsetWidth * 2);
    const H = (c.height = c.offsetHeight * 2);
    const cores = ["#cd9a54", "#dcb883", "#2f9e5b", "#e5484d", "#3b82f6", "#f5c518"];
    const p = Array.from({ length: 140 }, () => ({
      x: W / 2 + (Math.random() - 0.5) * W * 0.3,
      y: H * 0.35,
      vx: (Math.random() - 0.5) * 22,
      vy: -Math.random() * 26 - 8,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.4,
      s: 8 + Math.random() * 10,
      cor: cores[Math.floor(Math.random() * cores.length)],
    }));
    let raf = 0;
    const inicio = performance.now();
    const passo = (t: number) => {
      ctx.clearRect(0, 0, W, H);
      for (const q of p) {
        q.vy += 0.7;
        q.vx *= 0.99;
        q.x += q.vx;
        q.y += q.vy;
        q.r += q.vr;
        ctx.save();
        ctx.translate(q.x, q.y);
        ctx.rotate(q.r);
        ctx.fillStyle = q.cor;
        ctx.fillRect(-q.s / 2, -q.s / 4, q.s, q.s / 2);
        ctx.restore();
      }
      if (t - inicio < 4500) raf = requestAnimationFrame(passo);
      else ctx.clearRect(0, 0, W, H);
    };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden />;
}
