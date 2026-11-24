/* Construtores da estrutura: gabinete, porta, rack e defletor do plenum.
   Diferente das outras peças, estes leem a geometria direto de
   dados/camara.js — são a câmara em si. */

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { CAMARA } from '../../dados/camara.js';
import { MAT, matChapaPerfurada } from '../materiais.js';
import { Caixa, Cilindro, Rotulo, Parafuso } from '../primitivas.jsx';
import { useLoja } from '../../estado/loja.js';

const E = CAMARA.parede;
const ext = CAMARA.externa;
const cav = CAMARA.cavidade;
const HM = CAMARA.casaMaquinas.h;

/* Uma parede isolada: núcleo de PU + chapa externa pintada + chapa interna
   inox. As faces de topo da parede ficam no PU — aparecem amarelas
   exatamente quando a parede vizinha é retirada pelo corte. */
function Parede({ centro, tam, externa, interna }) {
  const [w, h, d] = tam;
  const pele = (eixo, sinal, mat) => {
    const t = 1.2;
    const args = [w, h, d];
    const pos = [...centro];
    const i = 'xyz'.indexOf(eixo);
    args[i] = t;
    pos[i] += sinal * (tam[i] / 2 + t / 2 - 0.01);
    return <Caixa args={args} position={pos} mat={mat} />;
  };
  return (
    <group>
      <Caixa args={tam} position={centro} mat={MAT.poliuretano} />
      {externa && pele(externa[0], externa[1], MAT.pintadoRal7035)}
      {interna && pele(interna[0], interna[1], MAT.inoxInterno)}
    </group>
  );
}

export function GabineteCamara() {
  const corte = useLoja(s => s.camadas.corte);
  const cmAberta = useLoja(s => s.camadas.casaMaquinasAberta);
  const zFrente = cav.z1;               // plano da frente das paredes (a porta fica à frente)
  const zTras = -ext.d / 2;
  const prof = zFrente - zTras;
  const zc = (zFrente + zTras) / 2;
  const yc = (HM + ext.h) / 2;
  const hCorpo = ext.h - HM;

  return (
    <group>
      {/* ── corpo isolado ── */}
      <Parede centro={[-ext.w / 2 + E / 2, yc, zc]} tam={[E, hCorpo, prof]} externa={['x', -1]} interna={['x', 1]} />
      {!corte && <Parede centro={[ext.w / 2 - E / 2, yc, zc]} tam={[E, hCorpo, prof]} externa={['x', 1]} interna={['x', -1]} />}
      <Parede centro={[0, yc, zTras + E / 2]} tam={[cav.x1 - cav.x0, hCorpo - 2 * E, E]} externa={['z', -1]} interna={['z', 1]} />
      {!corte && <Parede centro={[0, ext.h - E / 2, zc]} tam={[ext.w, E, prof]} externa={['y', 1]} interna={['y', -1]} />}
      <Parede centro={[0, HM + E / 2, zc]} tam={[ext.w, E, prof]} externa={['y', -1]} interna={['y', 1]} />

      {/* moldura inox da abertura (cobre o PU na frente) */}
      <Caixa args={[E, hCorpo, 3]} position={[-ext.w / 2 + E / 2, yc, zFrente + 1.5]} mat={MAT.inox} />
      {!corte && <Caixa args={[E, hCorpo, 3]} position={[ext.w / 2 - E / 2, yc, zFrente + 1.5]} mat={MAT.inox} />}
      {!corte && <Caixa args={[ext.w, E, 3]} position={[0, ext.h - E / 2, zFrente + 1.5]} mat={MAT.inox} />}
      <Caixa args={[ext.w, E, 3]} position={[0, HM + E / 2, zFrente + 1.5]} mat={MAT.inox} />

      {/* ── casa de máquinas ── */}
      <CasaMaquinasEstrutura aberta={cmAberta} />

      {/* placa de identificação */}
      <Rotulo texto={['CT-650 · Câmara de ensaio térmico', '650 L · −20 a +85 °C · R290 · 220 V']}
        largura={420} altura={60} fundo="#1d3557" cor="#ffffff"
        position={[-ext.w / 2 - 0.8, ext.h - 120, 120]} rotation={[0, -Math.PI / 2, 0]} />
    </group>
  );
}

