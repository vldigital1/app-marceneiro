// Recursos com dados no servidor: configurações do app, vitrines dos marceneiros e preço do MDF.
// Usa o mesmo banco (Upstash Redis) das contas — ver conta.server.ts.
import { randomBytes } from "node:crypto";
import { chaveCidade, mesclarConfig, MOTIVOS_DENUNCIA, slugify, UFS, type ConfigApp } from "./config-app";
import { hdel, hget, hgetall, hset } from "./conta.server";

const LOJA = process.env.NEXT_PUBLIC_LOJA === "1";
const LANCAMENTO_ENV = LOJA && process.env.NEXT_PUBLIC_LANCAMENTO === "1";
const id = () => `${Date.now().toString(36)}${randomBytes(4).toString("hex")}`;
const parse = <T>(s: string | null | undefined): T | null => {
  try {
    return s ? (JSON.parse(s) as T) : null;
  } catch {
    return null;
  }
};
const texto = (v: unknown, max: number) => String(v ?? "").replace(/[<>]/g, "").trim().slice(0, max);

// ───────────────────────── configurações ─────────────────────────
let cacheCfg: { t: number; v: ConfigApp } | null = null;

export async function lerConfig(): Promise<ConfigApp> {
  if (cacheCfg && Date.now() - cacheCfg.t < 30e3) return cacheCfg.v;
  let v: ConfigApp;
  try {
    v = mesclarConfig(parse<Partial<ConfigApp>>(await hget("config", "app")));
  } catch {
    v = mesclarConfig(null);
  }
  cacheCfg = { t: Date.now(), v };
  return v;
}

export async function salvarConfig(novo: Partial<ConfigApp>) {
  const atual = await lerConfig();
  const m = mesclarConfig({ ...atual, ...novo, mensagens: { ...atual.mensagens, ...(novo.mensagens ?? {}) } });
  // limites para ninguém estourar o banco sem querer
  m.aviso = { ativo: Boolean(m.aviso.ativo), texto: texto(m.aviso.texto, 220), rotulo: texto(m.aviso.rotulo, 40), link: /^(https?:\/\/|\/)/.test(m.aviso.link) ? m.aviso.link.slice(0, 300) : "" };
  for (const k of ["retorno", "contato", "avaliacao", "indicacao", "regulagem"] as const)
    m.mensagens[k] = m.mensagens[k].slice(0, 12).map((x, i) => ({ id: texto(x.id, 20) || `${k}${i}`, titulo: texto(x.titulo, 60), texto: String(x.texto ?? "").trim().slice(0, 1000) }));
  m.mensagens.garantia = String(m.mensagens.garantia).trim().slice(0, 1500);
  m.produtosMdf = [...new Set(m.produtosMdf.map((p) => texto(p, 50)).filter(Boolean))].slice(0, 30);
  await hset("config", "app", JSON.stringify(m));
  cacheCfg = { t: Date.now(), v: m };
  return m;
}

/** Lançamento (tudo liberado) só existe na versão da loja. */
export async function lancamentoAtivo() {
  if (!LOJA) return false;
  const c = await lerConfig();
  return c.lancamento === "sim" ? true : c.lancamento === "nao" ? false : LANCAMENTO_ENV;
}

// ───────────────────────── fotos (logo e portfólio) ─────────────────────────
const FOTO_OK = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

async function guardarFoto(dataUrl: string, max = 420_000): Promise<string | null> {
  if (!FOTO_OK.test(dataUrl) || dataUrl.length > max) return null;
  const f = id();
  await hset("foto", f, dataUrl);
  return f;
}

export async function lerFoto(fid: string): Promise<{ tipo: string; dados: Buffer } | null> {
  if (!/^[a-z0-9]{6,40}$/.test(fid)) return null;
  const d = await hget("foto", fid);
  const m = d?.match(/^data:(image\/[a-z]+);base64,(.+)$/);
  return m ? { tipo: m[1], dados: Buffer.from(m[2], "base64") } : null;
}

// ───────────────────────── vitrine ─────────────────────────
export type Vitrine = {
  slug: string;
  email: string;
  nome: string;
  cidade: string;
  uf: string;
  whatsapp: string;
  instagram: string;
  sobre: string;
  servicos: string[];
  logo: string; // id da foto
  fotos: string[]; // ids
  criado: string;
  atualizado: string;
  oculta?: boolean;
  destaque?: boolean;
};
export type VitrinePublica = Omit<Vitrine, "email">;
const publica = ({ email: _e, ...v }: Vitrine): VitrinePublica => v;
const MAX_FOTOS = 8;
const RESERVADOS = new Set(["admin", "api", "app", "marceneiros", "vitrine", "loja", "suporte", "contato"]);

