/* Construtores procedurais — circuito frigorífico.

   Cada construtor desenha a peça no SEU referencial (mm), com a origem no
   ponto que a BOM usa para posicionar. Quando existir o GLB do fabricante,
   ele substitui o construtor (pecas/Peca.jsx) — o procedural continua como
   reserva enquanto carrega e se o arquivo falhar. */

import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { MAT } from '../materiais.js';
import { Caixa, Cilindro, Tubo, Aletas, Parafuso, Rotulo, Esfera } from '../primitivas.jsx';
import { useLoja } from '../../estado/loja.js';

const pintadoAzul = new THREE.MeshStandardMaterial({ color: '#2c5f93', metalness: 0.3, roughness: 0.45 });
const pintadoCinzaKp = new THREE.MeshStandardMaterial({ color: '#5c6168', metalness: 0.25, roughness: 0.5 });
const vermelhoDial = new THREE.MeshStandardMaterial({ color: '#c92a2a', metalness: 0.1, roughness: 0.5 });

/* Domo de compressor hermético (perfil torneado). */
function domoCompressor() {
  const pts = [[0, 0], [62, 0], [86, 8], [95, 30], [95, 205], [88, 236], [66, 256], [32, 264], [0, 266]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(pts, 40);
}

/* Hélice: n pás inclinadas em volta de um cubo. */
export function Helice({ raio, pas = 5, mat = MAT.plasticoPreto, refRotor, inclinacao = 0.45 }) {
  const pa = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, -raio * 0.08);
    s.quadraticCurveTo(raio * 0.55, -raio * 0.3, raio * 0.98, -raio * 0.12);
    s.quadraticCurveTo(raio * 1.0, raio * 0.18, raio * 0.85, raio * 0.26);
    s.quadraticCurveTo(raio * 0.45, raio * 0.22, 0, raio * 0.1);
    return new THREE.ExtrudeGeometry(s, { depth: 2, bevelEnabled: false });
  }, [raio]);
  return (
    <group ref={refRotor}>
      <mesh material={mat} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[raio * 0.22, raio * 0.22, raio * 0.25, 20]} />
      </mesh>
      {Array.from({ length: pas }, (_, i) => (
        <mesh key={i} geometry={pa} material={mat} rotation={[inclinacao, 0, (i / pas) * Math.PI * 2]} />
      ))}
    </group>
  );
}

export function UnidadeCondensadora() {
  const domo = useMemo(() => domoCompressor(), []);
  const rotor = useRef();
  useFrame((_, dt) => {
    const f = useLoja.getState().foto;
    if (rotor.current && f?.compressor.ligado) rotor.current.rotation.z += dt * 2 * Math.PI * 22;
  });
  return (
    <group>
      {/* base e trilhos */}
      <Caixa args={[600, 8, 400]} position={[0, 14, 0]} mat={MAT.pintadoEscuro} />
      <Caixa args={[600, 10, 30]} position={[0, 5, -170]} mat={MAT.estrutura} />
      <Caixa args={[600, 10, 30]} position={[0, 5, 170]} mat={MAT.estrutura} />

      {/* compressor hermético + coxins */}
      <group position={[-150, 18, -30]}>
        <mesh geometry={domo} material={MAT.compressor} />
        {[[-60, -60], [60, -60], [-60, 60], [60, 60]].map(([x, z], i) => (
          <Cilindro key={i} r={12} h={10} position={[x, 2, z]} mat={MAT.borracha} />
        ))}
        <Caixa args={[70, 60, 46]} position={[0, 130, 108]} raio={4} mat={MAT.plasticoPreto} />
        <Rotulo texto={['EMBRACO', '¾ HP · 220 V']} largura={66} altura={30} fundo="#111" cor="#e9ecef"
          position={[0, 132, 131.5]} />
        <Rotulo texto={['UNIDADE CONDENSADORA', 'R290 · 60 Hz']} largura={110} altura={38} fundo="#f1f3f5" cor="#212529"
          position={[0, 190, 97]} rotation={[0, 0, 0]} />
        {/* passadores de sucção e descarga */}
        <Tubo pontos={[[40, 120, 80], [70, 140, 110], [120, 150, 120]]} raio={6} mat={MAT.cobre} />
        <Tubo pontos={[[-50, 150, 80], [-70, 210, 60], [-40, 280, 0], [200, 300, 60]]} raio={4.5} mat={MAT.cobre} />
      </group>

      {/* condensador aletado (face para +Z) */}
      <group position={[140, 190, 130]}>
        <Aletas n={68} passo={4.2} tam={[0.3, 300, 46]} eixo="x" />
        {[-120, -80, -40, 0, 40, 80, 120].map(y => (
          <Cilindro key={y} r={4.5} h={300} rotation={[0, 0, Math.PI / 2]} position={[0, y, 0]} mat={MAT.cobre} />
        ))}
        <Caixa args={[4, 320, 56]} position={[-148, 0, 0]} mat={MAT.aluminio} />
        <Caixa args={[4, 320, 56]} position={[148, 0, 0]} mat={MAT.aluminio} />
      </group>

      {/* ventilador do condensador atrás da serpentina */}
      <group position={[140, 190, 70]}>
        <mesh material={MAT.pintadoEscuro}>
          <torusGeometry args={[118, 6, 10, 48]} />
        </mesh>
        <Caixa args={[300, 300, 3]} position={[0, 0, -2]} mat={MAT.pintadoEscuro} />
        <group position={[0, 0, -10]}>
          <Helice raio={105} pas={4} refRotor={rotor} />
        </group>
        <Cilindro r={36} h={60} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -50]} mat={MAT.plasticoPreto} />
      </group>

      {/* reservatório de líquido */}
      <Cilindro r={32} h={190} position={[-10, 113, 110]} mat={MAT.pintadoEscuro} />
      <Tubo pontos={[[140, 330, 140], [60, 340, 140], [-10, 220, 110]]} raio={4} mat={MAT.cobre} />
    </group>
  );
}

