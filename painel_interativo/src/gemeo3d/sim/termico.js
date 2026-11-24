/* Modelo térmico da câmara: três massas.

     ar      — o ar da cavidade (capacidade pequena: responde rápido)
     carga   — rack, chapa interna de inox e o corpo dos produtos (grande)
     evap    — a massa do evaporador (cobre + alumínio)

   Os produtos sob ensaio têm o próprio modelo (sim/duts.js); aqui entra só
   o calor que eles liberam. */

import { CAMARA } from '../dados/camara.js';

const c = CAMARA.cavidade;
const areaInterna = 2 * ((c.x1 - c.x0) * (c.y1 - c.y0) + (c.x1 - c.x0) * (c.z1 - c.z0)
  + (c.y1 - c.y0) * (c.z1 - c.z0)) / 1e6;   // m²

const iso = CAMARA.isolamento;
const U_PAREDE = 1 / (1 / 8 + (iso.espessura / 1000) / iso.k + 1 / 10);   // W/m²K

export const TERMICO = {
  C_AR: 4000,            // J/K — ar + deflectores leves
  C_CARGA: 40000,        // J/K — rack, chapa interna, corpo dos produtos
  C_EVAP: 2500,          // J/K
  // UA das paredes + porta com visor + pontes térmicas (≈ +100 % sobre a parede)
  UA_PAREDE: U_PAREDE * areaInterna * 2.0,
  UA_PORTA_ABERTA: 60,   // W/K extra com a porta aberta
  H_AR_CARGA: { ventilado: 30, parado: 6 },   // W/K
  UA_EVAP: { ventilado: 90, parado: 10 },     // W/K
  P_VENT: 80,            // W — o motor EC fica no fluxo: o calor vai para o ar
  P_LUZ: 12,             // W
  // vazão de ar pela resistência → elevação de temperatura na saída dela
  MCP_AR: 230,           // W/K  (≈ 700 m³/h)
  AREA_INTERNA: areaInterna,
  U_PAREDE,
};

/* Um passo do térmico. q = fluxos externos já calculados:
     qAquec (W no ar), qFrioEvap (W retirados do evaporador pelo compressor),
     qDuts (W liberados pelos produtos na carga), ventilado, portaAberta, luz. */
export function passoTermico(T, q, tAmb, dt) {
  const k = TERMICO;
  const vent = q.ventilado ? 'ventilado' : 'parado';
  const ua = k.UA_PAREDE + (q.portaAberta ? k.UA_PORTA_ABERTA : 0);

  const qParede = ua * (tAmb - T.ar);
  const qCarga = k.H_AR_CARGA[vent] * (T.carga - T.ar);
  const qEvap = k.UA_EVAP[vent] * (T.ar - T.evap);           // ar → evaporador
  const qInterno = q.qAquec + (q.ventilado ? k.P_VENT : 0) + (q.luz ? k.P_LUZ : 0);

  const dAr = (qParede + qCarga - qEvap + qInterno) / k.C_AR;
  const dCarga = (-qCarga + q.qDuts) / k.C_CARGA;
  const dEvap = (qEvap - q.qFrioEvap) / k.C_EVAP;

  T.ar += dAr * dt;
  T.carga += dCarga * dt;
  T.evap += dEvap * dt;
  return { qEvapDoAr: qEvap, qParede };
}

/* Elevação do ar ao passar pela resistência (o que o TT-LIM enxerga). */
export function deltaResistencia(qAquec, ventilado) {
  return qAquec / (ventilado ? TERMICO.MCP_AR : TERMICO.MCP_AR * 0.12);
}
