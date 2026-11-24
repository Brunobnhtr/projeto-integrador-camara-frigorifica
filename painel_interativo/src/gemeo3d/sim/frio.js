/* Circuito frigorífico: unidade condensadora ¾ HP + evaporador.

   A capacidade do compressor cai quando a evaporação fica mais fria
   (pressão de sucção baixa = menos massa de refrigerante por ciclo). Curva
   linearizada da faixa de uso:

     Q(Tevap) = 1100 W + 32 W/K · (Tevap + 10 °C)   (≥ 0)

   Proteções que pertencem à máquina:
   - anticiclo curto: depois de desligar, o compressor fica 180 s sem poder
     religar (equaliza as pressões e poupa o motor);
   - pressostato de baixa (rearme automático): evaporador gelado demais;
   - pressostato de alta (rearme manual): condensador sujo / ventilador parado. */

export const FRIO = {
  Q_NOM: 1100,          // W a −10 °C de evaporação
  DQ_DT: 32,            // W/K
  P_ELETRICA: 650,      // W com o compressor rodando
  ANTICICLO_S: 180,
  T_BP_ARMA: -38,       // °C de evaporação (proxy da pressão de sucção)
  T_BP_REARMA: -30,
  T_AP_S: 120,          // s com o condensador sujo até a alta pressão atuar
};

export function capacidadeCompressor(tEvap, condensadorSujo) {
  // Envelope de catálogo: evaporação de −35 a −5 °C. Acima de −5 °C a curva
  // é congelada no teto — o motor não entrega mais que isso, e na vida real
  // a sucção quente demais é limitada pela própria válvula de expansão.
  const te = Math.min(tEvap, -5);
  const q = Math.max(0, FRIO.Q_NOM + FRIO.DQ_DT * (te + 10));
  return condensadorSujo ? q * 0.5 : q;
}

export function novoFrio() {
  return {
    ligado: false,
    pedido: false,
    liberaEm: 0,       // instante (s) a partir do qual pode religar
    bp: false,         // pressostato de baixa aberto
    ap: false,         // pressostato de alta aberto (travado até rearme)
    tSujo: 0,
    horasLigado: 0,
  };
}

/* Aplica o pedido do controle respeitando as proteções da máquina.
   Devolve o calor retirado do evaporador neste passo. */
export function passoFrio(f, pedido, tEvap, t, dt, falhas) {
  f.pedido = pedido;

  // pressostato de baixa — rearme automático
  if (f.ligado && tEvap < FRIO.T_BP_ARMA) f.bp = true;
  if (f.bp && tEvap > FRIO.T_BP_REARMA) f.bp = false;

  // pressostato de alta — só atua com o condensador sujo; rearme manual
  if (f.ligado && falhas.condensadorSujo) {
    f.tSujo += dt;
    if (f.tSujo > FRIO.T_AP_S) f.ap = true;
  }

  const permitido = !f.bp && !f.ap;
  const quer = pedido && permitido;

  if (quer && !f.ligado && t >= f.liberaEm) f.ligado = true;
  if (!quer && f.ligado) {
    f.ligado = false;
    f.liberaEm = t + FRIO.ANTICICLO_S;
  }

  if (f.ligado) f.horasLigado += dt / 3600;
  return f.ligado ? capacidadeCompressor(tEvap, falhas.condensadorSujo) : 0;
}

export function rearmarAlta(f) {
  f.ap = false;
  f.tSujo = 0;
}
