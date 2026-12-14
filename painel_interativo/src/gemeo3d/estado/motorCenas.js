/* O motor do vídeo narrado: toca uma sequência de cenas (lib/cenas/roteiro.js).

   Linha do tempo de UMA cena:

     silêncio ──► fala ─────────────────────────► fim real da fala ──► respiro
                  │ legendas, cada uma na sua fração da fala
                  │                    câmera vai para a PRÓXIMA cena
                  │                    (duração − antecipação)
                  └ a próxima fala só começa depois do fim real desta

   - A duração usada para legendas e câmera é a do MP3 (real) ou a estimativa
     (voz do navegador). O FIM da cena é sempre o evento real de término.
   - Se a fala acabar antes da hora prevista, a câmera sai no fim dela.
   - O silêncio é da cena: acontece antes da fala dela, com qualquer voz.
   - Uma reprodução por vez. Parar, pausar e reiniciar limpam a fala e
     todos os temporizadores daquela reprodução.

   O tocador (MP3 / navegador) é injetável, para os testes rodarem no Node. */

import { useLoja } from './loja.js';
import { SEQUENCIAS as SEQUENCIAS_PRINCIPAL } from '../lib/cenas/roteiro.js';
import { SEQUENCIAS_ENERGIZACAO } from '../lib/cenas/roteiro_energizacao.js';
import { criarRelogio } from '../lib/cenas/relogio.js';
import { tocadorPadrao } from '../ui/tocadorCena.js';
import { acionarComMao, maoLigada } from './mao.js';
import { ondeEsta } from '../pecas/registroCena.js';
import { DUT_POR_ID } from '../dados/duts.js';
import * as THREE from 'three';

let nDestaque = 0;
const SEQUENCIAS = { ...SEQUENCIAS_PRINCIPAL, ...SEQUENCIAS_ENERGIZACAO };

let tocador = tocadorPadrao;
let exec = null;                      // reprodução em curso
let registro = [];                    // linha do tempo da última reprodução (testes e diagnóstico)

export const VIDEO_PARADO = {
  ativo: false, sequencia: null, titulo: '', total: 0, indice: 0,
  cena: null, fase: 'parado', fonte: null, duracao: null, legenda: null, pausado: false, sobrepor: {},
  aguardando: false,       // passo a passo: a cena acabou e o vídeo espera o "Próxima"
  falhas: [],              // peças que o vídeo marca em falha (vermelho), além dos alarmes do simulador
  log: null,               // monitor serial do ESP32: { mostrar, foco, linhas, n } (ui/LogEsp.jsx)
  info: null,              // infográfico da cena: { modelo, passo } (ui/Infografico.jsx)
};
let nLog = 0;

export function definirTocador(t) { tocador = t ?? tocadorPadrao; }
export function registroDaReproducao() { return registro; }

const loja = () => useLoja.getState();
const atualizar = parcial => useLoja.setState(s => ({ video: { ...s.video, ...parcial } }));

function anotar(e, tipo, dados = {}) {
  registro.push({ t: Math.round(globalThis.performance?.now?.() ?? Date.now()) - e.t0, tipo, ...dados });
}

const CIMA = new THREE.Vector3(0, 1, 0);
export const VISTA_DUT = new THREE.Vector3(1, 0.35, 0.15).normalize();   // de onde se olha um produto
/* a câmera é de uma cena com destaque? (o quadro ocupa a direita da tela) */
const destaqueNaCena = camera => !!camera.comDestaque;

