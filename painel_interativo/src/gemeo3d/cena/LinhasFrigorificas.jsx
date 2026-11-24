/* Tubulação do circuito frigorífico (referencial da câmara, mm).

   Linha de líquido (cobre nu): reservatório → filtro secador → visor →
   solenoide → sobe pela parede traseira → válvula de expansão → evaporador.
   Linha de sucção (cobre com isolamento elastomérico preto): evaporador →
   desce pela traseira → compressor. Dreno: bandeja → casa de máquinas.

   Não é peça do catálogo (não tem preço próprio nem clique): é a ligação
   entre as peças. */

import { MAT } from '../pecas/materiais.js';
import { Tubo } from '../pecas/primitivas.jsx';

const LIQUIDO = [
  [[-160, 250, 90], [-40, 300, -120], [250, 120, -330], [330, 22, -340]],          // reservatório → base do filtro
  [[330, 198, -340], [330, 205, -340]],                                              // filtro → visor
  [[330, 295, -340], [300, 312, -340], [290, 325, -340]],                            // visor → solenoide
  [[370, 325, -340], [420, 420, -362], [425, 700, -300], [380, 1000, -270], [380, 1010, -265]], // sobe ao plenum
  [[440, 1010, -215], [445, 1080, -232], [430, 1140, -262]],                         // válvula → distribuidor
];

const SUCCAO = [[-420, 1150, -265], [-455, 1050, -300], [-455, 600, -340], [-440, 470, -372],
  [-300, 300, -300], [-60, 230, 40], [-30, 208, 70]];

const DRENO = [[300, 870, -265], [305, 640, -300], [300, 470, -385], [300, 80, -385], [220, 40, -385]];

export function LinhasFrigorificas() {
  return (
    <group>
      {LIQUIDO.map((pts, i) => <Tubo key={i} pontos={pts} raio={4.8} mat={MAT.cobre} />)}
      <Tubo pontos={SUCCAO} raio={13} mat={MAT.isolanteTubo} />
      <Tubo pontos={DRENO} raio={7} mat={MAT.vidroTubo} />
    </group>
  );
}
