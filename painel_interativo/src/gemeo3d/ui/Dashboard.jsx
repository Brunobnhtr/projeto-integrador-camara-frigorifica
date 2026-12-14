/* Modo 'simulacao': o dashboard ao vivo, como a página que o ESP32 serve
   pelo Wi-Fi. Só mostra dados quando o ESP32 está no ar (sem ele não há
   dashboard). Lê a foto do simulador (4 Hz). */

import { useMemo, useState } from 'react';
import { useLoja } from '../estado/loja.js';
import { DUTS } from '../dados/duts.js';
import { fmt, fmtTempo } from './estilos.js';
import { LogEsp } from './LogEsp.jsx';
import { RegistroEnsaio } from './RegistroEnsaio.jsx';
import { ProdutoHistorico } from './ProdutoHistorico.jsx';
import { TIPOS_DUT } from '../dados/tipos_dut.js';

const FUNDO = '#0d1724';
const CARTAO = '#14223a';
const LINHA = '#22344f';
const FRACO = '#8fa3b8';
const COR = { aguardando: '#5c7a99', em_ensaio: '#339af0', aprovado: '#40c057', falhou: '#fa5252' };
const NOME_ESTADO = { DESLIGADO: 'DESLIGADO', BOOT: 'PARTINDO', AGUARDA_START: 'PRONTO', RODANDO: 'EM ENSAIO', EMERGENCIA: 'EMERGÊNCIA' };
const dois = n => String(n).padStart(2, '0');

export function Valor({ nome, valor, un, cor = '#e7f5ff' }) {
  return (
    <div style={{ background: CARTAO, borderRadius: 8, padding: '7px 9px', minWidth: 0 }}>
      <div style={{ fontSize: 10, color: FRACO, textTransform: 'uppercase', letterSpacing: '.06em' }}>{nome}</div>
      <div style={{ fontSize: 18, fontWeight: 800, color: cor, whiteSpace: 'nowrap', fontFamily: 'ui-monospace, Consolas, monospace' }}>
        {valor}<span style={{ fontSize: 11, fontWeight: 600, color: FRACO, marginLeft: 3 }}>{un}</span>
      </div>
    </div>
  );
}

