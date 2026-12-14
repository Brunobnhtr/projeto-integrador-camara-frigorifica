/* O laboratório de ensaios da fábrica, em volta da cabine.

   Medidas em mm (dentro do group com escala 0,001). Referências:
     câmara:  x −600…600, z −425…425, altura 1650
     quadros: QP x 930…1730 e QM x 1750…2750, de z 125 a 425, de y 400 a 1600

   Só cenário: não reage a clique nem a hover (raycast desligado), e nada
   fica no caminho dos presets de câmera (cena/presets.js). As paredes só
   são visíveis por dentro: com a câmera fora da sala, elas não tapam a vista. */

import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Caixa, Cilindro, Rotulo } from '../pecas/primitivas.jsx';

// a sala
const X0 = -3500, X1 = 5500;     // paredes laterais
const Z0 = -1400, Z1 = 6000;     // fundo e frente
const H = 4200;                  // pé-direito
const LX = X1 - X0, LZ = Z1 - Z0, CX = (X0 + X1) / 2, CZ = (Z0 + Z1) / 2;

const mat = (cor, rough = 0.8, metal = 0, extra = {}) =>
  new THREE.MeshStandardMaterial({ color: cor, roughness: rough, metalness: metal, ...extra });
const M = {
  piso: mat('#8b9693', 0.32, 0.05),
  paredeBaixa: mat('#c3cad1', 0.85),
  paredeAlta: mat('#eef1f4', 0.9),
  teto: mat('#5d646c', 0.95),
  rodape: mat('#4a5059', 0.6),
  amarelo: mat('#f2c230', 0.6),
  preto: mat('#1d1f22', 0.7),
  borracha: mat('#202326', 0.95),
  aco: mat('#7d868f', 0.45, 0.7),
  acoAmarelo: mat('#d9a521', 0.55, 0.3),
  galvanizado: mat('#b9c0c6', 0.4, 0.8),
  vermelho: mat('#c92a2a', 0.45, 0.1),
  luz: new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#f4f8ff', emissiveIntensity: 2.2, toneMapped: false }),
  vidro: new THREE.MeshStandardMaterial({ color: '#cfe3f5', emissive: '#bcd8f2', emissiveIntensity: 0.9, roughness: 0.1 }),
  caixilho: mat('#3d4248', 0.5, 0.4),
  madeira: mat('#8a6a48', 0.7),
  tampo: mat('#d6dbe0', 0.5),
  monitor: mat('#15181c', 0.4),
  papelao: mat('#b08a5a', 0.95),
  porta: mat('#6f7b86', 0.6, 0.2),
};
M.paredeBaixa.side = THREE.FrontSide;

/* plano que só aparece pelo lado de dentro da sala */
function Plano({ w, h, mat: m, ...p }) {
  return (
    <mesh {...p} material={m}>
      <planeGeometry args={[w, h]} />
    </mesh>
  );
}

/* uma parede: barrado de 1,2 m, parte de cima clara e rodapé */
function Parede({ comprimento, ...p }) {
  return (
    <group {...p}>
      <Plano w={comprimento} h={1200} mat={M.paredeBaixa} position={[0, 600, 0]} />
      <Plano w={comprimento} h={H - 1200} mat={M.paredeAlta} position={[0, 1200 + (H - 1200) / 2, 0]} />
      <Caixa args={[comprimento, 100, 12]} position={[0, 50, 6]} mat={M.rodape} />
      <Caixa args={[comprimento, 20, 8]} position={[0, 1200, 4]} mat={M.rodape} />
    </group>
  );
}

/* faixa amarela de demarcação no piso */
function Faixa({ de, ate, largura = 70 }) {
  const [x0, z0] = de, [x1, z1] = ate;
  const comp = Math.hypot(x1 - x0, z1 - z0);
  const ang = Math.atan2(z1 - z0, x1 - x0);
  return (
    <mesh position={[(x0 + x1) / 2, 1.5, (z0 + z1) / 2]} rotation={[-Math.PI / 2, 0, -ang]} material={M.amarelo}>
      <planeGeometry args={[comp, largura]} />
    </mesh>
  );
}

function Piso() {
  // área de ensaio demarcada em volta da cabine e uma faixa de passagem
  const a = { x0: -1000, x1: 3150, z0: -800, z1: 1500 };
  return (
    <group>
      <Plano w={LX} h={LZ} mat={M.piso} rotation={[-Math.PI / 2, 0, 0]} position={[CX, 0, CZ]} />
      <Faixa de={[a.x0, a.z0]} ate={[a.x1, a.z0]} />
      <Faixa de={[a.x1, a.z0]} ate={[a.x1, a.z1]} />
      <Faixa de={[a.x1, a.z1]} ate={[a.x0, a.z1]} />
      <Faixa de={[a.x0, a.z1]} ate={[a.x0, a.z0]} />
      <Faixa de={[X0 + 400, 2900]} ate={[X1 - 400, 2900]} largura={90} />
      {/* tapete isolante na frente dos quadros (NR-10) */}
      <Caixa args={[1900, 6, 800]} position={[1840, 3, 900]} mat={M.borracha} />
      <Rotulo texto="TAPETE ISOLANTE · NR-10" largura={420} altura={60} fundo="#202326" cor="#f2c230"
        rotation={[-Math.PI / 2, 0, 0]} position={[1840, 6.5, 1230]} />
    </group>
  );
}

