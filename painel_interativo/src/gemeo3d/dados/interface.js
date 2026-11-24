/* ★ Régua de bornes de interface câmara ↔ painel (caixa XI-01).

   É a fronteira entre a câmara e o painel. Tudo que sai da câmara chega
   aqui como um sinal padronizado. Do lado do painel, a régua XP (painel de
   controle, X1–X3) e a XQ (quadro de medição, X4) repetem os mesmos bornes,
   na mesma ordem (dados/painel_bom.js); o mapa de E/S (dados/painel_io.js)
   diz quem lê ou comanda cada um.

   Cada sinal:
     id      — nome do sinal
     borne   — régua:posição na caixa de interface
     tipo    — 'pot_230vca' | 'dig_24vcc' | 'alim_24vcc' | 'an_4_20ma' | 'an_0_10v' | 'dut_220vca' | 'neutro_220vca' | 'pe'
     origem  — [instância, borne da peça] do lado da câmara
     funcao  — o que o painel faz com ele */

import { CAMARA } from './camara.js';

const sinais = [];
const regua = { X1: 0, X2: 0, X3: 0, X4: 0 };
function add(r, id, tipo, origem, funcao) {
  regua[r] += 1;
  sinais.push({ id, borne: `${r}:${regua[r]}`, regua: r, tipo, origem, funcao });
}

// X1 — potência 220 Vca
add('X1', 'CMP-L', 'pot_230vca', ['UC-01', 'L'], 'Fase do compressor (via disjuntor-motor + contator)');
add('X1', 'CMP-N', 'pot_230vca', ['UC-01', 'N'], 'Neutro do compressor');
add('X1', 'CMP-PE', 'pot_230vca', ['UC-01', 'PE'], 'Terra do compressor');
add('X1', 'RES-L', 'pot_230vca', ['RA-01', 'L'], 'Fase da resistência (via SSR/contator + limitador)');
add('X1', 'RES-N', 'pot_230vca', ['RA-01', 'N'], 'Neutro da resistência');
add('X1', 'RES-PE', 'pot_230vca', ['RA-01', 'PE'], 'Terra da resistência');
add('X1', 'VT-L', 'pot_230vca', ['VT-01', 'L'], 'Fase do ventilador EC');
add('X1', 'VT-N', 'pot_230vca', ['VT-01', 'N'], 'Neutro do ventilador EC');
add('X1', 'VT-PE', 'pot_230vca', ['VT-01', 'PE'], 'Terra do ventilador EC');
add('X1', 'SOL-L', 'pot_230vca', ['SV-01', 'L'], 'Bobina da solenoide de líquido');
add('X1', 'SOL-N', 'pot_230vca', ['SV-01', 'N'], 'Retorno da bobina da solenoide');

// X2 — digitais e alimentações 24 Vcc
add('X2', 'PAP-1', 'dig_24vcc', ['PAP', '1'], 'Pressostato de alta — contato NF');
add('X2', 'PAP-2', 'dig_24vcc', ['PAP', '2'], 'Pressostato de alta — retorno');
add('X2', 'PBP-1', 'dig_24vcc', ['PBP', '1'], 'Pressostato de baixa — contato NF');
add('X2', 'PBP-2', 'dig_24vcc', ['PBP', '2'], 'Pressostato de baixa — retorno');
add('X2', 'PORTA-11', 'dig_24vcc', ['SQ-PORTA', '11'], 'Chave de porta — canal 1');
add('X2', 'PORTA-12', 'dig_24vcc', ['SQ-PORTA', '12'], 'Chave de porta — canal 1, retorno');
add('X2', 'PORTA-21', 'dig_24vcc', ['SQ-PORTA', '21'], 'Chave de porta — canal 2');
add('X2', 'PORTA-22', 'dig_24vcc', ['SQ-PORTA', '22'], 'Chave de porta — canal 2, retorno');
add('X2', 'LUZ1+', 'alim_24vcc', ['LUZ-1', '+'], 'Luminária 1');
add('X2', 'LUZ1-', 'alim_24vcc', ['LUZ-1', '−'], 'Luminária 1, retorno');
add('X2', 'LUZ2+', 'alim_24vcc', ['LUZ-2', '+'], 'Luminária 2');
add('X2', 'LUZ2-', 'alim_24vcc', ['LUZ-2', '−'], 'Luminária 2, retorno');
add('X2', 'VIS+', 'alim_24vcc', ['PORTA', 'V+'], 'Aquecimento do visor');
add('X2', 'VIS-', 'alim_24vcc', ['PORTA', 'V−'], 'Aquecimento do visor, retorno');

// X3 — analógicos
const SENSORES = ['TT-AR', 'TT-RET', 'TT-EVAP', 'TT-LIM', ...CAMARA.rack.yTopo.map((_, i) => `TT-P${i + 1}`)];
for (const s of SENSORES) {
  add('X3', `${s}+`, 'an_4_20ma', [s, '+'], `Laço 4–20 mA de ${s} (alimentado pelo painel)`);
  add('X3', `${s}-`, 'an_4_20ma', [s, '−'], `Retorno do laço de ${s} → entrada analógica`);
}
add('X3', 'VT-AI', 'an_0_10v', ['VT-01', 'AI'], 'Velocidade do ventilador EC (0–10 V)');
add('X3', 'VT-GND', 'an_0_10v', ['VT-01', 'GND'], 'Referência do 0–10 V');

// X4 — os 50 produtos sob ensaio, todos bivolt em 220 Vca: uma FASE por
// posição (é nela que o medidor PZEM-016 da posição fica), neutro e terra
// comuns por prateleira
for (let i = 1; i <= 50; i++) {
  const id = `DUT-${String(i).padStart(2, '0')}`;
  add('X4', `${id}-L`, 'dut_220vca', [id, 'L'], `Fase 220 Vca de ${id} — potência medida no quadro de medição`);
}
for (let p = 1; p <= CAMARA.rack.prateleiras; p++) {
  add('X4', `N-P${p}`, 'neutro_220vca', ['CHICOTE', `N-P${p}`], `Neutro dos 10 produtos da prateleira ${p}`);
}
for (let p = 1; p <= CAMARA.rack.prateleiras; p++) {
  add('X4', `PE-P${p}`, 'pe', ['CHICOTE', `PE-P${p}`], `Terra das tomadas da prateleira ${p}`);
}

export const SINAIS_INTERFACE = sinais;
export const SENSORES_TEMPERATURA = SENSORES;
export const TOTAL_BORNES_INTERFACE = sinais.length;
