/* Driver da simulação: mesmo padrão do VistaSimulador antigo (ref +
   setInterval de 100 ms + multiplicador de velocidade), mas publica numa
   store zustand: a interface lê a foto a 4 Hz, a cena lê a mesma foto em
   useFrame sem re-render. */

import { useEffect, useRef } from 'react';
import { criarGemeo, passoGemeo, fotoGemeo, acoes } from '../sim/index.js';
import { useLoja } from './loja.js';

const TICK_MS = 100;
const PUBLICA_MS = 250;

export function useDriverSimulacao() {
  const simRef = useRef(null);

  useEffect(() => {
    const sim = criarGemeo();
    simRef.current = sim;
    const loja = useLoja.getState();
    loja.publicarFoto(fotoGemeo(sim));
    loja.registrarAcao((nome, ...args) => {
      const r = acoes[nome]?.(sim, ...args);
      useLoja.getState().publicarFoto(fotoGemeo(sim));
      return r;
    });

    let ultimaPublicacao = 0;
    const id = setInterval(() => {
      // partida (desligado/carregando) sempre em tempo real: ver a IHM acender
      const est = useLoja.getState().foto?.estado;
      const v = est === 'DESLIGADO' || est === 'BOOT' ? 1 : useLoja.getState().velocidade;
      passoGemeo(sim, (TICK_MS / 1000) * v);
      const agora = performance.now();
      if (agora - ultimaPublicacao >= PUBLICA_MS) {
        ultimaPublicacao = agora;
        useLoja.getState().publicarFoto(fotoGemeo(sim));
      }
    }, TICK_MS);
    return () => clearInterval(id);
  }, []);

  return simRef;
}
