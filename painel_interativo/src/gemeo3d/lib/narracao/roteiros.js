/* Os roteiros narrados: a energia percorrendo o projeto, passo a passo.

   Cada roteiro recebe a foto atual do simulador e devolve:
     { titulo, antes, depois, acaoInicio, acaoFim, passos: [
         { titulo, texto, foco, fios: [ids], sobrepor: { inst: estado }, portaPainel } ] }

   - antes/depois: estados visuais (lib/estados_painel.js). A cena começa
     congelada no "antes" e cada passo revela o "depois" da peça em foco —
     é o câmera lenta: o simulador muda tudo num segundo, a narração mostra
     peça por peça, na ordem em que a energia chega.
   - acaoInicio/acaoFim: ação real no simulador (ex.: ['iniciar']).

   Os caminhos vêm da rede de verdade (lib/rede_grafo.js): a mesma busca
   que diz por onde a energia passa decide a ordem da narração. JS puro. */

import { estadosVisuais } from '../estados_painel.js';
import { caminho, caminhoAte, tipoDe, instDoNo, borneDoNo } from '../rede_grafo.js';
import { textoEvento } from './textos.js';
import { FIOS } from '../../dados/rede.js';
import { DUTS } from '../../dados/duts.js';
import { INSTANCIAS_PAINEL } from '../../dados/painel_bom.js';

const dois = n => String(n).padStart(2, '0');
const fio = (de, para) => FIOS.find(f => (f.de === de && f.para === para) || (f.de === para && f.para === de))?.id;
const fiosDe = pares => pares.map(([a, b]) => fio(a, b)).filter(Boolean);

/* Foto "depois" sintética: a foto atual com as mudanças da ação. */
function comMudancas(f, m) {
  const g = structuredClone(f);
  m(g);
  return g;
}

const PULAR = new Set(['borne', 'interface', 'desconhecido']);
const naPorta = inst => INSTANCIAS_PAINEL[inst]?.area === 'porta';

/* Converte os eventos de caminho() em passos: um passo por peça, com os
   fios que levaram a energia até ela. Repetições (as 50 posições, os 9
   laços) viram um passo único de "o mesmo vale para as outras". */
function passosDoCaminho(eventos, depois, { lote = null, titulo = '' } = {}) {
  const passos = [];
  let pendentes = [];
  const vistos = new Set();
  const loteFios = [];
  let primeiraDoLote = null;
  for (const ev of eventos) {
    if (ev.tipo === 'fio') { pendentes.push(ev.fio.id); continue; }
    const inst = ev.inst;
    const t = tipoDe(inst);
    const grupo = lote?.(inst, ev);
    if (grupo) {
      if (primeiraDoLote === null) primeiraDoLote = grupo;
      else if (primeiraDoLote !== grupo) { loteFios.push(...pendentes); pendentes = []; continue; }
    }
    if (PULAR.has(t) && !inst.startsWith('R-')) continue;
    const k = inst === 'KR' ? /^K\d+/.exec(borneDoNo(ev.de ?? ev.no))?.[0] : null;
    const chave = `${inst}|${k ?? ''}|${ev.tipo}|${['A1', 'A2'].includes(borneDoNo(ev.no ?? ev.de)) ? 'b' : ''}`;
    if (vistos.has(chave)) {
      // mesma peça de novo (outro polo): junta os fios no passo anterior dela
      const p = [...passos].reverse().find(x => x.chave === chave);
      if (p) p.fios.push(...pendentes);
      pendentes = [];
      continue;
    }
    vistos.add(chave);
    const sob = {};
    if (k) sob[k] = depois[k];
    if (depois[inst]) sob[inst] = depois[inst];
    passos.push({
      chave, titulo, foco: inst, sub: k, fios: pendentes, sobrepor: sob,
      texto: textoEvento(ev, depois), portaPainel: naPorta(inst) ? true : undefined,
    });
    pendentes = [];
  }
  if (pendentes.length && passos.length) passos[passos.length - 1].fios.push(...pendentes);
  if (loteFios.length) {
    passos.push({ titulo, foco: null, fios: loteFios, sobrepor: {}, texto: lote.texto, lote: true });
  }
  return passos;
}

