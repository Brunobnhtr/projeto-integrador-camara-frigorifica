/* Corta a narração gerada de uma vez no ElevenLabs em um MP3 por cena.

   Dois jeitos de achar onde cada cena começa e termina:

   1. PELAS PAUSAS (rápido). O texto tem uma pausa marcada entre as cenas
      (<break time="1.5s" /> no Multilingual v2). As pausas entre cenas são
      as maiores do áudio; as reticências dentro das falas dão pausas menores.

   2. PELO TEXTO (quando as pausas não bastam — o Eleven v4 ignora o <break>
      e encurta o [long pause]). O Whisper transcreve o áudio com o tempo de
      cada palavra; o texto reconhecido é alinhado palavra a palavra com as
      falas do FALAS.md; a fronteira entre duas cenas fica entre a última
      palavra de uma e a primeira da outra, e o corte cai no silêncio que
      houver ali. A transcrição fica guardada ao lado do MP3
      (<nome>.whisper.json) para não repetir os ~6 min.

   Antes de gravar, confere se cada pedaço tem duração coerente com a fala
   esperada (e, pelo texto, se as palavras de cada cena foram encontradas).
   Se algo não bater, não grava nada e mostra a tabela.

   - 1 arquivo  → o vídeo inteiro.
   - N arquivos → um por ato, na ordem (6 no principal, 5 na energização).

   uso: node scripts/narracao/corta_audio.mjs narracao.mp3 [mais.mp3 …]
          [--video energizacao] o vídeo da energização (FALAS_ENERGIZACAO.md)
          [--video prototipo]   o vídeo do protótipo, 1 min 30 s (FALAS_PROTOTIPO.md)
          [--simular]           só mostra os cortes, não grava
          [--pelo-texto]        pula a tentativa pelas pausas
          [--saida pasta]       padrão: public/narracao (principal)
                                ou public/narracao/energizacao
          [--forcar]            grava mesmo com aviso */

import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, basename, extname, join } from 'node:path';
import { tmpdir } from 'node:os';
import FALAS_PRINCIPAL from '../../src/gemeo3d/lib/cenas/falas.gerado.js';
import FALAS_ENERGIZACAO from '../../src/gemeo3d/lib/cenas/falas_energizacao.gerado.js';
import FALAS_PROTOTIPO from '../../src/gemeo3d/lib/cenas/falas_prototipo.gerado.js';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const opc = n => args.includes(n);
const iSaida = args.indexOf('--saida');
const iVideo = args.indexOf('--video');
const VIDEO = iVideo >= 0 ? args[iVideo + 1] : 'principal';
const FALAS = { principal: FALAS_PRINCIPAL, energizacao: FALAS_ENERGIZACAO, prototipo: FALAS_PROTOTIPO }[VIDEO];
if (!FALAS) { console.log(`\nX vídeo desconhecido: ${VIDEO} (use principal, energizacao ou prototipo)`); process.exit(1); }
const PASTA_PADRAO = VIDEO === 'principal' ? 'public/narracao' : `public/narracao/${VIDEO}`;
const SAIDA = resolve(iSaida >= 0 ? args[iSaida + 1] : resolve(raiz, PASTA_PADRAO));
const valorDeOpcao = i => (iSaida >= 0 && i === iSaida + 1) || (iVideo >= 0 && i === iVideo + 1);
const entradas = args.filter((a, i) => !a.startsWith('--') && !valorDeOpcao(i));
const RUIDO_DB = -40;          // abaixo disto é silêncio
const MARGEM_ANTES = 0.12;     // s de silêncio mantidos antes da fala
const MARGEM_DEPOIS = 0.30;    // s mantidos depois (respiração natural do fim)

function sair(msg) { console.log(`\nX ${msg}`); process.exit(1); }
if (!entradas.length) sair('informe o MP3 gerado no ElevenLabs. Ex.: npm run narracao:cortar -- narracao_elevenlabs/narracao.mp3');
for (const f of entradas) if (!existsSync(f)) sair(`arquivo não encontrado: ${f}`);

// os atos, pelo prefixo do id, na ordem do roteiro (o extrator garante um prefixo por ato)
const ATOS = [...new Set(FALAS.cenas.map(c => c.id.split('_')[0]))];
let grupos;
if (entradas.length === 1) grupos = [FALAS.cenas];
else if (entradas.length === ATOS.length) grupos = ATOS.map(a => FALAS.cenas.filter(c => c.id.startsWith(`${a}_`)));
else sair(`use 1 arquivo (vídeo inteiro) ou ${ATOS.length} (um por ato, na ordem); recebi ${entradas.length}.`);

const ffmpeg = a => spawnSync('ffmpeg', a, { encoding: 'utf8', maxBuffer: 64 << 20 });
const fmt = s => s.toFixed(2).padStart(6);

