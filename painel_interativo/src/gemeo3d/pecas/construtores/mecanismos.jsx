/* As peças que se MEXEM, com o mecanismo por dentro.

   Cada uma lê o estado visual da peça (useEstado: o do simulador, ou o que
   a narração está revelando) e anima até a posição certa. No raio-X
   (camada ou foco da narração) o corpo fica translúcido e aparece o que
   acontece dentro:
     disjuntor  — alavanca e contato móvel encostando no fixo
     contator   — bobina acesa, armadura descendo, pontes de contato fechando
                  (as de força e o auxiliar 13-14, o selo)
     relé       — bobina e a lâmina trocando do NF para o NA
     botoeira   — o botão afunda e o bloco de contatos abre ou fecha
     emergência — o cogumelo trava e os dois contatos NF abrem
     SSR        — o semicondutor acende quando conduz */

import { useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Edges } from '@react-three/drei';
import { useShallow } from 'zustand/react/shallow';
import { MAT, plastico, matLuz } from '../materiais.js';
import { Caixa, Cilindro, Rotulo, Parafuso, Aletas } from '../primitivas.jsx';
import { useLoja, useEstado, useRaioX } from '../../estado/loja.js';
import { Bornes, CorpoModular, BaseDin, Plaqueta } from './painel.jsx';
import { Corpo } from '../casca.jsx';
import { useCasca } from '../casca_ctx.js';
import { BRANCO_DIN, CINZA_DIN } from '../materiais.js';

const VIDRO = new THREE.MeshStandardMaterial({ color: '#dfe7f0', transparent: true, opacity: 0.16, depthWrite: false, roughness: 0.2 });
const PRATA = new THREE.MeshStandardMaterial({ color: '#dde2e6', metalness: 0.95, roughness: 0.18 });
const NUCLEO = new THREE.MeshStandardMaterial({ color: '#7d858d', metalness: 0.8, roughness: 0.4 });
const COBRE_ACESO = new THREE.MeshStandardMaterial({ color: '#d9822b', emissive: '#ff8a1f', emissiveIntensity: 1.6, metalness: 0.6, roughness: 0.35, toneMapped: false });
const corpo = (raioX, mat) => (raioX ? VIDRO : mat);

/* Grupo que desliza até a posição/rotação-alvo. */
function Movel({ pos = [0, 0, 0], rot = [0, 0, 0], vel = 9, children }) {
  const ref = useRef();
  useLayoutEffect(() => {
    const g = ref.current;
    if (g && g.userData.iniciado !== true) {
      g.position.set(...pos);
      g.rotation.set(...rot);
      g.userData.iniciado = true;
    }
  });
  useFrame((st, dt) => {
    const g = ref.current;
    if (!g) return;
    const k = Math.min(1, dt * vel);
    let mexeu = false;
    ['x', 'y', 'z'].forEach((e, i) => {
      const dp = pos[i] - g.position[e];
      if (Math.abs(dp) > 0.01) { g.position[e] += dp * k; mexeu = true; } else g.position[e] = pos[i];
      const dr = rot[i] - g.rotation[e];
      if (Math.abs(dr) > 0.001) { g.rotation[e] += dr * k; mexeu = true; } else g.rotation[e] = rot[i];
    });
    if (mexeu) st.invalidate();
  });
  return <group ref={ref}>{children}</group>;
}

/* um polo do disjuntor por dentro: câmara de arco, contato fixo, braço móvel,
   bobina de disparo magnético e bimetal (disparo térmico) */
