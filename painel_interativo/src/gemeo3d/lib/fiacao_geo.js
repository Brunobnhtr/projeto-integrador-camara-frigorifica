/* Geometria da fiação: de borne a borne, pelas canaletas.

   Cada fio vira uma lista de TRECHOS, cada um num referencial:
     'placa:QP' | 'placa:QM'  — placa de montagem (z = 0 na face dos trilhos)
     'porta:QP' | 'porta:QM'  — atrás da porta (origem no centro da face externa)
     'laco:QP'  | 'laco:QM'   — o laço da dobradiça (recalculado pelo ângulo da porta)
     'mundo'                  — eletrocalha e dentro da câmara (mm, referencial da câmara)

   A âncora de um borne sai do MESMO dado que desenha a peça (o campo
   `terminais` do catálogo); sem ele, os bornes que a rede usa são
   distribuídos nas bordas da peça. JS puro. */

import { FIOS } from '../dados/rede.js';
import { QUADROS, yTrilhos, placaParaQuadro } from '../dados/painel.js';
import { INSTANCIAS_PAINEL } from '../dados/painel_bom.js';
import { INSTANCIAS_CAMARA } from '../dados/camara_bom.js';
import { PECAS } from '../dados/catalogo/index.js';
import { SINAIS_INTERFACE } from '../dados/interface.js';
import { DUTS } from '../dados/duts.js';
import { CAMARA } from '../dados/camara.js';
import { instDoNo, borneDoNo } from './rede_grafo.js';

const GRAU = Math.PI / 180;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/* gira p pelos ângulos (graus) em X, Y, Z (ordem XYZ, como o three.js) */
function girar([x, y, z], [rx = 0, ry = 0, rz = 0] = []) {
  let c = Math.cos(rz * GRAU), s = Math.sin(rz * GRAU);
  [x, y] = [x * c - y * s, x * s + y * c];
  c = Math.cos(ry * GRAU); s = Math.sin(ry * GRAU);
  [x, z] = [x * c + z * s, -x * s + z * c];
  c = Math.cos(rx * GRAU); s = Math.sin(rx * GRAU);
  [y, z] = [y * c - z * s, y * s + z * c];
  return [x, y, z];
}

// bornes que a rede usa em cada peça (para distribuir os que o catálogo não tem)
const USADOS = new Map();
for (const f of FIOS) for (const no of [f.de, f.para]) {
  const i = instDoNo(no);
  if (!USADOS.has(i)) USADOS.set(i, new Set());
  USADOS.get(i).add(borneDoNo(no));
}

function terminalLocal(inst, borne) {
  const l = INSTANCIAS_PAINEL[inst] ?? INSTANCIAS_CAMARA[inst];
  const p = PECAS[l?.peca];
  if (!p) return [0, 0, 0];
  const [w, h, d] = p.dims;
  const t = p.terminais?.find(x => x.id === borne);
  if (t) return t.p;
  if (p.builder === 'borne') return borne === '1' ? [0, h / 2 - 7, d] : [0, -h / 2 + 7, d];
  if (p.builder === 'moduloRele') {
    const m = /^K(\d+)-(COM|NA|NF)$/.exec(borne);
    if (m) {
      const k = Number(m[1]);
      return [-78 + ((k - 1) % 8) * 22.3 + { COM: -5, NA: 0, NF: 5 }[m[2]], k <= 8 ? h / 2 - 5 : -h / 2 + 5, 22];
    }
    const e = /^IN(\d+)$/.exec(borne);
    if (e) return [-w / 2 + 4, 32 - Number(e[1]) * 6, 12];
    return [-w / 2 + 4, borne === 'VCC' ? -34 : -40, 12];
  }
  // distribui os bornes usados: metade em cima, metade embaixo
  const lista = [...(USADOS.get(inst) ?? [])].sort();
  const i = Math.max(0, lista.indexOf(borne));
  const nCima = Math.ceil(lista.length / 2);
  const emCima = i < nCima;
  const k = emCima ? i : i - nCima;
  const n = emCima ? nCima : lista.length - nCima;
  const x = -w / 2 + (w / Math.max(1, n)) * (k + 0.5);
  if (l.area === 'porta') return [x, emCima ? 6 : -6, -d * 0.85];
  return [x, emCima ? h / 2 - 5 : -h / 2 + 5, d * 0.7];
}

const yDe = {};
for (const q of Object.values(QUADROS)) yDe[q.id] = yTrilhos(q);

