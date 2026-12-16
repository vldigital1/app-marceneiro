// Notificações no celular (Web Push): guarda quem ativou os avisos e dispara a próxima mensagem do banco.
// Variáveis na Vercel: VAPID_PRIVATE (segredo) e NEXT_PUBLIC_VAPID_PUBLIC; CRON_SECRET protege o disparo automático.
import { createHash } from "node:crypto";
import webpush from "web-push";
import { NOTIFICACOES } from "@/content/notificacoes";
import { hdel, hget, hgetall, hset } from "./conta.server";

const K_INSCRICOES = "avisos:inscricoes";
const K_ESTADO = "avisos:estado";
export const VAPID_PUBLIC = process.env.NEXT_PUBLIC_VAPID_PUBLIC || "BHzP7qe2Jg-b9Vm8W9PKAM0UKsm_oNdugieEU6924JIPxVamdIKGbS-35kGli0e2DKECsfRGbfp8VytrwUSNqVU";
const VAPID_PRIVATE = process.env.VAPID_PRIVATE ?? "";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const avisosConfigurados = () => Boolean(VAPID_PUBLIC && VAPID_PRIVATE);

type Inscricao = { endpoint: string; keys: { p256dh: string; auth: string } };
const idDe = (endpoint: string) => createHash("sha256").update(endpoint).digest("hex").slice(0, 32);

function valida(x: unknown): Inscricao | null {
  const s = x as Partial<Inscricao> | null;
  if (!s || typeof s.endpoint !== "string" || !/^https:\/\//.test(s.endpoint) || s.endpoint.length > 1000) return null;
  if (typeof s.keys?.p256dh !== "string" || typeof s.keys?.auth !== "string") return null;
  return { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh.slice(0, 200), auth: s.keys.auth.slice(0, 100) } };
}

export async function inscrever(x: unknown): Promise<boolean> {
  const s = valida(x);
  if (!s) return false;
  await hset(K_INSCRICOES, idDe(s.endpoint), JSON.stringify(s));
  return true;
}

export async function desinscrever(endpoint: unknown) {
  if (typeof endpoint === "string") await hdel(K_INSCRICOES, idDe(endpoint));
}

export async function resumoAvisos() {
  const todos = await hgetall(K_INSCRICOES);
  const proxima = Number((await hget(K_ESTADO, "proxima")) ?? 0) % NOTIFICACOES.length;
  return { inscritos: Object.keys(todos).length, proxima: NOTIFICACOES[proxima], indice: proxima, total: NOTIFICACOES.length, ultimo: (await hget(K_ESTADO, "ultimo")) ?? null, configurado: avisosConfigurados() };
}

/** Manda a próxima notificação do banco para todos os inscritos e avança a fila. */
export async function enviarProxima() {
  if (!avisosConfigurados()) return { ok: false, erro: "Faltam as chaves VAPID na Vercel." };
  webpush.setVapidDetails("https://loja.appmarceneiro.online", VAPID_PUBLIC, VAPID_PRIVATE);
  const i = Number((await hget(K_ESTADO, "proxima")) ?? 0) % NOTIFICACOES.length;
  const n = NOTIFICACOES[i];
  const carga = JSON.stringify({ titulo: n.titulo, texto: n.texto, url: `${BASE}${n.url}` });
  const todos = await hgetall(K_INSCRICOES);
  let enviados = 0,
    removidos = 0,
    falhas = 0;
  for (const [id, v] of Object.entries(todos)) {
    try {
      await webpush.sendNotification(JSON.parse(v) as Inscricao, carga, { TTL: 60 * 60 * 24 });
      enviados++;
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) {
        await hdel(K_INSCRICOES, id); // a pessoa desativou ou desinstalou
        removidos++;
      } else falhas++;
    }
  }
  await hset(K_ESTADO, "proxima", String((i + 1) % NOTIFICACOES.length));
  await hset(K_ESTADO, "ultimo", JSON.stringify({ em: new Date().toISOString(), titulo: n.titulo, enviados, removidos, falhas }));
  return { ok: true, titulo: n.titulo, enviados, removidos, falhas };
}
