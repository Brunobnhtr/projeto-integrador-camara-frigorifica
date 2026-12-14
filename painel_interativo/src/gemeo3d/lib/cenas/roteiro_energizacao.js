/* O vídeo da energização ("A energia acorda a cabine", FALAS_ENERGIZACAO.md).

   O simulador de verdade é que liga: a mão aciona a peça e, no toque, o
   motor manda a manobra ao simulador (definirDisjuntor, ligarComando,
   definirReceita, iniciar). O visual de cada peça (sem energia / esperando /
   ativa) e a energia correndo nos fios vêm da rede (cena/Energia3D.jsx).

   O simulador liga a lógica inteira num instante (fontes, IHM, Arduino,
   ESP32); o vídeo conta isso em quatro falas. Por isso algumas peças
   começam SEGURAS (loja.video.sobrepor) e são liberadas na fala delas.

   Eventos (estado/motorCenas.js):
     { naFala | aos, tipo: 'mao', inst, acao, sentido, sim, ondas, depois }
     { …, tipo: 'sim', acao: [nome, ...args] }        manobra no simulador
     { …, tipo: 'ondas', ondas: [{ insts, ms }] }      disjuntores em sequência
     { …, tipo: 'liberar', insts }                     solta peças seguras
     { …, tipo: 'estado', estados }                    sobrepõe estados
     { …, tipo: 'camera', camera }                     a câmera muda no meio da fala
     { …, tipo: 'destaque', destaque }                 o quadro aparece no meio da fala
     { …, tipo: 'log', mostrar, foco, linhas }         monitor serial do ESP32
     { …, tipo: 'falhas', insts }                      peças em falha (vermelho)
     { …, tipo: 'acelerar', v, ate: 'falha' }          o tempo do ensaio acelera
   JS puro. */

import FALAS from './falas_energizacao.gerado.js';
import FALAS_PROTOTIPO from './falas_prototipo.gerado.js';
import { montarCena, ATOS } from './roteiro.js';
import { DUTS } from '../../dados/duts.js';

const dois = n => String(n).padStart(2, '0');
const PLACA = { porta: true, corte: false };
const PORTA = { porta: false, corte: false };

/* seguras no começo: a lógica acorda fala a fala */
export const SEGURAS_NO_INICIO = {
  PS1: { ligado: false }, PS2: { ligado: false },
  IHM: { ligado: false }, CPU: { ligado: false, pronto: false }, ESP: { ligado: false, pronto: false },
  H1: { aceso: false }, LIM: { ligado: false, rele: false }, K10: { bobina: false },
  H2: { aceso: false }, K7: { bobina: false },           // a luz verde é o fecho do vídeo
};

const CAMERA = {
  entrada_01: { preset: 'geral', corte: false },
  entrada_02: { preset: 'painel', corte: false },
  entrada_03: { peca: 'QG', dist: 0.34, ...PLACA },
  entrada_04: { peca: 'Q0-M', dist: 0.42, ...PORTA },
  painel_01: { peca: 'QF1', dist: 0.55, ...PLACA },
  painel_02: { peca: 'KM1', dist: 0.42, ...PLACA },
  painel_03: { peca: 'PS1', dist: 0.38, ...PLACA },
  painel_04: { peca: 'CPU', dist: 0.36, ...PLACA },
  painel_05: { peca: 'ESP', dist: 0.34, ...PLACA },
  produtos_01: { preset: 'medicao', corte: false },
  produtos_02: { peca: 'P-01', dist: 0.34, ...PLACA },
  comando_01: { preset: 'geral', corte: false },
  comando_02: { preset: 'ihm' },
  comando_03: { peca: 'KR', dist: 0.42, ...PLACA },
  ensaio_01: { preset: 'telaIhm' },
  ensaio_02: { preset: 'telaIhm' },
  ensaio_03: { preset: 'plenum' },
  ensaio_04: { peca: 'LIM', dist: 0.38, ...PORTA },
  ensaio_05: { peca: 'H2', dist: 0.32, ...PORTA },
  leitura_01: { peca: 'P-01', dist: 0.26, ...PLACA },
  leitura_02: { peca: 'HUB', dist: 0.42, ...PLACA },
  leitura_03: { peca: 'REG', dist: 0.32, ...PLACA },
  falha_01: { preset: 'geral', corte: false },
  falha_02: { dut: 'DUT-09', dist: 0.5 },
  falha_03: { preset: 'medicao', corte: false },
  falha_04: { preset: 'plenum' },
  falha_05: { peca: 'SE', dist: 0.5, ...PORTA },
  falha_06: { preset: 'ihm', corte: false },
};

