/* Modo 'simulacao': o painel de quem opera a cabine. Cada chave faz a
   manobra direto no simulador; no 3D, dois cliques num disjuntor, botão ou
   na chave geral fazem a mesma manobra com a mão do operador, e a IHM
   aceita toque. */

import { useLoja } from '../estado/loja.js';
import { acaoDoOperador } from '../estado/narrador.js';
import { partidaRapida, todasAsPosicoes } from '../estado/modos.js';
import { PRESETS } from '../cena/presets.js';
import { RECEITAS, LIMITES_AJUSTE, AJUSTES_DA_RECEITA, montarReceita } from '../sim/receitas.js';
import { proximoAjuste, valorDoAjuste } from '../ihm/tela.js';
import { cartao, titulo, botao } from './estilos.js';

const VERDE = '#2f9e44';
const VERMELHO = '#c92a2a';

const ENTRADA = [['Q0', 'Chave geral'], ['QG', 'Disjuntor geral'], ['DR', 'DR 30 mA']];
const CIRCUITOS = [['QF1', 'Compressor'], ['QF2', 'Resistência'], ['QF3', 'Ventilador'], ['QF4', 'Fontes'], ['QF5', 'Q. medição']];
const MEDICAO = [['DR-P1', 'DR prat. 1–2'], ['DR-P2', 'DR prat. 3–5'], ...[1, 2, 3, 4, 5].map(p => [`FQ-${p}`, `Prateleira ${p}`])];
const VELOCIDADES = [1, 10, 60, 120, 600];
const FALHAS = [
  ['ssrEmCurto', 'SSR em curto (aquece sem parar)'],
  ['ventiladorParado', 'Ventilador travado'],
  ['condensadorSujo', 'Condensador sujo'],
];
const CAMADAS = [
  ['corte', 'Corte (tira parede e teto)'],
  ['portaPainel', 'Portas dos quadros abertas'],
  ['casaMaquinasAberta', 'Casa de máquinas aberta'],
  ['fiacao', 'Fiação'],
  ['rotulos', 'Etiquetas'],
];

function Secao({ nome, children, aberta = true, dobravel = false }) {
  if (dobravel) {
    return (
      <details open={aberta} style={{ borderTop: '1px solid #e9ecef', padding: '8px 0 2px' }}>
        <summary style={{ ...titulo, cursor: 'pointer', margin: 0 }}>{nome}</summary>
        <div style={{ marginTop: 6 }}>{children}</div>
      </details>
    );
  }
  return <div style={{ borderTop: '1px solid #e9ecef', padding: '8px 0 4px' }}><div style={titulo}>{nome}</div>{children}</div>;
}

/* chave liga/desliga de um disjuntor */
function Chave({ inst, nome }) {
  const ligado = useLoja(s => !!s.foto?.painel?.[inst]);
  const acao = useLoja(s => s.acao);
  return (
    <button onClick={() => acao('alternarDisjuntor', inst)} title={`${inst}: ${ligado ? 'ligado' : 'desligado'}`}
      style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 7px', borderRadius: 6, cursor: 'pointer', fontSize: 11.5,
        border: `1px solid ${ligado ? VERDE : '#c5ced8'}`, background: ligado ? '#ebfbee' : '#fff', color: '#1f2933', textAlign: 'left' }}>
      <span style={{ width: 22, height: 12, borderRadius: 6, background: ligado ? VERDE : '#adb5bd', position: 'relative', flexShrink: 0 }}>
        <span style={{ position: 'absolute', top: 1, left: ligado ? 11 : 1, width: 10, height: 10, borderRadius: 5, background: '#fff', transition: 'left .15s' }} />
      </span>
      <span><b>{inst}</b> <span style={{ color: '#5c6b7a' }}>{nome}</span></span>
    </button>
  );
}

const grade = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 };

