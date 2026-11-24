/* O quadro do destaque, no modo cinema: a janela do zoom ao vivo (desenhada
   pela cena 3D por baixo — cena/Destaque3D.jsx), a linha que liga o quadro
   à peça e os detalhes dela.

   Modos (loja.destaque.modo):
     peca     — ficha da peça (catálogo + função na BOM), existente ou nova
     medidor  — o PZEM-016 e a leitura que ele manda ao ESP32
     grafico  — o produto: consumo × faixa esperada, com a temperatura caindo
                (o modelo é o mesmo do simulador: sim/duts.js)
     registro — as linhas que o ESP32 grava, até o desvio
     mapa     — as 50 posições, com a que desviou em destaque */

import { useEffect, useRef, useState } from 'react';
import { useLoja } from '../estado/loja.js';
import { retanguloQuadro, leituraDoProduto, ANCORA } from '../lib/cenas/destaque.js';
import { INSTANCIAS_PAINEL } from '../dados/painel_bom.js';
import { PECAS } from '../dados/catalogo/index.js';
import { DUT_POR_ID, DUTS } from '../dados/duts.js';
import { TIPOS_DUT } from '../dados/tipos_dut.js';

const AZUL = '#4dabf7';
const VERM = '#ff6b6b';
const VERDE = '#69db7c';
const MARCA = { existente: ['JÁ EXISTE', '#f1f3f5', '#1d2b3a'], novo: ['NOVO NO PROJETO', AZUL, '#04121f'], previsto: ['PROPOSTA', AZUL, '#04121f'] };
const num = (v, c = 1) => v.toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });

/* relógio do quadro: anda só com o vídeo rodando */
function useSegundos(chave) {
  const [t, setT] = useState(0);
  useEffect(() => {
    let id, ultimo = performance.now(), acum = 0;
    const passo = agora => {
      if (!useLoja.getState().video.pausado) acum += (agora - ultimo) / 1000;
      ultimo = agora;
      setT(acum);
      id = requestAnimationFrame(passo);
    };
    id = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(id);
  }, [chave]);
  return t;
}

const temperaturaEm = (cfg, t) => (cfg ? cfg.de + (cfg.ate - cfg.de) * Math.min(1, t / cfg.s) : 25);

function Linha({ k, v, cor }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '3px 0', borderBottom: '1px solid rgba(255,255,255,.07)' }}>
      <span style={{ color: '#9fb3c8' }}>{k}</span><span style={{ color: cor ?? '#f1f3f5', fontWeight: 600, textAlign: 'right' }}>{v}</span>
    </div>
  );
}

function Leituras({ l }) {
  const caixa = (rot, val, un) => (
    <div style={{ flex: 1, background: 'rgba(255,255,255,.06)', borderRadius: 6, padding: '6px 8px', textAlign: 'center' }}>
      <div style={{ fontSize: '0.72em', color: '#9fb3c8' }}>{rot}</div>
      <div style={{ fontFamily: 'ui-monospace, Consolas, monospace', fontSize: '1.15em', fontWeight: 700, color: l.fora ? VERM : '#fff' }}>{val}<span style={{ fontSize: '.7em', opacity: .7 }}> {un}</span></div>
    </div>
  );
  return (
    <div style={{ display: 'flex', gap: 6, margin: '8px 0 4px' }}>
      {caixa('tensão', num(l.V, 0), 'V')}{caixa('corrente', num(l.I * 1000, 0), 'mA')}{caixa('potência', num(l.P, 2), 'W')}{caixa('FP', num(l.fp, 2), '')}
    </div>
  );
}

/* O medidor com o simulador rodando: a leitura que chega agora ao ESP32
   (a cada atualização do simulador) e a conversa Modbus que a trouxe.
   Sem leitura viva (o produto desligado), cai no valor de referência. */
