/* Os 50 produtos durante o ensaio.

   Cada um: temperatura de corpo em 1ª ordem atrás do ar (T_ar + Rth·P, com
   constante de tempo própria), potência de entrada dependente da
   temperatura, a leitura do medidor PZEM-016 da posição (tensão, corrente,
   potência, fator de potência) e — em dois deles — um defeito latente.

   Julgamento (só nos patamares com `avalia`, depois do encharque):
     - potência fora de P_esperada(T) ± tolerância  → FALHOU
     - corpo acima da temperatura máxima            → FALHOU
     - ar fora da faixa especificada do produto ±2 K → FALHOU
   Quem chega ao fim da receita sem falhar → APROVADO. */

import { DUTS, DEFEITOS_SEMEADOS } from '../dados/duts.js';
import { TIPOS_DUT, TENSAO_POSICAO } from '../dados/tipos_dut.js';

export const STATUS = { AGUARDANDO: 'aguardando', EM_ENSAIO: 'em_ensaio', APROVADO: 'aprovado', FALHOU: 'falhou' };
const RUIDO_MEDICAO = 0.004;   // 0,4 % (1 σ) — PZEM-016: ±0,5 % de leitura
const RESOLUCAO_W = 0.1;       // o PZEM mostra a potência em passos de 0,1 W
const MARGEM_FAIXA_K = 2;

const DEFEITO_POR_DUT = Object.fromEntries(DEFEITOS_SEMEADOS.map(d => [d.dut, d]));

export function novosDuts(tAmb) {
  return DUTS.map(d => ({
    id: d.id, tipo: d.tipo,
    T: tAmb, P: 0, pEsperada: 0, V: 0, I: 0, fp: 0,
    status: STATUS.AGUARDANDO, motivo: null, falhouEm: null,
  }));
}

export function pEsperada(tipo, T) {
  const t = TIPOS_DUT[tipo];
  return t.pNomW * (1 + t.coefP * (T - 25));
}

function fatorDefeito(id, T) {
  const d = DEFEITO_POR_DUT[id];
  if (!d) return 1;
  if (d.condicao.abaixoDe !== undefined && T < d.condicao.abaixoDe) return d.efeito.fatorP;
  if (d.condicao.acimaDe !== undefined && T > d.condicao.acimaDe) return d.efeito.fatorP;
  return 1;
}

/* Um passo. `energizado` é um booleano para todos ou uma lista por posição
   (o minidisjuntor de cada produto). `emEnsaio`: só durante o ensaio o
   produto entra em julgamento. Devolve o calor liberado na câmara (W). */
export function passoDuts(lista, tAr, energizado, avaliar, rng, dt, tSim, emEnsaio = true) {
  let q = 0;
  lista.forEach((d, k) => {
    const t = TIPOS_DUT[d.tipo];
    const ligado = Array.isArray(energizado) ? energizado[k] : energizado;
    if (!ligado) {
      d.P = 0; d.pEsperada = 0; d.V = 0; d.I = 0; d.fp = 0;
      d.T += (tAr - d.T) * Math.min(1, dt / t.tau);
      return;
    }
    d.pEsperada = pEsperada(d.tipo, d.T);
    const real = d.pEsperada * fatorDefeito(d.id, d.T);
    q += real;
    d.T += (tAr + t.rthKW * real - d.T) * Math.min(1, dt / t.tau);

    // leitura do medidor da posição
    d.V = TENSAO_POSICAO * (1 + 0.002 * rng.normal());
    d.P = Math.round(Math.max(0, real * (1 + RUIDO_MEDICAO * rng.normal())) / RESOLUCAO_W) * RESOLUCAO_W;
    d.fp = d.P > 0 ? t.fp : 0;
    d.I = d.P > 0 ? d.P / (d.V * t.fp) : 0;

    if (!emEnsaio) return;
    if (d.status === STATUS.AGUARDANDO) d.status = STATUS.EM_ENSAIO;
    if (!avaliar || d.status !== STATUS.EM_ENSAIO) return;

    const desvio = (d.P - d.pEsperada) / d.pEsperada;
    let motivo = null;
    if (Math.abs(desvio) > t.tolP) {
      motivo = `Potência ${d.P.toFixed(1)} W fora de ${d.pEsperada.toFixed(1)} W ±${(t.tolP * 100).toFixed(0)} % `
        + `(desvio ${(desvio * 100).toFixed(0)} %) com o corpo a ${d.T.toFixed(1)} °C`;
    } else if (d.T > t.tMaxCorpo) {
      motivo = `Corpo a ${d.T.toFixed(1)} °C, acima do máximo de ${t.tMaxCorpo} °C`;
    } else if (tAr < t.faixa[0] - MARGEM_FAIXA_K || tAr > t.faixa[1] + MARGEM_FAIXA_K) {
      motivo = `Ar a ${tAr.toFixed(1)} °C, fora da faixa especificada ${t.faixa[0]}…${t.faixa[1]} °C`;
    }
    if (motivo) {
      d.status = STATUS.FALHOU;
      d.motivo = motivo;
      d.falhouEm = tSim;
    }
  });
  return q;
}

export function concluirDuts(lista) {
  for (const d of lista) if (d.status === STATUS.EM_ENSAIO) d.status = STATUS.APROVADO;
}

export function contarStatus(lista) {
  const c = { aguardando: 0, em_ensaio: 0, aprovado: 0, falhou: 0 };
  for (const d of lista) c[d.status] += 1;
  return c;
}
