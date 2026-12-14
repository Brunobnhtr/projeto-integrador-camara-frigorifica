/* Lê os roteiros dos vídeos (narracao_elevenlabs/FALAS*.md) e gera os dados
   das cenas que o motor usa (src/gemeo3d/lib/cenas/*.gerado.js).

   Cada roteiro é a fonte única do seu texto: o que vai para o ElevenLabs é o
   mesmo que a voz do navegador fala quando o MP3 ainda não existe.

   Vídeos:
     principal   — FALAS.md               → falas.gerado.js
     energizacao — FALAS_ENERGIZACAO.md   → falas_energizacao.gerado.js
     prototipo   — FALAS_PROTOTIPO.md     → falas_prototipo.gerado.js (1 min 30 s, entrega)

   Extrai de cada cena (### id: título):
     - fala       → texto entre aspas da linha **Fala:** (sem os asteriscos)
     - silencio   → segundos do primeiro 🔇 da cena (silêncio antes da fala)
     - estimativa → 2,5 palavras/s + 0,6 s por reticências (sem o silêncio)
     - legendas   → os trechos `entre crases` da linha **Legenda:**
   o ato de cada cena (o "# ATO n: nome" acima dela) e a ordem do corte
   (tabela "Corte de até…").

   uso: node scripts/narracao/extrai_falas.mjs [--verificar]
        --verificar: não grava; falha se algum arquivo gerado estiver desatualizado */

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const PALAVRAS_POR_S = 2.5;
const POR_RETICENCIAS_S = 0.6;
const PAUSA_ENTRE_CENAS = '<break time="1.5s" />';

/* Direção de voz para o Eleven v4: tags de áudio, em inglês, descrevendo a
   qualidade da voz (não sons), no começo de cada ato e em cenas-chave. */
const VIDEOS = [
  {
    roteiro: 'FALAS.md', gerado: 'falas.gerado.js', textos: 'TEXTO_ELEVENLABS',
    tomAto: {
      desafio: '[calm, intriguing documentary narration]',
      base: '[warm, respectful tone]',
      esp: '[confident, quietly enthusiastic]',
      medicao: '[curious, investigative tone]',
      seguranca: '[firm, serious tone]',
      futuro: '[calm, reflective, conclusive]',
    },
    tomCena: {
      medicao_05: '[slower, building suspense]',
      medicao_06: '[clear, revealing]',
      futuro_04: '[slow, satisfied conclusion]',
    },
  },
  {
    roteiro: 'FALAS_ENERGIZACAO.md', gerado: 'falas_energizacao.gerado.js', textos: 'TEXTO_ELEVENLABS_ENERGIZACAO',
    tomAto: {
      entrada: '[calm, suspenseful documentary narration]',
      painel: '[curious, warm explanatory tone]',
      produtos: '[warm, confident tone]',
      comando: '[firm, deliberate tone]',
      ensaio: '[uplifting, satisfied tone]',
      leitura: '[curious, clear teaching tone]',
      falha: '[serious, investigative tone]',
    },
    tomCena: {
      entrada_04: '[slower, building anticipation]',
      ensaio_05: '[warm, satisfied]',
      falha_02: '[slower, revealing]',
      falha_06: '[calm, reflective conclusion]',
    },
  },
  {
    roteiro: 'FALAS_PROTOTIPO.md', gerado: 'falas_prototipo.gerado.js', textos: 'TEXTO_ELEVENLABS_PROTOTIPO',
    tomAto: { proto: '[confident, clear presentation tone, brisk pace]' },
    tomCena: { proto_06: '[serious, revealing]', proto_07: '[warm, satisfied conclusion]' },
  },
];

