/* Os três modos da página (ui/TelaInicial.jsx):

     'videos'    — os vídeos de apresentação, prontos para tocar
     'passo'     — a energização peça por peça, uma cena de cada vez
     'simulacao' — o usuário opera a cabine (disjuntores, botões, IHM) com
                   o visual da energia ligado e o dashboard do ESP32 ao vivo

   Trocar de modo para o vídeo ou a narração que estiver tocando. */

import { useLoja } from './loja.js';
import { pararVideo } from './motorCenas.js';
import { encerrar } from './narrador.js';

const loja = () => useLoja.getState();

function limpar() {
  if (loja().narracao.ativa) encerrar(false);
  pararVideo();
  useLoja.setState({ destaque: null, selecionado: null, hover: null });
}

export function entrarModo(modo) {
  limpar();
  if (modo === 'simulacao') {
    // a cabine começa desligada: quem liga é o usuário
    loja().acao('prepararPartida');
    useLoja.setState(s => ({
      modo, simModo: 'operar', modoNarrado: false, energiaVisual: true, velocidade: 1,
      camadas: { ...s.camadas, rotulos: false },
    }));
    loja().irPara('geral');
    return;
  }
  useLoja.setState({ modo, modoNarrado: false, energiaVisual: false, velocidade: 60 });
  loja().irPara('geral');
}

export function voltarAoInicio() {
  limpar();
  useLoja.setState({ modo: null, energiaVisual: false, velocidade: 60 });
  loja().irPara('geral');
}

/* Simulação no modo operação: o clique nas peças opera em vez de selecionar. */
export const emOperacao = () => {
  const s = loja();
  return s.modo === 'simulacao' && s.simModo === 'operar' && !s.video.ativo;
};

export function definirSimModo(simModo) {
  useLoja.setState({ simModo, selecionado: null, hover: null });
}

/* Simulação: "partida rápida" — tudo ligado de uma vez, pronto para o LIGA. */
export function partidaRapida() {
  const { acao } = loja();
  for (const q of ['QG', 'Q0', 'QF1', 'QF2', 'QF3', 'QF4', 'QF5', 'FQ-1', 'FQ-2', 'FQ-3', 'FQ-4', 'FQ-5']) acao('definirDisjuntor', q, true);
  for (let i = 1; i <= 50; i++) acao('definirDisjuntor', `DP-${String(i).padStart(2, '0')}`, true);
}

/* Liga ou desliga os 50 disjuntores das posições. */
export function todasAsPosicoes(ligar) {
  for (let i = 1; i <= 50; i++) loja().acao('definirDisjuntor', `DP-${String(i).padStart(2, '0')}`, ligar);
}
