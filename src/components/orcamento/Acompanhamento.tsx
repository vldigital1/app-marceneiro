"use client";

// Retornos e pós-venda: o app lembra quem precisa de uma mensagem e sugere o texto pronto.
//   • orçamento enviado sem resposta          → "retorno"
//   • cliente que chamou mas não fechou       → "contato"
//   • na entrega                              → "avaliacao" (Google) e "indicacao"
//   • 6 meses depois da entrega               → "regulagem"
// E gera o certificado de garantia com a logo da marcenaria.
import { AnimatePresence, motion } from "framer-motion";
import { forwardRef, useEffect, useMemo, useRef, useState } from "react";
import { preencher, type Modelo } from "@/lib/config-app";
import { useConfigApp } from "@/lib/config-cliente";
import { baixar, compartilhar, gerarImagem, gerarPdf } from "@/lib/exportar-orcamento";
import { brl, dataBR, orc, totais, whatsLink, type Cliente, type Contato, type Empresa, type Orcamento } from "@/lib/orcamentos";
import { A4_LARGURA } from "./Modelos";

const DIA = 86400e3;
const desde = (iso?: string) => (iso ? Math.floor((Date.now() - Date.parse(iso)) / DIA) : 0);
const ultimo = (cs: Contato[] | undefined, tipos: Contato["tipo"][]) => (cs ?? []).filter((c) => tipos.includes(c.tipo)).map((c) => c.em).sort().pop();
const conta = (cs: Contato[] | undefined, tipo: Contato["tipo"]) => (cs ?? []).filter((c) => c.tipo === tipo).length;

export type Pendencia = {
  chave: string;
  tipo: "retorno" | "contato" | "avaliacao" | "indicacao" | "regulagem";
  grupo: "Cobrar resposta" | "Ainda não fecharam" | "Pós-venda";
  nome: string;
  telefone: string;
  titulo: string;
  sub: string;
  orcamento?: Orcamento;
  cliente?: Cliente;
  /** índice do modelo de mensagem sugerido */
  sugerido: number;
};

/** Quem precisa de mensagem hoje. */
export function calcularPendencias(orcamentos: Orcamento[], clientes: Cliente[]): Pendencia[] {
  const out: Pendencia[] = [];
  for (const o of orcamentos) {
    const nome = o.cliente.nome || "Cliente sem nome";
    const projeto = o.titulo || "orçamento";
    if (o.status === "enviado") {
      const enviados = conta(o.contatos, "retorno");
      const base = ultimo(o.contatos, ["retorno", "dispensado"]) ?? o.enviadoEm ?? o.atualizadoEm;
      // 2, 7 e 15 dias depois de enviar (ou do último retorno)
      const espera = [2, 5, 8, 10][enviados] ?? Infinity;
      if (desde(base) >= espera && conta(o.contatos, "dispensado") === 0)
        out.push({ chave: `r-${o.id}`, tipo: "retorno", grupo: "Cobrar resposta", nome, telefone: o.cliente.telefone, titulo: `${projeto} · ${brl(totais(o).total)}`, sub: `Enviado há ${desde(o.enviadoEm ?? o.atualizadoEm)} dias${enviados ? ` · ${enviados} retorno(s) já mandado(s)` : " · sem resposta"}`, orcamento: o, sugerido: Math.min(enviados, 3) });
    }
    if (o.status === "entregue") {
      const ent = o.entregueEm ?? o.atualizadoEm;
      if (!conta(o.contatos, "avaliacao")) out.push({ chave: `a-${o.id}`, tipo: "avaliacao", grupo: "Pós-venda", nome, telefone: o.cliente.telefone, titulo: `Pedir avaliação no Google · ${projeto}`, sub: `Entregue em ${dataBR(ent)}`, orcamento: o, sugerido: 0 });
      if (!conta(o.contatos, "indicacao") && desde(ent) >= 2) out.push({ chave: `i-${o.id}`, tipo: "indicacao", grupo: "Pós-venda", nome, telefone: o.cliente.telefone, titulo: `Pedir indicação · ${projeto}`, sub: `Entregue em ${dataBR(ent)}`, orcamento: o, sugerido: 0 });
      if (!conta(o.contatos, "regulagem") && desde(ent) >= 180) out.push({ chave: `g-${o.id}`, tipo: "regulagem", grupo: "Pós-venda", nome, telefone: o.cliente.telefone, titulo: `Oferecer regulagem · ${projeto}`, sub: `Entregue há ${Math.round(desde(ent) / 30)} meses`, orcamento: o, sugerido: 0 });
    }
  }
  // clientes que chamaram e ainda não fecharam nada
  for (const c of clientes) {
    const deles = orcamentos.filter((o) => o.clienteId === c.id);
    if (deles.some((o) => o.status !== "rascunho")) continue; // já tem orçamento enviado/fechado: entra nas regras acima
    const feitos = conta(c.contatos, "contato");
    const base = ultimo(c.contatos, ["contato", "dispensado"]) ?? c.criadoEm;
    if (feitos < 3 && conta(c.contatos, "dispensado") === 0 && desde(base) >= (feitos ? 4 : 1))
      out.push({ chave: `c-${c.id}`, tipo: "contato", grupo: "Ainda não fecharam", nome: c.nome, telefone: c.telefone, titulo: deles.length ? "Orçamento em rascunho, ainda não enviado" : "Chamou, mas ainda não tem orçamento", sub: `Cadastrado em ${dataBR(c.criadoEm)}${feitos ? ` · ${feitos} mensagem(ns) já mandada(s)` : ""}`, cliente: c, sugerido: Math.min(feitos, 2) });
  }
  return out;
}

