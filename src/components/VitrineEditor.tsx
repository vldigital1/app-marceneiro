"use client";

// Minha vitrine: o marceneiro monta a página pública com portfólio e botão "pedir orçamento".
import Link from "next/link";
import { useEffect, useState } from "react";
import { UFS, slugify } from "@/lib/config-app";
import { api, useAcesso } from "@/lib/acesso";
import { useOrcamentos } from "@/lib/orcamentos";
import { GoogleBotao } from "./GoogleBotao";
import { UnlockBox } from "./UnlockBox";

type Vitrine = { slug: string; nome: string; cidade: string; uf: string; whatsapp: string; instagram: string; sobre: string; servicos: string[]; logo: string; fotos: string[] };

const SUGESTOES = ["Cozinhas planejadas", "Guarda-roupas", "Painéis de TV", "Banheiros", "Home office", "Closets", "Móveis comerciais", "Móveis de pallet", "Reformas e restauração"];
const MAX_FOTOS = 8;
const foto = (id: string) => `${api("foto.php")}?id=${id}`;
const campo = "w-full rounded-xl border border-bark-900/10 bg-white px-3.5 py-2.5 text-[15px] text-bark-900 placeholder:text-bark-500/70 focus:border-wood-500 focus:ring-2 focus:ring-wood-200 focus:outline-none";
const rotulo = "mb-1 block text-xs font-semibold tracking-wide text-bark-500 uppercase";
const cartao = "rounded-3xl border border-bark-900/[0.07] bg-white/90 p-4 shadow-[0_8px_30px_-12px_rgba(36,24,15,0.18)] sm:p-5";

/** Reduz a foto para caber no banco (JPEG até ~1200 px e ~280 KB). */
function comprimir(arquivo: File, max = 1200): Promise<string> {
  return new Promise((ok, erro) => {
    const url = URL.createObjectURL(arquivo);
    const img = new Image();
    img.onerror = () => erro(new Error("Formato de imagem não suportado."));
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      const g = c.getContext("2d")!;
      g.fillStyle = "#fff";
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      let q = 0.8;
      let d = c.toDataURL("image/jpeg", q);
      while (d.length > 380_000 && q > 0.35) {
        q -= 0.1;
        d = c.toDataURL("image/jpeg", q);
      }
      ok(d);
    };
    img.src = url;
  });
}