const lotePosicoes = (inst) => {
  const m = /^(DP|P)-(\d\d)$/.exec(inst) ?? /^DUT-(\d\d)$/.exec(inst);
  return m ? Number(m[m.length - 1]) : null;
};
lotePosicoes.texto = 'Pelo pente de cada prateleira, a fase chega do mesmo jeito aos outros minidisjuntores e medidores: as 50 posições ficam energizadas, cada uma com o seu disjuntor e o seu medidor.';

// ═══════════════════════════ 1. partida do painel ═══════════════════════════
export function roteiroPartida(foto) {
  const depoisF = comMudancas(foto, g => {
    g.painel.Q0 = true; g.painel.QG = true; g.energizado = true; g.logica = true;
    g.boot = { ihm: true, arduino: true, esp: true };
    if (g.estado === 'DESLIGADO') g.estado = 'AGUARDA_START';
  });
  const depois = estadosVisuais(depoisF);
  const antes = estadosVisuais(foto);
  const T = 'Partida do painel';
  const passos = [
    { titulo: T, foco: 'X0:L', fios: [], sobrepor: {}, portaPainel: true,
      texto: 'Partida do painel. A rede de 220 volts da fábrica chega pelo cabo de entrada no borne X0: fase, neutro e terra. Daqui para a frente, tudo depende das chaves que o operador ligar.' },
    { titulo: T, foco: 'Q0', fios: fiosDe([['X0:L:2', 'Q0:1'], ['X0:N:2', 'Q0:3']]), sobrepor: { Q0: depois.Q0 },
      texto: 'O operador gira a manopla da porta para a posição I. A chave geral Q0 fecha os dois polos, fase e neutro, ao mesmo tempo.' },
    { titulo: T, foco: 'QG', fios: fiosDe([['Q0:2', 'QG:1'], ['Q0:4', 'QG:3']]), sobrepor: { QG: depois.QG },
      texto: 'Agora ele levanta a alavanca do disjuntor geral QG. Ele protege o cabo de entrada: se a corrente passar de 25 ampères por tempo demais, ele desarma sozinho.' },
    { titulo: T, foco: 'DR', fios: fiosDe([['QG:2', 'QF5:1'], ['QF5:1', 'DR:1'], ['QG:4', 'QF5:3'], ['QF5:3', 'DR:3']]), sobrepor: {},
      texto: textoEvento({ tipo: 'passa', inst: 'DR', de: 'DR:1' }, depois) },
  ];
  // fase: do DR para os circuitos do painel; o QF5 sai antes do DR, para o quadro de medição
  passos.push(...passosDoCaminho(caminho('DR:2', depois, { pot: ['L'] }), depois, { titulo: T }));
  passos.push(...passosDoCaminho(caminho('QF5:2', depois, { pot: ['L'] }), depois, { lote: lotePosicoes, titulo: T }));
  // neutro: volta pelo mesmo caminho
  const neutro = [...caminho('DR:4', depois, { pot: ['N'] }), ...caminho('QF5:4', depois, { pot: ['N'] })]
    .filter(e => e.tipo === 'fio').map(e => e.fio.id);
  passos.push({ titulo: T, foco: null, fios: neutro, sobrepor: {},
    texto: 'O neutro faz o caminho de volta pelos mesmos disjuntores de dois polos. Com fase e neutro chegando, os circuitos se fecham e a corrente pode circular.' });
  // 24 V e 5 V: as fontes ligam
  const vinte4 = caminho('PS1:+V', depois, { pot: ['24V', 'SIG', 'AN'] });
  const loteLacos = (inst, ev) => {
    if (inst === 'CPU' && /^A\d/.test(borneDoNo(ev.no ?? ''))) return borneDoNo(ev.no);
    const m = /^(TT-[A-Z0-9]+)$/.exec(inst) ?? /^R-(\d\d)$/.exec(inst);
    return m ? m[1] : null;
  };
  loteLacos.texto = 'Do mesmo jeito, os outros sensores de temperatura recebem 24 volts e fecham seus laços de 4 a 20 miliampères nos resistores do painel.';
  passos.push(...passosDoCaminho([...vinte4, ...caminho('PS1:+V2', depois, { pot: ['24V', 'SIG'] })], depois, { lote: loteLacos, titulo: T }));
  passos.push(...passosDoCaminho(caminho('PS2:+V', depois, { pot: ['5V'] }), depois, { titulo: T }));
  passos.push(
    { titulo: T, foco: 'IHM', fios: [], sobrepor: { IHM: depois.IHM }, portaPainel: false,
      texto: 'A IHM acende e mostra a tela de partida, enquanto o Arduino carrega o programa.' },
    { titulo: T, foco: 'CPU', fios: fiosDe([['CPU:TX2', 'IHM:RX'], ['IHM:TX', 'CPU:RX2']]), sobrepor: { CPU: depois.CPU }, portaPainel: true,
      texto: 'O Arduino Mega terminou de carregar: lê todas as entradas, confere a emergência, a porta e o limitador, e manda para a IHM a tela principal.' },
    { titulo: T, foco: 'ESP', fios: fiosDe([['CPU:TX1', 'NL-01:HV1'], ['NL-01:LV1', 'ESP:GPIO16'], ['ESP:GPIO21', 'REG:SDA'], ['RS-1:A', 'HUB:IN-A']]),
      sobrepor: { ESP: depois.ESP },
      texto: 'O ESP32 conectou no Wi-Fi, acertou o relógio pela rede, abriu o cartão de registro e começou a perguntar aos 50 medidores, pelo RS-485, quanto cada produto consome.' },
    { titulo: T, foco: 'S1', fios: [], sobrepor: {}, portaPainel: false,
      texto: 'Painel pronto. As bobinas dos contatores ainda estão sem os 24 volts: para habilitar, o operador aperta LIGA.' },
  );
  return { titulo: T, antes, depois, acaoInicio: ['ligarPainel'], acaoFim: null, passos };
}

