/* O dashboard do ESP32 aberto: o registro do ensaio (o que vai para o cartão)
   e o relatório do fim do ciclo. O relatório mostra SÓ o que foi medido: o
   desvio de cada componente reprovado e o critério — a causa não é deduzida
   (isso é trabalho da análise de falha). Lê foto.registro e foto.relatorio. */

import { useEffect, useRef, useState } from 'react';
import { useLoja } from '../estado/loja.js';

const FUNDO = '#0d1724', CARTAO = '#14223a', LINHA = '#22344f', FRACO = '#8fa3b8', TEXTO = '#e7f5ff';
const COR = { ok: '#69db7c', info: '#c3d0dc', alerta: '#ffd43b', falha: '#ff6b6b' };
const MONO = 'ui-monospace, Consolas, monospace';
const dois = n => String(n).padStart(2, '0');
const hm = s => `${dois(Math.floor(s / 3600))}:${dois(Math.floor(s / 60) % 60)}:${dois(Math.floor(s) % 60)}`;
const um = (v, c = 1) => (v == null ? '—' : v.toFixed(c).replace('.', ','));
/* a classificação objetiva do desvio, só pela medição */
function tipoDesvio(f) {
  if (f.criterio === 'temperatura') return 'Temperatura de corpo acima do máximo do produto';
  if (f.criterio === 'faixa') return 'Ar da câmara fora da faixa do produto';
  if (f.P < 0.05) return `Consumo nulo: 0 W medidos, quando o esperado era ${um(f.pEsperada)} W`;
  return f.desvio > 0
    ? `Consumo acima do esperado: +${Math.round(f.desvio * 100)} % (${um(f.P)} W para ${um(f.pEsperada)} W esperados)`
    : `Consumo abaixo do esperado: ${Math.round(f.desvio * 100)} % (${um(f.P)} W para ${um(f.pEsperada)} W esperados)`;
}

const CRITERIO = {
  potencia: 'Consumo fora da faixa esperada para a temperatura',
  temperatura: 'Temperatura do corpo acima do máximo do produto',
  faixa: 'Ar da câmara fora da faixa especificada do produto',
};

function Registro({ linhas }) {
  const [soFalhas, setSoFalhas] = useState(false);
  const fim = useRef();
  const lista = soFalhas ? linhas.filter(l => l.nivel === 'falha' || l.nivel === 'alerta') : linhas;
  useEffect(() => { fim.current?.scrollIntoView({ block: 'end' }); }, [lista.length]);
  return (
    <>
      <label style={{ display: 'flex', gap: 6, alignItems: 'center', color: FRACO, fontSize: 13, margin: '0 0 8px', cursor: 'pointer' }}>
        <input type="checkbox" checked={soFalhas} onChange={e => setSoFalhas(e.target.checked)} /> mostrar só falhas e alertas
      </label>
      <div style={{ flex: 1, overflowY: 'auto', background: '#05090e', borderRadius: 8, padding: '8px 12px', fontFamily: MONO, fontSize: 13, lineHeight: 1.7 }}>
        {!lista.length && <div style={{ color: FRACO }}>Nada registrado ainda. O registro começa quando o ensaio é iniciado na IHM.</div>}
        {lista.map((l, k) => (
          <div key={k} style={{ display: 'flex', gap: 12, color: COR[l.nivel] ?? COR.info }}>
            <span style={{ color: '#5c7085', flexShrink: 0 }}>{hm(l.rel)}</span>
            <span style={{ flexShrink: 0, width: 60, fontWeight: 700 }}>{{ ok: 'OK', info: 'INFO', alerta: 'ALERTA', falha: 'FALHA' }[l.nivel]}</span>
            <span>{l.texto}</span>
          </div>
        ))}
        <div ref={fim} />
      </div>
    </>
  );
}

function Falha({ f }) {
  const linha = (k, v, cor) => (
    <div style={{ display: 'flex', gap: 12, padding: '3px 0', borderBottom: `1px solid ${LINHA}` }}>
      <span style={{ color: FRACO, width: 150, flexShrink: 0 }}>{k}</span><span style={{ color: cor ?? TEXTO }}>{v}</span>
    </div>
  );
  const valores = f.criterio === 'potencia'
    ? `${um(f.P)} W medidos · esperado ${um(f.pEsperada)} W ±${Math.round(f.tol * 100)} % · desvio ${f.desvio > 0 ? '+' : ''}${Math.round(f.desvio * 100)} %`
    : f.criterio === 'temperatura' ? `corpo a ${um(f.T)} °C · máximo do produto ${f.tMax} °C` : `ar a ${um(f.tAr)} °C`;
  return (
    <div style={{ background: CARTAO, borderRadius: 10, padding: '12px 14px', marginBottom: 10, borderLeft: '4px solid #fa5252' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 6 }}>
        <b style={{ fontSize: 17 }}>Posição {dois(f.posicao)} · {f.categoria}</b>
        <span style={{ color: FRACO, fontSize: 13 }}>{f.nomeTipo}</span>
        <span style={{ marginLeft: 'auto', background: '#fa5252', color: '#0b1520', fontWeight: 800, fontSize: 12, padding: '2px 8px', borderRadius: 4 }}>REPROVADO</span>
      </div>
      {linha('Desvio', tipoDesvio(f), '#ffa8a8')}
      {linha('Quando', `${hm(f.rel)} de ensaio · ${f.etapa}`)}
      {linha('Critério', CRITERIO[f.criterio] ?? f.criterio)}
      {linha('Medição', valores, '#ffd43b')}
      {linha('Condições', `corpo do produto a ${um(f.T)} °C · ar da câmara a ${um(f.tAr)} °C`)}
      {linha('Ação', 'Separar o produto para análise de falha, com este registro (data, hora e medição).', FRACO)}
    </div>
  );
}

