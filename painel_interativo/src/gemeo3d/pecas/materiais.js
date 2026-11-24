/* Biblioteca ÚNICA de materiais.

   Todos os componentes reaproveitam estas instâncias: menos programas de
   shader, menos trocas de estado na GPU. Os valores de metalness/roughness
   são os de PBR para cada material real (aço inox escovado, cobre, alumínio
   de aleta, plástico de módulo DIN...). */

import * as THREE from 'three';

const std = (cor, metalness, roughness, extra = {}) =>
  new THREE.MeshStandardMaterial({ color: cor, metalness, roughness, ...extra });

/* Textura de furação (chapa perfurada) gerada em canvas — sem arquivo. */
function texturaFuros({ passo = 16, raio = 5, tam = 256 } = {}) {
  const c = document.createElement('canvas');
  c.width = c.height = tam;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, tam, tam);
  g.fillStyle = '#000';
  for (let y = passo / 2; y < tam; y += passo) {
    const desloc = (Math.round(y / passo) % 2) * passo / 2;
    for (let x = passo / 2 + desloc; x < tam + passo; x += passo) {
      g.beginPath();
      g.arc(x % tam, y, raio, 0, Math.PI * 2);
      g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

let _furos = null;
export function texturaChapaPerfurada() {
  if (!_furos) _furos = texturaFuros();
  return _furos;
}

export const MAT = {
  inox: std('#c3c8cd', 0.85, 0.32),
  inoxInterno: std('#b7bcc1', 0.8, 0.38),
  pintadoRal7035: std('#d9dad4', 0.08, 0.58),
  pintadoEscuro: std('#4a4f55', 0.25, 0.55),
  estrutura: std('#2f3338', 0.4, 0.5),
  poliuretano: std('#e2cf6e', 0.0, 0.92),
  cobre: std('#b8733a', 1.0, 0.33),
  aluminio: std('#d4d9de', 0.9, 0.38),
  aletaAluminio: std('#c9ced3', 0.85, 0.45, { side: THREE.DoubleSide }),
  latao: std('#c4a03a', 1.0, 0.34),
  borracha: std('#18191b', 0.0, 0.92),
  isolanteTubo: std('#111214', 0.0, 0.85),
  plasticoPreto: std('#1e2024', 0.05, 0.55),
  plasticoCinza: std('#8a9097', 0.05, 0.5),
  plasticoClaro: std('#e4e6e8', 0.03, 0.55),
  plasticoAzul: std('#2f5d9e', 0.05, 0.45),
  plasticoVerde: std('#2f8f46', 0.05, 0.5),
  compressor: std('#15181c', 0.35, 0.45),
  pcb: std('#1f6f43', 0.1, 0.55),
  bornesVerdes: std('#3a8f3a', 0.05, 0.5),
  ledBranco: new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff6e0', emissiveIntensity: 2.2, toneMapped: false }),
  ledVerde: new THREE.MeshStandardMaterial({ color: '#2bff6a', emissive: '#22ff66', emissiveIntensity: 1.6, toneMapped: false }),
  ledApagado: std('#6b6f75', 0.0, 0.4),
  vidro: new THREE.MeshPhysicalMaterial({
    color: '#cfe8f2', metalness: 0, roughness: 0.04, transmission: 0, transparent: true,
    opacity: 0.22, depthWrite: false, side: THREE.DoubleSide,
  }),
  vidroTubo: new THREE.MeshStandardMaterial({ color: '#9fd3ff', transparent: true, opacity: 0.45, roughness: 0.1 }),
  resistencia: std('#9aa0a6', 0.8, 0.42),
  chapaPerfurada: null,   // criado sob demanda (precisa de document)
  status: new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 0.2, roughness: 0.5 }),
};

export function matChapaPerfurada(repetir = [8, 8]) {
  const tex = texturaChapaPerfurada().clone();
  tex.needsUpdate = true;
  tex.repeat.set(repetir[0], repetir[1]);
  return new THREE.MeshStandardMaterial({
    color: '#c7ccd1', metalness: 0.85, roughness: 0.35,
    alphaMap: tex, alphaTest: 0.5, side: THREE.DoubleSide,
  });
}

/* Plástico de uma cor qualquer, com cache (uma instância por cor). */
const cacheCor = new Map();
export function plastico(cor, rough = 0.5) {
  const k = `${cor}|${rough}`;
  if (!cacheCor.has(k)) cacheCor.set(k, new THREE.MeshStandardMaterial({ color: cor, metalness: 0.04, roughness: rough }));
  return cacheCor.get(k);
}

/* LED/lâmpada: acesa brilha (sem tone mapping), apagada fica escura. */
const cacheLuz = new Map();
export function matLuz(cor, acesa) {
  const k = `${cor}|${acesa}`;
  if (!cacheLuz.has(k)) {
    cacheLuz.set(k, new THREE.MeshStandardMaterial({
      color: acesa ? cor : new THREE.Color(cor).multiplyScalar(0.35),
      emissive: acesa ? cor : '#000', emissiveIntensity: acesa ? 2.4 : 0, roughness: 0.3, toneMapped: !acesa,
    }));
  }
  return cacheLuz.get(k);
}
export const BRANCO_DIN = plastico('#eef0f2', 0.45);
export const CINZA_DIN = plastico('#c8ccd1', 0.5);

/* Cor de status dos produtos: vem de dados/ (JS puro) para a interface
   não arrastar o three.js. */
export { COR_STATUS } from '../dados/cores_status.js';
