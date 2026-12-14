/* Simulador do gêmeo digital.

   Ordem de um passo (1 s de simulação):
     1. receita decide o setpoint e se os produtos estão sendo julgados
     2. leitura dos sensores (com ruído)
     3. o controle (Arduino) decide as saídas
     4. segurança sobrepõe o que for preciso
     5. física: frio, térmico, produtos
     6. energia, alarmes, tendência */

import { ESTADO, MODO } from './estados.js';
import { criarRng } from '../lib/rng.js';
import { CAMARA } from '../dados/camara.js';
import { passoTermico, deltaResistencia, TERMICO } from './termico.js';
import { novoFrio, passoFrio, rearmarAlta, FRIO } from './frio.js';
import { novoControle, controlar, MANUTENCAO } from './controle.js';
import { novaSeguranca, aplicarSeguranca, rearmarLimitador } from './seguranca.js';
import { novosDuts, passoDuts, concluirDuts, contarStatus, STATUS, DEFEITOS_FIXOS } from './duts.js';
import { sortearDefeitos } from './modos_falha.js';
import { TIPOS_DUT } from '../dados/tipos_dut.js';
import { RECEITAS, RECEITA_PADRAO, TOLERANCIA_RAMPA_K, ESTAVEL_RAMPA_S, AJUSTE_PADRAO, LIMITES_AJUSTE, montarReceita } from './receitas.js';
import { DUTS } from '../dados/duts.js';

export { ESTADO, MODO, STATUS };

const P_RESISTENCIA = 2000;   // W
// tempos de partida depois de energizar (s): IHM acende, Arduino carrega o
// firmware, ESP32 sobe e conecta no Wi-Fi
export const BOOT_S = { ihm: 2, arduino: 3, esp: 6 };

/* Todos os disjuntores e chaves que o operador pode manobrar. */
const PAINEL_INICIAL = () => ({
  Q0: false, QG: false, DR: true,
  QF1: true, QF2: true, QF3: true, QF4: true, QF5: true,
  'DR-P1': true, 'DR-P2': true,
  'FQ-1': true, 'FQ-2': true, 'FQ-3': true, 'FQ-4': true, 'FQ-5': true,
});
const entrada = g => g.painel.Q0 && g.painel.QG;
const energizado = g => entrada(g) && g.painel.DR;
const logica = g => energizado(g) && g.painel.QF4;
const drDaPrateleira = p => (p <= 2 ? 'DR-P1' : 'DR-P2');
/* produto i recebe 220 V? (cadeia QG → QF5 → DR-P → FQ-p → DP-i; o QF5
   sai antes do DR geral, então ele não depende do DR do painel) */
const dutLigado = (g, i) => {
  const p = DUTS[i].prateleira;
  return entrada(g) && g.painel.QF5 && g.painel[drDaPrateleira(p)] && g.painel[`FQ-${p}`] && g.dp[i] && g.produtosLiberados;
};
const RPM_VENT = 2650;
const PASSO = 1;              // s
const SOBRETEMP_ESPERA_C = 45; // alarme: câmara quente sem ensaio

export function criarGemeo({ semente = 7, tAmb = 25, receita = RECEITA_PADRAO } = {}) {
  return {
    tAmb, t: 0,
    rng: criarRng(semente),
    estado: ESTADO.DESLIGADO,
    painel: PAINEL_INICIAL(),
    dp: DUTS.map(() => true),      // os 50 minidisjuntores das posições
    km0: false,                    // contator de comando selado
    tEnergizado: null,
    boot: { ihm: false, arduino: false, esp: false },
    modo: MODO.PARADO,
    T: { ar: tAmb, carga: tAmb, evap: tAmb },
    frio: novoFrio(),
    ctrl: novoControle(),
    seg: novaSeguranca(),
    duts: novosDuts(tAmb),
    receita: { id: receita, idx: 0, tEtapa: 0, tEstavel: 0, concluida: false, iniciadaEm: null, concluidaEm: null },
    ajuste: { ...AJUSTE_PADRAO },  // setpoints, patamar e ciclos (tela AJUSTES da IHM)
    // defeitos latentes do ensaio: sorteados a cada INICIAR (2 a 6), ou os fixos
    // (o vídeo do protótipo e o validador pedem os fixos: acoes.fixarDefeitos)
    defeitosAleatorios: true,
    defeitos: DEFEITOS_FIXOS,
    // KM3 (contator novo no QF5, comandado pelo Arduino): a alimentação dos 50
    // produtos só fica liberada durante o ensaio — fecha no INICIAR; abre no
    // fim do ciclo, no PARAR, na emergência, com a porta aberta ou sem comando
    produtosLiberados: false,
    interrompido: null,            // { motivo, t }: o último ensaio não terminou
    registro: [],                  // o que o ESP32 grava no cartão durante o ensaio
    hist: DUTS.map(() => []),      // histórico de cada produto, comprimido (veja gravarHistorico)
    leiturasBrutas: 0,             // quantas leituras (1 por segundo por produto) passaram

    relatorio: null,               // o relatório do fim do ciclo
    tRegistro: 0,
    sp: tAmb,
    saidas: { compressor: false, aquecDuty: 0, ventilador: false, ventiladorGira: false },
    rpm: 0,
    portaAberta: false,
    luz: false,
    falhas: { ssrEmCurto: false, ventiladorParado: false, condensadorSujo: false },
    leituras: {},
    energiaKWh: 0,
    qDuts: 0,
    tendencia: [],
    eventos: [],
    _resto: 0,
  };
}

