/* Chave de um texto falado (FNV-1a, 8 hex): é o nome do arquivo de áudio
   pré-gerado em public/narracao/<chave>.wav (ou .mp3). JS puro. */
export function chaveDaFala(texto) {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}
