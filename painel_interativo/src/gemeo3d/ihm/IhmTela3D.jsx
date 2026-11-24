/* A IHM Nextion no 3D: moldura, corpo atrás da porta e a TELA, que é um
   canvas desenhado por ihm/tela.js. Tocar na tela (clique) vira toque na
   IHM: o uv do clique vira pixel, o pixel vira zona, a zona vira ação. */

import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Caixa, Rotulo } from '../pecas/primitivas.jsx';
import { plastico } from '../pecas/materiais.js';
import { useLoja, useEstado } from '../estado/loja.js';
import { acaoDoOperador } from '../estado/narrador.js';
import { desenharIhm, zonaEm, proximoAjuste, LARGURA, ALTURA } from './tela.js';

export function IhmNextion() {
  const estIhm = useEstado('IHM');
  const estCpu = useEstado('CPU');
  const estEsp = useEstado('ESP');
  const foto = useLoja(s => s.foto);
  const zonas = useRef([]);
  const [pagina, setPagina] = useState('principal');   // 'principal' | 'ajustes'
  const ultimo = useRef(0);
  const mat = useRef();
  const texInicial = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = LARGURA; c.height = ALTURA;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, []);

  // desenha no canvas da textura (pela referência do material) e marca para subir à GPU
  const desenhar = () => {
    const t = mat.current?.map;
    if (!t) return;
    zonas.current = desenharIhm(t.image.getContext('2d'), foto, { IHM: estIhm, CPU: estCpu, ESP: estEsp }, performance.now(), pagina);
    t.needsUpdate = true;
  };
  useEffect(desenhar);
  // durante a partida a barra de carga anda sozinha
  useFrame((st, dt) => {
    if (!estIhm.ligado || estCpu.pronto) return;
    ultimo.current += dt;
    if (ultimo.current > 0.1) { ultimo.current = 0; desenhar(); st.invalidate(); }
  });

  const tocar = e => {
    e.stopPropagation();
    if (!e.uv) return;
    const id = zonaEm(zonas.current, e.uv.x * LARGURA, (1 - e.uv.y) * ALTURA);
    if (!id) return;
    const s = useLoja.getState();
    if (id.startsWith('pagina:')) setPagina(id.slice(7));
    else if (id === 'aj:padrao') s.acao('ajustar', 'padrao');
    else if (id.startsWith('aj:')) {
      const [, campo, sentido] = id.split(':');
      s.acao('ajustar', campo, proximoAjuste(s.foto, campo, sentido));
    }
    else if (id.startsWith('receita:')) s.acao('definirReceita', id.slice(8));
    else if (id === 'iniciar') acaoDoOperador('iniciar');
    else if (id === 'parar') s.acao('parar');
  };

  return (
    <group>
      <Caixa args={[200, 120, 20]} position={[0, 0, -35]} mat={plastico('#2b2f35')} />
      <Caixa args={[210, 130, 6]} position={[0, 0, 3]} mat={plastico('#111')} raio={2} />
      <mesh position={[0, 0, 6.2]} onClick={tocar}>
        <planeGeometry args={[155, 93]} />
        <meshBasicMaterial ref={mat} map={texInicial} toneMapped={false} />
      </mesh>
      <Rotulo texto="NEXTION 7&quot;" largura={36} altura={6} fundo={null} cor="#868e96" position={[0, -58, 6.2]} />
    </group>
  );
}
