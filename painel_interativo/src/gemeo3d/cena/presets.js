/* Presets de câmera, em METROS (a cena converte mm → m com scale 0,001).
   pos = onde a câmera fica; alvo = para onde olha. `corte`, `porta` e
   `portaPainel` dizem o que o preset liga para enxergar o que promete.
   As vistas da câmara fecham a porta do painel: aberta, ela gira para a
   frente e tapa a câmara. */

export const PRESETS = {
  geral: { nome: 'Visão geral', pos: [3.9, 2.3, 4.4], alvo: [1.05, 0.9, 0], portaPainel: false },
  painel: { nome: 'Painel por dentro', pos: [1.36, 0.96, 2.35], alvo: [1.36, 0.94, 0.16], portaPainel: true },
  medicao: { nome: 'Quadro de medição (50 × PZEM)', pos: [2.16, 0.96, 2.35], alvo: [2.16, 0.94, 0.16], portaPainel: true },
  telaIhm: { nome: 'IHM de perto (tocar INICIAR)', pos: [1.33, 1.35, 0.8], alvo: [1.33, 1.34, 0.43], portaPainel: false },
  ihm: { nome: 'Porta do painel (IHM e comandos)', pos: [1.33, 1.28, 1.35], alvo: [1.33, 1.12, 0.43], portaPainel: false },
  rack: { nome: 'Rack dos 50 produtos', pos: [0.02, 0.98, 2.05], alvo: [0, 0.9, 0], porta: true, portaPainel: false },
  plenum: { nome: 'Plenum (evaporador e resistência)', pos: [0.95, 1.55, 0.45], alvo: [0, 1.15, -0.26], corte: true, portaPainel: false },
  casaMaquinas: { nome: 'Casa de máquinas', pos: [1.15, 0.55, 1.45], alvo: [0, 0.2, -0.05], portaPainel: false },
  tv: { nome: 'Dashboard na TV (ao vivo)', pos: [-1.17, 1.55, 2.50], alvo: [-2.06, 1.55, 0.49], portaPainel: false },
  interface: { nome: 'Caixa de interface', pos: [1.55, 1.25, 0.75], alvo: [0.68, 1.12, 0.09] },
};