/* Âncora de um nó: { frame, p, quadro?, trilho?, lado? } */
export function ancora(no) {
  const inst = instDoNo(no);
  const borne = borneDoNo(no);
  if (inst.startsWith('XI-01')) {
    const k = SINAIS_INTERFACE.findIndex(s => `XI-01:${s.borne}` === no);
    return { frame: 'mundo', p: [690, 1090 - (k % 2) * 30, -50 + 280 * (k / (SINAIS_INTERFACE.length - 1))], camara: true };
  }
  if (/^DUT-\d\d$/.test(inst)) {
    const d = DUTS.find(x => x.id === inst);
    return { frame: 'mundo', p: [d.pos[0], d.pos[1] + 26, d.pos[2] - 86], camara: true, dut: d };
  }
  if (inst === 'CHICOTE') {
    const pr = Number(borne.slice(-1)) - 1;
    return { frame: 'mundo', p: [470, CAMARA.rack.yTopo[pr] + 40, -190], camara: true };
  }
  const lp = INSTANCIAS_PAINEL[inst];
  if (lp) {
    const tl = terminalLocal(inst, borne);
    const q = QUADROS[lp.quadro];
    if (lp.area === 'placa') {
      return { frame: `placa:${q.id}`, p: add(lp.pos, tl), quadro: q, trilho: lp.trilho, lado: tl[1] >= 0 ? 'cima' : 'baixo' };
    }
    if (lp.area === 'porta') return { frame: `porta:${q.id}`, p: add(lp.pos, tl), quadro: q };
    return { frame: `quadro:${q.id}`, p: add(lp.pos, tl), quadro: q };
  }
  const lc = INSTANCIAS_CAMARA[inst];
  if (lc) return { frame: 'mundo', p: add(lc.pos, girar(terminalLocal(inst, borne), lc.rot)), camara: true, area: lc.area };
  return { frame: 'mundo', p: [0, 0, 0] };
}

// ───────────────────── rotas ─────────────────────
const hash = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

function canaletaDe(a) {
  const q = a.quadro;
  const Y = yDe[q.id];
  const i = q.trilhos.findIndex(t => t.id === a.trilho);
  return a.lado === 'cima' ? Y.canaletas[i] : Y.canaletas[i + 1];
}
const xDuto = (q, lado) => lado * (q.placa.w / 2 - 30);

/* da âncora até dentro da canaleta dela */
function entrar(a, lane) {
  const yC = canaletaDe(a) + lane.oy;
  const s = a.lado === 'cima' ? 1 : -1;
  return { yC, pontos: [a.p, [a.p[0], a.p[1] + s * 5, a.p[2] + 2], [a.p[0], yC, lane.z]] };
}

function rotaPlaca(a, b, lane) {
  // ponte curta entre bornes vizinhos do mesmo lado do mesmo trilho (pente)
  if (a.trilho === b.trilho && a.lado === b.lado && Math.abs(a.p[0] - b.p[0]) < 70) {
    const s = a.lado === 'cima' ? 1 : -1;
    const y = Math.max(Math.abs(a.p[1]), Math.abs(b.p[1])) * Math.sign(a.p[1] || s) + s * 9;
    return [a.p, [a.p[0], y, a.p[2] + 4], [b.p[0], y, b.p[2] + 4], b.p];
  }
  const ea = entrar(a, lane);
  const eb = entrar(b, lane);
  const meio = [];
  if (Math.abs(ea.yC - eb.yC) > 1) {
    const lado = a.p[0] + b.p[0] < 0 ? -1 : 1;
    const xv = xDuto(a.quadro, lado) + lane.ox;
    meio.push([xv, ea.yC, lane.z], [xv, eb.yC, lane.z]);
  }
  return [...ea.pontos, ...meio, ...[...eb.pontos].reverse()];
}

/* da âncora (placa) até o duto vertical de um lado, numa altura */
function placaAteDuto(a, lado, yAlvo, lane) {
  const e = entrar(a, lane);
  const xv = xDuto(a.quadro, lado) + lane.ox;
  return [...e.pontos, [xv, e.yC, lane.z], [xv, yAlvo, lane.z]];
}

const ladoDobradica = q => (q.porta.dobradica === 'esquerda' ? -1 : 1);
/* ponto do chicote na porta e na placa (os dois lados do laço) */
export function pontasDoLaco(q) {
  const s = ladoDobradica(q);
  return {
    porta: [s * (q.gabinete.w / 2 - 45), 0, -45],
    placa: [s * (q.placa.w / 2 - 30), 0, q.canaleta.p - 12],
  };
}

function rotaPorta(a, lane) {
  const q = a.quadro;
  const s = ladoDobradica(q);
  const xh = s * (q.gabinete.w / 2 - 45) + lane.ox * 0.3;
  return [a.p, [a.p[0], a.p[1], -45 - lane.z * 0.15], [xh, a.p[1], -45 - lane.z * 0.15], [xh, 0, -45]];
}

/* placa → saída pelo teto do quadro → eletrocalha (mundo) */
const Y_CALHA = QUADROS.QP.posicao[1] + QUADROS.QP.gabinete.h + 60;
const Z_CALHA = 150;
const X_DESCIDA = 690;
function saidaTeto(q, lane) {
  const top = placaParaQuadro(q, [xDuto(q, -1) + lane.ox, q.placa.h / 2 - 10, lane.z]);
  const m = add(q.posicao, top);
  return [m, add(q.posicao, [-150 + lane.ox, q.gabinete.h + 5, Z_CALHA - q.posicao[2]]),
    [q.posicao[0] - 150 + lane.ox, Y_CALHA, Z_CALHA + lane.oy]];
}

