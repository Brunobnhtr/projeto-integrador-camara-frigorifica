/* ★ A rede elétrica: todo fio, de borne a borne.

   Cada fio: { id, de: 'INST:borne', para: 'INST:borne', pot, secao, via, circuito }
     pot  — L (fase 220 V), N (neutro), PE (terra), 24V, 0V, SIG (24 V comandado),
            AN (laço 4–20 mA), 5V, GND, CMD (saída 5 V do Arduino), DADOS, RS485
     via  — 'painel' (dentro de um quadro, pelas canaletas), 'porta' (vai à porta
            pelo chicote da dobradiça), 'cabo' (sai do quadro pela eletrocalha),
            'camara' (dentro da câmara, da caixa XI-01 até a peça)
   Os bornes de régua têm '1' (lado de dentro do quadro) e '2' (lado do cabo).

   Daqui saem os fios em 3D (lib/fiacao_geo.js), a energização ao vivo e o
   caminho da energia da narração (lib/rede_grafo.js). JS puro. */

import { SINAIS_INTERFACE, SENSORES_TEMPERATURA } from './interface.js';
import { DUTS } from './duts.js';
import { SEGMENTOS_RS485 } from './painel_io.js';

const dois = n => String(n).padStart(2, '0');
const fios = [];
let n = 0;
function f(de, para, pot, { secao, via = 'painel', circuito = '' } = {}) {
  const s = secao ?? ({ L: 2.5, N: 2.5, PE: 2.5 }[pot] ?? (pot === 'AN' || pot === 'DADOS' || pot === 'RS485' || pot === 'CMD' ? 0.25 : 0.75));
  fios.push({ id: `W${String(++n).padStart(3, '0')}`, de, para, pot, secao: s, via, circuito });
}
const xp = id => `XP:${SINAIS_INTERFACE.find(s => s.id === id).borne}`;
const xq = id => `XQ:${SINAIS_INTERFACE.find(s => s.id === id).borne}`;
const ligaEmCadeia = (nos, pot, op) => nos.slice(1).forEach((no, i) => f(nos[i], no, pot, op));

// ══════════════════ painel de controle (QP) — potência 220 V ══════════════════
const P = { circuito: 'Entrada e proteção' };
f('X0:L:2', 'Q0:1', 'L', { ...P, secao: 4 });
f('X0:N:2', 'Q0:3', 'N', { ...P, secao: 4 });
f('Q0:2', 'QG:1', 'L', { ...P, secao: 4 });
f('Q0:4', 'QG:3', 'N', { ...P, secao: 4 });
// O QG alimenta dois ramos: o QF5 (quadro de medição, que tem os DRs dele) e o
// DR geral (câmara e painel). Assim nenhum DR de 30 mA fica em série com outro
// e a fuga das 50 fontes dos produtos não soma no DR geral.
f('QG:2', 'QF5:1', 'L', { ...P, secao: 4 });
f('QG:4', 'QF5:3', 'N', { ...P, secao: 4 });
f('QF5:1', 'DR:1', 'L', { ...P, secao: 4 });
f('QF5:3', 'DR:3', 'N', { ...P, secao: 4 });
f('DR:2', 'QF1:1', 'L', { ...P, secao: 4 });
f('DR:4', 'QF1:3', 'N', { ...P, secao: 4 });
// pente de distribuição: QF1 → QF4 em cadeia pelos bornes de cima
ligaEmCadeia(['QF1:1', 'QF2:1', 'QF3:1', 'QF4:1'], 'L', { ...P, secao: 4 });
ligaEmCadeia(['QF1:3', 'QF2:3', 'QF3:3', 'QF4:3'], 'N', { ...P, secao: 4 });

const C1 = { circuito: 'Compressor' };
f('QF1:2', 'KM1:1', 'L', { ...C1, secao: 1.5 });
f('QF1:4', 'KM1:3', 'N', { ...C1, secao: 1.5 });
f('KM1:2', `${xp('CMP-L')}:1`, 'L', { ...C1, secao: 1.5 });
f('KM1:4', `${xp('CMP-N')}:1`, 'N', { ...C1, secao: 1.5 });