export function Evaporador() {
  const tubosY = [-110, -66, -22, 22, 66, 110];
  return (
    <group>
      <Aletas n={180} passo={4.3} tam={[0.25, 284, 92]} eixo="x" />
      {tubosY.map((y, i) => (
        <Cilindro key={y} r={5} h={820} rotation={[0, 0, Math.PI / 2]} position={[0, y, i % 2 ? 22 : -22]} mat={MAT.cobre} />
      ))}
      {/* curvas de retorno nas cabeceiras */}
      {[0, 2, 4].map(i => (
        <mesh key={`d${i}`} material={MAT.cobre} position={[410, (tubosY[i] + tubosY[i + 1]) / 2, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[23, 5, 8, 16, Math.PI]} />
        </mesh>
      ))}
      {[1, 3].map(i => (
        <mesh key={`e${i}`} material={MAT.cobre} position={[-410, (tubosY[i] + tubosY[i + 1]) / 2, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <torusGeometry args={[23, 5, 8, 16, Math.PI]} />
        </mesh>
      ))}
      {/* placas laterais galvanizadas */}
      <Caixa args={[3, 300, 100]} position={[-402, 0, 0]} mat={MAT.aluminio} />
      <Caixa args={[3, 300, 100]} position={[402, 0, 0]} mat={MAT.aluminio} />
      <Caixa args={[810, 3, 100]} position={[0, 151, 0]} mat={MAT.aluminio} />
      {/* distribuidor de entrada (lado direito) */}
      <Cilindro r={8} h={40} position={[430, 60, 0]} mat={MAT.latao} />
      {[-20, -10, 0, 10].map((dz, i) => (
        <Tubo key={i} pontos={[[430, 40, 0], [430, 10 - i * 20, dz], [412, -20 - i * 30, dz]]} raio={1.5} mat={MAT.cobre} />
      ))}
      <Rotulo texto={['EVAPORADOR', 'Cu/Al · 1,5 kW']} largura={120} altura={40} fundo="#f1f3f5" cor="#212529"
        position={[-300, 120, 52]} />
    </group>
  );
}

export function ValvulaExpansao() {
  return (
    <group>
      <Caixa args={[32, 44, 32]} raio={3} mat={MAT.latao} />
      <Cilindro r={13} h={22} position={[0, 32, 0]} mat={MAT.latao} />
      <mesh material={MAT.latao} position={[0, -30, 0]}>
        <cylinderGeometry args={[11, 11, 16, 6]} />
      </mesh>
      <Cilindro r={4} h={50} rotation={[0, 0, Math.PI / 2]} position={[-35, 0, 0]} mat={MAT.cobre} />
      <Cilindro r={5} h={40} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 30]} mat={MAT.cobre} />
      {/* capilar até o bulbo */}
      <Tubo pontos={[[0, 44, 0], [20, 80, 0], [60, 90, 20], [90, 60, 30]]} raio={1.2} mat={MAT.cobre} />
      <Cilindro r={7} h={60} rotation={[0, 0, Math.PI / 2]} position={[120, 60, 30]} mat={MAT.cobre} />
    </group>
  );
}

export function FiltroSecador() {
  return (
    <group>
      <Cilindro r={27} h={110} mat={pintadoAzul} />
      <Cilindro r={27} rTopo={9} h={20} position={[0, 65, 0]} mat={pintadoAzul} />
      <Cilindro r={9} rTopo={27} h={20} position={[0, -65, 0]} mat={pintadoAzul} />
      <Cilindro r={5} h={30} position={[0, 88, 0]} mat={MAT.cobre} />
      <Cilindro r={5} h={30} position={[0, -88, 0]} mat={MAT.cobre} />
      <Rotulo texto={['Danfoss', 'DML 032']} largura={36} altura={24} fundo="#e9ecef" cor="#1c3f73"
        position={[0, 0, 27.6]} />
    </group>
  );
}

export function VisorLiquido() {
  return (
    <group>
      <Cilindro r={14} h={60} mat={MAT.latao} />
      <Cilindro r={18} h={12} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 18]} mat={MAT.latao} />
      <Cilindro r={12} h={2} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 25]} mat={MAT.vidroTubo} />
      <Esfera r={4} position={[0, 0, 24]} mat={MAT.ledVerde} />
      <Cilindro r={5} h={30} position={[0, 45, 0]} mat={MAT.cobre} />
      <Cilindro r={5} h={30} position={[0, -45, 0]} mat={MAT.cobre} />
    </group>
  );
}

