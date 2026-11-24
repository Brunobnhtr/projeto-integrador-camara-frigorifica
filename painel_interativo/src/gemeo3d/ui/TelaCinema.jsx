/* Modo cinema: o que fica por cima da cena 3D enquanto o vídeo narrado toca.

   - faixas pretas em cima e embaixo (entram devagar);
   - título do ato quando ele começa ("ATO 3 · A chegada do ESP32");
   - legenda técnica (siglas, valores, fonte) no canto inferior esquerdo;
   - o texto falado, frase por frase, no ritmo da voz (desligável: CC);
   - barra de progresso fina e controles que somem quando o mouse para.

   Teclado: espaço pausa/continua, Esc sai (fora da tela cheia), F tela cheia,
   M liga/desliga o som. */

import { useEffect, useRef, useState } from 'react';
import { useLoja } from '../estado/loja.js';
import { pararVideo, pausarVideo, reiniciarVideo, tempoDaFala, proximaCena } from '../estado/motorCenas.js';
import { atoDa } from '../lib/cenas/roteiro.js';
import { CartaoDestaque } from './CartaoDestaque.jsx';
import { LogEsp } from './LogEsp.jsx';

const AZUL = '#4dabf7';
const CSS = `
@keyframes cineEntra { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
@keyframes cineLegenda { from { opacity: 0; transform: translateX(-24px); } to { opacity: 1; transform: none; } }
@keyframes cineTitulo { 0% { opacity: 0; letter-spacing: .5em; } 15% { opacity: 1; letter-spacing: .28em; } 80% { opacity: 1; } 100% { opacity: 0; } }
.cine-botao { background: rgba(255,255,255,.1); color: #fff; border: 1px solid rgba(255,255,255,.25); border-radius: 6px;
  padding: 6px 12px; font-size: 13px; cursor: pointer; backdrop-filter: blur(6px); }
.cine-botao:hover { background: rgba(255,255,255,.22); }
.cine-botao.ligado { background: rgba(77,171,247,.35); border-color: ${AZUL}; }
`;

/* a frase da fala que está sendo dita agora (proporcional ao tamanho) */
function fraseAtual(fala, t, duracao) {
  if (!fala) return '';
  const frases = fala.split(/(?<=[.?!])\s+/).filter(Boolean);
  if (t == null || !duracao) return frases[0];
  const total = frases.reduce((a, f) => a + f.length, 0);
  const alvo = Math.min(0.999, Math.max(0, t / duracao)) * total;
  let soma = 0;
  for (const f of frases) { soma += f.length; if (alvo < soma) return f; }
  return frases.at(-1);
}

function useTempoDaFala(ativo) {
  const [t, setT] = useState(null);
  useEffect(() => {
    if (!ativo) return undefined;
    const id = setInterval(() => setT(tempoDaFala()), 100);
    return () => clearInterval(id);
  }, [ativo]);
  return t;
}