const DESTAQUES = {
  entrada_03: { alvo: { peca: 'QG' }, modo: 'peca', marca: 'existente', titulo: 'QG · disjuntor geral',
    linhas: [['Chave geral Q0', 'aberta: sem tensão'], ['Protege', 'o cabo de entrada (25 A)']] },
  ensaio_04: { alvo: { peca: 'LIM' }, modo: 'peca', marca: 'existente', titulo: 'Limitador · libera o KM2',
    linhas: [['Abaixo do limite', 'relé fechado: KM2 pode fechar'], ['Na descida', 'SSR em 0 %: calor parado']] },
  leitura_01: { alvo: { peca: 'P-01' }, modo: 'medidor', dut: 'DUT-01', marca: 'novo', titulo: 'Medidor PZEM-016 · posição 01',
    nota: 'Leitura ao vivo do gêmeo. O PZEM-016 não tem visor: estes valores são o que o ESP32 recebe.' },
  leitura_02: { alvo: { peca: 'HUB' }, modo: 'peca', marca: 'novo', titulo: 'RS-485 · um medidor por vez',
    linhas: [['Trechos', '20 + 20 + 10 medidores'], ['Protocolo', 'Modbus RTU · 9600 bit/s'], ['Endereços', '1 a 50, em rodízio']] },
  falha_02: { alvo: { dut: 'DUT-09' }, modo: 'grafico', temperatura: { de: -1, ate: -7, s: 8 }, limite: -5,
    titulo: 'Posição 09 · consumo fora da faixa', nota: 'Falha simulada no gêmeo: solda fria · +35 % de consumo abaixo de −5 °C.' },
};

/* destaques que entram no meio da fala */
const D_DR = { alvo: { peca: 'DR' }, modo: 'peca', marca: 'novo', titulo: 'Depois do QG, dois ramos',
  linhas: [['DR 30 mA', 'câmara e painel (QF1 a QF4)'], ['QF5', 'quadro de medição, com DRs próprios'], ['Em série', 'nenhum DR com outro']] };
const D_KM0 = { alvo: { peca: 'KM0' }, modo: 'peca', marca: 'existente', titulo: 'KM0 · contator de comando',
  linhas: [['LIGA (S1)', 'energiza a bobina'], ['Contato 13-14', 'selo, em paralelo com o S1'], ['Desfaz o selo', 'DESLIGA (S2) ou emergência']] };
const D_CPU = { alvo: { peca: 'CPU' }, modo: 'peca', marca: 'existente', titulo: 'Antes de ligar: intertravamentos',
  linhas: [['Porta da câmara', '✓ fechada (2 canais)'], ['Emergência', '✓ solta'], ['Comando', '✓ KM0 selado'], ['Limitador', '✓ normal']],
  nota: 'Conforme o projeto do firmware.' };

const ligar = inst => ({ acao: ['definirDisjuntor', inst, true] });
// as 50 posições, prateleira por prateleira (a 1 embaixo, a 5 em cima)
const DPS = [...DUTS].sort((a, b) => a.prateleira - b.prateleira || a.indice - b.indice).map(d => `DP-${dois(d.indice + 1)}`);