function moverCamera(camera) {
  if (!camera) return;
  const mudaPorta = camera.porta !== undefined && loja().camadas.portaPainel !== camera.porta;
  if (mudaPorta) loja().alternarCamada('portaPainel');
  const corte = camera.corte ?? !!camera.dut;          // produto: tira a parede para ver dentro da câmara
  if (camera.corte !== undefined || camera.dut) {
    if (loja().camadas.corte !== corte) loja().alternarCamada('corte');
  }
  if (camera.preset) { loja().irPara(camera.preset); return; }
  const enquadrar = () => {
    let { pos, alvo } = camera;
    if (camera.dut) {
      // close no produto, pelo lado sem parede (corte), de cima e da frente
      const d = DUT_POR_ID[camera.dut];
      if (!d) return;
      // entra pelo lado direito (sem parede, no corte): a porta da câmara fica fechada à frente
      const p = new THREE.Vector3(d.pos[0], d.pos[1] + 35, d.pos[2]).multiplyScalar(0.001);
      // vista própria (ex.: rack inteiro por cima, pelo teto que o corte tira) ou a lateral padrão
      const n = camera.vista ? new THREE.Vector3(...camera.vista).normalize() : VISTA_DUT.clone();
      const direita = new THREE.Vector3().crossVectors(CIMA, n).normalize();
      const dist = camera.dist ?? 0.5;
      const desvio = destaqueNaCena(camera) ? dist * 0.22 : 0;    // a peça vai para a esquerda: o quadro ocupa a direita
      alvo = p.clone().addScaledVector(direita, desvio).toArray();
      pos = p.clone().addScaledVector(n, dist).addScaledVector(direita, desvio).toArray();
    } else if (camera.peca) {
      // close na peça: de frente e um pouco acima; com destaque, a peça fica à esquerda do quadro
      const onde = ondeEsta(camera.peca);
      if (!onde) return;
      const n = onde.normal.normalize();
      const direita = new THREE.Vector3().crossVectors(CIMA, n).normalize();
      const dist = camera.dist ?? 0.45;
      const desvio = destaqueNaCena(camera) ? dist * 0.22 : -0.09;
      alvo = onde.p.clone().addScaledVector(direita, Math.max(0, desvio)).toArray();
      pos = onde.p.clone().addScaledVector(n, dist).addScaledVector(CIMA, 0.07).addScaledVector(direita, desvio).toArray();
    }
    useLoja.setState(s => ({ cameraAlvo: { pos, alvo, n: (s.cameraAlvo?.n ?? 0) + 1 } }));
  };
  // a porta leva ~0,5 s para girar: só depois a peça está no lugar certo
  if (mudaPorta && camera.peca) setTimeout(enquadrar, 650); else enquadrar();
}

const sobrepor = estados => useLoja.setState(s => ({ video: { ...s.video, sobrepor: { ...s.video.sobrepor, ...estados } } }));
const liberar = insts => useLoja.setState(s => {
  const sob = { ...s.video.sobrepor };
  for (const i of insts) delete sob[i];
  return { video: { ...s.video, sobrepor: sob } };
});

/* disjuntores ligando um depois do outro (pelo relógio: pausa e para junto) */
function ondas(e, lista = []) {
  let t = 0;
  for (const o of lista) {
    for (const inst of o.insts) {
      e.relogio.agendar(t, () => { if (vivo(e)) loja().acao('definirDisjuntor', inst, true); });
      t += o.ms;
    }
  }
}

/* o que acontece no toque da mão (ou na hora, sem a mão) */
function aoTocar(e, ev) {
  if (ev.depois) sobrepor(ev.depois);
  for (const s of ev.sim ?? []) loja().acao(...s.acao);
  ondas(e, ev.ondas);
}

/* Um evento da cena:
     { tipo: 'estado', estados: { inst: estado } }            muda o visual na hora
     { tipo: 'liberar', insts }                               devolve as peças ao simulador
     { tipo: 'sim', acao: [nome, ...args] }                   manobra no simulador
     { tipo: 'ondas', ondas: [{ insts, ms }] }                disjuntores em sequência
     { tipo: 'mao', inst, acao, sentido, depois, sim, ondas } a mão aciona a peça; no
                                                              toque, aplica o resto
     { tipo: 'camera', camera }                               a câmera muda no meio da fala
     { tipo: 'destaque', destaque }                           o quadro entra no meio da fala
     { tipo: 'instantaneo', efeitos: [eventos] }              vários de uma vez (o corte)
     { tipo: 'log', mostrar, foco, linhas }                   monitor serial do ESP32
     { tipo: 'falhas', insts }                                marca peças em falha (vermelho)
     { tipo: 'acelerar', v, ate: 'falha' }                    o simulador corre v× (até
                                                              o 1º produto reprovar)
   Quando: `aos` (s desde o início da cena, silêncio incluído) ou
           `naFala` (fração da fala, 0..1). */