function PoloDisjuntor({ x, d, fechado }) {
  const z = d * 0.42;
  return (
    <group position={[x, 0, z]}>
      <Aletas n={5} passo={3} tam={[10, 1, 10]} eixo="y" position={[0, 32, 0]} mat={NUCLEO} />
      <Caixa args={[5, 4, 5]} position={[3, 24, 0]} mat={PRATA} />
      <Movel rot={[0, 0, fechado ? 0 : 0.55]}>
        <Caixa args={[3, 24, 3]} position={[0, 12, 0]} mat={MAT.cobre} />
        <Caixa args={[5, 3, 4]} position={[2, 24, 0]} mat={PRATA} />
      </Movel>
      <Cilindro r={4} h={12} position={[0, -18, 0]} mat={MAT.cobre} />
      <Caixa args={[1.2, 18, 6]} position={[6, -6, 0]} mat={plastico('#b08d57', 0.4)} />
    </group>
  );
}

function Alavanca({ w, d, fechado, cor = '#111' }) {
  // com o modelo real, a alavanca é a dele: aqui fica só a tarja de estado, na base
  if (useCasca()) return <Tarja w={w} d={d} fechado={fechado} />;
  return (
    <group position={[0, 2, d + 1]}>
      <Movel rot={[fechado ? -0.38 : 0.5, 0, 0]}>
        <Caixa args={[w - 6, 18, 7]} position={[0, 9, 2]} mat={plastico(cor)} raio={1.5} />
      </Movel>
      <Rotulo texto={fechado ? 'I · ON' : 'O · OFF'} largura={Math.min(w - 4, 26)} altura={6} fundo={fechado ? '#d3f9d8' : '#ffe3e3'}
        cor="#111" position={[0, -22, 0.3]} />
    </group>
  );
}

/* tarja pequena de estado e nome, na base da peça (não tapa a frente do modelo real) */
function Tarja({ w, h = 88, d, fechado, nome, texto }) {
  const t = texto ?? (nome ? `${nome} · ${fechado ? 'ON' : 'OFF'}` : fechado ? 'ON' : 'OFF');
  const fundo = texto ? '#1d3557' : fechado ? '#2f9e44' : '#c92a2a';
  return (
    <Rotulo texto={t} largura={Math.max(18, Math.min(w - 2, 34))} altura={5}
      fundo={fundo} cor="#ffffff" position={[0, -h / 2 - 4, d * 0.55]} />
  );
}

export function DisjuntorDin({ peca, linha }) {
  const [w, h, d] = peca.dims;
  const { polos, alavanca } = peca.modelo.params;
  const e = peca.eletrica;
  const casca = useCasca();
  const est = useEstado(linha.inst);
  const raioX = useRaioX(linha.inst);
  const fechado = est.fechado !== false;
  return (
    <group>
      <CorpoModular w={w} h={h} d={d} mat={corpo(raioX, BRANCO_DIN)} />
      <Corpo>
        {Array.from({ length: polos - 1 }, (_, i) => (
          <Caixa key={i} args={[0.6, h * 0.98, d * 0.98]} position={[-w / 2 + 18 * (i + 1), 0, d / 2]} mat={raioX ? VIDRO : MAT.plasticoCinza} />
        ))}
      </Corpo>
      {casca ? <Tarja w={w} h={h} d={d} fechado={fechado} nome={linha.inst} /> : (
        <>
          <Alavanca w={w} d={d} fechado={fechado} cor={alavanca} />
          <Rotulo texto={[`${e.curva}${e.In}`, e.dc ? 'DC' : linha.inst]} largura={Math.min(w - 4, 30)} altura={13}
            fundo="#ffffff" cor="#111" position={[0, -13, d + 0.2]} />
        </>
      )}
      {raioX && Array.from({ length: polos }, (_, i) => <PoloDisjuntor key={i} x={-w / 2 + 9 + 18 * i} d={d} fechado={fechado} />)}
      <Bornes n={polos} w={w} y={h / 2 - 7} z={d * 0.55} />
      <Bornes n={polos} w={w} y={-h / 2 + 7} z={d * 0.55} />
    </group>
  );
}

