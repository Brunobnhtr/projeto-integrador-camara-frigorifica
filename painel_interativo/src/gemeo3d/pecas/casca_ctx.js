/* Contexto da "casca" (pecas/casca.jsx): true quando um GLB está desenhando
   o corpo da peça e o construtor procedural deve desenhar só as partes vivas. */
import { createContext, useContext } from 'react';

export const CascaCtx = createContext(false);
export const useCasca = () => useContext(CascaCtx);