/** Fecha a janela com a tecla Esc. */
function useEsc(fechar: () => void) {
  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [fechar]);
}

// ───────────────────────────── mensagem pronta ─────────────────────────────
function MensagemModal({ p, empresa, aoFechar }: { p: Pendencia; empresa: Empresa; aoFechar: () => void }) {
  useEsc(aoFechar);
  const { config } = useConfigApp();
  const modelos: Modelo[] = config.mensagens[p.tipo];
  const [i, setI] = useState(Math.min(p.sugerido, modelos.length - 1));
  const dados = {
    cliente: p.nome.split(" ")[0],
    marcenaria: empresa.nome || "nossa marcenaria",
    projeto: p.orcamento?.titulo ? p.orcamento.titulo.toLowerCase() : "projeto",
    valor: p.orcamento ? brl(totais(p.orcamento).total) : "",
    dias: p.orcamento ? String(desde(p.orcamento.enviadoEm ?? p.orcamento.atualizadoEm)) : "",
    link: empresa.linkAvaliacao,
    garantia: empresa.garantia || "1 ano",
  };
  const [texto, setTexto] = useState(() => preencher(modelos[i]?.texto ?? "", dados));
  const [copiado, setCopiado] = useState(false);
  const escolher = (k: number) => {
    setI(k);
    setTexto(preencher(modelos[k].texto, dados));
  };
  const alvo = { orcamentoId: p.orcamento?.id, clienteId: p.cliente?.id };

  return (
    <motion.div className="fixed inset-0 z-[60] flex items-end justify-center bg-bark-950/50 p-3 sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={aoFechar}>
      <motion.div initial={{ y: 30 }} animate={{ y: 0 }} exit={{ y: 30 }} onClick={(e) => e.stopPropagation()} className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-widest text-wood-600 uppercase">Mensagem pronta</p>
            <h3 className="font-display text-xl text-bark-900">Para {p.nome}</h3>
          </div>
          <button onClick={aoFechar} className="rounded-full px-3 py-1 text-xl text-bark-500" aria-label="Fechar">
            ×
          </button>
        </div>
        {p.tipo === "avaliacao" && !empresa.linkAvaliacao && (
          <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800 ring-1 ring-amber-200">Coloque o link de avaliação do Google em Minha marcenaria para ele entrar na mensagem.</p>
        )}
        {modelos.length > 1 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {modelos.map((m, k) => (
              <button key={m.id} type="button" onClick={() => escolher(k)} className={`rounded-full px-3 py-1.5 text-xs font-bold ${k === i ? "bg-bark-900 text-white" : "bg-stone-100 text-bark-700"}`}>
                {k === p.sugerido ? "★ " : ""}
                {m.titulo}
              </button>
            ))}
          </div>
        )}
        <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={7} className="mt-4 w-full rounded-2xl border border-bark-900/10 bg-stone-50 p-3 text-[15px] leading-relaxed text-bark-900 focus:border-wood-500 focus:outline-none" />
        <p className="mt-1 text-xs text-bark-500">Pode editar o texto antes de mandar.</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <a
            href={whatsLink(p.telefone, texto)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              orc.registrar(alvo, p.tipo);
              setTimeout(aoFechar, 300);
            }}
            className="flex items-center justify-center rounded-2xl bg-[#25D366] px-4 py-3.5 font-semibold text-white sm:col-span-2"
          >
            Abrir no WhatsApp
          </a>
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard?.writeText(texto).catch(() => {});
              setCopiado(true);
            }}
            className="rounded-2xl border border-bark-900/15 px-4 py-3 font-semibold text-bark-900"
          >
            {copiado ? "✓ Copiado" : "Copiar texto"}
          </button>
          <button
            type="button"
            onClick={() => {
              orc.registrar(alvo, p.tipo);
              aoFechar();
            }}
            className="rounded-2xl border border-bark-900/15 px-4 py-3 font-semibold text-bark-700"
          >
            Já mandei
          </button>
        </div>
        {!p.telefone && <p className="mt-2 text-center text-xs text-bark-500">Este cliente está sem WhatsApp cadastrado: o WhatsApp vai pedir para escolher o contato.</p>}
      </motion.div>
    </motion.div>
  );
}

