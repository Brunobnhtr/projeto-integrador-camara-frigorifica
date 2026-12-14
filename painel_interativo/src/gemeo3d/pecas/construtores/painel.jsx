/* Construtores procedurais das peças do painel.

   Referencial (ver dados/catalogo/painel.js): peça DIN com origem no centro
   do trilho, na face dele; z para fora. Peça de porta com origem na face
   externa da porta; o corpo fica atrás (z negativo). Medidas reais em mm. */

import { useMemo } from 'react';
import * as THREE from 'three';
import { MAT, plastico, matLuz as luz, BRANCO_DIN } from '../materiais.js';
import { useEstado } from '../../estado/loja.js';
import { Caixa, Cilindro, Rotulo, Parafuso, Aletas } from '../primitivas.jsx';
import { useCasca } from '../casca_ctx.js';

const ESCURO = plastico('#2b2f35', 0.5);

/* Fileira de parafusos de borne numa face (y), com o furo do cabo. */
export function Bornes({ n, w, y, z, r = 2.6 }) {
  // com o modelo real (GLB), os bornes já vêm nele
  if (useCasca()) return null;
  return Array.from({ length: n }, (_, i) => {
    const x = n === 1 ? 0 : -w / 2 + (w / n) * (i + 0.5);
    return (
      <group key={i} position={[x, y, z]}>
        <Parafuso r={r} />
        <Caixa args={[r * 2.2, 3, 6]} position={[0, y > 0 ? 4 : -4, -6]} mat={MAT.plasticoPreto} />
      </group>
    );
  });
}

/* Corpo típico de modular DIN: base alta e "nariz" estreito na frente. */
export function CorpoModular({ w, h, d, mat = BRANCO_DIN }) {
  if (useCasca()) return null;
  const prof1 = d * 0.6;
  return (
    <group>
      <Caixa args={[w - 0.6, h, prof1]} position={[0, 0, prof1 / 2]} mat={mat} raio={1.2} />
      <Caixa args={[w - 0.6, h * 0.5, d - prof1]} position={[0, 0, prof1 + (d - prof1) / 2]} mat={mat} raio={1.2} />
      {/* clipe de trilho */}
      <Caixa args={[w * 0.4, 8, 4]} position={[0, -h / 2 + 2, 2]} mat={plastico('#9aa0a6')} />
    </group>
  );
}

export function FonteDin({ peca }) {
  const [w, h, d] = peca.dims;
  const cor = plastico('#c3c7cc', 0.4);
  return (
    <group>
      <Caixa args={[w, h, d]} position={[0, 0, d / 2]} mat={cor} raio={2} />
      <Caixa args={[w - 8, h - 30, 1]} position={[0, 0, d + 0.3]} mat={plastico('#dee2e6')} />
      {Array.from({ length: 6 }, (_, i) => (
        <Caixa key={i} args={[w - 16, 1.6, 1]} position={[0, h / 2 - 20 - i * 3.2, d + 0.6]} mat={ESCURO} />
      ))}
      <Rotulo texto={['MEAN WELL', peca.codigo]} largura={w - 12} altura={14} fundo="#dee2e6" cor="#1d3557" position={[0, -8, d + 0.9]} />
      <mesh position={[w / 2 - 9, -h / 2 + 22, d + 1]} material={luz('#40c057', true)}><sphereGeometry args={[1.6, 10, 8]} /></mesh>
      <Cilindro r={2.4} h={3} rotation={[Math.PI / 2, 0, 0]} position={[w / 2 - 9, -h / 2 + 30, d + 1]} mat={plastico('#1971c2')} />
      <Bornes n={2} w={w * 0.5} y={h / 2 - 6} z={d * 0.8} r={2.4} />
      <Bornes n={4} w={w - 8} y={-h / 2 + 6} z={d * 0.8} r={2.4} />
    </group>
  );
}