// ═══════════════════════════ 2. LIGA: o selo do KM0 ═══════════════════════════
export function roteiroLiga(foto) {
  const antes = estadosVisuais(foto);
  const depois = estadosVisuais(comMudancas(foto, g => { g.km0 = true; }));
  const T = 'LIGA: o selo do KM0';
  const apertado = { ...antes, S1: { pressionado: true } };
  const ida = caminho('PS1:+V', apertado, { pot: ['24V', 'SIG'] })
    .filter(e => e.tipo !== 'para' || ['S1', 'KM0', 'SE', 'S2'].includes(e.inst));
  const passos = [
    { titulo: T, foco: 'S1', fios: [], sobrepor: { S1: { pressionado: true } }, portaPainel: false,
      texto: 'O operador aperta o botão LIGA. O contato normalmente aberto de S1 fecha enquanto o dedo estiver no botão.' },
    ...passosDoCaminho(ida.filter(e => e.tipo === 'fio' ? /SE|S1|S2|KM0/.test(e.fio.de + e.fio.para) : true), apertado, { titulo: T })
      .filter(p => ['SE', 'S2', 'S1', 'KM0'].includes(p.foco)),
    { titulo: T, foco: 'KM0', fios: fiosDe([['KM0:14', 'KM0:A1'], ['S2:12', 'KM0:13']]), sobrepor: { KM0: depois.KM0 }, portaPainel: true,
      texto: 'A bobina do KM0 recebe 24 volts: o eletroímã puxa a armadura, os contatos fecham. O contato auxiliar 13-14 fecha em paralelo com o botão LIGA: esse é o selo.' },
    { titulo: T, foco: 'S1', fios: [], sobrepor: { S1: { pressionado: false }, KM0: depois.KM0 }, portaPainel: false,
      texto: 'O operador solta o botão. O contato do LIGA abre, mas a corrente agora passa pelo selo 13-14: o KM0 continua ligado sozinho, até alguém apertar DESLIGA ou a emergência.' },
    ...passosDoCaminho(caminho('KM0:1', depois, { pot: ['24V', 'SIG'] }), depois, { titulo: T })
      .filter(p => p.foco !== 'KM0'),
    { titulo: T, foco: 'IHM', fios: [], sobrepor: {}, portaPainel: false,
      texto: 'Comando habilitado. Os 24 volts chegam até os relés K1 e K2 e ao limitador. Agora a IHM aceita iniciar o ciclo.' },
  ];
  return { titulo: T, antes, depois, acaoInicio: null, acaoFim: ['ligarComando'], passos };
}

