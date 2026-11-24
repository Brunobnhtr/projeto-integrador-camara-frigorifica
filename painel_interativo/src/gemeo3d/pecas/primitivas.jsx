/* Primitivas de modelagem reaproveitadas pelos construtores.

   Tudo em milímetro (a cena aplica a escala 0,001 uma vez só). */

import { useMemo, useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';
import { MAT } from './materiais.js';

export function Caixa({ args, mat = MAT.pintadoRal7035, raio = 0, ...props }) {
  if (raio > 0) {
    return <RoundedBox args={args} radius={raio} smoothness={3} material={mat} {...props} />;
  }
  return (
    <mesh material={mat} {...props}>
      <boxGeometry args={args} />
    </mesh>
  );
}

/* Cilindro com eixo em Y (rotation para outros eixos). */
export function Cilindro({ r, rTopo, h, seg = 24, mat = MAT.inox, ...props }) {
  return (
    <mesh material={mat} {...props}>
      <cylinderGeometry args={[rTopo ?? r, r, h, seg]} />
    </mesh>
  );
}

export function Esfera({ r, mat, ...props }) {
  return (
    <mesh material={mat} {...props}>
      <sphereGeometry args={[r, 20, 14]} />
    </mesh>
  );
}

/* Tubo ao longo de uma curva suave passando pelos pontos (mm). */
export function Tubo({ pontos, raio = 4, mat = MAT.cobre, segmentos, tensao = 0.1 }) {
  const geo = useMemo(() => {
    const curva = new THREE.CatmullRomCurve3(pontos.map(p => new THREE.Vector3(...p)), false, 'catmullrom', tensao);
    const n = segmentos ?? Math.max(24, Math.round(curva.getLength() / 12));
    return new THREE.TubeGeometry(curva, n, raio, 10, false);
  }, [pontos, raio, segmentos, tensao]);
  return <mesh geometry={geo} material={mat} />;
}

/* Parafuso de cabeça cilíndrica com fenda, apontando para +Z. */
export function Parafuso({ r = 2.5, mat = MAT.inox, ...props }) {
  return (
    <group {...props}>
      <mesh material={mat} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[r, r, r * 0.7, 12]} />
      </mesh>
      <mesh material={MAT.plasticoPreto} position={[0, 0, r * 0.36]}>
        <boxGeometry args={[r * 1.6, r * 0.3, 0.2]} />
      </mesh>
    </group>
  );
}

/* Conjunto de aletas finas iguais, instanciadas (1 draw call).
   eixo 'x' | 'y' | 'z' = direção ao longo da qual as aletas se repetem. */
export function Aletas({ n, passo, tam, eixo = 'x', mat = MAT.aletaAluminio, ...props }) {
  const ref = useRef();
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const ini = -((n - 1) * passo) / 2;
    for (let i = 0; i < n; i++) {
      const p = [0, 0, 0];
      p['xyz'.indexOf(eixo)] = ini + i * passo;
      m.makeTranslation(...p);
      ref.current.setMatrixAt(i, m);
    }
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [n, passo, eixo]);
  return (
    <instancedMesh ref={ref} args={[null, mat, n]} {...props}>
      <boxGeometry args={tam} />
    </instancedMesh>
  );
}

/* ── Rótulo: texto desenhado em canvas (offline, sem fonte de CDN) ── */
const cacheRotulos = new Map();
function texturaRotulo(linhas, { fundo, cor, borda, larguraPx, alturaPx }) {
  const chave = JSON.stringify([linhas, fundo, cor, borda, larguraPx, alturaPx]);
  if (cacheRotulos.has(chave)) return cacheRotulos.get(chave);
  const c = document.createElement('canvas');
  c.width = larguraPx; c.height = alturaPx;
  const g = c.getContext('2d');
  if (fundo) { g.fillStyle = fundo; g.fillRect(0, 0, larguraPx, alturaPx); }
  if (borda) { g.strokeStyle = borda; g.lineWidth = 6; g.strokeRect(3, 3, larguraPx - 6, alturaPx - 6); }
  g.fillStyle = cor;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const n = linhas.length;
  const h = alturaPx / (n + 0.3);
  linhas.forEach((ln, i) => {
    const forte = i === 0;
    let tam = Math.floor(h * (forte ? 0.72 : 0.56));
    g.font = `${forte ? 700 : 500} ${tam}px Segoe UI, Arial, sans-serif`;
    while (g.measureText(ln).width > larguraPx * 0.92 && tam > 8) {
      tam -= 2;
      g.font = `${forte ? 700 : 500} ${tam}px Segoe UI, Arial, sans-serif`;
    }
    g.fillText(ln, larguraPx / 2, h * (i + 0.65));
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  cacheRotulos.set(chave, t);
  return t;
}

export function Rotulo({ texto, largura, altura, fundo = '#ffffff', cor = '#111', borda = null, ...props }) {
  const chave = (Array.isArray(texto) ? texto : [texto]).join('|');
  const tex = useMemo(() => texturaRotulo(chave.split('|'), {
    fundo, cor, borda,
    larguraPx: 512, alturaPx: Math.max(64, Math.round(512 * altura / largura)),
  }), [chave, fundo, cor, borda, largura, altura]);
  return (
    <mesh {...props}>
      <planeGeometry args={[largura, altura]} />
      <meshBasicMaterial map={tex} transparent={!fundo} toneMapped={false} />
    </mesh>
  );
}
