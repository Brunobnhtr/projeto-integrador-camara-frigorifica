/* A janela do monitor serial do ESP32, no modo cinema do vídeo da
   energização (as linhas vêm de lib/log_esp.js). O gerador roda o vídeo
   inteiro; a janela aparece quando a cena pede (loja.video.log.mostrar). */

import { useEffect, useRef, useState } from 'react';
import { useLoja } from '../estado/loja.js';
import { criarLog, passoLog } from '../lib/log_esp.js';
import { estadosComSobreposicao } from '../lib/energia.js';
import { SEQUENCIAS_ENERGIZACAO } from '../lib/cenas/roteiro_energizacao.js';

const COR = {
  info: '#c3d0dc', ok: '#69db7c', alerta: '#ffd43b', falha: '#ff6b6b', dado: '#66d9e8', pedido: '#9fb3c8',
};
const COR_TAG = { MB: '#66d9e8', ARD: '#b197fc', SD: '#ffa94d', ALARME: '#ff6b6b', ALERTA: '#ff6b6b', OK: '#69db7c' };

/* `embutido`: dentro do dashboard do modo simulação (sempre ligado, sem
   flutuar por cima da cena). */
export function LogEsp({ embutido = false }) {
  const ativo = useLoja(s => (embutido ? true : s.energiaVisual && s.video.ativo));
  const mostrar = useLoja(s => embutido || !!s.video.log?.mostrar);
  const [linhas, setLinhas] = useState([]);
  const [pisca, setPisca] = useState(0);
  const [fixa, setFixa] = useState(null);
  const L = useRef(null);
  const injetadoN = useRef(0);

  useEffect(() => {
    if (!ativo) { L.current = null; return undefined; }
    L.current = criarLog();
    injetadoN.current = 0;
    let primeiro = true;                  // limpa o que sobrou do vídeo anterior
    // a sequência segura o ESP32 para acordá-lo na fala? então o boot aparece; senão ele já estava no ar
    const seq = SEQUENCIAS_ENERGIZACAO[useLoja.getState().video.sequencia];
    // embutido no dashboard: se o ESP32 já está no ar quando a janela abre, não repete o boot
    const pularBoot = embutido ? !!useLoja.getState().estados?.ESP?.pronto : !seq?.seguras?.ESP;
    const id = setInterval(() => {
      const s = useLoja.getState();
      if (s.video.pausado) return;
      const log = s.video.log ?? {};
      const injetar = log.n && log.n !== injetadoN.current ? (log.linhas ?? []) : [];
      injetadoN.current = log.n ?? 0;
      const est = estadosComSobreposicao(s.estados, s.video.sobrepor);
      const mudou = passoLog(L.current, { foto: s.foto, est, agora: performance.now(), foco: log.foco ?? null, injetar, pularBoot });
      if (mudou || primeiro) {
        primeiro = false;
        setLinhas([...L.current.linhas]);
        setFixa(L.current.fixa ?? null);
        setPisca(p => p + 1);
      }
    }, 120);
    return () => clearInterval(id);
  }, [ativo, embutido]);

  if (!ativo || !mostrar) return null;
  const caixa = embutido
    ? { position: 'relative', width: '100%', fontSize: 10.5 }
    : { position: 'absolute', left: '2.2vw', top: '16vh', width: 'min(36vw, 600px)', fontSize: 'clamp(10px, 0.78vw, 14px)',
      boxShadow: '0 10px 30px rgba(0,0,0,.45)', animation: 'cineEntra .4s ease' };
  return (
    <div style={{ ...caixa, background: 'rgba(5,10,16,.82)', backdropFilter: 'blur(6px)', border: '1px solid rgba(102,217,232,.35)', borderRadius: 8,
      fontFamily: 'ui-monospace, Consolas, monospace', color: '#c3d0dc', overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', background: 'rgba(102,217,232,.12)',
        borderBottom: '1px solid rgba(102,217,232,.25)', fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 700, letterSpacing: '.04em' }}>
        <span key={pisca} style={{ width: 8, height: 8, borderRadius: 4, background: '#69db7c', boxShadow: '0 0 8px #69db7c',
          animation: 'logPisca .5s ease' }} />
        <span style={{ color: '#e7f5ff' }}>ESP32 · monitor serial</span>
        <span style={{ marginLeft: 'auto', color: '#7f9bb8', fontWeight: 500, fontSize: '.9em' }}>115200 bit/s</span>
      </div>
      <style>{'@keyframes logPisca { from { opacity: .2 } to { opacity: 1 } } @keyframes logLinha { from { opacity: 0; transform: translateX(-8px) } to { opacity: 1; transform: none } }'}</style>
      <div style={{ padding: '6px 10px 8px', minHeight: '9.5em' }}>
        {linhas.map(l => (
          <div key={l.id} style={{ display: 'flex', gap: 8, lineHeight: 1.55, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
            animation: 'logLinha .25s ease', color: COR[l.nivel] ?? COR.info }}>
            <span style={{ color: '#5c7085' }}>{l.h}</span>
            <span style={{ color: COR_TAG[l.tag] ?? '#e7f5ff', minWidth: '4.6em', fontWeight: 700 }}>{l.tag}</span>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{l.texto}</span>
          </div>
        ))}
      </div>
      {fixa && (
        <div key={fixa.id} style={{ display: 'flex', gap: 8, padding: '6px 10px', whiteSpace: 'nowrap', overflow: 'hidden',
          background: fixa.nivel === 'ok' ? 'rgba(105,219,124,.14)' : 'rgba(255,107,107,.16)',
          borderTop: `1px solid ${fixa.nivel === 'ok' ? 'rgba(105,219,124,.45)' : 'rgba(255,107,107,.5)'}`,
          color: COR[fixa.nivel] ?? COR.info, fontWeight: 700, animation: 'logLinha .3s ease' }}>
          <span>{fixa.nivel === 'ok' ? '✓' : '⚠'}</span>
          <span style={{ color: '#9fb3c8', fontWeight: 500 }}>{fixa.h}</span>
          <span>{fixa.tag}</span>
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{fixa.texto}</span>
        </div>
      )}
    </div>
  );
}
