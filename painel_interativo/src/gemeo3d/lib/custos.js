/* Custos: câmara + painel, por categoria.

   Os produtos sob ensaio NÃO entram: são do cliente. */

import { CAMARA_BOM } from '../dados/camara_bom.js';
import { PAINEL_BOM } from '../dados/painel_bom.js';
import { PECAS } from '../dados/catalogo/index.js';

function somar(bom) {
  let total = 0;
  let estimado = false;
  const porCategoria = {};
  for (const l of bom) {
    const p = PECAS[l.peca];
    if (!p) continue;
    const v = p.preco.valor * (l.qtd ?? 1);
    total += v;
    estimado ||= p.preco.estimativa;
    porCategoria[p.categoria] = (porCategoria[p.categoria] || 0) + v;
  }
  return { total, estimado, porCategoria };
}

export const custoCamara = () => somar(CAMARA_BOM);
export const custoPainel = () => somar(PAINEL_BOM);

/* Quantas vezes cada peça aparece numa BOM (ex.: 9 sensores PT100). */
export function contagem(bom) {
  const n = {};
  for (const l of bom) n[l.peca] = (n[l.peca] || 0) + (l.qtd ?? 1);
  return n;
}
export const contagemCamara = () => contagem(CAMARA_BOM);

export const brl = v =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

/* Modernização: o que a fábrica NÃO tem e o projeto acrescenta.
   A câmara, o painel, a IHM, o Arduino e os disjuntores das posições já
   existem na fábrica (demanda 6.01 03); entram só a conectividade e a medição.
   O cabo da rede RS-485 (par trançado blindado), os terminais e as anilhas
   não estão no catálogo: valor estimado à parte. */
export const PECAS_MODERNIZACAO = [
  'esp32-32u-din', 'antena-24-smp', 'registro-rtc-sd', 'nivel-logico-4ch',
  'rs485-iso', 'hub-rs485-4p', 'pzem-016',
];
export const INSTALACAO_REDE_ESTIMADA = 300;   // R$: cabo blindado, terminais, anilhas

export function custoModernizacao() {
  const n = contagem(PAINEL_BOM);
  const itens = PECAS_MODERNIZACAO.map(id => {
    const p = PECAS[id];
    const qtd = n[id] ?? 0;
    return { id, nome: p.nome, qtd, unit: p.preco.valor, total: qtd * p.preco.valor };
  });
  const componentes = itens.reduce((a, i) => a + i.total, 0);
  return { itens, componentes, instalacao: INSTALACAO_REDE_ESTIMADA, total: componentes + INSTALACAO_REDE_ESTIMADA };
}
