/* Construtores procedurais — aquecimento, ventilação, sensores e
   acessórios da câmara. */

import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { MAT } from '../materiais.js';
import { Caixa, Cilindro, Tubo, Aletas, Parafuso, Rotulo } from '../primitivas.jsx';
import { Helice } from './frio.jsx';
import { useLoja } from '../../estado/loja.js';

const ceramica = new THREE.MeshStandardMaterial({ color: '#f1efe8', metalness: 0, roughness: 0.6 });
const amareloSeg = new THREE.MeshStandardMaterial({ color: '#f2c200', metalness: 0.05, roughness: 0.5 });
const difusorLed = new THREE.MeshStandardMaterial({ color: '#f8f9fa', emissive: '#fff4d6', emissiveIntensity: 0, roughness: 0.3 });

/* Resistência aletada em U: dois tubos inox com aleta espiral. A cor do tubo
   acompanha a potência aplicada (vermelho-escuro quando aquecendo forte). */
export function ResistenciaAletada({ peca }) {
  const L = peca?.modelo?.params?.comprimento ?? 700;
  const mat = useMemo(() => MAT.resistencia.clone(), []);
  useFrame(() => {
    const d = useLoja.getState().foto?.aquecDuty ?? 0;
    mat.emissive.setRGB(0.55 * d, 0.08 * d, 0);
  });
  return (
    <group>
      {[-15, 15].map(y => (
        <group key={y} position={[0, y, 0]}>
          <Cilindro r={4} h={L} rotation={[0, 0, Math.PI / 2]} mat={mat} />
          <Aletas n={Math.round(L / 6)} passo={6} tam={[0.6, 22, 22]} eixo="x" mat={mat} />
        </group>
      ))}
      <mesh material={mat} position={[L / 2, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <torusGeometry args={[15, 4, 8, 16, Math.PI]} />
      </mesh>
      {/* cabeças cerâmicas com os terminais */}
      {[-15, 15].map(y => (
        <group key={`c${y}`} position={[-L / 2 - 14, y, 0]}>
          <Cilindro r={7} h={22} rotation={[0, 0, Math.PI / 2]} mat={ceramica} />
          <Cilindro r={1.6} h={14} rotation={[0, 0, Math.PI / 2]} position={[-16, 0, 0]} mat={MAT.latao} />
        </group>
      ))}
      <Caixa args={[6, 70, 40]} position={[-L / 2 - 2, 0, 0]} mat={MAT.inox} />
    </group>
  );
}

/* Ventilador axial EC com grade e motor, soprando para +Z. */
export function VentiladorEC({ peca }) {
  const D = peca?.modelo?.params?.diametro ?? 200;
  const rotor = useRef();
  useFrame((_, dt) => {
    const rpm = useLoja.getState().foto?.ventilador.rpm ?? 0;
    if (rotor.current) rotor.current.rotation.z -= dt * (rpm / 60) * Math.PI * 2 * 0.25;
  });
  const placa = useMemo(() => {
    const s = new THREE.Shape();
    const a = D * 0.6;
    s.moveTo(-a, -a); s.lineTo(a, -a); s.lineTo(a, a); s.lineTo(-a, a); s.lineTo(-a, -a);
    const furo = new THREE.Path();
    furo.absarc(0, 0, D / 2 + 4, 0, Math.PI * 2, true);
    s.holes.push(furo);
    return new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: false, curveSegments: 40 });
  }, [D]);
  return (
    <group>
      <mesh geometry={placa} material={MAT.pintadoEscuro} position={[0, 0, -1.5]} />
      {/* bocal (venturi) */}
      <mesh material={MAT.pintadoEscuro}>
        <cylinderGeometry args={[D / 2 + 4, D / 2 + 12, 40, 48, 1, true]} />
      </mesh>
      {/* grade de proteção: anéis concêntricos + raios */}
      <group position={[0, 0, 26]}>
        {[0.25, 0.5, 0.75, 1].map(f => (
          <mesh key={f} material={MAT.inox}>
            <torusGeometry args={[(D / 2 + 6) * f, 1.2, 6, 40]} />
          </mesh>
        ))}
        {Array.from({ length: 8 }, (_, i) => (
          <Caixa key={i} args={[D + 12, 2, 2]} rotation={[0, 0, (i / 8) * Math.PI]} mat={MAT.inox} />
        ))}
      </group>
      <group position={[0, 0, 6]}>
        <Helice raio={D / 2 - 4} pas={peca?.modelo?.params?.pas ?? 5} refRotor={rotor} mat={MAT.plasticoPreto} inclinacao={0.5} />
      </group>
      {/* motor EC (rotor externo) e caixa de ligação */}
      <Cilindro r={D * 0.2} h={54} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -30]} mat={MAT.plasticoPreto} />
      <Caixa args={[46, 30, 26]} raio={3} position={[D * 0.42, D * 0.42, -24]} mat={MAT.plasticoPreto} />
      <Rotulo texto={['ebm-papst', 'EC · 0–10 V']} largura={52} altura={22} fundo="#1c4a8f" cor="#fff"
        position={[0, 0, -57.5]} rotation={[0, Math.PI, 0]} />
    </group>
  );
}

