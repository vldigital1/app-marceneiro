"use client";

// Assinatura pela Google Play dentro do app Android (TWA), usando a Digital Goods API.
// No navegador comum essa API não existe: lá o cliente é mandado para a Play Store.
export const SKU_MENSAL = "assinatura_mensal";
export const SKU_ANUAL = "assinatura_anual";
export const TESTE_GRATIS_DIAS = 3;
export const PRECO_MENSAL_PADRAO = "R$ 19,90";
export const PRECO_ANUAL_PADRAO = "R$ 119,90";

const SERVICO = "https://play.google.com/billing";
/** comprarPlay devolve isto quando a Google cobrou, mas o servidor ainda não confirmou. */
export const PAGO_SEM_CONFIRMAR = "__pago_sem_confirmar__";

type Detalhe = { itemId: string; price: { currency: string; value: string } };
type Compra = { itemId: string; purchaseToken: string };
type Servico = { getDetails(ids: string[]): Promise<Detalhe[]>; listPurchases(): Promise<Compra[]> };

async function servico(): Promise<Servico | null> {
  const w = window as unknown as { getDigitalGoodsService?: (s: string) => Promise<Servico> };
  if (typeof w.getDigitalGoodsService !== "function") return null;
  try {
    return await w.getDigitalGoodsService(SERVICO);
  } catch {
    return null;
  }
}

/** Estamos dentro do app da Play Store (e portanto dá para cobrar)? */
export async function podeAssinar() {
  return (await servico()) !== null;
}

/** Preços reais cadastrados na Play (já na moeda do cliente). Retorna {} se não conseguir. */
export async function precosPlay(): Promise<Record<string, string>> {
  const s = await servico();
  if (!s) return {};
  try {
    const itens = await s.getDetails([SKU_MENSAL, SKU_ANUAL]);
    return Object.fromEntries(itens.map((i) => [i.itemId, new Intl.NumberFormat("pt-BR", { style: "currency", currency: i.price.currency }).format(Number(i.price.value))]));
  } catch {
    return {};
  }
}

/** Abre a tela de pagamento da Google Play. Devolve o token da compra (ou erro). */
export async function comprarPlay(sku: string, confirmar: (sku: string, token: string) => Promise<string | null>): Promise<string | null> {
  const s = await servico();
  if (!s) return "Para assinar, abra o app instalado pela Google Play.";
  try {
    const pedido = new PaymentRequest([{ supportedMethods: SERVICO, data: { sku } }], { total: { label: "Total", amount: { currency: "BRL", value: "0" } } });
    const resposta = await pedido.show();
    const token = String((resposta.details as { purchaseToken?: string; token?: string }).purchaseToken ?? (resposta.details as { token?: string }).token ?? "");
    const erro = await confirmar(sku, token);
    // O pagamento na Google já foi feito: fecha a janela como sucesso e deixa a liberação tentar de novo.
    await resposta.complete("success");
    return erro ? PAGO_SEM_CONFIRMAR : null;
  } catch (e) {
    const nome = (e as { name?: string }).name;
    if (nome === "AbortError" || nome === "NotAllowedError") return null; // o cliente fechou a tela
    return "Não foi possível concluir a assinatura. Tente de novo.";
  }
}

/**
 * Procura assinaturas já feitas nesta conta Google (reinstalou o app, trocou de aparelho, confirmação interrompida…).
 * "liberado" = o servidor confirmou; "pendente" = existe assinatura na Google, mas o servidor ainda não confirmou;
 * "nenhuma" = esta conta Google não tem assinatura do app.
 */
export async function restaurarPlay(confirmar: (sku: string, token: string) => Promise<string | null>): Promise<"liberado" | "pendente" | "nenhuma"> {
  const s = await servico();
  if (!s) return "nenhuma";
  let achou = false;
  try {
    for (const c of await s.listPurchases()) {
      if (![SKU_MENSAL, SKU_ANUAL].includes(c.itemId)) continue;
      achou = true;
      if (!(await confirmar(c.itemId, c.purchaseToken))) return "liberado";
    }
  } catch {}
  return achou ? "pendente" : "nenhuma";
}
