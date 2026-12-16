"use client";

// Painel do dono do app: cortesias, assinantes, avisos, mensagens prontas, preço do MDF e vitrines.
import { useCallback, useEffect, useMemo, useState } from "react";
import { api, useAcesso } from "@/lib/acesso";
import { CONFIG_PADRAO, UFS, type ConfigApp, type Modelo } from "@/lib/config-app";
import { GoogleBotao } from "./GoogleBotao";

type Cortesia = { email: string; nota: string; ate: string | null; criado: string };
type Assinante = { email: string; plano: string; ate: string };
type Informe = { id: string; email: string; uf: string; cidade: string; loja: string; produto: string; preco: number; data: string };
type Loja = { id: string; nome: string; uf: string; cidade: string; endereco: string; telefone: string };
type Vitrine = { slug: string; email: string; nome: string; cidade: string; uf: string; whatsapp: string; fotos: string[]; atualizado: string; oculta?: boolean; destaque?: boolean; denuncias?: { motivo: string; data: string }[] };
type Resposta = { ok: boolean; erro?: string; liberados?: number; ignorados?: number; cortesias?: Cortesia[]; assinantes?: Assinante[]; config?: ConfigApp; informes?: Informe[]; lojas?: Loja[]; vitrines?: Vitrine[] };

const dia = (iso: string) => new Date(iso).toLocaleDateString("pt-BR");
const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const campo = "w-full rounded-xl border border-bark-900/20 bg-white px-4 py-2.5 text-base focus:border-wood-500 focus:outline-none";
const caixa = "rounded-2xl border border-wood-400/40 bg-wood-50 p-5 sm:p-6";
const lista = "divide-y divide-bark-900/10 overflow-hidden rounded-xl border border-bark-900/10 bg-white";