export async function minhaVitrine(email: string): Promise<Vitrine | null> {
  const slug = await hget("vitrine:dono", email);
  return slug ? parse<Vitrine>(await hget("vitrine", slug)) : null;
}

export async function vitrinePorSlug(slug: string, incluirOculta = false): Promise<VitrinePublica | null> {
  const v = parse<Vitrine>(await hget("vitrine", slugify(slug)));
  if (!v || (v.oculta && !incluirOculta)) return null;
  return publica(v);
}

type Entrada = { slug: string; nome: string; cidade: string; uf: string; whatsapp: string; instagram: string; sobre: string; servicos: string[]; logoNova?: string; tirarLogo?: boolean; fotosNovas?: string[]; manter?: string[] };

export async function salvarVitrine(email: string, e: Partial<Entrada>): Promise<{ ok: boolean; erro?: string; vitrine?: VitrinePublica }> {
  const atual = await minhaVitrine(email);
  const slug = slugify(String(e.slug || e.nome || ""));
  const nome = texto(e.nome, 60);
  const uf = String(e.uf ?? "").toUpperCase();
  const whatsapp = String(e.whatsapp ?? "").replace(/\D/g, "").slice(0, 13);
  if (!nome) return { ok: false, erro: "Coloque o nome da marcenaria." };
  if (slug.length < 3 || RESERVADOS.has(slug)) return { ok: false, erro: "Escolha outro endereço para a vitrine (mínimo 3 letras)." };
  if (!UFS.includes(uf) || !texto(e.cidade, 60)) return { ok: false, erro: "Informe a cidade e o estado." };
  if (whatsapp.length < 10) return { ok: false, erro: "Informe o WhatsApp com DDD." };
  const dono = parse<Vitrine>(await hget("vitrine", slug));
  if (dono && dono.email !== email) return { ok: false, erro: "Esse endereço já está em uso. Escolha outro." };

  // fotos: mantém as escolhidas (só as que já eram dele) e guarda as novas
  const manter = (e.manter ?? []).filter((f) => atual?.fotos.includes(f));
  const novas = (e.fotosNovas ?? []).slice(0, Math.max(0, MAX_FOTOS - manter.length));
  const guardadas: string[] = [];
  for (const f of novas) {
    const g = await guardarFoto(f);
    if (g) guardadas.push(g);
  }
  for (const f of atual?.fotos ?? []) if (!manter.includes(f)) await hdel("foto", f);

  let logo = atual?.logo ?? "";
  if (e.tirarLogo && logo) {
    await hdel("foto", logo);
    logo = "";
  }
  if (e.logoNova) {
    const g = await guardarFoto(e.logoNova, 250_000);
    if (g) {
      if (logo) await hdel("foto", logo);
      logo = g;
    }
  }

  const agora = new Date().toISOString();
  const v: Vitrine = {
    slug,
    email,
    nome,
    cidade: texto(e.cidade, 60),
    uf,
    whatsapp: whatsapp.length <= 11 ? `55${whatsapp}` : whatsapp,
    instagram: texto(e.instagram, 40).replace(/^@/, ""),
    sobre: texto(e.sobre, 700),
    servicos: (e.servicos ?? []).map((s) => texto(s, 40)).filter(Boolean).slice(0, 12),
    logo,
    fotos: [...manter, ...guardadas],
    criado: atual?.criado ?? agora,
    atualizado: agora,
    oculta: atual?.oculta,
    destaque: atual?.destaque,
  };
  if (atual && atual.slug !== slug) await hdel("vitrine", atual.slug);
  await hset("vitrine", slug, JSON.stringify(v));
  await hset("vitrine:dono", email, slug);
  return { ok: true, vitrine: publica(v) };
}

export async function apagarVitrine(slug: string) {
  const v = parse<Vitrine>(await hget("vitrine", slug));
  if (!v) return;
  for (const f of [...v.fotos, v.logo].filter(Boolean)) await hdel("foto", f);
  await hdel("vitrine", slug);
  await hdel("vitrine:dono", v.email);
}

async function todasVitrines(): Promise<Vitrine[]> {
  return Object.values(await hgetall("vitrine"))
    .map((s) => parse<Vitrine>(s))
    .filter((v): v is Vitrine => Boolean(v));
}

/** Lista pública (diretório de marceneiros), destaques primeiro. */
export async function listarVitrines(filtro: { uf?: string; cidade?: string } = {}): Promise<VitrinePublica[]> {
  const ck = filtro.uf && filtro.cidade ? chaveCidade(filtro.uf, filtro.cidade) : "";
  return (await todasVitrines())
    .filter((v) => !v.oculta && (!filtro.uf || v.uf === filtro.uf.toUpperCase()) && (!ck || chaveCidade(v.uf, v.cidade) === ck))
    .sort((a, b) => Number(Boolean(b.destaque)) - Number(Boolean(a.destaque)) || b.atualizado.localeCompare(a.atualizado))
    .map(publica);
}

