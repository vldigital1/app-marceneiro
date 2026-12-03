"use client";

// Preço do MDF na cidade, informado pelos próprios marceneiros.
import { useEffect, useState } from "react";
import { UFS } from "@/lib/config-app";
import { useConfigApp } from "@/lib/config-cliente";
import { api, useAcesso } from "@/lib/acesso";
import { brl, dataBR } from "@/lib/orcamentos";
import { GoogleBotao } from "./GoogleBotao";
import { UnlockBox } from "./UnlockBox";

type Produto = { produto: string; media: number; menor: { preco: number; loja: string; data: string }; lojaBarata: { loja: string; media: number; n: number }; informes: number; ultimo: string; reajuste: number | null };
type Loja = { id: string; nome: string; uf: string; cidade: string; endereco: string; telefone: string };
type Resumo = { produtos: Produto[]; lojas: Loja[]; total: number };

const KEY = "amc-mdf-cidade";
const campo = "w-full rounded-xl border border-bark-900/10 bg-white px-3.5 py-2.5 text-[15px] text-bark-900 placeholder:text-bark-500/70 focus:border-wood-500 focus:ring-2 focus:ring-wood-200 focus:outline-none";
const cartao = "rounded-3xl border border-bark-900/[0.07] bg-white/90 p-4 shadow-[0_8px_30px_-12px_rgba(36,24,15,0.18)] sm:p-5";

