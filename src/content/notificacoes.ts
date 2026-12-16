// Banco de notificações do App do Marceneiro. Sai uma por vez, na ordem, e depois recomeça.
// Disparo: cron da Vercel (vercel.json) ou o botão "Enviar a próxima agora" no /admin.
// Para acrescentar: escreva no fim da lista. Título curto (até ~40 letras), texto até ~110 letras,
// sem promessa que o app não cumpre. O link abre essa página do app.

export type Notificacao = { titulo: string; texto: string; url: string };

export const NOTIFICACOES: Notificacao[] = [
  { titulo: "2.000 projetos com medidas", texto: "Escolha o modelo, veja outros tamanhos e cores e já sai com a lista de corte.", url: "/catalogo/" },
  { titulo: "Quantas chapas comprar?", texto: "Jogue as peças no plano de corte e veja na hora quantas chapas de MDF vai usar.", url: "/plano-de-corte/" },
  { titulo: "Orçamento em 1 minuto", texto: "Monte o orçamento com a sua logo e mande em PDF pelo WhatsApp do cliente.", url: "/orcamento/" },
  { titulo: "Cliente sumiu?", texto: "Veja quem não respondeu o orçamento e mande uma mensagem pronta para fechar.", url: "/orcamento/?aba=retornos" },
  { titulo: "Guarda-roupa sob medida", texto: "Mude largura, altura, portas e gavetas. A lista de corte se ajusta sozinha.", url: "/configurador/" },
  { titulo: "Armário aéreo de cozinha", texto: "Tem em vários tamanhos e cores, todos com lista de corte e montagem.", url: "/projetos/armario-aereo-80-x-70-cm-mdf-cinza/" },
  { titulo: "Quanto está o MDF aí?", texto: "Veja o preço da chapa na sua cidade e ajude outros marceneiros informando o seu.", url: "/precos-mdf/" },
  { titulo: "Sua vitrine de trabalhos", texto: "Monte uma página com as fotos dos seus móveis para mandar aos clientes.", url: "/vitrine/" },
  { titulo: "Aula rápida de hoje", texto: "Alguns minutos de aula e perguntas no fim. Cada acerto soma pontos.", url: "/aulas/" },
  { titulo: "Prateleira embarrigando?", texto: "Veja o vão máximo de cada espessura de MDF antes de cortar.", url: "/blog/vao-maximo-prateleira-mdf/" },
  { titulo: "Medidas de cozinha planejada", texto: "Altura da bancada, fundo do balcão e distância até o aéreo, numa tabela só.", url: "/blog/medidas-padrao-cozinha-planejada/" },
  { titulo: "Cômoda para o quarto", texto: "Vários tamanhos e cores prontos, com gavetas e lista de corte.", url: "/catalogo/quarto/" },
  { titulo: "Rack para a sala", texto: "Escolha a largura e a cor e veja as peças para cortar.", url: "/catalogo/sala/" },
  { titulo: "Garantia e pós-venda", texto: "Mande o certificado de garantia e peça avaliação depois da entrega.", url: "/orcamento/?aba=retornos" },
  { titulo: "Gabinete de banheiro", texto: "Modelos suspensos de vários tamanhos, com porta ou gavetão.", url: "/catalogo/banheiro/" },
  { titulo: "Sobrou retalho de MDF?", texto: "Veja projetos pequenos que aproveitam sobra: nichos, caixas e prateleiras.", url: "/catalogo/prateleiras/" },
  { titulo: "Plano de corte no celular", texto: "Desconta a serra e o refilo e mostra o desenho de cada chapa.", url: "/plano-de-corte/" },
  { titulo: "Como cobrar um móvel", texto: "Material, horas e lucro: o jeito simples de não trabalhar de graça.", url: "/blog/como-precificar-pecas-de-marcenaria/" },
  { titulo: "Projetos para a oficina", texto: "Bancada, painel de ferramentas e cavaletes para organizar o seu espaço.", url: "/catalogo/oficina/" },
  { titulo: "Jardim e varanda", texto: "Jardineiras, hortas verticais e floreiras com medidas prontas.", url: "/catalogo/jardim/" },
];
