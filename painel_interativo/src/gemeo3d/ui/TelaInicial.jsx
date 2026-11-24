/* A tela de entrada: a cena 3D ao fundo e os três modos da página. */

import { entrarModo } from '../estado/modos.js';

const MODOS = [
  {
    id: 'videos', icone: '🎬', titulo: 'Vídeos de apresentação', cor: '#4dabf7',
    texto: 'Os vídeos narrados, prontos para apresentar: o projeto inteiro, o corte da entrega e a energização da cabine.',
    itens: ['Vídeo completo', 'Corte da entrega', 'A energia acorda a cabine'],
  },
  {
    id: 'passo', icone: '🧩', titulo: 'Passo a passo dos componentes', cor: '#ff922b',
    texto: 'A energização peça por peça, uma cena de cada vez. Você avança quando quiser, ou escolhe um ato.',
    itens: ['7 atos, 28 cenas', 'Pausa no fim de cada cena', 'Monitor serial do ESP32'],
  },
  {
    id: 'simulacao', icone: '🕹️', titulo: 'Simulação real', cor: '#51cf66',
    texto: 'Você opera a cabine: liga os disjuntores, aperta LIGA, escolhe o ensaio na IHM e acompanha o dashboard ao vivo.',
    itens: ['Disjuntores, botões e IHM', 'Dashboard do ESP32 ao vivo', 'Falhas para testar'],
  },
];

export function TelaInicial() {
  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'radial-gradient(ellipse at center, rgba(10,22,38,.55) 0%, rgba(6,12,22,.88) 75%)', backdropFilter: 'blur(3px)',
      fontFamily: 'Inter, system-ui, sans-serif', padding: 16, boxSizing: 'border-box', overflowY: 'auto' }}>
      <style>{`
        .modo-cartao { transition: transform .18s ease, box-shadow .18s ease, border-color .18s ease; }
        .modo-cartao:hover { transform: translateY(-4px); }
        .modo-cartao:focus-visible { outline: 3px solid #fff; outline-offset: 3px; }
      `}</style>
      <div style={{ maxWidth: 1100, width: '100%' }}>
        <div style={{ textAlign: 'center', color: '#e7f5ff', marginBottom: 28 }}>
          <div style={{ fontSize: 12, letterSpacing: '.3em', textTransform: 'uppercase', color: '#74c0fc', fontWeight: 700 }}>
            Gêmeo digital · Projeto Integrador
          </div>
          <h1 style={{ margin: '10px 0 8px', fontSize: 'clamp(24px, 3vw, 38px)', fontWeight: 800 }}>Cabine de ensaio térmico</h1>
          <div style={{ color: '#a5b4c4', fontSize: 15 }}>Escolha como você quer ver a cabine</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: 18 }}>
          {MODOS.map(m => (
            <button key={m.id} className="modo-cartao" onClick={() => entrarModo(m.id)}
              style={{ textAlign: 'left', cursor: 'pointer', background: 'rgba(16,30,48,.92)', color: '#e7f5ff',
                border: `1px solid ${m.cor}66`, borderTop: `4px solid ${m.cor}`, borderRadius: 14, padding: '22px 22px 20px',
                boxShadow: '0 14px 40px rgba(0,0,0,.35)', display: 'flex', flexDirection: 'column', gap: 10, font: 'inherit' }}>
              <span style={{ fontSize: 34 }}>{m.icone}</span>
              <b style={{ fontSize: 19, color: '#fff' }}>{m.titulo}</b>
              <span style={{ fontSize: 13.5, lineHeight: 1.5, color: '#b8c6d6' }}>{m.texto}</span>
              <ul style={{ margin: '4px 0 0', paddingLeft: 18, fontSize: 12.5, color: '#8fa3b8', lineHeight: 1.7 }}>
                {m.itens.map(i => <li key={i}>{i}</li>)}
              </ul>
              <span style={{ marginTop: 'auto', paddingTop: 8, color: m.cor, fontWeight: 800, fontSize: 14 }}>Entrar →</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
