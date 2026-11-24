/* A voz da narração.

   1º: áudio pré-gerado (VibeVoice, Kokoro…) em public/narracao/, listado em
       manifesto.json { chave: 'arquivo.wav' } — a chave é o hash da fala.
   2º: a voz do próprio navegador (Web Speech API), em português do Brasil.
       No Edge as vozes "Natural" (Francisca, Antonio) são as melhores.
   Sem voz (desligada): espera o tempo de leitura do texto. */

import { paraFala } from '../lib/narracao/textos.js';
import { chaveDaFala } from '../lib/narracao/chave.js';

let manifesto = null;
let audio = null;
const base = import.meta.env.BASE_URL ?? './';

async function carregarManifesto() {
  if (manifesto) return manifesto;
  try {
    const r = await fetch(`${base}narracao/manifesto.json`, { cache: 'no-cache' });
    manifesto = r.ok ? await r.json() : {};
  } catch { manifesto = {}; }
  return manifesto;
}
carregarManifesto();

function melhorVoz() {
  const vozes = window.speechSynthesis?.getVoices() ?? [];
  const pt = vozes.filter(v => /^pt(-|_)BR/i.test(v.lang));
  return pt.find(v => /natural/i.test(v.name) && /francisca|thalita/i.test(v.name))
    ?? pt.find(v => /natural/i.test(v.name))
    ?? pt.find(v => /google/i.test(v.name))
    ?? pt[0] ?? vozes.find(v => /^pt/i.test(v.lang)) ?? null;
}

const tempoDeLeitura = t => Math.max(1800, t.length * 62);
// a espera em curso pode ser encerrada por calar() (botão "próximo passo")
let encerrarEspera = null;
const esperar = ms => new Promise(r => {
  const t = setTimeout(() => { encerrarEspera = null; r(); }, ms);
  encerrarEspera = () => { clearTimeout(t); encerrarEspera = null; r(); };
});

/* Fala o texto; a promessa resolve quando termina (ou é interrompida). */
export async function falar(texto, { ligada = true, velocidade = 1 } = {}) {
  calar();
  if (!ligada) return esperar(tempoDeLeitura(texto) / velocidade);
  const fala = paraFala(texto);
  const m = await carregarManifesto();
  const arq = m[chaveDaFala(fala)];
  if (arq) {
    return new Promise(resolve => {
      audio = new Audio(`${base}narracao/${arq}`);
      audio.playbackRate = velocidade;
      audio.onended = resolve;
      audio.onerror = resolve;
      encerrarEspera = resolve;
      audio.play().catch(resolve);
    });
  }
  const s = window.speechSynthesis;
  if (!s) return esperar(tempoDeLeitura(texto));
  return new Promise(resolve => {
    const u = new SpeechSynthesisUtterance(fala);
    u.lang = 'pt-BR';
    const v = melhorVoz();
    if (v) u.voice = v;
    u.rate = 1.03 * velocidade;
    let feito = false;
    const fim = () => { if (!feito) { feito = true; resolve(); } };
    u.onend = fim;
    u.onerror = fim;
    encerrarEspera = fim;
    // segurança: algumas vozes não disparam onend
    setTimeout(fim, tempoDeLeitura(fala) * 1.6 + 2000);
    s.speak(u);
  });
}

export function calar() {
  const fim = encerrarEspera;
  encerrarEspera = null;
  if (audio) { audio.onended = null; audio.pause(); audio = null; }
  window.speechSynthesis?.cancel();
  fim?.();
}

/* as vozes do navegador carregam depois da página */
if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.onvoiceschanged = () => {};