function processar(v) {
  const md = readFileSync(resolve(raiz, 'narracao_elevenlabs', v.roteiro), 'utf8');
  const versao = /Versão ([\d.]+)/.exec(md)?.[1] ?? '?';
  const cenas = [];
  const atos = [];                    // [{ nome, cenas }] na ordem do roteiro
  let atual = null;
  let erros = 0;

  for (const linha of md.split(/\r?\n/)) {
    const a = /^# (ATO \d+: .+)$/.exec(linha);
    if (a) { atos.push({ nome: a[1].trim(), cenas: [] }); atual = null; continue; }
    const h = /^### (\w+): (.+?)(?: \(⏱.*\))?$/.exec(linha);
    if (h) {
      atual = { id: h[1], titulo: h[2].trim(), fala: '', silencio: 0, legendas: [] };
      cenas.push(atual);
      atos.at(-1)?.cenas.push(atual);
      continue;
    }
    if (/^## /.test(linha)) { atual = null; continue; }
    if (!atual) continue;
    const f = /^- \*\*Fala:\*\* "(.*)"\s*$/.exec(linha);
    if (f) { atual.fala = f[1].replace(/\*\*/g, '').trim(); continue; }
    const l = /^- \*\*Legenda:\*\*(.*)$/.exec(linha);
    if (l) { atual.legendas = [...l[1].matchAll(/`([^`]+)`/g)].map(m => m[1]); continue; }
    const s = /🔇[^0-9]*?(\d+(?:,\d+)?) s/.exec(linha);
    if (s && !atual.silencio) atual.silencio = Number(s[1].replace(',', '.'));
  }

  for (const c of cenas) {
    if (!c.fala) { console.log(`  X ${v.roteiro} ${c.id}: cena sem fala`); erros++; }
    const palavras = c.fala.split(/\s+/).filter(Boolean).length;
    const pausas = (c.fala.match(/\.\.\./g) ?? []).length;
    c.estimativa = Math.round((palavras / PALAVRAS_POR_S + pausas * POR_RETICENCIAS_S) * 10) / 10;
  }
  const ids = new Set(cenas.map(c => c.id));
  if (ids.size !== cenas.length) { console.log(`  X ${v.roteiro}: há ids de cena repetidos`); erros++; }
  // o cortador separa os atos pelo prefixo do id: cada ato tem um prefixo só
  for (const a of atos) {
    const pre = new Set(a.cenas.map(c => c.id.split('_')[0]));
    if (pre.size !== 1) { console.log(`  X ${v.roteiro} ${a.nome}: as cenas têm prefixos diferentes (${[...pre]})`); erros++; }
  }

  const blocoCorte = md.split('## Corte de até')[1]?.split('\n## ')[0] ?? '';
  const corte = [...blocoCorte.matchAll(/^\| \d+ \| `(\w+)` \|/gm)].map(m => m[1]);
  for (const id of corte) if (!ids.has(id)) { console.log(`  X ${v.roteiro}: corte cita ${id}, que não existe`); erros++; }

  const dados = { versao, cenas, corte };

  /* Texto para o ElevenLabs: o vídeo inteiro numa geração só, com uma pausa
     marcada entre as cenas. scripts/narracao/corta_audio.mjs corta o MP3
     no meio dessas pausas. A versão por ato é para planos com limite de
     caracteres por geração: cada bloco vira um MP3, na ordem. */
  const juntar = lista => lista.map(c => c.fala).join(`\n${PAUSA_ENTRE_CENAS}\n`) + '\n';
  const textoUnico = juntar(cenas);
  const porAto = atos.map((a, k) =>
    `=== ${a.nome} → salve como ato_${k + 1}.mp3 (${a.cenas.length} cenas: ${a.cenas[0].id} a ${a.cenas.at(-1).id}) ===\n\n${juntar(a.cenas)}`,
  ).join('\n\n');
  const textoAtos = `Use este arquivo só se o seu plano do ElevenLabs não aceitar o texto inteiro numa geração.\n`
    + `Cole SÓ o texto de cada bloco (sem a linha ===). Gere um MP3 por ato, com a mesma voz e as mesmas configurações.\n\n${porAto}`;
  /* Eleven v4: NÃO aceita <break> (SSML). As pausas entre cenas viram
     [long pause] + parágrafo. */
  const textoV4 = cenas.map((c, k) => {
    const ato = c.id.split('_')[0];
    const tags = [k === 0 || !cenas[k - 1].id.startsWith(`${ato}_`) ? v.tomAto[ato] : null, v.tomCena[c.id]].filter(Boolean);
    return [...tags, c.fala].join(' ');
  }).join('\n\n[long pause]\n\n') + '\n';
  const texto = `/* GERADO por scripts/narracao/extrai_falas.mjs a partir de
   narracao_elevenlabs/${v.roteiro} (versão ${versao}). Não edite à mão:
   mude o ${v.roteiro} e rode \`npm run narracao:cenas\`. */
export default ${JSON.stringify(dados, null, 1)};
`;

  const arquivos = [
    [resolve(raiz, 'src/gemeo3d/lib/cenas', v.gerado), texto],
    [resolve(raiz, 'narracao_elevenlabs', `${v.textos}.txt`), textoUnico],
    [resolve(raiz, 'narracao_elevenlabs', `${v.textos}_POR_ATO.txt`), textoAtos],
    [resolve(raiz, 'narracao_elevenlabs', `${v.textos}_V4.txt`), textoV4],
  ];
  const total = cenas.reduce((a, c) => a + c.estimativa + c.silencio, 0);
  return { v, versao, cenas, corte, erros, arquivos, textoUnico, textoV4, total };
}

// roteiro ausente (apagado da pasta): o .gerado.js dele fica como está, e ele é pulado
const presentes = VIDEOS.filter(v => {
  const ok = existsSync(resolve(raiz, 'narracao_elevenlabs', v.roteiro));
  if (!ok) console.log(`  ! ${v.roteiro} não existe: pulado (o ${v.gerado} atual continua valendo)`);
  return ok;
});
const resultados = presentes.map(processar);
const erros = resultados.reduce((a, r) => a + r.erros, 0);
if (erros) { console.log(`FALHOU — ${erros} erro(s)`); process.exit(1); }

const mesmo = (arq, conteudo) => existsSync(arq) && readFileSync(arq, 'utf8') === conteudo;
if (process.argv.includes('--verificar')) {
  let ok = true;
  for (const r of resultados) {
    const igual = r.arquivos.every(([arq, c]) => mesmo(arq, c));
    console.log(igual ? `  . ${r.v.gerado} e textos do ElevenLabs em dia (V${r.versao}, ${r.cenas.length} cenas)`
      : `  X ${r.v.gerado} ou ${r.v.textos} desatualizado: rode npm run narracao:cenas`);
    ok &&= igual;
  }
  if (!ok) process.exit(1);
} else {
  for (const r of resultados) {
    for (const [arq, c] of r.arquivos) writeFileSync(arq, c);
    console.log(`${r.v.roteiro} V${r.versao}: ${r.cenas.length} cenas (${Math.round(r.total)} s estimados), corte com ${r.corte.length}`);
    console.log(`  ElevenLabs: Multilingual v2 ${r.textoUnico.length} caracteres · Eleven v4 ${r.textoV4.length} caracteres → ${r.v.textos}*.txt`);
  }
}