export function FontePlaca({ peca }) {
  const [w, h, d] = peca.dims;
  const perf = useMemo(() => {
    const m = MAT.aluminio.clone();
    m.color.set('#b9bec4');
    return m;
  }, []);
  return (
    <group>
      <Caixa args={[w, h, d]} position={[0, 0, d / 2]} mat={perf} />
      {Array.from({ length: 9 }, (_, i) => (
        <Caixa key={i} args={[w * 0.6, 2, 1]} position={[18, h / 2 - 16 - i * 9, d + 0.3]} mat={ESCURO} />
      ))}
      <Caixa args={[70, 18, 14]} position={[-w / 2 + 40, h / 2 - 12, d + 6]} mat={plastico('#1e2024')} />
      <Bornes n={7} w={68} y={h / 2 - 12} z={d + 13} r={2.2} />
      <Rotulo texto={['MEAN WELL LRS-350-24', '24 V 14,6 A · produtos']} largura={110} altura={20} fundo="#e9ecef" cor="#1d3557"
        position={[0, -h / 2 + 18, d + 0.4]} />
    </group>
  );
}

/* Base plástica DIN com bornes nas bordas — onde as placas de mercado vão. */
export function BaseDin({ w, h, alt = 10, bornesCima = 0, bornesBaixo = 0, corBorne = '#2b8a3e' }) {
  const mb = plastico(corBorne, 0.55);
  const fila = (n, y) => Array.from({ length: n }, (_, i) => {
    const x = -w / 2 + 6 + ((w - 12) / Math.max(1, n - 1)) * i;
    return (
      <group key={`${y}-${i}`} position={[x, y, alt + 5]}>
        <Caixa args={[(w - 12) / n * 0.9, 8, 9]} mat={mb} />
        <Parafuso r={1.6} position={[0, 0, 5]} />
      </group>
    );
  });
  return (
    <group>
      <Caixa args={[w, h, alt]} position={[0, 0, alt / 2]} mat={plastico('#5c636a')} raio={1.5} />
      {bornesCima > 0 && fila(bornesCima, h / 2 - 6)}
      {bornesBaixo > 0 && fila(bornesBaixo, -h / 2 + 6)}
    </group>
  );
}

export function ArduinoMega() {
  const est = useEstado('CPU');
  const pcbAzul = plastico('#00708a', 0.5);
  const header = plastico('#111', 0.6);
  return (
    <group>
      <BaseDin w={120} h={90} bornesCima={18} bornesBaixo={18} />
      {/* shield de bornes por baixo, Mega por cima */}
      <Caixa args={[108, 62, 1.6]} position={[0, 0, 12]} mat={MAT.pcb} />
      <group position={[0, 0, 22]}>
        <Caixa args={[101.6, 53.3, 1.6]} mat={pcbAzul} />
        <Caixa args={[16, 12, 11]} position={[-50, 14, 6]} mat={MAT.aluminio} />
        <Caixa args={[13, 9, 11]} position={[-49, -18, 6]} mat={plastico('#111')} />
        <Caixa args={[14, 14, 1.4]} position={[8, 0, 1.5]} rotation={[0, 0, Math.PI / 4]} mat={plastico('#1a1a1a')} />
        <Caixa args={[80, 2.5, 8]} position={[8, 24.5, 5]} mat={header} />
        <Caixa args={[70, 2.5, 8]} position={[3, -24.5, 5]} mat={header} />
        <Caixa args={[5, 50, 8]} position={[46, 0, 5]} mat={header} />
        <mesh position={[-34, -6, 1.6]} material={luz('#40c057', !!est.ligado)}><boxGeometry args={[1.6, 1, 0.8]} /></mesh>
        <Rotulo texto={['ARDUINO', 'MEGA 2560']} largura={30} altura={12} fundo={null} cor="#ffffff" position={[-18, -8, 1]} />
        <mesh position={[-30, -6, 1.6]} material={luz('#ffa94d', !!est.pronto)}><boxGeometry args={[1.6, 1, 0.8]} /></mesh>
      </group>
    </group>
  );
}

export function Esp32() {
  const est = useEstado('ESP');
  const wifi = !!est.pronto;
  return (
    <group>
      <BaseDin w={70} h={62} bornesCima={10} bornesBaixo={10} corBorne="#1c7ed6" />
      <group position={[0, 0, 15]}>
        <Caixa args={[55, 28, 1.6]} mat={plastico('#1a1b1e')} />
        <Caixa args={[18, 25.5, 3.2]} position={[17, 0, 2.4]} mat={MAT.inox} />
        <Rotulo texto="ESP32-32U" largura={16} altura={6} fundo={null} cor="#111" position={[17, 0, 4.1]} />
        <Caixa args={[8, 7, 4]} position={[-25, 0, 2]} mat={MAT.aluminio} />
        <mesh position={[0, 10, 1.4]} material={luz('#ff6b6b', !!est.ligado)}><boxGeometry args={[1.6, 1, 0.8]} /></mesh>
        <mesh position={[5, 10, 1.4]} material={luz('#4dabf7', wifi)}><boxGeometry args={[1.6, 1, 0.8]} /></mesh>
        {/* pigtail U.FL saindo para a antena */}
        <Cilindro r={0.9} h={20} position={[27, 10, 2]} rotation={[0, 0, Math.PI / 2]} mat={plastico('#111')} />
      </group>
    </group>
  );
}

