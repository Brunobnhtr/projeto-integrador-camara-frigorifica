/* O motor da narração: executa um roteiro passo a passo sobre a cena.

   1. congela a cena no estado "antes" do roteiro (sobrepor = antes);
   2. a cada passo: revela o "depois" da peça em foco, leva a câmera até
      ela, faz a energia correr pelos fios do passo, um depois do outro,
      e fala o texto — o próximo passo só começa quando os dois acabam;
   3. no fim, executa a ação real no simulador e devolve a cena a ele.

   Pausa, avança e sai a qualquer momento. */

import { useLoja } from './loja.js';
import { ROTEIROS } from '../lib/narracao/roteiros.js';
import { PROGRESSO } from '../lib/narracao/progresso.js';
import { comprimentoDoFio } from '../lib/fiacao_geo.js';
import { falar, calar } from '../ui/voz.js';
import { ondeEsta } from '../pecas/registroCena.js';
import { INSTANCIAS_PAINEL } from '../dados/painel_bom.js';
import { INSTANCIAS_CAMARA } from '../dados/camara_bom.js';
import { DUTS } from '../dados/duts.js';
import { pararVideo, tocarVideo } from './motorCenas.js';
import { acionarComMao } from './mao.js';
import * as THREE from 'three';

let execucao = 0;
let pular = false;
let roteiroAtual = null;
const esperar = ms => new Promise(r => setTimeout(r, ms));
const loja = () => useLoja.getState();

async function enquantoPausada(meu) {
  while (loja().narracao.pausada && meu === execucao) await esperar(120);
}

/* Faz a energia correr por um fio (0 → 1). */
function animarFio(id, ms, meu) {
  return new Promise(resolve => {
    PROGRESSO.set(id, 0);
    const n = loja().narracao;
    useLoja.setState({ narracao: { ...n, fios: { ...n.fios, [id]: 1 } } });
    const t0 = performance.now();
    const passo = () => {
      if (meu !== execucao) return resolve();
      if (pular) { PROGRESSO.set(id, 1); return resolve(); }
      if (loja().narracao.pausada) { requestAnimationFrame(passo); return; }
      const p = Math.min(1, (performance.now() - t0) / ms);
      PROGRESSO.set(id, p);
      if (p < 1) requestAnimationFrame(passo); else resolve();
    };
    requestAnimationFrame(passo);
  });
}

async function animarFios(ids, meu, lote) {
  if (lote) {
    // muitos fios iguais: todos juntos
    await Promise.all(ids.map(id => animarFio(id, 2200, meu)));
    return;
  }
  for (const id of ids) {
    if (meu !== execucao || pular) { ids.forEach(i => PROGRESSO.set(i, 1)); return; }
    const ms = Math.min(1500, Math.max(320, comprimentoDoFio(id) / 0.9));
    await animarFio(id, ms, meu);
  }
}

/* Onde pôr a câmera para olhar uma peça. */
function enquadrar(passo) {
  const inst = passo.foco;
  if (!inst) return null;
  const lp = INSTANCIAS_PAINEL[inst];
  const lc = INSTANCIAS_CAMARA[inst];
  let alvo = null;
  let normal = new THREE.Vector3(0, 0, 1);
  let dist = 0.42;
  const reg = ondeEsta(inst);
  if (reg) { alvo = reg.p; normal = reg.normal; }
  else if (lp) {
    const r = ondeEsta(null, lp.pos, `${lp.area === 'porta' ? 'porta' : 'placa'}:${lp.quadro}`);
    if (r) { alvo = r.p; normal = r.normal; }
  } else if (/^DUT-\d\d$/.test(inst)) {
    const d = DUTS.find(x => x.id === inst);
    alvo = new THREE.Vector3(d.pos[0], d.pos[1] + 40, d.pos[2]).multiplyScalar(0.001);
    dist = 0.75;
  }
  if (!alvo) return null;
  if (lp?.area === 'porta') {
    // porta aberta: olha os contatos por trás; fechada: a frente
    dist = 0.5;
    if (loja().camadas.portaPainel) normal = normal.clone().multiplyScalar(-1);
  }
  if (lc) {
    dist = ['UC-01', 'VT-01', 'RA-01', 'EV-01'].includes(inst) ? 1.0 : 0.8;
    normal = lc.area === 'casa_maquinas' ? new THREE.Vector3(0.35, 0.25, 1) : new THREE.Vector3(1, 0.3, 0.5);
  }
  if (/^(TT-|LUZ|RA-|VT-|EV-)/.test(inst) || inst === 'CHICOTE') dist = 0.9;
  const pos = alvo.clone().add(normal.clone().normalize().multiplyScalar(dist)).add(new THREE.Vector3(0, 0.07, 0));
  return { pos: pos.toArray(), alvo: alvo.toArray() };
}

/* o que precisa estar visível para ver a peça */
function prepararCamadas(passo) {
  const s = loja();
  const lc = INSTANCIAS_CAMARA[passo.foco];
  const c = { ...s.camadas };
  if (passo.portaPainel !== undefined) c.portaPainel = passo.portaPainel;
  if (lc && ['cavidade', 'plenum'].includes(lc.area)) c.corte = true;
  if (lc?.area === 'casa_maquinas') c.casaMaquinasAberta = true;
  if (/^DUT-/.test(passo.foco ?? '')) c.corte = true;
  useLoja.setState({ camadas: c });
}