/* duração e silêncios (≥ minS) do arquivo */
function silenciosDe(arq, minS) {
  const r = ffmpeg(['-hide_banner', '-i', arq, '-af', `silencedetect=noise=${RUIDO_DB}dB:d=${minS}`, '-f', 'null', '-']);
  if (r.error) sair(`não consegui rodar o ffmpeg (${r.error.message}). Ele precisa estar no PATH.`);
  const dur = /Duration: (\d+):(\d+):([\d.]+)/.exec(r.stderr);
  if (!dur) sair(`o ffmpeg não leu ${arq}:\n${r.stderr.slice(-400)}`);
  const duracao = +dur[1] * 3600 + +dur[2] * 60 + +dur[3];
  const silencios = [];
  let ini = null;
  for (const l of r.stderr.split('\n')) {
    const a = /silence_start: (-?[\d.]+)/.exec(l); if (a) ini = Math.max(0, +a[1]);
    const b = /silence_end: ([\d.]+)/.exec(l); if (b && ini !== null) { silencios.push({ ini, fim: +b[1] }); ini = null; }
  }
  if (ini !== null) silencios.push({ ini, fim: duracao });
  silencios.forEach(s => { s.dur = s.fim - s.ini; });
  const s0 = silencios[0], sN = silencios.at(-1);
  return {
    duracao, silencios,
    inicioFala: s0 && s0.ini <= 0.05 ? s0.fim : 0,
    fimFala: sN && sN.fim >= duracao - 0.05 ? sN.ini : duracao,
  };
}

/* limites [ini, fim] de fala de cada cena → pedaços com margens */
function pedacos(arq, cenas, limites, duracao, extra = []) {
  return cenas.map((c, k) => {
    const a = Math.max(0, limites[k][0] - MARGEM_ANTES);
    const proxIni = limites[k + 1]?.[0] ?? Infinity;
    const b = Math.min(duracao, limites[k][1] + MARGEM_DEPOIS, proxIni - MARGEM_ANTES);
    return { cena: c, arq, a, b, dur: b - a, ...(extra[k] ?? {}) };
  });
}

// ═══════════════════════ 1. pelas pausas ═══════════════════════
function planoPorPausas(arq, cenas) {
  const { duracao, silencios, inicioFala, fimFala } = silenciosDe(arq, 0.35);
  const internos = silencios.filter(s => s.ini > 0.05 && s.fim < duracao - 0.05);
  const precisa = cenas.length - 1;
  console.log(`\n${arq}\n  ${fmt(duracao)} s · ${cenas.length} cenas · ${internos.length} pausas internas (precisa de ${precisa} entre cenas)`);
  if (internos.length < precisa) return { ok: false, motivo: `só ${internos.length} pausas internas` };
  const porTamanho = [...internos].sort((a, b) => b.dur - a.dur);
  const escolhidas = porTamanho.slice(0, precisa).sort((a, b) => a.ini - b.ini);
  const menor = Math.min(...escolhidas.map(s => s.dur), Infinity);
  const maiorFora = porTamanho[precisa]?.dur ?? 0;
  console.log(`  pausas entre cenas: ${precisa ? `${menor.toFixed(2)} a ${Math.max(...escolhidas.map(s => s.dur)).toFixed(2)} s` : '—'} · maior pausa dentro de fala: ${maiorFora.toFixed(2)} s`);
  const bordas = [inicioFala, ...escolhidas.flatMap(s => [s.ini, s.fim]), fimFala];
  const limites = cenas.map((_, k) => [bordas[2 * k], bordas[2 * k + 1]]);
  const plano = pedacos(arq, cenas, limites, duracao);
  if (precisa && menor < maiorFora * 1.25) return { ok: false, plano, motivo: 'as pausas entre cenas não se destacam das pausas dentro das falas' };
  return { ok: true, plano };
}

// ═══════════════════════ 2. pelo texto (Whisper) ═══════════════════════
const UNID = ['zero', 'um', 'dois', 'tres', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze',
  'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
const DEZ = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
const extenso = n => (n < 20 ? [UNID[n]] : n < 100 ? (n % 10 ? [DEZ[Math.floor(n / 10)], 'e', UNID[n % 10]] : [DEZ[n / 10]]) : [String(n)]);
function palavras(texto) {
  const t = texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/(\d+)\s*%/g, '$1 por cento');
  return t.split(/[^a-z0-9]+/).filter(Boolean).flatMap(w => (/^\d{1,2}$/.test(w) ? extenso(+w) : [w]));
}

