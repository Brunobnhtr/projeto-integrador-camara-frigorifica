/* Onde cada produto e cada sensor é medido.

   Produtos (ESP32): DUT-n → disjuntor da prateleira FQ-p → minidisjuntor DP-n →
   medidor PZEM-016 P-n (Modbus endereço n) → borne XQ → tomada da posição.
   O medidor fica no segmento RS-485 da prateleira dele.

   Temperaturas (Arduino): sensor → shunt de 250 Ω → entrada analógica A0–A8.

   Determinístico: a mesma ordem dos dados sempre dá o mesmo canal. */

import { DUTS } from '../dados/duts.js';
import { ANALOGICAS, SEGMENTOS_RS485 } from '../dados/painel_io.js';
import { SINAIS_INTERFACE } from '../dados/interface.js';
import { DISJUNTOR_POSICAO_A } from './eletrica.js';

const dois = n => String(n).padStart(2, '0');
const DR_DA_PRATELEIRA = p => (p <= 2 ? 'DR-P1' : 'DR-P2');

export function alocarCanais() {
  const duts = {};
  for (const d of DUTS) {
    const n = d.indice + 1;
    duts[d.id] = {
      disjuntor: `FQ-${d.prateleira}`,
      dr: DR_DA_PRATELEIRA(d.prateleira),
      disjuntorPosicao: `DP-${dois(n)}`,
      disjuntorPosicaoA: DISJUNTOR_POSICAO_A,
      medidor: `P-${dois(n)}`,
      endereco: n,
      segmento: SEGMENTOS_RS485.find(s => s.prateleiras.includes(d.prateleira)).id,
      borne: SINAIS_INTERFACE.find(s => s.id === `${d.id}-L`)?.borne,
      neutro: `N-P${d.prateleira}`,
    };
  }

  const temperaturas = Object.fromEntries(ANALOGICAS.map(a => [a.sensor, { pino: a.pino, shunt: a.shunt }]));
  const porSegmento = Object.fromEntries(SEGMENTOS_RS485.map(s => [s.id, DUTS.filter(d => s.prateleiras.includes(d.prateleira)).length]));

  return {
    duts,
    temperaturas,
    medidores: DUTS.length,
    porSegmento,
    entradasAnalogicas: ANALOGICAS.length,
  };
}