export function TelaCinema() {
  const v = useLoja(s => s.video);
  const cinema = useLoja(s => s.cinema);
  const voz = useLoja(s => s.vozLigada);
  const [controles, setControles] = useState(true);
  const esconder = useRef();
  const t = useTempoDaFala(cinema.ativo);

  // controles aparecem com o mouse e somem 2,5 s depois
  useEffect(() => {
    if (!cinema.ativo) return undefined;
    const mostrar = () => {
      setControles(true);
      clearTimeout(esconder.current);
      esconder.current = setTimeout(() => setControles(false), 2500);
    };
    mostrar();
    window.addEventListener('mousemove', mostrar);
    return () => { window.removeEventListener('mousemove', mostrar); clearTimeout(esconder.current); };
  }, [cinema.ativo]);

  // teclado
  useEffect(() => {
    if (!cinema.ativo) return undefined;
    const tecla = e => {
      if (e.code === 'Space') {
        e.preventDefault();
        const v = useLoja.getState().video;
        if (v.aguardando) proximaCena(); else pausarVideo(!v.pausado);
      }
      else if (e.code === 'ArrowRight' && useLoja.getState().video.aguardando) proximaCena();
      else if (e.code === 'Escape' && !document.fullscreenElement) pararVideo();
      else if (e.code === 'KeyF') telaCheia();
      else if (e.code === 'KeyM') useLoja.setState(s => ({ vozLigada: !s.vozLigada }));
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [cinema.ativo]);

  if (!cinema.ativo) return null;
  const c = v.cena;
  const ato = c ? atoDa(c.id) : null;     // a key por ato faz o título reaparecer só quando o ato muda
  const progressoCena = t != null && v.duracao ? Math.min(1, t / v.duracao) : 0;
  const progresso = v.total ? (v.indice + (v.fase === 'transicao' ? 1 : progressoCena)) / v.total : 0;
  const frase = v.fase === 'silencio' ? '' : fraseAtual(c?.fala, t, v.duracao);
  const mudarCinema = p => useLoja.setState(s => ({ cinema: { ...s.cinema, ...p } }));

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', fontFamily: 'Inter, system-ui, sans-serif', zIndex: 5 }}>
      <style>{CSS}</style>
      {/* faixas de cinema */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: '7vh', background: '#000', transition: 'height .8s' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '12vh', background: '#000', transition: 'height .8s' }} />

      {/* quadro do destaque: zoom ao vivo + detalhes, ligado à peça por uma linha */}
      <CartaoDestaque />

      {/* vídeo da energização: monitor serial do ESP32 e o tempo acelerado */}
      <LogEsp />
      <TempoAcelerado />

      {/* título do ato: aparece quando o ato começa */}
      {ato && (
        <div key={`ato-${ato.n}`} style={{ position: 'absolute', top: '11vh', left: '5vw', color: '#fff',
          textTransform: 'uppercase', fontSize: 'clamp(12px, 1.2vw, 18px)', fontWeight: 700, letterSpacing: '.28em',
          textShadow: '0 2px 12px rgba(0,0,0,.6)', animation: 'cineTitulo 4.5s ease forwards' }}>
          <span style={{ color: AZUL }}>Ato {ato.n}</span> · {ato.nome}
        </div>
      )}

      {/* legenda técnica, no canto */}
      {v.legenda && (
        <div key={v.legenda} style={{ position: 'absolute', left: '5vw', bottom: 'calc(12vh + 3vh)', maxWidth: '46vw',
          background: 'rgba(10,20,35,.72)', backdropFilter: 'blur(8px)', borderLeft: `4px solid ${AZUL}`,
          color: '#e7f5ff', padding: '10px 16px', borderRadius: '0 6px 6px 0',
          fontFamily: 'ui-monospace, Consolas, monospace', fontSize: 'clamp(13px, 1.25vw, 20px)', fontWeight: 600,
          boxShadow: '0 8px 30px rgba(0,0,0,.35)', animation: 'cineLegenda .55s cubic-bezier(.2,.8,.2,1)' }}>
          {v.legenda}
        </div>
      )}

      {/* o texto falado, dentro da faixa de baixo */}
      {cinema.legendas && frase && (
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '12vh', display: 'flex',
          alignItems: 'center', justifyContent: 'center', padding: '0 10vw', boxSizing: 'border-box' }}>
          <div key={frase} style={{ color: '#f8f9fa', fontSize: 'clamp(15px, 1.55vw, 26px)', lineHeight: 1.35, textAlign: 'center',
            animation: 'cineEntra .35s ease' }}>{frase}</div>
        </div>
      )}

      {/* progresso */}
      <div style={{ position: 'absolute', left: 0, bottom: 0, height: 3, width: `${progresso * 100}%`, background: AZUL,
        transition: 'width .2s linear', boxShadow: `0 0 8px ${AZUL}` }} />

      {/* controles */}
      <div style={{ position: 'absolute', bottom: 'calc(12vh + 12px)', right: '2vw', display: 'flex', gap: 6, pointerEvents: 'auto',
        opacity: controles || v.pausado ? 1 : 0, transition: 'opacity .4s' }}>
        <button className="cine-botao" onClick={() => pausarVideo(!v.pausado)}>{v.pausado ? '▶ Continuar' : '⏸ Pausar'}</button>
        <button className="cine-botao" onClick={reiniciarVideo}>⟲ Reiniciar</button>
        <button className={`cine-botao ${voz ? 'ligado' : ''}`} onClick={() => useLoja.setState({ vozLigada: !voz })}
          title="Liga ou desliga a narração (M)">{voz ? '🔊 Som' : '🔇 Mudo'}</button>
        <button className={`cine-botao ${cinema.legendas ? 'ligado' : ''}`} onClick={() => mudarCinema({ legendas: !cinema.legendas })}>CC</button>
        <button className={`cine-botao ${cinema.efeitos ? 'ligado' : ''}`} onClick={() => mudarCinema({ efeitos: !cinema.efeitos })}
          title="Oclusão, foco, brilho e vinheta. Desligue se o computador ficar lento.">✨ Efeitos</button>
        <button className="cine-botao" onClick={telaCheia} title="F">⛶ Tela cheia</button>
        <button className="cine-botao" onClick={pararVideo} title="Esc">✕ Sair</button>
      </div>
      {/* passo a passo: a cena acabou, o vídeo espera */}
      {v.aguardando && (
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 'calc(12vh + 3vh)', display: 'flex', justifyContent: 'center' }}>
          <button onClick={proximaCena} style={{ pointerEvents: 'auto', cursor: 'pointer', background: AZUL, color: '#04121f', border: 'none',
            borderRadius: 10, padding: '12px 26px', fontSize: 'clamp(14px, 1.2vw, 20px)', fontWeight: 800,
            boxShadow: `0 0 0 4px rgba(77,171,247,.25), 0 10px 30px rgba(0,0,0,.4)`, animation: 'cineEntra .35s ease' }}>
            Próxima cena ▶ <span style={{ fontWeight: 500, opacity: 0.75, fontSize: '.8em' }}>(espaço)</span>
          </button>
        </div>
      )}
      {v.pausado && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: '#fff', fontSize: 64, textShadow: '0 4px 24px rgba(0,0,0,.5)', opacity: 0.85 }}>⏸</div>
      )}
    </div>
  );
}