export async function adminVitrines() {
  return (await todasVitrines()).sort((a, b) => b.atualizado.localeCompare(a.atualizado));
}

export async function marcarVitrine(slug: string, p: { oculta?: boolean; destaque?: boolean }) {
  const v = parse<Vitrine>(await hget("vitrine", slug));
  if (!v) return;
  if (p.oculta !== undefined) v.oculta = p.oculta;
  if (p.destaque !== undefined) v.destaque = p.destaque;
  await hset("vitrine", slug, JSON.stringify(v));
}

// ───────────────────────── preço do MDF ─────────────────────────
export type Informe = { id: string; email: string; uf: string; cidade: string; ck: string; loja: string; produto: string; preco: number; data: string };
export type LojaMdf = { id: string; nome: string; uf: string; cidade: string; ck: string; endereco: string; telefone: string };

const DIA = 86400e3;
const informes = async () =>
  Object.values(await hgetall("mdf"))
    .map((s) => parse<Informe>(s))
    .filter((x): x is Informe => Boolean(x));
const lojas = async () =>
  Object.values(await hgetall("lojas"))
    .map((s) => parse<LojaMdf>(s))
    .filter((x): x is LojaMdf => Boolean(x));

export async function informarPreco(email: string, b: Partial<Pick<Informe, "uf" | "cidade" | "loja" | "produto" | "preco">>): Promise<{ ok: boolean; erro?: string }> {
  const cfg = await lerConfig();
  const uf = String(b.uf ?? "").toUpperCase();
  const cidade = texto(b.cidade, 60);
  const loja = texto(b.loja, 60);
  const produto = String(b.produto ?? "");
  const preco = Math.round(Number(String(b.preco ?? "").replace(",", ".")) * 100) / 100;
  if (!UFS.includes(uf) || !cidade) return { ok: false, erro: "Informe a cidade e o estado." };
  if (!loja) return { ok: false, erro: "Informe a loja onde comprou." };
  if (!cfg.produtosMdf.includes(produto)) return { ok: false, erro: "Escolha o tipo de chapa." };
  if (!(preco >= 20 && preco <= 3000)) return { ok: false, erro: "Confira o preço da chapa (entre R$ 20 e R$ 3.000)." };
  const meus = (await informes()).filter((i) => i.email === email && Date.now() - Date.parse(i.data) < DIA);
  if (meus.length >= 15) return { ok: false, erro: "Você já informou muitos preços hoje. Volte amanhã!" };
  const reg: Informe = { id: id(), email, uf, cidade, ck: chaveCidade(uf, cidade), loja, produto, preco, data: new Date().toISOString() };
  await hset("mdf", reg.id, JSON.stringify(reg));
  return { ok: true };
}

const media = (v: number[]) => (v.length ? v.reduce((s, x) => s + x, 0) / v.length : 0);

/** Resumo de uma cidade: média dos últimos 30 dias, menor preço, loja mais barata e reajuste. */
export async function resumoMdf(uf: string, cidade: string) {
  const ck = chaveCidade(uf, cidade);
  const cfg = await lerConfig();
  const todos = (await informes()).filter((i) => i.ck === ck && Date.now() - Date.parse(i.data) < 120 * DIA);
  const produtos = cfg.produtosMdf
    .map((produto) => {
      const doProduto = todos.filter((i) => i.produto === produto);
      const recentes = doProduto.filter((i) => Date.now() - Date.parse(i.data) < 30 * DIA);
      const antes = doProduto.filter((i) => Date.now() - Date.parse(i.data) >= 30 * DIA && Date.now() - Date.parse(i.data) < 60 * DIA);
      const base = recentes.length ? recentes : doProduto;
      if (!base.length) return null;
      const menor = base.reduce((a, b) => (b.preco < a.preco ? b : a));
      // loja mais barata = menor média por loja
      const porLoja = new Map<string, number[]>();
      base.forEach((i) => porLoja.set(i.loja, [...(porLoja.get(i.loja) ?? []), i.preco]));
      const lojaBarata = [...porLoja.entries()].map(([l, p]) => ({ loja: l, media: media(p), n: p.length })).sort((a, b) => a.media - b.media)[0];
      const mRec = media(recentes.map((i) => i.preco));
      const mAnt = media(antes.map((i) => i.preco));
      return {
        produto,
        media: Math.round(media(base.map((i) => i.preco)) * 100) / 100,
        menor: { preco: menor.preco, loja: menor.loja, data: menor.data },
        lojaBarata,
        informes: base.length,
        ultimo: base.map((i) => i.data).sort().pop()!,
        reajuste: recentes.length && antes.length ? Math.round(((mRec - mAnt) / mAnt) * 1000) / 10 : null,
      };
    })
    .filter(Boolean);
  const lojasCidade = (await lojas()).filter((l) => l.ck === ck).map(({ ck: _c, ...l }) => l);
  return { produtos, lojas: lojasCidade, total: todos.length };
}

