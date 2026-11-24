/* BOM dos dois quadros — cada linha é uma instância física.

   A posição das peças de trilho NÃO é digitada: cada trilho é uma lista em
   ordem, e o layout calcula o x pela largura de cada peça (dims[0]). Assim
   trocar uma peça por outra mais larga empurra as vizinhas, e o validador
   acusa se o trilho passar da área útil.

   quadro: 'QP' (painel de controle) | 'QM' (quadro de medição)
   area:
     'placa'    — pos no referencial da placa (trilhos e peças de placa)
     'porta'    — pos no referencial da porta (centro da face externa)
     'gabinete' — pos no referencial do quadro */

import { QUADROS, yTrilhos } from './painel.js';
import { PECAS_PAINEL } from './catalogo/painel.js';
import { SINAIS_INTERFACE, SENSORES_TEMPERATURA } from './interface.js';
import { DUTS } from './duts.js';

const LARGURA = Object.fromEntries(PECAS_PAINEL.map(p => [p.id, p.dims[0]]));
const dois = n => String(n).padStart(2, '0');
const borneSaida = prefixo => s => [`${prefixo}:${s.borne}`, 'borne-2-5', `${s.id} — ${s.funcao}`, 0];

/* item de trilho: [inst, peca, funcao, folgaDepois?] */
const TRILHOS = {
  QP: {
    T1: [
      ['X0:L', 'borne-2-5', 'Entrada 220 V — fase', 0],
      ['X0:N', 'borne-2-5', 'Entrada 220 V — neutro (ou 2ª fase)', 0],
      ['X0:PE', 'borne-pe', 'Entrada — terra', 6],
      ['Q0', 'secc-2p-32', 'Chave geral seccionadora (manopla na porta)', 4],
      ['QG', 'disj-2p-c25', 'Disjuntor geral'],
      // QF5 sai ANTES do DR geral: os produtos têm os DRs deles no quadro de medição,
      // e nenhum DR de 30 mA fica em série com outro
      ['QF5', 'disj-2p-c16', 'Alimentação do quadro de medição (os 50 produtos, protegidos pelos DR-P1 e DR-P2)', 8],
      ['DR', 'idr-2p-25-30', 'Diferencial residual 30 mA da câmara e do painel (QF1 a QF4)'],
      ['QF1', 'disj-2p-d10', 'Circuito do compressor'],
      ['QF2', 'disj-2p-c16', 'Circuito da resistência'],
      ['QF3', 'disj-2p-c6', 'Ventilador EC e solenoide'],
      ['QF4', 'disj-2p-c10', 'Fontes e limitador', 12],
      ['KM0', 'cont-cwc07-24vcc', 'Contator de comando com selo: habilita o 24 V das bobinas', 6],
      ['KM1', 'cont-cwc07-24vcc', 'Contator do compressor', 6],
      ['KM2', 'cont-cwc07-24vcc', 'Contator de segurança da resistência (abre pelo limitador)'],
    ],
    T2: [
      ['SSR-01', 'ssr-25-diss', 'Modulação da resistência (janela de 2 s)', 14],
      ['PS1', 'mw-hdr-100-24', 'Fonte 24 V do comando', 4],
      ['PS2', 'mw-hdr-60-5', 'Fonte 5 V da lógica'],
    ],
    T3: [
      ['CPU', 'ard-mega-din', 'Controle do ciclo térmico', 6],
      ['NL-01', 'nivel-logico-4ch', 'Serial Arduino ↔ ESP32', 6],
      ['ESP', 'esp32-32u-din', 'Conectividade, medição e registro', 6],
      ['REG', 'registro-rtc-sd', 'Relógio e cartão do registro', 6],
      ['RS-1', 'rs485-iso', 'Barramento RS-485 dos 50 medidores (vai ao QM)', 6],
      ['AO-01', 'pwm-0-10v', 'Velocidade do ventilador EC'],
    ],
    T4: [
      ['KR', 'rele-16ch-5v', 'Relés de interface K1–K16', 6],
      ['DI-1', 'opto-8ch-24v', 'Entradas E1–E8', 2],
      ['DI-2', 'opto-8ch-24v', 'Entradas E9–E16', 10],
      ...SENSORES_TEMPERATURA.map((s, i) => [`R-${dois(i + 1)}`, 'borne-shunt-250', `Shunt 250 Ω do laço ${s}`, 0]),
    ],
    T5: [
      ['XP:PE1', 'borne-pe', 'Terra para a câmara', 0],
      ...SINAIS_INTERFACE.filter(s => s.regua !== 'X4').map(borneSaida('XP')),
      ['XP:PE2', 'borne-pe', 'Terra para a câmara', 0],
    ],
  },
  QM: {
    Q1: [
      ['XQ0:L', 'borne-2-5', 'Entrada do QF5 — fase', 0],
      ['XQ0:N', 'borne-2-5', 'Entrada do QF5 — neutro', 0],
      ['XQ0:PE', 'borne-pe', 'Entrada — terra', 10],
      ['DR-P1', 'idr-2p-25-30', 'DR 30 mA dos produtos das prateleiras 1 e 2'],
      ['DR-P2', 'idr-2p-25-30', 'DR 30 mA dos produtos das prateleiras 3 a 5', 10],
      ...[1, 2, 3, 4, 5].map(p => [`FQ-${p}`, 'disj-2p-c10', `Energiza os 10 produtos da prateleira ${p}`]),
      ['_gap', null, null, 10],
      ['HUB', 'hub-rs485-4p', 'Divide o RS-485 em 3 segmentos (S1 prat. 1–2, S2 prat. 3–4, S3 prat. 5)'],
    ],
    // uma prateleira por trilho: minidisjuntor + medidor para cada produto dela
    ...Object.fromEntries([1, 2, 3, 4, 5].map(p => [`Q${p + 1}`,
      DUTS.filter(d => d.prateleira === p).flatMap(d => [
        [`DP-${dois(d.indice + 1)}`, 'disj-1p-c2', `Liga e protege ${d.id}`, 1],
        [`P-${dois(d.indice + 1)}`, 'pzem-016', `Medidor de ${d.id} (Modbus ${d.indice + 1})`, 4],
      ])])),
    Q7: [
      ['XQ:PE1', 'borne-pe', 'Terra para a câmara', 0],
      ...SINAIS_INTERFACE.filter(s => s.regua === 'X4').map(borneSaida('XQ')),
      ['XQ:PE2', 'borne-pe', 'Terra para a câmara', 0],
    ],
  },
};

