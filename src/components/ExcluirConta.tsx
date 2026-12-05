"use client";

// Exclusão de conta dentro do app (exigência da Google Play para apps com login).
import Link from "next/link";
import { useState } from "react";
import { useAcesso } from "@/lib/acesso";

export function ExcluirConta() {
  const { email, excluirConta } = useAcesso();
  const [aberto, setAberto] = useState(false);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [msg, setMsg] = useState("");
  if (!email) return msg ? <p className="text-sm font-semibold text-leaf-700">{msg}</p> : null;

  const confirmar = async () => {
    setEnviando(true);
    const erro = await excluirConta();
    setEnviando(false);
    if (erro) return setMsg(erro);
    setAberto(false);
    setMsg("Conta excluída. Seus dados foram apagados do nosso servidor.");
  };

  return (
    <div className="rounded-xl border border-bark-900/10 bg-white p-4 text-sm text-bark-700">
      {!aberto ? (
        <button type="button" onClick={() => setAberto(true)} className="font-semibold text-red-600 underline underline-offset-2">
          Excluir minha conta
        </button>
      ) : (
        <div className="space-y-3">
          <p className="font-semibold text-bark-900">Excluir a conta {email}?</p>
          <p>
            Vamos apagar do servidor o seu e-mail, a sua vitrine (fotos e textos), a cortesia ou o registro da assinatura, e tirar o seu e-mail dos preços de MDF que você informou. Não dá para
            desfazer. Orçamentos e clientes ficam só neste aparelho.
          </p>
          <p>
            <b>A assinatura da Google Play não é cancelada sozinha:</b> cancele na Play Store em Pagamentos e assinaturas.{" "}
            <Link href="/privacidade/#excluir-conta" className="underline">
              Saiba mais
            </Link>
          </p>
          <label className="block">
            Para confirmar, digite <b>EXCLUIR</b>:
            <input value={texto} onChange={(e) => setTexto(e.target.value)} className="mt-1 w-full rounded-xl border border-bark-900/20 px-3 py-2" autoCapitalize="characters" />
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={texto.trim().toUpperCase() !== "EXCLUIR" || enviando} onClick={() => void confirmar()} className="rounded-xl bg-red-600 px-4 py-2 font-semibold text-white disabled:opacity-50">
              {enviando ? "Excluindo…" : "Excluir conta"}
            </button>
            <button type="button" onClick={() => setAberto(false)} className="btn-ghost py-2 text-sm">
              Cancelar
            </button>
          </div>
        </div>
      )}
      {msg && <p className="mt-2 font-semibold text-red-600">{msg}</p>}
    </div>
  );
}
