/* Os dois quadros na cena — painel de controle (QP) e quadro de medição
   dos produtos (QM): gabinete, placa com os trilhos, porta com os
   dispositivos e as réguas de bornes instanciadas — e a eletrocalha que
   leva os cabos até a caixa de interface da câmara.

   Três referenciais encaixados (dados/painel.js):
     quadro → <group position={q.posicao}>
     placa  → centro da placa, z = 0 na face dos trilhos
     porta  → centro da face externa da porta, girando na dobradiça */

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Edges } from '@react-three/drei';
import { QUADROS, yTrilhos, ALTURA_TRILHO } from '../dados/painel.js';
import { PAINEL_BOM, PAINEL_TRILHOS } from '../dados/painel_bom.js';
import { PECAS } from '../dados/catalogo/index.js';
import { Peca } from '../pecas/Peca.jsx';
import { MAT } from '../pecas/materiais.js';
import { Caixa, Rotulo } from '../pecas/primitivas.jsx';
import { plastico } from '../pecas/materiais.js';
import { caixa, montar } from '../pecas/construtores/duts.js';
import { useLoja } from '../estado/loja.js';
import { emOperacao } from '../estado/modos.js';
import { operar } from '../lib/operacao.js';
import { FiosDoReferencial, LacoDobradica } from './Fiacao3D.jsx';

const ehBorne = l => PECAS[l.peca]?.builder === 'borne';

// ───────────────────── bornes instanciados ─────────────────────
function geoBorne(p) {
  const [w, h, d] = p.dims;
  const lista = [
    ['corpo', caixa(w - 0.3, h, d, [0, 0, d / 2])],
    ['metal', caixa(Math.min(4, w - 1.6), 3.2, 1, [0, h / 2 - 7, d + 0.5])],
    ['metal', caixa(Math.min(4, w - 1.6), 3.2, 1, [0, -h / 2 + 7, d + 0.5])],
    ['marcador', caixa(w - 1, 9, 1, [0, 0, d + 0.5])],
  ];
  if (p.id === 'borne-fusivel-5x20') lista.push(['tampa', caixa(w - 0.6, 30, 12, [0, 4, d + 6])]);
  if (p.id === 'borne-shunt-250') lista.push(['resistor', caixa(3, 14, 3, [0, 12, d + 2])]);
  return montar(lista);
}

const MAT_BORNE = (p, k) => ({
  corpo: plastico(p.modelo.params.cor ?? '#adb5bd'),
  metal: MAT.inox,
  marcador: plastico('#ffffff', 0.6),
  tampa: plastico('#495057'),
  resistor: plastico('#4dabf7', 0.4),
}[k]);

function BornesInstanciados({ linhas }) {
  const grupos = useMemo(() => {
    const porPeca = {};
    for (const l of linhas) (porPeca[l.peca] ||= []).push(l);
    return Object.entries(porPeca).map(([id, ls]) => ({ p: PECAS[id], ls, geos: geoBorne(PECAS[id]) }));
  }, [linhas]);
  const sel = useLoja(s => (s.selecionado?.tipo === 'peca' ? s.selecionado.inst : null));
  const hov = useLoja(s => (s.hover?.tipo === 'peca' ? s.hover.inst : null));
  const loja = useLoja.getState;
  const destaque = inst => {
    const l = linhas.find(x => x.inst === inst);
    if (!l) return null;
    const [w, h, d] = PECAS[l.peca].dims;
    return [l, w, h, d];
  };
  const marca = (inst, cor) => {
    const r = destaque(inst);
    if (!r) return null;
    const [l, w, h, d] = r;
    return (
      <mesh position={[l.pos[0], l.pos[1], d / 2 + 2]}>
        <boxGeometry args={[w + 2, h + 4, d + 6]} />
        <meshBasicMaterial transparent opacity={0.12} color={cor} depthWrite={false} />
        <Edges color={cor} />
      </mesh>
    );
  };
  return (
    <group>
      {grupos.map(({ p, ls, geos }) => Object.entries(geos).map(([k, geo]) => (
        <MalhaBornes key={`${p.id}-${k}`} geo={geo} mat={MAT_BORNE(p, k)} ls={ls}
          onClick={l => { if (!emOperacao()) loja().selecionar({ tipo: 'peca', inst: l.inst }); }}
          onOver={l => loja().passarPor({ tipo: 'peca', inst: l.inst })}
          onOut={() => loja().passarPor(null)} />
      )))}
      {hov && hov !== sel && marca(hov, '#4dabf7')}
      {sel && marca(sel, '#f59f00')}
    </group>
  );
}