export function VitrineEditor() {
  const acesso = useAcesso();
  const { empresa } = useOrcamentos();
  const [v, setV] = useState<Vitrine | null>(null);
  const [carregou, setCarregou] = useState(false);
  const [f, setF] = useState({ slug: "", nome: "", cidade: "", uf: "", whatsapp: "", instagram: "", sobre: "", servicos: [] as string[] });
  const [manter, setManter] = useState<string[]>([]);
  const [novas, setNovas] = useState<string[]>([]);
  const [logoNova, setLogoNova] = useState("");
  const [tirarLogo, setTirarLogo] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [aceite, setAceite] = useState(false);

  const podeUsar = acesso.liberado && Boolean(acesso.email);

  useEffect(() => {
    if (!podeUsar) return;
    void fetch(`${api("vitrine.php")}?minha=1`, { credentials: "same-origin", cache: "no-store" })
      .then((r) => r.json())
      .then((j: { vitrine?: Vitrine | null }) => {
        const atual = j.vitrine ?? null;
        setV(atual);
        if (atual) {
          setF({ slug: atual.slug, nome: atual.nome, cidade: atual.cidade, uf: atual.uf, whatsapp: atual.whatsapp.replace(/^55/, ""), instagram: atual.instagram, sobre: atual.sobre, servicos: atual.servicos });
          setManter(atual.fotos);
        } else {
          // primeira vez: puxa os dados de "Minha marcenaria" do Orçamento
          const [cid, uf] = (empresa.cidade || "").split(/\s*[-/,]\s*/);
          setF((x) => ({ ...x, nome: empresa.nome, slug: slugify(empresa.nome), cidade: cid ?? "", uf: UFS.includes((uf ?? "").toUpperCase()) ? uf.toUpperCase() : "", whatsapp: empresa.telefone, instagram: empresa.instagram.replace(/^@/, "") }));
          if (empresa.logo) setLogoNova(empresa.logo);
        }
      })
      .catch(() => setMsg({ ok: false, t: "Não consegui carregar sua vitrine. Verifique a internet." }))
      .finally(() => setCarregou(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [podeUsar]);

  if (acesso.carregando) return <div className="h-40 animate-pulse rounded-2xl bg-wood-100" />;
  if (!acesso.conta)
    return (
      <div className={cartao}>
        <p className="font-display text-xl text-bark-900">Estamos ativando a Vitrine 🚀</p>
        <p className="mt-1 text-bark-700">Em poucos dias você vai poder publicar a sua página com fotos dos trabalhos e receber pedidos de orçamento no WhatsApp. Volte aqui em breve!</p>
      </div>
    );
  if (!acesso.email)
    return (
      <div className={cartao}>
        <p className="mb-3 font-semibold text-bark-900">Entre com sua conta Google para criar a sua vitrine:</p>
        <GoogleBotao clientId={acesso.clienteGoogle} onCredential={(c) => void acesso.entrarGoogle(c)} />
      </div>
    );
  if (!acesso.liberado) return <UnlockBox titulo="Vitrine" recurso="A Vitrine" />;
  if (!carregou) return <div className="h-40 animate-pulse rounded-2xl bg-wood-100" />;

  const set = (k: keyof typeof f, val: string | string[]) => setF((x) => ({ ...x, [k]: val }));
  const totalFotos = manter.length + novas.length;
  const link = v ? `${location.origin}/m/${v.slug}/` : "";

  const salvar = async () => {
    setSalvando(true);
    setMsg(null);
    try {
      const r = await fetch(api("vitrine.php"), {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...f, manter, fotosNovas: novas, logoNova: logoNova || undefined, tirarLogo, aceite }),
      });
      const j = (await r.json()) as { ok?: boolean; erro?: string; vitrine?: Vitrine };
      if (!j.ok || !j.vitrine) return setMsg({ ok: false, t: j.erro ?? "Não foi possível salvar." });
      setV(j.vitrine);
      setManter(j.vitrine.fotos);
      setNovas([]);
      setLogoNova("");
      setTirarLogo(false);
      setF((x) => ({ ...x, slug: j.vitrine!.slug }));
      setMsg({ ok: true, t: "Vitrine publicada! Divulgue o link para os seus clientes." });
    } catch {
      setMsg({ ok: false, t: "Não foi possível salvar (fotos muito grandes ou sem internet). Tente com menos fotos." });
    } finally {
      setSalvando(false);
    }
  };

  const logoAtual = logoNova || (!tirarLogo && v?.logo ? foto(v.logo) : "");

  return (
    <div className="space-y-4">
      {v && (
        <div className="rounded-3xl bg-bark-900 p-5 text-wood-50">
          <p className="text-xs font-bold tracking-widest text-wood-300 uppercase">Sua vitrine está no ar</p>
          <p className="mt-1 font-display text-lg break-all">{link}</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <a href={`/m/${v.slug}/`} target="_blank" rel="noopener noreferrer" className="rounded-xl bg-wood-400 px-4 py-2.5 text-center text-sm font-semibold text-bark-950">
              Ver vitrine
            </a>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard?.writeText(link).catch(() => {});
                setCopiado(true);
              }}
              className="rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold"
            >
              {copiado ? "✓ Link copiado" : "Copiar link"}
            </button>
            <a href={`https://wa.me/?text=${encodeURIComponent(`Conheça os trabalhos da ${v.nome} e peça seu orçamento: ${link}`)}`} target="_blank" rel="noopener noreferrer" className="rounded-xl bg-[#25D366] px-4 py-2.5 text-center text-sm font-semibold text-white">
              Divulgar no WhatsApp
            </a>
          </div>
        </div>
      )}

      <div className={cartao}>
        <div className="flex items-center gap-4">
          <label className="flex h-24 w-24 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-wood-400 bg-wood-50 text-center text-xs font-semibold text-wood-600">
            {logoAtual ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoAtual} alt="Logo" className="h-full w-full object-contain p-1" />
            ) : (
              <span className="px-2">+ Logo</span>
            )}
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={async (e) => {
                const a = e.target.files?.[0];
                if (a) setLogoNova(await comprimir(a, 400));
              }}
            />
          </label>
          <div className="min-w-0">
            <p className="font-display text-xl text-bark-900">{f.nome || "Sua marcenaria"}</p>
            <p className="text-sm text-bark-500">Os clientes veem a sua logo, fotos dos trabalhos e um botão para pedir orçamento no seu WhatsApp.</p>
            {logoAtual && (
              <button
                type="button"
                onClick={() => {
                  setLogoNova("");
                  setTirarLogo(true);
                }}
                className="mt-1 text-xs font-semibold text-rose-600"
              >
                Remover logo
              </button>
            )}
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={rotulo} htmlFor="v-nome">
              Nome da marcenaria
            </label>
            <input id="v-nome" className={campo} value={f.nome} onChange={(e) => setF((x) => ({ ...x, nome: e.target.value, slug: v ? x.slug : slugify(e.target.value) }))} />
          </div>
          <div className="sm:col-span-2">
            <label className={rotulo} htmlFor="v-slug">
              Endereço da vitrine
            </label>
            <div className="flex items-center rounded-xl border border-bark-900/10 bg-white pl-3 text-sm text-bark-500">
              <span className="shrink-0">…/m/</span>
              <input id="v-slug" className="min-w-0 flex-1 rounded-xl px-1 py-2.5 text-[15px] text-bark-900 focus:outline-none" value={f.slug} onChange={(e) => set("slug", slugify(e.target.value))} />
            </div>
          </div>
          <div>
            <label className={rotulo} htmlFor="v-cidade">
              Cidade
            </label>
            <input id="v-cidade" className={campo} value={f.cidade} placeholder="Ex.: Joinville" onChange={(e) => set("cidade", e.target.value)} />
          </div>
          <div>
            <label className={rotulo} htmlFor="v-uf">
              Estado
            </label>
            <select id="v-uf" className={campo} value={f.uf} onChange={(e) => set("uf", e.target.value)}>
              <option value="">Escolha</option>
              {UFS.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={rotulo} htmlFor="v-zap">
              WhatsApp (com DDD)
            </label>
            <input id="v-zap" className={campo} inputMode="tel" value={f.whatsapp} placeholder="(47) 99999-9999" onChange={(e) => set("whatsapp", e.target.value)} />
          </div>
          <div>
            <label className={rotulo} htmlFor="v-insta">
              Instagram (opcional)
            </label>
            <input id="v-insta" className={campo} value={f.instagram} placeholder="suamarcenaria" onChange={(e) => set("instagram", e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className={rotulo} htmlFor="v-sobre">
              Sobre o seu trabalho
            </label>
            <textarea id="v-sobre" className={campo} rows={4} maxLength={700} value={f.sobre} placeholder="Ex.: Marcenaria com 15 anos de experiência em móveis planejados. Medição sem compromisso e garantia de 1 ano." onChange={(e) => set("sobre", e.target.value)} />
          </div>
        </div>

        <div className="mt-4">
          <span className={rotulo}>O que você faz</span>
          <div className="flex flex-wrap gap-2">
            {[...new Set([...SUGESTOES, ...f.servicos])].map((s) => {
              const on = f.servicos.includes(s);
              return (
                <button key={s} type="button" onClick={() => set("servicos", on ? f.servicos.filter((x) => x !== s) : [...f.servicos, s].slice(0, 12))} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${on ? "bg-bark-900 text-white" : "bg-stone-100 text-bark-700"}`}>
                  {on ? "✓ " : ""}
                  {s}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className={cartao}>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-display text-xl text-bark-900">Fotos dos seus trabalhos</h2>
          <span className="text-sm text-bark-500">
            {totalFotos}/{MAX_FOTOS}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {manter.map((id) => (
            <div key={id} className="relative aspect-square overflow-hidden rounded-xl bg-stone-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={foto(id)} alt="" className="h-full w-full object-cover" />
              <button type="button" onClick={() => setManter((m) => m.filter((x) => x !== id))} className="absolute top-1 right-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white" aria-label="Remover foto">
                ×
              </button>
            </div>
          ))}
          {novas.map((d, k) => (
            <div key={k} className="relative aspect-square overflow-hidden rounded-xl bg-stone-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={d} alt="" className="h-full w-full object-cover" />
              <button type="button" onClick={() => setNovas((n) => n.filter((_, i) => i !== k))} className="absolute top-1 right-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white" aria-label="Remover foto">
                ×
              </button>
            </div>
          ))}
          {totalFotos < MAX_FOTOS && (
            <label className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-wood-400 bg-wood-50 text-center text-xs font-semibold text-wood-600">
              <span className="text-2xl">+</span>
              Adicionar
              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={async (e) => {
                  const arqs = [...(e.target.files ?? [])].slice(0, MAX_FOTOS - totalFotos);
                  const prontas: string[] = [];
                  for (const a of arqs) prontas.push(await comprimir(a).catch(() => ""));
                  setNovas((n) => [...n, ...prontas.filter(Boolean)].slice(0, MAX_FOTOS - manter.length));
                  e.target.value = "";
                }}
              />
            </label>
          )}
        </div>
        <p className="mt-2 text-xs text-bark-500">Dica: fotos com boa luz, do móvel inteiro e de detalhes (gavetas, puxadores, acabamento).</p>
      </div>

      <label className="flex items-start gap-3 rounded-2xl border border-bark-900/10 bg-white p-4 text-sm text-bark-700">
        <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-bark-900" />
        <span>
          Li e aceito as{" "}
          <Link href="/termos/#vitrine" className="font-semibold underline">
            regras da vitrine
          </Link>
          : só publico fotos e textos dos meus próprios trabalhos, sem conteúdo ofensivo, falso ou de terceiros. Vitrines denunciadas podem ser tiradas do ar.
        </span>
      </label>

      <button type="button" disabled={salvando || !aceite} onClick={() => void salvar()} className="w-full rounded-2xl bg-bark-900 px-5 py-4 text-lg font-semibold text-white shadow-xl shadow-bark-900/20 disabled:opacity-60">
        {salvando ? "Publicando…" : v ? "Salvar alterações" : "Publicar minha vitrine"}
      </button>
      {msg && <p className={`text-center text-sm font-semibold ${msg.ok ? "text-leaf-700" : "text-rose-600"}`}>{msg.t}</p>}
    </div>
  );
}