/** Cidades com informes (para a lista de escolha). */
export async function cidadesMdf() {
  const mapa = new Map<string, { uf: string; cidade: string; n: number }>();
  for (const i of await informes()) {
    const c = mapa.get(i.ck);
    mapa.set(i.ck, { uf: i.uf, cidade: c?.cidade ?? i.cidade, n: (c?.n ?? 0) + 1 });
  }
  for (const l of await lojas()) if (!mapa.has(l.ck)) mapa.set(l.ck, { uf: l.uf, cidade: l.cidade, n: 0 });
  return [...mapa.values()].sort((a, b) => b.n - a.n || a.cidade.localeCompare(b.cidade));
}

export async function lojasDaCidade(uf: string, cidade: string) {
  const ck = chaveCidade(uf, cidade);
  const nomes = new Set<string>();
  (await lojas()).filter((l) => l.ck === ck).forEach((l) => nomes.add(l.nome));
  (await informes()).filter((i) => i.ck === ck).forEach((i) => nomes.add(i.loja));
  return [...nomes].sort((a, b) => a.localeCompare(b));
}

// admin
export async function adminMdf() {
  const [i, l] = await Promise.all([informes(), lojas()]);
  return { informes: i.sort((a, b) => b.data.localeCompare(a.data)).slice(0, 400), lojas: l.sort((a, b) => a.uf.localeCompare(b.uf) || a.cidade.localeCompare(b.cidade) || a.nome.localeCompare(b.nome)) };
}
export async function apagarInforme(iid: string) {
  await hdel("mdf", iid);
}
export async function corrigirInforme(iid: string, preco: number) {
  const i = parse<Informe>(await hget("mdf", iid));
  if (!i || !(preco >= 20 && preco <= 3000)) return;
  i.preco = Math.round(preco * 100) / 100;
  await hset("mdf", iid, JSON.stringify(i));
}
export async function salvarLoja(b: Partial<LojaMdf>): Promise<{ ok: boolean; erro?: string }> {
  const uf = String(b.uf ?? "").toUpperCase();
  const nome = texto(b.nome, 60);
  const cidade = texto(b.cidade, 60);
  if (!nome || !cidade || !UFS.includes(uf)) return { ok: false, erro: "Preencha nome, cidade e estado da loja." };
  const l: LojaMdf = { id: b.id && /^[a-z0-9]+$/.test(b.id) ? b.id : id(), nome, uf, cidade, ck: chaveCidade(uf, cidade), endereco: texto(b.endereco, 120), telefone: texto(b.telefone, 20) };
  await hset("lojas", l.id, JSON.stringify(l));
  return { ok: true };
}
export async function apagarLoja(lid: string) {
  await hdel("lojas", lid);
}

// ───────────────────────── denúncias de vitrine ─────────────────────────
export type Denuncia = { motivo: string; data: string };

/** Qualquer visitante pode denunciar uma vitrine; o administrador vê no painel e decide. */
export async function denunciarVitrine(slug: string, motivo: string, detalhe: string): Promise<{ ok: boolean; erro?: string }> {
  const s = slugify(slug);
  if (!(await hget("vitrine", s))) return { ok: false, erro: "Vitrine não encontrada." };
  const m = MOTIVOS_DENUNCIA.includes(motivo) ? motivo : "Outro";
  const lista = parse<Denuncia[]>(await hget("denuncia", s)) ?? [];
  lista.unshift({ motivo: `${m}${detalhe ? `: ${texto(detalhe, 300)}` : ""}`, data: new Date().toISOString() });
  await hset("denuncia", s, JSON.stringify(lista.slice(0, 50)));
  return { ok: true };
}

export async function limparDenuncias(slug: string) {
  await hdel("denuncia", slugify(slug));
}

export async function adminVitrinesComDenuncias() {
  const [vs, d] = await Promise.all([adminVitrines(), hgetall("denuncia")]);
  return vs
    .map((v) => ({ ...v, denuncias: parse<Denuncia[]>(d[v.slug]) ?? [] }))
    .sort((a, b) => b.denuncias.length - a.denuncias.length || b.atualizado.localeCompare(a.atualizado));
}

// ───────────────────────── exclusão de conta ─────────────────────────
/** Apaga a vitrine (com fotos e denúncias) e tira o e-mail dos preços de MDF informados (ficam anônimos). */
export async function excluirDadosDoEmail(email: string) {
  const v = await minhaVitrine(email);
  if (v) {
    await apagarVitrine(v.slug);
    await limparDenuncias(v.slug);
  }
  for (const i of await informes()) if (i.email === email) await hset("mdf", i.id, JSON.stringify({ ...i, email: "" }));
}
