/* O visual da energização (vídeo "A energia acorda a cabine"):

   - cada peça com fio na rede mostra o estado de energia dela
     (lib/energia.js): 'sem' → cinza translúcida; 'espera' → cor normal com
     brilho âmbar pulsando; 'ativa' → cor normal, com um pulso de brilho
     branco no instante em que acorda (o bloom do modo cinema pega);
   - os fios de alimentação acendem quando a energia chega neles, na ordem
     em que ela chega (saltos desde a fonte): a energia "corre" pela rede
     (o desenho é o mesmo da narração: Fiacao3D <FluxoFios>);
   - os 50 produtos escurecem até o disjuntor da posição ligar
     (cena/DutsInstanciados.jsx lê loja.energia).

   Só age com loja.energiaVisual ligado. Troca o material das malhas (e
   guarda o original); ao desligar, devolve tudo como estava. */

import { useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useLoja } from '../estado/loja.js';
import { statusEnergia, estadosComSobreposicao, profundidadeDosFios, pecasEmFalha } from '../lib/energia.js';
import { objetosRegistrados } from '../pecas/registroCena.js';
import { PROGRESSO } from '../lib/narracao/progresso.js';
import { comprimentoDoFio } from '../lib/fiacao_geo.js';

const FANTASMA = new THREE.MeshStandardMaterial({
  color: '#6f7a87', roughness: 0.95, metalness: 0, transparent: true, opacity: 0.26, depthWrite: false,
});
const NOSSOS = new WeakSet([FANTASMA]);      // materiais desta camada (não são "originais")
const ESPERA = new Map();                     // original → cópia com brilho âmbar
const FALHA = new Map();                      // original → cópia com brilho vermelho
const VERMELHO = new THREE.Color('#ff2b2b');
const FLASH = new Map();                      // inst → Map(original → cópia com brilho branco)
const AMBAR = new THREE.Color('#ff9f1a');
const BRANCO = new THREE.Color('#fff3bf');
const FLASH_S = 0.9;
const ATRASO_POR_SALTO_S = 0.03;

let relogio = 0;
let ligado = false;
let reaplicar = false;
let acum = 0;
let status = {};
const FLASHES = new Map();                    // inst → início do pulso (relogio)
const VIVOS = new Set();                      // fios com energia
const ANIM = new Map();                       // fio → { t0, dur }

function esperaDe(orig) {
  if (!orig?.emissive) return orig;
  let c = ESPERA.get(orig);
  if (!c) {
    c = orig.clone();
    c.emissive = AMBAR.clone();
    c.emissiveIntensity = 0.3;
    ESPERA.set(orig, c);
    NOSSOS.add(c);
  }
  return c;
}
function falhaDe(orig) {
  if (!orig?.emissive) return orig;
  let c = FALHA.get(orig);
  if (!c) {
    c = orig.clone();
    c.emissive = VERMELHO.clone();
    c.emissiveIntensity = 0.6;
    FALHA.set(orig, c);
    NOSSOS.add(c);
  }
  return c;
}
function flashDe(orig, inst) {
  if (!orig?.emissive) return orig;
  if (!FLASH.has(inst)) FLASH.set(inst, new Map());
  const m = FLASH.get(inst);
  let c = m.get(orig);
  if (!c) {
    c = orig.clone();
    c.emissive = BRANCO.clone();
    c.emissiveIntensity = 0;
    m.set(orig, c);
    NOSSOS.add(c);
  }
  return c;
}

/* modo: 'sem' | 'espera' | 'ativa' | 'flash' | 'falha' | null (devolve o original) */
function aplicarPeca(obj, inst, modo) {
  const f = modo === 'sem' ? () => FANTASMA : modo === 'espera' ? esperaDe : modo === 'falha' ? falhaDe
    : modo === 'flash' ? o => flashDe(o, inst) : o => o;
  obj.traverse(m => {
    if (!m.isMesh || m.isInstancedMesh) return;
    // material novo vindo do React (ex.: sinaleiro que acendeu): vira o original
    const atual = m.material;
    const nosso = Array.isArray(atual) ? atual.some(x => NOSSOS.has(x)) : NOSSOS.has(atual);
    if (!nosso) m.userData.matOrig = atual;
    const orig = m.userData.matOrig;
    if (orig === undefined) return;
    const novo = Array.isArray(orig) ? orig.map(f) : f(orig);
    if (novo !== m.material) m.material = novo;
    if (modo === null) delete m.userData.matOrig;
  });
}