/* Sensor PT100 com transmissor no cabeçote. Origem na ponta sensível;
   a haste sobe 150 mm até o cabeçote. */
export function SensorPT100({ peca }) {
  const h = peca?.modelo?.params?.haste ?? 150;
  return (
    <group>
      <Cilindro r={3} h={h} position={[0, h / 2, 0]} mat={MAT.inox} />
      <Cilindro r={6} h={14} position={[0, h + 6, 0]} mat={MAT.inox} />
      <Cilindro r={22} h={34} position={[0, h + 28, 0]} mat={MAT.aluminio} />
      <Cilindro r={23} h={6} position={[0, h + 48, 0]} mat={MAT.aluminio} />
      <Cilindro r={7} h={16} rotation={[0, 0, Math.PI / 2]} position={[28, h + 28, 0]} mat={MAT.plasticoPreto} />
      <Rotulo texto={['PT100', '4–20 mA']} largura={30} altura={18} fundo="#fff" cor="#1c3f73"
        position={[0, h + 28, 22.4]} />
    </group>
  );
}

export function ChavePorta() {
  return (
    <group>
      <Caixa args={[31, 90, 30]} raio={3} mat={amareloSeg} />
      <Caixa args={[22, 18, 12]} raio={2} position={[0, 50, 6]} mat={MAT.plasticoPreto} />
      <Rotulo texto={['SCHMERSAL', 'AZ 16']} largura={26} altura={18} fundo="#f2c200" cor="#111" position={[0, 5, 15.2]} />
      {[-30, 30].map(y => <Parafuso key={y} r={2.2} position={[0, y, 15.4]} />)}
    </group>
  );
}

export function LuminariaLed({ peca }) {
  const L = peca?.modelo?.params?.comprimento ?? 500;
  useFrame(() => {
    const f = useLoja.getState().foto;
    difusorLed.emissiveIntensity = f?.portaAberta ? 1.6 : 0.15;
  });
  return (
    <group>
      <Caixa args={[L, 14, 30]} raio={3} position={[0, 0, 0]} mat={MAT.aluminio} />
      <Caixa args={[L - 10, 4, 22]} position={[0, -8, 0]} mat={difusorLed} />
    </group>
  );
}

/* Passa-cabo: luva atravessando a parede (eixo em Y local) + tampão. */
export function PassaCabo() {
  return (
    <group>
      <mesh material={MAT.inox}>
        <cylinderGeometry args={[52, 52, 120, 32, 1, true]} />
      </mesh>
      <Cilindro r={60} h={6} position={[0, 63, 0]} mat={MAT.inox} />
      <Cilindro r={49} h={20} position={[0, 52, 0]} mat={MAT.plasticoCinza} />
      {[[-22, 10], [0, -18], [20, 12], [-6, 26], [24, -14]].map(([x, z], i) => (
        <Cilindro key={i} r={5} h={60} position={[x, 80, z]} mat={MAT.plasticoPreto} />
      ))}
    </group>
  );
}

/* Caixa de interface IP65 com a régua de bornes — a fronteira câmara ↔ painel.
   Origem no centro; profundidade em +Z local (a BOM gira para sair da parede). */
export function CaixaInterface({ peca }) {
  const [w, h, p] = peca?.dims ?? [360, 300, 150];
  return (
    <group>
      <Caixa args={[w, h, p - 20]} raio={6} position={[0, 0, -10]} mat={MAT.pintadoRal7035} />
      <Caixa args={[w + 4, h + 4, 22]} raio={6} position={[0, 0, p / 2 - 11]} mat={MAT.pintadoRal7035} />
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy], i) => (
        <Parafuso key={i} r={4} position={[sx * (w / 2 - 14), sy * (h / 2 - 14), p / 2 + 0.5]} mat={MAT.plasticoCinza} />
      ))}
      <Rotulo texto={['XI-01 · INTERFACE', 'câmara ↔ painel · 105 bornes']} largura={w * 0.7} altura={52}
        fundo="#1d3557" cor="#ffffff" position={[0, h * 0.22, p / 2 + 0.6]} />
      <Rotulo texto="⚠ 230 V~" largura={70} altura={22} fundo="#ffd43b" cor="#111" position={[0, -h * 0.12, p / 2 + 0.6]} />
      {/* prensa-cabos na face de baixo */}
      {[-120, -60, 0, 60, 120].map((x, i) => (
        <group key={i} position={[x, -h / 2 - 8, 0]}>
          <Cilindro r={i === 2 ? 18 : 11} h={16} mat={MAT.plasticoCinza} />
          <Cilindro r={i === 2 ? 12 : 7} h={30} position={[0, -20, 0]} mat={MAT.plasticoPreto} />
        </group>
      ))}
    </group>
  );
}