function layoutTrilho(q, itens, y) {
  const linhas = [];
  let x = q.util.x0;
  for (const [inst, peca, funcao, folga = 2] of itens) {
    if (!peca) { x += folga; continue; }
    const w = LARGURA[peca];
    if (w === undefined) throw new Error(`painel_bom: peça ${peca} sem dims`);
    linhas.push({ inst, peca, funcao, x0: x, x1: x + w, pos: [x + w / 2, y, 0] });
    x += w + folga;
  }
  return linhas;
}

/* PAINEL_TRILHOS.QP.T1 = [{ inst, peca, funcao, x0, x1, pos }, ...] */
export const PAINEL_TRILHOS = Object.fromEntries(Object.entries(TRILHOS).map(([qid, trs]) => {
  const Y = yTrilhos(QUADROS[qid]).y;
  return [qid, Object.fromEntries(Object.entries(trs).map(([t, itens]) => [t, layoutTrilho(QUADROS[qid], itens, Y[t])]))];
}));

const linhasTrilho = Object.entries(PAINEL_TRILHOS).flatMap(([quadro, trs]) =>
  Object.entries(trs).flatMap(([t, ls]) =>
    ls.map(l => ({ inst: l.inst, peca: l.peca, quadro, area: 'placa', trilho: t, pos: l.pos, funcao: l.funcao }))));

/* portas — referencial da porta: centro da face externa */
const PORTAS = [
  { inst: 'IHM', peca: 'nextion-7', pos: [0, 340, 0], funcao: 'IHM local: receita, setpoint, produtos, alarmes' },
  { inst: 'H1', peca: 'sinal-22-branco', pos: [-180, 165, 0], funcao: 'Painel energizado' },
  { inst: 'H2', peca: 'sinal-22-verde', pos: [-60, 165, 0], funcao: 'Ensaio rodando' },
  { inst: 'H3', peca: 'sinal-22-amarelo', pos: [60, 165, 0], funcao: 'Alarme' },
  { inst: 'H4', peca: 'sinal-22-vermelho', pos: [180, 165, 0], funcao: 'Falha / emergência' },
  { inst: 'S1', peca: 'botao-22-verde', pos: [-180, 50, 0], funcao: 'Liga o comando (sela o KM0)' },
  { inst: 'S2', peca: 'botao-22-vermelho', pos: [-60, 50, 0], funcao: 'Desliga o comando (abre o selo do KM0)' },
  { inst: 'S3', peca: 'botao-22-azul', pos: [60, 50, 0], funcao: 'Rearme' },
  { inst: 'SE', peca: 'emerg-40', pos: [185, 50, 0], funcao: 'Emergência' },
  { inst: 'LIM', peca: 'nov-n1040-lim', pos: [-150, -90, 0], funcao: 'Limitador de sobretemperatura (independente)' },
  { inst: 'Q0-M', peca: 'manopla-q0', pos: [150, -90, 0], funcao: 'Manopla da chave geral Q0' },
  { inst: 'VF-1', peca: 'vent-filtro-24v', pos: [-220, -470, 0], funcao: 'Ventilação do painel — entrada' },
].map(l => ({ ...l, quadro: 'QP', area: 'porta' })).concat([
  { inst: 'H5', peca: 'sinal-22-branco', quadro: 'QM', area: 'porta', pos: [0, 200, 0], funcao: 'Produtos energizados' },
]);

const GABINETES = [
  { inst: 'GP', peca: 'gab-1200x800x300', quadro: 'QP', area: 'gabinete', pos: [0, 0, 0], funcao: 'Gabinete do painel de controle' },
  { inst: 'ANT', peca: 'antena-24-smp', quadro: 'QP', area: 'gabinete', pos: [280, QUADROS.QP.gabinete.h, 150], funcao: 'Antena Wi-Fi do ESP32' },
  { inst: 'GQ', peca: 'gab-1200x1000x300', quadro: 'QM', area: 'gabinete', pos: [0, 0, 0], funcao: 'Gabinete do quadro de medição' },
];

/* itens sem desenho próprio (entram no custo) */
const SEM_DESENHO = [
  { inst: 'PED', peca: 'pedestal-800', quadro: 'QP', area: 'gabinete', pos: [0, 0, 0], qtd: 2, funcao: 'Pedestais dos dois quadros' },
  { inst: 'KIT', peca: 'kit-montagem', quadro: 'QP', area: 'gabinete', pos: [0, 0, 0], qtd: 2, funcao: 'Trilhos, canaletas, cabos e terminais dos dois quadros' },
];

export const PAINEL_BOM = [...GABINETES, ...linhasTrilho, ...PORTAS, ...SEM_DESENHO];
export const INSTANCIAS_PAINEL = Object.fromEntries(PAINEL_BOM.map(l => [l.inst, l]));
