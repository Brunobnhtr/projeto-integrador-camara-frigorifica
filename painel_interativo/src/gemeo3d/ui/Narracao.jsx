/* Cartão da narração, em cima da faixa de status: título, passo, o texto
   que está sendo falado e os controles (pausar, avançar, sair, voz). */

import { useLoja } from '../estado/loja.js';
import { pausar, avancar, encerrar } from '../estado/narrador.js';
import { cartao, botao, AZUL } from './estilos.js';

export function CartaoNarracao() {
  const n = useLoja(s => s.narracao);
  const voz = useLoja(s => s.vozLigada);
  if (!n.ativa) return null;
  const p = n.passos[n.indice];
  const total = n.passos.length;
  return (
    <div style={{ ...cartao, width: 'min(760px, calc(100vw - 640px))', minWidth: 360, padding: '10px 14px',
      borderLeft: `5px solid ${AZUL}`, boxShadow: '0 8px 28px rgba(29,53,87,0.25)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
        <span style={{ fontSize: 11, fontWeight: 800, color: '#fff', background: AZUL, borderRadius: 4, padding: '2px 7px' }}>
          SIMULAÇÃO NARRADA
        </span>
        <b style={{ color: AZUL, fontSize: 13 }}>{n.titulo}</b>
        <span style={{ marginLeft: 'auto', fontSize: 11.5, color: '#5c6b7a' }}>
          passo {n.indice + 1} de {total}{p?.foco ? ` · ${p.sub ?? p.foco}` : ''}
        </span>
      </div>
      <div style={{ height: 4, background: '#e9ecef', borderRadius: 2, marginBottom: 8 }}>
        <div style={{ height: 4, width: `${((n.indice + 1) / total) * 100}%`, background: AZUL, borderRadius: 2, transition: 'width .3s' }} />
      </div>
      <div style={{ fontSize: 15, lineHeight: 1.5, color: '#1f2933', minHeight: 46 }}>{p?.texto}</div>
      <div style={{ display: 'flex', gap: 6, marginTop: 8, alignItems: 'center' }}>
        {n.pausada
          ? <button style={botao(true, '#2f9e44')} onClick={() => pausar(false)}>▶ Continuar</button>
          : <button style={botao(false)} onClick={() => pausar(true)}>⏸ Pausar</button>}
        <button style={botao(false)} onClick={avancar}>⏭ Próximo passo</button>
        <button style={botao(false, '#c92a2a')} onClick={() => encerrar(true)} title="Termina e aplica o resultado no simulador">⏹ Encerrar</button>
        <label style={{ marginLeft: 'auto', fontSize: 12, display: 'flex', gap: 5, alignItems: 'center', cursor: 'pointer' }}>
          <input type="checkbox" checked={voz} onChange={e => useLoja.setState({ vozLigada: e.target.checked })} /> voz
        </label>
      </div>
    </div>
  );
}