function evento(g, texto, nivel = 'info') {
  g.eventos.unshift({ t: g.t, texto, nivel });
  if (g.eventos.length > 40) g.eventos.length = 40;
}

/* a receita escolhida com os ajustes da IHM (refeita só quando algo muda) */
function receitaDe(g) {
  const a = g.ajuste;
  const chave = `${g.receita.id}|${a.frio}|${a.quente}|${a.patamarMin}|${a.ciclos}`;
  if (g._chaveReceita !== chave) { g._chaveReceita = chave; g._receita = montarReceita(g.receita.id, a); }
  return g._receita;
}

function etapaAtual(g) {
  const etapas = receitaDe(g).etapas;
  return etapas[Math.min(g.receita.idx, etapas.length - 1)];
}

function avancarReceita(g, dt) {
  if (g.estado !== ESTADO.RODANDO) return false;
  const r = g.receita;
  const e = etapaAtual(g);
  g.sp = e.sp;
  r.tEtapa += dt;
  let avaliar = false;

  if (e.tipo === 'rampa') {
    // no retorno (a última etapa) a CARGA também tem que chegar: o sensor de
    // retorno (TT-RET) sente o rack e os produtos — sem isso, o calor guardado
    // na massa volta para o ar depois que o ciclo acaba
    const ultima = r.idx === receitaDe(g).etapas.length - 1;
    const cargaOk = !ultima || Math.abs((g.leituras['TT-RET'] ?? g.T.ar) - e.sp) < 1.5;
    r.tEstavel = Math.abs(g.T.ar - e.sp) < TOLERANCIA_RAMPA_K && cargaOk ? r.tEstavel + dt : 0;
    if (r.tEstavel >= ESTAVEL_RAMPA_S) proximaEtapa(g);
  } else {
    avaliar = !!e.avalia && r.tEtapa >= (e.encharque ?? 0);
    if (r.tEtapa >= e.duracao) proximaEtapa(g);
  }
  return avaliar;
}

function proximaEtapa(g) {
  const r = g.receita;
  const etapas = receitaDe(g).etapas;
  r.idx += 1;
  r.tEtapa = 0;
  r.tEstavel = 0;
  if (r.idx >= etapas.length) {
    r.idx = etapas.length - 1;
    r.concluida = true;
    r.concluidaEm = g.t;
    concluirDuts(g.duts);
    g.estado = ESTADO.AGUARDA_START;
    const c = contarStatus(g.duts);
    evento(g, `Receita concluída: ${c.aprovado} aprovados, ${c.falhou} reprovados.`, c.falhou ? 'alerta' : 'ok');
    registrar(g, c.falhou ? 'alerta' : 'ok', `Fim do ensaio: ${c.aprovado} aprovados, ${c.falhou} reprovados.`);
    g.relatorio = montarRelatorio(g);
    g.produtosLiberados = false;
    evento(g, 'Fim do ciclo: compressor, resistência e ventilador desligados.', 'ok');
    registrar(g, 'info', 'Fim do ciclo: câmara a +25 °C, cargas desligadas.');
  } else {
    evento(g, `Etapa: ${etapas[r.idx].nome}`);
    registrar(g, 'info', `Etapa ${r.idx + 1}/${etapas.length}: ${etapas[r.idx].nome}`);
    // acabaram os patamares julgados: os produtos são desligados (KM3) e a
    // câmara volta a +25 °C com eles frios — o resultado de cada um já está dado
    if (g.produtosLiberados && !etapas.slice(r.idx).some(e => e.avalia)) {
      g.produtosLiberados = false;
      concluirDuts(g.duts);
      evento(g, 'Último patamar julgado concluído: KM3 aberto, produtos desligados para o retorno.', 'ok');
      registrar(g, 'info', 'Julgamento concluído: KM3 aberto, produtos desligados; a câmara volta a +25 °C.');
    }
  }
}

