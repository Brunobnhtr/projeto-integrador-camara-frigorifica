/* O que dizer de cada peça quando a energia chega nela.

   Texto curto, falado: o que a peça É e o que ela está FAZENDO agora
   (deixando passar, segurando, recebendo, medindo). JS puro. */

import { INSTANCIAS_PAINEL } from '../../dados/painel_bom.js';
import { INSTANCIAS_CAMARA } from '../../dados/camara_bom.js';
import { PECAS } from '../../dados/catalogo/index.js';
import { ENTRADAS, SAIDAS_RELE, ANALOGICAS } from '../../dados/painel_io.js';
import { tipoDe, borneDoNo } from '../rede_grafo.js';

const linha = inst => INSTANCIAS_PAINEL[inst] ?? INSTANCIAS_CAMARA[inst];
const funcao = inst => linha(inst)?.funcao ?? PECAS[linha(inst)?.peca]?.nome ?? inst;
/* versão para a voz: soletra as siglas que o sintetizador leria errado */
const fala = s => s
  .replace(/\bQF(\d)/g, 'Q F $1').replace(/\bKM(\d)/g, 'K M $1').replace(/\bQ0\b/g, 'Q zero').replace(/\bQG\b/g, 'Q G')
  .replace(/\bDR-P(\d)/g, 'D R P $1').replace(/\bDR\b/g, 'D R').replace(/\bFQ-(\d)/g, 'F Q $1').replace(/\bDP-0?(\d+)/g, 'D P $1')
  .replace(/\bP-0?(\d+)/g, 'P $1').replace(/\bPS(\d)/g, 'P S $1').replace(/\bESP32\b/g, 'E S P 32').replace(/\bN1040\b/g, 'N mil e quarenta')
  .replace(/\bRS-485\b/g, 'R S 485').replace(/\b([SHKDAE])(\d+)\b/g, '$1 $2').replace(/DUT-0?(\d+)/g, 'produto $1')
  .replace(/\bIHM\b/g, 'I H M').replace(/\bPI\b/g, 'P I').replace(/−/g, 'menos ').replace(/(\d),(\d)/g, '$1 vírgula $2');

const CARGAS_CAMARA = {
  'UC-01': 'Chegou ao compressor, na casa de máquinas: ele parte e começa a bombear o refrigerante. É o frio começando.',
  'VT-01': 'Chegou ao ventilador do plenum: ele acelera e passa a circular o ar por todo o rack.',
  'SV-01': 'Chegou à bobina da solenoide de líquido: ela abre e deixa o refrigerante ir para o evaporador.',
  'RA-01': 'Chegou à resistência aletada, abaixo do evaporador: ela esquenta o ar que passa por ela.',
  'LUZ-1': 'Chegou à luminária da câmara.',
  'LUZ-2': 'Chegou à segunda luminária.',
  PORTA: 'Chegou ao filme aquecido do visor da porta: ele impede o vidro de embaçar no frio.',
};

