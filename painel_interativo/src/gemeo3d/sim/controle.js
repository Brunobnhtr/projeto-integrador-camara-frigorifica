/* Controle do ciclo térmico — o que roda no Arduino Mega.

     controlar(ctrl, entradas, dt) → { compressor, aquecDuty, ventilador, modo } */

import { MODO } from './estados.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function novoControle() {
  return { integ: 0, cmpPedido: false, tCmp: 0 };
}

/* Compressor com histerese + PI na resistência ("balanceado").
   É como as câmaras industriais seguram temperatura com carga interna:
   o compressor retira calor de forma grosseira e a resistência (SSR,
   proporcional no tempo) corta o excesso de frio com precisão. Gasta mais
   energia que só ligar e desligar, mas a temperatura fica firme no patamar.
   Cabe com folga no Arduino: são contas de ponto flutuante a cada 1 s.

   - Resistência: PI em (sp − T_ar), integração condicional (anti-windup).
   - Compressor: liga se o ar passar de sp + 0,8 K; desliga se o ar cair
     abaixo de sp − 1,5 K ou se a resistência estiver brigando com ele
     (duty > 60 % por 5 min = desperdício). O anticiclo de 3 min fica na
     física do compressor (sim/frio.js). */
const K = { KP: 0.12, KI: 0.0012, CMP_LIGA_K: 0.8, CMP_DESLIGA_K: 1.5, BRIGA_DUTY: 0.6, BRIGA_S: 300, CMP_MIN_LIGADO_S: 300 };

function controlarArduino(ctrl, e, dt) {
  const k = K;
  const err = e.sp - e.tAr;

  // compressor. Depois de ligar, fica no mínimo 5 min (sem ciclo curto: cada
  // partida esquenta o motor); o excesso de frio a resistência compensa.
  if (!ctrl.cmpPedido && e.tAr > e.sp + k.CMP_LIGA_K) { ctrl.cmpPedido = true; ctrl.tBriga = 0; ctrl.tCmp = 0; }
  if (ctrl.cmpPedido) {
    ctrl.tCmp = (ctrl.tCmp ?? 0) + dt;
    const podeDesligar = ctrl.tCmp >= k.CMP_MIN_LIGADO_S;
    if (podeDesligar && e.tAr < e.sp - k.CMP_DESLIGA_K) ctrl.cmpPedido = false;
    ctrl.tBriga = (ctrl.ultimoDuty ?? 0) > k.BRIGA_DUTY ? (ctrl.tBriga ?? 0) + dt : 0;
    if (podeDesligar && ctrl.tBriga > k.BRIGA_S) ctrl.cmpPedido = false;
  }

  // resistência — PI com integração condicional
  const u0 = k.KP * err + k.KI * ctrl.integ;
  const saturadoAlto = u0 >= 1 && err > 0;
  const saturadoBaixo = u0 <= 0 && err < 0;
  if (!saturadoAlto && !saturadoBaixo) ctrl.integ += err * dt;
  ctrl.integ = clamp(ctrl.integ, 0, 1 / k.KI);
  const duty = clamp(k.KP * err + k.KI * ctrl.integ, 0, 1);
  ctrl.ultimoDuty = duty;

  const modo = ctrl.cmpPedido ? MODO.RESFRIAMENTO : duty > 0 ? MODO.AQUECIMENTO : MODO.PARADO;
  return { compressor: ctrl.cmpPedido, aquecDuty: duty, ventilador: true, modo };
}

/* Manutenção (sem ensaio): os produtos ligados continuam aquecendo a câmara
   fechada (≈ 290 W com as 50 posições; sem controle ela passaria de 100 °C
   em poucas horas, e o limitador só corta a resistência). Como nas câmaras
   industriais, o Arduino então SEGURA +25 °C com o mesmo controle do
   patamar (ventilador sempre ligado, compressor + resistência proporcional):
     - entra, com produtos ligados, no fim da receita ou se o ar passar de
       30 °C fora do ensaio;
     - sai quando os produtos são desligados (sem carga não há o que
       proteger: a câmara volta sozinha à ambiente), respeitando o tempo
       mínimo do compressor ligado. */
export const MANUTENCAO = { SP: 25, ENTRA_C: 30, CARGA_W: 5 };

export function controlar(ctrl, e, dt) {
  if (!e.rodando) {
    const comCarga = (e.cargaW ?? 0) > MANUTENCAO.CARGA_W;
    // no fim do ciclo o KM3 corta os produtos: sem carga, nada a manter (tudo desliga)
    if (!ctrl.manter && comCarga && e.tAr > MANUTENCAO.ENTRA_C) {
      ctrl.manter = true;
      ctrl.integ = 0;
    }
    if (ctrl.manter && !comCarga && (!ctrl.cmpPedido || ctrl.tCmp >= K.CMP_MIN_LIGADO_S)) ctrl.manter = false;
    if (ctrl.manter) {
      const s = controlarArduino(ctrl, { ...e, sp: MANUTENCAO.SP }, dt);
      return { ...s, modo: s.modo, manutencao: true };
    }
    ctrl.integ = 0;
    ctrl.cmpPedido = false;
    return { compressor: false, aquecDuty: 0, ventilador: false, modo: MODO.PARADO };
  }
  ctrl.manter = false;
  return controlarArduino(ctrl, e, dt);
}
