/* As cenas do vídeo narrado (roteiro V4.2) e as sequências que o motor toca.

   Texto, silêncio, estimativa e legendas vêm do FALAS.md, pelo arquivo
   gerado. Aqui fica só o que o roteiro não diz em forma de dado:
   a câmera de cada cena, a transição e (nas próximas etapas) os eventos.

   Cena pronta para o motor:
     { id, titulo, audio, fala, estimativa, silencio,
       legendas: [{ texto, em }],      em = fração da fala (0..1) em que aparece
       camera:   { preset } | { pos, alvo },
       transicao: { antecipacao, respiro },  segundos
       eventos:  [] }                         etapas 2 a 6

   JS puro. */

import FALAS from './falas.gerado.js';

export const VERSAO_ROTEIRO = FALAS.versao;

/* Os seis atos, pelo prefixo do id da cena. */
export const ATOS = {
  desafio: { n: 1, nome: 'O desafio' },
  base: { n: 2, nome: 'O que já existe' },
  esp: { n: 3, nome: 'A chegada do ESP32' },
  medicao: { n: 4, nome: 'Os 50 produtos conectados' },
  seguranca: { n: 5, nome: 'Segurança' },
  futuro: { n: 6, nome: 'O resultado e o futuro' },
  // vídeo da energização (lib/cenas/roteiro_energizacao.js)
  entrada: { n: 1, nome: 'A energia entra' },
  painel: { n: 2, nome: 'O painel acorda' },
  produtos: { n: 3, nome: 'Os 50 produtos' },
  comando: { n: 4, nome: 'A permissão' },
  ensaio: { n: 5, nome: 'O ensaio começa' },
  leitura: { n: 6, nome: 'A medição ao vivo' },
  falha: { n: 7, nome: 'Quando algo dá errado' },
};
export const atoDa = id => ATOS[String(id).split('_')[0]] ?? null;

/* A câmera começa a ir para a próxima cena este tanto antes do fim da fala
   e, entre uma fala e a seguinte, há este respiro. */
export const TRANSICAO_PADRAO = { antecipacao: 1.0, respiro: 0.5 };

/* Câmera de cada cena: um preset ('rack', 'painel'…) ou um close numa peça
   ({ peca, dist, porta }). A etapa 3 troca o resto por enquadramentos
   próprios (closes, porta vista de fora, seguir o fio). */
const PLACA = { porta: true, corte: false };
// o rack inteiro: de frente, com a porta da câmara aberta (a porta volta como estava no fim do vídeo)
const RACK_INTEIRO = { preset: 'rack', corte: false };
const CAMERA = {
  // o rack inteiro, pelo lado sem parede (o preset 'rack' abria a porta da câmara no simulador)
  desafio_01: RACK_INTEIRO, desafio_02: { dut: 'DUT-09', dist: 0.75 },
  desafio_03: { preset: 'geral', corte: false },
  base_01: { peca: 'CPU', dist: 0.34, ...PLACA }, base_02: { peca: 'DP-27', dist: 0.38, ...PLACA }, base_03: 'painel', base_04: 'geral',
  esp_01: { peca: 'ESP', dist: 0.3, ...PLACA }, esp_02: { peca: 'ESP', dist: 0.5, ...PLACA },
  esp_03: { peca: 'NL-01', dist: 0.32, ...PLACA }, esp_04: { peca: 'REG', dist: 0.34, ...PLACA }, esp_05: 'geral',
  medicao_01: { peca: 'P-09', dist: 0.3, ...PLACA }, medicao_02: { peca: 'HUB', dist: 0.36, ...PLACA }, medicao_03: 'medicao',
  medicao_04: { dut: 'DUT-09', dist: 0.48 }, medicao_05: { dut: 'DUT-09', dist: 0.4 },
  medicao_06: { peca: 'P-09', dist: 0.34, ...PLACA }, medicao_07: RACK_INTEIRO,
  seguranca_01: { preset: 'medicao', corte: false }, seguranca_02: { peca: 'SE', dist: 0.5, porta: false },
  seguranca_03: { peca: 'LIM', dist: 0.38, porta: false }, seguranca_04: 'painel',
  futuro_01: { peca: 'REG', dist: 0.36, ...PLACA }, futuro_02: 'geral', futuro_03: 'geral', futuro_04: 'geral',
};

/* Destaques: o quadro com zoom ao vivo + detalhes, ligado à peça por uma
   linha (lib/cenas/destaque.js, ui/CartaoDestaque.jsx). DUT-09 é a placa
   de controle com a solda fria semeada no simulador. */