// ───────────────────────────── certificado de garantia ─────────────────────────────
export const Certificado = forwardRef<HTMLDivElement, { o: Orcamento; e: Empresa; termos: string }>(function Certificado({ o, e, termos }, ref) {
  const cor = e.cor || "#475569";
  const entrega = o.entregueEm ?? o.atualizadoEm;
  const garantia = e.garantia || "1 ano";
  const texto = preencher(termos, { marcenaria: e.nome || "a marcenaria", garantia, cliente: o.cliente.nome, projeto: o.titulo });
  return (
    <div ref={ref} style={{ width: A4_LARGURA, minHeight: 1123, background: "#fff", color: "#1f2430", fontFamily: "'Segoe UI', Inter, Roboto, Arial, sans-serif", padding: 56, boxSizing: "border-box", position: "relative" }}>
      <div style={{ position: "absolute", inset: 24, border: `3px solid ${cor}`, borderRadius: 18 }} />
      <div style={{ position: "absolute", inset: 34, border: `1px solid ${cor}55`, borderRadius: 12 }} />
      <div style={{ position: "relative", textAlign: "center", paddingTop: 30 }}>
        {e.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={e.logo} alt="" style={{ height: 96, maxWidth: 260, objectFit: "contain", margin: "0 auto" }} />
        ) : (
          <div style={{ fontSize: 26, fontWeight: 800, color: cor }}>{e.nome || "Sua marcenaria"}</div>
        )}
        <div style={{ marginTop: 28, fontSize: 15, letterSpacing: 6, color: cor, fontWeight: 700 }}>CERTIFICADO DE</div>
        <div style={{ fontFamily: "Georgia, serif", fontSize: 54, fontWeight: 700, lineHeight: 1.05, marginTop: 6 }}>Garantia</div>
        <div style={{ width: 90, height: 4, background: cor, borderRadius: 4, margin: "18px auto 0" }} />
      </div>
      <div style={{ position: "relative", marginTop: 36, fontSize: 17, lineHeight: 1.6, textAlign: "center", padding: "0 30px" }}>
        Certificamos que os móveis abaixo foram fabricados e instalados por <b>{e.nome || "nossa marcenaria"}</b> para <b>{o.cliente.nome || "o cliente"}</b>
        {o.cliente.endereco ? <> ({o.cliente.endereco})</> : null}, entregues em <b>{dataBR(entrega)}</b>, com garantia de <b>{garantia}</b>.
      </div>
      <div style={{ position: "relative", margin: "28px 30px 0", border: "1px solid #ebe7e1", borderRadius: 14, overflow: "hidden" }}>
        <div style={{ background: `${cor}14`, color: cor, fontWeight: 700, fontSize: 13, letterSpacing: 2, padding: "10px 18px" }}>{(o.titulo || "MÓVEIS").toUpperCase()}</div>
        {o.itens.map((i, k) => (
          <div key={i.id} style={{ padding: "10px 18px", borderTop: k ? "1px solid #f0ede8" : undefined, fontSize: 15 }}>
            <b>
              {i.quantidade > 1 ? `${i.quantidade}× ` : ""}
              {i.descricao || "Item"}
            </b>
            {i.detalhes ? <span style={{ color: "#6b7280" }}> — {i.detalhes}</span> : null}
          </div>
        ))}
      </div>
      <div style={{ position: "relative", margin: "26px 30px 0", fontSize: 13.5, lineHeight: 1.6, color: "#4b5563", textAlign: "justify" }}>{texto}</div>
      <div style={{ position: "relative", marginTop: 70, display: "flex", justifyContent: "space-between", alignItems: "flex-end", padding: "0 30px", gap: 30 }}>
        <div style={{ textAlign: "center", flex: 1 }}>
          <div style={{ borderTop: "1px solid #9ca3af", paddingTop: 8, fontSize: 14, fontWeight: 600 }}>{e.responsavel || e.nome || "Responsável"}</div>
          <div style={{ fontSize: 12, color: "#6b7280" }}>{e.nome}</div>
        </div>
        <div style={{ textAlign: "right", fontSize: 12.5, color: "#6b7280", lineHeight: 1.6 }}>
          {e.telefone && <div>WhatsApp: {e.telefone}</div>}
          {e.cidade && <div>{e.cidade}</div>}
          {e.documento && <div>{e.documento}</div>}
          {e.instagram && <div>@{e.instagram.replace(/^@/, "")}</div>}
        </div>
      </div>
    </div>
  );
});