export function DrDin({ peca, linha }) {
  const [w, h, d] = peca.dims;
  const est = useEstado(linha.inst);
  const raioX = useRaioX(linha.inst);
  const fechado = est.fechado !== false;
  return (
    <group>
      <CorpoModular w={w} h={h} d={d} mat={corpo(raioX, BRANCO_DIN)} />
      {useCasca() ? <Tarja w={w} h={h} d={d} fechado={fechado} nome={linha.inst} /> : (
        <>
          <Alavanca w={w} d={d} fechado={fechado} />
          <Caixa args={[7, 7, 3]} position={[w / 2 - 7, -6, d + 1.5]} mat={plastico('#fab005')} />
          <Rotulo texto={['DR 30 mA', linha.inst]} largura={w - 6} altura={13} fundo="#ffffff" cor="#111" position={[-3, -14, d + 0.2]} />
        </>
      )}
      {raioX && (
        <group position={[0, -4, d * 0.42]}>
          {/* transformador toroidal: fase e neutro passam por dentro; a diferença induz corrente na bobina de disparo */}
          <mesh rotation={[Math.PI / 2, 0, 0]} material={MAT.cobre}><torusGeometry args={[9, 3, 10, 24]} /></mesh>
          <Caixa args={[2, 30, 2]} position={[-3, 0, 0]} mat={plastico('#1b1b1b')} />
          <Caixa args={[2, 30, 2]} position={[3, 0, 0]} mat={plastico('#4dabf7')} />
          <PoloDisjuntor x={-9} d={0} fechado={fechado} />
          <PoloDisjuntor x={9} d={0} fechado={fechado} />
        </group>
      )}
      <Bornes n={2} w={w} y={h / 2 - 7} z={d * 0.55} />
      <Bornes n={2} w={w} y={-h / 2 + 7} z={d * 0.55} />
    </group>
  );
}

/* seccionadora: corpo DIN com eixo para a manopla da porta */
export function SeccionadoraDin({ peca, linha }) {
  const [w, h, d] = peca.dims;
  const est = useEstado(linha.inst);
  const raioX = useRaioX(linha.inst);
  const fechado = est.fechado !== false;
  return (
    <group>
      <CorpoModular w={w} h={h} d={d} mat={corpo(raioX, plastico('#5c636a'))} />
      {useCasca() ? <Tarja w={w} h={h} d={d} fechado={fechado} nome="Q0" /> : (
        <>
          <Movel rot={[0, 0, fechado ? -Math.PI / 2 : 0]}>
            <Caixa args={[8, 8, 30]} position={[0, 0, d + 12]} mat={MAT.inox} />
          </Movel>
          <Rotulo texto={['Q0', fechado ? 'I' : '0']} largura={22} altura={11} fundo="#fab005" cor="#111" position={[0, -22, d * 0.6 + 0.3]} />
        </>
      )}
      {raioX && [-12, 12].map(x => (
        <group key={x} position={[x, 0, d * 0.4]}>
          <Caixa args={[5, 4, 5]} position={[0, 12, 0]} mat={PRATA} />
          <Caixa args={[5, 4, 5]} position={[0, -12, 0]} mat={PRATA} />
          <Movel rot={[0, 0, fechado ? 0 : Math.PI / 2]}><Caixa args={[3, 26, 3]} mat={MAT.cobre} /></Movel>
        </group>
      ))}
      <Bornes n={2} w={w} y={h / 2 - 7} z={d * 0.55} />
      <Bornes n={2} w={w} y={-h / 2 + 7} z={d * 0.55} />
    </group>
  );
}