const C2 = { circuito: 'Resistência' };
f('QF2:2', 'KM2:1', 'L', C2);
f('QF2:4', 'KM2:3', 'N', C2);
f('KM2:2', 'SSR-01:1', 'L', C2);
f('SSR-01:2', `${xp('RES-L')}:1`, 'L', C2);
f('KM2:4', `${xp('RES-N')}:1`, 'N', C2);

const C3 = { circuito: 'Ventilador e solenoide', secao: 1.5 };
f('QF3:2', 'KR:K4-COM', 'L', C3);
f('KR:K4-COM', 'KR:K3-COM', 'L', C3);
f('KR:K4-NA', `${xp('VT-L')}:1`, 'L', C3);
f('KR:K3-NA', `${xp('SOL-L')}:1`, 'L', C3);
f('QF3:4', `${xp('VT-N')}:1`, 'N', C3);
f(`${xp('VT-N')}:1`, `${xp('SOL-N')}:1`, 'N', C3);

const C4 = { circuito: 'Fontes e limitador', secao: 1.5 };
f('QF4:2', 'PS1:L', 'L', C4);
f('PS1:L', 'PS2:L', 'L', C4);
f('QF4:4', 'PS1:N', 'N', C4);
f('PS1:N', 'PS2:N', 'N', C4);
f('QF4:2', 'LIM:1', 'L', { ...C4, via: 'porta', secao: 0.75 });
f('QF4:4', 'LIM:2', 'N', { ...C4, via: 'porta', secao: 0.75 });

const C5 = { circuito: 'Alimentação do quadro de medição' };
f('QF5:2', 'XQ0:L:1', 'L', { ...C5, via: 'cabo' });
f('QF5:4', 'XQ0:N:1', 'N', { ...C5, via: 'cabo' });

const PE = { circuito: 'Aterramento' };
f('X0:PE:2', 'XP:PE1:1', 'PE', PE);
f('X0:PE:2', 'XQ0:PE:1', 'PE', { ...PE, via: 'cabo' });
for (const s of ['CMP-PE', 'RES-PE', 'VT-PE']) f('XP:PE1:1', `${xp(s)}:1`, 'PE', PE);

// ══════════════════ comando 24 V: KM0 com selo e emergência ══════════════════
const CM = { circuito: 'Comando com selo (KM0)' };
f('PS1:+V', 'SE:11', '24V', { ...CM, via: 'porta' });
f('SE:12', 'S2:11', 'SIG', { ...CM, via: 'porta' });
f('S2:12', 'S1:13', 'SIG', { ...CM, via: 'porta' });
f('S1:14', 'KM0:A1', 'SIG', { ...CM, via: 'porta' });
f('S2:12', 'KM0:13', 'SIG', { ...CM, via: 'porta' });      // o selo: auxiliar em paralelo com o LIGA
f('KM0:14', 'KM0:A1', 'SIG', CM);
f('KM0:A2', 'PS1:-V', '0V', CM);
f('PS1:+V2', 'KM0:1', '24V', CM);

const B1 = { circuito: 'Bobina do KM1 (compressor)' };
f('KM0:2', 'KR:K1-COM', 'SIG', B1);
f('KR:K1-NA', `${xp('PAP-1')}:1`, 'SIG', B1);
f(`${xp('PAP-2')}:1`, 'KM1:A1', 'SIG', B1);
f('KM1:A2', 'PS1:-V2', '0V', B1);

const B2 = { circuito: 'Bobina do KM2 (liberação da resistência)' };
f('KM0:2', 'LIM:3', 'SIG', { ...B2, via: 'porta' });
f('LIM:4', 'KR:K2-COM', 'SIG', { ...B2, via: 'porta' });
f('KR:K2-NA', 'KM2:A1', 'SIG', B2);
f('KM2:A2', 'PS1:-V2', '0V', B2);

