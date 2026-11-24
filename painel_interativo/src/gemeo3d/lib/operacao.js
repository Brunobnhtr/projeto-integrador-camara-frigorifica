/* Modo simulação · Operação ("como na vida real"): o que cada peça mostra
   quando o mouse passa por ela e o que um clique faz.

     comandoDaPeca(alvo, s) → { titulo, sub, estado, cor, linhas, acao } | null
       alvo: o loja.hover ({ tipo: 'peca', inst } | { tipo: 'dut', id } |
             { tipo: 'porta', quadro })
       acao: { rotulo, fazer(s) } quando o clique opera a peça

   As manobras vão direto ao simulador, sem mão e sem mexer na câmera.
   JS puro (recebe o estado da loja). */

import { INSTANCIAS_PAINEL } from '../dados/painel_bom.js';
import { INSTANCIAS_CAMARA } from '../dados/camara_bom.js';
import { PECAS } from '../dados/catalogo/index.js';
import { DUT_POR_ID } from '../dados/duts.js';
import { TIPOS_DUT } from '../dados/tipos_dut.js';

const VERDE = '#40c057';
const CINZA = '#868e96';
const VERMELHO = '#fa5252';
const AMBAR = '#fab005';
const num = (v, c = 1) => (v == null || Number.isNaN(v) ? '—' : v.toFixed(c).replace('.', ','));
const DISJUNTOR = /^(QG|DR|QF\d|DR-P\d|FQ-\d|DP-\d\d)$/;
const ENERGIA = { sem: ['sem energia', CINZA], espera: ['energia na entrada, esperando', AMBAR], ativa: ['com energia', VERDE], falha: ['EM FALHA', VERMELHO] };

const linhaDe = inst => INSTANCIAS_PAINEL[inst] ?? INSTANCIAS_CAMARA[inst];
const nomeDe = inst => PECAS[linhaDe(inst)?.peca]?.nome ?? inst;

function disjuntor(inst, s) {
  const f = s.foto;
  const i = inst.startsWith('DP-') ? Number(inst.slice(3)) - 1 : null;
  const ligado = i !== null ? !!f.dp[i] : !!f.painel[inst];
  return {
    titulo: inst, sub: linhaDe(inst)?.funcao ?? nomeDe(inst),
    estado: ligado ? 'LIGADO' : 'DESLIGADO', cor: ligado ? VERDE : CINZA,
    acao: { rotulo: ligado ? 'desligar' : 'ligar', fazer: st => st.acao('definirDisjuntor', inst, !ligado) },
  };
}

