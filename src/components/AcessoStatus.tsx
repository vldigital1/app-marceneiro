"use client";

import Link from "next/link";
import { useAcesso, type Motivo } from "@/lib/acesso";
import { ExcluirConta } from "./ExcluirConta";
import { UnlockBox } from "./UnlockBox";

const MOTIVO: Record<Motivo, string> = { lancamento: "acesso de lançamento", senha: "senha de desbloqueio", cortesia: "acesso cortesia", assinatura: "assinatura ativa" };
const data = (iso: string) => new Date(iso).toLocaleDateString("pt-BR");

/** Mostra se este aparelho já está desbloqueado (e permite sair). */
export function AcessoStatus() {
  const { carregando, liberado, sair, sairTodos, offline, motivo, email, ate, admin } = useAcesso();
  if (carregando) return <div className="h-20 animate-pulse rounded-xl bg-wood-100" />;
  if (liberado)
    return (
      <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-leaf-600/30 bg-leaf-50 p-4">
        <div>
          <p className="font-semibold text-leaf-700">✓ App desbloqueado: todas as aulas e projetos liberados.</p>
          <p className="mt-0.5 text-sm text-leaf-700/80">
            {motivo ? `Por ${MOTIVO[motivo]}` : ""}
            {ate ? ` · até ${data(ate)}` : ""}
            {email ? ` · ${email}` : ""}
          </p>
          {admin && (
            <Link href="/admin/" className="mt-1 inline-block text-sm font-semibold underline">
              Abrir painel do administrador
            </Link>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => confirm("Sair do acesso neste aparelho? Você vai precisar entrar de novo.") && sair()} className="btn-ghost py-2 text-sm">
            Sair deste aparelho
          </button>
          {email && (
            <button
              onClick={() => confirm("Sair da sua conta em TODOS os aparelhos (celulares e computadores)? Use se perdeu o celular ou entrou em um aparelho de outra pessoa.") && sairTodos()}
              className="btn-ghost py-2 text-sm"
            >
              Sair de todos os aparelhos
            </button>
          )}
        </div>
      </div>
      <ExcluirConta />
      </div>
    );
  return (
    <div className="space-y-2">
      {offline && <p className="text-sm text-bark-600">Servidor de desbloqueio indisponível neste endereço.</p>}
      <UnlockBox titulo="Desbloquear o app" />
      <ExcluirConta />
    </div>
  );
}
