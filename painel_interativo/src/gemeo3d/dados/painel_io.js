/* Mapa de E/S do painel: quem lê e quem comanda cada sinal.

   Divisão de papéis (a demanda):
   - ARDUINO MEGA comanda a câmara. Tudo que liga, desliga ou protege passa
     por ele — ou, na segurança, por fio, sem passar por ninguém.
   - ESP32 só observa e conecta: lê os 50 medidores de energia dos produtos
     (RS-485), recebe as temperaturas do Arduino pela serial, grava o
     registro e serve o dashboard. Se o ESP32 parar, o ensaio continua.

   `sinal` aponta para a régua de interface (dados/interface.js) quando o
   ponto sai do painel para a câmara. */

export const SAIDAS_RELE = [
  // relé, pino do Arduino, o que liga, sinal(is) na régua XP/XI-01
  { rele: 'K1', pino: 'D22', funcao: 'Bobina do KM1 — compressor', via: '24 V do KM0 e PAP em série (por fio)', sinal: null },
  { rele: 'K2', pino: 'D23', funcao: 'Bobina do KM2 — liberação da resistência', via: '24 V do KM0 e relé do limitador em série (por fio)', sinal: null },
  { rele: 'K3', pino: 'D24', funcao: 'Solenoide de líquido SV-01 (220 V)', sinal: ['SOL-L', 'SOL-N'] },
  { rele: 'K4', pino: 'D25', funcao: 'Ventilador EC VT-01 (220 V)', sinal: ['VT-L', 'VT-N'] },
  { rele: 'K5', pino: 'D26', funcao: 'Luminárias da câmara (24 V)', sinal: ['LUZ1+', 'LUZ2+'] },
  { rele: 'K6', pino: 'D27', funcao: 'Aquecimento do visor da porta (24 V)', sinal: ['VIS+'] },
  { rele: 'K7', pino: 'D28', funcao: 'Sinaleiro verde H2 — ensaio rodando', sinal: null },
  { rele: 'K8', pino: 'D29', funcao: 'Sinaleiro amarelo H3 — alarme', sinal: null },
  { rele: 'K9', pino: 'D30', funcao: 'Sinaleiro vermelho H4 — falha', sinal: null },
  { rele: 'K10', pino: 'D31', funcao: 'Ventilador do painel VF-1', sinal: null },
  ...['K11', 'K12', 'K13', 'K14', 'K15', 'K16'].map((rele, i) => ({ rele, pino: `D${32 + i}`, funcao: 'reserva', sinal: null })),
];

export const SAIDAS_DIRETAS = [
  { pino: 'D9', funcao: 'SSR-01 — resistência (proporcional no tempo, janela de 2 s)', sinal: null },
  { pino: 'D10', funcao: 'PWM → AO-01 → 0–10 V da velocidade do ventilador', sinal: ['VT-AI', 'VT-GND'] },
];

export const ENTRADAS = [
  { entrada: 'E1', modulo: 'DI-1', pino: 'D38', funcao: 'Pressostato de alta fechado (lido depois do contato, na linha da bobina do KM1)', sinal: ['PAP-1', 'PAP-2'] },
  { entrada: 'E2', modulo: 'DI-1', pino: 'D39', funcao: 'Pressostato de baixa fechado', sinal: ['PBP-1', 'PBP-2'] },
  { entrada: 'E3', modulo: 'DI-1', pino: 'D40', funcao: 'Porta fechada — canal 1', sinal: ['PORTA-11', 'PORTA-12'] },
  { entrada: 'E4', modulo: 'DI-1', pino: 'D41', funcao: 'Porta fechada — canal 2 (discordância = falha da chave)', sinal: ['PORTA-21', 'PORTA-22'] },
  { entrada: 'E5', modulo: 'DI-1', pino: 'D42', funcao: 'Emergência destravada (2º contato NF)', sinal: null },
  { entrada: 'E6', modulo: 'DI-1', pino: 'D43', funcao: 'Comando ligado (KM0 selado)', sinal: null },
  { entrada: 'E7', modulo: 'DI-1', pino: 'D44', funcao: 'reserva', sinal: null },
  { entrada: 'E8', modulo: 'DI-1', pino: 'D45', funcao: 'Botão REARME', sinal: null },
  { entrada: 'E9', modulo: 'DI-2', pino: 'D46', funcao: 'Limitador N1040 normal (relé fechado)', sinal: null },
  { entrada: 'E10', modulo: 'DI-2', pino: 'D47', funcao: 'KM1 fechou (auxiliar 13-14)', sinal: null },
  { entrada: 'E11', modulo: 'DI-2', pino: 'D48', funcao: 'KM2 fechou (auxiliar 13-14)', sinal: null },
  ...['E12', 'E13', 'E14', 'E15', 'E16'].map((entrada, i) => ({ entrada, modulo: 'DI-2', pino: `D${49 + i}`, funcao: 'reserva', sinal: null })),
];

/* As temperaturas: laço 4–20 mA alimentado pelo +24 V do painel, fechado no
   shunt de 250 Ω; o Arduino lê 1–5 V. O TT-LIM passa antes pelo N1040 (o
   limitador), em série — os dois leem o mesmo laço. */
export const ANALOGICAS = ['TT-AR', 'TT-RET', 'TT-EVAP', 'TT-LIM', 'TT-P1', 'TT-P2', 'TT-P3', 'TT-P4', 'TT-P5']
  .map((sensor, i) => ({
    pino: `A${i}`, sensor, shunt: `R-${String(i + 1).padStart(2, '0')}`,
    funcao: sensor === 'TT-LIM' ? 'Corpo da resistência — também no limitador N1040 (em série)' : `Temperatura ${sensor}`,
    sinal: [`${sensor}+`, `${sensor}-`],
  }));

export const SERIAIS = [
  { de: 'CPU Serial1 (D18 TX / D19 RX)', para: 'ESP UART2 (GPIO17 / GPIO16)', via: 'NL-01 (5 V ↔ 3,3 V)',
    conteudo: 'a cada 1 s: estado, etapa, setpoint, 9 temperaturas, saídas; o ESP32 devolve só a hora' },
  { de: 'CPU Serial2 (D16 TX / D17 RX)', para: 'IHM Nextion', via: 'direto (5 V)', conteudo: 'telas da IHM local' },
];

export const BARRAMENTOS_ESP32 = [
  { nome: 'RS-485 (Modbus RTU)', pinos: 'UART1 GPIO25 TX / GPIO26 RX / GPIO27 DE', liga: 'RS-1 (isolado) → HUB no QM → 3 segmentos → 50 medidores PZEM-016, endereços 1–50; varredura completa ≈ 2 s' },
  { nome: 'I²C', pinos: 'GPIO21 SDA / GPIO22 SCL', liga: 'relógio DS3231 da placa REG' },
  { nome: 'SPI', pinos: 'GPIO18 SCK / 19 MISO / 23 MOSI / 5 CS', liga: 'leitor microSD (registro)' },
  { nome: 'Wi-Fi', pinos: 'antena externa ANT', liga: 'dashboard em tempo real (servidor web + WebSocket), hora pela rede (NTP) e envio dos registros' },
];

/* Segmentos do RS-485 depois do hub: no máximo 32 cargas por trecho. */
export const SEGMENTOS_RS485 = [
  { id: 'S1', prateleiras: [1, 2] },
  { id: 'S2', prateleiras: [3, 4] },
  { id: 'S3', prateleiras: [5] },
];
