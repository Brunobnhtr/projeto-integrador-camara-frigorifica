/* Catálogo — painel de controle: Arduino no comando, ESP32 na conectividade.

   Componentes simples, de mercado, que a fábrica já usa com Arduino. O que
   o projeto acrescenta (a demanda): organização elétrica com proteção por
   circuito, DR, segurança ligada por fio (sem depender do Arduino), medição
   da alimentação de 220 V de cada produto (um PZEM-016 por posição) e o
   ESP32 com Wi-Fi para o dashboard e o registro dos ensaios.

   Geometria (mm): dims = [largura ao longo do trilho, altura, profundidade].
   Origem da peça DIN = centro do trilho, na face do trilho; z cresce para
   fora da placa. Peça de porta: origem na face externa da porta. Os bornes
   (`terminais`) estão nesse mesmo referencial — é deles que a fiação sai. */

const DATA = '2026-11-11';
const est = (valor, fonte = 'est-mercado-br-2026-11') =>
  ({ valor, moeda: 'BRL', fonte, data: DATA, estimativa: true });

/* Bornes de parafuso em cima e embaixo de um módulo DIN, espaçados igual. */
function bornesDin([w, h, d], topo = [], base = [], papel = {}) {
  const linha = (ids, y) => ids.map((id, i) => ({
    id, papel: papel[id] ?? id, tipo: 'parafuso',
    p: [ids.length === 1 ? 0 : -w / 2 + (w / ids.length) * (i + 0.5), y, d * 0.55],
  }));
  return [...linha(topo, h / 2 - 7), ...linha(base, -h / 2 + 7)];
}

function disjuntor({ id, polos, curva, In, codigo, preco, dc = false, nome, descricao }) {
  const dims = [18 * polos, 88, 72];
  const topo = polos === 1 ? ['1'] : ['1', '3'];
  const base = polos === 1 ? ['2'] : ['2', '4'];
  return {
    id, builder: 'disjuntorDin',
    nome: nome ?? `Minidisjuntor ${polos}P curva ${curva} ${In} A`,
    fabricante: dc ? 'Chint' : 'WEG', codigo, conferir: true,
    categoria: 'protecao', montagem: 'din', dims,
    specs: { Polos: String(polos), Curva: curva, 'Corrente nominal': `${In} A`,
      'Capacidade de interrupção': dc ? '6 kA (250 Vcc)' : '3 kA (NBR NM 60898)',
      Tensão: dc ? '250 Vcc por polo' : '230/400 Vca' },
    certificacoes: dc ? ['IEC 60947-2'] : ['INMETRO', 'NBR NM 60898'],
    eletrica: { In, curva, polos, dc },
    preco: est(preco),
    // um modelo por tamanho de corpo: todo MDW 1P usa mdw-1p.glb, todo 2P usa mdw-2p.glb
    // o modelo do Meshy veio de lado: gira para a frente olhar para fora do painel
    modelo: { glb: polos === 1 ? 'mdw-1p' : 'mdw-2p', rotGlb: [0, 90, 0], params: { polos, alavanca: dc ? '#1c7ed6' : '#111' } },
    terminais: bornesDin(dims, topo, base),
    descricao,
  };
}