function MalhaBornes({ geo, mat, ls, onClick, onOver, onOut }) {
  const ref = useRef();
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    ls.forEach((l, i) => ref.current.setMatrixAt(i, m.makeTranslation(...l.pos)));
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [ls]);
  return (
    <instancedMesh ref={ref} args={[geo, mat, ls.length]}
      onClick={e => { e.stopPropagation(); onClick(ls[e.instanceId]); }}
      onPointerOver={e => { e.stopPropagation(); onOver(ls[e.instanceId]); }}
      onPointerOut={onOut} />
  );
}

/* Identificação das réguas X1–X4 em cima dos bornes de saída. */
function EtiquetasReguas({ q }) {
  const tr = q.trilhos[q.trilhos.length - 1].id;
  const ls0 = PAINEL_TRILHOS[q.id][tr];
  const yT = yTrilhos(q).y[tr];
  const nome = { X1: '220 V', X2: '24 V dig.', X3: '4–20 mA', X4: 'produtos 220 V' };
  const faixas = ['X1', 'X2', 'X3', 'X4'].map(r => {
    const ls = ls0.filter(l => l.inst.includes(`:${r}:`));
    return ls.length ? { r, x0: ls[0].x0, x1: ls[ls.length - 1].x1 } : null;
  }).filter(Boolean);
  return faixas.map(f => (
    <Rotulo key={f.r} texto={`${f.r} · ${nome[f.r]}`} largura={Math.max(24, f.x1 - f.x0 - 2)} altura={9}
      fundo="#1d3557" cor="#fff" position={[(f.x0 + f.x1) / 2, yT + 38, 1]} />
  ));
}

// ───────────────────── porta ─────────────────────
function Porta({ q, anguloRef }) {
  const pivo = useRef();
  const G = q.gabinete;
  const P = q.porta;
  const esq = P.dobradica === 'esquerda';
  const aberta = useLoja(s => s.camadas.portaPainel);
  const invalidate = useThree(s => s.invalidate);
  useEffect(() => { invalidate(); }, [aberta, invalidate]);
  useFrame((estado, dt) => {
    // dobradiça à direita abre com ângulo +; à esquerda, com ângulo −
    const alvo = aberta ? (esq ? -1 : 1) * P.abertaGraus * Math.PI / 180 : 0;
    const r = pivo.current?.rotation;
    if (r && Math.abs(alvo - r.y) > 1e-3) { r.y += (alvo - r.y) * Math.min(1, dt * 4); estado.invalidate(); }
    if (r) anguloRef.current = r.y;
  });
  const linhas = PAINEL_BOM.filter(l => l.quadro === q.id && l.area === 'porta');
  const sx = esq ? -1 : 1;
  // simulação · operação: a folha da porta abre e fecha no clique e, fechada,
  // não deixa alcançar o que está atrás (os disjuntores), como na vida real
  const alvo = { tipo: 'porta', quadro: q.id };
  const eventos = {
    onPointerOver: e => { if (!emOperacao()) return; e.stopPropagation(); useLoja.getState().passarPor(alvo); },
    onPointerOut: () => { if (useLoja.getState().hover?.tipo === 'porta') useLoja.getState().passarPor(null); },
    onClick: e => { if (!emOperacao()) return; e.stopPropagation(); operar(alvo, useLoja.getState()); },
  };
  return (
    <group position={[sx * G.w / 2, 0, G.p]}>
      <group ref={pivo}>
        <group position={[-sx * G.w / 2, G.h / 2, 0]} {...eventos}>
          <Caixa args={[G.w - 4, G.h - 4, P.espessura]} position={[0, 0, -P.espessura / 2]} mat={MAT.pintadoRal7035} raio={3} />
          <Caixa args={[G.w - 60, G.h - 60, 6]} position={[0, 0, -P.espessura - 3]} mat={MAT.pintadoRal7035} />
          <Caixa args={[G.w - 30, 10, 8]} position={[0, G.h / 2 - 20, -P.espessura - 4]} mat={MAT.borracha} />
          <Caixa args={[G.w - 30, 10, 8]} position={[0, -G.h / 2 + 20, -P.espessura - 4]} mat={MAT.borracha} />
          {/* fecho do lado oposto à dobradiça e identificação */}
          <Caixa args={[18, 90, 14]} position={[-sx * (G.w / 2 - 40), 0, 7]} mat={plastico('#2b2f35')} raio={3} />
          <Rotulo texto={q.plaqueta} largura={260} altura={46} fundo="#1d3557" cor="#fff" position={[0, G.h / 2 - 45, 0.6]} />
          <Rotulo texto="⚠ RISCO DE CHOQUE ELÉTRICO" largura={150} altura={18} fundo="#ffd43b" cor="#111"
            position={[0, -260, 0.6]} />
          {linhas.map(l => <Peca key={l.inst} linha={l} />)}
          <FiosDoReferencial frame={`porta:${q.id}`} />
        </group>
      </group>
    </group>
  );
}