/* luminária linear de LED, pendurada no teto */
function Luminaria({ x, z }) {
  return (
    <group position={[x, H - 350, z]}>
      <Caixa args={[1500, 50, 160]} mat={M.aco} />
      <Caixa args={[1460, 6, 120]} position={[0, -28, 0]} mat={M.luz} />
      {[-650, 650].map(dx => <Cilindro key={dx} r={4} h={320} position={[dx, 185, 0]} mat={M.aco} />)}
    </group>
  );
}

function Teto() {
  return (
    <group>
      <Plano w={LX} h={LZ} mat={M.teto} rotation={[Math.PI / 2, 0, 0]} position={[CX, H, CZ]} />
      {/* vigas metálicas */}
      {[-200, 2400, 5000].map(z => <Caixa key={z} args={[LX, 300, 160]} position={[CX, H - 150, z]} mat={M.aco} />)}
      {[-1500, 1100, 3700].flatMap(x => [500, 3200].map(z => <Luminaria key={`${x}${z}`} x={x} z={z} />))}
    </group>
  );
}

/* coluna de aço (perfil I) */
function Coluna({ x, z }) {
  return (
    <group position={[x, H / 2, z]}>
      <Caixa args={[250, H, 16]} position={[0, 0, -120]} mat={M.acoAmarelo} />
      <Caixa args={[250, H, 16]} position={[0, 0, 120]} mat={M.acoAmarelo} />
      <Caixa args={[12, H, 240]} mat={M.acoAmarelo} />
      {/* faixa zebrada de proteção na base */}
      {[0, 1, 2, 3].map(k => <Caixa key={k} args={[262, 90, 262]} position={[0, -H / 2 + 60 + k * 180, 0]} mat={k % 2 ? M.preto : M.amarelo} />)}
    </group>
  );
}

/* eletrocalha suspensa sobre os quadros, com os eletrodutos descendo */
function Eletrocalha() {
  const y = 2700, z = 270;
  const descidas = [[1330, 1600], [2250, 1600], [-450, 1650]];
  return (
    <group>
      <Caixa args={[4200, 80, 300]} position={[1100, y, z]} mat={M.galvanizado} />
      <Caixa args={[4200, 8, 300]} position={[1100, y - 40, z]} mat={M.aco} />
      {[-800, 400, 1600, 2800].map(x => <Cilindro key={x} r={6} h={H - y} position={[x, (H + y) / 2, z]} mat={M.aco} />)}
      {descidas.map(([x, topo]) => (
        <Cilindro key={x} r={20} h={y - 40 - topo} position={[x, (y - 40 + topo) / 2, z]} mat={M.galvanizado} />
      ))}
      <Rotulo texto="ELETROCALHA · 220 V · DADOS RS-485" largura={700} altura={60} fundo="#ffd43b" cor="#111" position={[1100, y, z + 152]} />
    </group>
  );
}

/* parede do fundo: sinalização, extintor e relógio */
function ParedeFundo() {
  const z = Z0 + 2;
  return (
    <group>
      <Parede comprimento={LX} position={[CX, 0, Z0]} />
      <Rotulo texto={['LABORATÓRIO DE ENSAIOS TÉRMICOS', 'Ensaios & Controle Tech']} largura={2400} altura={340}
        fundo="#1d3557" cor="#ffffff" position={[1100, 3300, z]} />
      <Rotulo texto={['⚠ PERIGO', 'ELETRICIDADE']} largura={520} altura={380} fundo="#ffd43b" cor="#111" position={[3200, 2000, z]} />
      <Rotulo texto={['USO OBRIGATÓRIO', 'DE EPI']} largura={520} altura={380} fundo="#1c7ed6" cor="#ffffff" position={[-1400, 2000, z]} />
      <Rotulo texto={['PROIBIDO', 'OPERAR SEM', 'AUTORIZAÇÃO']} largura={520} altura={380} fundo="#c92a2a" cor="#ffffff" position={[-2200, 2000, z]} />
      {/* extintor no suporte de piso, com a placa acima e a demarcação vermelha */}
      <group position={[-2700, 0, Z0 + 140]}>
        {/* no chão, num suporte de piso: base a 10 cm */}
        <Caixa args={[300, 100, 300]} position={[0, 50, 0]} mat={M.preto} />
        <Cilindro r={90} h={560} position={[0, 380, 0]} mat={M.vermelho} />
        <Cilindro r={30} h={80} position={[0, 700, 0]} mat={M.preto} />
        <Caixa args={[120, 30, 30]} position={[40, 750, 0]} mat={M.preto} />
        <Rotulo texto={['EXTINTOR', 'CO₂']} largura={300} altura={220} fundo="#c92a2a" cor="#fff" position={[0, 1350, -136]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 2, 300]} material={M.vermelho}><planeGeometry args={[700, 700]} /></mesh>
      </group>
      {/* relógio */}
      <group position={[-600, 3300, z + 20]}>
        <Cilindro r={190} h={30} rotation={[Math.PI / 2, 0, 0]} mat={M.preto} />
        <Cilindro r={170} h={32} rotation={[Math.PI / 2, 0, 0]} mat={M.paredeAlta} />
        <Caixa args={[12, 120, 6]} position={[0, 55, 20]} mat={M.preto} />
        <Caixa args={[100, 10, 6]} position={[45, 0, 20]} mat={M.preto} />
      </group>
    </group>
  );
}