function MedidorAoVivo({ dut }) {
  const idx = DUT_POR_ID[dut].indice;
  const vivo = useLoja(s => s.foto?.duts?.[idx]);
  const [n, setN] = useState(0);
  const anterior = useRef(null);
  useEffect(() => {
    if (vivo && vivo.V > 0 && vivo !== anterior.current) { anterior.current = vivo; setN(k => k + 1); }
  }, [vivo]);
  if (!vivo || !(vivo.V > 0)) return <Leituras l={leituraDoProduto(dut, 25)} />;
  const pos = String(idx + 1).padStart(2, '0');
  const pergunta = n % 2 === 0;
  return (
    <>
      <Leituras l={{ V: vivo.V, I: vivo.I, P: vivo.P, fp: vivo.fp, fora: vivo.status === 'falhou' }} />
      <div style={{ fontFamily: 'ui-monospace, Consolas, monospace', fontSize: '0.76em', lineHeight: 1.6, margin: '4px 0 2px' }}>
        <div style={{ color: pergunta ? '#66d9e8' : '#5c7085' }}>→ ESP32: endereço {idx + 1}, ler V · I · P · FP · kWh</div>
        <div style={{ color: pergunta ? '#5c7085' : '#69db7c' }}>← P-{pos}: 25 bytes · CRC ok · leitura nº {n}</div>
      </div>
    </>
  );
}

/* consumo × temperatura: faixa esperada (±tolerância) e a leitura */
function Grafico({ id, T, limite }) {
  const W = 300, H = 120, pad = 26;
  const x = t => pad + ((25 - t) / 45) * (W - pad - 6);        // 25 °C à esquerda, −20 °C à direita
  const amostras = Array.from({ length: 46 }, (_, i) => 25 - i);
  const ls = amostras.map(t => leituraDoProduto(id, t));
  const pMax = Math.max(...ls.map(l => l.esperado * (1 + l.tol))) * 1.55;
  const y = p => H - 18 - (p / pMax) * (H - 28);
  const faixa = `M${ls.map(l => `${x(l.T)},${y(l.esperado * (1 + l.tol))}`).join(' L')} L${[...ls].reverse().map(l => `${x(l.T)},${y(l.esperado * (1 - l.tol))}`).join(' L')} Z`;
  const lidas = amostras.filter(t => t >= T).map(t => leituraDoProduto(id, t)).concat([leituraDoProduto(id, T)]);
  const atual = lidas.at(-1);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', display: 'block', margin: '6px 0' }}>
      <path d={faixa} fill="rgba(105,219,124,.18)" stroke="rgba(105,219,124,.5)" strokeWidth="1" />
      {limite !== undefined && (
        <g>
          <line x1={x(limite)} x2={x(limite)} y1={8} y2={H - 18} stroke="rgba(255,255,255,.35)" strokeDasharray="3 3" />
          <text x={x(limite) + 3} y={16} fill="#9fb3c8" fontSize="9">{num(limite, 0)} °C</text>
        </g>
      )}
      <polyline points={lidas.map(l => `${x(l.T)},${y(l.P)}`).join(' ')} fill="none" stroke={atual.fora ? VERM : '#fff'} strokeWidth="2.2" />
      <circle cx={x(atual.T)} cy={y(atual.P)} r="4" fill={atual.fora ? VERM : '#fff'} />
      <line x1={pad} x2={W - 6} y1={H - 18} y2={H - 18} stroke="rgba(255,255,255,.25)" />
      {[25, 0, -20].map(t => <text key={t} x={x(t)} y={H - 6} fill="#9fb3c8" fontSize="9" textAnchor="middle">{t} °C</text>)}
      <text x={4} y={12} fill="#9fb3c8" fontSize="9">W</text>
      <text x={W - 6} y={y(ls.at(-1).esperado) - 6} fill="rgba(105,219,124,.85)" fontSize="9" textAnchor="end">faixa esperada</text>
    </svg>
  );
}

function hora(segAtras = 0) {
  const d = new Date(Date.now() - segAtras * 1000);
  return d.toLocaleTimeString('pt-BR', { hour12: false });
}

function Registro({ id, t }) {
  const d = DUT_POR_ID[id];
  const pos = String(d.indice + 1).padStart(2, '0');
  const linhas = [-2.6, -3.9, -4.8, -6.3].map((T, i) => ({ T, l: leituraDoProduto(id, T), h: hora((3 - i) * 2) }));
  return (
    <div style={{ fontFamily: 'ui-monospace, Consolas, monospace', fontSize: '0.78em', lineHeight: 1.6, margin: '6px 0' }}>
      {linhas.filter((_, i) => t > i * 0.7).map(({ T, l, h }, i) => (
        <div key={i} style={{ color: l.fora ? VERM : '#c3d0dc', animation: 'cineEntra .3s ease' }}>
          {h} · pos {pos} · {num(T)} °C · {num(l.P, 2)} W{l.fora ? ` (esperado ${num(l.esperado, 1)} W ±${Math.round(l.tol * 100)} %) · DESVIO` : ' · ok'}
        </div>
      ))}
    </div>
  );
}