const EVENTOS = {
  entrada_03: [
    { naFala: 0.36, tipo: 'mao', inst: 'QG', acao: 'alavanca', sentido: 'subir', sim: [ligar('QG')] },
  ],
  entrada_04: [
    { naFala: 0.05, tipo: 'mao', inst: 'Q0-M', acao: 'manopla', sentido: 'ligar', sim: [ligar('Q0')] },
    { naFala: 0.38, tipo: 'camera', camera: { preset: 'painel' } },
    { naFala: 0.42, tipo: 'destaque', destaque: D_DR },
  ],
  // "…os cinco circuitos do painel, de uma vez": a mão sobe o QF1, os outros em onda
  painel_01: [
    { naFala: 0.0, tipo: 'mao', inst: 'QF1', acao: 'alavanca', sentido: 'subir', sim: [ligar('QF1')],
      ondas: [{ insts: ['QF2', 'QF3', 'QF4', 'QF5'], ms: 280 }] },
  ],
  painel_02: [
    { naFala: 0.6, tipo: 'camera', camera: { preset: 'casaMaquinas' } },
  ],
  painel_03: [
    { naFala: 0.04, tipo: 'liberar', insts: ['PS1', 'PS2', 'K10'] },
    { naFala: 0.42, tipo: 'camera', camera: { preset: 'ihm' } },
    { naFala: 0.5, tipo: 'liberar', insts: ['H1'] },
    { naFala: 0.8, tipo: 'liberar', insts: ['LIM'] },
  ],
  painel_04: [
    { naFala: 0.04, tipo: 'estado', estados: { CPU: { ligado: true, pronto: false }, ESP: { ligado: true, pronto: false } } },
    { naFala: 0.26, tipo: 'camera', camera: { preset: 'telaIhm' } },
    { naFala: 0.34, tipo: 'liberar', insts: ['IHM'] },
    { naFala: 0.68, tipo: 'liberar', insts: ['CPU'] },
  ],
  // o ESP32 acorda: o monitor serial abre e mostra o boot
  // o infográfico se monta palavra a palavra; a câmera vai do ESP32 ao relógio/cartão e à vista do painel
  painel_05: [
    { naFala: 0.04, tipo: 'log', mostrar: true },
    { naPalavra: 'acorda o ESP32', tipo: 'liberar', insts: ['ESP'] },
    { naPalavra: 'acorda o ESP32', tipo: 'info', modelo: 'esp32', passo: 1 },
    { naPalavra: 'medição e do registro', tipo: 'info', passo: 2 },
    { naPalavra: 'Wi-Fi', tipo: 'info', passo: 3 },
    { naPalavra: 'acerta o relógio', tipo: 'info', passo: 4 },
    { naPalavra: 'acerta o relógio', tipo: 'camera', camera: { peca: 'REG', dist: 0.34, ...PLACA } },
    { naPalavra: 'cartão de memória', tipo: 'info', passo: 5 },
    { naPalavra: 'dashboard', tipo: 'info', passo: 6 },
    { naPalavra: 'dashboard', tipo: 'camera', camera: { preset: 'painel', corte: false } },
    { naPalavra: 'Nesta janela', tipo: 'info', passo: 7 },
  ],
  // "Ligamos tudo de uma vez": a mão sobe o FQ-1; as prateleiras e as 50 posições em onda
  produtos_01: [
    { naFala: 0.42, tipo: 'mao', inst: 'FQ-1', acao: 'alavanca', sentido: 'subir', sim: [ligar('FQ-1')],
      ondas: [{ insts: ['FQ-2', 'FQ-3', 'FQ-4', 'FQ-5'], ms: 250 }, { insts: DPS, ms: 55 }] },
  ],
  produtos_02: [
    { naFala: 0.55, tipo: 'camera', camera: { preset: 'medicao', corte: false } },
  ],
  // a IHM e o comando ocupam a tela: o monitor sai e volta no ensaio
  comando_01: [{ aos: 0, tipo: 'log', mostrar: false }],
  comando_02: [
    { naFala: 0.0, tipo: 'mao', inst: 'S1', acao: 'botao', depois: { S1: { pressionado: true } }, sim: [{ acao: ['ligarComando'] }] },
    { naFala: 0.4, tipo: 'camera', camera: { peca: 'KM0', dist: 0.3, ...PLACA, comDestaque: true } },
    { naFala: 0.42, tipo: 'destaque', destaque: D_KM0 },
    { naFala: 0.72, tipo: 'liberar', insts: ['S1'] },
  ],
  comando_03: [
    { naFala: 0.6, tipo: 'camera', camera: { preset: 'telaIhm' } },
  ],
  // "…ou o ciclo completo": o dedo toca a receita
  ensaio_01: [
    { naFala: 0.42, tipo: 'mao', inst: 'IHM', acao: 'tela', sim: [{ acao: ['definirReceita', 'CICLO'] }] },
  ],
  ensaio_02: [
    { naFala: 0.0, tipo: 'mao', inst: 'IHM', acao: 'tela' },
    { naFala: 0.3, tipo: 'camera', camera: { peca: 'CPU', dist: 0.36, ...PLACA, comDestaque: true } },
    { naFala: 0.32, tipo: 'destaque', destaque: D_CPU },
    { naFala: 0.9, tipo: 'sim', acao: ['iniciar'] },
  ],
  ensaio_03: [
    { aos: 0, tipo: 'log', mostrar: true },
    { naFala: 0.5, tipo: 'camera', camera: { preset: 'casaMaquinas' } },
  ],
  ensaio_04: [
    { naFala: 0.5, tipo: 'camera', camera: { peca: 'SSR-01', dist: 0.36, ...PLACA } },
  ],
  ensaio_05: [
    { aos: 0.4, tipo: 'liberar', insts: ['H2', 'K7'] },
    { naFala: 0.3, tipo: 'camera', camera: { preset: 'geral', corte: false } },
  ],

  // ── Ato 6: a medição ao vivo ──
  leitura_01: [{ aos: 0, tipo: 'log', mostrar: true, foco: null }],
  // o log fica só na posição 01: a pergunta e a resposta
  leitura_02: [{ naFala: 0.2, tipo: 'log', foco: 'P-01' }],
  leitura_03: [{ aos: 0, tipo: 'log', foco: null }],

  // ── Ato 7: quando algo dá errado ──
  // o simulador corre ×600 até o primeiro produto reprovar (a placa da posição 09)
  falha_01: [
    { naFala: 0.12, tipo: 'acelerar', v: 600, ate: 'falha' },
    { naFala: 0.5, tipo: 'camera', camera: { preset: 'ihm', corte: false } },   // a temperatura despenca na tela
  ],
  falha_02: [
    { aos: 0, tipo: 'sim', acao: ['avancarAteFalha'] },     // garante a reprovação, se a aceleração não chegou lá
    { aos: 0, tipo: 'log', foco: 'P-09' },
  ],
  // curto no produto da posição 23: o disjuntor dele desarma
  falha_03: [
    { aos: 0, tipo: 'log', foco: null },
    { naFala: 0.2, tipo: 'sim', acao: ['definirDisjuntor', 'DP-23', false] },
    { naFala: 0.2, tipo: 'falhas', insts: ['DP-23', 'P-23', 'DUT-23'] },
    { naFala: 0.25, tipo: 'log', linhas: [{ tag: 'ALERTA', texto: 'DP-23 desarmou: posição 23 sem energia · produto isolado', nivel: 'falha', atrasoMs: 600 }] },
  ],
  // ventilador comandado e parado: alarme, H4 vermelho e a IHM; depois normaliza
  falha_04: [
    { naFala: 0.06, tipo: 'sim', acao: ['injetarFalha', 'ventiladorParado', true] },
    { naFala: 0.42, tipo: 'camera', camera: { preset: 'ihm', corte: false } },
    { naFala: 0.76, tipo: 'sim', acao: ['injetarFalha', 'ventiladorParado', false] },
  ],
  falha_05: [
    { naFala: 0.1, tipo: 'mao', inst: 'SE', acao: 'golpe', sim: [{ acao: ['socarEmergencia'] }] },
    { naFala: 0.45, tipo: 'camera', camera: { preset: 'painel', corte: false } },
  ],
  falha_06: [
    { naFala: 0.08, tipo: 'sim', acao: ['destravarEmergencia'] },
    { naFala: 0.62, tipo: 'camera', camera: { preset: 'geral', corte: false } },
  ],
};

