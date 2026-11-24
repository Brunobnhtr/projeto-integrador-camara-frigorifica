/* BOM da câmara.

   Cada linha é uma INSTÂNCIA física: qual peça do catálogo, onde fica
   (mm, referencial da câmara — ver dados/camara.js) e com que rotação
   (graus, em X/Y/Z). */

import { CAMARA } from './camara.js';

const R = CAMARA.rack;

export const CAMARA_BOM = [
  // ---------------- estrutura ----------------
  { inst: 'GAB', peca: 'gab-ct650', area: 'estrutura', pos: [0, 0, 0] },
  { inst: 'PORTA', peca: 'porta-ct650', area: 'estrutura', pos: [-600, 450, 425] },
  { inst: 'RACK', peca: 'rack-ct650', area: 'estrutura', pos: [0, 0, 0] },
  { inst: 'PC-01', peca: 'passa-cabo-100', area: 'estrutura', pos: [600, CAMARA.passaCabo.y, CAMARA.passaCabo.z], rot: [0, 0, -90] },
  { inst: 'XI-01', peca: 'cx-interface', area: 'estrutura',
    pos: [600 + CAMARA.caixaInterface.p / 2, CAMARA.caixaInterface.y, CAMARA.caixaInterface.z], rot: [0, 90, 0] },
  { inst: 'CHICOTE', peca: 'chicote-dut-50', area: 'estrutura', pos: [0, 0, 0] },
  // uma tomada atrás de cada posição (desenhadas junto com os produtos)
  { inst: 'TOMADAS', peca: 'tomada-posicao', area: 'estrutura', pos: [0, 0, 0], qtd: 50 },

  // ---------------- casa de máquinas ----------------
  { inst: 'UC-01', peca: 'emb-uc-075', area: 'casa_maquinas', pos: [-150, 40, -20] },
  // filtro (22–198 mm) e visor (205–295 mm) na mesma vertical, sem se tocar
  { inst: 'FS-01', peca: 'dan-dml032', area: 'casa_maquinas', pos: [330, 110, -340] },
  { inst: 'VI-01', peca: 'dan-sgn', area: 'casa_maquinas', pos: [330, 250, -340] },
  { inst: 'SV-01', peca: 'dan-evr3', area: 'casa_maquinas', pos: [330, 340, -340] },
  { inst: 'PAP', peca: 'dan-kp5', area: 'casa_maquinas', pos: [420, 190, 300] },
  { inst: 'PBP', peca: 'dan-kp1', area: 'casa_maquinas', pos: [520, 190, 300] },

  // ---------------- plenum traseiro (dentro da cavidade) ----------------
  { inst: 'EV-01', peca: 'evap-1k5', area: 'plenum', pos: [0, 1100, -265] },
  { inst: 'BD-01', peca: 'bandeja-cond', area: 'plenum', pos: [0, 930, -265] },
  { inst: 'VX-01', peca: 'dan-t2', area: 'plenum', pos: [440, 1010, -265] },
  { inst: 'RA-01', peca: 'res-aletada-2k', area: 'plenum', pos: [0, 1300, -265] },
  // centro em 1425: o corpo de 240 mm vai de 1305 a 1545, abaixo do teto (1550)
  { inst: 'VT-01', peca: 'ebm-w3g200', area: 'plenum', pos: [0, 1425, -250] },

  // ---------------- sensores (todos 4–20 mA) ----------------
  { inst: 'TT-AR', peca: 'pt100-txblock', area: 'cavidade', pos: [-300, 1370, 230], funcao: 'Ar insuflado — entrada do controle' },
  { inst: 'TT-RET', peca: 'pt100-txblock', area: 'cavidade', pos: [0, 600, -185], funcao: 'Ar de retorno ao plenum' },
  { inst: 'TT-EVAP', peca: 'pt100-txblock', area: 'plenum', pos: [380, 1080, -205], funcao: 'Aletas do evaporador — fim do degelo' },
  { inst: 'TT-LIM', peca: 'pt100-txblock', area: 'plenum', pos: [-380, 1320, -205], funcao: 'Saída da resistência — limitador de sobretemperatura' },
  ...R.yTopo.map((y, i) => ({
    inst: `TT-P${i + 1}`, peca: 'pt100-txblock', area: 'cavidade', pos: [470, y + 20, 60],
    funcao: `Ar na prateleira ${i + 1}`,
  })),

  // ---------------- porta e iluminação ----------------
  // na face lateral direita, junto à frente; o atuador fica na porta
  { inst: 'SQ-PORTA', peca: 'sch-az16', area: 'estrutura', pos: [616, 1100, 380], rot: [0, 90, 0] },
  { inst: 'LUZ-1', peca: 'luz-led-24', area: 'cavidade', pos: [-250, 1540, 140] },
  { inst: 'LUZ-2', peca: 'luz-led-24', area: 'cavidade', pos: [250, 1540, 140] },
];

export const INSTANCIAS_CAMARA = Object.fromEntries(CAMARA_BOM.map(l => [l.inst, l]));