export function ContatorDin({ peca, linha }) {
  const [w, h, d] = peca.dims;
  const est = useEstado(linha.inst);
  const raioX = useRaioX(linha.inst);
  const bobina = !!est.bobina;
  const fechado = !!est.fechado;
  return (
    <group>
      <Corpo>
        <Caixa args={[w, h, d * 0.7]} position={[0, 0, d * 0.35]} mat={corpo(raioX, CINZA_DIN)} raio={raioX ? 0 : 2} />
        <Caixa args={[w - 6, h - 16, d * 0.3]} position={[0, 0, d * 0.85]} mat={corpo(raioX, BRANCO_DIN)} raio={raioX ? 0 : 2} />
      </Corpo>
      {/* janela do indicador: o "botão" de teste afunda quando fecha */}
      {useCasca() ? <Tarja w={w} h={h} d={d} fechado={fechado} nome={linha.inst} /> : (
        <>
          <Movel pos={[0, 4, d + (fechado ? -1.5 : 0.8)]}>
            <Caixa args={[10, 6, 2]} mat={fechado ? plastico('#e03131') : plastico('#2f9e44')} />
          </Movel>
          <Rotulo texto={[linha.inst, fechado ? 'FECHADO' : 'aberto']} largura={30} altura={11} fundo="#ffffff" cor="#111" position={[0, -11, d + 0.3]} />
        </>
      )}
      {raioX && (
        <group position={[0, 0, d * 0.42]}>
          {/* núcleo fixo e bobina A1-A2 */}
          <Caixa args={[26, 7, 14]} position={[0, -16, 0]} mat={NUCLEO} />
          <Cilindro r={8} h={12} rotation={[0, 0, 0]} position={[0, -9, 0]} mat={bobina ? COBRE_ACESO : MAT.cobre} />
          {/* contatos fixos (3 de força + auxiliar 13-14) */}
          {[-14, -4.5, 5, 15].map((x, i) => (
            <group key={i}>
              <Caixa args={[3, 2, 5]} position={[x - 3, 14, 0]} mat={PRATA} />
              <Caixa args={[3, 2, 5]} position={[x + 3, 14, 0]} mat={PRATA} />
            </group>
          ))}
          {/* armadura móvel com as pontes de contato: desce até o núcleo quando a bobina puxa */}
          <Movel pos={[0, fechado ? -1 : 5, 0]} vel={14}>
            <Caixa args={[26, 6, 12]} position={[0, -4, 0]} mat={NUCLEO} />
            <Caixa args={[2, 14, 2]} position={[0, 5, 0]} mat={plastico('#495057')} />
            {[-14, -4.5, 5, 15].map((x, i) => (
              <Caixa key={i} args={[9, 1.6, 4]} position={[x, 11.7 + (fechado ? 0 : 0), 0]} mat={i === 3 ? plastico('#fab005') : PRATA} />
            ))}
          </Movel>
          <Rotulo texto={bobina ? 'bobina 24 V' : 'bobina sem tensão'} largura={26} altura={5} fundo={bobina ? '#ffe8cc' : '#f1f3f5'}
            cor="#111" position={[0, -24, 8]} />
        </group>
      )}
      <Bornes n={3} w={w - 8} y={h / 2 - 5} z={d * 0.5} r={2.4} />
      <Bornes n={3} w={w - 8} y={-h / 2 + 5} z={d * 0.5} r={2.4} />
    </group>
  );
}