// ═══════════════════════════ 3. início do ciclo ═══════════════════════════
export function roteiroIniciar(foto) {
  const antes = estadosVisuais(foto);
  const depoisF = comMudancas(foto, g => {
    g.estado = 'RODANDO';
    g.compressor.ligado = true;
    g.ventilador.ligado = true;
    g.ventilador.gira = true;
  });
  const depois = estadosVisuais(depoisF);
  const T = `Início do ciclo — ${foto.receita.nome}`;
  const dut = DUTS[0];
  const k = dois(dut.indice + 1);
  const passos = [
    { titulo: T, foco: 'IHM', fios: fiosDe([['IHM:TX', 'CPU:RX2']]), sobrepor: {}, portaPainel: false,
      texto: `O operador escolheu a receita ${foto.receita.nome} e tocou INICIAR na IHM. A tela manda o comando pela serial até o Arduino.` },
    { titulo: T, foco: 'CPU', fios: fiosDe([['DI-1:E3O', 'CPU:D40'], ['DI-1:E4O', 'CPU:D41'], ['DI-1:E5O', 'CPU:D42'], ['DI-1:E6O', 'CPU:D43'], ['DI-2:E9O', 'CPU:D46']]),
      sobrepor: {}, portaPainel: true,
      texto: 'O Arduino confere os intertravamentos antes de ligar qualquer coisa: porta fechada nos dois canais, emergência destravada, comando ligado e limitador normal. Tudo certo: começa a primeira etapa, descida até menos 20 graus.' },
    { titulo: T, foco: 'ESP', fios: fiosDe([['CPU:TX1', 'NL-01:HV1'], ['NL-01:LV1', 'ESP:GPIO16'], ['ESP:GPIO18', 'REG:SCK'], ['ESP:GPIO5', 'REG:CS']]), sobrepor: {},
      texto: 'O Arduino avisa o ESP32 pela serial. O ESP32 abre um arquivo novo no cartão, com data e hora do relógio DS3231, e o dashboard passa a mostrar o ensaio ao vivo.' },
    { titulo: T, foco: 'KR', sub: 'K4', fios: fiosDe([['CPU:D25', 'KR:IN4']]), sobrepor: { K4: depois.K4 },
      texto: 'Primeiro o ar precisa circular. O Arduino liga a saída D25: o relé de interface K4 energiza a bobina e o contato fecha.' },
    ...passosDoCaminho(caminho('KR:K4-NA', depois, { pot: ['L'] }), depois, { titulo: T }).filter(p => p.foco !== 'KR'),
    { titulo: T, foco: 'KR', sub: 'K3', fios: fiosDe([['CPU:D24', 'KR:IN3']]), sobrepor: { K3: depois.K3 },
      texto: 'Agora o Arduino liga K3, que alimenta a solenoide de líquido.' },
    ...passosDoCaminho(caminho('KR:K3-NA', depois, { pot: ['L'] }), depois, { titulo: T }).filter(p => p.foco !== 'KR'),
    { titulo: T, foco: 'KR', sub: 'K1', fios: fiosDe([['CPU:D22', 'KR:IN1']]), sobrepor: { K1: depois.K1 },
      texto: 'O ar está a 25 graus e o alvo é menos 20: o controle pede frio. O Arduino liga K1, que leva os 24 volts do KM0 para a bobina do contator do compressor.' },
    ...passosDoCaminho(caminho('KR:K1-NA', depois, { pot: ['SIG'] }), depois, { titulo: T }).filter(p => p.foco !== 'KR'),
    { titulo: T, foco: 'KM1', fios: [], sobrepor: { KM1: depois.KM1 },
      texto: 'A bobina do KM1 está energizada: a armadura desce, os contatos de força fecham, e o auxiliar 13-14 avisa o Arduino pela entrada E10 que o contator realmente fechou.' },
    ...passosDoCaminho(caminho('KM1:2', depois, { pot: ['L'] }), depois, { titulo: T }).filter(p => p.foco !== 'KM1'),
    { titulo: T, foco: 'KR', sub: 'K2', fios: fiosDe([['CPU:D23', 'KR:IN2']]), sobrepor: { K2: depois.K2 },
      texto: 'O Arduino liga K2. O caminho da bobina do KM2 passa antes pelo relé do limitador: quem garante a segurança da resistência não é o Arduino.' },
    ...passosDoCaminho(caminho('LIM:3', depois, { pot: ['SIG'] }), depois, { titulo: T }).filter(p => p.foco !== 'KR'),
    { titulo: T, foco: 'KM2', fios: [], sobrepor: { KM2: depois.KM2 },
      texto: 'O KM2 fecha: a resistência fica liberada. Mas quem decide se ela esquenta é o relé de estado sólido, comandado pelo controle do Arduino.' },
    { titulo: T, foco: 'SSR-01', fios: fiosDe([['CPU:D9', 'SSR-01:3+']]), sobrepor: { 'SSR-01': depois['SSR-01'] },
      texto: 'Na descida para menos 20, o controle deixa a resistência em zero: o SSR fica sem pulsos. Ela só vai trabalhar quando o ar chegar perto do alvo, corrigindo o excesso de frio com precisão.' },
    { titulo: T, foco: `P-${k}`, fios: [...caminhoAte('QF5:2', `DUT-${k}:L`, depois, { pot: ['L'] }).filter(e => e.tipo === 'fio').map(e => e.fio.id)],
      sobrepor: {},
      texto: `Os 50 produtos já estão ligados pelos seus minidisjuntores. Para o ${dut.id}, por exemplo, a fase sai do QF5, passa pelo DR dos produtos, pelo disjuntor da prateleira, pelo minidisjuntor DP-${k}, atravessa o medidor P-${k} e chega à tomada dele, dentro da câmara.` },
    { titulo: T, foco: 'HUB', fios: (caminhoAte('HUB:S1A', `P-${k}:A`, depois, { pot: ['RS485'] }) ?? []).filter(e => e.tipo === 'fio').map(e => e.fio.id),
      sobrepor: {},
      texto: `A cada 2 segundos o ESP32 pergunta ao medidor P-${k}, pelo RS-485, a tensão, a corrente e a potência do produto. Se a potência sair da faixa no frio ou no calor, o produto é reprovado e fica registrado.` },
    { titulo: T, foco: 'R-01', fios: fiosDe([['PS1:+V', 'XP:X3:1:1'], ['XP:X3:2:1', 'R-01:1'], ['R-01:1', 'CPU:A0']]),
      sobrepor: {},
      texto: 'O sensor do ar insuflado manda a temperatura como uma corrente de 4 a 20 miliampères. O resistor de 250 ohms transforma em tensão, o Arduino lê na entrada A0 a cada segundo e o controle corrige compressor e resistência.' },
    { titulo: T, foco: 'H2', fios: fiosDe([['KR:K7-NA', 'H2:X1']]), sobrepor: { K7: depois.K7, H2: depois.H2 }, portaPainel: false,
      texto: 'Por fim, o relé K7 acende o sinaleiro verde: ensaio em andamento. A partir daqui, o ciclo continua em tempo real.' },
  ];
  return { titulo: T, antes, depois, acaoInicio: null, acaoFim: ['iniciar'], passos };
}

