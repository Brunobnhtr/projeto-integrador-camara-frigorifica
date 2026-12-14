/* O histórico do ciclo de UM produto (dashboard do ESP32 → clique na
   posição): a potência medida contra a faixa esperada, a temperatura do
   corpo e do ar, o instante da reprovação e a tabela dos pontos gravados.
   Os pontos vêm do registro por exceção do simulador (sim/index.js,
   gravarHistorico): só o que mudou de verdade, mais um ponto a cada 5 min. */

import { useEffect } from 'react';
import { useLoja } from '../estado/loja.js';
import { DUTS } from '../dados/duts.js';
import { TIPOS_DUT } from '../dados/tipos_dut.js';

const FUNDO = '#0d1724', CARTAO = '#14223a', LINHA = '#22344f', FRACO = '#8fa3b8', TEXTO = '#e7f5ff';
const AZUL = '#4dabf7', LARANJA = '#ff922b', VERDE = '#69db7c', VERM = '#ff6b6b';
const dois = n => String(n).padStart(2, '0');
const hm = s => `${dois(Math.floor(s / 3600))}:${dois(Math.floor(s / 60) % 60)}`;
const um = (v, c = 1) => (v == null ? '—' : v.toFixed(c).replace('.', ','));
const ROTULO = { aguardando: 'aguardando', em_ensaio: 'em ensaio', aprovado: 'APROVADO', falhou: 'REPROVADO' };