const MAPAS = { camera: CAMERA, destaques: DESTAQUES, eventos: EVENTOS, pasta: 'energizacao/' };
const CENAS = Object.fromEntries(FALAS.cenas.map(c => [c.id, montarCena(c, MAPAS)]));

/* O corte pula cenas: no começo de cada uma, o que as cenas puladas teriam
   feito acontece de uma vez (manobras e liberações, sem mão e sem câmera). */
function efeitosDe(id) {
  const ef = [];
  for (const ev of EVENTOS[id] ?? []) {
    if (ev.tipo === 'mao') {
      if (ev.sim) ef.push(...ev.sim.map(s => ({ tipo: 'sim', acao: s.acao })));
      for (const o of ev.ondas ?? []) ef.push(...o.insts.map(inst => ({ tipo: 'sim', acao: ['definirDisjuntor', inst, true] })));
    } else if (['sim', 'liberar', 'estado', 'falhas', 'log'].includes(ev.tipo)) ef.push(ev);
    else if (ev.tipo === 'acelerar') ef.push({ tipo: 'sim', acao: ['avancarAteFalha'] });
    else if (ev.tipo === 'ondas') for (const o of ev.ondas) ef.push(...o.insts.map(inst => ({ tipo: 'sim', acao: ['definirDisjuntor', inst, true] })));
  }
  return ef;
}
function comoCorte(ids) {
  const ordem = FALAS.cenas.map(c => c.id);
  let feito = -1;
  return ids.map(id => {
    const k = ordem.indexOf(id);
    const pulados = ordem.slice(feito + 1, k).flatMap(efeitosDe);
    feito = k;
    const c = CENAS[id];
    return pulados.length ? { ...c, eventos: [{ aos: 0, tipo: 'instantaneo', efeitos: pulados }, ...c.eventos] } : c;
  });
}

