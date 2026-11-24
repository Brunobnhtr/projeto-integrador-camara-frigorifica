/* Receitas de ensaio.

   Com 50 produtos diferentes no mesmo rack, a receita é a INTERSEÇÃO das
   faixas especificadas, com margem: o produto mais restrito do mix
   (condicionador de sinal, até +70 °C) limita o patamar quente a +60 °C.

   Etapa:
     tipo 'rampa'   — vai ao setpoint o mais rápido possível; termina quando o
                      ar fica dentro de ±1 K por 60 s
     tipo 'patamar' — segura o setpoint por `duracao` segundos
     avalia         — os produtos são julgados neste patamar, depois de
                      `encharque` segundos (o corpo precisa alcançar o ar) */

export const RECEITAS = {
  CICLO: {
    nome: 'Ciclo frio-quente (−20 / +60 °C)',
    etapas: [
      { nome: 'Descida a −20 °C', tipo: 'rampa', sp: -20 },
      { nome: 'Patamar frio −20 °C', tipo: 'patamar', sp: -20, duracao: 1800, avalia: true, encharque: 600 },
      { nome: 'Subida a +60 °C', tipo: 'rampa', sp: 60 },
      { nome: 'Patamar quente +60 °C', tipo: 'patamar', sp: 60, duracao: 1800, avalia: true, encharque: 600 },
      { nome: 'Retorno a +25 °C', tipo: 'rampa', sp: 25 },
    ],
  },
  FRIO: {
    nome: 'Ensaio frio (−20 °C)',
    etapas: [
      { nome: 'Descida a −20 °C', tipo: 'rampa', sp: -20 },
      { nome: 'Patamar frio −20 °C', tipo: 'patamar', sp: -20, duracao: 3600, avalia: true, encharque: 600 },
      { nome: 'Retorno a +25 °C', tipo: 'rampa', sp: 25 },
    ],
  },
  QUENTE: {
    nome: 'Ensaio quente (+60 °C)',
    etapas: [
      { nome: 'Subida a +60 °C', tipo: 'rampa', sp: 60 },
      { nome: 'Patamar quente +60 °C', tipo: 'patamar', sp: 60, duracao: 3600, avalia: true, encharque: 600 },
      { nome: 'Retorno a +25 °C', tipo: 'rampa', sp: 25 },
    ],
  },
};

/* Ajustes que o operador faz na IHM (tela AJUSTES). Com os valores padrão a
   receita é exatamente a de cima; patamarMin null = a duração da receita. */
export const AJUSTE_PADRAO = { frio: -20, quente: 60, patamarMin: null, ciclos: 1 };
export const LIMITES_AJUSTE = {
  frio: { min: -25, max: 0, passo: 5, un: '°C', nome: 'Setpoint frio' },
  quente: { min: 30, max: 70, passo: 5, un: '°C', nome: 'Setpoint quente' },
  patamarMin: { min: 5, max: 120, passo: 5, un: 'min', nome: 'Tempo de patamar' },
  ciclos: { min: 1, max: 5, passo: 1, un: '×', nome: 'Ciclos' },
};
/* quais ajustes cada receita usa */
export const AJUSTES_DA_RECEITA = {
  CICLO: ['frio', 'quente', 'patamarMin', 'ciclos'],
  FRIO: ['frio', 'patamarMin'],
  QUENTE: ['quente', 'patamarMin'],
};

const sinal = v => (v > 0 ? `+${v}` : String(v).replace('-', '−'));

/* A receita com os ajustes aplicados: { nome, etapas }. */
export function montarReceita(id, a = AJUSTE_PADRAO) {
  const base = RECEITAS[id];
  const padrao = a.frio === AJUSTE_PADRAO.frio && a.quente === AJUSTE_PADRAO.quente
    && a.patamarMin == null && (a.ciclos === 1 || id !== 'CICLO');
  if (!base || padrao) return base;
  const F = sinal(a.frio), Q = sinal(a.quente);
  const patamar = (sp, nome, durPadrao, sufixo = '') => {
    const duracao = a.patamarMin != null ? a.patamarMin * 60 : durPadrao;
    return { nome: `${nome} ${sinal(sp)} °C${sufixo}`, tipo: 'patamar', sp, duracao, avalia: true, encharque: Math.min(600, duracao / 2) };
  };
  const retorno = { nome: 'Retorno a +25 °C', tipo: 'rampa', sp: 25 };
  const min = a.patamarMin != null ? ` · ${a.patamarMin} min` : '';
  if (id === 'FRIO') {
    return { nome: `Ensaio frio (${F} °C)${min}`,
      etapas: [{ nome: `Descida a ${F} °C`, tipo: 'rampa', sp: a.frio }, patamar(a.frio, 'Patamar frio', 3600), retorno] };
  }
  if (id === 'QUENTE') {
    return { nome: `Ensaio quente (${Q} °C)${min}`,
      etapas: [{ nome: `Subida a ${Q} °C`, tipo: 'rampa', sp: a.quente }, patamar(a.quente, 'Patamar quente', 3600), retorno] };
  }
  const n = a.ciclos;
  const etapas = [];
  for (let k = 1; k <= n; k++) {
    const c = n > 1 ? ` · ciclo ${k}/${n}` : '';
    etapas.push(
      { nome: `Descida a ${F} °C${c}`, tipo: 'rampa', sp: a.frio },
      patamar(a.frio, 'Patamar frio', 1800, c),
      { nome: `Subida a ${Q} °C${c}`, tipo: 'rampa', sp: a.quente },
      patamar(a.quente, 'Patamar quente', 1800, c),
    );
  }
  etapas.push(retorno);
  return { nome: `Ciclo frio-quente (${F} / ${Q} °C)${n > 1 ? ` × ${n}` : ''}${min}`, etapas };
}

export const RECEITA_PADRAO = 'CICLO';
export const TOLERANCIA_RAMPA_K = 1.0;
export const ESTAVEL_RAMPA_S = 60;
