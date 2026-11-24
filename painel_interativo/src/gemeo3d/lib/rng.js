/* Gerador pseudoaleatório com semente (mulberry32).

   Tudo que é "aleatório" no gêmeo digital — embaralhar os produtos no rack,
   ruído de medição, números de série — sai daqui com semente fixa. Assim a
   mesma semente sempre dá o mesmo resultado, e o validador consegue cobrar
   "o ciclo termina com 48 aprovados e 2 falhos". */

export function criarRng(semente = 2026) {
  let a = semente >>> 0;
  const rng = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // normal padrão (Box–Muller)
  rng.normal = () => {
    const u = Math.max(rng(), 1e-12), v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  return rng;
}

/* Embaralha uma cópia do array (Fisher–Yates) com o rng dado. */
export function embaralhar(lista, rng) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