function Quadro({ q }) {
  const angulo = useRef(0);
  const { modulos, bornes, doGabinete } = useMemo(() => {
    const linhas = PAINEL_BOM.filter(l => l.quadro === q.id);
    const naPlaca = linhas.filter(l => l.area === 'placa');
    return {
      modulos: naPlaca.filter(l => !ehBorne(l)),
      bornes: naPlaca.filter(ehBorne),
      doGabinete: linhas.filter(l => l.area === 'gabinete' && PECAS[l.peca]?.builder),
    };
  }, [q.id]);
  return (
    <group position={q.posicao}>
      {doGabinete.map(l => <Peca key={l.inst} linha={l} />)}
      <group position={[0, q.gabinete.h / 2, q.placa.z + ALTURA_TRILHO]}>
        {modulos.map(l => <Peca key={l.inst} linha={l} />)}
        <BornesInstanciados linhas={bornes} />
        <EtiquetasReguas q={q} />
        <FiosDoReferencial frame={`placa:${q.id}`} />
      </group>
      <Porta q={q} anguloRef={angulo} />
      <LacoDobradica q={q} anguloRef={angulo} />
    </group>
  );
}

/* Eletrocalha de 100 × 50 entre a caixa de interface da câmara e o topo
   dos dois quadros: é por ela que descem os cabos das réguas XP e XQ. */
function Eletrocalha() {
  const yTopo = QUADROS.QP.posicao[1] + QUADROS.QP.gabinete.h + 60;
  const x0 = 690, x1 = QUADROS.QM.posicao[0];
  const z = 150;
  const mat = MAT.aluminio;
  return (
    <group>
      <Caixa args={[x1 - x0, 4, 100]} position={[(x0 + x1) / 2, yTopo, z]} mat={mat} />
      {[-1, 1].map(s => <Caixa key={s} args={[x1 - x0, 50, 2]} position={[(x0 + x1) / 2, yTopo + 25, z + s * 50]} mat={mat} />)}
      <Caixa args={[100, yTopo - 1280, 50]} position={[x0, (yTopo + 1280) / 2, z]} mat={mat} />
    </group>
  );
}

export function Painel3D() {
  return (
    <group>
      <Quadro q={QUADROS.QP} />
      <Quadro q={QUADROS.QM} />
      <Eletrocalha />
      <FiosDoReferencial frame="mundo" />
    </group>
  );
}