export function CertificadoModal({ o, empresa, aoFechar }: { o: Orcamento; empresa: Empresa; aoFechar: () => void }) {
  useEsc(aoFechar);
  const { config } = useConfigApp();
  const folha = useRef<HTMLDivElement>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const [escala, setEscala] = useState(0.5);
  const [gerando, setGerando] = useState("");
  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setEscala(el.clientWidth / A4_LARGURA));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const nome = `garantia-${(o.cliente.nome || "cliente").toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-")}`;
  const exportar = async (tipo: "pdf" | "png" | "share") => {
    if (!folha.current) return;
    setGerando(tipo);
    try {
      if (tipo === "png") baixar(await gerarImagem(folha.current), `${nome}.png`);
      else {
        const blob = await gerarPdf(folha.current);
        const msg = `Olá, ${o.cliente.nome.split(" ")[0] || ""}! Segue o certificado de garantia dos seus móveis. Qualquer coisa, é só chamar.`;
        if (tipo === "pdf" || !(await compartilhar(blob, `${nome}.pdf`, msg))) {
          baixar(blob, `${nome}.pdf`);
          if (tipo === "share") window.open(whatsLink(o.cliente.telefone, msg), "_blank", "noopener");
        }
      }
    } finally {
      setGerando("");
    }
  };
  return (
    <motion.div className="fixed inset-0 z-[60] flex items-end justify-center bg-bark-950/50 p-3 sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={aoFechar}>
      <motion.div initial={{ y: 30 }} animate={{ y: 0 }} exit={{ y: 30 }} onClick={(e) => e.stopPropagation()} className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display text-xl text-bark-900">Certificado de garantia</h3>
          <button onClick={aoFechar} className="rounded-full px-3 py-1 text-xl text-bark-500" aria-label="Fechar">
            ×
          </button>
        </div>
        <div ref={caixa} className="w-full overflow-hidden rounded-xl border border-bark-900/10 bg-stone-100" style={{ height: 1123 * escala }}>
          <div style={{ transform: `scale(${escala})`, transformOrigin: "top left", width: A4_LARGURA }}>
            <Certificado ref={folha} o={o} e={empresa} termos={config.mensagens.garantia} />
          </div>
        </div>
        <p className="mt-2 text-xs text-bark-500">A garantia ({empresa.garantia || "1 ano"}), a logo e os contatos vêm de Minha marcenaria.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <button disabled={!!gerando} onClick={() => void exportar("share")} className="rounded-2xl bg-[#25D366] px-4 py-3 font-semibold text-white disabled:opacity-60 sm:col-span-3">
            {gerando === "share" ? "Gerando…" : "Enviar para o cliente"}
          </button>
          <button disabled={!!gerando} onClick={() => void exportar("pdf")} className="rounded-2xl bg-bark-900 px-4 py-3 font-semibold text-white disabled:opacity-60">
            {gerando === "pdf" ? "Gerando…" : "Baixar PDF"}
          </button>
          <button disabled={!!gerando} onClick={() => void exportar("png")} className="rounded-2xl border border-bark-900/15 px-4 py-3 font-semibold text-bark-900 disabled:opacity-60 sm:col-span-2">
            {gerando === "png" ? "Gerando…" : "Baixar imagem"}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ───────────────────────────── aba "Retornos" ─────────────────────────────
const COR: Record<Pendencia["tipo"], string> = { retorno: "bg-sky-100 text-sky-700", contato: "bg-amber-100 text-amber-700", avaliacao: "bg-emerald-100 text-emerald-700", indicacao: "bg-emerald-100 text-emerald-700", regulagem: "bg-teal-100 text-teal-700" };
const ROTULO: Record<Pendencia["tipo"], string> = { retorno: "Sem resposta", contato: "Não fechou", avaliacao: "Avaliação", indicacao: "Indicação", regulagem: "Regulagem" };

export function Acompanhamento({ orcamentos, clientes, empresa, aoAbrir }: { orcamentos: Orcamento[]; clientes: Cliente[]; empresa: Empresa; aoAbrir: (o: Orcamento) => void }) {
  const pend = useMemo(() => calcularPendencias(orcamentos, clientes), [orcamentos, clientes]);
  const [aberta, setAberta] = useState<Pendencia | null>(null);
  const [certificado, setCertificado] = useState<Orcamento | null>(null);
  const entregues = orcamentos.filter((o) => o.status === "entregue");
  const grupos = (["Cobrar resposta", "Ainda não fecharam", "Pós-venda"] as const).map((g) => ({ g, itens: pend.filter((p) => p.grupo === g) }));

  return (
    <div className="space-y-6">
      <p className="rounded-2xl bg-white/80 px-4 py-3 text-sm text-bark-700 ring-1 ring-bark-900/[0.07]">
        O app avisa quem precisa de uma mensagem e já deixa o texto pronto. <b>Orçamento enviado</b> sem resposta aparece aqui depois de 2 dias; quando marcar um orçamento como <b>Entregue</b>, entram os pedidos de avaliação, indicação e, 6 meses depois, a regulagem.
      </p>
      {pend.length === 0 && (
        <div className="rounded-3xl border border-dashed border-wood-400 bg-white/70 p-8 text-center">
          <p className="font-display text-xl text-bark-900">Tudo em dia! 👏</p>
          <p className="mt-1 text-sm text-bark-500">Nenhum cliente esperando mensagem agora.</p>
        </div>
      )}
      {grupos
        .filter((x) => x.itens.length)
        .map(({ g, itens }) => (
          <section key={g}>
            <h3 className="mb-2 font-display text-lg text-bark-900">
              {g} <span className="text-sm text-bark-500">({itens.length})</span>
            </h3>
            <div className="space-y-2">
              {itens.map((p) => (
                <div key={p.chave} className="rounded-3xl border border-bark-900/[0.07] bg-white/90 p-4 shadow-[0_8px_30px_-12px_rgba(36,24,15,0.18)]">
                  <div className="flex items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-bark-900 font-bold text-wood-300">{p.nome.slice(0, 1).toUpperCase()}</span>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-semibold text-bark-900">{p.nome}</span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${COR[p.tipo]}`}>{ROTULO[p.tipo]}</span>
                      </p>
                      <p className="truncate text-sm text-bark-700">{p.titulo}</p>
                      <p className="text-xs text-bark-500">{p.sub}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" onClick={() => setAberta(p)} className="flex-1 rounded-xl bg-[#25D366] px-3 py-2.5 text-sm font-semibold text-white">
                      Mandar mensagem
                    </button>
                    {p.tipo === "retorno" && p.orcamento && (
                      <>
                        <button type="button" onClick={() => orc.mudarStatus(p.orcamento!.id, "aprovado")} className="rounded-xl bg-emerald-50 px-3 py-2.5 text-sm font-semibold text-emerald-700">
                          Fechou ✓
                        </button>
                        <button type="button" onClick={() => orc.mudarStatus(p.orcamento!.id, "recusado")} className="rounded-xl bg-rose-50 px-3 py-2.5 text-sm font-semibold text-rose-700">
                          Não fechou
                        </button>
                      </>
                    )}
                    {p.orcamento && p.tipo !== "retorno" && (
                      <button type="button" onClick={() => aoAbrir(p.orcamento!)} className="rounded-xl bg-stone-100 px-3 py-2.5 text-sm font-semibold text-bark-700">
                        Ver orçamento
                      </button>
                    )}
                    <button type="button" onClick={() => orc.registrar({ orcamentoId: p.orcamento?.id, clienteId: p.cliente?.id }, p.tipo === "retorno" || p.tipo === "contato" ? "dispensado" : p.tipo)} className="rounded-xl px-3 py-2.5 text-sm font-semibold text-bark-500">
                      Dispensar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}

      {entregues.length > 0 && (
        <section>
          <h3 className="mb-2 font-display text-lg text-bark-900">Certificados de garantia</h3>
          <div className="space-y-2">
            {entregues.map((o) => (
              <div key={o.id} className="flex items-center gap-3 rounded-2xl bg-white/90 p-3 ring-1 ring-bark-900/[0.07]">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-bark-900">{o.cliente.nome || "Sem cliente"}</p>
                  <p className="truncate text-xs text-bark-500">
                    {o.titulo || "Móveis"} · entregue em {dataBR(o.entregueEm ?? o.atualizadoEm)}
                  </p>
                </div>
                <button type="button" onClick={() => setCertificado(o)} className="rounded-xl bg-wood-100 px-3 py-2 text-xs font-bold text-wood-600">
                  Certificado
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <AnimatePresence>
        {aberta && <MensagemModal key={aberta.chave} p={aberta} empresa={empresa} aoFechar={() => setAberta(null)} />}
        {certificado && <CertificadoModal key={certificado.id} o={certificado} empresa={empresa} aoFechar={() => setCertificado(null)} />}
      </AnimatePresence>
    </div>
  );
}
