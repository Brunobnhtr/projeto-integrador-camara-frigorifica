/* A voz de uma cena do vídeo narrado.

   1º  o MP3 da cena em public/narracao/<arquivo> (ElevenLabs). O fim da
       cena é o evento real de término do áudio, e a duração é a do arquivo.
   2º  sem MP3: a voz do navegador (Web Speech API, pt-BR). O fim é o evento
       de término da fala; a estimativa só serve de proteção, se a voz não
       avisar que terminou.
   3º  voz desligada (ou navegador sem voz): espera a duração estimada.

   Uma fala por vez: tocar() sempre para a anterior antes de começar.
   Toda reprodução devolve { fonte, duracao, fim, pausar, retomar, parar };
   `fim` sempre resolve, inclusive quando a fala é parada. */

import { paraFala } from '../lib/narracao/textos.js';

const base = import.meta.env?.BASE_URL ?? './';
const ausentes = new Set();          // arquivos que já sabemos que não existem
const preparados = new Map();        // arquivo → Promise<HTMLAudioElement | null>
let ativo = null;

function sondar(arquivo) {
  if (!arquivo || ausentes.has(arquivo) || typeof Audio === 'undefined') return Promise.resolve(null);
  if (preparados.has(arquivo)) return preparados.get(arquivo);
  const p = new Promise(resolve => {
    const a = new Audio();
    a.preload = 'auto';
    let feito = false;
    const fim = ok => {
      if (feito) return;
      feito = true;
      clearTimeout(limite);
      a.onloadedmetadata = null;
      a.onerror = null;
      if (!ok) ausentes.add(arquivo);
      resolve(ok ? a : null);
    };
    const limite = setTimeout(() => fim(false), 6000);
    a.onloadedmetadata = () => fim(Number.isFinite(a.duration) && a.duration > 0);
    a.onerror = () => fim(false);
    a.src = `${base}narracao/${arquivo}`;
  });
  preparados.set(arquivo, p);
  return p;
}

/* Começa a baixar o MP3 da próxima cena enquanto a atual fala. */
export function preparar(arquivo) { sondar(arquivo); }

function melhorVoz() {
  const vozes = globalThis.speechSynthesis?.getVoices() ?? [];
  const pt = vozes.filter(v => /^pt(-|_)BR/i.test(v.lang));
  return pt.find(v => /natural/i.test(v.name) && /francisca|thalita/i.test(v.name))
    ?? pt.find(v => /natural/i.test(v.name))
    ?? pt.find(v => /google/i.test(v.name))
    ?? pt[0] ?? vozes.find(v => /^pt/i.test(v.lang)) ?? null;
}

function promessa() {
  let resolver;
  const p = new Promise(r => { resolver = r; });
  return [p, resolver];
}

function mudo(segundos, relogio, fonte = 'mudo') {
  const [fim, resolver] = promessa();
  const desarmar = relogio.agendar(segundos * 1000, resolver);
  return {
    fonte, duracao: segundos, fim,
    pausar() {}, retomar() {},
    parar() { desarmar(); resolver(); },
  };
}

async function comAudio(a, relogio) {
  const [fim, resolver] = promessa();
  const acabar = () => { a.onended = null; a.onerror = null; resolver(); };
  a.onended = acabar;
  a.onerror = acabar;
  a.currentTime = 0;
  try {
    await a.play();
  } catch (e) {
    // o navegador bloqueou o som: mantém o tempo real do arquivo, em silêncio
    console.warn('[vídeo] o navegador não deixou tocar o MP3:', e?.message);
    return mudo(a.duration, relogio, 'mp3-bloqueado');
  }
  return {
    fonte: 'mp3', duracao: a.duration, fim,
    tempo: () => a.currentTime,         // posição exata no arquivo (legendas)
    silenciar(s) { a.muted = s; },      // o arquivo segue tocando (o tempo não muda), sem som
    pausar() { a.pause(); },
    retomar() { a.play().catch(() => {}); },
    parar() { a.pause(); acabar(); },
  };
}

function comNavegador(texto, estimativa, relogio) {
  const s = globalThis.speechSynthesis;
  const [fim, resolver] = promessa();
  let feito = false;
  let mudo = false;
  let desarmar = () => {};
  const inicio = relogio.tempoAtivo();
  const acabar = () => { if (feito) return; feito = true; desarmar(); resolver(); };
  // silenciada no meio: a voz para, mas a cena dura o que ainda faltava pela estimativa
  const fimDaVoz = () => {
    if (!mudo) return acabar();
    const resta = Math.max(0, estimativa * 1000 - (relogio.tempoAtivo() - inicio));
    desarmar();
    desarmar = relogio.agendar(resta, acabar);
  };
  const u = new SpeechSynthesisUtterance(paraFala(texto));
  u.lang = 'pt-BR';
  const v = melhorVoz();
  if (v) u.voice = v;
  u.onend = fimDaVoz;
  u.onerror = fimDaVoz;
  // proteção: algumas vozes não disparam onend
  desarmar = relogio.agendar((estimativa * 1.6 + 3) * 1000, () => {
    console.warn('[vídeo] a voz do navegador não avisou o fim da fala; seguindo pela estimativa');
    s.cancel();
    acabar();
  });
  s.cancel();
  s.speak(u);
  return {
    fonte: 'navegador', duracao: estimativa, fim,
    silenciar(sim) { if (sim && !mudo) { mudo = true; s.cancel(); } },
    pausar() { s.pause(); },
    retomar() { s.resume(); },
    parar() { mudo = false; s.cancel(); acabar(); },
  };
}

/* Para a fala que estiver tocando (MP3 ou navegador). */
export function pararTudo() {
  const a = ativo;
  ativo = null;
  a?.parar();
  globalThis.speechSynthesis?.cancel();
}

/* Toca a fala de uma cena. Resolve quando a fala COMEÇA. */
export async function tocar({ arquivo, texto, estimativa, voz = true, relogio }) {
  pararTudo();
  const est = Math.max(1, estimativa);
  let r;
  if (!voz) r = mudo(est, relogio);
  else {
    const a = await sondar(arquivo);
    preparados.delete(arquivo);       // um elemento de áudio por reprodução
    if (relogio.cancelado) return mudo(0, relogio);
    if (a) r = await comAudio(a, relogio);
    else if (globalThis.speechSynthesis && typeof SpeechSynthesisUtterance !== 'undefined') r = comNavegador(texto, est, relogio);
    else r = mudo(est, relogio);
  }
  if (relogio.cancelado) { r.parar(); return r; }   // parado enquanto o MP3 abria
  ativo = r;
  r.fim.then(() => { if (ativo === r) ativo = null; });
  return r;
}

export const tocadorPadrao = { tocar, preparar, pararTudo };
