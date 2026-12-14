/* Os modos de falha que um produto pode apresentar no ensaio térmico, e o
   sorteio de cada ensaio.

   A cada INICIAR o simulador sorteia de 2 a 6 produtos com defeito latente,
   em posições e com modos de falha diferentes. Cada modo:
     fase      'frio' | 'quente' — quando o defeito se manifesta
     tipos     os tipos de produto em que ele faz sentido (dados/tipos_dut.js)
     efeito    { fatorP }  multiplica a potência de entrada (0 = parou)
               { rthMult } multiplica a resistência térmica (o corpo esquenta)
     causa     a explicação técnica, para o relatório

   O limiar de temperatura (condição) é calculado para a receita do ensaio,
   a partir da temperatura de CORPO que o produto alcança no patamar
   (ar + Rth·P): assim todo defeito sorteado se manifesta. Só entram modos
   que a receita consegue provocar (um ensaio só de frio não sorteia falha
   de calor). JS puro. */

import { DUTS } from '../dados/duts.js';
import { TIPOS_DUT } from '../dados/tipos_dut.js';

export const MODOS_FALHA = {
  fuga_frio: {
    nome: 'Fuga na fonte interna no frio', fase: 'frio', efeito: { fatorP: 1.35 },
    tipos: ['placa-ctrl', 'condic-sinal', 'fonte-ac', 'driver-led-ac'],
    causa: 'Solda fria no estágio de entrada da fonte: com a contração do frio, aparece uma fuga de corrente e o consumo sobe cerca de 35 %.',
  },
  nao_parte_frio: {
    nome: 'Fonte não parte no frio', fase: 'frio', efeito: { fatorP: 0 },
    tipos: ['fonte-ac', 'driver-led-ac', 'placa-ctrl'],
    causa: 'O capacitor eletrolítico perde capacitância em temperatura negativa e a fonte chaveada não consegue partir: o produto para de consumir (0 W).',
  },
  intermitente_frio: {
    nome: 'Contato intermitente no conector', fase: 'frio', efeito: { fatorP: 0 },
    tipos: ['sensor-ac', 'rele-4ch', 'condic-sinal'],
    causa: 'O terminal do conector contrai no frio e perde a pressão de contato: a alimentação abre e o medidor passa a ler 0 W.',
  },
  capacitor_quente: {
    nome: 'Capacitor de saída com ESR alto', fase: 'quente', efeito: { fatorP: 1.3 },
    tipos: ['fonte-ac', 'driver-led-ac', 'placa-ctrl', 'condic-sinal'],
    causa: 'Capacitor eletrolítico envelhecido (ESR alto): no calor ele dissipa mais e a fonte compensa puxando cerca de 30 % a mais da rede.',
  },
  comum_aberto_quente: {
    nome: 'Comum das bobinas abre no calor', fase: 'quente', efeito: { fatorP: 0 },
    tipos: ['rele-4ch'],
    causa: 'Solda fria no comum das bobinas, que abre pela dilatação térmica: o módulo para de consumir (0 W no medidor).',
  },
  bobina_curto_quente: {
    nome: 'Espiras em curto na bobina', fase: 'quente', efeito: { fatorP: 1.5 },
    tipos: ['rele-4ch'],
    causa: 'O verniz da bobina cede no calor e algumas espiras entram em curto: a impedância cai e a corrente sobe cerca de 50 %.',
  },
  deriva_quente: {
    nome: 'Deriva do circuito no calor', fase: 'quente', efeito: { fatorP: 0.7 },
    tipos: ['sensor-ac', 'condic-sinal'],
    causa: 'O oscilador/regulador interno sai do ponto de operação com a temperatura: o circuito trabalha reduzido e o consumo cai cerca de 30 %.',
  },
  pasta_termica_quente: {
    nome: 'Dissipação ruim no regulador', fase: 'quente', efeito: { rthMult: 5 },
    tipos: ['fonte-ac', 'driver-led-ac', 'placa-ctrl'],
    causa: 'Pasta térmica seca entre o regulador e o dissipador: o calor não sai e o corpo do produto passa da temperatura máxima.',
  },
};

/* fases que a receita alcança, e o ar de cada uma (os patamares julgados) */
export function fasesDaReceita(etapas) {
  const sps = etapas.filter(e => e.avalia).map(e => e.sp);
  const f = {};
  const frio = Math.min(...sps), quente = Math.max(...sps);
  if (frio <= 10) f.frio = frio;
  if (quente >= 35) f.quente = quente;
  return f;
}

/* o limiar para o produto: a meio caminho entre 25 °C e o corpo no patamar */
function condicao(modo, tipo, fases) {
  const t = TIPOS_DUT[tipo];
  const corpo = ar => ar + t.rthKW * t.pNomW;
  if (modo.fase === 'frio') return { abaixoDe: Math.round(corpo(fases.frio) + 0.35 * (25 - corpo(fases.frio))) };
  return { acimaDe: Math.round(corpo(fases.quente) - 0.35 * (corpo(fases.quente) - 25)) };
}

const fmtCond = c => (c.abaixoDe !== undefined ? `corpo abaixo de ${c.abaixoDe} °C` : `corpo acima de ${c.acimaDe} °C`);

/* Sorteia os defeitos de um ensaio: de 2 a 6 produtos, posições e modos
   diferentes. `aleatorio` é uma função () → [0, 1) (Math.random). */
export function sortearDefeitos(etapas, aleatorio = Math.random) {
  const fases = fasesDaReceita(etapas);
  const cabe = id => Object.entries(MODOS_FALHA).filter(([, m]) => fases[m.fase] !== undefined && m.tipos.includes(id));
  const candidatos = DUTS.filter(d => cabe(d.tipo).length);
  const n = Math.min(candidatos.length, 2 + Math.floor(aleatorio() * 5));      // 2 a 6
  const escolhidos = [];
  const lista = [...candidatos];
  while (escolhidos.length < n && lista.length) {
    const d = lista.splice(Math.floor(aleatorio() * lista.length), 1)[0];
    const opcoes = cabe(d.tipo);
    const [modoId, m] = opcoes[Math.floor(aleatorio() * opcoes.length)];
    const c = condicao(m, d.tipo, fases);
    escolhidos.push({
      dut: d.id, modo: modoId, nome: m.nome, fase: m.fase, causa: m.causa,
      condicao: c, efeito: m.efeito,
      descricao: `${m.nome}: ${m.causa} (manifesta-se com o ${fmtCond(c)}).`,
    });
  }
  return escolhidos.sort((a, b) => a.dut.localeCompare(b.dut));
}