function CasaMaquinasEstrutura({ aberta }) {
  const w = ext.w, d = ext.d, h = HM;
  const pe = 40;
  const tuboV = (x, z) => <Caixa key={`${x}${z}`} args={[40, h - pe, 40]} position={[x, pe + (h - pe) / 2, z]} mat={MAT.estrutura} />;
  const veneziana = n => Array.from({ length: n }, (_, i) => i);
  return (
    <group>
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => tuboV(sx * (w / 2 - 20), sz * (d / 2 - 20)))}
      <Caixa args={[w, 40, 40]} position={[0, pe + 20, -d / 2 + 20]} mat={MAT.estrutura} />
      <Caixa args={[w, 40, 40]} position={[0, pe + 20, d / 2 - 20]} mat={MAT.estrutura} />
      <Caixa args={[40, 40, d]} position={[-w / 2 + 20, pe + 20, 0]} mat={MAT.estrutura} />
      <Caixa args={[40, 40, d]} position={[w / 2 - 20, pe + 20, 0]} mat={MAT.estrutura} />
      {/* pés niveladores */}
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => (
        <group key={i} position={[sx * (w / 2 - 50), 0, sz * (d / 2 - 50)]}>
          <Cilindro r={30} h={10} position={[0, 5, 0]} mat={MAT.borracha} />
          <Cilindro r={8} h={30} position={[0, 25, 0]} mat={MAT.inox} />
        </group>
      ))}
      {/* painel lateral esquerdo e traseiro com veneziana */}
      <Caixa args={[2, h - pe, d - 80]} position={[-w / 2 + 1, pe + (h - pe) / 2, 0]} mat={MAT.pintadoRal7035} />
      <group position={[0, pe + (h - pe) / 2, -d / 2 + 1]}>
        <Caixa args={[w - 80, h - pe, 2]} mat={MAT.pintadoRal7035} />
        {veneziana(9).map(i => (
          <Caixa key={i} args={[w - 200, 6, 18]} position={[0, -150 + i * 36, 8]} rotation={[0.6, 0, 0]} mat={MAT.pintadoEscuro} />
        ))}
      </group>
      {/* grade frontal removível — a camada "casa de máquinas" tira esta grade */}
      {!aberta && (
        <group position={[0, pe + (h - pe) / 2, d / 2 - 1]}>
          <Caixa args={[w - 80, h - pe, 2]} mat={MAT.pintadoRal7035} />
          {veneziana(9).map(i => (
            <Caixa key={i} args={[w - 200, 6, 18]} position={[0, -150 + i * 36, -8]} rotation={[-0.6, 0, 0]} mat={MAT.pintadoEscuro} />
          ))}
        </group>
      )}
    </group>
  );
}

/* Porta: origem na dobradiça (canto frontal esquerdo, base). Abre para fora
   girando em Y; o ângulo segue o estado da porta no simulador. */