/* parede esquerda com janelas */
function ParedeJanelas() {
  return (
    <group position={[X0, 0, CZ]} rotation={[0, Math.PI / 2, 0]}>
      <Parede comprimento={LZ} />
      {[-2400, 0, 2400].map(dz => (
        <group key={dz} position={[dz, 2300, 4]}>
          <Plano w={1800} h={1300} mat={M.vidro} />
          <Caixa args={[1860, 50, 40]} position={[0, 675, 0]} mat={M.caixilho} />
          <Caixa args={[1860, 50, 40]} position={[0, -675, 0]} mat={M.caixilho} />
          {[-905, 0, 905].map(dx => <Caixa key={dx} args={[50, 1350, 40]} position={[dx, 0, 0]} mat={M.caixilho} />)}
        </group>
      ))}
    </group>
  );
}

/* parede direita com a porta dupla */
function ParedePorta() {
  return (
    <group position={[X1, 0, CZ]} rotation={[0, -Math.PI / 2, 0]}>
      <Parede comprimento={LZ} />
      <group position={[-1200, 0, 6]}>
        <Caixa args={[1800, 2500, 30]} position={[0, 1250, 0]} mat={M.porta} />
        <Caixa args={[20, 2500, 34]} position={[0, 1250, 0]} mat={M.caixilho} />
        {[-500, 500].map(dx => <Plano key={dx} w={400} h={500} mat={M.vidro} position={[dx, 1700, 17]} />)}
        {[-80, 80].map(dx => <Caixa key={dx} args={[20, 300, 40]} position={[dx, 1100, 30]} mat={M.aco} />)}
        <Rotulo texto="SAÍDA" largura={400} altura={140} fundo="#2f9e44" cor="#ffffff" position={[0, 2750, 2]} />
      </group>
    </group>
  );
}

/* estante com caixas dos produtos para ensaio */
function Estante() {
  return (
    <group position={[4700, 0, -900]}>
      {[[-900, -250], [900, -250], [-900, 250], [900, 250]].map(([x, z]) => (
        <Caixa key={`${x}${z}`} args={[50, 2200, 50]} position={[x, 1100, z]} mat={M.acoAmarelo} />
      ))}
      {[300, 900, 1500, 2100].map(y => <Caixa key={y} args={[1850, 30, 550]} position={[0, y, 0]} mat={M.galvanizado} />)}
      {[300, 900, 1500].flatMap((y, i) => [-600, -150, 300, 650].slice(0, 4 - (i % 2)).map((x, k) => (
        <Caixa key={`${y}${x}`} args={[380 - k * 20, 260 + (k % 2) * 60, 400]} position={[x, y + 145 + (k % 2) * 30, 0]} mat={M.papelao} />
      )))}
      <Rotulo texto={['PRODUTOS', 'AGUARDANDO ENSAIO']} largura={600} altura={160} fundo="#ffffff" cor="#1d3557" position={[0, 2350, 280]} />
    </group>
  );
}

export function Ambiente3D() {
  const ref = useRef();
  // cenário: o mouse atravessa (clique e hover ficam para as peças)
  useLayoutEffect(() => {
    ref.current?.traverse(o => { if (o.isMesh) o.raycast = () => {}; });
  });
  const colunas = useMemo(() => [[X0 + 200, Z0 + 200], [X1 - 200, Z0 + 200], [X0 + 200, Z1 - 200], [X1 - 200, Z1 - 200]], []);
  return (
    <group ref={ref}>
      <Piso />
      <Teto />
      <ParedeFundo />
      <ParedeJanelas />
      <ParedePorta />
      <Plano w={LX} h={H} mat={M.paredeAlta} rotation={[0, Math.PI, 0]} position={[CX, H / 2, Z1]} />
      {colunas.map(([x, z]) => <Coluna key={`${x}${z}`} x={x} z={z} />)}
      <Eletrocalha />
      <Estante />
    </group>
  );
}