function executarEvento(e, ev) {
  anotar(e, 'evento', { tipo: ev.tipo, inst: ev.inst ?? null });
  if (ev.tipo === 'estado') { sobrepor(ev.estados); return; }
  if (ev.tipo === 'liberar') { liberar(ev.insts); return; }
  if (ev.tipo === 'sim') { loja().acao(...ev.acao); return; }
  if (ev.tipo === 'ondas') { ondas(e, ev.ondas); return; }
  if (ev.tipo === 'instantaneo') { ev.efeitos.forEach(x => executarEvento(e, x)); return; }
  if (ev.tipo === 'camera') { moverCamera(ev.camera); return; }
  if (ev.tipo === 'log') {
    useLoja.setState(s => {
      const atual = s.video.log ?? {};
      return { video: { ...s.video, log: {
        mostrar: ev.mostrar ?? atual.mostrar ?? false,
        foco: ev.foco !== undefined ? ev.foco : (atual.foco ?? null),
        linhas: ev.linhas ?? [], n: ev.linhas ? ++nLog : atual.n,
      } } };
    });
    return;
  }
  if (ev.tipo === 'falhas') { useLoja.setState(s => ({ video: { ...s.video, falhas: [...new Set([...s.video.falhas, ...ev.insts])] } })); return; }
  if (ev.tipo === 'acelerar') { acelerar(e, ev); return; }
  // infográfico: cada passo abre mais uma caixa (as anteriores ficam); fechar: some
  if (ev.tipo === 'info') {
    useLoja.setState(s => ({ video: { ...s.video,
      info: ev.fechar ? null : { modelo: ev.modelo ?? s.video.info?.modelo, passo: ev.passo ?? 1 } } }));
    return;
  }
  if (ev.tipo === 'destaque') {
    useLoja.setState({ destaque: { ...ev.destaque, n: ++nDestaque, cena: loja().video.cena?.id } });
    return;
  }
  if (ev.tipo === 'mao') {
    if (!maoLigada()) { aoTocar(e, ev); return; }
    acionarComMao(ev.inst, ev.acao, { sentido: ev.sentido }).contato.then(() => {
      if (!vivo(e)) return;
      aoTocar(e, ev);
      anotar(e, 'toque', { inst: ev.inst });
    });
  }
}

const vivo = e => exec === e && !e.relogio.cancelado;

/* O simulador corre v vezes mais rápido; com `ate: 'falha'`, volta ao tempo
   real quando o primeiro produto reprova (o vídeo da energização). */
function acelerar(e, ev) {
  if (!e.energia) return;
  const real = () => {
    e.energia.vel = 1;
    e.energia.aoReprovar?.();
    e.energia.aoReprovar = null;
    if (!loja().video.pausado) useLoja.setState({ velocidade: 1 });
  };
  e.energia.vel = ev.v;
  if (!loja().video.pausado) useLoja.setState({ velocidade: ev.v });
  if (ev.ate === 'falha') {
    e.energia.aoReprovar?.();
    e.energia.aoReprovar = useLoja.subscribe(s => { if (vivo(e) && s.foto?.contagem?.falhou > 0) real(); });
  }
}

