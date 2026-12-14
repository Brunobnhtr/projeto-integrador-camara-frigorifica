/* Os fios na cena.

   <FiosDoReferencial frame="placa:QP" /> desenha os trechos daquele
   referencial e deve ficar DENTRO do grupo dele (placa, porta ou mundo):
   assim os fios da porta giram junto com a porta. O laço da dobradiça é
   recalculado pelo ângulo da porta (<LacoDobradica>).

   Desempenho: uma malha por cor por referencial (mergeGeometries); o
   clique acha o fio pelo índice do triângulo. Os fios que a narração
   percorre ganham uma segunda malha, com brilho correndo (<FluxoFios>). */

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FIOS, FIO_POR_ID, COR_POT } from '../dados/rede.js';
import { GEO_FIOS, comprimento, pontasDoLaco } from '../lib/fiacao_geo.js';
import { placaParaQuadro } from '../dados/painel.js';
import { useLoja } from '../estado/loja.js';
import { registrarReferencial } from '../pecas/registroCena.js';
import { PROGRESSO } from '../lib/narracao/progresso.js';

/* raio do condutor com a isolação, pela seção (mm²): 0,5 → 0,8 mm · 1,5 → 1,1 mm ·
   2,5 → 1,4 mm. Vale também para os que seguem "por cabo" até a câmara: cada
   condutor é desenhado com a sua espessura real (antes, 6 mm cada um, e a
   régua de bornes virava uma massa de tubos grossos). */
const raioDe = f => 0.65 + (f.secao ?? 0.75) * 0.3;

function curva(pontos) {
  const c = new THREE.CurvePath();
  for (let i = 1; i < pontos.length; i++) {
    const a = new THREE.Vector3(...pontos[i - 1]);
    const b = new THREE.Vector3(...pontos[i]);
    if (a.distanceToSquared(b) > 0.01) c.add(new THREE.LineCurve3(a, b));
  }
  return c.curves.length ? c : null;
}

function tubo(pontos, r) {
  const c = curva(pontos);
  if (!c) return null;
  const seg = Math.min(220, Math.max(6, Math.round(comprimento(pontos) / 9)));
  return new THREE.TubeGeometry(c, seg, r, 5, false);
}

/* trechos de cada fio por referencial; cabos repetidos viram um só */
const POR_FRAME = (() => {
  const m = new Map();
  const cabosVistos = new Set();
  for (const f of FIOS) {
    GEO_FIOS[f.id].forEach((t, i) => {
      if (!t.pontos.length) return;
      if (t.frame === 'mundo' && f.via === 'cabo') {
        const chave = `${f.circuito}|${i}`;
        if (cabosVistos.has(chave)) return;
        cabosVistos.add(chave);
      }
      if (!m.has(t.frame)) m.set(t.frame, []);
      m.get(t.frame).push({ fio: f, pontos: t.pontos, indice: i });
    });
  }
  return m;
})();

const MAT_FIO = new Map();
function matFio(cor) {
  if (!MAT_FIO.has(cor)) MAT_FIO.set(cor, new THREE.MeshStandardMaterial({ color: cor, roughness: 0.55, metalness: 0.05 }));
  return MAT_FIO.get(cor);
}
const COR_CABO = '#3d4248';

export function FiosDoReferencial({ frame }) {
  const visivel = useLoja(s => s.camadas.fiacao);
  const grupo = useRef();
  useEffect(() => registrarReferencial(frame, grupo.current), [frame]);
  const malhas = useMemo(() => {
    const porCor = new Map();
    for (const t of POR_FRAME.get(frame) ?? []) {
      const cor = t.fio.via === 'cabo' && frame === 'mundo' ? COR_CABO : COR_POT[t.fio.pot];
      const g = tubo(t.pontos, raioDe(t.fio));
      if (!g) continue;
      if (!porCor.has(cor)) porCor.set(cor, { geos: [], ids: [] });
      porCor.get(cor).geos.push(g);
      porCor.get(cor).ids.push(t.fio.id);
    }
    return [...porCor.entries()].map(([cor, { geos, ids }]) => {
      const faixas = [];
      let acc = 0;
      geos.forEach((g, i) => { acc += g.index.count / 3; faixas.push([acc, ids[i]]); });
      return { cor, geo: mergeGeometries(geos, false), faixas };
    });
  }, [frame]);

  const clicar = (e, faixas) => {
    e.stopPropagation();
    const f = faixas.find(([fim]) => e.faceIndex < fim);
    if (f) useLoja.getState().selecionar({ tipo: 'fio', id: f[1] });
  };
  return (
    <group ref={grupo} visible={visivel}>
      {malhas.map(m => (
        <mesh key={m.cor} geometry={m.geo} material={matFio(m.cor)} onClick={e => clicar(e, m.faixas)} />
      ))}
      <FluxoFios frame={frame} />
      <DestaqueFio frame={frame} />
    </group>
  );
}

