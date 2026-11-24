/* Geometria dos dois quadros (mm).

   QP — painel de controle: Arduino, ESP32, proteção, contatores, IHM.
   QM — quadro de medição dos produtos: os 50 medidores PZEM-016, um por
        posição, com os disjuntores, DRs e fusíveis da alimentação de 220 V
        dos produtos. Fica ao lado do QP; os 50 medidores não cabem nele.

   Referencial de cada QUADRO: origem no centro da face de trás do gabinete,
   na altura da base do gabinete (em cima do pedestal). X para a direita,
   Y para cima, Z para fora (para a porta).

   Referencial da PLACA: origem no centro da placa de montagem, com z = 0 na
   face dos trilhos DIN (7,5 mm acima da chapa). Referencial da PORTA: origem
   no centro da face externa da porta fechada. */

export const ALTURA_TRILHO = 7.5;

/* Gabinete de largura w: placa 60 mm menor, área útil entre as canaletas
   verticais (40 mm + 30 mm de folga de cada lado). */
const base = w => ({
  gabinete: { w, h: 1200, p: 300, chapa: 1.5 },
  pedestal: 400,
  placa: { w: w - 60, h: 1140, z: 30 },       // z = face da chapa a partir do fundo
  canaleta: { w: 40, p: 60 },
  util: { x0: -(w - 60) / 2 + 70, x1: (w - 60) / 2 - 70 },
  folgaTrilho: 8,                             // entre módulo e canaleta
});

export const QUADROS = {
  QP: {
    ...base(800),
    id: 'QP',
    nome: 'Painel de controle — Arduino + ESP32',
    plaqueta: ['PAINEL DE CONTROLE', 'Arduino + ESP32 · 220 V'],
    posicao: [1330, 400, 125],
    // dobradiça à esquerda: a porta abre para o lado da câmara e não tapa o QM
    porta: { espessura: 25, dobradica: 'esquerda', abertaGraus: 105 },
    trilhos: [
      { id: 'T1', nome: 'Entrada, proteção e contatores', altura: 88 },
      { id: 'T2', nome: 'Potência e fontes', altura: 100 },
      { id: 'T3', nome: 'Comando: Arduino e ESP32', altura: 90 },
      { id: 'T4', nome: 'Relés de interface e entradas', altura: 92 },
      { id: 'T5', nome: 'Régua de saída para a câmara (XP: X1–X3)', altura: 60 },
    ],
  },
  QM: {
    ...base(1000),
    id: 'QM',
    nome: 'Quadro de medição dos produtos — 50 minidisjuntores + 50 × PZEM-016',
    plaqueta: ['MEDIÇÃO DOS PRODUTOS', '50 disjuntores · 50 × PZEM-016 · 220 V'],
    posicao: [2250, 400, 125],
    porta: { espessura: 25, dobradica: 'direita', abertaGraus: 105 },
    trilhos: [
      { id: 'Q1', nome: 'Entrada, DRs, disjuntores por prateleira e hub RS-485', altura: 88 },
      { id: 'Q2', nome: 'Prateleira 1: minidisjuntores e medidores', altura: 88 },
      { id: 'Q3', nome: 'Prateleira 2: minidisjuntores e medidores', altura: 88 },
      { id: 'Q4', nome: 'Prateleira 3: minidisjuntores e medidores', altura: 88 },
      { id: 'Q5', nome: 'Prateleira 4: minidisjuntores e medidores', altura: 88 },
      { id: 'Q6', nome: 'Prateleira 5: minidisjuntores e medidores', altura: 88 },
      { id: 'Q7', nome: 'Régua de saída para a câmara (XQ: X4)', altura: 60 },
    ],
  },
};

/* compatibilidade: o painel de controle */
export const PAINEL = QUADROS.QP;

/* y do centro de cada trilho e das canaletas, no referencial da placa.
   Distribui a sobra da placa por igual entre as faixas. */
export function yTrilhos(q = PAINEL) {
  const n = q.trilhos.length;
  const ocupado = (n + 1) * q.canaleta.w + q.trilhos.reduce((s, t) => s + t.altura + 2 * q.folgaTrilho, 0);
  const sobra = (q.placa.h - 40 - ocupado) / n;     // 20 mm de margem em cima e embaixo
  let y = q.placa.h / 2 - 20 - q.canaleta.w;
  const r = {};
  const canaletas = [q.placa.h / 2 - 20 - q.canaleta.w / 2];
  for (const t of q.trilhos) {
    const faixa = t.altura + 2 * q.folgaTrilho + sobra;
    r[t.id] = y - faixa / 2;
    y -= faixa;
    canaletas.push(y - q.canaleta.w / 2);
    y -= q.canaleta.w;
  }
  return { y: r, canaletas, sobra };
}

/* Ponto do referencial da placa → referencial do quadro. */
export function placaParaQuadro(q, [x, y, z]) {
  return [x, y + q.gabinete.h / 2, z + q.placa.z + ALTURA_TRILHO];
}
