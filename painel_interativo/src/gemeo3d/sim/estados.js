/* Estados da máquina e modos térmicos do simulador. */

export const ESTADO = {
  DESLIGADO: 'DESLIGADO',
  BOOT: 'BOOT',
  AGUARDA_START: 'AGUARDA_START',
  RODANDO: 'RODANDO',
  EMERGENCIA: 'EMERGENCIA',
  FALHA: 'FALHA',
};

export const MODO = {
  PARADO: 'PARADO',
  RESFRIAMENTO: 'RESFRIAMENTO',
  AQUECIMENTO: 'AQUECIMENTO',
  DEGELO: 'DEGELO',
};
