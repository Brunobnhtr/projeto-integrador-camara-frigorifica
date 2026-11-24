/* Roda todos os roteiros narrados num simulador de verdade e exporta as
   falas para gerar a voz (public/narracao/textos.json).

   Também serve de teste: falha se algum roteiro quebrar, ficar vazio ou
   apontar para fio que não existe.

   uso: node scripts/narracao/exporta_textos.mjs [--resumo] */

import { writeFileSync, mkdirSync } from 'node:fs';
import { criarGemeo, passoGemeo, fotoGemeo, acoes } from '../../src/gemeo3d/sim/index.js';
import { ROTEIROS } from '../../src/gemeo3d/lib/narracao/roteiros.js';
import { paraFala } from '../../src/gemeo3d/lib/narracao/textos.js';
import { chaveDaFala } from '../../src/gemeo3d/lib/narracao/chave.js';
import { FIO_POR_ID } from '../../src/gemeo3d/dados/rede.js';

const resumo = process.argv.includes('--resumo');
let erros = 0;
const textos = new Map();

function rodar(nome, foto, ...args) {
  let r;
  try { r = ROTEIROS[nome](foto, ...args); } catch (e) { console.log(`  X ${nome}: ${e.stack}`); erros++; return; }
  if (!r.passos.length) { console.log(`  X ${nome}: sem passos`); erros++; return; }
  let nFios = 0;
  for (const p of r.passos) {
    if (!p.texto) { console.log(`  X ${nome}: passo sem texto (foco ${p.foco})`); erros++; }
    for (const id of p.fios) if (!FIO_POR_ID[id]) { console.log(`  X ${nome}: fio ${id} não existe`); erros++; }
    nFios += p.fios.length;
    const fala = paraFala(p.texto);
    textos.set(chaveDaFala(fala), fala);
  }
  console.log(`  . ${nome}: ${r.passos.length} passos, ${nFios} fios animados — ${r.titulo}`);
  if (resumo) r.passos.forEach((p, i) => console.log(`      ${String(i + 1).padStart(2)}. [${p.foco ?? '—'}] ${p.texto.slice(0, 110)}`));
}

const g = criarGemeo();
rodar('partida', fotoGemeo(g));
acoes.ligarPainel(g);
passoGemeo(g, 10);
rodar('liga', fotoGemeo(g));
acoes.ligarComando(g);
rodar('iniciar', fotoGemeo(g));
for (const id of ['DUT-01', 'DUT-27', 'DUT-50']) rodar('produto', fotoGemeo(g), id);
acoes.iniciar(g);
passoGemeo(g, 30);
rodar('emergencia', fotoGemeo(g));

mkdirSync('public/narracao', { recursive: true });
const lista = [...textos.entries()].map(([chave, texto]) => ({ chave, texto }));
writeFileSync('public/narracao/textos.json', JSON.stringify(lista, null, 1));
console.log(`\n${lista.length} falas exportadas para public/narracao/textos.json`);
if (erros) { console.log(`FALHOU — ${erros} erro(s)`); process.exit(1); }
