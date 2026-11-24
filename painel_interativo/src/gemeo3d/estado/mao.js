/* A mão do operador: pede para a mão 3D (cena/Mao3D.jsx) ir até uma peça
   e acioná-la.

     const m = acionarComMao('S1', 'botao');
     await m.contato;   // o dedo encostou e apertou: é aqui que a ação acontece
     await m.fim;       // a mão já saiu de cena

   Ações: 'botao' (apertar), 'tela' (tocar a IHM), 'golpe' (emergência, com
   a palma), 'manopla' (girar a chave geral), 'alavanca' (subir/descer a
   alavanca do disjuntor; opções.sentido = 'subir' | 'descer').

   Uma mão por vez: um pedido novo encerra o anterior. Se a cena 3D não
   estiver aberta (ou a peça não for encontrada), uma proteção de tempo
   resolve as promessas, e o fluxo segue sem a mão. JS puro. */

import { useLoja } from './loja.js';

let seq = 0;
const pendentes = new Map();      // id → { contato, fim }

export function maoAvisar(id, evento) {
  const p = pendentes.get(id);
  if (!p) return;
  p[evento]?.();
  p[evento] = null;
  if (evento === 'fim') {
    p.contato?.();
    pendentes.delete(id);
    if (useLoja.getState().mao?.id === id) useLoja.setState({ mao: null });
  }
}

export function acionarComMao(inst, acao, opcoes = {}) {
  for (const id of [...pendentes.keys()]) maoAvisar(id, 'fim');   // uma mão por vez
  const id = ++seq;
  let contato, fim;
  const pc = new Promise(r => { contato = r; });
  const pf = new Promise(r => { fim = r; });
  pendentes.set(id, { contato, fim });
  useLoja.setState({ mao: { id, inst, acao, ...opcoes } });
  // proteção: sem a cena 3D, o fluxo não fica esperando
  setTimeout(() => maoAvisar(id, 'contato'), opcoes.limite ?? 4000);
  setTimeout(() => maoAvisar(id, 'fim'), (opcoes.limite ?? 4000) + 2500);
  return { contato: pc, fim: pf };
}

/* A mão está ligada? (opção da barra lateral) */
export const maoLigada = () => useLoja.getState().maoLigada !== false;