export function PlacaDin({ peca }) {
  const [w, h] = peca.dims;
  const { cor = '#1c7ed6', rotulo = '', bornes = 4 } = peca.modelo.params;
  return (
    <group>
      <BaseDin w={w} h={h} alt={7} bornesCima={Math.ceil(bornes / 2)} bornesBaixo={Math.floor(bornes / 2)} corBorne="#1c7ed6" />
      <Caixa args={[w - 6, h - 24, 1.6]} position={[0, 0, 12]} mat={plastico(cor, 0.5)} />
      <Caixa args={[Math.min(10, w / 3), Math.min(8, h / 4), 1.6]} position={[-w / 6, 0, 13.6]} mat={plastico('#111')} />
      <Rotulo texto={rotulo} largura={w - 8} altura={6.5} fundo={null} cor="#ffffff" position={[0, -h / 2 + 15, 12.9]} />
    </group>
  );
}

/* Medidor PZEM-016 num suporte DIN: corpo claro, bornes de força em cima
   (fase entra/sai e neutro de referência) e o RS-485 embaixo. */
/* Bornes da régua (instanciados à parte); este é o desenho de um só,
   usado também para gerar a geometria das instâncias. */
export function Borne({ peca }) {
  const [w, h, d] = peca.dims;
  return (
    <group>
      <Caixa args={[w - 0.3, h, d]} position={[0, 0, d / 2]} mat={plastico(peca.modelo.params.cor)} />
      <Parafuso r={Math.min(2.2, w / 2.5)} position={[0, h / 2 - 7, d]} />
      <Parafuso r={Math.min(2.2, w / 2.5)} position={[0, -h / 2 + 7, d]} />
    </group>
  );
}

export function Antena() {
  return (
    <group>
      <Cilindro r={6} h={10} position={[0, 5, 0]} mat={MAT.latao} />
      <Cilindro r={5} rTopo={4} h={185} position={[0, 105, 0]} mat={plastico('#111', 0.6)} />
    </group>
  );
}

// ═══════════════════ porta ═══════════════════

export function Plaqueta({ texto, y = -26 }) {
  return <Rotulo texto={texto} largura={44} altura={10} fundo="#f8f9fa" cor="#111" borda="#adb5bd" position={[0, y, 1.2]} />;
}

export function ChaveRotativa() {
  const ligada = !!useEstado('Q0').fechado;
  return (
    <group>
      <Caixa args={[64, 64, 2]} position={[0, 0, 1]} mat={plastico('#fab005')} />
      <Cilindro r={20} h={8} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 6]} mat={plastico('#c92a2a')} />
      <Caixa args={[52, 13, 14]} position={[0, 0, 12]} rotation={[0, 0, ligada ? 0 : Math.PI / 2]} mat={plastico('#e03131', 0.4)} raio={3} />
      <Rotulo texto="0" largura={8} altura={8} fundo={null} cor="#111" position={[-24, 22, 2.2]} />
      <Rotulo texto="I" largura={8} altura={8} fundo={null} cor="#111" position={[24, 22, 2.2]} />
      <Caixa args={[50, 60, 70]} position={[0, 0, -38]} mat={plastico('#3d4248')} />
    </group>
  );
}

export function VentiladorPainel() {
  return (
    <group>
      <Caixa args={[150, 150, 4]} position={[0, 0, 2]} mat={plastico('#c8ccd1')} />
      <Aletas n={10} passo={12} tam={[120, 3, 4]} eixo="y" position={[0, 0, 5]} mat={plastico('#9aa0a6')} />
      <Caixa args={[125, 125, 55]} position={[0, 0, -28]} mat={plastico('#3d4248')} />
    </group>
  );
}