function rotaCamara(xi, alvo, lane) {
  const d = lane.oy;
  const A = alvo.p;
  const sai = [[X_DESCIDA, xi.p[1], xi.p[2]]];
  if (alvo.area === 'casa_maquinas') {
    return [xi.p, ...sai, [625, xi.p[1], 280 + d], [625, 420, 280 + d], [A[0], 420, A[2]], A];
  }
  if (alvo.dut || /CHICOTE/.test(alvo.tag ?? '') || (alvo.camara && alvo.p[0] === 470)) {
    const y = alvo.dut ? alvo.dut.pos[1] + 30 : A[1];
    const zb = -190 + d * 0.3;
    return [xi.p, [600, 1050, -120 + d], [470, 1050, -120 + d], [470, y, zb], [A[0], y, zb], A];
  }
  if (alvo.area === 'estrutura' && A[2] > 300 && A[0] < 0) {
    // porta da câmara (visor): por cima, até a dobradiça
    return [xi.p, [X_DESCIDA, 1690, 380], [-560, 1690, 380], [-590, 1500, 430], A];
  }
  if (A[0] > 600) return [xi.p, [640, A[1], xi.p[2]], [640, A[1], A[2] - 30], A];   // chave de porta, na lateral
  return [xi.p, [600, 1050, -120 + d], [470, 1050, -120 + d], [470, 1525, -120 + d], [A[0], 1525, A[2]], A];
}

/* Trechos de um fio. */
export function trechosDoFio(f) {
  const a = ancora(f.de);
  const b = ancora(f.para);
  const h = hash(f.id);
  const lane = { z: 14 + (h % 6) * 7, oy: ((h >> 3) % 5 - 2) * 5, ox: ((h >> 6) % 5 - 2) * 5 };

  if (f.via === 'camara') return [{ frame: 'mundo', pontos: rotaCamara(a, b, lane) }];

  if (f.via === 'cabo') {
    // de um quadro até a câmara ou até o outro quadro
    const qa = a.quadro;
    const ini = placaAteDuto(a, -1, qa.placa.h / 2 - 10, lane);
    const sobe = saidaTeto(qa, lane);
    if (b.frame === 'mundo') {
      return [
        { frame: a.frame, pontos: ini },
        { frame: 'mundo', pontos: [...sobe, [X_DESCIDA, Y_CALHA, Z_CALHA + lane.oy], [X_DESCIDA, 1290, Z_CALHA], b.p] },
      ];
    }
    const qb = b.quadro;
    const desce = saidaTeto(qb, lane).reverse();
    const fim = placaAteDuto(b, -1, qb.placa.h / 2 - 10, lane).reverse();
    return [
      { frame: a.frame, pontos: ini },
      { frame: 'mundo', pontos: [...sobe, ...desce] },
      { frame: b.frame, pontos: fim },
    ];
  }

  // dentro de um quadro
  if (a.frame.startsWith('placa') && b.frame.startsWith('placa')) return [{ frame: a.frame, pontos: rotaPlaca(a, b, lane) }];
  if (a.frame.startsWith('porta') && b.frame.startsWith('porta')) {
    const ra = rotaPorta(a, lane), rb = rotaPorta(b, lane);
    return [{ frame: a.frame, pontos: [...ra.slice(0, 3), ...rb.slice(0, 3).reverse()] }];
  }
  const [porta, placa, invertido] = a.frame.startsWith('porta') ? [a, b, false] : [b, a, true];
  const q = porta.quadro;
  const lp = pontasDoLaco(q);
  const naPlaca = [[lp.placa[0], 0, lp.placa[2]], ...placaAteDuto(placa, ladoDobradica(q), 0, lane).reverse()];
  const tr = [
    { frame: `porta:${q.id}`, pontos: rotaPorta(porta, lane) },
    { frame: `laco:${q.id}`, pontos: [] },
    { frame: `placa:${q.id}`, pontos: naPlaca },
  ];
  return invertido ? tr.reverse().map(t => ({ ...t, pontos: [...t.pontos].reverse() })) : tr;
}

/* Todos os fios com seus trechos (calculado uma vez). */
export const GEO_FIOS = Object.fromEntries(FIOS.map(f => [f.id, trechosDoFio(f)]));

/* comprimento de um trecho (mm) */
export function comprimento(pts) {
  let s = 0;
  for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]);
  return s;
}

/* comprimento total de um fio (o laço da dobradiça conta 300 mm) */
export const comprimentoDoFio = id => GEO_FIOS[id].reduce((s, t) => s + (t.pontos.length ? comprimento(t.pontos) : 300), 0);