export function comandoDaPeca(alvo, s) {
  const f = s.foto;
  if (!alvo || !f) return null;

  if (alvo.tipo === 'porta') {
    const aberta = !!s.camadas.portaPainel;
    return {
      titulo: alvo.quadro === 'QM' ? 'Porta do quadro de medição' : 'Porta do painel de controle',
      sub: 'Abre para alcançar os disjuntores (as duas portas abrem juntas)',
      estado: aberta ? 'ABERTA' : 'FECHADA', cor: aberta ? AMBAR : CINZA,
      // abrir: a câmera recua para ver o lado de dentro; fechar: volta para a frente da porta
      acao: {
        rotulo: aberta ? 'fechar a porta' : 'abrir a porta',
        fazer: st => (aberta ? st.irPara(alvo.quadro === 'QM' ? 'geral' : 'ihm') : st.irPara(alvo.quadro === 'QM' ? 'medicao' : 'painel')),
      },
    };
  }

  if (alvo.tipo === 'dut') {
    const d = DUT_POR_ID[alvo.id];
    const x = f.duts[d.indice];
    const ligado = f.dp[d.indice] && x?.V > 0;
    return {
      titulo: `Posição ${String(d.indice + 1).padStart(2, '0')} · ${TIPOS_DUT[d.tipo].categoria}`,
      sub: `prateleira ${d.prateleira} · disjuntor DP-${String(d.indice + 1).padStart(2, '0')}`,
      estado: !ligado ? 'SEM ENERGIA' : x.status === 'falhou' ? 'REPROVADO' : x.status === 'aprovado' ? 'APROVADO' : 'LIGADO',
      cor: !ligado ? CINZA : x.status === 'falhou' ? VERMELHO : VERDE,
      linhas: ligado ? [`${num(x.V)} V · ${num(x.I * 1000, 0)} mA · ${num(x.P)} W`, `corpo a ${num(x.T)} °C`] : ['ligue o DP da posição no quadro de medição'],
    };
  }

  const inst = alvo.inst;
  if (DISJUNTOR.test(inst)) return disjuntor(inst, s);

  if (inst === 'Q0-M' || inst === 'Q0') {
    const ligada = !!f.painel.Q0;
    return {
      titulo: 'Chave geral Q0', sub: 'Manopla na porta do painel',
      estado: ligada ? 'LIGADA (I)' : 'DESLIGADA (0)', cor: ligada ? VERDE : CINZA,
      acao: { rotulo: ligada ? 'girar para 0 (desligar)' : 'girar para I (ligar)', fazer: st => st.acao('definirDisjuntor', 'Q0', !ligada) },
    };
  }
  if (inst === 'S1') {
    return { titulo: 'LIGA (S1)', sub: 'Sela o contator de comando KM0', estado: f.km0 ? 'COMANDO LIGADO' : 'COMANDO DESLIGADO', cor: f.km0 ? VERDE : CINZA,
      acao: { rotulo: 'apertar', fazer: st => st.acao('ligarComando') } };
  }
  if (inst === 'S2') {
    return { titulo: 'DESLIGA (S2)', sub: 'Desfaz o selo do KM0', estado: f.km0 ? 'COMANDO LIGADO' : 'COMANDO DESLIGADO', cor: f.km0 ? VERDE : CINZA,
      acao: { rotulo: 'apertar', fazer: st => st.acao('desligarComando') } };
  }
  if (inst === 'S3') {
    return { titulo: 'REARME (S3)', sub: 'Rearma o pressostato de alta e o limitador', estado: f.compressor.ap || f.limitadorAtuou ? 'HÁ O QUE REARMAR' : 'NADA A REARMAR',
      cor: f.compressor.ap || f.limitadorAtuou ? AMBAR : CINZA,
      acao: { rotulo: 'apertar', fazer: st => { if (st.foto.compressor.ap) st.acao('rearmarAlta'); if (st.foto.limitadorAtuou) st.acao('rearmarLimitador'); } } };
  }
  if (inst === 'SE') {
    return { titulo: 'Emergência', sub: 'Corta o comando de todas as cargas', estado: f.emergencia ? 'ACIONADA (travada)' : 'SOLTA',
      cor: f.emergencia ? VERMELHO : VERDE,
      acao: f.emergencia
        ? { rotulo: 'girar para destravar', fazer: st => st.acao('destravarEmergencia') }
        : { rotulo: 'bater no botão', fazer: st => st.acao('socarEmergencia') } };
  }
  if (inst === 'PORTA') {
    return { titulo: 'Porta da câmara', sub: 'Aberta, o ventilador e o aquecimento param', estado: f.portaAberta ? 'ABERTA' : 'FECHADA',
      cor: f.portaAberta ? AMBAR : VERDE,
      acao: { rotulo: f.portaAberta ? 'fechar' : 'abrir', fazer: st => st.acao('porta', !st.foto.portaAberta) } };
  }
  if (inst === 'IHM') {
    return { titulo: 'IHM · tela de toque', sub: 'Toque nos botões da tela: receita, ⚙ AJUSTES (setpoint, patamar, ciclos), INICIAR, PARAR',
      estado: s.estados.IHM?.ligado ? 'LIGADA' : 'APAGADA', cor: s.estados.IHM?.ligado ? VERDE : CINZA };
  }
  if (/^H\d$/.test(inst)) {
    const aceso = !!s.estados[inst]?.aceso;
    return { titulo: `Sinaleiro ${inst}`, sub: linhaDe(inst)?.funcao, estado: aceso ? 'ACESO' : 'APAGADO', cor: aceso ? VERDE : CINZA };
  }
  if (inst === 'LIM') {
    return { titulo: 'Limitador de temperatura', sub: 'Independente do Arduino: corta a resistência',
      estado: f.limitadorAtuou ? 'ATUOU' : s.estados.LIM?.ligado ? 'NORMAL' : 'DESLIGADO', cor: f.limitadorAtuou ? VERMELHO : s.estados.LIM?.ligado ? VERDE : CINZA,
      linhas: [
        `sensor TT-LIM: ${num(f.leituras['TT-LIM'])} °C (atua acima de 95 °C)`,
        `resistência: ${num(f.aquecDuty * 100, 0)} %${f.limitadorAtuou ? ' · cortada pelo KM2' : ''}`,
        ...(f.limitadorAtuou && f.aquecDuty < 0.01 && f.T.ar > 45 ? [`o calor agora vem dos produtos (${num(f.qDuts, 0)} W)`] : []),
      ] };
  }
  if (/^P-\d\d$/.test(inst)) {
    const i = Number(inst.slice(2)) - 1;
    const x = f.duts[i];
    const ok = s.estados[inst]?.ligado && x?.V > 0;
    return { titulo: `Medidor ${inst} · PZEM-016`, sub: `mede o produto da posição ${inst.slice(2)}`,
      estado: ok ? 'MEDINDO' : 'SEM ENERGIA', cor: ok ? VERDE : CINZA,
      linhas: ok ? [`${num(x.V)} V · ${num(x.I * 1000, 0)} mA`, `${num(x.P)} W · FP ${num(x.fp, 2)}`] : undefined };
  }
  if (/^TT-/.test(inst)) {
    return { titulo: `Sensor ${inst}`, sub: linhaDe(inst)?.funcao ?? nomeDe(inst), estado: `${num(f.leituras[inst])} °C`, cor: '#4dabf7' };
  }

  // qualquer outra peça: o nome e se a energia chegou nela
  const e = s.energia?.[inst];
  const [txt, cor] = ENERGIA[e] ?? [null, CINZA];
  return { titulo: inst, sub: linhaDe(inst)?.funcao ?? nomeDe(inst), estado: txt, cor };
}

/* o clique do modo operação: faz a ação da peça, se ela tiver uma */
export function operar(alvo, s) {
  const c = comandoDaPeca(alvo, s);
  if (!c?.acao) return false;
  c.acao.fazer(s);
  return true;
}
