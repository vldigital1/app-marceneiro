// SEO: endereço oficial de cada versão, redes sociais e dados estruturados (JSON-LD).
import { LANDING, LINK_PLAY, URL_APP_WEB } from "./loja";
import { site } from "./site";

/** Site principal (www) = apresentação; todo o resto mora em loja.appmarceneiro.online. */
export const URL_SITE = "https://www.appmarceneiro.online";
export const URL_BASE = LANDING ? URL_SITE : URL_APP_WEB;

/** Perfis oficiais: entram no rodapé e no JSON-LD (sameAs). Só coloque perfil que existe. */
export const REDES = [
  { nome: "Instagram", url: "https://www.instagram.com/marceneiro.app/" },
  { nome: "Facebook", url: "https://www.facebook.com/people/App-Marceneiro/61582671899114/" },
];

/** Páginas de categoria: título e texto próprios (a parte com números vem dos projetos). */
export const CATEGORIA_SEO: Record<string, { titulo: string; intro: string }> = {
  quarto: { titulo: "Projetos de guarda-roupa, cama e móveis para quarto", intro: "Guarda-roupas, camas, cabeceiras, cômodas e criados-mudos. Antes de cortar, confira o pé-direito, a abertura das portas e se o móvel montado passa pelo corredor." },
  sala: { titulo: "Projetos de rack, painel de TV e móveis para sala", intro: "Racks, painéis, aparadores, estantes, mesas e escrivaninhas. Antes de definir a largura, meça a TV, as tomadas e a distância até o sofá." },
  entrada: { titulo: "Projetos de sapateira, cabideiro e móveis para entrada", intro: "Sapateiras, bancos e cabideiros para hall e corredor. Em lugar estreito, a profundidade manda: confira a passagem com a porta aberta." },
  cozinha: { titulo: "Projetos de armário de cozinha com medidas", intro: "Armários, balcões, aéreos, paneleiros e fruteiras. Peça o manual do fogão, do forno e da geladeira antes de fechar as medidas, e proteja as bordas contra a água." },
  banheiro: { titulo: "Projetos de gabinete e armário de banheiro", intro: "Gabinetes, nichos e armários com espelho. Confira a posição do sifão e do registro e use chapa resistente à umidade, com todas as bordas fitadas." },
  organizacao: { titulo: "Projetos de móveis para organização da casa", intro: "Organizadores, armários multiuso e carrinhos para lavanderia, despensa e escritório. Meça primeiro o que vai guardar e só depois defina os vãos." },
  prateleiras: { titulo: "Projetos de prateleira e nicho em MDF", intro: "Nichos, prateleiras e estantes de parede. São ótimos para começar: poucas peças e corte reto. O ponto de atenção é o vão, que não pode ser grande demais para a espessura." },
  jardim: { titulo: "Projetos de horta vertical, floreira e móveis de jardim", intro: "Hortas, floreiras, bancos e mesas para área externa. Use madeira própria para fora, parafuso que não enferruja e deixe furos para a água escorrer." },
  pallet: { titulo: "Projetos de móveis de pallet com passo a passo", intro: "Sofás, camas, mesas e bancos feitos com pallet. Escolha pallet com carimbo HT, tratado com calor, e reserve tempo para lixar bem." },
  adega: { titulo: "Projetos de adega e bar em madeira", intro: "Adegas, porta-vinhos e carrinhos de bar. Guarde a garrafa deitada e confira o diâmetro das garrafas que o cliente usa antes de cortar os berços." },
  oficina: { titulo: "Projetos de bancada e móveis para oficina de marcenaria", intro: "Bancadas, cavaletes e painéis para organizar a própria oficina. A altura da bancada deve combinar com a sua altura e com o tipo de trabalho." },
  pet: { titulo: "Projetos de casinha e móveis para pet", intro: "Casinhas, camas, comedouros e arranhadores. Meça o animal deitado e em pé, arredonde todas as quinas e use acabamento atóxico." },
  infantil: { titulo: "Projetos de cama e móveis infantis", intro: "Camas, estantes e mesas para crianças. Arredonde as quinas, prenda o móvel na parede e use acabamento atóxico." },
  decoracao: { titulo: "Projetos de decoração em madeira e MDF", intro: "Molduras, painéis ripados, bandejas e relógios. São peças rápidas, boas para aproveitar sobras e para vender como presente." },
};

const ORG = { "@type": "Organization", "@id": `${URL_SITE}/#org`, name: site.name, url: `${URL_SITE}/`, logo: `${URL_SITE}/icone-512.png`, sameAs: [...REDES.map((r) => r.url), LINK_PLAY] };

export const ldApp = () => ({
  "@context": "https://schema.org",
  "@graph": [
    ORG,
    { "@type": "WebSite", "@id": `${URL_SITE}/#site`, url: `${URL_SITE}/`, name: site.name, inLanguage: "pt-BR", publisher: { "@id": ORG["@id"] } },
    { "@type": "MobileApplication", name: site.name, operatingSystem: "Android", applicationCategory: "BusinessApplication", description: site.description, url: LINK_PLAY, installUrl: LINK_PLAY, image: `${URL_SITE}/icone-512.png`, offers: { "@type": "Offer", price: "0", priceCurrency: "BRL" }, publisher: { "@id": ORG["@id"] } },
  ],
});

export const ldTrilha = (itens: [string, string][]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: itens.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: URL_BASE + path })),
});

export const ldArtigo = (p: { slug: string; title: string; excerpt: string; publishedAt: string; cover?: string }) => ({
  "@context": "https://schema.org",
  "@type": "BlogPosting",
  headline: p.title,
  description: p.excerpt,
  datePublished: p.publishedAt,
  inLanguage: "pt-BR",
  mainEntityOfPage: `${URL_BASE}/blog/${p.slug}/`,
  image: `${URL_BASE}${p.cover ?? "/og.png"}`,
  author: ORG,
  publisher: ORG,
});