// ═══════════════════════════ 4. emergência ═══════════════════════════
export function roteiroEmergencia(foto) {
  const antes = estadosVisuais(foto);
  const depoisF = comMudancas(foto, g => {
    g.emergencia = true; g.km0 = false;
    g.compressor.ligado = false; g.aquecDuty = 0;
    if (g.estado === 'RODANDO') g.estado = 'EMERGENCIA';
    g.alarmes = [...g.alarmes, { id: 'EMERG', nivel: 'falha', texto: 'Emergência acionada' }];
  });
  const depois = estadosVisuais(depoisF);
  const T = 'Emergência';
  const passos = [
    { titulo: T, foco: 'SE', fios: [], sobrepor: { SE: depois.SE }, portaPainel: false,
      texto: 'O operador soca o botão de emergência. O cogumelo trava apertado e os dois contatos normalmente fechados abrem, com ação positiva: mesmo com um contato colado, a mola força a abertura.' },
    { titulo: T, foco: 'KM0', fios: fiosDe([['PS1:+V', 'SE:11'], ['SE:12', 'S2:11']]), sobrepor: { KM0: depois.KM0 }, portaPainel: true,
      texto: 'O primeiro contato da emergência está em série com a bobina do KM0. Sem os 24 volts, a mola empurra a armadura de volta: o KM0 abre e o selo se desfaz.' },
    { titulo: T, foco: 'KM1', fios: fiosDe([['KM0:2', 'KR:K1-COM']]), sobrepor: { KM1: depois.KM1 },
      texto: 'O KM0 alimentava as bobinas do KM1 e do KM2. Elas perdem a tensão no mesmo instante: o KM1 abre e o compressor para, sem depender do Arduino.' },
    { titulo: T, foco: 'KM2', fios: fiosDe([['KM0:2', 'LIM:3']]), sobrepor: { KM2: depois.KM2, 'SSR-01': depois['SSR-01'] },
      texto: 'O KM2 também abre: a resistência fica desligada mesmo se o relé de estado sólido estiver em curto.' },
    { titulo: T, foco: 'CPU', fios: fiosDe([['SE:22', 'DI-1:E5'], ['DI-1:E5O', 'CPU:D42']]), sobrepor: { CPU: depois.CPU },
      texto: 'O segundo contato da emergência avisa o Arduino pela entrada E5. Ele não precisa desligar nada, isso já aconteceu pelos fios. Ele registra o motivo e para o ciclo.' },
    { titulo: T, foco: 'H4', fios: fiosDe([['KR:K9-NA', 'H4:X1']]), sobrepor: { K9: depois.K9, H4: depois.H4, H2: depois.H2, K7: depois.K7 }, portaPainel: false,
      texto: 'O sinaleiro vermelho acende, a IHM mostra o alarme e o ESP32 grava o evento no registro com data e hora.' },
    { titulo: T, foco: 'SE', fios: [], sobrepor: {}, portaPainel: false,
      texto: 'Para voltar: resolver o problema, girar o cogumelo para destravar e apertar LIGA de novo. O ciclo não volta sozinho.' },
  ];
  return { titulo: T, antes, depois, acaoInicio: null, acaoFim: ['socarEmergencia'], passos };
}