async function tocarCena(e, c, prox) {
  atualizar({ indice: e.indice, cena: c, fase: c.silencio ? 'silencio' : 'fala', legenda: null, fonte: null, duracao: null });
  anotar(e, 'cena', { cena: c.id });

  if (e.cameraEm !== c.id) { moverCamera(c.camera); anotar(e, 'camera', { cena: c.id }); }
  useLoja.setState(s => ({ destaque: c.destaque ? { ...c.destaque, n: ++nDestaque, cena: c.id } : null,
    video: { ...s.video, info: null } }));     // o infográfico é de uma cena só
  e.cameraEm = c.id;
  if (prox) tocador.preparar(prox.audio);
  const eventos = c.eventos ?? [];
  const desarmarEventos = eventos.filter(ev => ev.aos != null)
    .map(ev => e.relogio.agendar(ev.aos * 1000, () => executarEvento(e, ev)));

  if (c.silencio) {
    anotar(e, 'silencio', { cena: c.id, s: c.silencio });
    await e.relogio.esperar(c.silencio * 1000);
    if (!vivo(e)) return;
  }

  const r = await tocador.tocar({
    arquivo: c.audio, texto: c.fala, estimativa: c.estimativa,
    voz: loja().vozLigada, relogio: e.relogio,
  });
  if (!vivo(e)) { r.parar(); return; }
  e.fala = r;
  e.falaT0 = e.relogio.tempoAtivo();
  if (loja().video.pausado) r.pausar();
  atualizar({ fase: 'fala', fonte: r.fonte, duracao: r.duracao });
  anotar(e, 'fala', { cena: c.id, fonte: r.fonte, duracao: r.duracao });

  // legendas e câmera antecipada, no tempo da fala
  const desarmar = c.legendas.map(l => e.relogio.agendar(l.em * r.duracao * 1000, () => {
    atualizar({ legenda: l.texto });
    anotar(e, 'legenda', { cena: c.id, texto: l.texto });
  }));
  desarmar.push(...desarmarEventos, ...eventos.filter(ev => ev.naFala != null)
    .map(ev => e.relogio.agendar(ev.naFala * r.duracao * 1000, () => executarEvento(e, ev))));
  let saiu = false;
  // se a câmera mudou no meio da fala, a próxima cena sempre a reposiciona
  const cameraNoMeio = eventos.some(ev => ev.tipo === 'camera');
  const transicao = () => {
    if (saiu || !prox) return;
    saiu = true;
    if (prox.camera && (cameraNoMeio || JSON.stringify(prox.camera) !== JSON.stringify(c.camera))) {
      moverCamera(prox.camera);
      anotar(e, 'camera', { cena: prox.id, antecipada: true });
    }
    e.cameraEm = prox.id;
    atualizar({ fase: 'transicao' });
  };
  if (prox) desarmar.push(e.relogio.agendar(Math.max(0, r.duracao - c.transicao.antecipacao) * 1000, transicao));

  await r.fim;
  e.fala = null;
  desarmar.forEach(d => d());
  if (!vivo(e)) return;
  anotar(e, 'fim_fala', { cena: c.id });
  transicao();                        // a fala acabou antes do previsto
  await e.relogio.esperar(c.transicao.respiro * 1000);
}

/* Segundos decorridos da fala atual (MP3: posição exata no arquivo; voz do
   navegador: tempo ativo desde o início da fala). null fora de uma fala. */
export function tempoDaFala() {
  const e = exec;
  if (!e?.fala) return null;
  return e.fala.tempo?.() ?? (e.relogio.tempoAtivo() - e.falaT0) / 1000;
}

/* Modo cinema: tela limpa enquanto o vídeo toca (sem painéis nem etiquetas). */
function entrarCinema() {
  const s = loja();
  if (!s.cinema.aoTocar || s.cinema.ativo) return;
  useLoja.setState({
    cinema: { ...s.cinema, ativo: true, camadasAntes: { ...s.camadas }, portaAntes: !!s.foto?.portaAberta },
    camadas: { ...s.camadas, rotulos: false },
    selecionado: null, hover: null,
  });
}
function sairCinema() {
  const s = loja();
  useLoja.setState({ destaque: null });
  if (!s.cinema.ativo) return;
  // a vista 'rack' abre a porta da câmara no simulador: fecha (ou abre) de volta
  if (s.foto && !!s.foto.portaAberta !== !!s.cinema.portaAntes) s.acao('porta', !!s.cinema.portaAntes);
  // devolve portas, corte e etiquetas como estavam antes do vídeo
  useLoja.setState({
    cinema: { ...s.cinema, ativo: false },
    camadas: s.cinema.camadasAntes ?? s.camadas,
  });
  if (globalThis.document?.fullscreenElement) document.exitFullscreen?.().catch(() => {});
}

/* Vídeo da energização: o simulador volta à "primeira partida" (tudo
   desligado) e corre em tempo real; as peças mostram se a energia chegou
   (cena/Energia3D.jsx). No fim, a velocidade volta e o visual normal também;
   o simulador fica como o vídeo deixou (ensaio rodando). */