/* ── registro e relatório (o que o ESP32 grava e mostra no dashboard) ── */
const dois = n => String(n).padStart(2, '0');
function registrar(g, nivel, texto, extra = {}) {
  g.registro.push({ t: g.t, rel: g.receita.iniciadaEm != null ? g.t - g.receita.iniciadaEm : 0, nivel, texto, ...extra });
  if (g.registro.length > 600) g.registro.shift();
}
const um = v => v.toFixed(1).replace('.', ',');

/* Histórico de cada produto, por EXCEÇÃO (banda morta) com gravação mínima:
   o ESP32 lê o medidor de cada posição a cada segundo, mas só grava um ponto
   quando algo muda de verdade —
     potência mudou mais que 3 % do esperado (mín. 0,15 W: acima da
       resolução de 0,1 W do medidor e do ruído), ou
     temperatura do corpo mudou 2 K, ou
     o estado mudou (reprovou), ou
     passaram 5 min desde o último ponto (prova de vida, mesmo sem mudança).
   Um ciclo de ~3 h tem ~10 800 leituras por produto; ficam algumas dezenas
   de pontos, sem perder nenhuma variação relevante. */
const BANDA = { pRel: 0.03, pMinW: 0.15, tK: 2.0, maxS: 300 };   // acima da resolução do PZEM (0,1 W) e do ruído
function gravarHistorico(g, forcar = false) {
  g.leiturasBrutas += g.duts.length;
  g.duts.forEach((d, i) => {
    const h = g.hist[i];
    const ult = h[h.length - 1];
    const ponto = { t: g.t - g.receita.iniciadaEm, P: d.P, pEsp: d.pEsperada, T: d.T, ar: g.T.ar, st: d.status };
    const muda = !ult || forcar
      || Math.abs(d.P - ult.P) > Math.max(BANDA.pMinW, BANDA.pRel * (d.pEsperada || 1))
      || Math.abs(d.T - ult.T) >= BANDA.tK || d.status !== ult.st || ponto.t - ult.t >= BANDA.maxS;
    if (muda) h.push(ponto);
  });
}

/* um produto acabou de reprovar: a linha do registro com os valores */
function registrarFalha(g, i) {
  const d = g.duts[i];
  const f = d.falha;
  const t = TIPOS_DUT[d.tipo];
  f.etapa = etapaAtual(g).nome;
  const valores = f.criterio === 'potencia'
    ? `${um(f.P)} W medidos, esperado ${um(f.pEsperada)} W ±${Math.round(f.tol * 100)} % (desvio ${f.desvio > 0 ? '+' : ''}${Math.round(f.desvio * 100)} %)`
    : f.criterio === 'temperatura' ? `corpo a ${um(f.T)} °C, máximo ${f.tMax} °C` : `ar a ${um(f.tAr)} °C, fora da faixa do produto`;
  registrar(g, 'falha', `Posição ${dois(i + 1)} (${t.categoria}) REPROVADA · ${valores} · corpo ${um(f.T)} °C · ${f.etapa}`, { pos: i + 1 });
}

/* o ensaio não chega ao fim: corta os produtos, registra e gera o relatório */
function interromper(g, motivo, estado = ESTADO.AGUARDA_START) {
  if (g.estado !== ESTADO.RODANDO) return;
  g.estado = estado;
  g.produtosLiberados = false;
  g.interrompido = { motivo, t: g.t };
  evento(g, `Ensaio INTERROMPIDO: ${motivo}.`, 'falha');
  registrar(g, 'falha', `Ensaio INTERROMPIDO: ${motivo}. KM3 aberto, medição dos produtos parada.`);
  g.relatorio = montarRelatorio(g);
}

