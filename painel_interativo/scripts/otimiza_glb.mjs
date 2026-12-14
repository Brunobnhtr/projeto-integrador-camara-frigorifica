// Prepara um modelo 3D (de CAD do fabricante ou de imagem → 3D) para o gêmeo.
//
//   npm run modelo:otimiza -- <arquivo.glb> <id-da-peça> [--triangulos 20000]
//
// O que faz (glTF-Transform):
//   - junta as malhas e tira o que sobra (menos chamadas de desenho: há 50
//     PZEM e 50 disjuntores na cena);
//   - simplifica até o limite de triângulos (padrão 20 mil por peça);
//   - texturas em WebP de até 1024 px;
//   - compacta a geometria (meshopt; o drei já decodifica, sem internet).
// Grava em src/gemeo3d/modelos/glb/<id>.glb. A peça passa a usar o modelo
// sozinha (pecas/Peca.jsx); o encaixe nas medidas do catálogo é automático.
import { execFileSync } from 'node:child_process';
import { statSync, existsSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';

const aqui = dirname(fileURLToPath(import.meta.url));
const [entrada, id, ...resto] = process.argv.slice(2);
const opc = Object.fromEntries(resto.join(' ').split('--').filter(Boolean).map(s => s.trim().split(/\s+/)));
const TRIS = Number(opc.triangulos ?? 20000);
const ERRO = String(opc.erro ?? '0.0005');  // tolerância da simplificação (maior = mais agressiva; acima de 0.002 deforma)
const TEXTURA = String(opc.textura ?? '2048'); // px: os modelos do Meshy vêm em 2K

if (!entrada || !id) {
  console.error('uso: npm run modelo:otimiza -- <arquivo.glb> <id-da-peça> [--triangulos 20000] [--erro 0.0005] [--textura 2048]');
  process.exit(1);
}
const { PECAS } = await import('../src/gemeo3d/dados/catalogo/index.js');
// o id pode ser o da peça ou um modelo compartilhado (modelo.glb, ex.: mdw-2p)
const usam = Object.values(PECAS).filter(p => (p.modelo?.glb ?? p.id) === id);
if (!usam.length) {
  console.error(`✖ "${id}" não é uma peça do catálogo. Ids parecidos:`,
    Object.keys(PECAS).filter(k => k.includes(id.split('-')[0])).join(', ') || '(nenhum)');
  process.exit(1);
}
if (!existsSync(entrada)) { console.error('✖ arquivo não encontrado:', entrada); process.exit(1); }

const triangulos = async f => {
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const doc = await io.read(f).catch(() => null);
  if (!doc) return '?';
  let n = 0;
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
    const idx = p.getIndices();
    n += idx ? idx.getCount() / 3 : (p.getAttribute('POSITION')?.getCount() ?? 0) / 3;
  }
  return Math.round(n);
};

const destinoDir = resolve(aqui, '../src/gemeo3d/modelos/glb');
mkdirSync(destinoDir, { recursive: true });
const destino = resolve(destinoDir, `${id}.glb`);
const tris0 = await triangulos(entrada);
const razao = typeof tris0 === 'number' && tris0 > TRIS ? Math.max(0.0005, TRIS / tris0) : 1;

const cli = resolve(aqui, '../node_modules/@gltf-transform/cli/bin/cli.js');
execFileSync(process.execPath, [cli, 'optimize', entrada, destino,
  '--compress', 'meshopt',
  '--texture-compress', 'webp', '--texture-size', TEXTURA,
  '--simplify', razao < 1 ? 'true' : 'false', '--simplify-ratio', String(razao), '--simplify-error', ERRO,
  '--join', 'true', '--flatten', 'true', '--weld', 'true',
], { stdio: 'inherit' });

const kb = f => (statSync(f).size / 1024).toFixed(0);
console.log(`\n✔ ${usam.map(p => p.nome).join(' · ')}`);
console.log(`  ${kb(entrada)} kB → ${kb(destino)} kB · ${tris0} → ${await triangulos(destino)} triângulos`);
console.log(`  gravado em src/gemeo3d/modelos/glb/${id}.glb — recarregue o site para ver.`);
if (statSync(destino).size > 1.5 * 1024 * 1024) console.log('  ⚠ ainda acima de 1,5 MB: tente --triangulos 8000');