function entrarEnergia(e, seq) {
  if (!seq.energia) return;
  e.energia = { velocidadeAntes: loja().velocidade, vel: 1, aoReprovar: null };
  if (seq.preparar !== false) loja().acao('prepararPartida');   // as manobras seguem do estado atual
  useLoja.setState(s => ({ velocidade: 1, energiaVisual: true, video: { ...s.video, sobrepor: { ...(seq.seguras ?? {}) } } }));
}
function sairEnergia(e) {
  if (!e?.energia) return;
  e.energia.aoReprovar?.();
  useLoja.setState({ velocidade: e.energia.velocidadeAntes || 60, energiaVisual: false });
  e.energia = null;
}

/* Passo a passo: no fim de cada cena o vídeo espera o "Próxima". */
let continuar = null;
export function proximaCena() { continuar?.(); }
function esperarProxima(e) {
  atualizar({ aguardando: true });
  return new Promise(r => { continuar = r; }).then(() => {
    continuar = null;
    if (vivo(e)) atualizar({ aguardando: false });
  });
}

/* Toca uma sequência do roteiro ('completo', 'corte', 'teste',
   'energizacao', 'energizacao_corte', 'capitulo_…') ou uma lista de cenas
   montada na hora. `passoAPasso`: espera o "Próxima" entre as cenas. */
export async function tocarVideo(sequencia, { passoAPasso = false } = {}) {
  pararVideo();
  const seq = typeof sequencia === 'string' ? SEQUENCIAS[sequencia] : sequencia;
  if (!seq?.cenas?.length) return;
  const e = { relogio: criarRelogio(), indice: 0, cameraEm: null, fala: null, t0: Math.round(globalThis.performance?.now?.() ?? Date.now()), seq: sequencia, passoAPasso };
  exec = e;
  registro = [];
  useLoja.setState({ video: { ...VIDEO_PARADO, ativo: true, sequencia, titulo: seq.titulo, total: seq.cenas.length } });
  entrarCinema();
  entrarEnergia(e, seq);
  // desligar a voz no meio do vídeo silencia a fala que está tocando
  e.desinscrever = useLoja.subscribe((s, ant) => {
    if (s.vozLigada !== ant.vozLigada && !s.vozLigada) e.fala?.silenciar?.(true);
    if (s.vozLigada !== ant.vozLigada && s.vozLigada) e.fala?.silenciar?.(false);
  });
  anotar(e, 'inicio', { sequencia: typeof sequencia === 'string' ? sequencia : 'lista' });
  try {
    for (let i = 0; i < seq.cenas.length; i++) {
      e.indice = i;
      await tocarCena(e, seq.cenas[i], seq.cenas[i + 1]);
      if (!vivo(e)) return;
      if (e.passoAPasso && i < seq.cenas.length - 1) {
        await esperarProxima(e);
        if (!vivo(e)) return;
      }
    }
    anotar(e, 'fim');
  } catch (erro) {
    console.error('[vídeo] erro na reprodução:', erro);
    anotar(e, 'erro', { mensagem: String(erro?.message ?? erro) });
  } finally {
    e.desinscrever?.();
    if (exec === e) { exec = null; useLoja.setState({ video: { ...VIDEO_PARADO } }); sairEnergia(e); sairCinema(); }
  }
}

export function pararVideo() {
  const e = exec;
  if (!e) return;
  exec = null;
  continuar?.();                       // solta a espera do passo a passo
  e.desinscrever?.();
  anotar(e, 'parado');
  e.relogio.cancelar();
  e.fala?.parar();
  tocador.pararTudo();
  useLoja.setState({ video: { ...VIDEO_PARADO } });
  sairEnergia(e);
  sairCinema();
}

export function pausarVideo(p) {
  const e = exec;
  if (!e || loja().video.pausado === p) return;
  if (p) { e.relogio.pausar(); e.fala?.pausar(); } else { e.relogio.retomar(); e.fala?.retomar(); }
  if (e.energia) useLoja.setState({ velocidade: p ? 0 : e.energia.vel });   // o simulador para junto com o vídeo
  anotar(e, p ? 'pausa' : 'retoma');
  atualizar({ pausado: p });
}

export function reiniciarVideo() {
  const seq = exec?.seq ?? loja().video.sequencia;
  if (seq) tocarVideo(seq, { passoAPasso: !!exec?.passoAPasso });
}

export const videoAtivo = () => !!exec;