// ═══════════════════════════ 5. a energia até um produto ═══════════════════════════
export function roteiroProduto(foto, dutId) {
  const estados = estadosVisuais(foto);
  const d = DUTS.find(x => x.id === dutId) ?? DUTS[0];
  const k = dois(d.indice + 1);
  const T = `A energia até o ${d.id}`;
  const ev = caminhoAte('X0:L:2', `${d.id}:L`, { ...estados, ...Object.fromEntries(['Q0', 'QG', 'DR', 'QF5', 'DR-P1', 'DR-P2', `FQ-${d.prateleira}`, `DP-${k}`].map(i => [i, { fechado: true }])) }, { pot: ['L'] });
  const passos = [
    { titulo: T, foco: 'X0:L', fios: [], sobrepor: {}, portaPainel: true,
      texto: `Vamos seguir a fase da entrada do painel até o ${d.id}, na prateleira ${d.prateleira}. O caminho é o mesmo para qualquer uma das 50 posições; só mudam o minidisjuntor e o medidor.` },
    ...(ev ? passosDoCaminho(ev, estados, { titulo: T }) : []),
    { titulo: T, foco: `P-${k}`, fios: (caminhoAte('HUB:S1A', `P-${k}:A`, estados, { pot: ['RS485'] })
      ?? caminhoAte('HUB:S2A', `P-${k}:A`, estados, { pot: ['RS485'] }) ?? caminhoAte('HUB:S3A', `P-${k}:A`, estados, { pot: ['RS485'] }) ?? [])
      .filter(e => e.tipo === 'fio').map(e => e.fio.id),
      sobrepor: {},
      texto: `O medidor P-${k} responde no endereço ${d.indice + 1} do RS-485. O ESP32 lê tensão, corrente, potência e energia, compara com a faixa do produto e grava.` },
  ];
  return { titulo: T, antes: estados, depois: estados, acaoInicio: null, acaoFim: null, passos };
}

export const ROTEIROS = { partida: roteiroPartida, liga: roteiroLiga, iniciar: roteiroIniciar, emergencia: roteiroEmergencia, produto: roteiroProduto };
export { instDoNo };
