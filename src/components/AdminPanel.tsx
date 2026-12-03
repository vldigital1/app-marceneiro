"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { api, useAcesso } from "@/lib/acesso";
import { GoogleBotao } from "./GoogleBotao";

type Cortesia = { email: string; nota: string; ate: string | null; criado: string };
type Assinante = { email: string; plano: string; ate: string };
type Dados = { cortesias: Cortesia[]; assinantes: Assinante[] };

const dia = (iso: string) => new Date(iso).toLocaleDateString("pt-BR");

async function chamar(corpo: object): Promise<(Dados & { ok: boolean; erro?: string; liberados?: number; ignorados?: number }) | null> {
  try {
    const r = await fetch(api("admin.php"), { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
    return await r.json();
  } catch {
    return null;
  }
}

/** Painel do dono: dar e tirar acesso (cortesia) por e-mail e ver quem assina. */
export function AdminPanel() {
  const { carregando, conta, clienteGoogle, email, admin, entrarGoogle, sair, offline } = useAcesso();
  const [dados, setDados] = useState<Dados | null>(null);
  const [emails, setEmails] = useState("");
  const [nota, setNota] = useState("");
  const [dias, setDias] = useState("");
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [busca, setBusca] = useState("");
  const [enviando, setEnviando] = useState(false);

  const carregar = useCallback(async () => {
    const r = await chamar({ acao: "listar" });
    if (r?.ok) setDados({ cortesias: r.cortesias, assinantes: r.assinantes });
    else setMsg({ tipo: "erro", texto: r?.erro ?? "Não consegui carregar a lista." });
  }, []);

  useEffect(() => {
    if (admin) void carregar();
  }, [admin, carregar]);

  const liberar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emails.trim()) return;
    setEnviando(true);
    setMsg(null);
    const r = await chamar({ acao: "dar", emails, nota, dias });
    setEnviando(false);
    if (!r?.ok) return setMsg({ tipo: "erro", texto: r?.erro ?? "Não foi possível liberar." });
    setDados({ cortesias: r.cortesias, assinantes: r.assinantes });
    setMsg({ tipo: "ok", texto: `${r.liberados} e-mail(s) liberado(s)${r.ignorados ? ` · ${r.ignorados} ignorado(s) (e-mail inválido ou repetido)` : ""}.` });
    setEmails("");
    setNota("");
  };

  const remover = async (e: string) => {
    if (!confirm(`Tirar o acesso cortesia de ${e}?`)) return;
    const r = await chamar({ acao: "remover", email: e });
    if (r?.ok) {
      setDados({ cortesias: r.cortesias, assinantes: r.assinantes });
      setMsg({ tipo: "ok", texto: `Acesso de ${e} removido.` });
    } else setMsg({ tipo: "erro", texto: r?.erro ?? "Não foi possível remover." });
  };

  const q = busca.trim().toLowerCase();
  const cortesias = useMemo(() => (dados?.cortesias ?? []).filter((c) => !q || c.email.includes(q) || c.nota.toLowerCase().includes(q)), [dados, q]);
  const assinantes = useMemo(() => (dados?.assinantes ?? []).filter((a) => !q || a.email.includes(q)), [dados, q]);
  const agora = Date.now();

  if (carregando) return <div className="h-24 animate-pulse rounded-xl bg-wood-100" />;
  if (offline || !conta) return <p className="rounded-xl border border-bark-900/10 bg-white p-5 text-bark-700">O painel só funciona na versão com login configurado (Vercel + Google + banco de dados).</p>;

  if (!email)
    return (
      <div className="max-w-md rounded-2xl border border-wood-400/40 bg-wood-50 p-6">
        <p className="mb-3 font-semibold text-bark-900">Entre com a conta Google de administrador:</p>
        <GoogleBotao clientId={clienteGoogle} onCredential={(c) => void entrarGoogle(c).then((r) => r && setMsg({ tipo: "erro", texto: r }))} />
        {msg && <p className="mt-3 text-sm text-red-500">{msg.texto}</p>}
      </div>
    );

  if (!admin)
    return (
      <div className="max-w-md rounded-2xl border border-bark-900/10 bg-white p-6">
        <p className="font-semibold text-bark-900">Esta conta não tem permissão de administrador.</p>
        <p className="mt-1 break-all text-sm text-bark-700">{email}</p>
        <button onClick={() => void sair()} className="btn-ghost mt-4 py-2 text-sm">
          Entrar com outra conta
        </button>
      </div>
    );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-bark-700">
        <span>
          Administrador: <strong className="break-all">{email}</strong>
        </span>
        <button onClick={() => void sair()} className="btn-ghost py-2 text-sm">
          Sair
        </button>
      </div>

      <section className="rounded-2xl border border-wood-400/40 bg-wood-50 p-5 sm:p-6">
        <h2 className="font-display text-xl text-bark-900">Liberar acesso (cortesia)</h2>
        <p className="mt-1 text-sm text-bark-700">A pessoa entra no app com o Google desse e-mail e fica com tudo liberado, sem pagar. Cole vários e-mails de uma vez (um por linha ou separados por vírgula).</p>
        <form onSubmit={liberar} className="mt-4 space-y-3">
          <textarea value={emails} onChange={(e) => setEmails(e.target.value)} rows={4} placeholder={"maria@gmail.com\njoao@gmail.com"} className="w-full rounded-xl border border-bark-900/20 bg-white px-4 py-3 text-base focus:border-wood-500 focus:outline-none" />
          <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
            <input value={nota} onChange={(e) => setNota(e.target.value)} maxLength={120} placeholder="Anotação (ex.: aluno do curso, parceiro) — opcional" className="rounded-xl border border-bark-900/20 bg-white px-4 py-3 text-base focus:border-wood-500 focus:outline-none" />
            <input value={dias} onChange={(e) => setDias(e.target.value.replace(/\D/g, ""))} inputMode="numeric" placeholder="Dias (vazio = sem fim)" className="rounded-xl border border-bark-900/20 bg-white px-4 py-3 text-base focus:border-wood-500 focus:outline-none" />
          </div>
          <button disabled={enviando || !emails.trim()} className="btn-cta rounded-xl px-6 py-3 text-base disabled:opacity-60">
            {enviando ? "Liberando…" : "Liberar acesso"}
          </button>
        </form>
        {msg && (
          <p className={`mt-3 text-sm font-semibold ${msg.tipo === "ok" ? "text-leaf-700" : "text-red-500"}`} role="status">
            {msg.texto}
          </p>
        )}
      </section>

      <div>
        <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar e-mail ou anotação…" className="w-full rounded-xl border border-bark-900/20 bg-white px-4 py-3 text-base focus:border-wood-500 focus:outline-none sm:max-w-sm" />
      </div>

      <section>
        <h2 className="font-display text-xl text-bark-900">
          Cortesias <span className="text-base text-bark-600">({dados?.cortesias.length ?? 0})</span>
        </h2>
        {!dados ? (
          <p className="mt-3 text-sm text-bark-600">Carregando…</p>
        ) : cortesias.length === 0 ? (
          <p className="mt-3 text-sm text-bark-600">Nenhuma cortesia {q ? "encontrada" : "ainda"}.</p>
        ) : (
          <ul className="mt-3 divide-y divide-bark-900/10 overflow-hidden rounded-xl border border-bark-900/10 bg-white">
            {cortesias.map((c) => {
              const vencida = c.ate !== null && Date.parse(c.ate) < agora;
              return (
                <li key={c.email} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div className="min-w-0">
                    <p className="break-all font-semibold text-bark-900">{c.email}</p>
                    <p className="text-xs text-bark-600">
                      {c.nota ? `${c.nota} · ` : ""}
                      criado em {dia(c.criado)} · {c.ate ? (vencida ? `venceu em ${dia(c.ate)}` : `vale até ${dia(c.ate)}`) : "sem data para acabar"}
                    </p>
                  </div>
                  <button onClick={() => void remover(c.email)} className="rounded-full border border-red-300 px-3 py-1 text-sm font-semibold text-red-600">
                    Remover
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <h2 className="font-display text-xl text-bark-900">
          Assinantes da Play Store <span className="text-base text-bark-600">({dados?.assinantes.length ?? 0})</span>
        </h2>
        {assinantes.length === 0 ? (
          <p className="mt-3 text-sm text-bark-600">Nenhum assinante {q ? "encontrado" : "ainda"}.</p>
        ) : (
          <ul className="mt-3 divide-y divide-bark-900/10 overflow-hidden rounded-xl border border-bark-900/10 bg-white">
            {assinantes.map((a) => (
              <li key={a.email} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <p className="break-all font-semibold text-bark-900">{a.email}</p>
                <p className="text-xs text-bark-600">
                  {a.plano} · {Date.parse(a.ate) > agora ? `ativa até ${dia(a.ate)}` : `venceu em ${dia(a.ate)}`}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
