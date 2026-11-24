/* Destaque do vídeo: o quadro no canto direito com o zoom ao vivo de uma
   peça (ou produto) e os detalhes dela, ligado à peça por uma linha.

   Este módulo é compartilhado pela cena 3D (cena/Destaque3D.jsx, que
   desenha o zoom e calcula onde a peça aparece na tela) e pela camada HTML
   (ui/CartaoDestaque.jsx, que desenha o quadro, a linha e os dados).
   JS puro. */

import * as THREE from 'three';
import { DUT_POR_ID, DEFEITOS_SEMEADOS } from '../../dados/duts.js';
import { TIPOS_DUT } from '../../dados/tipos_dut.js';
import { pEsperada } from '../../sim/duts.js';

/* Onde a peça em destaque aparece na tela (px CSS). Escrita pela cena 3D a
   cada quadro, lida pela camada HTML para desenhar a linha. */
export const ANCORA = { x: 0, y: 0, ok: false };

/* Retângulo do quadro, em px CSS, a partir do canto superior esquerdo da cena. */
export function retanguloQuadro(largura, altura) {
  const w = Math.min(largura * 0.3, 520);
  const x = largura - w - largura * 0.025;
  const y = altura * 0.07 + altura * 0.03;
  return { x, y, w, zoom: { x: x + 1, y: y + 1, w: w - 2, h: Math.round((w - 2) * 0.58) } };
}

/* Onde a câmera do zoom fica, e para onde olha, para um alvo do destaque. */
export function pontoDoAlvo(alvo, ondeEsta) {
  if (alvo.dut) {
    const d = DUT_POR_ID[alvo.dut];
    if (!d) return null;
    const p = new THREE.Vector3(d.pos[0], d.pos[1] + 35, d.pos[2]).multiplyScalar(0.001);
    // pelo lado direito (sem parede, no corte), como a câmera principal
    return { p, n: new THREE.Vector3(1, 0.35, 0.15).normalize(), zoomDist: 0.22 };
  }
  const onde = ondeEsta(alvo.peca);
  if (!onde) return null;
  const n = onde.normal.normalize();
  return { p: onde.p.clone().addScaledVector(n, (alvo.frente ?? 15) * 0.001), n, zoomDist: alvo.zoomDist ?? 0.17 };
}

/* ── o produto com defeito semeado, para o gráfico da investigação ── */
const DEFEITO = Object.fromEntries(DEFEITOS_SEMEADOS.map(d => [d.dut, d]));

export function leituraDoProduto(id, T) {
  const d = DUT_POR_ID[id];
  const t = TIPOS_DUT[d.tipo];
  const esperado = pEsperada(d.tipo, T);
  const def = DEFEITO[id];
  const fator = def && ((def.condicao.abaixoDe !== undefined && T < def.condicao.abaixoDe)
    || (def.condicao.acimaDe !== undefined && T > def.condicao.acimaDe)) ? def.efeito.fatorP : 1;
  const P = esperado * fator;
  const V = 220;
  return {
    T, V, P, esperado, tol: t.tolP, fp: t.fp, I: P > 0 ? P / (V * t.fp) : 0,
    fora: Math.abs(P - esperado) / esperado > t.tolP,
  };
}