const DUT_FALHA = 'DUT-09';
const DESTAQUES = {
  desafio_02: { alvo: { dut: DUT_FALHA }, modo: 'dut', titulo: 'Um entre cinquenta', nota: 'Cada produto consome do seu jeito. Qual sai do padrão?' },
  base_01: { alvo: { peca: 'CPU' }, modo: 'peca', marca: 'existente', titulo: 'Arduino Mega · controle do ciclo' },
  base_02: { alvo: { peca: 'DP-27', frente: 60 }, modo: 'peca', marca: 'existente', titulo: 'Disjuntor individual · DP-27' },
  esp_01: { alvo: { peca: 'ESP' }, modo: 'peca', marca: 'novo', titulo: 'ESP32 · ao lado do Arduino' },
  esp_02: { alvo: { peca: 'ESP' }, modo: 'peca', marca: 'novo', titulo: 'ESP32 · acompanha, registra, conecta',
    linhas: [['Arduino', 'controle térmico'], ['ESP32', 'medição, registro, Wi-Fi'], ['Se o ESP32 parar', 'o ensaio continua']] },
  esp_03: { alvo: { peca: 'NL-01' }, modo: 'peca', marca: 'novo', titulo: 'Conversor de nível · serial Arduino ↔ ESP32',
    linhas: [['Arduino → ESP32', 'etapa, temperaturas, saídas'], ['Intervalo', 'a cada 1 s'], ['Níveis', '5 V ↔ 3,3 V']] },
  esp_04: { alvo: { peca: 'REG' }, modo: 'peca', marca: 'novo', titulo: 'Relógio DS3231 + cartão microSD',
    linhas: [['Relógio', 'carimbo de data e hora'], ['Cartão', 'histórico de cada ensaio'], ['Wi-Fi', 'no próprio ESP32']] },
  medicao_01: { alvo: { peca: 'P-09' }, modo: 'medidor', dut: DUT_FALHA, marca: 'novo', titulo: 'Medidor PZEM-016 · posição 09',
    nota: 'O PZEM-016 não tem visor: estes valores são a leitura recebida pelo ESP32.' },
  medicao_02: { alvo: { peca: 'HUB' }, modo: 'peca', marca: 'novo', titulo: 'Hub RS-485 · 3 trechos',
    linhas: [['Trechos', '20 + 20 + 10 medidores'], ['Protocolo', 'Modbus RTU · 9600 bit/s'], ['Endereços', '1 a 50']] },
  medicao_04: { alvo: { dut: DUT_FALHA }, modo: 'grafico', temperatura: { de: 25, ate: -2, s: 9 },
    nota: 'Faixa de referência estimada no gêmeo · valores reais a definir com a empresa.' },
  medicao_05: { alvo: { dut: DUT_FALHA }, modo: 'grafico', temperatura: { de: -2, ate: -11, s: 6 }, limite: -5,
    nota: 'Falha simulada: solda fria · +35 % de consumo abaixo de −5 °C.' },
  medicao_06: { alvo: { peca: 'P-09' }, modo: 'registro', dut: DUT_FALHA, titulo: 'Registro do ESP32 · posição 09',
    nota: 'Exemplo de histórico no gêmeo digital.' },
  medicao_07: { alvo: { dut: DUT_FALHA }, modo: 'mapa', titulo: 'As 50 posições', semZoom: true },
  seguranca_02: { alvo: { peca: 'SE', frente: 27 }, modo: 'peca', titulo: 'Emergência · 2 contatos NF',
    linhas: [['1º contato', 'corta a bobina do KM0'], ['2º contato', 'só avisa o Arduino (E5)']], nota: 'Conforme o esquema do gêmeo digital.' },
  seguranca_03: { alvo: { peca: 'LIM' }, modo: 'peca', titulo: 'Limitador N1040 · independente',
    linhas: [['Corta a resistência', 'acima de 95 °C (ajuste de projeto)'], ['Rearma', 'abaixo de 80 °C']] },
  futuro_01: { alvo: { peca: 'REG' }, modo: 'registro', dut: DUT_FALHA, marca: 'novo', titulo: 'Histórico do ensaio',
    nota: 'Exemplo de histórico no gêmeo digital.' },
};

/* Eventos das cenas: a mão do operador acionando as peças (cena/Mao3D.jsx).
   O tempo da mão até o toque é ~1,2 s; `naFala` foi escolhido para o toque
   cair na palavra certa da narração. */