function aplicarTudo() {
  for (const [inst, obj] of objetosRegistrados()) {
    if (!obj) continue;
    const s = ligado ? status[inst] : undefined;
    if (s === undefined) { if (!ligado) aplicarPeca(obj, inst, null); continue; }
    aplicarPeca(obj, inst, s === 'falha' ? 'falha' : FLASHES.has(inst) ? 'flash' : s);
  }
}

function recalcular() {
  const s = useLoja.getState();
  if (!s.energiaVisual) return;
  const est = estadosComSobreposicao(s.estados, s.video.ativo ? s.video.sobrepor : {});
  const r = statusEnergia(est);
  // em falha (alarme do simulador, produto reprovado ou marcado pelo vídeo): vermelho
  for (const inst of pecasEmFalha(s.foto, s.video.ativo ? s.video.falhas : [])) r.status[inst] = 'falha';
  // peças que acabaram de acordar: pulso de brilho
  for (const [inst, novo] of Object.entries(r.status)) {
    const antes = status[inst];
    if (novo === 'ativa' && antes !== undefined && antes !== 'ativa') FLASHES.set(inst, relogio);
  }
  const mudou = Object.keys(r.status).some(k => r.status[k] !== status[k]);
  status = r.status;
  // fios: os novos acendem na ordem em que a energia chega
  const agora = new Set([...r.fios, ...r.dados]);
  const novos = r.fios.filter(id => !VIVOS.has(id));
  for (const id of [...VIVOS]) if (!agora.has(id)) { VIVOS.delete(id); ANIM.delete(id); PROGRESSO.delete(id); }
  if (novos.length) {
    const prof = profundidadeDosFios(est, novos);
    const dmin = Math.min(...novos.map(id => prof[id]));
    for (const id of novos) {
      VIVOS.add(id);
      PROGRESSO.set(id, 0);
      const dur = Math.min(1.2, Math.max(0.25, comprimentoDoFio(id) / 1100));
      ANIM.set(id, { t0: relogio + Math.min(4, (prof[id] - dmin) * ATRASO_POR_SALTO_S), dur });
    }
  }
  // dados: começam a correr quando as duas pontas funcionam
  for (const id of r.dados) {
    if (VIVOS.has(id)) continue;
    novos.push(id);
    VIVOS.add(id);
    PROGRESSO.set(id, 0);
    ANIM.set(id, { t0: relogio, dur: 0.6 });
  }
  if (mudou) { reaplicar = true; useLoja.setState({ energia: { ...status } }); }
  if (novos.length || VIVOS.size !== agora.size || s.fiosVivos === '') useLoja.setState({ fiosVivos: [...VIVOS].join(',') });
}

function desligar() {
  ligado = false;
  aplicarTudo();
  for (const id of VIVOS) PROGRESSO.delete(id);
  VIVOS.clear();
  ANIM.clear();
  FLASHES.clear();
  status = {};
  useLoja.setState({ energia: null, fiosVivos: '' });
}

export function Energia3D() {
  useEffect(() => useLoja.subscribe((s, a) => {
    if (s.energiaVisual && !a.energiaVisual) { ligado = true; status = {}; reaplicar = true; recalcular(); return; }
    if (!s.energiaVisual && a.energiaVisual) { desligar(); return; }
    if (s.energiaVisual && (s.estados !== a.estados || s.video.sobrepor !== a.video.sobrepor
      || s.video.falhas !== a.video.falhas)) recalcular();
  }), []);

  useFrame((st, dt) => {
    if (!ligado) return;
    relogio += dt;
    // âmbar pulsando nas peças que esperam a ordem
    const k = 0.1 + 0.07 * Math.sin(relogio * 4.2);
    for (const c of ESPERA.values()) c.emissiveIntensity = k;
    // vermelho piscando nas peças em falha
    const kf = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(relogio * 7));
    for (const c of FALHA.values()) c.emissiveIntensity = kf;
    // pulso branco de quem acabou de acordar
    for (const [inst, t0] of FLASHES) {
      const p = (relogio - t0) / FLASH_S;
      if (p >= 1) { FLASHES.delete(inst); reaplicar = true; continue; }
      const i = 2.6 * (1 - p) * (1 - p);
      for (const c of FLASH.get(inst)?.values() ?? []) c.emissiveIntensity = i;
    }
    // energia correndo pelos fios novos
    for (const [id, a] of ANIM) {
      const p = Math.min(1, Math.max(0, (relogio - a.t0) / a.dur));
      PROGRESSO.set(id, p);
      if (p >= 1) ANIM.delete(id);
    }
    // materiais: quando algo mudou, e a cada 0,3 s (o React pode ter trocado algum)
    acum += dt;
    if (reaplicar || acum > 0.3) { aplicarTudo(); reaplicar = false; acum = 0; }
  });
  return null;
}