function transcrever(arq) {
  const cache = join(dirname(arq), `${basename(arq, extname(arq))}.whisper.json`);
  if (existsSync(cache)) { console.log(`  transcrição: ${cache} (guardada)`); return JSON.parse(readFileSync(cache, 'utf8')); }
  const tmp = join(tmpdir(), `whisper_${process.pid}_${Date.now()}`);
  mkdirSync(tmp, { recursive: true });
  console.log('  transcrevendo com o Whisper (modelo small, ~1,5× a duração do áudio)…');
  const r = spawnSync('whisper', [arq, '--model', 'small', '--language', 'pt', '--word_timestamps', 'True',
    '--output_format', 'json', '--output_dir', tmp, '--fp16', 'False', '--verbose', 'False'],
  { stdio: ['ignore', 'inherit', 'inherit'], env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
  if (r.error || r.status !== 0) sair(`o Whisper não rodou (${r.error?.message ?? `código ${r.status}`}). Instale com: pip install openai-whisper`);
  const json = readdirSync(tmp).find(f => f.endsWith('.json'));
  const dados = JSON.parse(readFileSync(join(tmp, json), 'utf8'));
  rmSync(tmp, { recursive: true, force: true });
  writeFileSync(cache, JSON.stringify(dados));
  return dados;
}

/* alinhamento global (Needleman-Wunsch) entre as palavras esperadas e as reconhecidas */
function alinhar(esp, rec) {
  const n = esp.length, m = rec.length;
  const pont = (a, b) => (a === b ? 2 : a.length >= 4 && b.length >= 4 && a.slice(0, 4) === b.slice(0, 4) ? 1 : -1);
  const S = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  for (let i = 1; i <= n; i++) S[i][0] = -i;
  for (let j = 1; j <= m; j++) S[0][j] = -j;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    S[i][j] = Math.max(S[i - 1][j - 1] + pont(esp[i - 1].w, rec[j - 1].w), S[i - 1][j] - 1, S[i][j - 1] - 1);
  }
  const pares = [];
  let i = n, j = m;
  while (i > 0 && j > 0) {
    const p = pont(esp[i - 1].w, rec[j - 1].w);
    if (S[i][j] === S[i - 1][j - 1] + p) { if (p > 0) pares.push([i - 1, j - 1]); i--; j--; }
    else if (S[i][j] === S[i - 1][j] - 1) i--;
    else j--;
  }
  return pares.reverse();
}

/* o instante mais quieto entre lo e hi (volume medido a cada 10 ms):
   onde cortar quando a voz emendou uma cena na outra sem silêncio */
function maisQuieto(arq, lo, hi) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-ss', lo.toFixed(3), '-t', (hi - lo).toFixed(3), '-i', arq,
    '-f', 's16le', '-ac', '1', '-ar', '16000', '-'], { maxBuffer: 64 << 20 });
  const pcm = new Int16Array(r.stdout.buffer, r.stdout.byteOffset, Math.floor(r.stdout.length / 2));
  const J = 160;                                         // 10 ms a 16 kHz
  const rms = [];
  for (let i = 0; i + J <= pcm.length; i += J) {
    let s = 0;
    for (let k = i; k < i + J; k++) s += pcm[k] * pcm[k];
    rms.push(Math.sqrt(s / J));
  }
  let melhor = 0, menor = Infinity;
  for (let i = 1; i < rms.length - 1; i++) {           // média de 3 janelas: ignora estalos isolados
    const v = rms[i - 1] + rms[i] + rms[i + 1];
    if (v < menor) { menor = v; melhor = i; }
  }
  return { t: lo + melhor * 0.01 + 0.005, db: 20 * Math.log10(Math.max(1, menor / 3) / 32768) };
}

function planoPorTexto(arq, cenas) {
  const { duracao, silencios, inicioFala, fimFala } = silenciosDe(arq, 0.1);
  const tr = transcrever(arq);
  const rec = tr.segments.flatMap(s => s.words ?? []).flatMap(w => palavras(w.word).map(p => ({ w: p, ini: w.start, fim: w.end })));
  const esp = cenas.flatMap((c, k) => palavras(c.fala).map(w => ({ w, cena: k })));
  const pares = alinhar(esp, rec);
  const porCena = cenas.map(() => []);
  for (const [i, j] of pares) porCena[esp[i].cena].push(j);
  const achadas = cenas.map((_, k) => porCena[k].length / esp.filter(e => e.cena === k).length);
  for (let k = 0; k < cenas.length; k++) if (!porCena[k].length) sair(`nenhuma palavra da cena ${cenas[k].id} foi encontrada no áudio.`);
  // fronteira entre cenas: entre a última palavra de uma e a primeira da próxima, no silêncio que houver
  const cortes = [];
  for (let k = 0; k < cenas.length - 1; k++) {
    const t1 = rec[porCena[k].at(-1)].fim, t2 = rec[porCena[k + 1][0]].ini;
    const lo = Math.min(t1, t2) - 0.3, hi = Math.max(t1, t2) + 0.3;
    const s = silencios.filter(x => x.fim > lo && x.ini < hi && x.ini > 0.05).sort((a, b) => b.dur - a.dur)[0];
    if (s) cortes.push({ fimFala: s.ini, iniFala: s.fim });
    else {
      // sem silêncio: corta no ponto mais quieto entre as duas palavras, sem margem
      const q = maisQuieto(arq, Math.min(t1, t2) - 0.12, Math.max(t1, t2) + 0.12);
      cortes.push({ fimFala: q.t - MARGEM_DEPOIS, iniFala: q.t + MARGEM_ANTES, emendado: q });
    }
  }
  const limites = cenas.map((_, k) => [k ? cortes[k - 1].iniFala : inicioFala, k < cortes.length ? cortes[k].fimFala : fimFala]);
  return pedacos(arq, cenas, limites, duracao, achadas.map((a, k) => ({ achadas: a, emendado: cortes[k]?.emendado })));
}