export function PainelOperacao() {
  const foto = useLoja(s => s.foto);
  const acao = useLoja(s => s.acao);
  const velocidade = useLoja(s => s.velocidade);
  const camadas = useLoja(s => s.camadas);
  const maoLigada = useLoja(s => s.maoLigada);
  const { irPara, alternarCamada, definirVelocidade } = useLoja.getState();
  if (!foto) return null;
  const rodando = foto.estado === 'RODANDO';
  const nDp = foto.dp.filter(Boolean).length;
  const podeLiga = foto.boot.arduino && !foto.emergencia && !foto.km0;
  const podeIniciar = foto.estado === 'AGUARDA_START' && foto.km0;
  const apagado = off => (off ? { opacity: 0.45, cursor: 'not-allowed' } : null);
  const situacao = !foto.energizado ? 'Painel sem energia: ligue QG e Q0, depois os circuitos.'
    : !foto.boot.arduino ? 'Arduino carregando…' : !foto.boot.esp ? 'ESP32 conectando…'
      : foto.emergencia ? 'Emergência acionada: destrave para continuar.'
        : !foto.km0 ? 'Aperte LIGA (S1) para liberar as bobinas.' : rodando ? `Ensaio rodando · ${foto.receita.etapa}` : 'Pronto: escolha a receita e INICIAR.';

  return (
    <div style={{ ...cartao, width: 300, boxSizing: 'border-box', maxHeight: '100%', overflowY: 'auto', paddingTop: 8 }}>
      <div style={titulo}>✏️ Edição · chaves, falhas e câmera</div>
      <div style={{ fontSize: 12, fontWeight: 600, color: foto.emergencia ? VERMELHO : '#1d3557', background: '#f1f3f5', borderRadius: 6, padding: '6px 8px', marginBottom: 6 }}>
        {situacao}
      </div>
      <div style={{ display: 'flex', gap: 4, marginBottom: 6 }}>
        <button onClick={() => acao('prepararPartida')} style={{ ...botao(false), flex: 1, fontSize: 11.5 }} title="Tudo desligado, como na primeira partida">⟲ Tudo desligado</button>
        <button onClick={partidaRapida} style={{ ...botao(false, VERDE), flex: 1, fontSize: 11.5 }} title="Liga todos os disjuntores de uma vez">⚡ Partida rápida</button>
      </div>

      <Secao nome="1 · Entrada e circuitos do painel">
        <div style={grade}>{ENTRADA.map(([i, n]) => <Chave key={i} inst={i} nome={n} />)}</div>
        <div style={{ ...grade, marginTop: 4 }}>{CIRCUITOS.map(([i, n]) => <Chave key={i} inst={i} nome={n} />)}</div>
      </Secao>

      <Secao nome="2 · Quadro de medição">
        <div style={grade}>{MEDICAO.map(([i, n]) => <Chave key={i} inst={i} nome={n} />)}</div>
        <div style={{ display: 'flex', gap: 4, marginTop: 5, alignItems: 'center' }}>
          <span style={{ fontSize: 11.5, color: '#5c6b7a', flex: 1 }}>Posições: <b style={{ color: '#1f2933' }}>{nDp} de 50</b> ligadas</span>
          <button onClick={() => todasAsPosicoes(true)} style={{ ...botao(false, VERDE), fontSize: 11 }}>Ligar as 50</button>
          <button onClick={() => todasAsPosicoes(false)} style={{ ...botao(false), fontSize: 11 }}>Desligar</button>
        </div>
      </Secao>

      <Secao nome="3 · Comando (porta do painel)">
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          <button onClick={() => acaoDoOperador('ligarComando')} disabled={!podeLiga}
            style={{ ...botao(true, VERDE), ...apagado(!podeLiga) }}>LIGA (S1)</button>
          <button onClick={() => acaoDoOperador('desligarComando')} disabled={!foto.km0}
            style={{ ...botao(false, VERMELHO), ...apagado(!foto.km0) }}>DESLIGA (S2)</button>
          {foto.emergencia
            ? <button onClick={() => acao('destravarEmergencia')} style={{ ...botao(true, VERMELHO) }}>Destravar emergência</button>
            : <button onClick={() => acaoDoOperador('socarEmergencia')} style={{ ...botao(false, VERMELHO), fontWeight: 700 }}>⛔ Emergência</button>}
        </div>
      </Secao>

      <Secao nome="4 · Ensaio">
        <select value={foto.receita.id} disabled={rodando} onChange={e => acao('definirReceita', e.target.value)}
          style={{ width: '100%', marginBottom: 5, padding: 4, fontSize: 12 }}>
          {Object.keys(RECEITAS).map(id => <option key={id} value={id}>{montarReceita(id, foto.ajuste).nome}</option>)}
        </select>
        {(AJUSTES_DA_RECEITA[foto.receita.id] ?? []).map(campo => {
          const L = LIMITES_AJUSTE[campo];
          const v = valorDoAjuste(foto, campo);
          const mudar = s => acao('ajustar', campo, proximoAjuste(foto, campo, s));
          return (
            <div key={campo} style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 3, fontSize: 11.5 }}>
              <span style={{ flex: 1, color: '#5c6b7a' }}>{L.nome}</span>
              <button onClick={() => mudar('-')} disabled={rodando || v <= L.min} style={{ ...botao(false), padding: '1px 8px', ...apagado(rodando || v <= L.min) }}>−</button>
              <b style={{ width: 58, textAlign: 'center' }}>{campo === 'ciclos' ? `${v}×` : `${String(v).replace('-', '−')} ${L.un}`}</b>
              <button onClick={() => mudar('+')} disabled={rodando || v >= L.max} style={{ ...botao(false), padding: '1px 8px', ...apagado(rodando || v >= L.max) }}>+</button>
            </div>
          );
        })}
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          <button onClick={() => acaoDoOperador('iniciar')} disabled={!podeIniciar} style={{ ...botao(true, VERDE), ...apagado(!podeIniciar) }}>▶ Iniciar</button>
          <button onClick={() => acao('parar')} disabled={!rodando} style={{ ...botao(false), ...apagado(!rodando) }}>■ Parar</button>
          <button onClick={() => acao('porta', !foto.portaAberta)} style={botao(foto.portaAberta, '#e67700')}>
            {foto.portaAberta ? 'Fechar a câmara' : 'Abrir a câmara'}
          </button>
        </div>
        <button onClick={() => irPara('telaIhm')} style={{ ...botao(false), width: '100%', marginTop: 5 }}>
          👆 Operar pela IHM (tocar na tela 3D)
        </button>
        <div style={{ display: 'flex', gap: 3, marginTop: 6, alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ fontSize: 11, color: '#5c6b7a', marginRight: 2 }}>Tempo</span>
          {VELOCIDADES.map(v => (
            <button key={v} onClick={() => definirVelocidade(v)} style={{ ...botao(velocidade === v), padding: '3px 6px', fontSize: 11 }}>×{v}</button>
          ))}
        </div>
      </Secao>

      <Secao nome="Falhas para testar" dobravel aberta={false}>
        {FALHAS.map(([id, nome]) => (
          <label key={id} style={{ display: 'flex', gap: 6, alignItems: 'center', cursor: 'pointer', margin: '3px 0' }}>
            <input type="checkbox" checked={!!foto.falhas[id]} onChange={e => acao('injetarFalha', id, e.target.checked)} /> {nome}
          </label>
        ))}
        <button onClick={() => acao('definirDisjuntor', 'DP-23', false)} disabled={!foto.dp[22]}
          style={{ ...botao(false, VERMELHO), width: '100%', marginTop: 4, ...apagado(!foto.dp[22]) }}>
          Curto no produto 23 (o DP-23 desarma)
        </button>
        <div style={{ display: 'flex', gap: 4, marginTop: 5, flexWrap: 'wrap' }}>
          <button onClick={() => acao('rearmarAlta')} disabled={!foto.compressor.ap} style={{ ...botao(false), ...apagado(!foto.compressor.ap) }}>Rearmar pressostato</button>
          <button onClick={() => acao('rearmarLimitador')} disabled={!foto.limitadorAtuou} style={{ ...botao(false), ...apagado(!foto.limitadorAtuou) }}>Rearmar limitador</button>
        </div>
      </Secao>

      <Secao nome="Câmera e camadas" dobravel aberta={false}>
        <div style={grade}>
          {Object.entries(PRESETS).map(([id, p]) => (
            <button key={id} onClick={() => irPara(id)} style={{ ...botao(false), fontSize: 11 }}>{p.nome}</button>
          ))}
        </div>
        {CAMADAS.map(([k, nome]) => (
          <label key={k} style={{ display: 'flex', gap: 6, alignItems: 'center', cursor: 'pointer', margin: '3px 0' }}>
            <input type="checkbox" checked={!!camadas[k]} onChange={() => alternarCamada(k)} /> {nome}
          </label>
        ))}
        <label style={{ display: 'flex', gap: 6, alignItems: 'center', cursor: 'pointer', margin: '3px 0' }}>
          <input type="checkbox" checked={maoLigada} onChange={e => useLoja.setState({ maoLigada: e.target.checked })} /> Mão do operador no 3D
        </label>
      </Secao>

      <div style={{ fontSize: 10.5, color: '#868e96', borderTop: '1px solid #e9ecef', paddingTop: 6, lineHeight: 1.45 }}>
        No 3D: <b>dois cliques</b> num disjuntor, na chave geral ou num botão da porta fazem a manobra. Clique numa peça para ver a ficha.
        Girar: botão esquerdo · arrastar: direito · zoom: rodinha.
      </div>
    </div>
  );
}
