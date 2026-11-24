/* Índice dos GLBs otimizados disponíveis: id do modelo → URL.

   Gerado pelo Vite em tempo de build a partir dos arquivos que EXISTEM em
   ./glb/ — não há manifesto para desatualizar nem 404 de sondagem. Hoje a
   pasta está vazia: tudo sai procedural. Quando o pipeline STEP → GLB
   (modelos_cad/README.md) gravar `sie-1214c.glb` aqui, a CPU passa a usar o
   modelo do fabricante sem mudar uma linha de código. */

const arquivos = import.meta.glob('./glb/*.glb', { query: '?url', import: 'default', eager: true });

export const URL_GLB = Object.fromEntries(
  Object.entries(arquivos).map(([caminho, url]) => [caminho.replace('./glb/', '').replace('.glb', ''), url]),
);
