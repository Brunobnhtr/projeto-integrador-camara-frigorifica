/* Gabinete de um quadro (sem a porta): pedestal, caixa, placa de montagem,
   canaletas 40 × 60 e os trilhos DIN com a identificação de cada um.
   Referencial do quadro (dados/painel.js); serve aos dois (QP e QM). */

import { useMemo } from 'react';
import * as THREE from 'three';
import { QUADROS, yTrilhos, ALTURA_TRILHO } from '../../dados/painel.js';
import { MAT } from '../materiais.js';
import { Caixa, Rotulo } from '../primitivas.jsx';
import { plastico } from '../materiais.js';
import { useLoja } from '../../estado/loja.js';


const CANALETA_VIDRO = new THREE.MeshStandardMaterial({ color: '#c5ccd3', transparent: true, opacity: 0.22, depthWrite: false });

export function GabinetePainel({ linha }) {
  const q = QUADROS[linha?.quadro ?? 'QP'];
  const G = q.gabinete;
  const PL = q.placa;
  const C = q.canaleta;
  const { y: yT, canaletas } = useMemo(() => yTrilhos(q), [q]);
  const chapa = useMemo(() => new THREE.MeshStandardMaterial({ color: '#b8bfc6', metalness: 0.75, roughness: 0.45 }), []);
  // na narração e no raio-X a canaleta fica translúcida: dá para ver a energia correndo nos fios
  const aberta = useLoja(s => s.narracao.ativa || s.camadas.raioX);
  const canaleta = aberta ? CANALETA_VIDRO : plastico('#8f969d', 0.6);
  const tampa = aberta ? CANALETA_VIDRO : plastico('#a3aab1', 0.55);
  const t = 2;
  return (
    <group>
      {/* pedestal */}
      <group position={[0, -q.pedestal, 0]}>
        <Caixa args={[G.w, 60, G.p]} position={[0, 30, G.p / 2]} mat={MAT.estrutura} />
        <Caixa args={[G.w - 40, q.pedestal - 60, G.p - 40]} position={[0, 60 + (q.pedestal - 60) / 2, G.p / 2]} mat={MAT.pintadoEscuro} />
      </group>
      {/* caixa */}
      <Caixa args={[G.w, G.h, t]} position={[0, G.h / 2, t / 2]} mat={MAT.pintadoRal7035} />
      <Caixa args={[t, G.h, G.p]} position={[-G.w / 2 + t / 2, G.h / 2, G.p / 2]} mat={MAT.pintadoRal7035} />
      <Caixa args={[t, G.h, G.p]} position={[G.w / 2 - t / 2, G.h / 2, G.p / 2]} mat={MAT.pintadoRal7035} />
      <Caixa args={[G.w, t, G.p]} position={[0, G.h - t / 2, G.p / 2]} mat={MAT.pintadoRal7035} />
      <Caixa args={[G.w, t, G.p]} position={[0, t / 2, G.p / 2]} mat={MAT.pintadoRal7035} />
      {/* flange de entrada de cabos no teto e no fundo */}
      <Caixa args={[300, 4, 120]} position={[-150, G.h + 2, G.p / 2]} mat={MAT.pintadoEscuro} />
      <Caixa args={[300, 4, 120]} position={[-150, -2, G.p / 2]} mat={MAT.pintadoEscuro} />

      {/* placa de montagem */}
      <group position={[0, G.h / 2, PL.z]}>
        <Caixa args={[PL.w, PL.h, 2]} position={[0, 0, -1]} mat={chapa} />
        {/* canaletas horizontais (40 × 60) e as duas verticais */}
        {canaletas.map((y, i) => (
          <group key={`h${i}`} position={[0, y, 0]}>
            <Caixa args={[PL.w - 2 * C.w - 20, C.w, C.p - 3]} position={[0, 0, (C.p - 3) / 2]} mat={canaleta} />
            <Caixa args={[PL.w - 2 * C.w - 20, C.w + 2, 3]} position={[0, 0, C.p - 1.5]} mat={tampa} />
          </group>
        ))}
        {[-1, 1].map(s => (
          <group key={s} position={[s * (PL.w / 2 - C.w / 2 - 10), 0, 0]}>
            <Caixa args={[C.w, PL.h - 40, C.p - 3]} position={[0, 0, (C.p - 3) / 2]} mat={canaleta} />
            <Caixa args={[C.w + 2, PL.h - 40, 3]} position={[0, 0, C.p - 1.5]} mat={tampa} />
          </group>
        ))}
        {/* trilhos DIN 35 × 7,5 e a identificação de cada um */}
        {q.trilhos.map((tr, i) => (
          <group key={tr.id}>
            <Caixa args={[q.util.x1 - q.util.x0 + 16, 35, ALTURA_TRILHO]} position={[0, yT[tr.id], ALTURA_TRILHO / 2]} mat={MAT.aluminio} />
            {/* etiqueta na tampa da canaleta logo acima do trilho */}
            <Rotulo texto={`${tr.id} · ${tr.nome}`} largura={250} altura={14} fundo="#fff3bf" cor="#111"
              position={[q.util.x0 + 125, canaletas[i], C.p + 0.3]} />
          </group>
        ))}
      </group>
    </group>
  );
}