// ══════════════════ cargas 24 V pelos relés de interface ══════════════════
const R24 = { circuito: 'Relés de interface 24 V' };
f('PS1:+V', 'KR:K5-COM', '24V', R24);
ligaEmCadeia(['KR:K5-COM', 'KR:K6-COM', 'KR:K7-COM', 'KR:K8-COM', 'KR:K9-COM', 'KR:K10-COM'], '24V', R24);
f('KR:K5-NA', `${xp('LUZ1+')}:1`, 'SIG', R24);
f(`${xp('LUZ1+')}:1`, `${xp('LUZ2+')}:1`, 'SIG', R24);
f('KR:K6-NA', `${xp('VIS+')}:1`, 'SIG', R24);
f('PS1:-V', `${xp('LUZ1-')}:1`, '0V', R24);
ligaEmCadeia([`${xp('LUZ1-')}:1`, `${xp('LUZ2-')}:1`, `${xp('VIS-')}:1`], '0V', R24);
const SN = { circuito: 'Sinaleiros', via: 'porta' };
f('PS1:+V', 'H1:X1', '24V', SN);
f('KR:K7-NA', 'H2:X1', 'SIG', SN);
f('KR:K8-NA', 'H3:X1', 'SIG', SN);
f('KR:K9-NA', 'H4:X1', 'SIG', SN);
f('H1:X2', 'PS1:-V', '0V', SN);
ligaEmCadeia(['H1:X2', 'H2:X2', 'H3:X2', 'H4:X2'], '0V', SN);
f('KR:K10-NA', 'VF-1:X1', 'SIG', { ...SN, circuito: 'Ventilação do painel' });
f('VF-1:X2', 'H4:X2', '0V', { ...SN, circuito: 'Ventilação do painel' });

// ══════════════════ entradas do Arduino (24 V → optoacoplador) ══════════════════
const EN = { circuito: 'Entradas do Arduino' };
f(`${xp('PAP-2')}:1`, 'DI-1:E1', 'SIG', EN);
f('PS1:+V', `${xp('PBP-1')}:1`, '24V', EN);
f(`${xp('PBP-2')}:1`, 'DI-1:E2', 'SIG', EN);
f('PS1:+V', `${xp('PORTA-11')}:1`, '24V', EN);
f(`${xp('PORTA-12')}:1`, 'DI-1:E3', 'SIG', EN);
f(`${xp('PORTA-11')}:1`, `${xp('PORTA-21')}:1`, '24V', EN);
f(`${xp('PORTA-22')}:1`, 'DI-1:E4', 'SIG', EN);
f('SE:11', 'SE:21', '24V', { ...EN, via: 'porta' });
f('SE:22', 'DI-1:E5', 'SIG', { ...EN, via: 'porta' });
f('KM0:2', 'DI-1:E6', 'SIG', EN);
f('PS1:+V', 'S3:13', '24V', { ...EN, via: 'porta' });
f('S3:14', 'DI-1:E8', 'SIG', { ...EN, via: 'porta' });
f('LIM:4', 'DI-2:E9', 'SIG', { ...EN, via: 'porta' });
f('PS1:+V', 'KM1:13', '24V', EN);
f('KM1:14', 'DI-2:E10', 'SIG', EN);
f('KM1:13', 'KM2:13', '24V', EN);
f('KM2:14', 'DI-2:E11', 'SIG', EN);
f('PS1:-V', 'DI-1:COM', '0V', EN);
f('DI-1:COM', 'DI-2:COM', '0V', EN);
['E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E8'].forEach(e => f(`DI-1:${e}O`, `CPU:D${37 + Number(e.slice(1))}`, 'CMD', EN));
['E9', 'E10', 'E11'].forEach(e => f(`DI-2:${e}O`, `CPU:D${37 + Number(e.slice(1))}`, 'CMD', EN));

// ══════════════════ laços 4–20 mA ══════════════════
SENSORES_TEMPERATURA.forEach((s, i) => {
  const r = `R-${dois(i + 1)}`;
  const L = { circuito: `Laço 4–20 mA ${s}` };
  f('PS1:+V', `${xp(`${s}+`)}:1`, 'AN', L);
  if (s === 'TT-LIM') {
    f(`${xp(`${s}-`)}:1`, 'LIM:9', 'AN', { ...L, via: 'porta' });
    f('LIM:10', `${r}:1`, 'AN', { ...L, via: 'porta' });
  } else {
    f(`${xp(`${s}-`)}:1`, `${r}:1`, 'AN', L);
  }
  f(`${r}:2`, 'PS1:-V', '0V', L);
  f(`${r}:1`, `CPU:A${i}`, 'AN', L);
});

