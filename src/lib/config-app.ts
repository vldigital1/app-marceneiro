// Configurações do app que o dono muda pelo painel /admin/ (sem redeploy).
// Os valores abaixo são o padrão; o que for salvo no painel substitui.

export type Modelo = { id: string; titulo: string; texto: string };

export type ConfigApp = {
  /** faixa de aviso no topo do início e do catálogo */
  aviso: { ativo: boolean; texto: string; rotulo: string; link: string };
  /** "env" = segue a variável NEXT_PUBLIC_LANCAMENTO; "sim"/"nao" = força ligado/desligado */
  lancamento: "env" | "sim" | "nao";
  mensagens: {
    /** orçamento enviado e o cliente não respondeu */
    retorno: Modelo[];
    /** cliente que chamou mas ainda não fechou */
    contato: Modelo[];
    avaliacao: Modelo[];
    indicacao: Modelo[];
    /** 6 meses depois da entrega */
    regulagem: Modelo[];
    /** termos impressos no certificado de garantia */
    garantia: string;
  };
  /** produtos que aparecem em "Preço do MDF" */
  produtosMdf: string[];
};

// Marcadores que o app troca sozinho: {cliente} {marcenaria} {projeto} {valor} {dias} {link} {garantia}
export const CONFIG_PADRAO: ConfigApp = {
  aviso: { ativo: false, texto: "", rotulo: "", link: "" },
  lancamento: "env",
  mensagens: {
    retorno: [
      { id: "r1", titulo: "Lembrete leve (2 dias)", texto: "Oi, {cliente}! Tudo bem? Passando para saber se você conseguiu ver o orçamento de {projeto} que te enviei. Se quiser, posso tirar qualquer dúvida ou ajustar alguma coisa. 😊" },
      { id: "r2", titulo: "Ajudar a decidir (1 semana)", texto: "Oi, {cliente}! Ficou alguma dúvida sobre o orçamento de {projeto}? Se o valor de {valor} estiver acima do que você pensou, me fala: dá para ajustar material, acabamento ou forma de pagamento para caber no seu orçamento." },
      { id: "r3", titulo: "Agenda da oficina (urgência real)", texto: "Oi, {cliente}! Estou fechando a agenda de produção das próximas semanas. Se quiser garantir a produção de {projeto} com o prazo combinado, me avisa até sexta que eu reservo a sua vaga. Qualquer coisa, estou por aqui!" },
      { id: "r4", titulo: "Último contato (15 dias)", texto: "Oi, {cliente}! Vou encerrar o orçamento de {projeto} por aqui para não ficar te incomodando. Se mais para frente quiser retomar, é só me chamar que eu atualizo os valores. Obrigado pela confiança! 🙏" },
    ],
    contato: [
      { id: "c1", titulo: "Retomar a conversa", texto: "Oi, {cliente}! Aqui é da {marcenaria}. Conversamos sobre um móvel planejado — ainda tem interesse? Posso passar aí para medir sem compromisso." },
      { id: "c2", titulo: "Mandar ideias", texto: "Oi, {cliente}! Separei algumas fotos de trabalhos parecidos com o que você comentou. Quer que eu te mande para você ter umas ideias? Assim já consigo te passar um orçamento certinho." },
      { id: "c3", titulo: "Condição especial", texto: "Oi, {cliente}! Este mês estou com uma condição especial de pagamento para quem fechar o projeto. Quer que eu monte um orçamento para você ver?" },
    ],
    avaliacao: [
      { id: "a1", titulo: "Pedir avaliação no Google", texto: "Oi, {cliente}! Muito obrigado pela confiança na {marcenaria}! Se você gostou do resultado, uma avaliação sua no Google ajuda muito o meu trabalho: {link} ⭐ Leva menos de 1 minuto!" },
    ],
    indicacao: [
      { id: "i1", titulo: "Pedir indicação", texto: "Oi, {cliente}! Que bom que você gostou dos seus móveis novos! Se algum amigo ou parente estiver precisando de móveis planejados, pode me indicar? Vou atender com o mesmo cuidado. 🙌" },
    ],
    regulagem: [
      { id: "g1", titulo: "Regulagem de 6 meses", texto: "Oi, {cliente}! Já faz uns 6 meses que entregamos os seus móveis. Com o uso, é normal as portas e gavetas precisarem de uma regulagem. Quer que eu passe aí para deixar tudo certinho? Para clientes da {marcenaria}, a visita é por nossa conta." },
    ],
    garantia:
      "A {marcenaria} garante os móveis descritos acima contra defeitos de fabricação e montagem pelo prazo de {garantia}, contado a partir da data de entrega. A garantia não cobre mau uso, umidade excessiva, exposição direta ao sol, excesso de peso, alterações feitas por terceiros nem o desgaste natural de ferragens e acabamentos. Para acionar, entre em contato pelo WhatsApp informado neste certificado.",
  },
  produtosMdf: ["MDF branco 15 mm", "MDF branco 18 mm", "MDF branco 6 mm", "MDF cru 15 mm", "MDF cru 18 mm", "MDF amadeirado 15 mm", "MDF amadeirado 18 mm", "MDF colorido 18 mm"],
};