const EVENTOS = {
  // "Cada dispositivo recebe a sua energia": a mão sobe a alavanca do DP-27
  base_02: [
    { aos: 0, tipo: 'estado', estados: { 'DP-27': { fechado: false } } },
    { naFala: 0.02, tipo: 'mao', inst: 'DP-27', acao: 'alavanca', sentido: 'subir', depois: { 'DP-27': { fechado: true } } },
  ],
  // "…Um golpe na emergência…": a palma bate no cogumelo, que trava
  seguranca_02: [
    { aos: 0, tipo: 'estado', estados: { SE: { acionado: false } } },
    { naFala: 0.24, tipo: 'mao', inst: 'SE', acao: 'golpe', depois: { SE: { acionado: true } } },
  ],
  // o Ato 6 começa com a emergência destravada de novo
  futuro_01: [{ aos: 0, tipo: 'estado', estados: { SE: { acionado: false } } }],
};

/* Legendas espalhadas pela fala: a 1ª no começo, as outras em partes iguais. */
const espalhar = textos => textos.map((texto, k) => ({ texto, em: k / textos.length }));

/* `naPalavra: 'Wi-Fi'` → `naFala`: a fração da fala em que o trecho começa.
   A voz fala num ritmo quase constante, então a posição do trecho no texto
   (em caracteres) é a posição dele no áudio. Mudou a fala, a sincronia
   acompanha. Trecho que não está na fala é erro (o valida acusa). */
export function posicaoNaFala(fala, trecho) {
  const limpo = fala.replace(/\.\.\./g, '…');
  const i = limpo.toLowerCase().indexOf(trecho.toLowerCase().replace(/\.\.\./g, '…'));
  if (i < 0) throw new Error(`naPalavra "${trecho}" não está na fala: "${fala.slice(0, 60)}…"`);
  return i / limpo.length;
}
const comPalavras = (eventos, fala) => eventos.map(ev => (ev.naPalavra != null
  ? { ...ev, naFala: Math.min(0.98, posicaoNaFala(fala, ev.naPalavra) + (ev.adiante ?? 0)) }
  : ev));

/* Cena pronta para o motor, a partir da cena do FALAS*.md e dos mapas do
   vídeo (câmera, destaques, eventos). `pasta`: subpasta dos MP3. */
export function montarCena(c, { camera = {}, destaques = {}, eventos = {}, pasta = '' } = {}, extra = {}) {
  const cam = camera[c.id];
  return {
    id: c.id,
    titulo: c.titulo,
    audio: `${pasta}${c.id}.mp3`,
    fala: c.fala,
    estimativa: c.estimativa,
    silencio: c.silencio,
    legendas: espalhar(c.legendas),
    camera: typeof cam === 'object'
      ? { ...cam, comDestaque: !!destaques[c.id] }   // com destaque, a peça fica à esquerda do quadro
      : { preset: cam ?? 'geral' },
    transicao: { ...TRANSICAO_PADRAO },
    eventos: comPalavras(eventos[c.id] ?? [], c.fala),
    destaque: destaques[c.id] ?? null,
    ...extra,
  };
}
const montar = (c, extra) => montarCena(c, { camera: CAMERA, destaques: DESTAQUES, eventos: EVENTOS }, extra);

export const CENAS = Object.fromEntries(FALAS.cenas.map(c => [c.id, montar(c)]));

/* Teste do motor: três cenas seguidas com as três situações.
   1ª com MP3 de teste (voz do Windows), 2ª sem MP3 (voz do navegador),
   3ª com silêncio de 2 s antes da fala, também sem MP3. Os arquivos
   "inexistente" forçam a voz do navegador mesmo depois que os MP3 reais
   do ElevenLabs estiverem na pasta. */
const TESTE = [
  { ...CENAS.desafio_01, audio: 'teste/desafio_01_teste.mp3' },
  { ...CENAS.desafio_02, audio: 'teste/inexistente_a.mp3' },
  { ...CENAS.medicao_05, audio: 'teste/inexistente_b.mp3' },
];

export const SEQUENCIAS = {
  completo: { titulo: 'Vídeo completo', cenas: FALAS.cenas.map(c => CENAS[c.id]) },
  corte: { titulo: 'Corte da entrega', cenas: FALAS.corte.map(id => CENAS[id]) },
  teste: { titulo: 'Teste do motor (3 cenas)', cenas: TESTE },
};

/* Duração estimada de uma sequência, em segundos. */
export function duracaoEstimada(seq) {
  return seq.cenas.reduce((a, c) => a + c.silencio + c.estimativa + c.transicao.respiro, 0);
}
