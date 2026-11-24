/* Geometria dos 6 tipos de produto ensaiado, para instanciamento.

   Cada função devolve { materialKey: BufferGeometry mesclada } no
   referencial do produto: origem no centro da base, X ao longo do
   comprimento, Z na profundidade. O Rack instancia cada par (tipo, material)
   uma vez para todas as unidades daquele tipo — 50 produtos com detalhe
   custam ~25 draw calls em vez de ~600. */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const m4 = new THREE.Matrix4();
const q = new THREE.Quaternion();
const e = new THREE.Euler();

function coloca(geo, [x, y, z], rot = [0, 0, 0]) {
  e.set(...rot);
  q.setFromEuler(e);
  m4.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1));
  return geo.applyMatrix4(m4);
}
export const caixa = (w, h, d, pos, rot) => coloca(new THREE.BoxGeometry(w, h, d), pos, rot);
const caixaR = (w, h, d, r, pos, rot) => coloca(new RoundedBoxGeometry(w, h, d, 2, r), pos, rot);
export const cil = (r, h, pos, rot, seg = 16) => coloca(new THREE.CylinderGeometry(r, r, h, seg), pos, rot);
const esfera = (r, pos) => coloca(new THREE.SphereGeometry(r, 12, 8), pos);
const EIXO_X = [0, 0, Math.PI / 2];

/* Junta as peças por material e mescla. */
/* mergeGeometries exige atributos iguais em todas: RoundedBox vem sem
   índice e o cilindro com índice. Tudo vira não indexado e só com
   posição, normal e uv. */
const ATRIBUTOS = ['position', 'normal', 'uv'];
function normalizar(g) {
  const n = g.index ? g.toNonIndexed() : g;
  for (const nome of Object.keys(n.attributes)) if (!ATRIBUTOS.includes(nome)) n.deleteAttribute(nome);
  n.morphAttributes = {};
  n.clearGroups();
  return n;
}

export function montar(lista) {
  const grupos = {};
  for (const [mat, geo] of lista) (grupos[mat] ||= []).push(geo);
  return Object.fromEntries(Object.entries(grupos).map(([k, gs]) => {
    const geo = mergeGeometries(gs.map(normalizar), false);
    if (!geo) throw new Error(`geometriaDut: falha ao fundir o material "${k}"`);
    return [k, geo];
  }));
}

const trilhoDin = (L) => caixa(L, 7.5, 35, [0, 3.75, 0]);

function dcdc() {
  const pecas = [
    ['aluminio', trilhoDin(110)],
    ['plasticoClaro', caixaR(26, 90, 60, 3, [-25, 7.5 + 45, 0])],
    ['plasticoVerde', caixa(22, 30, 1, [-25, 62, 30.5])],
    ['aluminio', caixaR(50, 22, 30, 2, [30, 7.5 + 11, 0])],
  ];
  for (let i = 0; i < 5; i++) pecas.push(['aluminio', caixa(50, 2, 36, [30, 7.5 + 24 + i * 4, 0])]);
  for (const y of [14, 92]) for (const x of [-31, -19]) pecas.push(['latao', caixa(4, 4, 3, [x, 7.5 + y - 7.5, 30])]);
  return montar(pecas);
}

function ledDriver() {
  const pecas = [
    ['aluminio', caixa(100, 3, 80, [0, 1.5, 0])],
    ['plasticoPreto', caixaR(32, 10, 21, 2, [0, 8, 24])],
  ];
  for (const x of [-30, 0, 30]) {
    pecas.push(['plasticoClaro', cil(10, 1.6, [x, 3.8, -14], [0, 0, 0], 6)]);
    pecas.push(['ledBranco', esfera(4, [x, 6.5, -14])]);
  }
  return montar(pecas);
}

function placa() {
  const pecas = [['pcb', caixa(100, 1.6, 80, [0, 10.8, 0])]];
  for (const [x, z] of [[-44, -34], [44, -34], [-44, 34], [44, 34]]) pecas.push(['latao', cil(3, 10, [x, 5, z])]);
  pecas.push(['plasticoPreto', caixa(14, 2, 14, [-10, 12.6, -5])]);
  pecas.push(['plasticoAzul', caixa(19, 15, 15, [25, 19, 12])]);
  pecas.push(['bornesVerdes', caixa(30, 10, 8, [-25, 16.6, 34])]);
  pecas.push(['plasticoPreto', caixa(20, 8, 5, [20, 15.6, -34])]);
  for (const x of [-35, -25, -15]) pecas.push(['plasticoPreto', cil(4, 10, [x, 16.6, -18])]);
  return montar(pecas);
}

function transmissor() {
  return montar([
    ['plasticoCinza', caixa(20, 20, 36, [-35, 10, 0])],
    ['plasticoCinza', caixa(20, 20, 36, [35, 10, 0])],
    ['inox', cil(13.5, 70, [0, 22, 0], EIXO_X)],
    ['latao', cil(12, 14, [-42, 22, 0], EIXO_X, 6)],
    ['latao', cil(6, 12, [-55, 22, 0], EIXO_X)],
    ['plasticoPreto', caixaR(28, 28, 22, 3, [45, 22, 0])],
  ]);
}

function rele4() {
  const pecas = [['aluminio', trilhoDin(90)]];
  for (const x of [-24, -8, 8, 24]) {
    pecas.push(['plasticoCinza', caixaR(13, 70, 58, 1.5, [x, 7.5 + 35, 0])]);
    pecas.push(['plasticoPreto', caixaR(11, 22, 40, 1.5, [x, 7.5 + 70 + 6, 4])]);
    pecas.push(['ledVerde', caixa(3, 3, 1, [x, 60, 29.2])]);
  }
  return montar(pecas);
}

function condicionador() {
  const pecas = [['aluminio', trilhoDin(70)]];
  for (const x of [-15, 0, 15]) {
    pecas.push(['plasticoCinza', caixaR(12.5, 93, 58, 1.5, [x, 7.5 + 46.5, 0])]);
    pecas.push(['plasticoVerde', caixa(11, 20, 1, [x, 65, 29.2])]);
    pecas.push(['bornesVerdes', caixa(11, 9, 14, [x, 7.5 + 93 - 4, 18])]);
    pecas.push(['bornesVerdes', caixa(11, 9, 14, [x, 12, 18])]);
  }
  return montar(pecas);
}

const FABRICA = { dutDcdc: dcdc, dutLed: ledDriver, dutPlaca: placa, dutTransmissor: transmissor, dutRele: rele4, dutCondicionador: condicionador };

const cache = new Map();
export function geometriaDut(builder) {
  if (!cache.has(builder)) cache.set(builder, FABRICA[builder]());
  return cache.get(builder);
}

/* Placa-suporte de ensaio sob cada produto — é ela que recebe a cor de status. */
let _placa = null;
export function geometriaPlacaSuporte() {
  if (!_placa) _placa = new RoundedBoxGeometry(172, 3, 232, 2, 1.5);
  return _placa;
}
