/* Relógio de uma reprodução: temporizadores que pausam e cancelam juntos.

   - agendar(ms, fn): chama fn depois de ms de tempo ATIVO (pausa não conta).
     Devolve uma função que desarma.
   - esperar(ms): promessa que resolve depois de ms de tempo ativo. Se o
     relógio for cancelado, resolve na hora (quem espera confere o token e sai).
   - pausar() / retomar(): congela e retoma todos os temporizadores.
   - cancelar(): desarma tudo, para sempre.

   JS puro (roda no Node para os testes). */

const agora = () => (globalThis.performance?.now() ?? Date.now());

export function criarRelogio() {
  let pausado = false;
  let cancelado = false;
  const timers = new Set();
  let acumulado = 0;                 // ms ativos antes da última retomada
  let desde = agora();               // início do trecho ativo atual

  function armar(t) {
    t.inicio = agora();
    t.id = setTimeout(() => { timers.delete(t); t.fn(); }, Math.max(0, t.restante));
  }

  function agendar(ms, fn, espera = false) {
    if (cancelado) { if (espera) fn(); return () => {}; }
    const t = { restante: Math.max(0, ms), fn, espera };
    timers.add(t);
    if (!pausado) armar(t);
    return () => { clearTimeout(t.id); timers.delete(t); };
  }

  return {
    agendar: (ms, fn) => agendar(ms, fn, false),
    esperar: ms => new Promise(r => agendar(ms, r, true)),
    pausar() {
      if (pausado || cancelado) return;
      pausado = true;
      acumulado += agora() - desde;
      for (const t of timers) { clearTimeout(t.id); t.restante -= agora() - t.inicio; }
    },
    retomar() {
      if (!pausado || cancelado) return;
      pausado = false;
      desde = agora();
      for (const t of timers) armar(t);
    },
    /* ms de tempo ativo desde a criação (a pausa não conta) */
    tempoAtivo: () => acumulado + (pausado ? 0 : agora() - desde),
    cancelar() {
      if (cancelado) return;
      cancelado = true;
      const esperas = [...timers].filter(t => t.espera);
      for (const t of timers) clearTimeout(t.id);
      timers.clear();
      esperas.forEach(t => t.fn());
    },
    get pausado() { return pausado; },
    get cancelado() { return cancelado; },
  };
}