export const PECAS_PAINEL = [
  // ═══════════════════ proteção e manobra ═══════════════════
  {
    id: 'secc-2p-32', builder: 'seccionadoraDin',
    nome: 'Chave seccionadora rotativa 2P 32 A (corpo DIN)', fabricante: 'Margirius', codigo: 'seccionadora 2P 32 A (conferir)', conferir: true,
    categoria: 'protecao', montagem: 'din', dims: [54, 88, 72],
    specs: { Polos: '2', 'Corrente nominal': '32 A', Categoria: 'AC-22A', Comando: 'manopla na porta' },
    certificacoes: ['IEC 60947-3'],
    eletrica: { In: 32 },
    preco: est(130),
    modelo: { rotGlb: [90, 0, 0], glb: null, params: {} },
    terminais: bornesDin([54, 88, 72], ['1', '3'], ['2', '4']),
    descricao: 'A primeira peça depois da entrada: desliga o painel inteiro, fase e neutro, de forma visível. '
      + 'Não protege contra curto — quem protege é o disjuntor geral logo depois.',
  },
  disjuntor({ id: 'disj-1p-c2', polos: 1, curva: 'C', In: 2, codigo: 'MDW-C2', preco: 19,
    nome: 'Minidisjuntor 1P curva C 2 A — um por produto',
    descricao: 'Um por posição, como na fábrica: o operador liga e desliga cada produto pela alavanca, e um '
      + 'produto em curto desarma só o seu disjuntor — os outros 49 seguem no ensaio. Depois do defeito é só '
      + 'rearmar. 2 A protege o cabo de 0,75 mm² e aguenta o pico de ligação da fonte do produto.' }),
  disjuntor({ id: 'disj-2p-c25', polos: 2, curva: 'C', In: 25, codigo: 'MDW-C25-2', preco: 62,
    nome: 'Disjuntor geral 2P curva C 25 A',
    descricao: 'Protege o alimentador do painel (cabo de 4 mm²). Corrente de projeto ≈ 17 A com '
      + 'compressor, resistência, ventilador e fontes ligados juntos.' }),
  {
    id: 'idr-2p-25-30', builder: 'drDin',
    nome: 'Interruptor diferencial residual 2P 25 A 30 mA',
    fabricante: 'WEG', codigo: 'RDW30-25-2', conferir: true,
    categoria: 'protecao', montagem: 'din', dims: [36, 88, 72],
    specs: { Polos: '2', 'Corrente nominal': '25 A', Sensibilidade: '30 mA (proteção de pessoas)', Tipo: 'AC' },
    certificacoes: ['INMETRO', 'NBR NM 61008'],
    eletrica: { In: 25, IDn: 0.03 },
    preco: est(190),
    modelo: { glb: null, params: {} },
    terminais: bornesDin([36, 88, 72], ['1', '3'], ['2', '4']),
    descricao: 'Exigido pela NBR 5410 para equipamento com carcaça metálica e água de degelo por perto. '
      + 'Desliga se escapar 30 mA para a terra. O DR geral protege a câmara e o painel (QF1 a QF4). '
      + 'O QF5 sai do QG ANTES dele: os produtos têm dois DRs próprios no quadro de medição. Assim '
      + 'nenhum DR de 30 mA fica em série com outro (dois de 30 mA em série não têm seletividade: '
      + 'uma fuga num produto derrubaria a cabine inteira) e a fuga somada das 50 fontes chaveadas '
      + 'não chega ao DR geral.',
  },
  disjuntor({ id: 'disj-2p-d10', polos: 2, curva: 'D', In: 10, codigo: 'MDW-D10-2', preco: 78,
    descricao: 'Circuito do compressor. Curva D porque a partida do motor puxa ≈ 25 A por alguns '
      + 'ciclos: uma curva C de 10 A poderia desarmar à toa.' }),
  disjuntor({ id: 'disj-2p-c16', polos: 2, curva: 'C', In: 16, codigo: 'MDW-C16-2', preco: 55,
    descricao: 'Circuito da resistência de 2 kW (9,1 A, cabo de 2,5 mm²) e alimentação do quadro de '
      + 'medição dos produtos (QF5).' }),
  disjuntor({ id: 'disj-2p-c6', polos: 2, curva: 'C', In: 6, codigo: 'MDW-C6-2', preco: 55,
    descricao: 'Ventilador EC e bobina da solenoide de líquido.' }),
  disjuntor({ id: 'disj-2p-c10', polos: 2, curva: 'C', In: 10, codigo: 'MDW-C10-2', preco: 55,
    descricao: 'Fontes e limitador (QF4) e, no quadro de medição, um por prateleira (FQ-1 a FQ-5): energiza '
      + 'os 10 produtos dela — são os "disjuntores para energização dos dispositivos" da demanda. Curva C '
      + '10 A aguenta o pico de ligação de 10 fontes chaveadas ao mesmo tempo.' }),
  {
    id: 'cont-cwc07-24vcc', builder: 'contatorDin',
    nome: 'Contator 7 A (AC-3), bobina 24 Vcc, 1 NA auxiliar',
    fabricante: 'WEG', codigo: 'CWC07-10-30C03', conferir: true,
    categoria: 'potencia', montagem: 'din', dims: [45, 58, 58],
    specs: { 'Corrente AC-3': '7 A (220 V)', 'Corrente AC-1': '20 A', Bobina: '24 Vcc, 2,9 W', Auxiliar: '1 NA' },
    certificacoes: ['IEC 60947-4-1', 'UL'],
    eletrica: { Ie_AC3: 7, Ie_AC1: 20, bobinaW: 2.9 },
    preco: est(145),
    modelo: { glb: null, params: {} },
    terminais: bornesDin([45, 58, 58], ['A1', '1', '3', '13'], ['A2', '2', '4', '14']),
    descricao: 'Liga a carga de 220 V. A bobina é de 24 Vcc e passa pela emergência ligada por fio: '
      + 'se a botoeira for socada, o contator cai mesmo com o Arduino travado.',
  },
  {
    id: 'ssr-25-diss', builder: 'ssrDissipador',
    nome: 'Relé de estado sólido 25 A (zero-crossing) com dissipador DIN',
    fabricante: 'Metaltex', codigo: 'SSR 25 A 24–380 Vca, entrada 3–32 Vcc (conferir)', conferir: true,
    categoria: 'potencia', montagem: 'din', dims: [52, 100, 110],
    specs: { Saída: '25 A, 24–380 Vca', Entrada: '3–32 Vcc (aceita os 5 V do Arduino)', Comutação: 'passagem por zero',
      Dissipação: '≈ 11 W a 9 A' },
    certificacoes: ['IEC 62314'],
    eletrica: { Ie: 25 },
    preco: est(190),
    modelo: { rotGlb: [90, 90, 0], glb: null, params: {} },
    terminais: [
      { id: '1', papel: 'L_ENTRA', tipo: 'parafuso', p: [-12, 30, 108] },
      { id: '2', papel: 'L_SAI', tipo: 'parafuso', p: [-12, -30, 108] },
      { id: '3+', papel: 'CMD_POS', tipo: 'parafuso', p: [12, 30, 108] },
      { id: '4-', papel: 'CMD_NEG', tipo: 'parafuso', p: [12, -30, 108] },
    ],
    descricao: 'Modula a resistência: o Arduino liga e desliga o SSR dentro de uma janela de 2 s '
      + '(proporcional no tempo), sem desgastar contato. SSR em falha costuma ficar EM CURTO — por isso '
      + 'existe o contator KM2 a montante, comandado pelo limitador independente.',
  },
  {
    id: 'nov-n1040-lim', builder: 'controladorPorta',
    nome: 'Controlador Novus N1040 como limitador de sobretemperatura',
    fabricante: 'Novus', codigo: 'N1040-RR (alim. 100–240 Vca)', conferir: true,
    categoria: 'seguranca', montagem: 'porta', dims: [48, 48, 80],
    specs: { Entrada: '4–20 mA (laço do TT-LIM)', Saída: 'relé, alarme com trava (rearme manual)',
      'Ponto de atuação': '95 °C no corpo da resistência', Alimentação: '100–240 Vca' },
    certificacoes: ['CE'],
    preco: est(340),
    modelo: { glb: null, params: {} },
    terminais: [
      { id: '1', papel: 'ALIM_L', tipo: 'parafuso', p: [-14, 14, -78] },
      { id: '2', papel: 'ALIM_N', tipo: 'parafuso', p: [-14, 5, -78] },
      { id: '3', papel: 'REL_COM', tipo: 'parafuso', p: [-14, -4, -78] },
      { id: '4', papel: 'REL_NF', tipo: 'parafuso', p: [-14, -13, -78] },
      { id: '9', papel: 'IN_MA_POS', tipo: 'parafuso', p: [14, 5, -78] },
      { id: '10', papel: 'IN_MA_NEG', tipo: 'parafuso', p: [14, -4, -78] },
    ],
    descricao: 'Segurança que não passa pelo Arduino: lê o sensor TT-LIM, preso à resistência, e abre a '
      + 'bobina do KM2 acima de 95 °C. Só rearma à mão, abaixo de 80 °C. É o que salva a câmara quando o '
      + 'SSR entra em curto.',
  },

  // ═══════════════════ fontes ═══════════════════
  {
    id: 'mw-hdr-100-24', builder: 'fonteDin',
    nome: 'Fonte 24 Vcc 3,83 A (92 W) — comando', fabricante: 'Mean Well', codigo: 'HDR-100-24N', conferir: false,
    categoria: 'alimentacao', montagem: 'din', dims: [70, 90, 55],
    specs: { Saída: '24 Vcc 3,83 A', Entrada: '85–264 Vca', Eficiência: '91 %' },
    certificacoes: ['UL 62368-1', 'IEC 61010', 'CE'],
    eletrica: { Vout: 24, Iout: 3.83, Pin: 101 },
    preco: est(260),
    modelo: { glb: null, params: { cor: '#c9ced6' } },
    terminais: bornesDin([70, 90, 55], ['L', 'N'], ['+V', '+V2', '-V', '-V2']),
    descricao: 'Bobinas dos contatores, sinaleiros, luzes da câmara, visor aquecido, laços 4–20 mA dos '
      + 'nove sensores e as entradas optoacopladas.',
  },
  {
    id: 'mw-hdr-60-5', builder: 'fonteDin',
    nome: 'Fonte 5 Vcc 6,5 A — lógica', fabricante: 'Mean Well', codigo: 'HDR-60-5', conferir: false,
    categoria: 'alimentacao', montagem: 'din', dims: [52.5, 90, 55],
    specs: { Saída: '5 Vcc 6,5 A', Entrada: '85–264 Vca' },
    certificacoes: ['UL 62368-1', 'CE'],
    eletrica: { Vout: 5, Iout: 6.5, Pin: 37 },
    preco: est(210),
    modelo: { glb: null, params: { cor: '#c9ced6' } },
    terminais: bornesDin([52.5, 90, 55], ['L', 'N'], ['+V', '-V']),
    descricao: 'Arduino, ESP32, IHM Nextion, bobinas do módulo de relés e o lado lógico do RS-485. '
      + 'Separada da fonte de 24 V para o ruído das bobinas não chegar ao microcontrolador.',
  },

  // ═══════════════════ comando (Arduino) ═══════════════════
  {
    id: 'ard-mega-din', builder: 'arduinoMega',
    nome: 'Arduino Mega 2560 Rev3 com shield de bornes em base DIN',
    fabricante: 'Arduino', codigo: 'A000067 + shield de bornes para Mega', conferir: false,
    categoria: 'controle', montagem: 'din', dims: [120, 90, 45],
    specs: { Microcontrolador: 'ATmega2560, 16 MHz', 'E/S digitais': '54 (15 PWM)', 'Entradas analógicas': '16 (10 bits)',
      Seriais: '4 (Serial1 → ESP32, Serial2 → Nextion)', Alimentação: '5 V pela fonte de lógica' },
    certificacoes: ['CE', 'FCC'],
    preco: est(520),
    modelo: { rotGlb: [90, 0, 0], glb: null, params: {} },
    terminais: [],
    descricao: 'O controlador que a fábrica já usa. Continua dono do ciclo térmico: lê os sensores, '
      + 'roda o controle do compressor e da resistência, intertravamentos e a IHM local. O ESP32 não '
      + 'comanda nada — se o Wi-Fi cair, o ensaio segue.',
  },
  {
    id: 'nivel-logico-4ch', builder: 'placaDin',
    nome: 'Conversor de nível lógico 4 canais 5 V ↔ 3,3 V', fabricante: 'genérico (BSS138)', codigo: 'TXS/BSS138 4 ch', conferir: false,
    categoria: 'comunicacao', montagem: 'din', dims: [30, 32, 18],
    specs: { Canais: '4 bidirecionais', Uso: 'Serial1 do Arduino (5 V) ↔ UART2 do ESP32 (3,3 V)' },
    certificacoes: [], preco: est(15),
    modelo: { glb: null, params: { cor: '#1c7ed6', rotulo: 'NÍVEL' } },
    terminais: [],
    descricao: 'O ESP32 trabalha em 3,3 V e queimaria com os 5 V do TX do Arduino.',
  },
  {
    id: 'rele-16ch-5v', builder: 'moduloRele',
    nome: 'Módulo de relés de interface 16 canais, 5 V, optoacoplado, base DIN',
    fabricante: 'genérico (relés Songle SRD-05VDC)', codigo: '16 ch 5 V com optoacoplador', conferir: false,
    categoria: 'interface', montagem: 'din', dims: [185, 92, 32],
    specs: { Canais: '16', Contato: '10 A 250 Vca / 30 Vcc (NA/NF)', Comando: '5 V, optoacoplado', Uso: '10 de 16 (6 reserva)' },
    certificacoes: [], preco: est(85),
    modelo: { rotGlb: [90, 0, 0], glb: null, params: { n: 16 } },
    terminais: [],
    descricao: 'Os relés de interface entre o Arduino e o campo: bobinas dos contatores, solenoide, '
      + 'ventilador, luzes da câmara, visor e os sinaleiros LED da porta. O optoacoplador isola a '
      + 'saída do Arduino do ruído das bobinas.',
  },
  {
    id: 'opto-8ch-24v', builder: 'placaDin',
    nome: 'Módulo de entradas optoacopladas 8 canais 24 V → 5 V', fabricante: 'genérico (PC817)', codigo: '8 ch PC817 24 V', conferir: false,
    categoria: 'interface', montagem: 'din', dims: [70, 55, 25],
    specs: { Canais: '8', Entrada: '24 Vcc', Saída: '5 V para o Arduino', Isolação: 'optoacoplador PC817' },
    certificacoes: [], preco: est(38),
    modelo: { glb: null, params: { cor: '#2b8a3e', rotulo: 'IN 24V', bornes: 10 } },
    terminais: [],
    descricao: 'Leva os contatos de 24 V do campo (pressostatos, porta, botões, limitador, auxiliares dos '
      + 'contatores) ao Arduino sem ligar o 0 V do campo à lógica.',
  },
  {
    id: 'pwm-0-10v', builder: 'placaDin',
    nome: 'Conversor PWM → 0–10 V para o ventilador EC', fabricante: 'genérico (LM358)', codigo: 'PWM2V 0–10 V', conferir: false,
    categoria: 'interface', montagem: 'din', dims: [40, 32, 20],
    specs: { Entrada: 'PWM 5 V, 1–3 kHz', Saída: '0–10 V' },
    certificacoes: [], preco: est(28),
    modelo: { glb: null, params: { cor: '#1c7ed6', rotulo: '0-10V' } },
    terminais: [],
    descricao: 'Ajusta a rotação do ventilador EC pela entrada 0–10 V do próprio motor.',
  },
  {
    id: 'borne-shunt-250', builder: 'borne',
    nome: 'Borne porta-componente com resistor 250 Ω 0,1 %', fabricante: 'Conexel', codigo: 'borne com base p/ componente + R 250 Ω 0,1 % 0,6 W', conferir: true,
    categoria: 'interface', montagem: 'din', dims: [6.2, 60, 45],
    specs: { Resistor: '250 Ω ± 0,1 %, 25 ppm/K', Conversão: '4–20 mA → 1–5 V (entrada analógica do Arduino)' },
    certificacoes: [], preco: est(18),
    modelo: { glb: null, params: { cor: '#f1f3f5' } },
    terminais: [],
    descricao: 'O laço 4–20 mA de cada sensor fecha por este resistor; o Arduino lê a tensão nele. '
      + 'Simples e preciso: 0,1 % do resistor é menos que a resolução de 10 bits do Arduino (≈ 0,24 K).',
  },

  // ═══════════════════ conectividade (ESP32) ═══════════════════
  {
    id: 'esp32-32u-din', builder: 'esp32',
    nome: 'ESP32 DevKitC WROOM-32U (antena externa) em base de bornes DIN',
    fabricante: 'Espressif', codigo: 'ESP32-DevKitC-32UE + base de bornes', conferir: false,
    categoria: 'conectividade', montagem: 'din', dims: [70, 62, 35],
    specs: { Processador: 'Xtensa dual-core 240 MHz', 'Sem fio': 'Wi-Fi 802.11 b/g/n + Bluetooth', Antena: 'U.FL → SMA na porta',
      Barramentos: 'RS-485 Modbus (50 medidores), I²C (RTC), SPI (cartão), UART (Arduino)' },
    certificacoes: ['FCC', 'CE', 'Anatel (módulo)'],
    preco: est(120),
    modelo: { glb: null, params: {} },
    terminais: [],
    descricao: 'A peça que a demanda pede: lê os 50 medidores PZEM-016 (tensão, corrente, potência e '
      + 'energia de cada produto), recebe as temperaturas do Arduino, grava o registro com data e hora e '
      + 'serve o dashboard em tempo real pelo Wi-Fi. A '
      + 'versão 32U usa antena externa — dentro de caixa metálica a antena da placa não alcança.',
  },
  {
    id: 'antena-24-smp', builder: 'antena',
    nome: 'Antena 2,4 GHz 5 dBi com conector SMA de painel e pigtail U.FL', fabricante: 'genérico', codigo: 'antena SMA 5 dBi + pigtail 20 cm', conferir: false,
    categoria: 'conectividade', montagem: 'gabinete', dims: [12, 195, 12],
    specs: { Ganho: '5 dBi', Faixa: '2,4 GHz', Conector: 'SMA fêmea de painel' },
    certificacoes: [], preco: est(45),
    modelo: { glb: null, params: {} },
    terminais: [],
    descricao: 'Fica do lado de fora do teto do painel: a caixa metálica bloquearia o Wi-Fi.',
  },
  {
    id: 'registro-rtc-sd', builder: 'placaDin',
    nome: 'Placa de registro: relógio DS3231 + leitor microSD + cartão industrial 16 GB', fabricante: 'genérico', codigo: 'DS3231 + microSD SPI', conferir: false,
    categoria: 'conectividade', montagem: 'din', dims: [55, 45, 22],
    specs: { Relógio: 'DS3231 ±2 ppm (≈ 1 min/ano), bateria LIR2032 recarregável', Armazenamento: 'microSD 16 GB (pSLC)',
      Formato: 'CSV por ensaio', Ligação: 'I²C (relógio) e SPI (cartão) direto no ESP32' },
    certificacoes: [], preco: est(110),
    modelo: { glb: null, params: { cor: '#212529', rotulo: 'RTC + SD' } },
    terminais: [],
    descricao: 'Nem o Arduino nem o ESP32 guardam a hora sem energia. O ESP32 acerta o DS3231 pela rede '
      + '(NTP) quando há internet e usa o DS3231 quando não há; o Arduino recebe a hora pela serial. Cada '
      + 'ensaio vira um arquivo com hora, temperaturas e a potência dos 50 produtos. Atenção ao módulo '
      + 'ZS-042: ele carrega a bateria — use LIR2032 ou tire o resistor de carga.',
  },

  // ═══════════════════ medição dos produtos (ESP32) ═══════════════════
  {
    id: 'pzem-016', builder: 'medidorPzem',
    nome: 'Medidor de energia monofásico PZEM-016 (RS-485 Modbus, 10 A) em suporte DIN',
    fabricante: 'Peacefair', codigo: 'PZEM-016 10 A (shunt interno)', conferir: true,
    categoria: 'medicao', montagem: 'din', dims: [48, 75, 35],
    specs: { Mede: 'tensão, corrente, potência ativa, fator de potência, frequência e energia',
      Tensão: '80–260 Vca', Corrente: '0–10 A (começa a medir em 10 mA)', Resolução: '1 mA · 0,1 W',
      Exatidão: '±0,5 % da leitura', Comunicação: 'RS-485 Modbus RTU isolado, endereço 1–247' },
    certificacoes: ['CE'], preco: est(85),
    modelo: { rotGlb: [0, 0, 90], glb: null, params: {} },
    terminais: [
      { id: 'L-IN', papel: 'FASE_ENTRA', tipo: 'parafuso', p: [-12, 30, 35] },
      { id: 'L-OUT', papel: 'FASE_SAI', tipo: 'parafuso', p: [12, 30, 35] },
      { id: 'N', papel: 'NEUTRO_REF', tipo: 'parafuso', p: [0, 30, 35] },
      { id: 'A', papel: 'RS485_A', tipo: 'parafuso', p: [-8, -30, 35] },
      { id: 'B', papel: 'RS485_B', tipo: 'parafuso', p: [8, -30, 35] },
    ],
    descricao: 'Um por posição: a fase do produto passa por dentro dele. Mede na ENTRADA de alternada, '
      + 'então serve para qualquer produto bivolt, seja qual for o conversor interno — trocar o produto não '
      + 'muda nada no painel. O ESP32 lê os 50 pelo mesmo barramento, cada um no seu endereço (1 a 50). '
      + 'O critério de aprovação é a potência ativa: com fonte chaveada a corrente é distorcida.',
  },
  {
    id: 'rs485-iso', builder: 'placaDin',
    nome: 'Conversor TTL ↔ RS-485 isolado para o ESP32', fabricante: 'genérico (ADM2483 / B0505)', codigo: 'RS-485 isolado 3,3 V', conferir: false,
    categoria: 'comunicacao', montagem: 'din', dims: [40, 40, 20],
    specs: { Isolação: '2,5 kV', Lógica: '3,3 V (UART1 do ESP32)', Velocidade: '9600 bit/s (padrão do PZEM)' },
    certificacoes: [], preco: est(48),
    modelo: { glb: null, params: { cor: '#2b8a3e', rotulo: 'RS-485 ISO', bornes: 4 } },
    terminais: [],
    descricao: 'Separa o ESP32 do barramento que vai ao quadro de medição: um surto no cabo não chega ao '
      + 'microcontrolador.',
  },
  {
    id: 'hub-rs485-4p', builder: 'placaDin',
    nome: 'Hub / repetidor RS-485 isolado, 1 entrada e 4 saídas', fabricante: 'genérico', codigo: 'hub RS-485 4 portas DIN', conferir: true,
    categoria: 'comunicacao', montagem: 'din', dims: [72, 88, 60],
    specs: { Portas: '1 mestre → 4 segmentos isolados', Segmento: 'até 32 cargas', Uso: 'S1 prateleiras 1–2, S2 3–4, S3 5, S4 reserva' },
    certificacoes: [], preco: est(140),
    modelo: { rotGlb: [90, 0, 0], glb: null, params: { cor: '#495057', rotulo: 'HUB RS-485', bornes: 10 } },
    terminais: [],
    descricao: 'O RS-485 aceita 32 cargas por trecho; com 50 medidores o barramento é dividido em 3 segmentos. '
      + 'Um defeito num segmento não derruba a leitura dos outros.',
  },

  // ═══════════════════ distribuição dos produtos ═══════════════════
  {
    id: 'borne-2-5', builder: 'borne',
    nome: 'Borne de passagem 2,5 mm²', fabricante: 'Conexel', codigo: 'SAK 2,5', conferir: false,
    categoria: 'bornes', montagem: 'din', dims: [5.2, 50, 42],
    specs: { Seção: '0,5–2,5 mm²', Corrente: '24 A', Tensão: '800 V' },
    certificacoes: ['IEC 60947-7-1'], preco: est(4.5),
    modelo: { rotGlb: [0, 90, 0], glb: null, params: { cor: '#adb5bd' } },
    terminais: [],
    descricao: 'Réguas de saída para a caixa de interface da câmara (XI-01): XP no painel (X1–X3) e XQ no '
      + 'quadro de medição (X4), com os mesmos bornes na mesma ordem.',
  },
  {
    id: 'borne-pe', builder: 'borne',
    nome: 'Borne de proteção (terra) 4 mm²', fabricante: 'Conexel', codigo: 'SAK 4 PE', conferir: false,
    categoria: 'bornes', montagem: 'din', dims: [6.2, 50, 42],
    specs: { Seção: 'até 4 mm²', Contato: 'direto com o trilho' },
    certificacoes: ['IEC 60947-7-2'], preco: est(9),
    modelo: { glb: null, params: { cor: '#94d82d' } },
    terminais: [],
    descricao: 'Aterramento de carcaças e da placa de montagem.',
  },

  // ═══════════════════ porta do painel ═══════════════════
  {
    id: 'nextion-7', builder: 'ihmNextion',
    nome: 'IHM Nextion 7" (800×480), toque resistivo', fabricante: 'Itead', codigo: 'NX8048T070', conferir: true,
    categoria: 'ihm', montagem: 'porta', dims: [210, 130, 25],
    specs: { Tela: '7", 800 × 480', Toque: 'resistivo (funciona com luva)', Interface: 'serial 5 V (Serial2 do Arduino)', Consumo: '5 V 510 mA' },
    certificacoes: ['CE', 'FCC'], preco: est(720),
    modelo: { glb: null, params: {} },
    terminais: [],
    descricao: 'O "display local para parametrização" da demanda: receita, setpoint, status dos 50 '
      + 'produtos e alarmes, ao pé da câmara. Fica no Arduino — funciona sem rede.',
  },
  {
    id: 'sinal-22-verde', builder: 'sinaleiro', nome: 'Sinaleiro LED 22 mm 24 Vcc verde — EM ENSAIO',
    fabricante: 'Schneider', codigo: 'XB7EV03BP', conferir: true, categoria: 'sinalizacao', montagem: 'porta', dims: [30, 30, 45],
    specs: { Cor: 'verde', Tensão: '24 Vca/cc', Uso: 'ensaio rodando' }, certificacoes: ['IEC 60947-5-1'],
    preco: est(22), modelo: { glb: null, params: { cor: '#2f9e44' } }, terminais: [],
    descricao: 'Aceso com o ensaio rodando. Ligado por um relé de interface.',
  },
  {
    id: 'sinal-22-amarelo', builder: 'sinaleiro', nome: 'Sinaleiro LED 22 mm 24 Vcc amarelo — ALARME',
    fabricante: 'Schneider', codigo: 'XB7EV05BP', conferir: true, categoria: 'sinalizacao', montagem: 'porta', dims: [30, 30, 45],
    specs: { Cor: 'amarelo', Tensão: '24 Vca/cc', Uso: 'alarme (porta aberta, produto reprovado)' }, certificacoes: ['IEC 60947-5-1'],
    preco: est(22), modelo: { glb: null, params: { cor: '#fab005' } }, terminais: [],
    descricao: 'Atenção: algo pede o operador, mas a câmara está segura.',
  },
  {
    id: 'sinal-22-vermelho', builder: 'sinaleiro', nome: 'Sinaleiro LED 22 mm 24 Vcc vermelho — FALHA',
    fabricante: 'Schneider', codigo: 'XB7EV04BP', conferir: true, categoria: 'sinalizacao', montagem: 'porta', dims: [30, 30, 45],
    specs: { Cor: 'vermelho', Tensão: '24 Vca/cc', Uso: 'emergência, pressostato, limitador' }, certificacoes: ['IEC 60947-5-1'],
    preco: est(22), modelo: { glb: null, params: { cor: '#e03131' } }, terminais: [],
    descricao: 'Parada por falha ou emergência.',
  },
  {
    id: 'sinal-22-branco', builder: 'sinaleiro', nome: 'Sinaleiro LED 22 mm 24 Vcc branco — ENERGIZADO',
    fabricante: 'Schneider', codigo: 'XB7EV01BP', conferir: true, categoria: 'sinalizacao', montagem: 'porta', dims: [30, 30, 45],
    specs: { Cor: 'branco', Tensão: '24 Vca/cc', Uso: 'painel energizado' }, certificacoes: ['IEC 60947-5-1'],
    preco: est(22), modelo: { glb: null, params: { cor: '#f8f9fa' } }, terminais: [],
    descricao: 'Ligado direto na fonte de 24 V: aceso = painel energizado, sem depender do Arduino.',
  },
  {
    id: 'botao-22-verde', builder: 'botao', nome: 'Botão 22 mm faceado verde 1 NA — LIGA',
    fabricante: 'Schneider', codigo: 'XB7NA31', conferir: true, categoria: 'comando', montagem: 'porta', dims: [30, 30, 45],
    specs: { Contato: '1 NA', Cor: 'verde' }, certificacoes: ['IEC 60947-5-1'],
    preco: est(28), modelo: { glb: null, params: { cor: '#2f9e44' } }, terminais: [],
    descricao: 'Inicia o ensaio (entrada optoacoplada do Arduino).',
  },
  {
    id: 'botao-22-vermelho', builder: 'botao', nome: 'Botão 22 mm faceado vermelho 1 NF — DESLIGA',
    fabricante: 'Schneider', codigo: 'XB7NA42', conferir: true, categoria: 'comando', montagem: 'porta', dims: [30, 30, 45],
    specs: { Contato: '1 NF', Cor: 'vermelho' }, certificacoes: ['IEC 60947-5-1'],
    preco: est(28), modelo: { glb: null, params: { cor: '#e03131' } }, terminais: [],
    descricao: 'Para o ensaio. Contato NF: um fio rompido também para.',
  },
  {
    id: 'botao-22-azul', builder: 'botao', nome: 'Botão 22 mm faceado azul 1 NA — REARME',
    fabricante: 'Schneider', codigo: 'XB7NA61', conferir: true, categoria: 'comando', montagem: 'porta', dims: [30, 30, 45],
    specs: { Contato: '1 NA', Cor: 'azul' }, certificacoes: ['IEC 60947-5-1'],
    preco: est(28), modelo: { glb: null, params: { cor: '#1971c2' } }, terminais: [],
    descricao: 'Reconhece alarmes e rearma depois de uma falha resolvida.',
  },
  {
    id: 'emerg-40', builder: 'emergencia', nome: 'Botão de emergência cogumelo 40 mm, destrava girando, 2 NF',
    fabricante: 'Schneider', codigo: 'XB7NS8445', conferir: true, categoria: 'seguranca', montagem: 'porta', dims: [40, 40, 70],
    specs: { Contatos: '2 NF (um corta as bobinas, outro avisa o Arduino)', Atuação: 'ação positiva de abertura' },
    certificacoes: ['IEC 60947-5-5', 'NBR 12100'],
    preco: est(68), modelo: { glb: null, params: {} }, terminais: [],
    descricao: 'Um contato abre o 24 V das bobinas dos contatores por fio — para tudo mesmo com o Arduino '
      + 'travado. O outro só informa o Arduino, para a IHM e o dashboard mostrarem o motivo.',
  },
  {
    id: 'manopla-q0', builder: 'chaveRotativa', nome: 'Manopla de porta da seccionadora, bloqueável com cadeado',
    fabricante: 'Margirius', codigo: 'manopla + eixo prolongador (conferir)', conferir: true,
    categoria: 'protecao', montagem: 'porta', dims: [64, 64, 80],
    specs: { Cor: 'vermelha sobre placa amarela', Bloqueio: 'cadeado em 0', Eixo: 'prolongador até a seccionadora no trilho' },
    certificacoes: ['IEC 60947-3'],
    preco: est(70), modelo: { glb: null, params: {} }, terminais: [],
    descricao: 'Comanda a seccionadora Q0 que fica no trilho. Em 0 a porta pode abrir; o cadeado trava a '
      + 'chave desligada na manutenção (NR-10).',
  },

  // ═══════════════════ gabinete ═══════════════════
  {
    id: 'gab-1200x800x300', builder: 'gabinetePainel',
    nome: 'Quadro metálico 1200 × 800 × 300 mm IP65 com placa de montagem',
    fabricante: 'Cemar', codigo: 'quadro de sobrepor 1200×800×300 (conferir)', conferir: true,
    categoria: 'gabinete', montagem: 'piso', dims: [800, 1200, 300],
    specs: { Material: 'aço carbono 1,5 mm, pintura RAL 7035', Proteção: 'IP65', 'Placa de montagem': '740 × 1140 mm galvanizada' },
    certificacoes: ['IEC 62208'],
    preco: est(1450),
    modelo: { glb: null, params: {} },
    terminais: [],
    descricao: 'Dois iguais ao lado da câmara, sobre pedestal de 400 mm: o painel de controle (IHM na altura '
      + 'dos olhos) e o quadro de medição dos produtos.',
  },
  {
    id: 'gab-1200x1000x300', builder: 'gabinetePainel',
    nome: 'Quadro metálico 1200 × 1000 × 300 mm IP65 com placa de montagem',
    fabricante: 'Cemar', codigo: 'quadro de sobrepor 1200×1000×300 (conferir)', conferir: true,
    categoria: 'gabinete', montagem: 'piso', dims: [1000, 1200, 300],
    specs: { Material: 'aço carbono 1,5 mm, pintura RAL 7035', Proteção: 'IP65', 'Placa de montagem': '940 × 1140 mm galvanizada' },
    certificacoes: ['IEC 62208'],
    preco: est(1790),
    modelo: { glb: null, params: {} },
    terminais: [],
    descricao: 'Quadro de medição dos produtos: 1000 mm de largura para caber, por prateleira, 10 minidisjuntores '
      + 'e 10 medidores lado a lado.',
  },
  {
    id: 'pedestal-800', builder: null, nome: 'Pedestal para quadro 800 mm, altura 400 mm',
    fabricante: 'Cemar', codigo: 'pedestal 800 × 300 × 400', conferir: true, categoria: 'gabinete', montagem: 'piso',
    dims: [800, 400, 300], specs: { Altura: '400 mm' }, certificacoes: [], preco: est(390),
    modelo: { glb: null, params: {} }, terminais: [], descricao: 'Desenhado junto com o gabinete.',
  },
  {
    id: 'vent-filtro-24v', builder: 'ventiladorPainel',
    nome: 'Ventilador com filtro 120 mm 24 Vcc + grelha de saída', fabricante: 'genérico (tipo Rittal SK)', codigo: 'kit 120 mm IP54', conferir: true,
    categoria: 'gabinete', montagem: 'porta', dims: [150, 150, 60],
    specs: { Vazão: '≈ 55 m³/h', Tensão: '24 Vcc' }, certificacoes: [], preco: est(170),
    modelo: { glb: null, params: {} }, terminais: [],
    descricao: 'Tira o calor do SSR (≈ 11 W) e das fontes (≈ 45 W).',
  },
  {
    id: 'kit-montagem', builder: null, nome: 'Kit de montagem: trilhos DIN, canaletas 40×60, cabos, terminais, anilhas, prensa-cabos',
    fabricante: 'diversos', codigo: '—', conferir: false, categoria: 'gabinete', montagem: 'placa',
    dims: [0, 0, 0], specs: { Inclui: 'trilhos 35 mm, 6 m de canaleta, cabos 0,5 a 4 mm², ponteiras, anilhas, 6 prensa-cabos' },
    certificacoes: [], preco: est(780), modelo: { glb: null, params: {} }, terminais: [],
    descricao: 'Material de montagem desenhado como trilhos e canaletas.',
  },
];
