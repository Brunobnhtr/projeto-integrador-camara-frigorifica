/* Dimensionamento elétrico dos dois quadros (220 V monofásico).

   Regra de cada circuito (NBR 5410): Ib ≤ In ≤ Iz.
     Ib — corrente de projeto (soma das cargas)
     In — corrente nominal do disjuntor
     Iz — capacidade do cabo: método B1 (eletroduto/canaleta), 2 condutores
          carregados, PVC, corrigida para 40 °C dentro do quadro (× 0,87)
   Fontes: carga ≤ 80 % da corrente nominal.
   Produtos (bivolt, 220 V por posição):
     - corrente no pior caso: maior potência da faixa da câmara, tensão da
       rede a −10 % (198 V) e o fator de potência do produto;
     - minidisjuntor da posição: C 2 A em TODAS as posições (como na
       fábrica); o produto tem de puxar no máximo 80 % dele;
     - DR: a fuga somada das fontes chaveadas (≈ 0,25 mA cada, pelo filtro)
       tem de ficar abaixo de 30 % da sensibilidade (9 mA de 30 mA), senão
       o DR desarma à toa — por isso são dois DRs para os produtos.

   JS puro: o validador e as fichas usam as mesmas contas. */

import { PECAS } from '../dados/catalogo/index.js';
import { INSTANCIAS_PAINEL } from '../dados/painel_bom.js';
import { DUTS } from '../dados/duts.js';
import { TIPOS_DUT } from '../dados/tipos_dut.js';

const V = 220;
const V_MIN = 198;                    // rede a −10 %
const FP_FONTE = 0.6;                 // fonte sem PFC: corrente de entrada maior que P/V
const FATOR_40C = 0.87;
const IZ_B1 = { 0.5: 9, 0.75: 11, 1: 14, 1.5: 17.5, 2.5: 24, 4: 32, 6: 41 };
export const iz = secao => IZ_B1[secao] * FATOR_40C;

export const DISJUNTOR_POSICAO_A = 2;   // minidisjuntor C 2 A, o mesmo em todas as posições
export const FUGA_POR_PRODUTO_MA = 0.25;
const FUGA_LIMITE = 0.3;              // fração de IΔn
const CONSUMO_PZEM_W = 0.5;
const FAIXA_ENSAIO = [-20, 85];       // a câmara inteira, não só a receita padrão

const eletricaDe = inst => PECAS[INSTANCIAS_PAINEL[inst].peca].eletrica;
const pinFonte = inst => eletricaDe(inst).Pin / (V * FP_FONTE);

/* Maior potência e maior corrente do tipo de produto na faixa da câmara. */
export function maximoTipo(tipo) {
  const t = TIPOS_DUT[tipo];
  const pMax = Math.max(...FAIXA_ENSAIO.map(T => t.pNomW * (1 + t.coefP * (T - 25))));
  return { pMax, iMax: pMax / (V_MIN * t.fp) };
}

const CARGAS_24V = [
  { nome: 'Bobinas KM1 e KM2 (2 × 2,9 W)', I: 2 * 2.9 / 24 },
  { nome: 'Sinaleiros H1–H5 (5 × 20 mA)', I: 5 * 0.02 },
  { nome: 'Luminárias da câmara (2 × 6 W)', I: 2 * 6 / 24 },
  { nome: 'Visor aquecido da porta (18 W)', I: 18 / 24 },
  { nome: 'Laços 4–20 mA dos 9 sensores (máx. 22,5 mA)', I: 9 * 0.0225 },
  { nome: 'Entradas optoacopladas (11 × 10 mA)', I: 11 * 0.01 },
  { nome: 'Ventilador do painel', I: 0.15 },
];
const CARGAS_5V = [
  { nome: 'Arduino Mega', I: 0.1 },
  { nome: 'ESP32 (pico do Wi-Fi)', I: 0.5 },
  { nome: 'IHM Nextion 7"', I: 0.51 },
  { nome: 'Bobinas de 10 relés de interface (72 mA cada)', I: 10 * 0.072 },
  { nome: 'Entradas (lado 5 V), nível lógico, RS-485 isolado', I: 0.1 },
  { nome: 'Relógio + cartão microSD (gravando)', I: 0.1 },
];

