/* Camada de segurança — roda DEPOIS do controle e pode sobrepor as saídas.

   É separada de propósito: segurança não pode depender de o controle estar
   certo. O caso que mostra isso é o SSR em curto: o controle manda 0 % para
   a resistência, mas o semicondutor colado continua conduzindo. Só um
   contato a montante, comandado por algo independente, corta.

   O que existe (painel Arduino + ESP32):
     - emergência ligada por fio nas bobinas dos contatores;
     - porta aberta: para ventilador e resistência;
     - limitador de sobretemperatura independente (Novus N1040, lê o TT-LIM)
       com rearme manual, abrindo o contator KM2 a montante do SSR;
     - pressostato de alta em série com a bobina do KM1 (em sim/frio.js). */

export const LIMITADOR = { ARMA_C: 95, REARME_ABAIXO_C: 80 };


export function novaSeguranca() {
  return { limitadorAtuou: false, emergencia: false };
}

export function aplicarSeguranca(seg, s, ent) {
  const out = { ...s };

  // falha física: SSR em curto conduz independente do comando
  if (ent.falhas.ssrEmCurto) out.aquecDuty = 1;

  // limitador independente
  if (ent.tLim > LIMITADOR.ARMA_C) seg.limitadorAtuou = true;
  if (seg.limitadorAtuou) out.aquecDuty = 0;     // contator do limitador abre a montante do SSR

  // porta aberta: para a circulação e o aquecimento
  if (ent.portaAberta) { out.ventilador = false; out.aquecDuty = 0; }

  // ventilador com defeito: o comando existe, o motor não gira
  if (ent.falhas.ventiladorParado) out.ventiladorGira = false;
  else out.ventiladorGira = out.ventilador;

  // emergência derruba tudo
  if (seg.emergencia) { out.compressor = false; out.aquecDuty = 0; out.ventilador = false; out.ventiladorGira = false; }

  return out;
}

export function rearmarLimitador(seg, tLim) {
  if (tLim < LIMITADOR.REARME_ABAIXO_C) seg.limitadorAtuou = false;
  return !seg.limitadorAtuou;
}