const BASE = { energia: true, seguras: SEGURAS_NO_INICIO };
const doAto = (...prefixos) => FALAS.cenas.filter(c => prefixos.includes(c.id.split('_')[0])).map(c => CENAS[c.id]);
// as manobras do painel lateral tocam o ato delas, a partir do estado em que o simulador está
const MANOBRA = { energia: true, preparar: false, seguras: {} };
export const SEQUENCIAS_ENERGIZACAO = {
  energizacao: { ...BASE, titulo: 'A energia acorda a cabine', cenas: FALAS.cenas.map(c => CENAS[c.id]) },
  energizacao_corte: { ...BASE, titulo: 'A energia acorda a cabine · corte', cenas: comoCorte(FALAS.corte) },
  /* "Ligar Q0 + QG", LIGA, INICIAR e emergência (estado/narrador.js, modo narrado) */
  manobra_partida: { ...BASE, titulo: 'A energia acorda a cabine · partida', cenas: doAto('entrada', 'painel', 'produtos') },
  manobra_liga: { ...MANOBRA, titulo: 'A permissão', cenas: doAto('comando') },
  manobra_iniciar: { ...MANOBRA, titulo: 'O ensaio começa', cenas: doAto('ensaio') },
  manobra_emergencia: { ...MANOBRA, titulo: 'A emergência', cenas: [CENAS.falha_05] },
};

/* Capítulos do modo passo a passo: cada ato sozinho. Começa da primeira
   partida e aplica de uma vez o que os atos anteriores fariam (como o
   corte), para o ato encontrar a cabine no estado certo. */
const PREFIXOS = [...new Set(FALAS.cenas.map(c => c.id.split('_')[0]))];
export const CAPITULOS = PREFIXOS.map((p, k) => {
  const ids = FALAS.cenas.filter(c => c.id.startsWith(`${p}_`)).map(c => c.id);
  const id = `capitulo_${p}`;
  const nome = ATOS[p]?.nome ?? p;
  SEQUENCIAS_ENERGIZACAO[id] = { ...BASE, titulo: `Ato ${k + 1} · ${nome}`, cenas: comoCorte(ids) };
  return { id, prefixo: p, n: k + 1, nome, cenas: ids.length };
});