function montarRelatorio(g) {
  const rc = receitaDe(g);
  const c = contarStatus(g.duts);
  const falhas = g.duts.map((d, i) => ({ d, i })).filter(x => x.d.status === STATUS.FALHOU).map(({ d, i }) => ({
    posicao: i + 1, id: d.id, tipo: d.tipo, categoria: TIPOS_DUT[d.tipo].categoria, nomeTipo: TIPOS_DUT[d.tipo].nome,
    criterio: d.falha.criterio, em: d.falha.em, etapa: d.falha.etapa, tAr: d.falha.tAr, T: d.falha.T, P: d.falha.P,
    pEsperada: d.falha.pEsperada, desvio: d.falha.desvio, tol: d.falha.tol, tMax: d.falha.tMax,
    rel: d.falha.em - g.receita.iniciadaEm, motivo: d.motivo,
  }));
  return { receita: rc.nome, inicio: g.receita.iniciadaEm, fim: g.t, duracao: g.t - g.receita.iniciadaEm, contagem: c, falhas,
    interrompido: g.interrompido && g.interrompido.t === g.t ? g.interrompido.motivo : null };
}

function ler(g, ventilado) {
  const ruido = () => 0.05 * g.rng.normal();
  const T = g.T;
  const L = {};
  L['TT-AR'] = T.ar + ruido();
  L['TT-RET'] = T.ar + 0.4 * (T.carga - T.ar) + ruido();
  L['TT-EVAP'] = T.evap + ruido();
  L['TT-LIM'] = T.ar + deltaResistencia(g.saidas.aquecDuty * P_RESISTENCIA, ventilado) + ruido();
  CAMARA.rack.yTopo.forEach((_, i) => {
    const estrat = ventilado ? (i - 2) * 0.15 : (i - 2) * 1.5;
    L[`TT-P${i + 1}`] = T.ar + estrat + 0.3 * (T.carga - T.ar) + ruido();
  });
  return L;
}

/* Energia e partida: sem Q0 + QG + DR não há nada; com eles, a IHM acende,
   o Arduino carrega e o ESP32 conecta. O KM0 (comando) cai sem energia ou
   com a emergência. */
function atualizarEnergia(g) {
  if (!logica(g)) {
    interromper(g, 'falta de energia no comando');
    if (g.estado !== ESTADO.DESLIGADO) evento(g, 'Painel desligado.');
    g.estado = ESTADO.DESLIGADO;
    g.km0 = false;
    g.tEnergizado = null;
    g.boot = { ihm: false, arduino: false, esp: false };
    return;
  }
  if (g.tEnergizado === null) {
    g.tEnergizado = g.t;
    g.estado = ESTADO.BOOT;
    evento(g, 'Painel energizado: IHM, Arduino e ESP32 partindo.');
  }
  const dtE = g.t - g.tEnergizado;
  const antes = { ...g.boot };
  g.boot = { ihm: dtE >= BOOT_S.ihm, arduino: dtE >= BOOT_S.arduino, esp: dtE >= BOOT_S.esp };
  if (g.boot.arduino && !antes.arduino) evento(g, 'Arduino pronto: firmware carregado.');
  if (g.boot.esp && !antes.esp) evento(g, 'ESP32 pronto: Wi-Fi conectado, registro e dashboard no ar.');
  if (g.estado === ESTADO.BOOT && g.boot.arduino) g.estado = ESTADO.AGUARDA_START;
  if (g.seg.emergencia) g.km0 = false;
  if (g.estado === ESTADO.RODANDO && !g.km0) interromper(g, 'comando desligado (KM0 aberto)');
  if (!g.km0) g.produtosLiberados = false;              // a bobina do KM3 vem do comando
}