export function Pressostato({ peca }) {
  const rot = peca?.modelo?.params?.rotulo ?? 'KP';
  return (
    <group>
      <Caixa args={[69, 112, 66]} raio={5} position={[0, 0, 0]} mat={pintadoCinzaKp} />
      <Cilindro r={22} h={14} position={[0, 63, 0]} mat={MAT.plasticoPreto} />
      <Cilindro r={6} h={10} position={[0, 74, 0]} mat={vermelhoDial} />
      <Rotulo texto={['Danfoss', rot]} largura={50} altura={28} fundo="#f1f3f5" cor="#1c3f73"
        position={[0, 18, 33.2]} />
      <Rotulo texto="RESET" largura={30} altura={10} fundo="#c92a2a" cor="#fff" position={[0, -20, 33.2]} />
      {/* prensa-cabo e capilar */}
      <Cilindro r={8} h={14} position={[0, -62, 10]} mat={MAT.plasticoPreto} />
      <Tubo pontos={[[25, -56, -20], [40, -90, -30], [30, -140, -40]]} raio={1.5} mat={MAT.cobre} />
      {[-22, 22].map(x => <Parafuso key={x} r={2.5} position={[x, 44, 33.5]} />)}
    </group>
  );
}

export function Solenoide() {
  return (
    <group>
      <Caixa args={[48, 30, 40]} raio={3} position={[0, -15, 0]} mat={MAT.latao} />
      <Cilindro r={4.5} h={40} rotation={[0, 0, Math.PI / 2]} position={[-40, -15, 0]} mat={MAT.cobre} />
      <Cilindro r={4.5} h={40} rotation={[0, 0, Math.PI / 2]} position={[40, -15, 0]} mat={MAT.cobre} />
      <Cilindro r={9} h={26} position={[0, 12, 0]} mat={MAT.inox} />
      <Caixa args={[44, 44, 44]} raio={4} position={[0, 40, 0]} mat={MAT.plasticoPreto} />
      <Caixa args={[30, 30, 22]} raio={2} position={[0, 46, 32]} mat={MAT.plasticoCinza} />
      <Rotulo texto={['EVR 3', '230 V~']} largura={36} altura={22} fundo="#111" cor="#e9ecef" position={[0, 40, 22.2]} />
    </group>
  );
}

export function BandejaCondensado() {
  return (
    <group>
      <Caixa args={[820, 2, 110]} position={[0, 0, 0]} mat={MAT.inox} />
      <Caixa args={[820, 26, 2]} position={[0, 12, 54]} mat={MAT.inox} />
      <Caixa args={[820, 26, 2]} position={[0, 12, -54]} mat={MAT.inox} />
      <Caixa args={[2, 26, 110]} position={[-409, 12, 0]} mat={MAT.inox} />
      <Caixa args={[2, 26, 110]} position={[409, 12, 0]} mat={MAT.inox} />
      <Cilindro r={10} h={60} position={[300, -30, 0]} mat={MAT.inox} />
    </group>
  );
}