/** Junta o que foi salvo no painel com o padrão (campos que faltarem voltam ao padrão). */
export function mesclarConfig(salvo: Partial<ConfigApp> | null | undefined): ConfigApp {
  const s = salvo ?? {};
  const m = (s.mensagens ?? {}) as Partial<ConfigApp["mensagens"]>;
  const lista = (x: unknown, p: Modelo[]) => (Array.isArray(x) && x.length ? (x as Modelo[]).filter((i) => i && typeof i.texto === "string") : p);
  return {
    aviso: { ...CONFIG_PADRAO.aviso, ...(s.aviso ?? {}) },
    lancamento: s.lancamento === "sim" || s.lancamento === "nao" ? s.lancamento : "env",
    mensagens: {
      retorno: lista(m.retorno, CONFIG_PADRAO.mensagens.retorno),
      contato: lista(m.contato, CONFIG_PADRAO.mensagens.contato),
      avaliacao: lista(m.avaliacao, CONFIG_PADRAO.mensagens.avaliacao),
      indicacao: lista(m.indicacao, CONFIG_PADRAO.mensagens.indicacao),
      regulagem: lista(m.regulagem, CONFIG_PADRAO.mensagens.regulagem),
      garantia: typeof m.garantia === "string" && m.garantia.trim() ? m.garantia : CONFIG_PADRAO.mensagens.garantia,
    },
    produtosMdf: Array.isArray(s.produtosMdf) && s.produtosMdf.length ? s.produtosMdf.filter((x) => typeof x === "string" && x.trim()) : CONFIG_PADRAO.produtosMdf,
  };
}

/** Troca os marcadores {cliente}, {valor}… pelo texto real. */
export function preencher(texto: string, dados: Record<string, string>) {
  return texto.replace(/\{(\w+)\}/g, (m, k: string) => (dados[k] !== undefined && dados[k] !== "" ? dados[k] : m === "{link}" ? "" : m)).replace(/\s+([,.!?])/g, "$1");
}

export const UFS = ["AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO", "MA", "MG", "MS", "MT", "PA", "PB", "PE", "PI", "PR", "RJ", "RN", "RO", "RR", "RS", "SC", "SE", "SP", "TO"];

/** "Joinville " → "joinville"; usado para juntar informes da mesma cidade. */
export const chaveCidade = (uf: string, cidade: string) =>
  `${uf.toUpperCase()}|${cidade
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()}`;

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);

/** Motivos para denunciar uma vitrine (página pública /m/...). */
export const MOTIVOS_DENUNCIA = ["Conteúdo ofensivo ou impróprio", "Fotos que não são do marceneiro", "Golpe ou informação falsa", "Outro"];
