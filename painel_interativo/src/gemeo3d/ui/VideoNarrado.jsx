/* Os modos de vídeo da página (estado/modos.js):
     'videos' — os vídeos de apresentação (o do protótipo, de 1 min 30 s, em destaque).
   E o cartão de reprodução, quando o modo cinema está desligado. */

import { useLoja } from '../estado/loja.js';
import { tocarVideo, pararVideo, pausarVideo, reiniciarVideo, proximaCena } from '../estado/motorCenas.js';
import { SEQUENCIAS as SEQ_PRINCIPAL, duracaoEstimada } from '../lib/cenas/roteiro.js';
import { SEQUENCIAS_ENERGIZACAO } from '../lib/cenas/roteiro_energizacao.js';
import { cartao, botao, titulo, AZUL } from './estilos.js';

const SEQUENCIAS = { ...SEQ_PRINCIPAL, ...SEQUENCIAS_ENERGIZACAO };

const minutos = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

const VERDE = '#2f9e44';
// só o vídeo da entrega: o protótipo em 1 min 30 s
const VIDEOS = [
  { id: 'prototipo', nome: 'O protótipo em 1 min 30 s', desc: 'A implementação inteira e o funcionamento, resumidos.', cor: VERDE },
];

function Opcoes() {
  const cinema = useLoja(s => s.cinema);
  const marcar = (k, nome, dica) => (
    <label title={dica} style={{ display: 'flex', gap: 6, alignItems: 'center', cursor: 'pointer', margin: '3px 0', fontSize: 12 }}>
      <input type="checkbox" checked={!!cinema[k]} onChange={e => useLoja.setState(s => ({ cinema: { ...s.cinema, [k]: e.target.checked } }))} /> {nome}
    </label>
  );
  return (
    <details style={{ marginTop: 10, borderTop: '1px solid #e9ecef', paddingTop: 8 }}>
      <summary style={{ ...titulo, cursor: 'pointer', margin: 0 }}>Opções</summary>
      {marcar('aoTocar', 'Tela cheia limpa (modo cinema)', 'Esconde os painéis enquanto o vídeo toca')}
      {marcar('legendas', 'Legendas da fala', 'O texto falado, frase por frase')}
      <div style={{ fontSize: 10.5, color: '#868e96', marginTop: 6 }}>Sem o MP3 da cena, a voz é a do navegador.</div>
    </details>
  );
}

function BotaoVideo({ id, nome, desc, cor = AZUL, passoAPasso = false }) {
  const tocando = useLoja(s => s.video.ativo && s.video.sequencia === id);
  const sq = SEQUENCIAS[id];
  return (
    <button onClick={() => (tocando ? pararVideo() : tocarVideo(id, { passoAPasso }))}
      style={{ ...botao(tocando, tocando ? '#c92a2a' : cor), width: '100%', marginTop: 6, padding: '9px 11px', display: 'block' }}>
      <div style={{ fontWeight: 700, fontSize: 13 }}>{tocando ? '⏹ Parar' : '▶'} {nome}</div>
      <div style={{ fontSize: 11, opacity: 0.8, marginTop: 2 }}>
        {desc ? `${desc} · ` : ''}{sq.cenas.length} cenas · ≈{minutos(duracaoEstimada(sq))}
      </div>
    </button>
  );
}

/* Modo 'videos': os três vídeos de apresentação. */
export function PainelVideos() {
  return (
    <div style={{ ...cartao, width: 300, boxSizing: 'border-box', maxHeight: '100%', overflowY: 'auto' }}>
      <div style={titulo}>🎬 Apresentação</div>
      {VIDEOS.map(v => <BotaoVideo key={v.id} {...v} />)}
      <Opcoes />
    </div>
  );
}


const FONTE = {
  mp3: ['MP3', '#2f9e44'],
  navegador: ['voz do navegador', '#e67700'],
  mudo: ['sem voz', '#868e96'],
  'mp3-bloqueado': ['MP3 bloqueado pelo navegador', '#c92a2a'],
};
const FASE = { silencio: '🔇 silêncio', fala: '🗣 fala', transicao: '🎥 câmera indo para a próxima', parado: '' };

/* Cartão de reprodução, embaixo, no lugar do cartão da narração das manobras. */
export function CartaoVideo() {
  const v = useLoja(s => s.video);
  if (!v.ativo) return null;
  const c = v.cena;
  const [fonte, cor] = FONTE[v.fonte] ?? ['…', '#adb5bd'];
  return (
    <div style={{ ...cartao, width: 'min(760px, calc(100vw - 640px))', minWidth: 360, padding: '10px 14px',
      borderLeft: `5px solid ${AZUL}`, boxShadow: '0 8px 28px rgba(29,53,87,0.25)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 11, fontWeight: 800, color: '#fff', background: AZUL, borderRadius: 4, padding: '2px 7px' }}>VÍDEO</span>
        <b style={{ color: AZUL, fontSize: 13 }}>{v.titulo}</b>
        <span style={{ fontSize: 11.5, color: '#5c6b7a' }}>{c ? `${c.id} · ${c.titulo}` : ''}</span>
        <span style={{ marginLeft: 'auto', fontSize: 11.5, color: '#5c6b7a' }}>cena {v.indice + 1} de {v.total}</span>
      </div>
      <div style={{ height: 4, background: '#e9ecef', borderRadius: 2, marginBottom: 8 }}>
        <div style={{ height: 4, width: `${((v.indice + 1) / v.total) * 100}%`, background: AZUL, borderRadius: 2, transition: 'width .3s' }} />
      </div>
      <div style={{ minHeight: 30, fontSize: 18, fontWeight: 700, color: '#1d3557', textAlign: 'center', fontFamily: 'ui-monospace, Consolas, monospace' }}>
        {v.legenda ?? ''}
      </div>
      <div style={{ fontSize: 13.5, lineHeight: 1.45, color: '#495057', marginTop: 4 }}>{c?.fala}</div>
      <div style={{ display: 'flex', gap: 6, marginTop: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        {v.aguardando && <button style={botao(true, '#2f9e44')} onClick={proximaCena}>Próxima cena ▶</button>}
        {v.pausado
          ? <button style={botao(true, '#2f9e44')} onClick={() => pausarVideo(false)}>▶ Continuar</button>
          : <button style={botao(false)} onClick={() => pausarVideo(true)}>⏸ Pausar</button>}
        <button style={botao(false)} onClick={reiniciarVideo}>⟲ Reiniciar</button>
        <button style={botao(false, '#c92a2a')} onClick={pararVideo}>⏹ Parar</button>
        <span style={{ marginLeft: 'auto', fontSize: 11.5, color: '#5c6b7a' }}>{FASE[v.fase] ?? v.fase}</span>
        {v.fonte && (
          <span style={{ fontSize: 11, fontWeight: 700, color: '#fff', background: cor, borderRadius: 4, padding: '2px 7px' }}>
            {fonte}{v.duracao ? ` · ${v.duracao.toFixed(1)} s` : ''}
          </span>
        )}
      </div>
    </div>
  );
}