async function chamar(corpo: object): Promise<Resposta> {
  try {
    const r = await fetch(api("admin.php"), { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
    return (await r.json()) as Resposta;
  } catch {
    return { ok: false, erro: "Sem conexão com o servidor." };
  }
}

function Aviso({ msg }: { msg: { tipo: "ok" | "erro"; texto: string } | null }) {
  if (!msg) return null;
  return (
    <p className={`mt-3 text-sm font-semibold ${msg.tipo === "ok" ? "text-leaf-700" : "text-red-500"}`} role="status">
      {msg.texto}
    </p>
  );
}

type Msg = { tipo: "ok" | "erro"; texto: string } | null;

// ───────────────────────────── Cortesias ─────────────────────────────
function Cortesias({ dados, setDados }: { dados: Resposta | null; setDados: (r: Resposta) => void }) {
  const [emails, setEmails] = useState("");
  const [nota, setNota] = useState("");
  const [dias, setDias] = useState("");
  const [msg, setMsg] = useState<Msg>(null);
  const [busca, setBusca] = useState("");
  const [enviando, setEnviando] = useState(false);
  const q = busca.trim().toLowerCase();
  const itens = (dados?.cortesias ?? []).filter((c) => !q || c.email.includes(q) || c.nota.toLowerCase().includes(q));
  const agora = Date.now();

  const liberar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emails.trim()) return;
    setEnviando(true);
    const r = await chamar({ acao: "dar", emails, nota, dias });
    setEnviando(false);
    if (!r.ok) return setMsg({ tipo: "erro", texto: r.erro ?? "Não foi possível liberar." });
    setDados(r);
    setMsg({ tipo: "ok", texto: `${r.liberados} e-mail(s) liberado(s)${r.ignorados ? ` · ${r.ignorados} ignorado(s) (inválido ou repetido)` : ""}.` });
    setEmails("");
    setNota("");
  };
  const remover = async (e: string) => {
    if (!confirm(`Tirar o acesso cortesia de ${e}?`)) return;
    const r = await chamar({ acao: "remover", email: e });
    if (r.ok) setDados(r);
    setMsg(r.ok ? { tipo: "ok", texto: `Acesso de ${e} removido.` } : { tipo: "erro", texto: r.erro ?? "Erro." });
  };

  return (
    <div className="space-y-6">
      <section className={caixa}>
        <h2 className="font-display text-xl text-bark-900">Liberar acesso (cortesia)</h2>
        <p className="mt-1 text-sm text-bark-700">A pessoa entra no app com o Google desse e-mail e fica com tudo liberado, sem pagar. Cole vários e-mails (um por linha ou separados por vírgula).</p>
        <form onSubmit={liberar} className="mt-4 space-y-3">
          <textarea value={emails} onChange={(e) => setEmails(e.target.value)} rows={4} placeholder={"maria@gmail.com\njoao@gmail.com"} className={campo} />
          <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
            <input value={nota} onChange={(e) => setNota(e.target.value)} maxLength={120} placeholder="Anotação (ex.: aluno do curso) — opcional" className={campo} />
            <input value={dias} onChange={(e) => setDias(e.target.value.replace(/\D/g, ""))} inputMode="numeric" placeholder="Dias (vazio = sem fim)" className={campo} />
          </div>
          <button disabled={enviando || !emails.trim()} className="btn-cta rounded-xl px-6 py-3 text-base disabled:opacity-60">
            {enviando ? "Liberando…" : "Liberar acesso"}
          </button>
        </form>
        <Aviso msg={msg} />
      </section>
      <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar e-mail ou anotação…" className={`${campo} sm:max-w-sm`} />
      {itens.length === 0 ? (
        <p className="text-sm text-bark-600">Nenhuma cortesia {q ? "encontrada" : "ainda"}.</p>
      ) : (
        <ul className={lista}>
          {itens.map((c) => {
            const vencida = c.ate !== null && Date.parse(c.ate) < agora;
            return (
              <li key={c.email} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <div className="min-w-0">
                  <p className="font-semibold break-all text-bark-900">{c.email}</p>
                  <p className="text-xs text-bark-600">
                    {c.nota ? `${c.nota} · ` : ""}criado em {dia(c.criado)} · {c.ate ? (vencida ? `venceu em ${dia(c.ate)}` : `vale até ${dia(c.ate)}`) : "sem data para acabar"}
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
    </div>
  );
}

// ───────────────────────────── Assinantes ─────────────────────────────
function Assinantes({ dados }: { dados: Resposta | null }) {
  const [busca, setBusca] = useState("");
  const q = busca.trim().toLowerCase();
  const itens = (dados?.assinantes ?? []).filter((a) => !q || a.email.includes(q));
  const agora = Date.now();
  const ativos = (dados?.assinantes ?? []).filter((a) => Date.parse(a.ate) > agora);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        {[
          ["Ativos", ativos.length],
          ["Mensal", ativos.filter((a) => a.plano === "Mensal").length],
          ["Anual", ativos.filter((a) => a.plano === "Anual").length],
        ].map(([k, v]) => (
          <div key={k} className="rounded-2xl bg-white p-3 text-center ring-1 ring-bark-900/10">
            <p className="font-display text-2xl text-bark-900">{v}</p>
            <p className="text-xs font-semibold text-bark-500 uppercase">{k}</p>
          </div>
        ))}
      </div>
      <p className="text-sm text-bark-600">Quem cancela continua aparecendo até o fim do período pago. Os valores e reembolsos ficam no Play Console.</p>
      <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar e-mail…" className={`${campo} sm:max-w-sm`} />
      {itens.length === 0 ? (
        <p className="text-sm text-bark-600">Nenhum assinante {q ? "encontrado" : "ainda"}.</p>
      ) : (
        <ul className={lista}>
          {itens.map((a) => (
            <li key={a.email} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
              <p className="font-semibold break-all text-bark-900">{a.email}</p>
              <p className="text-xs text-bark-600">
                {a.plano} · {Date.parse(a.ate) > agora ? `ativa até ${dia(a.ate)}` : `venceu em ${dia(a.ate)}`}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ───────────────────────────── Notificações no celular ─────────────────────────────
type ResumoAvisos = { inscritos: number; proxima: { titulo: string; texto: string }; indice: number; total: number; ultimo: string | null; configurado: boolean; enviados?: number; erro?: string };
function NotificacoesCelular() {
  const [r, setR] = useState<ResumoAvisos | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  useEffect(() => {
    void chamar({ acao: "avisos" }).then((x) => setR(x as unknown as ResumoAvisos));
  }, []);
  const enviar = async () => {
    if (!r || !confirm(`Mandar agora para ${r.inscritos} aparelho(s)?\n\n${r.proxima.titulo}\n${r.proxima.texto}`)) return;
    setEnviando(true);
    const x = (await chamar({ acao: "avisos-enviar" })) as unknown as ResumoAvisos;
    setR(x);
    setMsg(x.erro ? { tipo: "erro", texto: x.erro } : { tipo: "ok", texto: `Enviado para ${x.enviados ?? 0} aparelho(s).` });
    setEnviando(false);
  };
  const ultimo = r?.ultimo ? (JSON.parse(r.ultimo) as { em: string; titulo: string; enviados: number }) : null;
  return (
    <section className={caixa}>
      <h2 className="font-display text-xl text-bark-900">Notificações no celular</h2>
      <p className="mt-1 text-sm text-bark-700">Sai sozinha segunda, quarta e sexta às 19h (banco em src/content/notificacoes.ts). Quem ativou os avisos no app recebe.</p>
      {!r ? (
        <div className="mt-4 h-16 animate-pulse rounded-xl bg-wood-100" />
      ) : (
        <>
          {!r.configurado && <p className="mt-3 text-sm font-semibold text-red-500">Faltam as chaves VAPID na Vercel: o envio ainda não funciona.</p>}
          <p className="mt-3 text-sm text-bark-800">
            <strong className="num">{r.inscritos}</strong> aparelho(s) com avisos ligados · próxima: {r.indice + 1} de {r.total}
          </p>
          <div className="mt-3 rounded-xl border border-bark-900/10 bg-white p-4">
            <p className="font-semibold text-bark-900">{r.proxima.titulo}</p>
            <p className="text-sm text-bark-700">{r.proxima.texto}</p>
          </div>
          {ultimo && <p className="mt-2 text-xs text-bark-600">Última: {ultimo.titulo} · {dia(ultimo.em)} · {ultimo.enviados} enviados</p>}
          <button type="button" disabled={enviando || !r.configurado} onClick={() => void enviar()} className="mt-4 rounded-xl bg-bark-900 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">
            {enviando ? "Enviando…" : "Enviar a próxima agora"}
          </button>
          <Aviso msg={msg} />
        </>
      )}
    </section>
  );
}

// ───────────────────────────── Avisos ─────────────────────────────
function Avisos({ cfg, salvar }: { cfg: ConfigApp; salvar: (c: Partial<ConfigApp>) => Promise<Msg> }) {
  const [aviso, setAviso] = useState(cfg.aviso);
  const [lanc, setLanc] = useState(cfg.lancamento);
  const [msg, setMsg] = useState<Msg>(null);
  return (
    <div className="space-y-6">
      <NotificacoesCelular />
      <section className={caixa}>
        <h2 className="font-display text-xl text-bark-900">Lançamento grátis</h2>
        <p className="mt-1 text-sm text-bark-700">Enquanto estiver ligado, todo mundo no app da loja usa tudo sem pagar. Desligue para começar a cobrar a assinatura (catálogo, aulas e plano de corte básico continuam grátis).</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          {(
            [
              ["sim", "Ligado (tudo grátis)"],
              ["nao", "Desligado (cobrando)"],
              ["env", "Seguir a Vercel"],
            ] as const
          ).map(([v, t]) => (
            <button key={v} type="button" onClick={() => setLanc(v)} className={`rounded-xl px-4 py-3 text-sm font-semibold ${lanc === v ? "bg-bark-900 text-white" : "bg-white text-bark-700 ring-1 ring-bark-900/15"}`}>
              {t}
            </button>
          ))}
        </div>
      </section>
      <section className={caixa}>
        <h2 className="font-display text-xl text-bark-900">Faixa de aviso</h2>
        <p className="mt-1 text-sm text-bark-700">Aparece no topo do início e do catálogo para todos. Use para promoções, novidades ou avisos.</p>
        <label className="mt-4 flex items-center gap-2 text-sm font-semibold text-bark-800">
          <input type="checkbox" checked={aviso.ativo} onChange={(e) => setAviso({ ...aviso, ativo: e.target.checked })} className="h-5 w-5" />
          Mostrar a faixa
        </label>
        <textarea value={aviso.texto} onChange={(e) => setAviso({ ...aviso, texto: e.target.value })} maxLength={220} rows={2} placeholder="Ex.: 🎉 Novos projetos de cozinha chegaram! Confira no catálogo." className={`${campo} mt-3`} />
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <input value={aviso.rotulo} onChange={(e) => setAviso({ ...aviso, rotulo: e.target.value })} maxLength={40} placeholder="Texto do botão (opcional)" className={campo} />
          <input value={aviso.link} onChange={(e) => setAviso({ ...aviso, link: e.target.value })} placeholder="Link do botão: /catalogo/ ou https://…" className={campo} />
        </div>
        {aviso.ativo && aviso.texto && (
          <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-wood-400/50 bg-white p-4 sm:flex-row sm:items-center">
            <p className="min-w-0 flex-1 text-sm font-semibold">{aviso.texto}</p>
            {aviso.rotulo && <span className="rounded-full bg-bark-900 px-5 py-2 text-center text-sm font-semibold text-wood-50">{aviso.rotulo}</span>}
          </div>
        )}
      </section>
      <button type="button" onClick={async () => setMsg(await salvar({ aviso, lancamento: lanc }))} className="btn-cta rounded-xl px-6 py-3">
        Salvar avisos
      </button>
      <Aviso msg={msg} />
    </div>
  );
}

// ───────────────────────────── Mensagens ─────────────────────────────
const GRUPOS: { k: "retorno" | "contato" | "avaliacao" | "indicacao" | "regulagem"; t: string; d: string }[] = [
  { k: "retorno", t: "Retorno de orçamento", d: "Cliente recebeu o orçamento e não respondeu. A ordem conta: o 1º é sugerido no 2º dia, o 2º depois, e assim por diante." },
  { k: "contato", t: "Cliente que não fechou", d: "Chamou, mas ainda não tem orçamento enviado." },
  { k: "avaliacao", t: "Pedir avaliação no Google", d: "Na entrega. {link} vira o link de avaliação da marcenaria." },
  { k: "indicacao", t: "Pedir indicação", d: "Logo depois da entrega." },
  { k: "regulagem", t: "Regulagem de 6 meses", d: "Seis meses depois da entrega." },
];

function Mensagens({ cfg, salvar }: { cfg: ConfigApp; salvar: (c: Partial<ConfigApp>) => Promise<Msg> }) {
  const [m, setM] = useState(cfg.mensagens);
  const [msg, setMsg] = useState<Msg>(null);
  const muda = (k: (typeof GRUPOS)[number]["k"], i: number, p: Partial<Modelo>) => setM((x) => ({ ...x, [k]: x[k].map((it, j) => (j === i ? { ...it, ...p } : it)) }));
  return (
    <div className="space-y-6">
      <p className="rounded-xl bg-white px-4 py-3 text-sm text-bark-700 ring-1 ring-bark-900/10">
        Marcadores que o app troca sozinho: <code>{"{cliente}"}</code> <code>{"{marcenaria}"}</code> <code>{"{projeto}"}</code> <code>{"{valor}"}</code> <code>{"{dias}"}</code> <code>{"{link}"}</code> <code>{"{garantia}"}</code>
      </p>
      {GRUPOS.map((g) => (
        <section key={g.k} className={caixa}>
          <h2 className="font-display text-xl text-bark-900">{g.t}</h2>
          <p className="mt-1 text-sm text-bark-700">{g.d}</p>
          <div className="mt-4 space-y-4">
            {m[g.k].map((it, i) => (
              <div key={it.id} className="rounded-xl bg-white p-3 ring-1 ring-bark-900/10">
                <div className="flex gap-2">
                  <input value={it.titulo} onChange={(e) => muda(g.k, i, { titulo: e.target.value })} maxLength={60} placeholder="Nome da mensagem" className={`${campo} font-semibold`} />
                  <button type="button" onClick={() => setM((x) => ({ ...x, [g.k]: x[g.k].filter((_, j) => j !== i) }))} disabled={m[g.k].length <= 1} className="shrink-0 rounded-xl px-3 text-sm font-semibold text-red-600 disabled:opacity-30">
                    Apagar
                  </button>
                </div>
                <textarea value={it.texto} onChange={(e) => muda(g.k, i, { texto: e.target.value })} rows={4} maxLength={1000} className={`${campo} mt-2 text-[15px]`} />
              </div>
            ))}
            <button type="button" onClick={() => setM((x) => ({ ...x, [g.k]: [...x[g.k], { id: `${g.k}${Date.now().toString(36)}`, titulo: "Nova mensagem", texto: "Oi, {cliente}! " }] }))} className="rounded-xl border-2 border-dashed border-wood-400 px-4 py-2 text-sm font-semibold text-wood-600">
              + Adicionar mensagem
            </button>
          </div>
        </section>
      ))}
      <section className={caixa}>
        <h2 className="font-display text-xl text-bark-900">Termos do certificado de garantia</h2>
        <textarea value={m.garantia} onChange={(e) => setM({ ...m, garantia: e.target.value })} rows={6} maxLength={1500} className={`${campo} mt-3 text-[15px]`} />
      </section>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={async () => setMsg(await salvar({ mensagens: m }))} className="btn-cta rounded-xl px-6 py-3">
          Salvar mensagens
        </button>
        <button type="button" onClick={() => confirm("Voltar todas as mensagens para o texto original?") && setM(CONFIG_PADRAO.mensagens)} className="btn-ghost rounded-xl px-4 py-3 text-sm">
          Restaurar textos originais
        </button>
      </div>
      <Aviso msg={msg} />
    </div>
  );
}

// ───────────────────────────── MDF ─────────────────────────────
const LOJA_VAZIA: Loja = { id: "", nome: "", uf: "", cidade: "", endereco: "", telefone: "" };

function Mdf({ cfg, salvar }: { cfg: ConfigApp; salvar: (c: Partial<ConfigApp>) => Promise<Msg> }) {
  const [d, setD] = useState<Resposta | null>(null);
  const [loja, setLoja] = useState<Loja>(LOJA_VAZIA);
  const [produtos, setProdutos] = useState(cfg.produtosMdf.join("\n"));
  const [filtro, setFiltro] = useState("");
  const [msg, setMsg] = useState<Msg>(null);
  useEffect(() => {
    void chamar({ acao: "mdf" }).then(setD);
  }, []);
  const f = filtro.trim().toLowerCase();
  const informes = (d?.informes ?? []).filter((i) => !f || `${i.cidade} ${i.uf} ${i.loja} ${i.produto} ${i.email}`.toLowerCase().includes(f));
  const lojas = (d?.lojas ?? []).filter((l) => !f || `${l.nome} ${l.cidade} ${l.uf}`.toLowerCase().includes(f));

  const salvarLoja = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await chamar({ acao: "loja-salvar", loja });
    if (r.lojas) setD(r);
    setMsg(r.ok ? { tipo: "ok", texto: `Loja ${loja.nome} salva.` } : { tipo: "erro", texto: r.erro ?? "Erro." });
    if (r.ok) setLoja(LOJA_VAZIA);
  };

  return (
    <div className="space-y-6">
      <section className={caixa}>
        <h2 className="font-display text-xl text-bark-900">{loja.id ? "Editar loja" : "Cadastrar loja"}</h2>
        <p className="mt-1 text-sm text-bark-700">Lojas cadastradas aparecem para os marceneiros da cidade e na lista de sugestões ao informar preço.</p>
        <form onSubmit={salvarLoja} className="mt-4 grid gap-2 sm:grid-cols-2">
          <input value={loja.nome} onChange={(e) => setLoja({ ...loja, nome: e.target.value })} placeholder="Nome da loja" className={campo} required />
          <div className="grid grid-cols-[90px_1fr] gap-2">
            <select value={loja.uf} onChange={(e) => setLoja({ ...loja, uf: e.target.value })} className={campo} required>
              <option value="">UF</option>
              {UFS.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
            <input value={loja.cidade} onChange={(e) => setLoja({ ...loja, cidade: e.target.value })} placeholder="Cidade" className={campo} required />
          </div>
          <input value={loja.endereco} onChange={(e) => setLoja({ ...loja, endereco: e.target.value })} placeholder="Endereço (opcional)" className={campo} />
          <input value={loja.telefone} onChange={(e) => setLoja({ ...loja, telefone: e.target.value })} placeholder="Telefone (opcional)" className={campo} />
          <div className="flex gap-2 sm:col-span-2">
            <button className="btn-cta rounded-xl px-6 py-3">{loja.id ? "Salvar loja" : "Cadastrar loja"}</button>
            {loja.id && (
              <button type="button" onClick={() => setLoja(LOJA_VAZIA)} className="btn-ghost rounded-xl px-4 py-3 text-sm">
                Cancelar
              </button>
            )}
          </div>
        </form>
        <Aviso msg={msg} />
      </section>

      <section className={caixa}>
        <h2 className="font-display text-xl text-bark-900">Tipos de chapa</h2>
        <p className="mt-1 text-sm text-bark-700">Um por linha. É a lista que o marceneiro escolhe ao informar o preço.</p>
        <textarea value={produtos} onChange={(e) => setProdutos(e.target.value)} rows={6} className={`${campo} mt-3`} />
        <button type="button" onClick={async () => setMsg(await salvar({ produtosMdf: produtos.split("\n").map((x) => x.trim()).filter(Boolean) }))} className="btn-cta mt-3 rounded-xl px-6 py-3">
          Salvar tipos de chapa
        </button>
      </section>

      <input value={filtro} onChange={(e) => setFiltro(e.target.value)} placeholder="Filtrar por cidade, loja, chapa ou e-mail…" className={`${campo} sm:max-w-md`} />

      <section>
        <h2 className="mb-2 font-display text-xl text-bark-900">
          Lojas <span className="text-base text-bark-600">({lojas.length})</span>
        </h2>
        {lojas.length === 0 ? (
          <p className="text-sm text-bark-600">Nenhuma loja cadastrada.</p>
        ) : (
          <ul className={lista}>
            {lojas.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <div className="min-w-0">
                  <p className="font-semibold text-bark-900">{l.nome}</p>
                  <p className="text-xs text-bark-600">
                    {l.cidade}/{l.uf}
                    {l.endereco ? ` · ${l.endereco}` : ""}
                    {l.telefone ? ` · ${l.telefone}` : ""}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setLoja(l)} className="rounded-full border border-bark-900/20 px-3 py-1 text-sm font-semibold text-bark-700">
                    Editar
                  </button>
                  <button onClick={async () => confirm(`Apagar a loja ${l.nome}?`) && setD(await chamar({ acao: "loja-apagar", id: l.id }))} className="rounded-full border border-red-300 px-3 py-1 text-sm font-semibold text-red-600">
                    Apagar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-2 font-display text-xl text-bark-900">
          Preços informados <span className="text-base text-bark-600">({informes.length})</span>
        </h2>
        <p className="mb-2 text-sm text-bark-600">Apague preços que parecem errados ou corrija o valor. Valores muito fora da média estragam a média da cidade.</p>
        {!d ? (
          <p className="text-sm text-bark-600">Carregando…</p>
        ) : informes.length === 0 ? (
          <p className="text-sm text-bark-600">Nenhum preço informado ainda.</p>
        ) : (
          <ul className={lista}>
            {informes.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <div className="min-w-0">
                  <p className="font-semibold text-bark-900">
                    {brl(i.preco)} · {i.produto}
                  </p>
                  <p className="text-xs break-all text-bark-600">
                    {i.loja} · {i.cidade}/{i.uf} · {dia(i.data)} · {i.email}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={async () => {
                      const v = prompt("Preço correto da chapa (R$):", String(i.preco).replace(".", ","));
                      if (v) setD(await chamar({ acao: "mdf-corrigir", id: i.id, preco: Number(v.replace(/\./g, "").replace(",", ".")) }));
                    }}
                    className="rounded-full border border-bark-900/20 px-3 py-1 text-sm font-semibold text-bark-700"
                  >
                    Corrigir
                  </button>
                  <button onClick={async () => confirm("Apagar este preço?") && setD(await chamar({ acao: "mdf-apagar", id: i.id }))} className="rounded-full border border-red-300 px-3 py-1 text-sm font-semibold text-red-600">
                    Apagar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

// ───────────────────────────── Vitrines ─────────────────────────────
function Vitrines() {
  const [v, setV] = useState<Vitrine[] | null>(null);
  const [busca, setBusca] = useState("");
  useEffect(() => {
    void chamar({ acao: "vitrines" }).then((r) => setV(r.vitrines ?? []));
  }, []);
  const marcar = async (slug: string, p: object) => setV((await chamar({ acao: "vitrine-marcar", slug, ...p })).vitrines ?? v);
  const q = busca.trim().toLowerCase();
  const itens = (v ?? []).filter((x) => !q || `${x.nome} ${x.cidade} ${x.uf} ${x.email} ${x.slug}`.toLowerCase().includes(q));
  return (
    <div className="space-y-4">
      <p className="text-sm text-bark-700">
        Vitrines publicadas pelos assinantes. Vitrines <b>denunciadas</b> aparecem primeiro: confira em até 24 horas e oculte ou apague se for o caso. <b>Ocultar</b> tira do ar (o dono não é avisado); <b>Destacar</b> coloca no topo da lista de marceneiros.{" "}
        <a href="/marceneiros/" target="_blank" className="font-semibold underline">
          Ver lista pública
        </a>
      </p>
      <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar nome, cidade ou e-mail…" className={`${campo} sm:max-w-sm`} />
      {!v ? (
        <p className="text-sm text-bark-600">Carregando…</p>
      ) : itens.length === 0 ? (
        <p className="text-sm text-bark-600">Nenhuma vitrine {q ? "encontrada" : "publicada ainda"}.</p>
      ) : (
        <ul className={lista}>
          {itens.map((x) => (
            <li key={x.slug} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
              <div className="min-w-0">
                <p className="font-semibold text-bark-900">
                  {x.nome} {x.destaque && <span className="text-xs text-wood-600">⭐ destaque</span>} {x.oculta && <span className="text-xs text-red-600">● oculta</span>}
                </p>
                <p className="text-xs break-all text-bark-600">
                  {x.cidade}/{x.uf} · {x.fotos.length} foto(s) · {x.email} · atualizada {dia(x.atualizado)}
                </p>
                {(x.denuncias?.length ?? 0) > 0 && (
                  <div className="mt-2 rounded-xl bg-red-50 p-3 text-xs text-red-800">
                    <p className="font-bold">🚩 {x.denuncias!.length} denúncia(s)</p>
                    <ul className="mt-1 list-disc pl-4">
                      {x.denuncias!.slice(0, 5).map((d, i) => (
                        <li key={i}>
                          {dia(d.data)}: {d.motivo}
                        </li>
                      ))}
                    </ul>
                    <button onClick={async () => setV((await chamar({ acao: "denuncias-limpar", slug: x.slug })).vitrines ?? v)} className="mt-2 font-semibold underline">
                      Já analisei (limpar denúncias)
                    </button>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <a href={`/m/${x.slug}/`} target="_blank" rel="noopener noreferrer" className="rounded-full border border-bark-900/20 px-3 py-1 text-sm font-semibold text-bark-700">
                  Abrir
                </a>
                <button onClick={() => void marcar(x.slug, { destaque: !x.destaque })} className="rounded-full border border-wood-400 px-3 py-1 text-sm font-semibold text-wood-600">
                  {x.destaque ? "Tirar destaque" : "Destacar"}
                </button>
                <button onClick={() => void marcar(x.slug, { oculta: !x.oculta })} className="rounded-full border border-bark-900/20 px-3 py-1 text-sm font-semibold text-bark-700">
                  {x.oculta ? "Mostrar" : "Ocultar"}
                </button>
                <button onClick={async () => confirm(`Apagar a vitrine ${x.nome} e todas as fotos? Não dá para desfazer.`) && setV((await chamar({ acao: "vitrine-apagar", slug: x.slug })).vitrines ?? v)} className="rounded-full border border-red-300 px-3 py-1 text-sm font-semibold text-red-600">
                  Apagar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ───────────────────────────── Painel ─────────────────────────────
const ABAS = [
  ["geral", "Visão geral"],
  ["cortesias", "Cortesias"],
  ["assinantes", "Assinantes"],
  ["avisos", "Avisos"],
  ["mensagens", "Mensagens"],
  ["mdf", "Preço do MDF"],
  ["vitrines", "Vitrines"],
] as const;
type Aba = (typeof ABAS)[number][0];

export function AdminPanel() {
  const { carregando, conta, clienteGoogle, email, admin, entrarGoogle, sair, offline } = useAcesso();
  const [aba, setAba] = useState<Aba>("geral");
  const [dados, setDados] = useState<Resposta | null>(null);
  const [cfg, setCfg] = useState<ConfigApp | null>(null);
  const [geral, setGeral] = useState<{ informes: number; lojas: number; vitrines: number; denuncias: number } | null>(null);
  const [erroLogin, setErroLogin] = useState("");

  const carregar = useCallback(async () => {
    const [l, c, m, v] = await Promise.all([chamar({ acao: "listar" }), chamar({ acao: "config" }), chamar({ acao: "mdf" }), chamar({ acao: "vitrines" })]);
    if (l.ok) setDados(l);
    if (c.config) setCfg(c.config);
    setGeral({ informes: m.informes?.length ?? 0, lojas: m.lojas?.length ?? 0, vitrines: v.vitrines?.length ?? 0, denuncias: (v.vitrines ?? []).filter((x) => (x.denuncias?.length ?? 0) > 0).length });
  }, []);

  useEffect(() => {
    if (admin) void carregar();
  }, [admin, carregar]);

  const salvarCfg = useCallback(async (parte: Partial<ConfigApp>): Promise<Msg> => {
    const r = await chamar({ acao: "config-salvar", config: parte });
    if (r.config) setCfg(r.config);
    return r.ok ? { tipo: "ok", texto: "Salvo! Já vale para todos os usuários (pode levar até 1 minuto)." } : { tipo: "erro", texto: r.erro ?? "Não foi possível salvar." };
  }, []);

  const agora = Date.now();
  const resumo = useMemo(
    () => ({
      cortesias: (dados?.cortesias ?? []).filter((c) => !c.ate || Date.parse(c.ate) > agora).length,
      assinantes: (dados?.assinantes ?? []).filter((a) => Date.parse(a.ate) > agora).length,
    }),
    [dados, agora],
  );

  if (carregando) return <div className="h-24 animate-pulse rounded-xl bg-wood-100" />;
  if (offline || !conta) return <p className="rounded-xl border border-bark-900/10 bg-white p-5 text-bark-700">O painel só funciona na versão com login configurado (Vercel + Google + banco de dados).</p>;
  if (!email)
    return (
      <div className="max-w-md rounded-2xl border border-wood-400/40 bg-wood-50 p-6">
        <p className="mb-3 font-semibold text-bark-900">Entre com a conta Google de administrador:</p>
        <GoogleBotao clientId={clienteGoogle} onCredential={(c) => void entrarGoogle(c).then((r) => setErroLogin(r ?? ""))} />
        {erroLogin && <p className="mt-3 text-sm text-red-500">{erroLogin}</p>}
      </div>
    );
  if (!admin)
    return (
      <div className="max-w-md rounded-2xl border border-bark-900/10 bg-white p-6">
        <p className="font-semibold text-bark-900">Esta conta não tem permissão de administrador.</p>
        <p className="mt-1 text-sm break-all text-bark-700">{email}</p>
        <button onClick={() => void sair()} className="btn-ghost mt-4 py-2 text-sm">
          Entrar com outra conta
        </button>
      </div>
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-bark-700">
        <span>
          Administrador: <strong className="break-all">{email}</strong>
        </span>
        <button onClick={() => void sair()} className="btn-ghost py-2 text-sm">
          Sair
        </button>
      </div>

      <nav className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
        {ABAS.map(([id, nome]) => (
          <button key={id} type="button" onClick={() => setAba(id)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${aba === id ? "bg-bark-900 text-white" : "bg-white text-bark-700 ring-1 ring-bark-900/10"}`}>
            {nome}
          </button>
        ))}
      </nav>

      {aba === "geral" && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[
              ["Assinantes ativos", resumo.assinantes, "assinantes"],
              ["Cortesias ativas", resumo.cortesias, "cortesias"],
              ["Vitrines", geral?.vitrines ?? "…", "vitrines"],
              ["Vitrines denunciadas", geral?.denuncias ?? "…", "vitrines"],
              ["Preços de MDF", geral?.informes ?? "…", "mdf"],
              ["Lojas de MDF", geral?.lojas ?? "…", "mdf"],
              ["Lançamento", cfg ? (cfg.lancamento === "sim" ? "Ligado" : cfg.lancamento === "nao" ? "Desligado" : "Pela Vercel") : "…", "avisos"],
            ].map(([k, v, destino]) => (
              <button key={k as string} type="button" onClick={() => setAba(destino as Aba)} className="rounded-2xl bg-white p-4 text-left ring-1 ring-bark-900/10 hover:ring-wood-400">
                <p className="font-display text-3xl text-bark-900">{v}</p>
                <p className="text-xs font-semibold text-bark-500 uppercase">{k}</p>
              </button>
            ))}
          </div>
          <p className="text-sm text-bark-600">Toque num número para ir direto à área. Os valores recebidos das assinaturas ficam no Play Console (Relatórios financeiros).</p>
        </div>
      )}
      {aba === "cortesias" && <Cortesias dados={dados} setDados={setDados} />}
      {aba === "assinantes" && <Assinantes dados={dados} />}
      {aba === "avisos" && (cfg ? <Avisos key={JSON.stringify(cfg.aviso) + cfg.lancamento} cfg={cfg} salvar={salvarCfg} /> : <p>Carregando…</p>)}
      {aba === "mensagens" && (cfg ? <Mensagens cfg={cfg} salvar={salvarCfg} /> : <p>Carregando…</p>)}
      {aba === "mdf" && (cfg ? <Mdf cfg={cfg} salvar={salvarCfg} /> : <p>Carregando…</p>)}
      {aba === "vitrines" && <Vitrines />}
    </div>
  );
}