function Mapa({ id }) {
  const alvo = DUT_POR_ID[id];
  return (
    <div style={{ margin: '8px 0' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: 4 }}>
        {/* como no rack: prateleira 5 em cima, prateleira 1 embaixo */}
        {[...DUTS].sort((a, b) => b.prateleira - a.prateleira || a.indice - b.indice).map(d => {
          const ruim = d.id === alvo.id;
          return (
            <div key={d.id} title={d.id} style={{ aspectRatio: '1', borderRadius: 3, background: ruim ? VERM : 'rgba(105,219,124,.75)',
              boxShadow: ruim ? `0 0 0 2px #fff, 0 0 12px ${VERM}` : 'none', fontSize: 8, color: '#0b1520', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>
              {ruim ? String(d.indice + 1).padStart(2, '0') : ''}
            </div>
          );
        })}
      </div>
      <div style={{ color: '#9fb3c8', fontSize: '0.78em', marginTop: 6 }}>prateleira 5 em cima, prateleira 1 embaixo · 1 de 50 posições com desvio</div>
    </div>
  );
}

function Corpo({ d, t }) {
  if (d.modo === 'grafico' || d.modo === 'registro' || d.modo === 'mapa' || d.modo === 'dut') {
    const id = d.alvo.dut ?? d.dut;
    const p = DUT_POR_ID[id];
    const tipo = TIPOS_DUT[p.tipo];
    const T = temperaturaEm(d.temperatura, t);
    const l = leituraDoProduto(id, T);
    return (
      <>
        <div style={{ color: '#9fb3c8', fontSize: '0.8em' }}>{tipo.categoria} · prateleira {p.prateleira} · medidor P-{String(p.indice + 1).padStart(2, '0')}</div>
        {d.modo === 'grafico' && (
          <>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 6 }}>
              <span style={{ fontFamily: 'ui-monospace, Consolas, monospace', fontSize: '1.5em', fontWeight: 700 }}>{num(T)} °C</span>
              <span style={{ fontFamily: 'ui-monospace, Consolas, monospace', fontSize: '1.2em', color: l.fora ? VERM : '#fff' }}>{num(l.P, 2)} W</span>
              <span style={{ marginLeft: 'auto', fontSize: '0.75em', fontWeight: 800, padding: '2px 8px', borderRadius: 4,
                background: l.fora ? VERM : VERDE, color: '#0b1520' }}>{l.fora ? 'FORA DA FAIXA' : 'NORMAL'}</span>
            </div>
            <Grafico id={id} T={T} limite={d.limite} />
          </>
        )}
        {d.modo === 'dut' && <Leituras l={l} />}
        {d.modo === 'registro' && <Registro id={id} t={t} />}
        {d.modo === 'mapa' && <Mapa id={id} />}
        {d.nota && <div style={{ color: '#9fb3c8', fontSize: '0.72em', marginTop: 4 }}>{d.nota}</div>}
      </>
    );
  }
  // peça do painel (e o medidor)
  const linha = INSTANCIAS_PAINEL[d.alvo.peca];
  const peca = PECAS[linha?.peca];
  const specs = Object.entries(peca?.specs ?? {}).slice(0, d.nSpecs ?? (d.linhas ? 1 : 3));
  return (
    <>
      <div style={{ color: '#c3d0dc', fontSize: '0.82em', margin: '2px 0 6px' }}>{d.funcao ?? linha?.funcao}</div>
      {d.modo === 'medidor' && d.dut && <MedidorAoVivo dut={d.dut} />}
      {specs.map(([k, v]) => <Linha key={k} k={k} v={v} />)}
      {d.linhas?.map(([k, v]) => <Linha key={k} k={k} v={v} />)}
      {d.nota && <div style={{ color: '#9fb3c8', fontSize: '0.72em', marginTop: 6 }}>{d.nota}</div>}
    </>
  );
}

