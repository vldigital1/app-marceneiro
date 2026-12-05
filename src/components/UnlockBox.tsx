"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import { useAcesso } from "@/lib/acesso";
import { comprarPlay, PAGO_SEM_CONFIRMAR, podeAssinar, PRECO_ANUAL_PADRAO, PRECO_MENSAL_PADRAO, precosPlay, restaurarPlay, SKU_ANUAL, SKU_MENSAL, TESTE_GRATIS_DIAS } from "@/lib/play";
import { LINK_PLAY, LOJA } from "@/lib/loja";
import { GoogleBotao } from "./GoogleBotao";
import { PixCard } from "./PixCard";

/** Cadeado + (assinatura | login | senha | PIX). Some sozinho quando o acesso é liberado. */
export function UnlockBox({ titulo = "Conteúdo exclusivo", texto, dark = false, recurso }: { titulo?: string; texto?: string; dark?: boolean; /** ex.: "O Sob medida" — aparece na tela de assinatura */ recurso?: string }) {
  const { desbloquear, carregando, conta, clienteGoogle, email, entrarGoogle, confirmarCompra, sair } = useAcesso();
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [ok, setOk] = useState(false);
  const [noApp, setNoApp] = useState(false);
  const [precos, setPrecos] = useState<Record<string, string>>({});
  const [ocupado, setOcupado] = useState<string | null>(null);

  // Na loja com login configurado, o caminho principal é a assinatura; senha fica escondida.
  const assinatura = LOJA && conta;

  useEffect(() => {
    if (!assinatura) return;
    void podeAssinar().then(setNoApp);
    void precosPlay().then(setPrecos);
  }, [assinatura]);

  const [liberando, setLiberando] = useState(false);

  // Já existe assinatura na Google, mas o servidor ainda não confirmou: tenta de novo sozinho, sem assustar o cliente.
  const liberarDepoisDoPagamento = useCallback(async () => {
    setErro(null);
    setLiberando(true);
    for (let i = 0; i < 8; i++) {
      await new Promise((ok) => setTimeout(ok, i < 3 ? 3000 : 8000));
      if ((await restaurarPlay(confirmarCompra)) === "liberado") return; // liberou: a caixa some sozinha
    }
  }, [confirmarCompra]);

  // Logou e já tinha assinado antes (reinstalou, trocou de aparelho, confirmação interrompida)? Confere sozinho.
  useEffect(() => {
    if (!(assinatura && email && noApp)) return;
    void restaurarPlay(confirmarCompra).then((r) => {
      if (r === "pendente") void liberarDepoisDoPagamento();
    });
  }, [assinatura, email, noApp, confirmarCompra, liberarDepoisDoPagamento]);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!senha.trim()) return;
    setEnviando(true);
    setErro(null);
    const r = await desbloquear(senha);
    setEnviando(false);
    if (r) setErro(r);
    else setOk(true);
  };

  const login = async (credential: string) => {
    setErro(null);
    const r = await entrarGoogle(credential);
    if (r) setErro(r);
  };

  const assinar = async (sku: string) => {
    setErro(null);
    setOcupado(sku);
    // Se já existe uma assinatura nesta conta Google, libera ela em vez de abrir outra cobrança.
    const antes = await restaurarPlay(confirmarCompra);
    if (antes !== "nenhuma") {
      setOcupado(null);
      if (antes === "pendente") void liberarDepoisDoPagamento();
      return;
    }
    const r = await comprarPlay(sku, confirmarCompra);
    setOcupado(null);
    if (r === PAGO_SEM_CONFIRMAR) void liberarDepoisDoPagamento();
    else if (r) setErro(r);
  };

  const mensal = precos[SKU_MENSAL] ?? PRECO_MENSAL_PADRAO;
  const anual = precos[SKU_ANUAL] ?? PRECO_ANUAL_PADRAO;

  const campoSenha = (
    <form onSubmit={enviar} className="mt-3 flex flex-col gap-2 sm:flex-row">
      <label htmlFor="senha-desbloqueio" className="sr-only">
        Senha de desbloqueio
      </label>
      <input
        id="senha-desbloqueio"
        type="password"
        autoComplete="off"
        value={senha}
        onChange={(e) => setSenha(e.target.value)}
        placeholder="Senha de desbloqueio"
        className={`min-w-0 flex-1 rounded-xl border px-4 py-3 text-base focus:outline-none ${dark ? "border-bark-900/10 bg-white text-bark-900 placeholder:text-bark-500 focus:border-wood-400" : "border-bark-900/20 bg-white focus:border-wood-500"}`}
      />
      <button disabled={enviando || carregando} className="btn-cta rounded-xl px-6 py-3 text-base">
        {enviando ? "Conferindo…" : "Desbloquear"}
      </button>
    </form>
  );

  return (
    <div className={`rounded-2xl border p-5 sm:p-6 ${dark ? "border-bark-900/10 bg-white text-bark-900" : "border-wood-400/40 bg-wood-50"}`}>
      <div className="flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-bark-900 text-wood-600" aria-hidden>
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="4" y="10" width="16" height="11" rx="2" />
            <path d="M8 10V7a4 4 0 0 1 8 0v3" />
          </svg>
        </span>
        <div>
          <h3 className="font-display text-xl text-bark-900">{assinatura ? "Assine o App do Marceneiro" : titulo}</h3>
          <p className="mt-1 text-sm text-bark-700">
            {assinatura
              ? `${recurso ? `${recurso} é para assinantes. ` : ""}Assinando, você libera Sob medida, Orçamentos com retorno e pós-venda, Vitrine para conseguir clientes, Preço do MDF na sua cidade e o plano de corte completo. Comece com ${TESTE_GRATIS_DIAS} dias grátis e cancele quando quiser.`
              : LOJA
                ? "Conteúdo exclusivo para quem tem acesso ao App do Marceneiro. Já tem acesso? Digite sua senha."
                : (texto ?? "Digite a senha de desbloqueio que você recebeu no WhatsApp para liberar todas as aulas e todos os projetos.")}
          </p>
        </div>
      </div>

      {assinatura ? (
        <div className="mt-5">
          {!email ? (
            <>
              <p className="mb-3 text-sm font-semibold text-bark-800">Entre com sua conta Google para começar:</p>
              <GoogleBotao clientId={clienteGoogle} onCredential={login} />
              <p className="mt-3 text-center text-xs text-bark-600">Usamos só o seu e-mail para identificar a sua assinatura (ou cortesia).</p>
            </>
          ) : (
            <>
              <p className="mb-3 text-sm text-bark-700">
                Conta: <strong className="break-all">{email}</strong>{" "}
                <button onClick={() => void sair()} className="underline">
                  trocar
                </button>
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <button disabled={!noApp || ocupado !== null || liberando} onClick={() => void assinar(SKU_ANUAL)} className="btn-cta flex flex-col items-center rounded-xl px-4 py-3 text-base disabled:opacity-60">
                  <span className="text-xs font-semibold uppercase tracking-wide">Melhor preço · economize 50%</span>
                  <span className="font-display text-lg">{ocupado === SKU_ANUAL ? "Abrindo…" : `${anual} por ano`}</span>
                  <span className="text-xs">{TESTE_GRATIS_DIAS} dias grátis</span>
                </button>
                <button disabled={!noApp || ocupado !== null || liberando} onClick={() => void assinar(SKU_MENSAL)} className="btn-ghost flex flex-col items-center rounded-xl px-4 py-3 text-base disabled:opacity-60">
                  <span className="text-xs font-semibold uppercase tracking-wide">Mensal</span>
                  <span className="font-display text-lg">{ocupado === SKU_MENSAL ? "Abrindo…" : `${mensal} por mês`}</span>
                  <span className="text-xs">{TESTE_GRATIS_DIAS} dias grátis</span>
                </button>
              </div>
              {!noApp && (
                <p className="mt-3 text-sm text-bark-700">
                  Para assinar, abra o app pela Google Play.{" "}
                  <a href={LINK_PLAY} className="font-semibold underline" target="_blank" rel="noopener noreferrer">
                    Abrir na Play Store
                  </a>
                </p>
              )}
              <p className="mt-3 text-xs text-bark-600">
                Depois dos {TESTE_GRATIS_DIAS} dias grátis, a cobrança é automática ({mensal}/mês ou {anual}/ano) na sua conta Google. Cancele a qualquer momento em Play Store → Pagamentos e assinaturas → Assinaturas.
              </p>
              {noApp && (
                <button onClick={() => { setErro(null); void restaurarPlay(confirmarCompra).then((r) => { if (r === "pendente") void liberarDepoisDoPagamento(); else if (r === "nenhuma") setErro("Não encontrei assinatura nesta conta Google. Confira se a Play Store está na mesma conta."); }); }} className="mt-2 text-sm font-semibold underline">
                  Já assinei — restaurar acesso
                </button>
              )}
            </>
          )}
          <details className="mt-5 text-sm">
            <summary className="cursor-pointer font-semibold text-bark-700">Tenho uma senha de acesso</summary>
            {campoSenha}
          </details>
        </div>
      ) : (
        <>
          <div className="mt-5">{campoSenha}</div>
          {conta && !email && (
            <div className="mt-4">
              <p className="mb-2 text-sm font-semibold text-bark-800">Ganhou acesso por e-mail? Entre com sua conta Google:</p>
              <GoogleBotao clientId={clienteGoogle} onCredential={login} />
            </div>
          )}
          {conta && email && (
            <p className="mt-3 text-sm text-bark-700">
              Conta: <strong className="break-all">{email}</strong> — esta conta ainda não tem acesso liberado.{" "}
              <button onClick={() => void sair()} className="underline">
                trocar
              </button>
            </p>
          )}
        </>
      )}

      <AnimatePresence>
        {erro && (
          <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-2 text-sm font-semibold text-red-400" role="alert">
            {erro}
          </motion.p>
        )}
        {liberando && !erro && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-3 text-sm font-semibold text-leaf-700" role="status">
            Assinatura confirmada pela Google! Liberando seu acesso… (pode levar alguns minutos)
          </motion.p>
        )}
        {ok && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-2 text-sm font-semibold text-leaf-700" role="status">
            Conferindo seu acesso…
          </motion.p>
        )}
      </AnimatePresence>

      {!LOJA && (
        <>
          <p className={`mt-5 mb-3 text-center text-sm font-semibold ${dark ? "text-wood-600" : "text-bark-800"}`}>Ainda não tem a senha? Efetue o pagamento PIX para receber a senha de desbloqueio.</p>
          <PixCard compact />
        </>
      )}
    </div>
  );
}
