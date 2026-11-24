/* Testes do motor de cenas (estado/motorCenas.js), no Node, com um tocador
   falso e o tempo encolhido 20×. Confere a sincronização que a etapa 1 exige:

   1. sequência de 3 cenas tocada sozinha, na ordem;
   2. cena com "MP3": legendas e câmera pela duração REAL do arquivo;
   3. cena com "voz do navegador" que termina antes da estimativa: a câmera
      sai no fim real e a próxima fala só começa depois dele;
   4. silêncio antes da fala respeitado;
   5. nunca duas falas ao mesmo tempo;
   6. pausa congela fala, legendas e câmera;
   7. parar no meio limpa tudo (fala, temporizadores, estado);
   8. reiniciar no meio não deixa a reprodução anterior viva.

   uso: node scripts/narracao/testa_motor.mjs */

import { useLoja } from '../../src/gemeo3d/estado/loja.js';
import { tocarVideo, pararVideo, pausarVideo, definirTocador, registroDaReproducao, videoAtivo } from '../../src/gemeo3d/estado/motorCenas.js';
import { SEQUENCIAS, CENAS } from '../../src/gemeo3d/lib/cenas/roteiro.js';

const ESCALA = 0.05;                       // 1 s do roteiro = 50 ms no teste
const esperar = ms => new Promise(r => setTimeout(r, ms));
let falhas = 0;
const ok = (cond, msg) => { console.log(`  ${cond ? '.' : 'X'} ${msg}`); if (!cond) falhas++; };

/* Tocador falso: "MP3" tem 0,9 s reais (≠ estimativa); a "voz do navegador"
   termina em 60 % da estimativa. Conta quantas falas tocam ao mesmo tempo. */
let tocando = 0, maxSimultaneas = 0, paradas = 0;
definirTocador({
  preparar() {},
  pararTudo() {},
  async tocar({ arquivo, estimativa, relogio }) {
    const mp3 = arquivo.endsWith('_teste.mp3');
    const duracao = mp3 ? 0.9 : estimativa;
    const real = mp3 ? 0.9 : estimativa * 0.6;
    let resolver; const fim = new Promise(r => { resolver = r; });
    let feito = false;
    tocando++; maxSimultaneas = Math.max(maxSimultaneas, tocando);
    const acabar = () => { if (feito) return; feito = true; tocando--; resolver(); };
    const desarmar = relogio.agendar(real * 1000, acabar);
    return { fonte: mp3 ? 'mp3' : 'navegador', duracao, fim, pausar() {}, retomar() {}, parar() { paradas++; desarmar(); acabar(); } };
  },
});

const escalar = c => ({
  ...c,
  estimativa: c.estimativa * ESCALA,
  silencio: c.silencio * ESCALA,
  transicao: { antecipacao: c.transicao.antecipacao * ESCALA, respiro: c.transicao.respiro * ESCALA },
});
// câmeras diferentes em cada cena, para ver a antecipação em todas
const CAMS = ['rack', 'geral', 'medicao'];
const teste = { titulo: 'teste', cenas: SEQUENCIAS.teste.cenas.map((c, i) => ({ ...escalar(c), camera: { preset: CAMS[i] } })) };
const [c1, c2, c3] = teste.cenas;

console.log('Motor de cenas: sequência de 3 cenas');
const t0 = Date.now();
await tocarVideo(teste);
const dur = Date.now() - t0;
const reg = registroDaReproducao();
const ev = (tipo, cena, extra = () => true) => reg.find(e => e.tipo === tipo && e.cena === cena && extra(e));
const ordem = reg.filter(e => e.tipo === 'fala').map(e => e.cena);

ok(ordem.join() === [c1.id, c2.id, c3.id].join(), `as 3 cenas tocaram na ordem: ${ordem.join(' → ')}`);
ok(reg.at(-1)?.tipo === 'fim' && !useLoja.getState().video.ativo && !videoAtivo(), 'terminou sozinha e o estado voltou a parado');
ok(maxSimultaneas === 1, `nunca duas falas juntas (máximo simultâneo: ${maxSimultaneas})`);