// ══════════════════ 5 V da lógica, Arduino, ESP32 ══════════════════
const LG = { circuito: 'Lógica 5 V' };
f('PS2:+V', 'CPU:5V', '5V', LG);
f('PS2:-V', 'CPU:GND', 'GND', LG);
f('CPU:5V', 'ESP:5V', '5V', LG);
f('CPU:GND', 'ESP:GND', 'GND', LG);
f('PS2:+V', 'KR:VCC', '5V', LG);
f('PS2:-V', 'KR:GND', 'GND', LG);
f('PS2:+V', 'IHM:5V', '5V', { ...LG, via: 'porta' });
f('PS2:-V', 'IHM:GND', 'GND', { ...LG, via: 'porta' });
f('KR:VCC', 'DI-1:VCC', '5V', LG);
f('DI-1:VCC', 'DI-2:VCC', '5V', LG);
f('CPU:5V', 'NL-01:HV', '5V', LG);
f('ESP:3V3', 'NL-01:LV', '5V', LG);
f('PS2:-V', 'SSR-01:4-', 'GND', LG);
const AR = { circuito: 'Saídas do Arduino' };
f('CPU:D9', 'SSR-01:3+', 'CMD', AR);
f('CPU:D10', 'AO-01:IN', 'CMD', AR);
f('AO-01:OUT', `${xp('VT-AI')}:1`, 'AN', AR);
f('AO-01:GND', `${xp('VT-GND')}:1`, 'GND', AR);
for (let k = 1; k <= 10; k++) f(`CPU:D${21 + k}`, `KR:IN${k}`, 'CMD', AR);
const SR = { circuito: 'Comunicação' };
f('CPU:TX1', 'NL-01:HV1', 'DADOS', SR);
f('NL-01:LV1', 'ESP:GPIO16', 'DADOS', SR);
f('ESP:GPIO17', 'NL-01:LV2', 'DADOS', SR);
f('NL-01:HV2', 'CPU:RX1', 'DADOS', SR);
f('CPU:TX2', 'IHM:RX', 'DADOS', { ...SR, via: 'porta' });
f('IHM:TX', 'CPU:RX2', 'DADOS', { ...SR, via: 'porta' });
f('ESP:GPIO25', 'RS-1:TX', 'DADOS', SR);
f('RS-1:RX', 'ESP:GPIO26', 'DADOS', SR);
f('ESP:GPIO27', 'RS-1:DE', 'DADOS', SR);
f('ESP:GPIO21', 'REG:SDA', 'DADOS', SR);
f('ESP:GPIO22', 'REG:SCL', 'DADOS', SR);
f('ESP:GPIO18', 'REG:SCK', 'DADOS', SR);
f('ESP:GPIO5', 'REG:CS', 'DADOS', SR);
f('RS-1:A', 'HUB:IN-A', 'RS485', { ...SR, via: 'cabo' });
f('RS-1:B', 'HUB:IN-B', 'RS485', { ...SR, via: 'cabo' });

// ══════════════════ quadro de medição (QM) ══════════════════
const QM = { circuito: 'Quadro de medição' };
f('XQ0:L:2', 'DR-P1:1', 'L', QM);
f('DR-P1:1', 'DR-P2:1', 'L', QM);
f('XQ0:N:2', 'DR-P1:3', 'N', QM);
f('DR-P1:3', 'DR-P2:3', 'N', QM);
f('DR-P1:2', 'FQ-1:1', 'L', QM);
f('FQ-1:1', 'FQ-2:1', 'L', QM);
f('DR-P1:4', 'FQ-1:3', 'N', QM);
f('FQ-1:3', 'FQ-2:3', 'N', QM);
f('DR-P2:2', 'FQ-3:1', 'L', QM);
ligaEmCadeia(['FQ-3:1', 'FQ-4:1', 'FQ-5:1'], 'L', QM);
f('DR-P2:4', 'FQ-3:3', 'N', QM);
ligaEmCadeia(['FQ-3:3', 'FQ-4:3', 'FQ-5:3'], 'N', QM);
f('XQ0:PE:2', 'XQ:PE1:1', 'PE', QM);
for (let p = 1; p <= 5; p++) f('XQ:PE1:1', `${xq(`PE-P${p}`)}:1`, 'PE', QM);