/* gráfico: potência (W) à esquerda, temperaturas (°C) à direita */
function Grafico({ pts, tol }) {
  const W = 960, H = 300, pl = 46, pr = 46, pt = 14, pb = 28;
  if (pts.length < 2) return <div style={{ color: FRACO, padding: 20 }}>Poucos pontos ainda.</div>;
  const t1 = pts[pts.length - 1].t || 1;
  const pMax = Math.max(...pts.map(p => Math.max(p.P, p.pEsp * (1 + tol)))) * 1.15 || 1;
  const temps = pts.flatMap(p => [p.T, p.ar]);
  const tMin = Math.min(-25, ...temps), tMax = Math.max(70, ...temps);
  const x = t => pl + (t / t1) * (W - pl - pr);
  const yP = v => H - pb - (v / pMax) * (H - pt - pb);
  const yT = v => H - pb - ((v - tMin) / (tMax - tMin)) * (H - pt - pb);
  const linha = (f, cor, larg, tra) => (
    <path d={pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${f(p).toFixed(1)}`).join('')} fill="none" stroke={cor} strokeWidth={larg} strokeDasharray={tra} />
  );
  // degraus: o valor gravado vale até o próximo ponto (registro por exceção)
  const degrau = (f, cor, larg) => (
    <path d={pts.map((p, i) => (i ? `H${x(p.t).toFixed(1)}V${f(p).toFixed(1)}` : `M${x(p.t).toFixed(1)},${f(p).toFixed(1)}`)).join('')}
      fill="none" stroke={cor} strokeWidth={larg} />
  );
  const faixa = `M${pts.map(p => `${x(p.t).toFixed(1)},${yP(p.pEsp * (1 + tol)).toFixed(1)}`).join('L')}`
    + `L${[...pts].reverse().map(p => `${x(p.t).toFixed(1)},${yP(p.pEsp * (1 - tol)).toFixed(1)}`).join('L')}Z`;
  const reprov = pts.find(p => p.st === 'falhou');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', display: 'block', background: CARTAO, borderRadius: 8 }}>
      {[0, 0.25, 0.5, 0.75, 1].map(k => (
        <g key={k}>
          <line x1={pl} x2={W - pr} y1={yP(pMax * k)} y2={yP(pMax * k)} stroke={LINHA} />
          <text x={pl - 6} y={yP(pMax * k) + 4} fill={FRACO} fontSize="11" textAnchor="end">{um(pMax * k)} W</text>
        </g>
      ))}
      {[tMin, 0, tMax].map(v => <text key={v} x={W - pr + 6} y={yT(v) + 4} fill={FRACO} fontSize="11">{Math.round(v)} °C</text>)}
      <path d={faixa} fill="rgba(105,219,124,.16)" stroke="rgba(105,219,124,.45)" />
      {linha(p => yT(p.ar), 'rgba(77,171,247,.55)', 1.5, '5 4')}
      {linha(p => yT(p.T), LARANJA, 1.6)}
      {degrau(p => yP(p.P), TEXTO, 2.4)}
      {reprov && (
        <g>
          <line x1={x(reprov.t)} x2={x(reprov.t)} y1={pt} y2={H - pb} stroke={VERM} strokeWidth="2" strokeDasharray="4 3" />
          <text x={x(reprov.t) + 5} y={pt + 12} fill={VERM} fontSize="12" fontWeight="700">reprovou ({hm(reprov.t)})</text>
        </g>
      )}
      {[0, 0.5, 1].map(k => <text key={k} x={x(t1 * k)} y={H - 8} fill={FRACO} fontSize="11" textAnchor="middle">{hm(t1 * k)}</text>)}
    </svg>
  );
}

export function ProdutoHistorico({ indice, aoFechar }) {
  const f = useLoja(s => s.foto);
  useEffect(() => {
    const esc = e => { if (e.key === 'Escape') aoFechar(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [aoFechar]);
  if (!f) return null;
  const dut = DUTS[indice];
  const tipo = TIPOS_DUT[dut.tipo];
  const d = f.duts[indice];
  const pts = f.hist?.[indice] ?? [];
  const falha = f.relatorio?.falhas.find(x => x.posicao === indice + 1) ?? (d.falha ? { ...d.falha, rel: d.falha.em - (f.receita.iniciadaEm ?? 0) } : null);
  const cor = d.status === 'falhou' ? VERM : d.status === 'aprovado' ? VERDE : AZUL;
  const segundos = pts.length ? pts[pts.length - 1].t : 0;
  return (
    <div onClick={aoFechar} style={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(3,8,14,.6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div onClick={e => e.stopPropagation()} style={{ width: 'min(1060px, 94vw)', maxHeight: '90vh', overflowY: 'auto', background: FUNDO, color: TEXTO,
        borderRadius: 14, border: `1px solid ${LINHA}`, boxShadow: '0 20px 60px rgba(0,0,0,.5)', padding: 18, boxSizing: 'border-box',
        fontFamily: 'Inter, system-ui, sans-serif', fontSize: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
          <b style={{ fontSize: 19 }}>Posição {dois(indice + 1)} · {tipo.categoria}</b>
          <span style={{ background: cor, color: '#0b1520', fontWeight: 800, fontSize: 12, padding: '2px 8px', borderRadius: 4 }}>{ROTULO[d.status]}</span>
          <button onClick={aoFechar} style={{ marginLeft: 'auto', border: 'none', background: CARTAO, color: TEXTO, borderRadius: 6, padding: '7px 12px', cursor: 'pointer' }}>✕ Fechar</button>
        </div>
        <div style={{ color: FRACO, marginBottom: 12 }}>
          {tipo.nome} · prateleira {dut.prateleira} · medidor P-{dois(indice + 1)} · consumo nominal {um(tipo.pNomW)} W a 25 °C, tolerância ±{Math.round(tipo.tolP * 100)} %
        </div>

        {falha && (
          <div style={{ background: '#3b1219', borderLeft: `4px solid ${VERM}`, borderRadius: 8, padding: '8px 12px', marginBottom: 12, lineHeight: 1.6 }}>
            <b style={{ color: VERM }}>Reprovado em {hm(falha.rel)} de ensaio · {falha.etapa}</b><br />
            {falha.criterio === 'potencia'
              ? `${um(falha.P)} W medidos, esperado ${um(falha.pEsperada)} W ±${Math.round(falha.tol * 100)} % (desvio ${falha.desvio > 0 ? '+' : ''}${Math.round(falha.desvio * 100)} %)`
              : falha.criterio === 'temperatura' ? `corpo a ${um(falha.T)} °C, máximo ${falha.tMax} °C` : `ar a ${um(falha.tAr)} °C, fora da faixa do produto`}
            {` · corpo ${um(falha.T)} °C · ar ${um(falha.tAr)} °C`}
          </div>
        )}

        <div style={{ display: 'flex', gap: 16, color: FRACO, fontSize: 12, marginBottom: 6 }}>
          <span><b style={{ color: TEXTO }}>━</b> potência medida (W)</span>
          <span><b style={{ color: VERDE }}>▬</b> faixa esperada ±{Math.round(tipo.tolP * 100)} %</span>
          <span><b style={{ color: LARANJA }}>━</b> corpo (°C)</span>
          <span><b style={{ color: AZUL }}>┅</b> ar da câmara (°C)</span>
        </div>
        <Grafico pts={pts} tol={tipo.tolP} />

        <div style={{ color: FRACO, fontSize: 12, margin: '10px 0 6px' }}>
          {pts.length} pontos gravados de {Math.round(segundos)} leituras (uma por segundo) · gravação por exceção: só quando a potência
          muda mais de 3 % (mín. 0,15 W), o corpo muda 2 K, o estado muda, ou a cada 5 min
        </div>
        <div style={{ maxHeight: 220, overflowY: 'auto', background: '#05090e', borderRadius: 8, fontFamily: 'ui-monospace, Consolas, monospace', fontSize: 12.5 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead style={{ position: 'sticky', top: 0, background: '#0b1420', color: FRACO }}>
              <tr>{['tempo', 'potência', 'esperado', 'desvio', 'corpo', 'ar', 'estado'].map(h => <th key={h} style={{ textAlign: 'right', padding: '4px 10px' }}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {pts.map((p, k) => {
                const dv = p.pEsp ? (p.P - p.pEsp) / p.pEsp : 0;
                const fora = Math.abs(dv) > tipo.tolP;
                return (
                  <tr key={k} style={{ color: p.st === 'falhou' ? VERM : TEXTO }}>
                    <td style={{ textAlign: 'right', padding: '2px 10px', color: FRACO }}>{hm(p.t)}</td>
                    <td style={{ textAlign: 'right', padding: '2px 10px' }}>{um(p.P)} W</td>
                    <td style={{ textAlign: 'right', padding: '2px 10px', color: FRACO }}>{um(p.pEsp)} W</td>
                    <td style={{ textAlign: 'right', padding: '2px 10px', color: fora ? VERM : FRACO }}>{dv > 0 ? '+' : ''}{Math.round(dv * 100)} %</td>
                    <td style={{ textAlign: 'right', padding: '2px 10px' }}>{um(p.T)} °C</td>
                    <td style={{ textAlign: 'right', padding: '2px 10px', color: FRACO }}>{um(p.ar)} °C</td>
                    <td style={{ textAlign: 'right', padding: '2px 10px' }}>{ROTULO[p.st]}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
