/* Origem de cada preço do gêmeo digital.

   Regra (o validador cobra): toda peça aponta para uma fonte daqui, e só
   fonte do tipo 'cotacao' dispensa `estimativa: true`. Hoje NÃO há nenhuma
   cotação formal — os únicos números lidos em loja brasileira são os dois
   anúncios abaixo. Todo o resto é ordem de grandeza, e a interface mostra o
   selo "estimativa" em todo valor que vier dessas fontes. */

export const FONTES_PRECO = {
  'anuncio-magalu-embraco-unek': {
    tipo: 'anuncio',
    data: '2026-11-10',
    descricao: 'Anúncio Magazine Luiza: unidade condensadora Embraco ¾ HP (UNEK2168GK) a R$ 1.934. '
      + 'Anúncio não é cotação: confirmar o modelo exato para o refrigerante adotado.',
    url: 'https://m.magazineluiza.com.br/busca/motor+embraco/',
  },
  'anuncio-magalu-clic02': {
    tipo: 'anuncio',
    data: '2026-11-10',
    descricao: 'Anúncios Magazine Luiza: relé programável WEG CLIC02 entre R$ 1.350 e R$ 2.600.',
    url: 'https://m.magazineluiza.com.br/busca/controlador+24vcc+programavel+clw02/',
  },
  'est-lista-intl-2026-11': {
    tipo: 'estimativa',
    data: '2026-11-10',
    descricao: 'Preço de lista internacional convertido (USD ≈ R$ 5,5–6; EUR ≈ R$ 6–6,5) com '
      + 'acréscimo de importação e impostos. Ordem de grandeza, não cotação.',
    url: null,
  },
  'est-mercado-br-2026-11': {
    tipo: 'estimativa',
    data: '2026-11-10',
    descricao: 'Faixa de mercado brasileiro (revendas e marketplaces) sem cotação formal. '
      + 'Ordem de grandeza.',
    url: null,
  },
  'est-fabricacao-2026-11': {
    tipo: 'estimativa',
    data: '2026-11-10',
    descricao: 'Peça fabricada sob medida (caldeiraria, isolamento, prateleiras): estimativa por '
      + 'material + mão de obra. Depende de orçamento com fornecedor local.',
    url: null,
  },
};