/* ── O protótipo em 1 min 30 s (FALAS_PROTOTIPO.md) ──────────────────
   O vídeo da entrega do SENAI: só a demanda. A cabine já começa EM ENSAIO
   (ligada de uma vez no começo, sem mão e sem câmera), e o assunto é o que a
   implementação acrescenta: ESP32, medidores, rede RS-485, dashboard, a falha
   detectada e o custo. A sincronia é pela palavra da fala (naPalavra). */
const sim = (...acao) => ({ tipo: 'sim', acao });
const CABINE_EM_ENSAIO = [
  ...['QG', 'Q0', 'QF1', 'QF2', 'QF3', 'QF4', 'QF5', 'FQ-1', 'FQ-2', 'FQ-3', 'FQ-4', 'FQ-5', ...DPS].map(i => sim('definirDisjuntor', i, true)),
  sim('avancar', 12),                  // IHM, Arduino e ESP32 partem
  sim('ligarComando'),
  sim('fixarDefeitos', true),          // o vídeo mostra a posição 09 falhando
  sim('definirReceita', 'CICLO'),
  sim('iniciar'),
  sim('avancar', 900),                 // 15 min de ensaio: o ar já descendo, os produtos ligados
];
const CAMERA_PROTO = {
  proto_01: { preset: 'geral', corte: false },
  proto_02: { peca: 'CPU', dist: 0.5, ...PLACA },
  proto_03: { peca: 'P-01', dist: 0.26, ...PLACA },
  proto_04: { preset: 'medicao', corte: false },
  proto_05: { preset: 'geral', corte: false },
  proto_06: { dut: 'DUT-09', dist: 0.5 },
  proto_07: { preset: 'geral', corte: false },
};
const DESTAQUES_PROTO = {
  proto_03: { ...DESTAQUES.leitura_01 },
  proto_06: { ...DESTAQUES.falha_02 },
};
const EVENTOS_PROTO = {
  proto_01: [
    { aos: 0, tipo: 'instantaneo', efeitos: CABINE_EM_ENSAIO },
    { aos: 0.1, tipo: 'acelerar', v: 30 },          // o ensaio anda: as leituras e o gráfico mudam na tela
    { aos: 0, tipo: 'log', mostrar: false },
  ],
  proto_02: [
    { naPalavra: 'um ESP32', tipo: 'info', modelo: 'esp32', passo: 1 },
    { naPalavra: 'sem mexer', tipo: 'info', passo: 2 },
    { naPalavra: 'Wi-Fi', tipo: 'info', passo: 3 },
    { naPalavra: 'acerta o relógio', tipo: 'info', passo: 4 },
    { naPalavra: 'cartão de memória', tipo: 'info', passo: 5 },
  ],
  proto_04: [
    { aos: 0, tipo: 'log', mostrar: true, foco: 'P-01' },
  ],
  proto_05: [
    { aos: 0, tipo: 'log', mostrar: false, foco: null },
    { naPalavra: 'um dashboard', tipo: 'info', modelo: 'dashboard', passo: 1 },
  ],
  proto_06: [
    { aos: 0, tipo: 'acelerar', v: 600, ate: 'falha' },
    { aos: 0.2, tipo: 'sim', acao: ['avancarAteFalha'] },   // garante a reprovação dentro da cena
    { aos: 0, tipo: 'log', mostrar: true, foco: 'P-09' },
  ],
  proto_07: [
    { aos: 0, tipo: 'log', foco: null },
  ],
};
const MAPAS_PROTO = { camera: CAMERA_PROTO, destaques: DESTAQUES_PROTO, eventos: EVENTOS_PROTO, pasta: 'prototipo/' };
SEQUENCIAS_ENERGIZACAO.prototipo = {
  // nada seguro: a cabine já está ligada; o ESP32 já estava no ar (sem as linhas de boot)
  energia: true, seguras: {}, titulo: 'O protótipo em 1 min 30 s',
  // ritmo de apresentação: menos respiro entre as cenas (o limite do SENAI é 1 min 30 s)
  cenas: FALAS_PROTOTIPO.cenas.map(c => montarCena(c, MAPAS_PROTO, { transicao: { antecipacao: 0.8, respiro: 0.2 } })),
};