function Relatorio({ f }) {
  const r = f.relatorio;
  // ensaio em andamento: as falhas já detectadas
  const parciais = !r ? f.duts.map((d, i) => ({ d, i })).filter(x => x.d.status === 'falhou') : [];
  if (!r) {
    return (
      <div style={{ overflowY: 'auto' }}>
        <div style={{ color: FRACO, marginBottom: 10 }}>
          {f.estado === 'RODANDO' ? 'O relatório completo sai no fim da receita. Falhas detectadas até agora:' : 'Nenhum ensaio concluído ainda. Inicie um ensaio na IHM.'}
        </div>
        {parciais.map(({ d, i }) => (
          <div key={i} style={{ background: CARTAO, borderRadius: 8, padding: '8px 12px', marginBottom: 6, color: '#ffa8a8', fontFamily: MONO, fontSize: 13 }}>
            Posição {dois(i + 1)} · {d.motivo}
          </div>
        ))}
      </div>
    );
  }
  const c = r.contagem;
  return (
    <div style={{ overflowY: 'auto', paddingRight: 4 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 14 }}>
        {[['Receita', r.receita], ['Duração', hm(r.duracao)], r.interrompido ? ['Sem resultado', c.em_ensaio, '#ffd43b'] : ['Aprovados', c.aprovado, '#69db7c'], ['Reprovados', c.falhou, '#ff6b6b']].map(([k, v, cor]) => (
          <div key={k} style={{ background: CARTAO, borderRadius: 8, padding: '8px 12px' }}>
            <div style={{ color: FRACO, fontSize: 12, textTransform: 'uppercase', letterSpacing: '.06em' }}>{k}</div>
            <div style={{ fontWeight: 800, fontSize: k === 'Receita' ? 14 : 24, color: cor ?? TEXTO }}>{v}</div>
          </div>
        ))}
      </div>
      {r.interrompido && (
        <div style={{ background: '#c92a2a', color: '#fff', borderRadius: 8, padding: '10px 14px', marginBottom: 12, fontWeight: 800 }}>
          ⚠ ENSAIO INTERROMPIDO em {hm(r.duracao)}: {r.interrompido}. O ensaio não é válido; os produtos sem reprovação ficam sem resultado e precisam repetir.
        </div>
      )}
      {!r.falhas.length && <div style={{ color: '#69db7c', fontWeight: 700 }}>Nenhum produto reprovou{r.interrompido ? ' até a interrupção' : ' neste ensaio'}.</div>}
      {r.falhas.map(f2 => <Falha key={f2.posicao} f={f2} />)}
    </div>
  );
}

export function RegistroEnsaio({ aoFechar }) {
  const f = useLoja(s => s.foto);
  const [aba, setAba] = useState(f?.relatorio ? 'relatorio' : 'registro');
  useEffect(() => {
    const esc = e => { if (e.key === 'Escape') aoFechar(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [aoFechar]);
  if (!f) return null;
  const botao = (id, nome) => (
    <button onClick={() => setAba(id)} style={{ border: 'none', cursor: 'pointer', padding: '7px 14px', borderRadius: 6, fontWeight: 700,
      background: aba === id ? '#339af0' : CARTAO, color: aba === id ? '#fff' : FRACO }}>{nome}</button>
  );
  return (
    <div onClick={aoFechar} style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(3,8,14,.6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div onClick={e => e.stopPropagation()} style={{ width: 'min(1100px, 92vw)', height: 'min(760px, 88vh)', background: FUNDO, color: TEXTO,
        borderRadius: 14, border: `1px solid ${LINHA}`, boxShadow: '0 20px 60px rgba(0,0,0,.5)', padding: 18, boxSizing: 'border-box',
        display: 'flex', flexDirection: 'column', fontFamily: 'Inter, system-ui, sans-serif', fontSize: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <b style={{ fontSize: 18 }}>CT-650 · Dashboard do ESP32</b>
          {botao('registro', '📜 Registro do ensaio')}
          {botao('relatorio', `📋 Relatório${f.relatorio ? '' : ' (no fim)'}`)}
          <button onClick={aoFechar} style={{ marginLeft: 'auto', border: 'none', background: CARTAO, color: TEXTO, borderRadius: 6, padding: '7px 12px', cursor: 'pointer' }}>✕ Fechar</button>
        </div>
        {aba === 'registro' ? <Registro linhas={f.registro ?? []} /> : <Relatorio f={f} />}
      </div>
    </div>
  );
}
