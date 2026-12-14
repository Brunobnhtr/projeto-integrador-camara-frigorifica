/* Estado visual de cada peça manobrável, calculado da foto do simulador.

   É o que os modelos 3D desenham (alavanca em cima ou embaixo, bobina
   acesa, contato fechado, sinaleiro aceso) e o que a rede elétrica usa para
   saber por onde a energia passa. A narração pode SOBREPOR estes estados
   peça a peça (loja.narracao.sobrepor) para mostrar em câmera lenta, na
   ordem certa, o que o simulador fez de uma vez.

   JS puro. */

import { DUTS } from '../dados/duts.js';

const dois = n => String(n).padStart(2, '0');

export function estadosVisuais(f) {
  const e = {};
  if (!f) return e;
  const rodando = f.estado === 'RODANDO';
  const alerta = f.alarmes.some(a => a.nivel === 'alerta');
  const falha = f.emergencia || f.alarmes.some(a => a.nivel === 'falha');
  const p = f.painel;

  for (const [inst, fechado] of Object.entries(p)) e[inst] = { fechado };
  f.dp.forEach((fechado, i) => { e[`DP-${dois(i + 1)}`] = { fechado }; });

  // contatores: KM0 (comando com selo), KM1 (compressor), KM2 (liberação da resistência)
  const km2 = f.km0 && rodando && !f.limitadorAtuou && p.QF2;
  e.KM0 = { bobina: f.km0, fechado: f.km0 };
  e.KM1 = { bobina: f.compressor.ligado, fechado: f.compressor.ligado };
  e.KM2 = { bobina: km2, fechado: km2 };

  // relés de interface K1–K16 (o que o Arduino comanda)
  const K = {
    K1: f.compressor.ligado, K2: rodando, K3: f.compressor.ligado, K4: f.ventilador.ligado,
    K5: f.portaAberta, K6: rodando, K7: rodando, K8: alerta, K9: falha, K10: f.logica,
  };
  for (let i = 1; i <= 16; i++) e[`K${i}`] = { bobina: !!K[`K${i}`] && f.logica };

  e['SSR-01'] = { conduzindo: f.aquecDuty > 0.02 };
  e.S1 = { pressionado: false };
  e.S2 = { pressionado: false };
  e.S3 = { pressionado: false };
  e.SE = { acionado: f.emergencia };
  e.H1 = { aceso: f.logica };
  e.H2 = { aceso: f.logica && rodando };
  e.H3 = { aceso: f.logica && alerta };
  e.H4 = { aceso: f.logica && falha };
  // H5: produtos energizados — alguma prateleira com energia no quadro de medição
  const pratLigada = pr => p.Q0 && p.QG && p.QF5 && p[pr <= 2 ? 'DR-P1' : 'DR-P2'] && p[`FQ-${pr}`];
  e.H5 = { aceso: [1, 2, 3, 4, 5].some(pratLigada) };
  e.LIM = { ligado: f.logica, rele: f.logica && !f.limitadorAtuou };
  e.CPU = { ligado: f.logica, pronto: f.boot.arduino };
  e.ESP = { ligado: f.logica, pronto: f.boot.esp };
  e.IHM = { ligado: f.boot.ihm };
  e.PS1 = { ligado: f.logica };
  e.PS2 = { ligado: f.logica };

  // medidores das posições: ligados quando o minidisjuntor da posição está fechado
  DUTS.forEach((d, i) => {
    const pr = d.prateleira;
    // o medidor só tem tensão com o KM3 fechado (alimentação liberada no ensaio)
    const lig = pratLigada(pr) && f.dp[i] && f.produtosLiberados !== false;
    e[`P-${dois(i + 1)}`] = { ligado: lig, comunicando: lig && f.boot.esp, P: f.duts[i]?.P ?? 0 };
  });

  // contatos de campo, na câmara
  e.PAP = { fechado: !f.compressor.ap };
  e.PBP = { fechado: !f.compressor.bp };
  e['SQ-PORTA'] = { fechado: !f.portaAberta };
  return e;
}