function passoUnico(g, dt) {
  atualizarEnergia(g);
  const avaliar = avancarReceita(g, dt);
  const rodando = g.estado === ESTADO.RODANDO;
  const ventilado = g.saidas.ventiladorGira;

  g.leituras = ler(g, ventilado);

  const pedido = controlar(g.ctrl, {
    rodando, sp: g.sp, tAr: g.leituras['TT-AR'], tAmb: g.tAmb,
    // manutenção a +25 °C fora do ensaio: só se houver produto alimentado (com o KM3, nunca há)
    concluida: g.receita.concluida, cargaW: g.produtosLiberados ? g.qDuts : 0,
  }, dt);
  g.modo = pedido.modo;
  if (pedido.manutencao && !g.manutencao) evento(g, `Manutenção: segurando +${MANUTENCAO.SP} °C até os produtos serem desligados.`);
  if (!pedido.manutencao && g.manutencao && !rodando) evento(g, 'Manutenção encerrada: câmara em repouso.');
  g.manutencao = !!pedido.manutencao;
  if (g.manutencao) g.sp = MANUTENCAO.SP;
  const s = aplicarSeguranca(g.seg, pedido, {
    portaAberta: g.portaAberta, tLim: g.leituras['TT-LIM'], falhas: g.falhas,
  });
  // quem não tem energia não liga: bobinas dependem do KM0, cargas do disjuntor delas
  if (!g.km0 || !g.painel.QF1) s.compressor = false;
  if (!g.km0 || !g.painel.QF2) s.aquecDuty = 0;   // sem KM0 o KM2 não fecha, nem com SSR em curto
  if (!energizado(g) || !g.painel.QF3) { s.ventilador = false; s.ventiladorGira = false; }

  const qFrio = passoFrio(g.frio, s.compressor, g.T.evap, g.t, dt, g.falhas);
  const qAquec = s.aquecDuty * P_RESISTENCIA;
  // produto com o disjuntor dele fechado consome (e o medidor lê), com ou sem ensaio
  const antes = rodando ? g.duts.map(d => d.status) : null;
  g.qDuts = passoDuts(g.duts, g.T.ar, DUTS.map((_, i) => dutLigado(g, i)), avaliar, g.rng, dt, g.t, rodando, g.defeitos);
  if (rodando) {
    if (g.produtosLiberados) gravarHistorico(g);     // produto sem alimentação (retorno): nada a medir
    g.duts.forEach((d, i) => { if (d.status === STATUS.FALHOU && antes[i] !== STATUS.FALHOU) registrarFalha(g, i); });
    // a cada 10 min de ensaio, uma linha com a temperatura e o maior desvio de consumo
    if (g.t - g.tRegistro >= 600) {
      g.tRegistro = g.t;
      let pior = null;
      g.duts.forEach((d, i) => {
        if (d.status !== STATUS.EM_ENSAIO || !d.pEsperada) return;
        const dv = (d.P - d.pEsperada) / d.pEsperada;
        if (!pior || Math.abs(dv) > Math.abs(pior.dv)) pior = { dv, i };
      });
      const cc = contarStatus(g.duts);
      registrar(g, 'info', `Leitura · ar ${um(g.leituras['TT-AR'] ?? g.T.ar)} °C · ${cc.em_ensaio} em ensaio, ${cc.falhou} reprovados`
        + (pior ? ` · maior desvio: posição ${dois(pior.i + 1)} ${pior.dv > 0 ? '+' : ''}${Math.round(pior.dv * 100)} %` : ''));
    }
  }
  passoTermico(g.T, {
    qAquec, qFrioEvap: qFrio, qDuts: g.qDuts,
    ventilado: s.ventiladorGira, portaAberta: g.portaAberta, luz: g.luz,
  }, g.tAmb, dt);

  // rotação do ventilador em 1ª ordem (≈ 3 s para acelerar)
  const alvo = s.ventiladorGira ? RPM_VENT : 0;
  g.rpm += (alvo - g.rpm) * Math.min(1, dt / 3);

  const pEl = (g.frio.ligado ? FRIO.P_ELETRICA : 0) + qAquec
    + (s.ventiladorGira ? TERMICO.P_VENT : 0) + (g.luz ? TERMICO.P_LUZ : 0)
    + g.qDuts;                       // os produtos puxam da mesma rede de 220 V
  g.energiaKWh += pEl * dt / 3.6e6;
  g.potenciaW = pEl;

  if (g.seg.limitadorAtuou && !g._avisouLim) { evento(g, 'Limitador de sobretemperatura atuou: resistência isolada.', 'falha'); g._avisouLim = true; }
  if (g.frio.ap && !g._avisouAp) { evento(g, 'Pressostato de ALTA abriu: compressor travado até rearme.', 'falha'); g._avisouAp = true; }

  g.saidas = s;
  g.t += dt;
  if (Math.floor(g.t) % 10 === 0) {
    g.tendencia.push({ t: g.t, ar: g.T.ar, sp: g.sp, evap: g.T.evap });
    if (g.tendencia.length > 1080) g.tendencia.shift();   // 3 h a cada 10 s
  }
}