/* Texto de um evento do caminho da energia. */
export function textoEvento(ev) {
  const inst = ev.inst;
  const t = tipoDe(inst);
  const b = borneDoNo(ev.no ?? ev.de ?? '');
  const passa = ev.tipo === 'passa';
  const k = inst === 'KR' ? /^K\d+/.exec(borneDoNo(ev.de ?? ev.no))?.[0] : null;

  if (k) {
    const r = SAIDAS_RELE.find(x => x.rele === k);
    return passa
      ? `Relé de interface ${k}, ${r?.funcao}. O Arduino energizou a bobina dele: o contato fechou e a energia passa.`
      : `Relé de interface ${k}, ${r?.funcao}. O contato está aberto: a energia espera aqui até o Arduino mandar ligar.`;
  }
  switch (t) {
    case 'seccionadoraDin':
      return passa ? 'Chave geral Q0 fechada: a fase e o neutro atravessam e seguem para o disjuntor geral.'
        : 'Chave geral Q0 aberta: o painel inteiro está sem energia daqui para a frente.';
    case 'drDin':
      return passa ? `${inst}, interruptor diferencial. Ele compara a corrente que vai pela fase com a que volta pelo neutro; se faltarem 30 miliampères, alguém está levando choque, e ele desliga.`
        : `${inst} desligado: a energia para aqui.`;
    case 'disjuntorDin':
      return passa ? `${inst}, ${funcao(inst)}. Alavanca em cima, contato fechado: a energia passa.`
        : `${inst}, ${funcao(inst)}. Está desligado: a energia para aqui.`;
    case 'contatorDin':
      if (b === 'A1' || b === 'A2') return `Bobina do ${inst} recebe 24 volts: o eletroímã puxa a armadura e todos os contatos fecham juntos.`;
      if (b === '13' || b === '14') return passa ? `Contato auxiliar do ${inst} fechado: sinal de que o contator está ligado.` : `Contato auxiliar do ${inst} aberto.`;
      return passa ? `${inst}, ${funcao(inst)}. Contatos fechados: a energia atravessa.`
        : `${inst}, ${funcao(inst)}. Os contatos estão abertos: a energia espera aqui até a bobina receber 24 volts.`;
    case 'ssrDissipador':
      return passa ? 'Relé de estado sólido conduzindo: a resistência recebe 220 volts nos pulsos que o Arduino manda.'
        : 'Relé de estado sólido desligado: ele só conduz quando o Arduino manda pulsos pela saída D9.';
    case 'fonteDin': {
      const v = PECAS[linha(inst).peca].eletrica.Vout;
      return `${inst}, ${funcao(inst)}. Recebe 220 volts alternados e entrega ${v} volts contínuos.`;
    }
    case 'controladorPorta':
      if (b === '1' || b === '2') return 'Limitador N1040 recebe energia e liga: ele mede o corpo da resistência o tempo todo, sem depender do Arduino.';
      if (b === '9' || b === '10') return 'O laço do sensor do limitador passa por dentro do N1040: ele lê a temperatura do corpo da resistência.';
      return passa ? 'Relé do limitador fechado: temperatura normal, ele libera o caminho para a bobina do KM2.'
        : 'Relé do limitador aberto: a resistência passou de 95 graus e ele cortou o caminho.';
    case 'medidorPzem':
      return `Medidor ${inst}. A fase do produto passa por dentro dele: ele mede tensão, corrente e potência, e responde ao ESP32 pelo RS-485.`;
    case 'botao':
      if (inst === 'S2') return passa ? 'Botão desliga, S2: contato normalmente fechado, deixa passar.' : 'Botão desliga apertado: o contato abriu.';
      if (inst === 'S1') return passa ? 'Botão liga apertado: o contato fechou e a energia passa para a bobina do KM0.'
        : 'Botão liga, S1: contato normalmente aberto. A energia espera aqui até o operador apertar.';
      return passa ? `Botão ${inst} apertado: o contato fechou.` : `Botão ${inst}: contato aberto, esperando o operador.`;
    case 'emergencia':
      return passa ? 'Botão de emergência destravado: os dois contatos normalmente fechados deixam a energia passar.'
        : 'Emergência acionada: os contatos normalmente fechados abriram e a energia para aqui.';
    case 'borne':
      if (inst.startsWith('R-')) {
        const a = ANALOGICAS.find(x => x.shunt === inst);
        return `Resistor de 250 ohms do laço de ${a.sensor}: a corrente de 4 a 20 miliampères vira 1 a 5 volts na entrada ${a.pino} do Arduino.`;
      }
      return `Borne ${inst}.`;
    case 'placaDin': {
      if (inst === 'DI-1' || inst === 'DI-2') {
        const en = ENTRADAS.find(x => x.modulo === inst && x.entrada === b);
        return en ? `Entrada ${en.entrada} do Arduino: ${en.funcao}. O optoacoplador acende e o Arduino lê nível alto.` : `Módulo de entradas ${inst} alimentado.`;
      }
      return `${inst}, ${funcao(inst)}, alimentado.`;
    }
    case 'arduinoMega':
      return b === '5V' ? 'O Arduino Mega recebe 5 volts e liga: começa a carregar o programa.' : `Entrada ${b} do Arduino.`;
    case 'esp32': return 'O ESP32 recebe 5 volts e liga: começa a conectar no Wi-Fi.';
    case 'ihmNextion': return 'A IHM Nextion recebe 5 volts: a tela acende.';
    case 'moduloRele': return 'O módulo de relés de interface recebe 5 volts para as bobinas.';
    case 'sinaleiro': return `Sinaleiro ${inst}, ${funcao(inst)}: acende.`;
    case 'ventiladorPainel': return 'O ventilador do painel liga: tira o calor do relé de estado sólido e das fontes.';
    case 'sensorPT100': return `Sensor ${inst}: o transmissor regula a corrente do laço entre 4 e 20 miliampères conforme a temperatura do ponto onde ele está.`;
    case 'pressostato':
      return passa ? `${inst === 'PAP' ? 'Pressostato de alta' : 'Pressostato de baixa'} fechado: pressão normal, o caminho continua.`
        : `${inst === 'PAP' ? 'Pressostato de alta' : 'Pressostato de baixa'} aberto: pressão fora do normal, o caminho para aqui.`;
    case 'chavePorta':
      return passa ? 'Chave da porta da câmara: porta fechada, contato fechado.' : 'Chave da porta: porta aberta, contato aberto.';
    case 'produto':
      return `Chegou à tomada do ${inst}: o produto liga e começa a consumir. Cada watt passa pelo medidor da posição dele.`;
    default:
      if (CARGAS_CAMARA[inst]) return CARGAS_CAMARA[inst];
      return `${inst}, ${funcao(inst)}.`;
  }
}

export const paraFala = fala;