export function PortaCamara() {
  const pivo = useRef();
  const W = ext.w, H = ext.h - HM, P = CAMARA.porta.espessura;
  const vis = CAMARA.porta.visor;
  const vx = W / 2, vy = vis.centroY - HM;
  const x0 = vx - vis.w / 2, x1 = vx + vis.w / 2, y0 = vy - vis.h / 2, y1 = vy + vis.h / 2;
  // no modo "demand" a porta pede os próprios quadros enquanto se mexe
  const aberta = useLoja(s => !!s.foto?.portaAberta);
  const invalidate = useThree(s => s.invalidate);
  useEffect(() => { invalidate(); }, [aberta, invalidate]);
  useFrame((estado, dt) => {
    const alvo = aberta ? -1.75 : 0;
    const r = pivo.current?.rotation;
    if (r && Math.abs(alvo - r.y) > 1e-3) { r.y += (alvo - r.y) * Math.min(1, dt * 3); estado.invalidate(); }
  });
  // a folha da porta em 4 pedaços em volta do visor
  const pedacos = [
    [[0, 0], [W, y0]], [[0, y1], [W, H]], [[0, y0], [x0, y1]], [[x1, y0], [W, y1]],
  ];
  return (
    <group ref={pivo}>
      <group position={[0, 0, -P / 2]}>
        {pedacos.map(([[a, b], [c, d]], i) => (
          <group key={i}>
            <Caixa args={[c - a, d - b, P - 3]} position={[(a + c) / 2, (b + d) / 2, 0]} mat={MAT.poliuretano} />
            <Caixa args={[c - a, d - b, 1.5]} position={[(a + c) / 2, (b + d) / 2, P / 2 - 0.75]} mat={MAT.pintadoRal7035} />
            <Caixa args={[c - a, d - b, 1.5]} position={[(a + c) / 2, (b + d) / 2, -P / 2 + 0.75]} mat={MAT.inoxInterno} />
          </group>
        ))}
        {/* chapa dobrada fechando as 4 bordas: sem ela o miolo de PU aparece */}
        {[[W + 3, 1.5, P, W / 2, -0.75], [W + 3, 1.5, P, W / 2, H + 0.75], [1.5, H, P, -0.75, H / 2], [1.5, H, P, W + 0.75, H / 2]].map(([w, h, d, x, y], i) => (
          <Caixa key={`bd${i}`} args={[w, h, d]} position={[x, y, 0]} mat={MAT.pintadoRal7035} />
        ))}
        {/* visor: moldura + 3 vidros */}
        {[[vis.w + 30, 15, vy + vis.h / 2 + 7.5], [vis.w + 30, 15, vy - vis.h / 2 - 7.5]].map(([w, h, y], i) => (
          <Caixa key={`mh${i}`} args={[w, h, P + 4]} position={[vx, y, 0]} mat={MAT.borracha} />
        ))}
        {[x0 - 7.5, x1 + 7.5].map((x, i) => (
          <Caixa key={`mv${i}`} args={[15, vis.h, P + 4]} position={[x, vy, 0]} mat={MAT.borracha} />
        ))}
        {[-38, 0, 38].map(z => (
          <mesh key={z} material={MAT.vidro} position={[vx, vy, z]}>
            <planeGeometry args={[vis.w, vis.h]} />
          </mesh>
        ))}
        {/* gaxeta de silicone na face interna */}
        {[[W - 40, 12, W / 2, 20], [W - 40, 12, W / 2, H - 20]].map(([w, h, x, y], i) => (
          <Caixa key={`gh${i}`} args={[w, h, 10]} position={[x, y, -P / 2 - 5]} mat={MAT.borracha} />
        ))}
        {[20, W - 20].map((x, i) => (
          <Caixa key={`gv${i}`} args={[12, H - 40, 10]} position={[x, H / 2, -P / 2 - 5]} mat={MAT.borracha} />
        ))}
      </group>
      {/* puxador e dobradiças */}
      <group position={[W - 70, H / 2, 0]}>
        <Caixa args={[40, 120, 30]} raio={6} position={[0, 0, 15]} mat={MAT.inox} />
        <Caixa args={[30, 22, 60]} raio={8} position={[0, 30, 55]} mat={MAT.inox} />
        <Caixa args={[30, 160, 22]} raio={10} position={[0, -40, 80]} mat={MAT.inox} />
      </group>
      {[160, H - 160].map(y => (
        <group key={y} position={[0, y, 6]}>
          <Cilindro r={14} h={110} mat={MAT.inox} />
          <Caixa args={[60, 100, 4]} position={[30, 0, 2]} mat={MAT.inox} />
        </group>
      ))}
      {/* atuador da chave de segurança */}
      <Caixa args={[18, 40, 50]} position={[W + 9, vis.centroY - HM + 20 - 0, -60]} mat={MAT.plasticoPreto} />
      <Rotulo texto={['CT-650', 'Não abrir durante o ensaio']} largura={300} altura={46} fundo="#f1f3f5" cor="#1d3557"
        position={[vx, y1 + 90, 0.8]} />
    </group>
  );
}

