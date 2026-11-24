/* Os 6 tipos de produto ensaiado (DUT — device under test).

   São produtos REPRESENTATIVOS do que uma empresa ensaia em frio e calor.
   O "repr." indica a família real que serviu de referência para dimensões
   e consumo; não é afirmação de que aquele produto foi testado.

   Todos são BIVOLT (100–240 Vca) com conversor interno, como um carregador
   de celular: cada posição do rack recebe 220 Vca e o painel mede na
   ENTRADA de alternada de cada produto (um medidor PZEM-016 por posição).
   Assim a medição é a mesma seja qual for o produto — o cliente troca o
   produto e nada muda no painel.

   O critério de aprovação é a POTÊNCIA ATIVA (W), não a corrente: num
   produto com fonte chaveada a corrente de entrada é distorcida (fator de
   potência 0,5–0,6) e varia com a tensão da rede; a potência é estável.

   Campos:
     dims [L, A, P] mm   — envelope do produto + suporte de ensaio
     pNomW              — potência ativa de entrada a 25 °C, W (a 220 V)
     fp                 — fator de potência típico na entrada
     coefP              — variação relativa da potência por kelvin
     tolP               — tolerância relativa para APROVAR (ex.: 0,12 = ±12 %)
     faixa [min, max]   — faixa de operação especificada do produto, °C
     tMaxCorpo          — temperatura máxima de corpo, °C
     rthKW              — elevação do corpo acima do ar, K/W
     tau                — constante de tempo térmica, s
   Toda a potência de entrada vira calor dentro da câmara (produto + carga). */

export const TIPOS_DUT = {
  'fonte-ac': {
    nome: 'Fonte chaveada DIN 100–240 Vca → 12 Vcc 2,5 A',
    categoria: 'Fonte chaveada',
    repr: 'Mean Well HDR-30-12',
    builder: 'dutDcdc', cor: '#e9ecef',
    dims: [110, 98, 70],
    pNomW: 14.0, fp: 0.55, coefP: 0.0006, tolP: 0.12,
    faixa: [-30, 70], tMaxCorpo: 95, rthKW: 1.6, tau: 420,
    carga: 'resistor de 12 Ω / 25 W no suporte (12 V · 1 A)',
  },
  'driver-led-ac': {
    nome: 'Driver de LED 100–240 Vca 700 mA com 3 LEDs de potência',
    categoria: 'Driver de LED',
    repr: 'Mean Well LPC-20-700',
    builder: 'dutLed', cor: '#c9d6df',
    dims: [100, 30, 80],
    pNomW: 8.0, fp: 0.5, coefP: -0.0004, tolP: 0.12,
    faixa: [-30, 70], tMaxCorpo: 100, rthKW: 2.4, tau: 300,
    carga: '3 LEDs de 1 W em placa de alumínio',
  },
  'placa-ctrl': {
    nome: 'Placa de controle com fonte 100–240 Vca integrada (produto do cliente)',
    categoria: 'Placa eletrônica',
    repr: 'placa de controle com microcontrolador, relé, conectores e fonte própria',
    builder: 'dutPlaca', cor: '#1f6f43',
    dims: [100, 35, 80],
    pNomW: 3.2, fp: 0.5, coefP: 0.0003, tolP: 0.15,
    faixa: [-25, 75], tMaxCorpo: 90, rthKW: 4.0, tau: 240,
    carga: 'própria (firmware em autoteste)',
  },
  'sensor-ac': {
    nome: 'Sensor fotoelétrico M30 90–250 Vca com saída a relé',
    categoria: 'Sensor',
    repr: 'sensor fotoelétrico cilíndrico M30 de alimentação universal',
    builder: 'dutTransmissor', cor: '#adb5bd',
    dims: [110, 40, 40],
    pNomW: 1.6, fp: 0.6, coefP: 0.0001, tolP: 0.15,
    faixa: [-25, 65], tMaxCorpo: 80, rthKW: 6, tau: 600,
    carga: 'emissor ligado, relé de saída acionado',
  },
  'rele-4ch': {
    nome: 'Módulo com 4 relés de interface, bobina 230 Vca',
    categoria: 'Relé / módulo',
    repr: 'Finder série 38.61 (4 unidades em base)',
    builder: 'dutRele', cor: '#4a6fa5',
    dims: [90, 95, 60],
    pNomW: 2.4, fp: 0.6, coefP: -0.0035, tolP: 0.15,
    faixa: [-40, 70], tMaxCorpo: 80, rthKW: 6, tau: 360,
    carga: 'bobinas energizadas, contatos sem carga',
  },
  'condic-sinal': {
    nome: 'Condicionador de sinal 4–20 mA (3 canais) com fonte 100–240 Vca',
    categoria: 'Condicionador de sinal',
    repr: 'Phoenix Contact MINI MCR + MINI-PS 100–240 Vca',
    builder: 'dutCondicionador', cor: '#2b8a3e',
    dims: [70, 98, 60],
    pNomW: 3.0, fp: 0.5, coefP: 0.0002, tolP: 0.12,
    faixa: [-20, 70], tMaxCorpo: 80, rthKW: 4, tau: 300,
    carga: 'entradas em 12 mA, saídas em carga de 250 Ω',
  },
};

/* Quantos de cada tipo vão no rack — soma 50. A ORDEM importa: é ela que,
   com a semente fixa, decide a posição de cada produto. */
export const MIX_DUT = {
  'fonte-ac': 10,
  'driver-led-ac': 8,
  'placa-ctrl': 10,
  'sensor-ac': 8,
  'rele-4ch': 8,
  'condic-sinal': 6,
};

/* Prefixo do número de série por tipo. */
export const PREFIXO_SERIE = {
  'fonte-ac': 'HDR', 'driver-led-ac': 'LPC', 'placa-ctrl': 'PCB',
  'sensor-ac': 'FTE', 'rele-4ch': 'RL4', 'condic-sinal': 'MCR',
};

export const TENSAO_POSICAO = 220;   // Vca entregue a cada posição