for (let p = 1; p <= 5; p++) {
  const ds = DUTS.filter(d => d.prateleira === p);
  const PR = { circuito: `Prateleira ${p}`, secao: 0.75 };
  const dp = ds.map(d => `DP-${dois(d.indice + 1)}`);
  f(`FQ-${p}:2`, `${dp[0]}:1`, 'L', { ...PR, secao: 1.5 });
  ligaEmCadeia(dp.map(x => `${x}:1`), 'L', { ...PR, secao: 1.5 });            // pente da prateleira
  f(`FQ-${p}:4`, `${xq(`N-P${p}`)}:1`, 'N', { ...PR, secao: 1.5 });
  f(`${xq(`N-P${p}`)}:1`, `P-${dois(ds[0].indice + 1)}:N`, 'N', PR);
  ligaEmCadeia(ds.map(d => `P-${dois(d.indice + 1)}:N`), 'N', PR);
  for (const d of ds) {
    const k = dois(d.indice + 1);
    f(`DP-${k}:2`, `P-${k}:L-IN`, 'L', PR);
    f(`P-${k}:L-OUT`, `${xq(`${d.id}-L`)}:1`, 'L', PR);
  }
}
// RS-485: hub → segmentos → medidores em cadeia
SEGMENTOS_RS485.forEach((sg, i) => {
  const med = DUTS.filter(d => sg.prateleiras.includes(d.prateleira)).map(d => `P-${dois(d.indice + 1)}`);
  const RS = { circuito: `RS-485 ${sg.id}` };
  f(`HUB:S${i + 1}A`, `${med[0]}:A`, 'RS485', RS);
  f(`HUB:S${i + 1}B`, `${med[0]}:B`, 'RS485', RS);
  ligaEmCadeia(med.map(m => `${m}:A`), 'RS485', RS);
  ligaEmCadeia(med.map(m => `${m}:B`), 'RS485', RS);
});

// ══════════════════ cabos até a câmara e fiação dentro dela ══════════════════
for (const s of SINAIS_INTERFACE) {
  const quadro = s.regua === 'X4' ? 'XQ' : 'XP';
  f(`${quadro}:${s.borne}:2`, `XI-01:${s.borne}`, s.tipo === 'pe' ? 'PE' : potDoTipo(s), { via: 'cabo', circuito: `Cabo ${s.regua}` });
  const [inst, borne] = s.origem;
  f(`XI-01:${s.borne}`, `${inst}:${borne}`, s.tipo === 'pe' ? 'PE' : potDoTipo(s), { via: 'camara', circuito: `Câmara — ${s.id}` });
}
function potDoTipo(s) {
  if (s.tipo === 'pot_230vca' || s.tipo === 'dut_220vca') return /-N$|N$/.test(s.id) ? 'N' : /PE$/.test(s.id) ? 'PE' : 'L';
  if (s.tipo === 'neutro_220vca') return 'N';
  if (s.tipo === 'an_4_20ma' || s.tipo === 'an_0_10v') return 'AN';
  return /-$/.test(s.id) ? "0V" : "SIG";
}

export const FIOS = fios;
export const FIO_POR_ID = Object.fromEntries(fios.map(x => [x.id, x]));

/* Cor de cada potencial (NBR 5410 / IEC 60204-1 para o comando em CC). */
export const COR_POT = {
  L: '#1b1b1b', N: '#4dabf7', PE: '#94d82d', '24V': '#1c3faa', SIG: '#4263eb', '0V': '#dee2e6',
  AN: '#7048e8', '5V': '#e03131', GND: '#343a40', CMD: '#f08c00', DADOS: '#868e96', RS485: '#be4bdb',
};
export const NOME_POT = {
  L: 'fase 220 V', N: 'neutro', PE: 'terra', '24V': '+24 Vcc', SIG: '24 V comandado', '0V': '0 V do comando',
  AN: 'laço 4–20 mA', '5V': '+5 V da lógica', GND: 'GND da lógica', CMD: 'sinal do Arduino', DADOS: 'dados', RS485: 'RS-485',
};