/* Avança `dt` segundos de simulação em passos de 1 s. */
export function passoGemeo(g, dt) {
  g._resto += dt;
  while (g._resto >= PASSO) {
    passoUnico(g, PASSO);
    g._resto -= PASSO;
  }
  return g;
}

/* Alarmes ativos, recalculados a partir do estado (não ficam guardados). */
export function alarmesAtivos(g) {
  const a = [];
  if (g.seg.emergencia) a.push({ id: 'EMERG', nivel: 'falha', texto: 'Emergência acionada' });
  if (g.frio.ap) a.push({ id: 'PAP', nivel: 'falha', texto: 'Pressostato de alta aberto (rearme manual)' });
  if (g.frio.bp) a.push({ id: 'PBP', nivel: 'alerta', texto: 'Pressostato de baixa aberto' });
  if (g.seg.limitadorAtuou) a.push({ id: 'LIM', nivel: 'falha', texto: 'Limitador de sobretemperatura atuou' });
  if (g.portaAberta) a.push({ id: 'PORTA', nivel: 'alerta', texto: 'Porta aberta: ventilação e aquecimento parados' });
  if (g.saidas.ventilador && !g.saidas.ventiladorGira) a.push({ id: 'VENT', nivel: 'falha', texto: 'Ventilador comandado e parado' });
  // fora do ensaio a câmara deveria estar perto da ambiente (modo espera, sim/controle.js);
  // se ela está quente e não há como resfriar (sem LIGA, sem QF1 ou pressostato aberto)
  const podeResfriar = g.km0 && g.painel.QF1 && !g.frio.ap && !g.seg.emergencia;
  if (g.estado !== ESTADO.RODANDO && g.T.ar > SOBRETEMP_ESPERA_C && !podeResfriar) {
    a.push({ id: 'QUENTE', nivel: 'falha', texto: `Câmara a ${g.T.ar.toFixed(0)} °C sem ensaio: aperte LIGA para resfriar ou desligue os produtos` });
  }
  return a;
}

/* Foto legível para a interface (cópia — a UI não mexe no estado). */
export function fotoGemeo(g) {
  const rc = receitaDe(g);
  const etapas = rc.etapas;
  const e = etapaAtual(g);
  return {
    t: g.t, estado: g.estado,
    painel: { ...g.painel }, dp: [...g.dp], km0: g.km0, boot: { ...g.boot },
    energizado: energizado(g), logica: logica(g), modo: g.modo, sp: g.sp, tAmb: g.tAmb, manutencao: !!g.manutencao,
    receita: {
      id: g.receita.id, nome: rc.nome, etapa: e.nome, idx: g.receita.idx,
      n: etapas.length, tEtapa: g.receita.tEtapa, duracao: e.duracao ?? null, concluida: g.receita.concluida,
      iniciadaEm: g.receita.iniciadaEm,
    },
    ajuste: { ...g.ajuste },
    produtosLiberados: g.produtosLiberados,
    hist: g.hist,                          // referência (não copia): o painel só lê
    leiturasBrutas: g.leiturasBrutas,
    interrompido: g.interrompido,
    registro: g.registro.slice(-300),
    relatorio: g.relatorio,
    T: { ...g.T },
    leituras: { ...g.leituras },
    compressor: { ligado: g.frio.ligado, pedido: g.frio.pedido, bp: g.frio.bp, ap: g.frio.ap,
      liberaEm: g.frio.liberaEm, horas: g.frio.horasLigado },
    aquecDuty: g.saidas.aquecDuty,
    ventilador: { ligado: g.saidas.ventilador, gira: g.saidas.ventiladorGira, rpm: g.rpm },
    portaAberta: g.portaAberta, emergencia: g.seg.emergencia, limitadorAtuou: g.seg.limitadorAtuou,
    falhas: { ...g.falhas },
    duts: g.duts.map(d => ({ id: d.id, tipo: d.tipo, T: d.T, P: d.P, pEsperada: d.pEsperada, V: d.V, I: d.I, fp: d.fp,
      status: d.status, motivo: d.motivo })),
    contagem: contarStatus(g.duts),
    qDuts: g.qDuts, potenciaW: g.potenciaW ?? 0, energiaKWh: g.energiaKWh,
    alarmes: alarmesAtivos(g),
    eventos: g.eventos.slice(0, 12),
    tendencia: g.tendencia.slice(-360),
  };
}