/* ar (azul) e setpoint (laranja), −30…+90 °C */
const W = 336, H = 92, MIN = -30, MAX = 90;
export function Tendencia({ pontos }) {
  const caminho = useMemo(() => {
    if (pontos.length < 2) return { ar: '', sp: '' };
    const t0 = pontos[0].t, t1 = pontos[pontos.length - 1].t;
    const x = t => ((t - t0) / Math.max(1, t1 - t0)) * W;
    const y = v => H - ((v - MIN) / (MAX - MIN)) * H;
    const d = k => pontos.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p[k]).toFixed(1)}`).join('');
    return { ar: d('ar'), sp: d('sp') };
  }, [pontos]);
  const y = v => H - ((v - MIN) / (MAX - MIN)) * H;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', display: 'block', background: CARTAO, borderRadius: 8 }}>
      {[60, 0, -20].map(v => (
        <g key={v}>
          <line x1={0} x2={W} y1={y(v)} y2={y(v)} stroke={LINHA} strokeDasharray="2 3" />
          <text x={W - 3} y={y(v) - 2} fontSize={8.5} fill={FRACO} textAnchor="end">{v} °C</text>
        </g>
      ))}
      <path d={caminho.sp} fill="none" stroke="#ff922b" strokeWidth={1.3} strokeDasharray="4 3" />
      <path d={caminho.ar} fill="none" stroke="#4dabf7" strokeWidth={2} />
      <text x={5} y={11} fontSize={9} fill={FRACO}>ar (azul) · setpoint (laranja)</text>
    </svg>
  );
}

/* as 50 posições: prateleira 5 em cima, como no rack */
/* as 50 posições: prateleira 5 em cima, como no rack. No fim do ciclo os
   produtos já estão desligados, mas o resultado fica: verde aprovado,
   vermelho reprovado. Mouse em cima: o resumo; clique: o histórico do ciclo. */
const FINAL = new Set(['aprovado', 'falhou']);
export function Posicoes({ f }) {
  const [sobre, setSobre] = useState(null);
  const [aberto, setAberto] = useState(null);
  const x0 = sobre !== null ? f.duts[sobre] : null;
  const tipo0 = sobre !== null ? TIPOS_DUT[DUTS[sobre].tipo] : null;
  return (
    <div style={{ position: 'relative' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: 3 }}>
        {[...DUTS].sort((a, b) => b.prateleira - a.prateleira || a.indice - b.indice).map(d => {
          const i = d.indice;
          const x = f.duts[i];
          const ligado = f.dp[i] && x?.V > 0;
          const fim = FINAL.has(x?.status);
          const cor = fim || ligado ? COR[x.status] ?? COR.aguardando : '#2a3546';
          return (
            <button key={d.id} onClick={() => setAberto(i)} onMouseEnter={() => setSobre(i)} onMouseLeave={() => setSobre(null)}
              style={{ border: sobre === i ? '1px solid #fff' : '1px solid transparent', borderRadius: 3, padding: '3px 0', cursor: 'pointer',
                background: cor, color: fim || ligado ? '#fff' : '#5c6b7a',
                fontSize: 8.5, fontWeight: 700, lineHeight: 1.15, fontFamily: 'ui-monospace, Consolas, monospace' }}>
              <div>{dois(i + 1)}</div>
              <div style={{ fontWeight: 500, opacity: 0.9 }}>{ligado ? fmt(x.P, 1) : x?.status === 'aprovado' ? '✔' : x?.status === 'falhou' ? '✖' : '—'}</div>
            </button>
          );
        })}
      </div>
      {sobre !== null && x0 && (
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: '100%', marginBottom: 6, background: '#05090e', border: '1px solid #22344f',
          borderRadius: 6, padding: '6px 9px', fontSize: 11, lineHeight: 1.5, zIndex: 3, pointerEvents: 'none' }}>
          <b>Posição {dois(sobre + 1)} · {tipo0.categoria}</b>
          <span style={{ marginLeft: 6, color: COR[x0.status] ?? FRACO, fontWeight: 800 }}>{x0.status.replace('_', ' ').toUpperCase()}</span><br />
          {x0.V > 0 ? `${fmt(x0.P, 1)} W (esperado ${fmt(x0.pEsperada, 1)} W) · corpo ${fmt(x0.T, 1)} °C` : `sem alimentação · nominal ${fmt(tipo0.pNomW, 1)} W`}
          {x0.motivo && <div style={{ color: '#ff8787' }}>{x0.motivo}</div>}
          <div style={{ color: FRACO }}>clique para ver o histórico do ciclo</div>
        </div>
      )}
      {aberto !== null && <ProdutoHistorico indice={aberto} aoFechar={() => setAberto(null)} />}
    </div>
  );
}

export function Dashboard() {
  const f = useLoja(s => s.foto);
  const [aberto, setAberto] = useState(false);
  if (!f) return null;
  const noAr = f.boot.esp && f.energizado;
  const manut = f.manutencao && f.estado === 'AGUARDA_START';
  const corEstado = f.estado === 'RODANDO' ? '#40c057' : f.estado === 'EMERGENCIA' ? '#fa5252' : manut ? '#74c0fc' : '#adb5bd';
  const decorrido = f.receita.iniciadaEm != null && f.estado === 'RODANDO' ? f.t - f.receita.iniciadaEm : null;
  const c = f.contagem;
  return (
    <div style={{ width: 380, maxHeight: '100%', overflowY: 'auto', boxSizing: 'border-box', background: FUNDO, color: '#e7f5ff',
      borderRadius: 12, border: `1px solid ${LINHA}`, boxShadow: '0 10px 30px rgba(0,0,0,.3)', padding: 12,
      fontFamily: 'Inter, system-ui, sans-serif', fontSize: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <b style={{ fontSize: 14 }}>CT-650 · Dashboard</b>
        <span style={{ fontSize: 10.5, fontWeight: 800, padding: '2px 7px', borderRadius: 4, background: corEstado, color: '#0b1520' }}>
          {manut ? 'MANUTENÇÃO +25 °C' : NOME_ESTADO[f.estado] ?? f.estado}
        </span>
        {noAr && (
          <button onClick={() => setAberto(true)} title="Abre o registro do ensaio e o relatório"
            style={{ border: 'none', background: f.relatorio ? '#e67700' : '#339af0', color: '#fff', fontWeight: 800, fontSize: 11,
              borderRadius: 5, padding: '3px 8px', cursor: 'pointer' }}>{f.relatorio ? '📋 Relatório' : '⤢ Abrir'}</button>
        )}
        <span style={{ marginLeft: 'auto', fontSize: 11, color: noAr ? '#69db7c' : '#ffd43b' }}>
          {noAr ? '● Wi-Fi · ao vivo' : !f.energizado ? '○ sem energia' : !f.logica ? '○ fontes desligadas (QF4)' : '◌ ESP32 conectando…'}
        </span>
      </div>

      {!noAr ? (
        <div style={{ background: CARTAO, borderRadius: 8, padding: 16, color: FRACO, lineHeight: 1.6, textAlign: 'center' }}>
          O dashboard é servido pelo <b style={{ color: '#e7f5ff' }}>ESP32</b>.<br />
          Ligue a chave geral, o disjuntor geral e os circuitos (o QF4 alimenta as fontes) para ele entrar no ar.
        </div>
      ) : (
        <>
          {f.interrompido && f.estado !== 'RODANDO' && (
            <div style={{ background: '#c92a2a', color: '#fff', borderRadius: 6, padding: '6px 9px', fontWeight: 700, marginBottom: 6 }}>
              ⛔ Ensaio interrompido: {f.interrompido.motivo}
            </div>
          )}
          {f.alarmes.length > 0 && (
            <div style={{ marginBottom: 8 }}>
              {f.alarmes.map(a => (
                <div key={a.id} style={{ background: a.nivel === 'falha' ? '#c92a2a' : '#e67700', color: '#fff', borderRadius: 6,
                  padding: '6px 9px', fontWeight: 700, marginBottom: 4 }}>⚠ {a.texto}</div>
              ))}
            </div>
          )}
          <div style={{ background: CARTAO, borderRadius: 8, padding: '7px 9px', marginBottom: 6 }}>
            <div style={{ fontSize: 10, color: FRACO, textTransform: 'uppercase', letterSpacing: '.06em' }}>Receita · etapa</div>
            <div style={{ fontWeight: 700, fontSize: 13 }}>{f.receita.nome}</div>
            <div style={{ color: FRACO }}>
              {f.estado === 'RODANDO' ? `etapa ${f.receita.idx + 1}/${f.receita.n} · ${f.receita.etapa}`
                : manut ? 'segurando +25 °C até os produtos serem desligados' : 'aguardando INICIAR'}
              {decorrido != null ? ` · ${fmtTempo(decorrido)} de ensaio` : ''}
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6, marginBottom: 6 }}>
            <Valor nome="Ar" valor={fmt(f.leituras['TT-AR'] ?? f.T.ar)} un="°C" cor="#4dabf7" />
            <Valor nome="Setpoint" valor={fmt(f.sp, 0)} un="°C" cor="#ff922b" />
            <Valor nome="Evaporador" valor={fmt(f.leituras['TT-EVAP'] ?? f.T.evap)} un="°C" />
            <Valor nome="Compressor" valor={f.compressor.ligado ? 'ON' : 'off'} un="" cor={f.compressor.ligado ? '#4dabf7' : FRACO} />
            <Valor nome="Resistência" valor={fmt(f.aquecDuty * 100, 0)} un="%" cor={f.aquecDuty > 0.02 ? '#ff922b' : FRACO} />
            <Valor nome="Ventilador" valor={fmt(f.ventilador.rpm, 0)} un="rpm" />
          </div>
          <Tendencia pontos={f.tendencia} />
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, margin: '10px 0 5px' }}>
            <b style={{ fontSize: 12.5 }}>Produtos · medidores PZEM</b>
            <span style={{ marginLeft: 'auto', fontSize: 11, color: FRACO }}>W por posição</span>
          </div>
          <Posicoes f={f} />
          <div style={{ display: 'flex', gap: 10, marginTop: 6, fontSize: 11.5, fontWeight: 700 }}>
            <span style={{ color: COR.aprovado }}>✔ {c.aprovado}</span>
            <span style={{ color: COR.falhou }}>✖ {c.falhou}</span>
            <span style={{ color: COR.em_ensaio }}>◔ {c.em_ensaio}</span>
            <span style={{ color: FRACO }}>⏸ {c.aguardando}</span>
            <span style={{ marginLeft: 'auto', color: '#e7f5ff', fontFamily: 'ui-monospace, Consolas, monospace' }}>
              {fmt(f.potenciaW, 0)} W · {fmt(f.energiaKWh, 2)} kWh
            </span>
          </div>
        </>
      )}
      <div style={{ marginTop: 10 }}>
        <LogEsp embutido />
      </div>
      {aberto && <RegistroEnsaio aoFechar={() => setAberto(false)} />}
    </div>
  );
}