// ───────────────────── brilho da energia correndo ─────────────────────
const VERT = `
  varying float vX;
  void main() { vX = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAG = `
  uniform float uProg; uniform float uIni; uniform float uFim; uniform vec3 uCor; uniform float uTempo;
  uniform float uPacote; uniform float uComp;
  varying float vX;
  void main() {
    float local = clamp((uProg - uIni) / max(1e-4, uFim - uIni), 0.0, 1.0);
    if (vX > local || local <= 0.0) discard;
    if (uPacote > 0.5) {
      // dados: pacotes curtos correndo pelo fio (um a cada ~60 mm), o resto escuro
      float s = fract(vX * uComp / 60.0 - uTempo * 2.2);
      float pacote = smoothstep(0.0, 0.08, s) * (1.0 - smoothstep(0.16, 0.26, s));
      if (pacote < 0.05) { gl_FragColor = vec4(uCor * 0.25, 1.0); return; }
      gl_FragColor = vec4(mix(uCor * 0.25, vec3(1.0) * 2.6, pacote), 1.0);
      return;
    }
    float cabeca = smoothstep(local - 0.06, local, vX) * step(local, 0.999);
    float pulso = 0.75 + 0.25 * sin(vX * 60.0 - uTempo * 8.0);
    vec3 c = mix(uCor * 1.8 * pulso, vec3(1.0, 0.97, 0.75) * 3.0, cabeca);
    gl_FragColor = vec4(c, 1.0);
  }`;
const PACOTE = new Set(['DADOS', 'RS485']);

/* comprimento acumulado de cada trecho de um fio (o laço conta 300 mm) */
const FRACOES = Object.fromEntries(FIOS.map(f => {
  const ls = GEO_FIOS[f.id].map(t => (t.pontos.length ? comprimento(t.pontos) : 300));
  const tot = ls.reduce((a, b) => a + b, 0) || 1;
  let acc = 0;
  return [f.id, ls.map(l => { const ini = acc / tot; acc += l; return [ini, acc / tot]; })];
}));

// âmbar = 220 V, azul = 24 V, verde = 5 V (a mesma legenda do vídeo da energização)
const corFluxo = pot => new THREE.Color({ L: '#ff9f1a', N: '#4dabf7', '24V': '#4c6ef5', SIG: '#748ffc', '0V': '#adb5bd',
  AN: '#b197fc', '5V': '#69db7c', GND: '#868e96', CMD: '#ffd43b', DADOS: '#66d9e8', RS485: '#66d9e8' }[pot] ?? '#ffd43b');

function TrechoFluxo({ fio, indice, pontos }) {
  const ref = useRef();
  const geo = useMemo(() => tubo(pontos, raioDe(fio) * 1.6 + 0.6), [pontos, fio]);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, toneMapped: false,
    uniforms: {
      uProg: { value: 0 }, uIni: { value: FRACOES[fio.id][indice][0] }, uFim: { value: FRACOES[fio.id][indice][1] },
      uCor: { value: corFluxo(fio.pot) }, uTempo: { value: 0 },
      uPacote: { value: PACOTE.has(fio.pot) ? 1 : 0 }, uComp: { value: Math.max(1, comprimento(pontos)) },
    },
  }), [fio, indice, pontos]);
  useFrame((estado, dt) => {
    const p = PROGRESSO.get(fio.id) ?? 0;
    const u = ref.current?.material.uniforms;
    if (!u) return;
    u.uProg.value = p;
    u.uTempo.value += dt;
    if (p > 0) estado.invalidate();
  });
  if (!geo) return null;
  return <mesh ref={ref} geometry={geo} material={mat} />;
}

function FluxoFios({ frame }) {
  // narração das manobras ou vídeo da energização (cena/Energia3D.jsx)
  const ids = useLoja(s => (s.narracao.ativa ? Object.keys(s.narracao.fios).join(',') : s.fiosVivos));
  const lista = useMemo(() => (ids ? ids.split(',') : []).flatMap(id => {
    const f = FIO_POR_ID[id];
    return GEO_FIOS[id].map((t, i) => ({ fio: f, indice: i, pontos: t.pontos, frame: t.frame }))
      .filter(t => t.frame === frame && t.pontos.length);
  }), [ids, frame]);
  return lista.map(t => <TrechoFluxo key={`${t.fio.id}-${t.indice}`} {...t} />);
}

/* fio selecionado: contorno claro por cima */
function DestaqueFio({ frame }) {
  const id = useLoja(s => (s.selecionado?.tipo === 'fio' ? s.selecionado.id : null));
  const geos = useMemo(() => (id ? GEO_FIOS[id].filter(t => t.frame === frame && t.pontos.length)
    .map(t => tubo(t.pontos, raioDe(FIO_POR_ID[id]) + 1.4)).filter(Boolean) : []), [id, frame]);
  return geos.map((g, i) => (
    <mesh key={i} geometry={g}>
      <meshBasicMaterial color="#f59f00" transparent opacity={0.55} depthWrite={false} />
    </mesh>
  ));
}

// ───────────────────── laço da dobradiça ─────────────────────
/* Chicote que atravessa a dobradiça: liga o ponto da porta (que gira) ao
   ponto da placa (fixo). Fica no referencial do QUADRO. */
export function LacoDobradica({ q, anguloRef }) {
  const malha = useRef();
  const fluxo = useRef();
  const lp = useMemo(() => pontasDoLaco(q), [q]);
  const fixo = useMemo(() => new THREE.Vector3(...placaParaQuadro(q, lp.placa)), [q, lp]);
  const ultimo = useRef(null);
  // geometria inicial (o <Bvh> não aceita malha vazia); o useFrame troca pela real
  const inicial = useMemo(() => [
    new THREE.TubeGeometry(new THREE.LineCurve3(fixo, fixo.clone().add(new THREE.Vector3(0, 1, 0))), 2, 4, 6, false),
    new THREE.TubeGeometry(new THREE.LineCurve3(fixo, fixo.clone().add(new THREE.Vector3(0, 1, 0))), 2, 5, 6, false),
  ], [fixo]);
  const sx = q.porta.dobradica === 'esquerda' ? -1 : 1;
  const ativo = useLoja(s => s.narracao.ativa && Object.keys(s.narracao.fios).some(id => {
    const f = FIO_POR_ID[id];
    return f.via === 'porta' && f.de.split(':')[0] !== 'XI-01' && GEO_FIOS[id].some(t => t.frame === `laco:${q.id}`);
  }));
  const invalidate = useThree(s => s.invalidate);
  useEffect(() => { invalidate(); }, [ativo, invalidate]);
  // a cada render o React devolve a geometria inicial: força recalcular o laço
  useLayoutEffect(() => { ultimo.current = null; });
  useFrame(() => {
    const ang = anguloRef.current ?? 0;
    if (ultimo.current !== null && Math.abs(ultimo.current - ang) < 1e-4) return;
    ultimo.current = ang;
    const G = q.gabinete;
    // porta → quadro: pivô em (sx·w/2, 0, p), folha deslocada (−sx·w/2, h/2, 0)
    const local = new THREE.Vector3(-sx * G.w / 2 + lp.porta[0], G.h / 2 + lp.porta[1], lp.porta[2]);
    local.applyAxisAngle(new THREE.Vector3(0, 1, 0), ang);
    const naPorta = local.add(new THREE.Vector3(sx * G.w / 2, 0, G.p));
    const meio = naPorta.clone().lerp(fixo, 0.5).add(new THREE.Vector3(sx * 25, -60, 10));
    const c = new THREE.CatmullRomCurve3([naPorta, meio, fixo]);
    const g = new THREE.TubeGeometry(c, 24, 4, 8, false);   // chicote da porta, Ø 8 mm
    const troca = (m, nova) => { if (!m) return; if (!inicial.includes(m.geometry)) m.geometry.dispose(); m.geometry = nova; };
    troca(malha.current, g);
    troca(fluxo.current, new THREE.TubeGeometry(c, 24, 5, 8, false));
  });
  return (
    <group>
      <mesh ref={malha} geometry={inicial[0]}><meshStandardMaterial color="#2b2f35" roughness={0.7} /></mesh>
      <mesh ref={fluxo} geometry={inicial[1]} visible={ativo}><meshBasicMaterial color="#ffd43b" transparent opacity={0.5} toneMapped={false} /></mesh>
    </group>
  );
}