/* "⏩ ×600 · 1 h 12 min de ensaio": enquanto o vídeo acelera o simulador */
function TempoAcelerado() {
  const v = useLoja(s => (s.energiaVisual && s.video.ativo && !s.video.pausado ? s.velocidade : 1));
  const decorrido = useLoja(s => (s.foto?.receita?.iniciadaEm != null ? s.foto.t - s.foto.receita.iniciadaEm : null));
  const ar = useLoja(s => s.foto?.leituras?.['TT-AR'] ?? s.foto?.T?.ar);
  if (v <= 1) return null;
  const min = Math.max(0, Math.floor((decorrido ?? 0) / 60));
  const tempo = min >= 60 ? `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min` : `${min} min`;
  return (
    <div style={{ position: 'absolute', top: '10vh', right: '3vw', display: 'flex', alignItems: 'center', gap: 14,
      background: 'rgba(10,20,35,.82)', border: `2px solid ${AZUL}`, borderRadius: 10, padding: '10px 18px', color: '#fff',
      fontFamily: 'ui-monospace, Consolas, monospace', fontSize: 'clamp(14px, 1.3vw, 22px)', fontWeight: 700,
      boxShadow: `0 0 24px rgba(77,171,247,.35)`, animation: 'cineEntra .4s ease' }}>
      <span style={{ color: AZUL }}>⏩ ×{v}</span>
      <span>{tempo} de ensaio</span>
      {ar != null && <span style={{ color: '#66d9e8' }}>ar {ar.toFixed(1).replace('.', ',')} °C</span>}
    </div>
  );
}

function telaCheia() {
  const raiz = document.getElementById('gemeo3d-raiz');
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  else raiz?.requestFullscreen?.().catch(() => {});
}