export function calcularEletrica() {
  const produtos = DUTS.map(d => ({ id: d.id, tipo: d.tipo, prateleira: d.prateleira, ...maximoTipo(d.tipo) }));
  const iProdutos = produtos.reduce((s, c) => s + c.iMax, 0);
  const pProdutos = produtos.reduce((s, c) => s + c.pMax, 0);
  const iPzem = DUTS.length * CONSUMO_PZEM_W / (V * 0.5);

  const fontes = [
    { inst: 'PS1', nome: '24 V do comando', itens: CARGAS_24V },
    { inst: 'PS2', nome: '5 V da lógica', itens: CARGAS_5V },
  ].map(f => {
    const e = eletricaDe(f.inst);
    const carga = f.itens.reduce((s, c) => s + c.I, 0);
    return { ...f, Vout: e.Vout, Iout: e.Iout, carga, uso: carga / e.Iout, ok: carga <= 0.8 * e.Iout };
  });

  const circ = (id, desc, cargas, secao, extra = {}) => {
    const e = eletricaDe(id);
    const Ib = cargas.reduce((s, c) => s + c.I, 0);
    const Iz = iz(secao);
    return { id, desc, cargas, Ib, In: e.In, curva: e.curva, secao, Iz, ok: Ib <= e.In && e.In <= Iz, ...extra };
  };

  const circuitos = [
    circ('QF1', 'Compressor', [{ nome: 'Compressor ¾ HP (regime)', I: 4.5 }], 1.5, {
      partida: 25, nota: 'Partida ≈ 25 A; curva D só dispara instantâneo acima de 10 × In = 100 A.',
      okPartida: 25 < 10 * eletricaDe('QF1').In,
    }),
    circ('QF2', 'Resistência de 2 kW', [{ nome: 'Resistência aletada 2 kW', I: 2000 / V }], 2.5),
    circ('QF3', 'Ventilador e solenoide', [
      { nome: 'Ventilador EC 80 W (fp 0,9)', I: 80 / (V * 0.9) },
      { nome: 'Bobina da solenoide 10 W', I: 10 / (V * 0.9) },
    ], 1.5),
    circ('QF4', 'Fontes e limitador', [
      { nome: 'PS1 — fonte 24 V do comando', I: pinFonte('PS1') },
      { nome: 'PS2 — fonte 5 V da lógica', I: pinFonte('PS2') },
      { nome: 'Limitador N1040', I: 0.03 },
    ], 1.5),
    circ('QF5', 'Quadro de medição (50 produtos)', [
      { nome: `50 produtos no pior caso (${pProdutos.toFixed(0)} W, 198 V)`, I: iProdutos },
      { nome: '50 medidores PZEM-016 (0,5 W cada)', I: iPzem },
    ], 2.5),
  ];
  const geral = circ('QG', 'Alimentador do painel', circuitos.flatMap(c => c.cargas), 4);
  const dr = { id: 'DR', In: eletricaDe('DR').In, ok: eletricaDe('DR').In >= eletricaDe('QG').In };

  const prateleiras = [1, 2, 3, 4, 5].map(p => {
    const cs = produtos.filter(c => c.prateleira === p);
    const Ib = cs.reduce((s, c) => s + c.iMax, 0);
    const e = eletricaDe(`FQ-${p}`);
    return { id: `FQ-${p}`, prateleira: p, n: cs.length, Ib, P: cs.reduce((s, c) => s + c.pMax, 0),
      In: e.In, curva: e.curva, secao: 1.5, Iz: iz(1.5), ok: Ib <= e.In && e.In <= iz(1.5) };
  });

  const drsProdutos = [
    { id: 'DR-P1', prateleiras: [1, 2] },
    { id: 'DR-P2', prateleiras: [3, 4, 5] },
  ].map(d => {
    const n = produtos.filter(c => d.prateleiras.includes(c.prateleira)).length;
    const IDn = eletricaDe(d.id).IDn * 1000;
    const fuga = n * FUGA_POR_PRODUTO_MA;
    return { ...d, n, fugaMA: fuga, limiteMA: FUGA_LIMITE * IDn, IDnMA: IDn, ok: fuga <= FUGA_LIMITE * IDn };
  });

  const tipos = Object.fromEntries(Object.keys(TIPOS_DUT).map(t => {
    const m = maximoTipo(t);
    return [t, { ...m, disjuntor: DISJUNTOR_POSICAO_A, ok: m.iMax <= 0.8 * DISJUNTOR_POSICAO_A }];
  }));

  return { circuitos, geral, dr, drsProdutos, fontes, prateleiras, tipos, iProdutos, pProdutos };
}

export const fmtA = I => (I >= 1 ? `${I.toFixed(2)} A` : `${(I * 1000).toFixed(0)} mA`).replace('.', ',');
