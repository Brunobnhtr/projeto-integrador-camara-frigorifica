/* Os 50 produtos no rack, instanciados por (tipo, material).

   Clique: o instanceId de cada malha aponta para a lista de DUTs daquele
   tipo. A placa-suporte de cada posição recebe a cor do status (aguardando,
   em ensaio, aprovado, falhou) por instanceColor, atualizada a 4 Hz. */

import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Edges } from '@react-three/drei';
import { DUTS } from '../dados/duts.js';
import { TIPOS_DUT } from '../dados/tipos_dut.js';
import { MAT, COR_STATUS, plastico } from '../pecas/materiais.js';
import { geometriaDut, geometriaPlacaSuporte, caixa, cil, montar } from '../pecas/construtores/duts.js';
import { useLoja } from '../estado/loja.js';
import { emOperacao } from '../estado/modos.js';

const ALTURA_PLACA = 3;
const POR_TIPO = Object.keys(TIPOS_DUT).map(tipo => ({ tipo, lista: DUTS.filter(d => d.tipo === tipo) }));

function matrizes(lista) {
  const m = new THREE.Matrix4();
  return lista.map(d => m.clone().makeTranslation(d.pos[0], d.pos[1] + ALTURA_PLACA, d.pos[2]));
}

/* No vídeo da energização, o produto fica escuro até a energia chegar nele
   e vermelho quando falha (reprovado ou marcado pelo vídeo). */
const ACESO = new THREE.Color('#ffffff');
const APAGADO = new THREE.Color('#2f353c');
const FALHOU = new THREE.Color('#ff4040');
const LETRA = { ativa: 'a', falha: 'f' };
const useEnergiaDuts = () => useLoja(s => (s.energia ? DUTS.map(d => LETRA[s.energia[d.id]] ?? '0').join('') : ''));
const corNaChave = (chave, d) => (!chave || chave[d.indice] === 'a' ? ACESO : chave[d.indice] === 'f' ? FALHOU : APAGADO);

function MalhaInstanciada({ geo, mat, lista, onClick, onOver, onOut }) {
  const ref = useRef();
  const energia = useEnergiaDuts();
  useLayoutEffect(() => {
    matrizes(lista).forEach((mx, i) => ref.current.setMatrixAt(i, mx));
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [lista]);
  useLayoutEffect(() => {
    lista.forEach((d, i) => ref.current.setColorAt(i, corNaChave(energia, d)));
    ref.current.instanceColor.needsUpdate = true;
  }, [lista, energia]);
  return (
    <instancedMesh ref={ref} args={[geo, mat, lista.length]}
      onClick={e => { e.stopPropagation(); onClick(lista[e.instanceId]); }}
      onPointerOver={e => { e.stopPropagation(); onOver(lista[e.instanceId]); }}
      onPointerOut={onOut} />
  );
}

function PlacasStatus({ onClick, onOver, onOut }) {
  const ref = useRef();
  const statusChave = useLoja(s => s.foto?.duts.map(d => d.status[0]).join('') ?? '');
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    DUTS.forEach((d, i) => ref.current.setMatrixAt(i, m.makeTranslation(d.pos[0], d.pos[1] + ALTURA_PLACA / 2, d.pos[2])));
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, []);
  useLayoutEffect(() => {
    const foto = useLoja.getState().foto;
    const c = new THREE.Color();
    DUTS.forEach((d, i) => {
      c.set(COR_STATUS[foto?.duts[i]?.status ?? 'aguardando']);
      ref.current.setColorAt(i, c);
    });
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [statusChave]);
  return (
    <instancedMesh ref={ref} args={[geometriaPlacaSuporte(), MAT.status, DUTS.length]}
      onClick={e => { e.stopPropagation(); onClick(DUTS[e.instanceId]); }}
      onPointerOver={e => { e.stopPropagation(); onOver(DUTS[e.instanceId]); }}
      onPointerOut={onOut} />
  );
}

/* Tomada 2P+T de cada posição, de pé na borda de trás da placa-suporte,
   virada para o produto. 3 materiais → 3 draw calls para as 50. */
function geometriaTomada() {
  const EIXO_Z = [Math.PI / 2, 0, 0];
  return montar([
    ['corpo', caixa(45, 45, 28, [0, 22.5, 0])],
    ['face', caixa(36, 36, 1, [0, 22.5, 14.3])],
    ['furo', cil(2.4, 2, [-9.5, 25, 14.6], EIXO_Z, 10)],
    ['furo', cil(2.4, 2, [9.5, 25, 14.6], EIXO_Z, 10)],
    ['furo', cil(2.4, 2, [0, 14, 14.6], EIXO_Z, 10)],
  ]);
}
const MAT_TOMADA = { corpo: plastico('#f1f3f5', 0.5), face: plastico('#dee2e6', 0.45), furo: MAT.plasticoPreto };

function Tomadas() {
  const geos = useMemo(() => geometriaTomada(), []);
  return Object.entries(geos).map(([k, geo]) => <MalhaTomada key={k} geo={geo} mat={MAT_TOMADA[k]} />);
}

function MalhaTomada({ geo, mat }) {
  const ref = useRef();
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    DUTS.forEach((d, i) => ref.current.setMatrixAt(i, m.makeTranslation(d.pos[0], d.pos[1] + ALTURA_PLACA, d.pos[2] - 101)));
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, []);
  return <instancedMesh ref={ref} args={[geo, mat, DUTS.length]} />;
}

/* Caixa de destaque em volta do produto selecionado ou sob o mouse. */
function Destaque({ id, cor }) {
  const d = DUTS.find(x => x.id === id);
  if (!d) return null;
  const [L, A, P] = TIPOS_DUT[d.tipo].dims;
  return (
    <mesh position={[d.pos[0], d.pos[1] + A / 2 + ALTURA_PLACA, d.pos[2]]}>
      <boxGeometry args={[Math.max(L, 172) + 10, A + 14, Math.max(P, 232) + 10]} />
      <meshBasicMaterial transparent opacity={0.06} color={cor} depthWrite={false} />
      <Edges color={cor} lineWidth={2} />
    </mesh>
  );
}

export function DutsInstanciados() {
  const visivel = useLoja(s => s.camadas.duts);
  const sel = useLoja(s => (s.selecionado?.tipo === 'dut' ? s.selecionado.id : null));
  const hov = useLoja(s => (s.hover?.tipo === 'dut' ? s.hover.id : null));
  const handlers = useMemo(() => ({
    onClick: d => { if (!emOperacao()) useLoja.getState().selecionar({ tipo: 'dut', id: d.id }); },
    onOver: d => useLoja.getState().passarPor({ tipo: 'dut', id: d.id }),
    onOut: () => useLoja.getState().passarPor(null),
  }), []);
  if (!visivel) return null;
  return (
    <group>
      <PlacasStatus {...handlers} />
      <Tomadas />
      {POR_TIPO.map(({ tipo, lista }) =>
        Object.entries(geometriaDut(TIPOS_DUT[tipo].builder)).map(([matKey, geo]) => (
          <MalhaInstanciada key={`${tipo}-${matKey}`} geo={geo} mat={MAT[matKey]} lista={lista} {...handlers} />
        )),
      )}
      {hov && hov !== sel && <Destaque id={hov} cor="#4dabf7" />}
      {sel && <Destaque id={sel} cor="#f59f00" />}
    </group>
  );
}
