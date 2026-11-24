/* A câmara inteira: toda instância da BOM única + defletor do plenum +
   tubulação + os 50 produtos. */

import { CAMARA_BOM } from '../dados/camara_bom.js';
import { Peca } from '../pecas/Peca.jsx';
import { Defletor } from '../pecas/construtores/estrutura.jsx';
import { LinhasFrigorificas } from './LinhasFrigorificas.jsx';
import { DutsInstanciados } from './DutsInstanciados.jsx';

export function Camara3D() {
  return (
    <group>
      {CAMARA_BOM.map(l => <Peca key={l.inst} linha={l} />)}
      <Defletor />
      <LinhasFrigorificas />
      <DutsInstanciados />
    </group>
  );
}