// ── ações do operador ──
export const acoes = {
  iniciar(g) {
    if (g.seg.emergencia || g.estado !== ESTADO.AGUARDA_START) return false;
    if (!g.km0) { evento(g, 'Aperte LIGA (S1) para habilitar o comando antes de iniciar.', 'alerta'); return false; }
    g.duts = novosDuts(g.T.ar);
    Object.assign(g.receita, { idx: 0, tEtapa: 0, tEstavel: 0, concluida: false, iniciadaEm: g.t, concluidaEm: null });
    g.estado = ESTADO.RODANDO;
    // os defeitos latentes deste ensaio: 2 a 6 produtos, posições e modos sorteados
    g.defeitos = g.defeitosAleatorios
      ? Object.fromEntries(sortearDefeitos(receitaDe(g).etapas).map(d => [d.dut, d]))
      : DEFEITOS_FIXOS;
    g.registro = [];
    g.relatorio = null;
    g.interrompido = null;
    g.tRegistro = g.t;
    g.hist = DUTS.map(() => []);
    g.leiturasBrutas = 0;
    g.produtosLiberados = true;                        // KM3 fecha: os produtos recebem 220 V
    evento(g, `Ensaio iniciado: ${receitaDe(g).nome}`, 'ok');
    registrar(g, 'ok', `Ensaio iniciado: ${receitaDe(g).nome} · ${DUTS.filter((_, i) => dutLigado(g, i)).length} produtos energizados`);
    return true;
  },
  parar(g) {
    if (g.estado !== ESTADO.RODANDO) return false;
    interromper(g, 'PARAR apertado pelo operador');
    return true;
  },
  definirReceita(g, id) {
    if (g.estado === ESTADO.RODANDO || !RECEITAS[id]) return false;
    g.receita = { id, idx: 0, tEtapa: 0, tEstavel: 0, concluida: false, iniciadaEm: null, concluidaEm: null };
    return true;
  },
  /* tela AJUSTES da IHM: um parâmetro da receita (travado durante o ensaio).
     valor null volta ao padrão; campo 'padrao' volta todos. */
  ajustar(g, campo, valor) {
    if (g.estado === ESTADO.RODANDO) return false;
    if (campo === 'padrao') {
      g.ajuste = { ...AJUSTE_PADRAO };
      Object.assign(g.receita, { idx: 0, tEtapa: 0, tEstavel: 0, concluida: false });
      evento(g, 'Ajustes da receita: valores padrão.');
      return true;
    }
    const L = LIMITES_AJUSTE[campo];
    if (!L) return false;
    const v = valor == null ? AJUSTE_PADRAO[campo] : Math.min(L.max, Math.max(L.min, Math.round(valor / L.passo) * L.passo));
    if (v === g.ajuste[campo]) return false;
    g.ajuste = { ...g.ajuste, [campo]: v };
    // a receita mudou de tamanho: recomeça do início (o ensaio está parado)
    Object.assign(g.receita, { idx: 0, tEtapa: 0, tEstavel: 0, concluida: false });
    const txt = v == null ? 'padrão da receita' : campo === 'ciclos' ? String(v)
      : `${v > 0 && L.un === '°C' ? '+' : ''}${String(v).replace('-', '−')} ${L.un}`;
    evento(g, `Ajuste: ${L.nome.toLowerCase()} = ${txt}.`);
    return true;
  },
  porta(g, aberta) {
    g.portaAberta = aberta; g.luz = aberta;
    evento(g, aberta ? 'Porta aberta.' : 'Porta fechada.');
    // a chave de segurança da porta (SQ-PORTA) interrompe o ensaio
    if (aberta) interromper(g, 'porta da câmara aberta durante o ensaio (chave de segurança SQ-PORTA)');
  },
  socarEmergencia(g) {
    g.seg.emergencia = true;
    g.km0 = false;
    interromper(g, 'botão de EMERGÊNCIA acionado', ESTADO.EMERGENCIA);
    g.produtosLiberados = false;
    evento(g, 'EMERGÊNCIA acionada.', 'falha');
  },
  destravarEmergencia(g) {
    g.seg.emergencia = false;
    if (g.estado === ESTADO.EMERGENCIA) g.estado = ESTADO.AGUARDA_START;
    evento(g, 'Emergência destravada. O ensaio não religa sozinho.');
  },
  ligarPainel(g) { g.painel.Q0 = true; g.painel.QG = true; evento(g, 'Chave geral Q0 e disjuntor geral QG ligados.'); },
  desligarPainel(g) { g.painel.Q0 = false; evento(g, 'Chave geral Q0 desligada.'); },
  alternarDisjuntor(g, inst) {
    if (inst in g.painel) g.painel[inst] = !g.painel[inst];
    else if (/^DP-\d\d$/.test(inst)) { const i = Number(inst.slice(3)) - 1; g.dp[i] = !g.dp[i]; }
    else return false;
    const lig = inst in g.painel ? g.painel[inst] : g.dp[Number(inst.slice(3)) - 1];
    evento(g, `${inst} ${lig ? 'ligado' : 'desligado'}.`, lig ? 'info' : 'alerta');
    return true;
  },
  /* liga ou desliga um disjuntor/chave sem alternar (o vídeo da energização) */
  definirDisjuntor(g, inst, ligado) {
    const atual = inst in g.painel ? g.painel[inst] : /^DP-\d\d$/.test(inst) ? g.dp[Number(inst.slice(3)) - 1] : undefined;
    if (atual === undefined || atual === !!ligado) return false;
    return acoes.alternarDisjuntor(g, inst);
  },
  /* "primeira partida": tudo desligado, para a energização por etapas.
     Chave geral, disjuntor geral, circuitos, prateleiras e as 50 posições
     abertos; comando desligado; câmara fechada; receita FRIO (o operador
     escolhe o ciclo na IHM). Os DRs ficam armados. */
  prepararPartida(g) {
    if (g.estado === ESTADO.RODANDO) g.estado = ESTADO.AGUARDA_START;
    g.seg.emergencia = false;
    g.km0 = false;
    for (const k of Object.keys(g.painel)) if (!/^DR/.test(k)) g.painel[k] = false;
    g.dp = g.dp.map(() => false);
    g.portaAberta = false;
    g.luz = false;
    acoes.definirReceita(g, 'FRIO');
    evento(g, 'Primeira partida: todos os disjuntores abertos.');
    return true;
  },
  ligarComando(g) {
    if (!logica(g) || !g.boot.arduino) { evento(g, 'Sem energia no comando: ligue Q0 e QG.', 'alerta'); return false; }
    if (g.seg.emergencia) { evento(g, 'Emergência acionada: destrave antes de ligar o comando.', 'alerta'); return false; }
    g.km0 = true;
    evento(g, 'LIGA: KM0 selado, 24 V das bobinas habilitado.', 'ok');
    return true;
  },
  desligarComando(g) { g.km0 = false; evento(g, 'DESLIGA: selo do KM0 aberto.', 'alerta'); },
  /* o vídeo acelera o ensaio até o primeiro produto reprovar (o corte, que
     pula a cena da aceleração, chega aqui de uma vez) */
  avancarAteFalha(g, maxS = 4 * 3600) {
    if (g.estado !== ESTADO.RODANDO) return false;
    for (let t = 0; t < maxS && !g.duts.some(d => d.status === STATUS.FALHOU); t += 10) passoGemeo(g, 10);
    return g.duts.some(d => d.status === STATUS.FALHOU);
  },
  /* fixo = true: os dois defeitos de sempre (posições 03 e 09) — o vídeo do
     protótipo e o validador; false: sorteio a cada ensaio (o normal) */
  fixarDefeitos(g, fixo = true) { g.defeitosAleatorios = !fixo; g.defeitos = DEFEITOS_FIXOS; return true; },
  /* avança o tempo da simulação (o vídeo do protótipo começa com a cabine já em ensaio) */
  avancar(g, s) { passoGemeo(g, s); return true; },
  injetarFalha(g, id, ativa) { if (id in g.falhas) { g.falhas[id] = ativa; evento(g, `Falha ${ativa ? 'injetada' : 'removida'}: ${id}`, ativa ? 'alerta' : 'info'); } },
  rearmarAlta(g) { rearmarAlta(g.frio); g._avisouAp = false; evento(g, 'Pressostato de alta rearmado.'); },
  rearmarLimitador(g) {
    const ok = rearmarLimitador(g.seg, g.leituras['TT-LIM'] ?? g.T.ar);
    if (ok) g._avisouLim = false;
    evento(g, ok ? 'Limitador rearmado.' : 'Limitador NÃO rearma: ainda acima de 80 °C.', ok ? 'info' : 'alerta');
    return ok;
  },
};
