/* Entrada do gêmeo digital 3D.

   A página abre na tela de escolha (ui/TelaInicial.jsx) e cada modo mostra
   só o que usa (estado/modos.js):
     'videos'    — os vídeos de apresentação (painel à esquerda)
     'passo'     — a energização peça por peça, cena a cena ou por ato
     'simulacao' — operação à esquerda, dashboard do ESP32 à direita e a
                   ficha da peça clicada no meio

   No modo cinema (vídeo tocando) os painéis somem e fica só a cena, com a
   TelaCinema por cima. */

import { lazy, Suspense, useMemo } from 'react';
import { useDriverSimulacao } from './estado/simulacao.js';
import { useLoja } from './estado/loja.js';
import { voltarAoInicio, definirSimModo } from './estado/modos.js';
import { DicaOperacao, GuiaPartida } from './ui/Operacao.jsx';
import { PainelFicha } from './ui/Fichas.jsx';
import { CartaoVideo, PainelVideos, PainelPasso } from './ui/VideoNarrado.jsx';
import { TelaCinema } from './ui/TelaCinema.jsx';
import { TelaInicial } from './ui/TelaInicial.jsx';
import { PainelOperacao } from './ui/PainelOperacao.jsx';
import { Dashboard } from './ui/Dashboard.jsx';

const Cena = lazy(() => import('./cena/Cena.jsx'));

function temWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}

const camada = { position: 'absolute', pointerEvents: 'none', display: 'flex' };
// o cartão fica com a altura do conteúdo (e rola se passar da tela)
const filho = { pointerEvents: 'auto', maxHeight: '100%', display: 'flex', alignItems: 'flex-start' };

const NOME_MODO = { videos: '🎬 Vídeos de apresentação', passo: '🧩 Passo a passo dos componentes', simulacao: '🕹️ Simulação real' };

/* simulação: operar (vida real) ou editar (painel de chaves, falhas, fichas) */
function ChaveSimModo() {
  const simModo = useLoja(s => s.simModo);
  const item = (id, nome) => (
    <button onClick={() => definirSimModo(id)} style={{ border: 'none', borderRadius: 999, padding: '5px 12px', cursor: 'pointer',
      fontSize: 12, fontWeight: 700, background: simModo === id ? '#51cf66' : 'transparent', color: simModo === id ? '#0b1520' : '#cfd8e3' }}>
      {nome}
    </button>
  );
  return (
    <span style={{ display: 'flex', background: 'rgba(255,255,255,.1)', borderRadius: 999, padding: 2 }}>
      {item('operar', '▶ Operação')}{item('editar', '✏️ Edição')}
    </span>
  );
}

/* a faixa do modo, em cima: qual modo está aberto e o caminho de volta */
function BarraDoModo({ modo }) {
  return (
    <div style={{ ...camada, top: 10, left: 0, right: 0, justifyContent: 'center' }}>
      <div style={{ ...filho, alignItems: 'center', gap: 10, background: 'rgba(16,30,48,.9)', color: '#e7f5ff', borderRadius: 999,
        padding: '5px 6px 5px 14px', fontSize: 13, fontWeight: 700, boxShadow: '0 6px 20px rgba(0,0,0,.25)' }}>
        {NOME_MODO[modo]}
        {modo === 'simulacao' && <ChaveSimModo />}
        <button onClick={voltarAoInicio} style={{ border: 'none', borderRadius: 999, padding: '5px 12px', cursor: 'pointer',
          background: 'rgba(255,255,255,.14)', color: '#fff', fontSize: 12, fontWeight: 600 }}>← Trocar de modo</button>
      </div>
    </div>
  );
}

export default function VistaGemeo3D() {
  const webgl = useMemo(() => temWebGL(), []);
  const cinema = useLoja(s => s.cinema.ativo);
  const modo = useLoja(s => s.modo);
  const selecionado = useLoja(s => !!s.selecionado);
  const simModo = useLoja(s => s.simModo);
  useDriverSimulacao();

  if (!webgl) {
    return (
      <div style={{ padding: 24 }}>
        <h3>Este navegador está sem WebGL.</h3>
        <p>Ative a aceleração por hardware (Chrome: Configurações → Sistema) ou use outro navegador.</p>
      </div>
    );
  }

  let paineis = null;
  if (!cinema && modo === 'simulacao') {
    const operar = simModo === 'operar';
    paineis = (
      <>
        <div style={{ ...camada, top: 58, left: 10, bottom: 10 }}><div style={filho}>{operar ? <GuiaPartida /> : <PainelOperacao />}</div></div>
        <div style={{ ...camada, top: 58, right: 10, bottom: 10 }}><div style={filho}><Dashboard /></div></div>
        {!operar && selecionado && <div style={{ ...camada, top: 58, right: 400, bottom: 10 }}><div style={filho}><PainelFicha /></div></div>}
        {operar && <DicaOperacao />}
      </>
    );
  } else if (!cinema && (modo === 'videos' || modo === 'passo')) {
    paineis = (
      <>
        <div style={{ ...camada, top: 58, left: 10, bottom: 10 }}><div style={filho}>{modo === 'videos' ? <PainelVideos /> : <PainelPasso />}</div></div>
        <div style={{ ...camada, left: 0, right: 0, bottom: 12, justifyContent: 'center' }}><div style={filho}><CartaoVideo /></div></div>
      </>
    );
  }

  return (
    <div id="gemeo3d-raiz" style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: cinema ? '#000' : '#dfe5ec' }}>
      <Suspense fallback={<p style={{ padding: 24 }}>Carregando o modelo 3D…</p>}>
        <Cena />
      </Suspense>
      {cinema && <TelaCinema />}
      {!cinema && modo && <BarraDoModo modo={modo} />}
      {paineis}
      {!modo && !cinema && <TelaInicial />}
    </div>
  );
}