/* Rack: escadas laterais + 5 prateleiras de chapa perfurada. */
export function Rack() {
  const R = CAMARA.rack;
  const largura = R.x1 - R.x0, profundidade = R.z1 - R.z0;
  const zc = (R.z0 + R.z1) / 2;
  const matPrat = useMemo(() => matChapaPerfurada([largura / 190, profundidade / 190]), [largura, profundidade]);
  return (
    <group>
      {R.yTopo.map(y => (
        <group key={y} position={[0, y - 1, zc]}>
          <mesh material={matPrat}>
            <boxGeometry args={[largura, 2, profundidade]} />
          </mesh>
          <Caixa args={[largura, 22, 2]} position={[0, -10, profundidade / 2]} mat={MAT.inox} />
          <Caixa args={[largura, 22, 2]} position={[0, -10, -profundidade / 2]} mat={MAT.inox} />
        </group>
      ))}
      {/* escadas: 4 montantes perfurados nas paredes laterais */}
      {[[-1, R.z0 + 15], [-1, R.z1 - 15], [1, R.z0 + 15], [1, R.z1 - 15]].map(([s, z], i) => (
        <group key={i} position={[s * (R.x1 + 3), (R.yTopo[0] + R.yTopo[R.yTopo.length - 1]) / 2 + 20, z]}>
          <Caixa args={[4, R.yTopo[R.yTopo.length - 1] - R.yTopo[0] + 140, 30]} mat={MAT.inox} />
          {R.yTopo.map(y => (
            <Caixa key={y} args={[14, 6, 26]} position={[-s * 8, y - (R.yTopo[0] + R.yTopo[R.yTopo.length - 1]) / 2 - 24, 0]} mat={MAT.inox} />
          ))}
        </group>
      ))}
    </group>
  );
}

/* Defletor do plenum: chapa inox com a boca do ventilador em cima e as
   janelas de retorno embaixo. */
export function Defletor() {
  const geo = useMemo(() => {
    const w = cav.x1 - cav.x0 - 4, h = cav.y1 - cav.y0 - 4;
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.lineTo(-w / 2, 0);
    const furo = new THREE.Path();
    furo.absarc(0, 1425 - cav.y0, 104, 0, Math.PI * 2, true);
    s.holes.push(furo);
    for (let i = 0; i < 8; i++) {
      const x = -w / 2 + 70 + i * ((w - 140) / 7) - 40;
      const r = new THREE.Path();
      r.moveTo(x, 30); r.lineTo(x + 80, 30); r.lineTo(x + 80, 140); r.lineTo(x, 140); r.lineTo(x, 30);
      s.holes.push(r);
    }
    return new THREE.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: false, curveSegments: 40 });
  }, []);
  // Com o corte ligado o defletor fica translúcido: atrás dele estão o
  // evaporador e a resistência, que o preset "Plenum" promete mostrar.
  const corte = useLoja(s => s.camadas.corte);
  const vidro = useMemo(() => {
    const m = MAT.inox.clone();
    Object.assign(m, { transparent: true, opacity: 0.18, depthWrite: false });
    return m;
  }, []);
  return (
    <group position={[0, cav.y0 + 2, CAMARA.defletor.z]}>
      <mesh geometry={geo} material={corte ? vidro : MAT.inox} />
      {[-300, 300].map(x => <Parafuso key={x} r={3} position={[x, 940, 2]} />)}
    </group>
  );
}