export function CartaoDestaque() {
  const d = useLoja(s => s.destaque);
  const caixa = useRef();
  const linha = useRef();
  const ponto = useRef();
  const [tam, setTam] = useState({ w: window.innerWidth, h: window.innerHeight });
  const t = useSegundos(d?.n);

  useEffect(() => {
    const el = caixa.current?.parentElement;
    if (!el) return undefined;
    const medir = () => setTam({ w: el.clientWidth, h: el.clientHeight });
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const r = retanguloQuadro(tam.w, tam.h);
  // a linha acompanha a peça a cada quadro (sem re-renderizar)
  useEffect(() => {
    let id;
    const passo = () => {
      // só dentro da imagem (fora das faixas pretas e à esquerda do quadro)
      const ok = ANCORA.ok && d && ANCORA.y > tam.h * 0.08 && ANCORA.y < tam.h * 0.87 && ANCORA.x < r.x - 20;
      if (linha.current && ponto.current) {
        linha.current.style.opacity = ok ? 1 : 0;
        ponto.current.style.opacity = ok ? 1 : 0;
        if (ok) {
          const yq = Math.min(r.zoom.y + r.zoom.h - 12, Math.max(r.zoom.y + 12, ANCORA.y));
          linha.current.setAttribute('d', `M${ANCORA.x},${ANCORA.y} L${r.x - 28},${yq} L${r.x},${yq}`);
          ponto.current.setAttribute('cx', ANCORA.x);
          ponto.current.setAttribute('cy', ANCORA.y);
        }
      }
      id = requestAnimationFrame(passo);
    };
    id = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(id);
  }, [d, r.x, r.zoom.y, r.zoom.h, tam.h]);

  const [rotulo, cor, corTexto] = MARCA[d?.marca] ?? [null, AZUL, '#04121f'];
  const titulo = d ? (d.titulo ?? (d.alvo.dut ? `${TIPOS_DUT[DUT_POR_ID[d.alvo.dut].tipo].categoria} · ${d.alvo.dut}` : `${d.alvo.peca} · ${PECAS[INSTANCIAS_PAINEL[d.alvo.peca]?.peca]?.nome ?? ''}`)) : '';

  return (
    <div ref={caixa} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' }}>
        <path ref={linha} fill="none" stroke={cor} strokeWidth="2" strokeDasharray="6 4"
          style={{ filter: `drop-shadow(0 0 4px ${cor})`, transition: 'opacity .3s', opacity: 0 }} />
        <circle ref={ponto} r="7" fill="none" stroke={cor} strokeWidth="2.5" style={{ opacity: 0 }}>
          <animate attributeName="r" values="5;11;5" dur="1.6s" repeatCount="indefinite" />
        </circle>
      </svg>
      {d && (
        <div key={d.n} style={{ position: 'absolute', left: r.x, top: r.y, width: r.w, fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: 'clamp(11px, 0.85vw, 15px)', color: '#f1f3f5', animation: 'cineEntra .45s ease' }}>
          {/* janela do zoom: transparente, a cena 3D desenha por baixo */}
          {!d.semZoom && (
            <div style={{ height: r.zoom.h, border: `2px solid ${cor}`, borderRadius: '8px 8px 0 0', boxShadow: `0 0 24px rgba(0,0,0,.45)`, position: 'relative' }}>
              <span style={{ position: 'absolute', left: 8, top: 6, fontSize: '0.7em', fontWeight: 800, letterSpacing: '.12em', color: '#fff',
                background: 'rgba(0,0,0,.45)', padding: '2px 6px', borderRadius: 3 }}>● ZOOM AO VIVO</span>
            </div>
          )}
          <div style={{ background: 'rgba(10,20,35,.86)', backdropFilter: 'blur(8px)', padding: '10px 14px 12px',
            borderRadius: d.semZoom ? 8 : '0 0 8px 8px', border: `2px solid ${cor}`, borderTop: d.semZoom ? undefined : 'none' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
              <b style={{ fontSize: '1.05em' }}>{titulo}</b>
              {rotulo && <span style={{ marginLeft: 'auto', fontSize: '0.68em', fontWeight: 800, padding: '2px 7px', borderRadius: 4, background: cor, color: corTexto, whiteSpace: 'nowrap' }}>{rotulo}</span>}
            </div>
            <Corpo d={d} t={t} />
          </div>
        </div>
      )}
    </div>
  );
}
