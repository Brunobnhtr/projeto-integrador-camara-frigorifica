/* As 50 posições de ensaio, geradas de forma determinística.

   Os tipos são embaralhados com semente fixa e distribuídos por prateleira
   → fileira → coluna, para o rack parecer um laboratório de verdade (cada
   prateleira com um mix) e sempre sair igual.

   O canal de medição (fusível, INA3221, barramento) é calculado por
   lib/canais.js. O status (aguardando / em ensaio / aprovado /
   falhou) também não: é estado da simulação. */

import { CAMARA, centroPosicao } from './camara.js';
import { MIX_DUT, PREFIXO_SERIE } from './tipos_dut.js';
import { criarRng, embaralhar } from '../lib/rng.js';

const SEMENTE_RACK = 2026;

function gerar() {
  const rng = criarRng(SEMENTE_RACK);
  const tipos = embaralhar(Object.entries(MIX_DUT).flatMap(([t, n]) => Array(n).fill(t)), rng);
  const contador = {};
  const r = CAMARA.rack;
  const lista = [];
  let i = 0;
  for (let p = 0; p < r.prateleiras; p++) {
    for (let f = 0; f < r.fileiras; f++) {
      for (let c = 0; c < r.colunas; c++) {
        const tipo = tipos[i];
        contador[tipo] = (contador[tipo] || 0) + 1;
        const n = i + 1;
        lista.push({
          id: `DUT-${String(n).padStart(2, '0')}`,
          indice: i,
          tipo,
          prateleira: p + 1, fileira: f + 1, coluna: c + 1,
          pos: centroPosicao(p, f, c),
          serie: `${PREFIXO_SERIE[tipo]}-26${String(1000 + contador[tipo] * 7 + n).padStart(5, '0')}`,
          neutro: `N-P${p + 1}`,
        });
        i++;
      }
    }
  }
  return lista;
}

export const DUTS = gerar();
export const DUT_POR_ID = Object.fromEntries(DUTS.map(d => [d.id, d]));

/* Dois defeitos latentes, para a demonstração mostrar o ensaio pegando falha.
   Escolhidos de forma determinística: a 1ª placa de controle e o 1º módulo de
   relé do rack. O simulador lê esta tabela; o validador cobra que o ciclo
   termine com exatamente estes dois reprovados. */
const primeiro = tipo => DUTS.find(d => d.tipo === tipo).id;

export const DEFEITOS_SEMEADOS = [
  {
    dut: primeiro('placa-ctrl'),
    modo: 'fuga_no_frio',
    descricao: 'Solda fria com fuga na fonte interna: abaixo de −5 °C a potência de entrada sobe ~35 %.',
    condicao: { abaixoDe: -5 }, efeito: { fatorP: 1.35 },
  },
  {
    dut: primeiro('rele-4ch'),
    modo: 'comum_aberto_no_calor',
    descricao: 'Solda fria no comum das bobinas, que abre por dilatação acima de +55 °C: o módulo para de consumir (0 W no medidor).',
    condicao: { acimaDe: 55 }, efeito: { fatorP: 0 },
  },
];
