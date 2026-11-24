/* Geometria da câmara de ensaio.

   Convenção de coordenadas (vale para todo o gêmeo digital):
   - unidade: milímetro;
   - origem no piso, no centro do gabinete em X e em Z;
   - X para a direita de quem olha a porta, Y para cima, Z saindo pela porta.
   A cena converte para metro num único <group scale={0.001}>. */

export const CAMARA = {
  nome: 'Câmara de ensaio térmico CT-650',
  // cavidade útil (por dentro do inox)
  interna: { w: 1000, d: 650, h: 1000 },
  volumeL: 650,
  parede: 100,                 // poliuretano injetado entre chapas
  casaMaquinas: { h: 450 },
  externa: { w: 1200, d: 850, h: 1650 },

  cavidade: { x0: -500, x1: 500, y0: 550, y1: 1550, z0: -325, z1: 325 },
  // plenum traseiro: evaporador, resistência e ventilador ficam atrás do defletor
  plenum: { z0: -325, z1: -205 },
  defletor: { z: -205, espessura: 1.5 },

  // rack: 5 prateleiras × 2 fileiras × 5 colunas = 50 posições
  rack: {
    prateleiras: 5,
    fileiras: 2,
    colunas: 5,
    // face de cima de cada prateleira — passo de 150 mm deixa o produto mais
    // alto (98 mm) abaixo do ventilador e livre a faixa de insuflamento
    yTopo: [600, 750, 900, 1050, 1200],
    espessura: 4,
    x0: -490, x1: 490,
    z0: -195, z1: 315,
    colunasX: [-380, -190, 0, 190, 380],
    fileirasZ: [-70, 180],
    celula: { w: 190, d: 250, h: 146 },   // espaço livre por posição
  },

  porta: {
    dobradica: 'esquerda',
    espessura: 100,
    visor: { w: 560, h: 520, centroY: 1080 },   // vidro triplo aquecido
  },

  passaCabo: { diam: 100, y: 1050, z: -120 },     // na parede direita
  caixaInterface: { y: 1120, z: 90, w: 360, h: 300, p: 150 },  // externa, parede direita

  faixa: { min: -20, max: 85, unidade: '°C' },
  refrigerante: 'R290',
  isolamento: { material: 'Poliuretano injetado', espessura: 100, k: 0.025 },
};

/* Centro (x, y, z) da posição de ensaio [prateleira 0–4][fileira 0–1][coluna 0–4]
   — y é a face de cima da prateleira, onde o DUT apoia. */
export function centroPosicao(prateleira, fileira, coluna) {
  const r = CAMARA.rack;
  return [r.colunasX[coluna], r.yTopo[prateleira], r.fileirasZ[fileira]];
}