// MP3: câmera antecipada pela duração real (0,9 s), não pela estimativa
const f1 = ev('fala', c1.id), cam2 = ev('camera', c2.id, e => e.antecipada), fim1 = ev('fim_fala', c1.id);
ok(f1.fonte === 'mp3' && f1.duracao === 0.9, `cena 1 com MP3, duração real ${f1.duracao} s (estimativa era ${c1.estimativa.toFixed(2)} s)`);
ok(cam2 && cam2.t < fim1.t, `cena 1: câmera saiu ${fim1.t - cam2.t} ms ANTES do fim da fala (esperado ≈ ${c1.transicao.antecipacao * 1000} ms)`);

// navegador terminando antes da estimativa: câmera no fim real, próxima fala depois
const fim2 = ev('fim_fala', c2.id), cam3 = ev('camera', c3.id, e => e.antecipada), f3 = ev('fala', c3.id);
ok(ev('fala', c2.id).fonte === 'navegador', 'cena 2 sem MP3: voz do navegador');
ok(cam3 && Math.abs(cam3.t - fim2.t) <= 5, `cena 2 acabou antes da estimativa: câmera saiu no fim real (diferença ${cam3.t - fim2.t} ms)`);
const fala2ini = ev('fala', c2.id).t;
ok(ev('fala', c2.id).t >= fim1.t && f3.t >= fim2.t, 'cada fala começou só depois do fim real da anterior');

// silêncio da cena 3 (2 s do roteiro → 100 ms)
const sil3 = ev('silencio', c3.id);
ok(sil3 && f3.t - sil3.t >= c3.silencio * 1000 - 3, `cena 3: silêncio de ${f3.t - sil3.t} ms antes da fala (roteiro: ${c3.silencio * 1000} ms)`);
ok(reg.filter(e => e.tipo === 'legenda').length === teste.cenas.reduce((a, c) => a + c.legendas.length, 0), 'todas as legendas apareceram');
console.log(`  (duração total ${dur} ms; fala 2 começou em ${fala2ini} ms)`);

console.log('Pausa');
const longa = { titulo: 'pausa', cenas: [{ ...escalar(CENAS.desafio_03), estimativa: 0.4, audio: 'x.mp3' }] };
const p0 = Date.now();
const rodando = tocarVideo(longa);
await esperar(100);
pausarVideo(true);
ok(useLoja.getState().video.pausado, 'estado mostra pausado');
await esperar(300);
pausarVideo(false);
await rodando;
const pDur = Date.now() - p0;
ok(pDur >= 0.4 * 0.6 * 1000 + 300 - 10, `a pausa de 300 ms atrasou o fim (${pDur} ms no total, fala de ${0.4 * 0.6 * 1000} ms)`);

console.log('Parar no meio');
tocando = 0; paradas = 0;
const comprido = { titulo: 'parar', cenas: SEQUENCIAS.completo.cenas.slice(0, 4).map(escalar) };
const r1 = tocarVideo(comprido);
await esperar(150);
pararVideo();
await r1;
const nAntes = registroDaReproducao().length;
await esperar(600);
ok(!useLoja.getState().video.ativo && !videoAtivo(), 'estado voltou a parado');
ok(tocando === 0, `nenhuma fala presa (falas tocando: ${tocando}, paradas: ${paradas})`);
ok(registroDaReproducao().length === nAntes, 'nenhum evento depois de parar (temporizadores limpos)');
ok(useLoja.getState().video.legenda === null, 'legenda limpa');

console.log('Reiniciar no meio');
tocando = 0; maxSimultaneas = 0;
const a = tocarVideo(comprido);
await esperar(120);
const b = tocarVideo(comprido);         // reiniciar = começar de novo por cima
await Promise.all([a, b]);
const reg2 = registroDaReproducao();
ok(maxSimultaneas === 1, `ao reiniciar, nunca duas falas juntas (máximo: ${maxSimultaneas})`);
ok(reg2[0].tipo === 'inicio' && reg2.at(-1).tipo === 'fim' && reg2.filter(e => e.tipo === 'inicio').length === 1,
  'só a nova reprodução chegou ao fim; a anterior não deixou eventos');
ok(tocando === 0, 'nenhuma fala presa depois de reiniciar');

console.log(falhas ? `\nFALHOU — ${falhas} verificação(ões)` : '\nMotor de cenas: tudo certo');
process.exit(falhas ? 1 : 0);
