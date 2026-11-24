/* Junta o catálogo inteiro num mapa id → peça. */

import { PECAS_FRIO } from './frio.js';
import { PECAS_CAMARA } from './camara.js';
import { PECAS_PAINEL } from './painel.js';

export const LISTA_PECAS = [...PECAS_FRIO, ...PECAS_CAMARA, ...PECAS_PAINEL];

export const PECAS = Object.fromEntries(LISTA_PECAS.map(p => [p.id, p]));

export function peca(id) {
  const p = PECAS[id];
  if (!p) throw new Error(`Peça "${id}" não existe no catálogo.`);
  return p;
}