export function PrecosMdf() {
  const acesso = useAcesso();
  const { config } = useConfigApp();
  const [uf, setUf] = useState("");
  const [cidade, setCidade] = useState("");
  const [cidades, setCidades] = useState<{ uf: string; cidade: string; n: number }[]>([]);
  const [resumo, setResumo] = useState<Resumo | null>(null);
  const [bloqueado, setBloqueado] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [erro, setErro] = useState("");
  // informar preço
  const [lojas, setLojas] = useState<string[]>([]);
  const [inf, setInf] = useState({ produto: "", loja: "", preco: "" });
  const [msgInf, setMsgInf] = useState<{ ok: boolean; t: string } | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as { uf: string; cidade: string } | null;
      if (s) {
        setUf(s.uf);
        setCidade(s.cidade);
      }
    } catch {}
    void fetch(`${api("mdf.php")}?acao=cidades`, { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { cidades?: { uf: string; cidade: string; n: number }[] }) => setCidades(j.cidades ?? []))
      .catch(() => {});
  }, []);

  const buscar = async () => {
    if (!uf || !cidade.trim()) return setErro("Escolha o estado e a cidade.");
    setErro("");
    setBuscando(true);
    try {
      localStorage.setItem(KEY, JSON.stringify({ uf, cidade: cidade.trim() }));
    } catch {}
    const q = `uf=${uf}&cidade=${encodeURIComponent(cidade.trim())}`;
    void fetch(`${api("mdf.php")}?acao=lojas&${q}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { lojas?: string[] }) => setLojas(j.lojas ?? []))
      .catch(() => {});
    try {
      const r = await fetch(`${api("mdf.php")}?acao=resumo&${q}`, { credentials: "same-origin", cache: "no-store" });
      if (r.status === 403) {
        setBloqueado(true);
        setResumo(null);
      } else {
        setBloqueado(false);
        setResumo((await r.json()) as Resumo);
      }
    } catch {
      setErro("Não consegui buscar os preços. Verifique a internet.");
    } finally {
      setBuscando(false);
    }
  };

  // assim que o acesso for liberado (assinou/entrou), busca de novo
  useEffect(() => {
    if (acesso.liberado && bloqueado) void buscar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acesso.liberado]);

  const informar = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsgInf(null);
    setEnviando(true);
    try {
      const r = await fetch(api("mdf.php"), { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ uf, cidade: cidade.trim(), ...inf }) });
      const j = (await r.json()) as { ok?: boolean; erro?: string };
      if (!j.ok) return setMsgInf({ ok: false, t: j.erro ?? "Não foi possível enviar." });
      setMsgInf({ ok: true, t: "Obrigado! Seu preço já entra na média da cidade." });
      setInf({ produto: inf.produto, loja: inf.loja, preco: "" });
      if (resumo) void buscar();
    } catch {
      setMsgInf({ ok: false, t: "Sem internet. Tente de novo." });
    } finally {
      setEnviando(false);
    }
  };

  const alertas = (resumo?.produtos ?? []).filter((p) => p.reajuste !== null && Math.abs(p.reajuste) >= 3);
  const cidadesUf = cidades.filter((c) => !uf || c.uf === uf);

  return (
    <div className="space-y-5">
      <div className={cartao}>
        <div className="grid grid-cols-[96px_1fr] gap-2">
          <select aria-label="Estado" className={campo} value={uf} onChange={(e) => setUf(e.target.value)}>
            <option value="">UF</option>
            {UFS.map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
          <input aria-label="Cidade" className={campo} list="mdf-cidades" placeholder="Sua cidade" value={cidade} onChange={(e) => setCidade(e.target.value)} />
          <datalist id="mdf-cidades">
            {cidadesUf.map((c) => (
              <option key={`${c.uf}${c.cidade}`} value={c.cidade}>
                {c.n} preço(s)
              </option>
            ))}
          </datalist>
        </div>
        <button type="button" disabled={buscando} onClick={() => void buscar()} className="mt-3 w-full rounded-2xl bg-bark-900 px-5 py-3.5 font-semibold text-white disabled:opacity-60">
          {buscando ? "Buscando…" : "Ver preços da cidade"}
        </button>
        {erro && <p className="mt-2 text-sm font-semibold text-rose-600">{erro}</p>}
      </div>

      {bloqueado && <UnlockBox titulo="Preço do MDF" recurso="O preço do MDF na sua cidade" />}

      {resumo && (
        <>
          {alertas.map((p) => (
            <p key={p.produto} className={`rounded-2xl px-4 py-3 text-sm font-semibold ring-1 ${p.reajuste! > 0 ? "bg-amber-50 text-amber-800 ring-amber-200" : "bg-emerald-50 text-emerald-800 ring-emerald-200"}`}>
              {p.reajuste! > 0 ? "⚠️ Reajuste:" : "✓ Baixou:"} {p.produto} {p.reajuste! > 0 ? "subiu" : "caiu"} {Math.abs(p.reajuste!).toLocaleString("pt-BR")}% no último mês em {cidade}.
            </p>
          ))}
          {resumo.produtos.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-wood-400 bg-white/70 p-6 text-center">
              <p className="font-display text-xl text-bark-900">Ainda não há preços em {cidade}</p>
              <p className="mt-1 text-sm text-bark-500">Seja o primeiro: informe quanto você pagou na última chapa aqui embaixo.</p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {resumo.produtos.map((p) => (
                <div key={p.produto} className={cartao}>
                  <p className="text-xs font-bold tracking-wide text-wood-600 uppercase">{p.produto}</p>
                  <p className="mt-1 font-display text-3xl text-bark-900">{brl(p.media)}</p>
                  <p className="text-xs text-bark-500">
                    média de {p.informes} preço(s) · último em {dataBR(p.ultimo)}
                    {p.reajuste !== null && Math.abs(p.reajuste) >= 1 && ` · ${p.reajuste > 0 ? "+" : ""}${p.reajuste.toLocaleString("pt-BR")}% no mês`}
                  </p>
                  <div className="mt-3 space-y-1 rounded-2xl bg-emerald-50 p-3 text-sm">
                    <p className="text-emerald-800">
                      <b>Mais barata:</b> {p.lojaBarata.loja} ({brl(p.lojaBarata.media)})
                    </p>
                    <p className="text-emerald-700/80">
                      Menor preço: {brl(p.menor.preco)} em {p.menor.loja}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
          {resumo.lojas.length > 0 && (
            <div className={cartao}>
              <h2 className="font-display text-lg text-bark-900">Lojas em {cidade}</h2>
              <ul className="mt-2 divide-y divide-bark-900/10">
                {resumo.lojas.map((l) => (
                  <li key={l.id} className="py-2 text-sm">
                    <b className="text-bark-900">{l.nome}</b>
                    {l.endereco && <span className="text-bark-600"> · {l.endereco}</span>}
                    {l.telefone && (
                      <a href={`tel:${l.telefone.replace(/\D/g, "")}`} className="ml-1 font-semibold text-wood-600">
                        {l.telefone}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}

      {/* informar preço: qualquer um que entrar com o Google pode ajudar */}
      <div className={cartao}>
        <h2 className="font-display text-xl text-bark-900">Informe o preço que você pagou</h2>
        <p className="mt-1 text-sm text-bark-500">Quanto mais marceneiros informam, mais certa fica a média da sua cidade. Leva 10 segundos.</p>
        {!acesso.conta ? (
          <p className="mt-3 text-sm text-bark-600">Estamos ativando o envio de preços. Em poucos dias você vai poder informar quanto pagou na chapa.</p>
        ) : !acesso.email ? (
          <div className="mt-3">
            <GoogleBotao clientId={acesso.clienteGoogle} onCredential={(c) => void acesso.entrarGoogle(c)} />
          </div>
        ) : !uf || !cidade.trim() ? (
          <p className="mt-3 text-sm font-semibold text-bark-700">Escolha a cidade lá em cima primeiro.</p>
        ) : (
          <form onSubmit={informar} className="mt-3 space-y-2">
            <select className={campo} value={inf.produto} onChange={(e) => setInf({ ...inf, produto: e.target.value })} required>
              <option value="">Tipo de chapa</option>
              {config.produtosMdf.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
            <input className={campo} list="mdf-lojas" placeholder="Loja onde comprou" value={inf.loja} onChange={(e) => setInf({ ...inf, loja: e.target.value })} required />
            <datalist id="mdf-lojas">
              {lojas.map((l) => (
                <option key={l} value={l} />
              ))}
            </datalist>
            <div className="relative">
              <span className="absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-bark-500">R$</span>
              <input className={`${campo} pl-10`} inputMode="decimal" placeholder="Preço da chapa inteira" value={inf.preco} onChange={(e) => setInf({ ...inf, preco: e.target.value.replace(/[^\d,.]/g, "") })} required />
            </div>
            <button disabled={enviando} className="w-full rounded-2xl bg-wood-500 px-5 py-3 font-semibold text-white disabled:opacity-60">
              {enviando ? "Enviando…" : `Informar preço em ${cidade.trim()}/${uf}`}
            </button>
            {msgInf && <p className={`text-sm font-semibold ${msgInf.ok ? "text-leaf-700" : "text-rose-600"}`}>{msgInf.t}</p>}
          </form>
        )}
      </div>
    </div>
  );
}