export async function narrar(nome, ...args) {
  const s = loja();
  if (!s.foto) return;
  pararVideo();                       // o vídeo narrado e a narração das manobras não tocam juntos
  if (s.narracao.ativa) encerrar(false);
  const r = ROTEIROS[nome](s.foto, ...args);
  const meu = ++execucao;
  roteiroAtual = r;
  PROGRESSO.clear();
  const velocidadeAntes = s.velocidade;
  useLoja.setState({
    velocidade: 0,
    narracao: {
      ativa: true, titulo: r.titulo, passos: r.passos, indice: 0, pausada: false,
      sobrepor: { ...r.antes }, fios: {}, foco: null, sub: null, velocidadeAntes,
    },
  });
  if (r.acaoInicio) s.acao(...r.acaoInicio);

  for (let i = 0; i < r.passos.length; i++) {
    await enquantoPausada(meu);
    if (meu !== execucao) return;
    pular = false;
    const p = r.passos[i];
    prepararCamadas(p);
    const n = loja().narracao;
    useLoja.setState({
      narracao: { ...n, indice: i, foco: p.foco, sub: p.sub ?? null, sobrepor: { ...n.sobrepor, ...p.sobrepor } },
    });
    // a porta leva um instante para girar antes de enquadrar
    await esperar(p.portaPainel !== undefined ? 450 : 60);
    const cam = enquadrar(p);
    if (cam) useLoja.setState(st => ({ cameraAlvo: { ...cam, n: (st.cameraAlvo?.n ?? 0) + 1 } }));
    await esperar(cam ? 650 : 100);
    const fala = falar(p.texto, { ligada: loja().vozLigada });
    await Promise.all([animarFios(p.fios, meu, p.lote), fala]);
    if (meu !== execucao) return;
    if (!pular) await esperar(350);
  }
  encerrar(true);
}

export function encerrar(aplicar = true) {
  const s = loja();
  const r = roteiroAtual;
  execucao++;
  calar();
  if (!s.narracao.ativa) return;
  if (aplicar && r?.acaoFim) s.acao(...r.acaoFim);
  PROGRESSO.clear();
  useLoja.setState({
    velocidade: s.narracao.velocidadeAntes || 60,
    narracao: { ...s.narracao, ativa: false, sobrepor: {}, fios: {}, foco: null, sub: null, pausada: false },
  });
  roteiroAtual = null;
}

export function pausar(p) {
  const n = loja().narracao;
  if (p) calar();
  useLoja.setState({ narracao: { ...n, pausada: p } });
}

export function avancar() {
  pular = true;
  calar();
}

/* Quem a mão aciona em cada manobra do operador: [peça, ação, sentido]. */
const MAO_DO_OPERADOR = {
  ligarPainel: ['Q0-M', 'manopla', 'ligar'],
  desligarPainel: ['Q0-M', 'manopla', 'desligar'],
  ligarComando: ['S1', 'botao'],
  desligarComando: ['S2', 'botao'],
  iniciar: ['IHM', 'tela'],
  socarEmergencia: ['SE', 'golpe'],
};

/* A mão vai até a peça e aciona; resolve no toque (ou na hora, se a mão
   estiver desligada ou já ocupada). As peças da porta são vistas de fora. */
async function comMao(inst, acao, sentido) {
  const s = loja();
  if (!s.maoLigada || s.mao || s.narracao.ativa || s.video.ativo) return;
  if (INSTANCIAS_PAINEL[inst]?.area === 'porta') {
    const abrir = s.camadas.portaPainel;
    s.irPara('ihm');                  // porta fechada, de frente
    await esperar(abrir ? 750 : 450);
  }
  await acionarComMao(inst, acao, { sentido }).contato;
}

/* Duplo clique num disjuntor: a mão sobe (ou desce) a alavanca. */
export async function manobrarDisjuntor(inst) {
  const fechado = loja().estados[inst]?.fechado !== false;
  await comMao(inst, 'alavanca', fechado ? 'descer' : 'subir');
  loja().acao('alternarDisjuntor', inst);
}

/* No modo narrado, as manobras principais tocam o ato delas no vídeo da
   energização (lib/cenas/roteiro_energizacao.js): a mão, a câmera, a energia
   correndo e a fala vêm do vídeo. */
const VIDEO_DA_MANOBRA = {
  ligarPainel: 'manobra_partida',
  ligarComando: 'manobra_liga',
  iniciar: 'manobra_iniciar',
  socarEmergencia: 'manobra_emergencia',
};

/* Ações do operador: no modo narrado, as manobras principais viram o vídeo;
   as outras (e o modo livre) são feitas pela mão, direto no simulador. */
export async function acaoDoOperador(nome, ...args) {
  const s0 = loja();
  if (s0.modoNarrado && !s0.narracao.ativa && !s0.video.ativo && VIDEO_DA_MANOBRA[nome]) {
    return tocarVideo(VIDEO_DA_MANOBRA[nome]);
  }
  // simulação · operação: o usuário é o operador; sem mão e sem a câmera pular
  if (s0.modo === 'simulacao' && s0.simModo === 'operar') return s0.acao(nome, ...args);
  const m = MAO_DO_OPERADOR[nome];
  if (m) await comMao(...m);
  return loja().acao(nome, ...args);
}