export function SsrDissipador({ linha }) {
  const est = useEstado(linha.inst);
  const raioX = useRaioX(linha.inst);
  const aq = !!est.conduzindo;
  return (
    <group>
      <Corpo>
        <Caixa args={[52, 100, 8]} position={[0, 0, 4]} mat={MAT.aluminio} />
        <Aletas n={9} passo={6} tam={[1.6, 100, 60]} eixo="x" position={[0, 0, 38]} mat={MAT.aluminio} />
        <Caixa args={[52, 100, 4]} position={[0, 0, 70]} mat={MAT.aluminio} />
        <Caixa args={[45, 62, 30]} position={[0, 0, 87]} mat={corpo(raioX, plastico('#1e2024'))} raio={raioX ? 0 : 1.5} />
      </Corpo>
      {raioX && (
        <group position={[0, 0, 80]}>
          <Caixa args={[14, 14, 3]} mat={aq ? COBRE_ACESO : plastico('#343a40')} />
          <Caixa args={[6, 4, 3]} position={[12, 18, 0]} mat={matLuz('#ff3b30', aq)} />
          <Rotulo texto={aq ? 'triac conduzindo' : 'triac bloqueado'} largura={30} altura={6} fundo="#fff3bf" cor="#111" position={[0, -14, 2]} />
        </group>
      )}
      <Corpo>
        <Caixa args={[40, 20, 1]} position={[0, 0, 102.5]} mat={plastico('#f8f9fa')} />
        <Rotulo texto={['SSR 25 A', '24-380 VAC']} largura={38} altura={18} fundo="#f8f9fa" cor="#111" position={[0, 0, 103.1]} />
      </Corpo>
      <mesh position={[14, -18, 103]} material={matLuz('#ff3b30', aq)}><sphereGeometry args={[1.8, 10, 8]} /></mesh>
      <Corpo>{[[-12, 25], [12, 25], [-12, -25], [12, -25]].map(([x, y], i) => <Parafuso key={i} r={3} position={[x, y, 103]} />)}</Corpo>
    </group>
  );
}

/* módulo de 16 relés: cada um com bobina e lâmina por dentro */
function ReleUm({ on, raioX, destaque }) {
  return (
    <group>
      {raioX ? <Caixa args={[15.5, 19, 15]} position={[0, 0, 7.5]} mat={VIDRO} />
        : <Corpo><Caixa args={[15.5, 19, 15]} position={[0, 0, 7.5]} mat={plastico('#1c64c4', 0.4)} /></Corpo>}
      {raioX && (
        <group position={[0, 0, 7]}>
          <Cilindro r={3.4} h={8} position={[-3, -3, 0]} mat={on ? COBRE_ACESO : MAT.cobre} />
          <Caixa args={[2.5, 2, 4]} position={[4, 7, 0]} mat={PRATA} />
          <Caixa args={[2.5, 2, 4]} position={[4, -7, 0]} mat={PRATA} />
          <group position={[4, 0, 0]}>
            <Movel rot={[0, 0, on ? 0.32 : -0.32]} vel={16}>
              <Caixa args={[1, 12, 3]} position={[0, 0, 0]} mat={MAT.cobre} />
            </Movel>
          </group>
        </group>
      )}
      {destaque && (
        <mesh position={[0, 0, 7.5]}>
          <boxGeometry args={[19, 23, 18]} />
          <meshBasicMaterial color="#f59f00" transparent opacity={0.12} depthWrite={false} />
          <Edges color="#f59f00" />
        </mesh>
      )}
    </group>
  );
}

export function ModuloRele({ linha }) {
  const raioX = useRaioX(linha.inst);
  const sub = useLoja(s => (s.narracao.ativa && s.narracao.foco === linha.inst ? s.narracao.sub : null));
  const K = useLoja(useShallow(s => Array.from({ length: 16 }, (_, i) => {
    const k = `K${i + 1}`;
    const sob = s.narracao.ativa ? s.narracao.sobrepor[k] : null;
    return !!(sob ?? s.estados[k])?.bobina;
  })));
  return (
    <group>
      <Corpo>
        <BaseDin w={185} h={92} alt={7} />
        <Caixa args={[180, 86, 1.6]} position={[0, 0, 9]} mat={plastico('#14181d')} />
      </Corpo>
      {K.map((on, i) => {
        const fila = Math.floor(i / 8), col = i % 8;
        const x = -78 + col * 22.3, y = fila ? -18 : 18;
        return (
          <group key={i} position={[x, y, 10]}>
            <ReleUm on={on} raioX={raioX} destaque={sub === `K${i + 1}`} />
            <Corpo><Caixa args={[15, 9, 9]} position={[0, fila ? -17 : 17, 4.5]} mat={plastico('#1c7ed6')} /></Corpo>
            <mesh position={[0, fila ? 11.5 : -11.5, 1.6]} material={matLuz('#ff3b30', on)}><boxGeometry args={[2, 1.2, 1]} /></mesh>
            <Rotulo texto={`K${i + 1}`} largura={9} altura={4} fundo={null} cor="#ffffff" position={[0, fila ? 14.5 : -14.5, 1.7]} />
          </group>
        );
      })}
      <Rotulo texto={`${linha.inst} · relés de interface`} largura={56} altura={6} fundo={null} cor="#ffffff" position={[0, 0, 10.7]} />
    </group>
  );
}

