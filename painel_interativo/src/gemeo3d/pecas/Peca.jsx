/* Uma instância da BOM na cena: posiciona, rotaciona, liga clique/hover e
   decide QUEM desenha a peça.

   Ordem de resolução:
     1. existe GLB do fabricante no índice → carrega; enquanto carrega, e se
        o arquivo falhar, aparece o procedural (Suspense + barreira);
     2. senão → construtor procedural do registro. */

import { Component, Suspense, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { Select } from '@react-three/postprocessing';
import { PECAS } from '../dados/catalogo/index.js';
import { REGISTRO, SEM_HOVER } from './registro.js';
import { URL_GLB } from '../modelos/indice.js';
import { useLoja } from '../estado/loja.js';
import { registrarObjeto } from './registroCena.js';
import { acaoDoOperador, manobrarDisjuntor } from '../estado/narrador.js';
import { emOperacao } from '../estado/modos.js';
import { operar } from '../lib/operacao.js';

const GRAU = Math.PI / 180;

class BarreiraGlb extends Component {
  state = { erro: false };
  static getDerivedStateFromError() { return { erro: true }; }
  componentDidCatch(e) { console.warn('[gemeo3d] GLB falhou, usando o procedural:', e?.message); }
  render() { return this.state.erro ? this.props.reserva : this.props.children; }
}

function ModeloGlb({ url, origem = [0, 0, 0], rot = [0, 0, 0] }) {
  const { scene } = useGLTF(url);
  const copia = useMemo(() => scene.clone(true), [scene]);
  return <primitive object={copia} position={origem} rotation={rot.map(g => g * GRAU)} />;
}

/* Duplo clique = manobrar a peça como o operador faria. */
const MANOBRAVEIS = /^(QG|DR|QF\d|DR-P\d|FQ-\d|DP-\d\d)$/;
function duploClique(inst) {
  const s = useLoja.getState();
  const f = s.foto;
  if (!f) return false;
  if (inst === 'PORTA') { s.acao('porta', !f.portaAberta); return true; }
  if (inst === 'GP' || inst === 'GQ') { s.alternarCamada('portaPainel'); return true; }
  if (inst === 'Q0-M' || inst === 'Q0') {
    acaoDoOperador(f.painel.Q0 ? 'desligarPainel' : 'ligarPainel');
    return true;
  }
  if (inst === 'S1') { acaoDoOperador('ligarComando'); return true; }
  if (inst === 'S2') { acaoDoOperador('desligarComando'); return true; }
  if (inst === 'SE') { if (f.emergencia) s.acao('destravarEmergencia'); else acaoDoOperador('socarEmergencia'); return true; }
  if (MANOBRAVEIS.test(inst)) { manobrarDisjuntor(inst); return true; }
  return false;
}

export function Peca({ linha }) {
  const p = PECAS[linha.peca];
  const Procedural = REGISTRO[p?.builder];
  const inst = linha.inst;
  const sel = useLoja(s => (s.selecionado?.tipo === 'peca' && s.selecionado.inst === inst)
    || (s.narracao.ativa && s.narracao.foco === inst));
  const hov = useLoja(s => s.hover?.tipo === 'peca' && s.hover.inst === inst);
  if (!Procedural) return null;

  const semHover = SEM_HOVER.has(p.builder);
  const rot = (linha.rot ?? [0, 0, 0]).map(g => g * GRAU);
  const urlGlb = p.modelo?.glb ? URL_GLB[p.modelo.glb] : null;
  const procedural = <Procedural peca={p} linha={linha} />;

  const loja = useLoja.getState;
  return (
    <group
      ref={o => registrarObjeto(inst, o)}
      position={linha.pos}
      rotation={rot}
      onPointerOver={semHover ? undefined : e => { e.stopPropagation(); loja().passarPor({ tipo: 'peca', inst }); }}
      onPointerOut={semHover ? undefined : () => loja().passarPor(null)}
      onClick={e => {
        e.stopPropagation();
        // simulação · operação: o clique opera a peça (como na vida real), não seleciona
        if (emOperacao()) { operar({ tipo: 'peca', inst }, loja()); return; }
        loja().selecionar({ tipo: 'peca', inst });
      }}
      onDoubleClick={e => { if (!emOperacao() && duploClique(inst)) e.stopPropagation(); }}
    >
      <Select enabled={sel || (hov && !semHover)}>
        {urlGlb ? (
          <Suspense fallback={procedural}>
            <BarreiraGlb reserva={procedural}>
              <ModeloGlb url={urlGlb} origem={p.modelo.origemGlb} rot={p.modelo.rotGlb} />
            </BarreiraGlb>
          </Suspense>
        ) : procedural}
      </Select>
    </group>
  );
}