// ═══════════════════════ plano e conferência ═══════════════════════
let plano = [];
let metodo = 'pausas';
const tentativas = entradas.map((arq, g) => (opc('--pelo-texto') ? { ok: false } : planoPorPausas(arq, grupos[g])));
if (tentativas.every(t => t.ok)) plano = tentativas.flatMap(t => t.plano);
else {
  metodo = 'texto';
  if (!opc('--pelo-texto')) console.log(`\n! pelas pausas não deu (${tentativas.find(t => !t.ok).motivo}). Vou localizar as cenas pelo texto.`);
  plano = entradas.flatMap((arq, g) => { console.log(`\n${arq}`); return planoPorTexto(arq, grupos[g]); });
}

let avisos = 0;
const razoes = plano.map(p => p.dur / p.cena.estimativa).sort((x, y) => x - y);
const mediana = razoes[Math.floor(razoes.length / 2)];
console.log(`\n cena           início    fim   duração  estimada  ritmo${metodo === 'texto' ? '  palavras' : ''}`);
for (const p of plano) {
  const r = p.dur / p.cena.estimativa / mediana;
  const motivo = r < 0.6 || r > 1.6 ? 'duração fora do padrão' : p.achadas !== undefined && p.achadas < 0.6 ? 'poucas palavras reconhecidas' : null;
  if (motivo) avisos++;
  console.log(` ${p.cena.id.padEnd(13)} ${fmt(p.a)} ${fmt(p.b)}  ${fmt(p.dur)}    ${fmt(p.cena.estimativa)}   ${r.toFixed(2)}`
    + `${p.achadas !== undefined ? `   ${Math.round(p.achadas * 100).toString().padStart(3)} %` : ''}${motivo ? `  ← ${motivo}` : ''}`
    + `${p.emendado ? `  (emenda com a próxima: corte no ponto mais quieto, ${p.emendado.db.toFixed(0)} dB, em ${p.emendado.t.toFixed(2)} s — ouça)` : ''}`);
}
console.log(`\nmétodo: ${metodo === 'pausas' ? 'pelas pausas' : 'pelo texto (Whisper)'} · ritmo da voz: ${(1 / mediana).toFixed(2)}× a estimativa (2,5 palavras/s)`);

if (opc('--simular')) { console.log('\n(simulação: nada foi gravado)'); process.exit(avisos ? 1 : 0); }
if (avisos && !opc('--forcar')) sair(`${avisos} aviso(s): nada foi gravado. Confira a tabela; se estiver certo, rode de novo com --forcar.`);

mkdirSync(SAIDA, { recursive: true });
for (const p of plano) {
  const destino = resolve(SAIDA, `${p.cena.id}.mp3`);
  const fadeOut = Math.max(0, p.dur - 0.05);
  // -ss/-t ANTES do -i: o tempo do pedaço começa em 0, e os fades caem no lugar certo
  const r = ffmpeg(['-y', '-hide_banner', '-loglevel', 'error', '-ss', p.a.toFixed(3), '-t', p.dur.toFixed(3), '-i', p.arq,
    '-af', `afade=t=in:d=0.02,afade=t=out:st=${fadeOut.toFixed(3)}:d=0.05`, '-c:a', 'libmp3lame', '-b:a', '128k', destino]);
  if (r.status !== 0) sair(`falhou ao gravar ${destino}:\n${r.stderr}`);
}
const registroCortes = `narracao_elevenlabs/cortes_ultimo${VIDEO === 'principal' ? '' : `_${VIDEO}`}.json`;
writeFileSync(resolve(raiz, registroCortes), JSON.stringify({
  video: VIDEO, metodo, arquivos: entradas, cenas: plano.map(p => ({ cena: p.cena.id, inicio: +p.a.toFixed(3), fim: +p.b.toFixed(3), duracao: +p.dur.toFixed(3) })),
}, null, 1));
console.log(`\n${plano.length} MP3 gravados em ${SAIDA}. Os cortes ficaram em ${registroCortes}.`);