/* bloco de contato atrás da porta: NA fecha ao apertar, NF abre */
function BlocoContato({ x = 0, tipo, apertado, raioX }) {
  const fechado = tipo === 'NA' ? apertado : !apertado;
  return (
    <group position={[x, 0, -32]}>
      <Caixa args={[26, 24, 26]} mat={raioX ? VIDRO : plastico(tipo === 'NA' ? '#2b8a3e' : '#c92a2a')} />
      {raioX && (
        <group>
          <Caixa args={[3, 3, 3]} position={[-7, 0, -6]} mat={PRATA} />
          <Caixa args={[3, 3, 3]} position={[7, 0, -6]} mat={PRATA} />
          <Movel pos={[0, 0, fechado ? -3.5 : 4]} vel={16}><Caixa args={[20, 2, 2]} mat={PRATA} /></Movel>
          <Rotulo texto={`${tipo} ${fechado ? 'fechado' : 'aberto'}`} largura={22} altura={5} fundo={fechado ? '#d3f9d8' : '#ffe3e3'} cor="#111"
            position={[0, 9, 0]} rotation={[0, Math.PI, 0]} />
        </group>
      )}
    </group>
  );
}

export function Botao({ peca, linha }) {
  const cor = peca.modelo.params.cor;
  const est = useEstado(linha.inst);
  const raioX = useRaioX(linha.inst);
  const apertado = !!est.pressionado;
  const nome = { S1: 'LIGA', S2: 'DESLIGA', S3: 'REARME' }[linha.inst] ?? '';
  return (
    <group>
      <Cilindro r={14} h={20} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -10]} mat={raioX ? VIDRO : plastico('#3d4248')} />
      <BlocoContato tipo={linha.inst === 'S2' ? 'NF' : 'NA'} apertado={apertado} raioX={raioX} />
      <Cilindro r={15} h={4} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 2]} mat={MAT.inox} />
      <Movel pos={[0, 0, apertado ? 2.5 : 5]} vel={18}>
        <Cilindro r={11.5} h={6} rotation={[Math.PI / 2, 0, 0]} mat={plastico(cor, 0.35)} />
      </Movel>
      <Plaqueta texto={nome} />
    </group>
  );
}

export function Emergencia({ linha }) {
  const est = useEstado(linha.inst);
  const raioX = useRaioX(linha.inst);
  const socada = !!est.acionado;
  return (
    <group>
      <Cilindro r={14} h={20} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -10]} mat={raioX ? VIDRO : plastico('#3d4248')} />
      <BlocoContato x={-14} tipo="NF" apertado={socada} raioX={raioX} />
      <BlocoContato x={14} tipo="NF" apertado={socada} raioX={raioX} />
      <Cilindro r={32} h={1.5} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.8]} mat={plastico('#fab005')} />
      <Cilindro r={14} h={14} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 8]} mat={plastico('#c92a2a')} />
      <Movel pos={[0, 0, socada ? 15 : 22]} vel={14}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={plastico('#e03131', 0.35)}><cylinderGeometry args={[20, 20, 10, 32]} /></mesh>
      </Movel>
      <Rotulo texto={socada ? 'TRAVADA' : 'EMERGÊNCIA'} largura={46} altura={8} fundo="#fab005" cor="#111" position={[0, -26, 1.7]} />
    </group>
  );
}

