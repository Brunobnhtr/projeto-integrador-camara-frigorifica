/* Estado de energia de cada peça, para o vídeo da energização:

     'sem'    — nenhuma energia chega à peça (cinza, translúcida)
     'espera' — a energia chegou, mas a peça não deixa passar ou ainda não
                ligou: disjuntor aberto, contator sem bobina, botão LIGA solto,
                Arduino/ESP32 carregando (contorno âmbar pulsando)
     'ativa'  — a energia passa pela peça ou a peça funciona (cor cheia)

   Vem da mesma rede da narração (lib/rede_grafo.js): um nó só conta como
   energizado se um fio vivo de ALIMENTAÇÃO chega nele (fase, 24 V, 24 V
   comandado, 5 V, laço 4–20 mA). Neutro, 0 V e GND não acendem nada sozinhos:
   senão um sinaleiro apagado pareceria "vivo" pelo retorno.

   JS puro. */

import { FIOS, FIO_POR_ID } from '../dados/rede.js';
import { energizacao, conduzAgora, ehChave, instDoNo, distanciasDaFonte } from './rede_grafo.js';

const ENERGIZA = new Set(['L', '24V', 'SIG', '5V', 'AN']);
// fios em que a energia aparece correndo (os de alimentação, sem os laços)
const FLUXO = new Set(['L', '24V', 'SIG', '5V']);
// fios em que correm pacotes de dados
const DADOS = new Set(['DADOS', 'RS485']);

const LIBERADA_POR = { 'RA-01': 'KM2' };

/* placas que, na rede, só têm fios de dados: a alimentação delas (3,3 V do
   ESP32, 5 V do Arduino) não está desenhada como fio. Seguem o estado de
   quem as alimenta — em ordem, porque o hub depende do conversor RS-485. */
const ALIMENTADA_POR = [
  ['REG', 'ESP'],      // relógio DS3231 + microSD, 3,3 V do ESP32
  ['RS-1', 'ESP'],     // conversor RS-485 isolado, 3,3 V do ESP32
  ['HUB', 'RS-1'],     // hub RS-485: acorda junto com o barramento
  ['AO-01', 'CPU'],    // conversor PWM → 0–10 V, 5 V do Arduino
];

/* nós de cada peça (sem a terra e sem a régua da câmara) */
const NOS = new Map();
const FIOS_DO_NO = new Map();
for (const f of FIOS) {
  if (f.pot === 'PE') continue;
  for (const no of [f.de, f.para]) {
    const inst = instDoNo(no);
    if (inst.startsWith('XI-01')) continue;
    if (!NOS.has(inst)) NOS.set(inst, new Set());
    NOS.get(inst).add(no);
    if (!FIOS_DO_NO.has(no)) FIOS_DO_NO.set(no, []);
    FIOS_DO_NO.get(no).push(f);
  }
}

/* estados do simulador com o que o vídeo sobrepõe */
export function estadosComSobreposicao(estados, sobrepor = {}) {
  const r = { ...estados };
  for (const [inst, e] of Object.entries(sobrepor)) r[inst] = { ...estados[inst], ...e };
  return r;
}

/* { inst: 'sem' | 'espera' | 'ativa' } e os fios vivos com energia correndo */
export function statusEnergia(estados) {
  const vivos = energizacao(estados);
  const energizado = no => (FIOS_DO_NO.get(no) ?? []).some(f => ENERGIZA.has(f.pot) && vivos.has(f.id));
  const status = {};
  for (const [inst, nos] of NOS) {
    const algum = [...nos].some(energizado);
    let s;
    if (!algum) s = 'sem';
    else if (inst === 'KR') s = energizado('KR:VCC') ? 'ativa' : 'sem';
    else if (inst === 'CPU' || inst === 'ESP') s = estados[inst]?.pronto ? 'ativa' : 'espera';   // carregando
    else if (inst === 'IHM') s = estados.IHM?.ligado ? 'ativa' : 'espera';
    else if (inst === 'PS1' || inst === 'PS2' || inst === 'LIM') s = estados[inst]?.ligado ? 'ativa' : 'espera';
    else if (ehChave(inst)) s = conduzAgora(inst, estados) ? 'ativa' : 'espera';
    else s = 'ativa';
    status[inst] = s;
  }
  // carga liberada pelo contator, mas sem receber ainda: a resistência com o
  // KM2 fechado e o SSR em 0 % fica "esperando", não apagada
  for (const [carga, por] of Object.entries(LIBERADA_POR)) {
    if (status[carga] === 'sem' && status[por] === 'ativa') status[carga] = 'espera';
  }
  for (const [placa, por] of ALIMENTADA_POR) if (placa in status || por in status) status[placa] = status[por] ?? 'sem';
  const fios = FIOS.filter(f => FLUXO.has(f.pot) && vivos.has(f.id)).map(f => f.id);
  // comunicação: o fio de dados "conversa" quando as duas pontas funcionam
  // (serial Arduino ↔ ESP32 ↔ IHM, RS-485 do ESP32 até os 50 medidores)
  const ok = no => status[instDoNo(no)] === 'ativa';
  const dados = FIOS.filter(f => DADOS.has(f.pot) && ok(f.de) && ok(f.para)).map(f => f.id);
  return { status, fios, dados };
}

/* Peças em falha agora, para o vídeo pintar de vermelho: o que os alarmes do
   simulador apontam, os produtos reprovados e o que o vídeo marca à mão
   (`extras`: uma falha que o simulador não tem, como o curto num produto). */
const FALHA_DO_ALARME = {
  EMERG: ['SE'], PAP: ['PAP', 'UC-01'], PBP: ['PBP'], LIM: ['LIM', 'RA-01'], VENT: ['VT-01'],
  QUENTE: ['TT-AR'],
};
const dois = n => String(n).padStart(2, '0');
export function pecasEmFalha(foto, extras = []) {
  const s = new Set(extras);
  if (!foto) return s;
  for (const a of foto.alarmes ?? []) for (const inst of FALHA_DO_ALARME[a.id] ?? []) s.add(inst);
  (foto.duts ?? []).forEach((d, i) => { if (d.status === 'falhou') { s.add(d.id); s.add(`P-${dois(i + 1)}`); } });
  return s;
}

/* em que ordem a energia chega a cada fio (saltos desde a fonte) */
export function profundidadeDosFios(estados, ids) {
  const d = distanciasDaFonte(estados);
  const prof = {};
  for (const id of ids) {
    const f = FIO_POR_ID[id];
    prof[id] = Math.min(d.get(f.de) ?? 999, d.get(f.para) ?? 999);
  }
  return prof;
}
