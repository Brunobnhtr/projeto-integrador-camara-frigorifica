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