export function Sinaleiro({ peca, linha }) {
  const cor = peca.modelo.params.cor;
  const aceso = !!useEstado(linha.inst).aceso;
  return (
    <group>
      <Cilindro r={14} h={40} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -22]} mat={plastico('#3d4248')} />
      <Cilindro r={15} h={4} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 2]} mat={MAT.inox} />
      <mesh position={[0, 0, 4.5]} rotation={[Math.PI / 2, 0, 0]} material={matLuz(cor, aceso)}>
        <cylinderGeometry args={[11.5, 11.5, 3, 24]} />
      </mesh>
      <Plaqueta texto={linha.funcao.split(' ')[0].toUpperCase()} />
    </group>
  );
}

export function ControladorPorta({ linha }) {
  const est = useEstado(linha.inst);
  const tLim = useLoja(s => s.foto?.leituras?.['TT-LIM']);
  const atuou = est.ligado && !est.rele;
  const txt = !est.ligado ? '' : tLim === undefined ? '----' : tLim.toFixed(1);
  return (
    <group>
      <Corpo>
        <Caixa args={[45, 45, 80]} position={[0, 0, -40]} mat={plastico('#2b2f35')} />
        <Caixa args={[48, 48, 6]} position={[0, 0, 3]} mat={plastico('#111')} raio={1.5} />
      </Corpo>
      <Rotulo texto={txt || ' '} largura={34} altura={14} fundo="#140303" cor={atuou ? '#ffd43b' : '#ff4d4f'} position={[0, 8, 6.2]} />
      <Rotulo texto={!est.ligado ? 'desligado' : atuou ? 'LIM ATUOU' : 'N1040 · LIM'} largura={34} altura={6} fundo={null} cor="#adb5bd" position={[0, -6, 6.2]} />
      <mesh position={[18, 18, 6.3]} material={matLuz('#40c057', !!est.rele)}><boxGeometry args={[3, 2, 1]} /></mesh>
      <Corpo>{[-12, 0, 12].map(x => <Caixa key={x} args={[8, 5, 1.5]} position={[x, -16, 6.4]} mat={plastico('#495057')} />)}</Corpo>
      <Plaqueta texto="LIMITADOR" y={-34} />
    </group>
  );
}

export function MedidorPzem({ linha }) {
  const est = useEstado(linha.inst);
  return (
    <group>
      <Corpo>
        <Caixa args={[48, 75, 6]} position={[0, 0, 3]} mat={plastico('#5c636a')} />
        <Caixa args={[46, 62, 28]} position={[0, 0, 20]} mat={plastico('#e9ecef', 0.45)} raio={2} />
        <Caixa args={[40, 13, 9]} position={[0, 27, 30]} mat={plastico('#1e2024')} />
        {[-13, 0, 13].map(x => <Parafuso key={x} r={2.2} position={[x, 27, 35]} />)}
        <Caixa args={[24, 9, 8]} position={[0, -28, 29]} mat={plastico('#2b8a3e')} />
        {[-6, 6].map(x => <Parafuso key={x} r={1.7} position={[x, -28, 33.5]} />)}
      </Corpo>
      {useCasca() ? <Tarja w={48} h={75} d={35} texto={linha.inst} />
        : <Rotulo texto={['PZEM-016', linha.inst]} largura={36} altura={14} fundo="#ffffff" cor="#1d3557" position={[0, 4, 34.1]} />}
      <mesh position={[-15, -14, 34.2]} material={matLuz('#ffd43b', !!est.ligado)}><boxGeometry args={[2.4, 1.6, 1]} /></mesh>
      <mesh position={[15, -14, 34.2]} material={matLuz('#40c057', !!est.comunicando)}><boxGeometry args={[2.4, 1.6, 1]} /></mesh>
    </group>
  );
}
