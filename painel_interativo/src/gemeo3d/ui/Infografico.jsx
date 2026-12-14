/* Infográfico do vídeo: caixas que se abrem no ritmo da fala.

   O roteiro (lib/cenas/roteiro_energizacao.js) manda eventos
   { naPalavra: 'Wi-Fi', tipo: 'info', modelo: 'esp32', passo: 3 }: cada passo
   abre mais uma caixa, as anteriores ficam (um pouco apagadas) e a atual fica
   em destaque. Some na troca de cena.

   Cada modelo é uma lista de caixas; cada caixa tem o que se mexe de verdade
   (barra de boot, ondas de Wi-Fi, relógio indo até a hora certa, o arquivo
   sendo criado, o dashboard montando bloco a bloco). */

import { createElement, useEffect, useState } from 'react';
import { useLoja } from '../estado/loja.js';
import { Dashboard as DashboardEsp } from './Dashboard.jsx';

const AZUL = '#4dabf7';
const CIANO = '#66d9e8';
const VERDE = '#69db7c';
const FRACO = '#9fb3c8';
const MONO = 'ui-monospace, Consolas, monospace';

const CSS = `
@keyframes infoEntra { from { opacity: 0; transform: translateX(28px) scale(.97) } to { opacity: 1; transform: none } }
@keyframes infoBarra { from { width: 0 } to { width: 100% } }
@keyframes infoPisca { 0%,100% { opacity: 1 } 50% { opacity: .25 } }
@keyframes infoOnda { 0% { opacity: 0; transform: scale(.4) } 30% { opacity: .9 } 100% { opacity: 0; transform: scale(1.35) } }
@keyframes infoPacote { from { stroke-dashoffset: 40 } to { stroke-dashoffset: 0 } }
@keyframes infoBloco { from { opacity: 0; transform: translateY(8px) scale(.9) } to { opacity: 1; transform: none } }
@keyframes infoSeta { 0%,100% { transform: translateX(0) } 50% { transform: translateX(-12px) } }
`;

/* texto que "digita" sozinho */
function Digitando({ texto, ms = 28, atraso = 0 }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let i = 0, id;
    const ini = setTimeout(() => { id = setInterval(() => { i += 1; setN(i); if (i >= texto.length) clearInterval(id); }, ms); }, atraso);
    return () => { clearTimeout(ini); clearInterval(id); };
  }, [texto, ms, atraso]);
  return <>{texto.slice(0, n)}<span style={{ opacity: n < texto.length ? 1 : 0, animation: 'infoPisca .8s infinite' }}>▌</span></>;
}

/* ── ESP32: as caixas ───────────────────────────────────────────── */

function Chip() {
  return (
    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
      <svg width="64" height="64" viewBox="0 0 64 64">
        <rect x="10" y="10" width="44" height="44" rx="4" fill="#1b2633" stroke={AZUL} strokeWidth="2" />
        {[16, 24, 32, 40, 48].map(v => (
          <g key={v} stroke="#8ca0b3" strokeWidth="2">
            <line x1={v} y1="3" x2={v} y2="10" /><line x1={v} y1="54" x2={v} y2="61" />
            <line x1="3" y1={v} x2="10" y2={v} /><line x1="54" y1={v} x2="61" y2={v} />
          </g>
        ))}
        <text x="32" y="30" fill="#e7f5ff" fontSize="9" fontWeight="700" textAnchor="middle" fontFamily="sans-serif">ESP32</text>
        <text x="32" y="41" fill={FRACO} fontSize="6" textAnchor="middle" fontFamily="sans-serif">WROOM-32U</text>
        <circle cx="47" cy="17" r="2.6" fill={VERDE} style={{ animation: 'infoPisca 1s infinite' }} />
      </svg>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 800, fontSize: '1.1em' }}>ESP32 acordou</div>
        <div style={{ color: FRACO, fontSize: '.85em' }}>2 núcleos · 240 MHz · Wi-Fi 2,4 GHz</div>
        <div style={{ height: 6, background: 'rgba(255,255,255,.1)', borderRadius: 3, marginTop: 6, overflow: 'hidden' }}>
          <div style={{ height: '100%', background: AZUL, animation: 'infoBarra 1.4s ease-out forwards' }} />
        </div>
        <div style={{ fontFamily: MONO, fontSize: '.78em', color: CIANO, marginTop: 3 }}><Digitando texto="boot ok · firmware 1.4.2" atraso={1300} /></div>
      </div>
    </div>
  );
}

function Funcoes() {
  const selo = (ic, t, s, atraso) => (
    <div style={{ flex: 1, background: 'rgba(77,171,247,.12)', border: `1px solid ${AZUL}55`, borderRadius: 8, padding: '7px 9px',
      animation: `infoBloco .45s ${atraso}s both` }}>
      <div style={{ fontSize: '1.3em' }}>{ic}</div>
      <div style={{ fontWeight: 800 }}>{t}</div>
      <div style={{ color: FRACO, fontSize: '.8em' }}>{s}</div>
    </div>
  );
  return (
    <div style={{ display: 'flex', gap: 8 }}>
      {selo('📈', 'Medição', '50 medidores PZEM pelo RS-485', 0)}
      {selo('💾', 'Registro', 'cada leitura com data e hora', 0.35)}
    </div>
  );
}

function WiFi() {
  const [barras, setBarras] = useState(0);
  useEffect(() => {
    const ids = [1, 2, 3, 4].map(k => setTimeout(() => setBarras(k), 250 * k));
    return () => ids.forEach(clearTimeout);
  }, []);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <svg width="190" height="64" viewBox="0 0 190 64">
        <rect x="4" y="20" width="34" height="26" rx="4" fill="#1b2633" stroke={AZUL} strokeWidth="1.6" />
        <text x="21" y="37" fill="#e7f5ff" fontSize="8" textAnchor="middle" fontFamily="sans-serif">ESP32</text>
        {[0, 0.6, 1.2].map(d => (
          <circle key={d} cx="40" cy="33" r="18" fill="none" stroke={CIANO} strokeWidth="1.6"
            style={{ transformOrigin: '40px 33px', animation: `infoOnda 1.8s ${d}s infinite` }} />
        ))}
        <path d="M46,33 L140,33" stroke={CIANO} strokeWidth="2" strokeDasharray="6 6" style={{ animation: 'infoPacote .6s linear infinite' }} />
        <rect x="140" y="22" width="44" height="22" rx="4" fill="#1b2633" stroke={VERDE} strokeWidth="1.6" />
        <line x1="150" y1="22" x2="146" y2="10" stroke={VERDE} strokeWidth="1.6" /><line x1="174" y1="22" x2="178" y2="10" stroke={VERDE} strokeWidth="1.6" />
        <text x="162" y="37" fill="#e7f5ff" fontSize="7.5" textAnchor="middle" fontFamily="sans-serif">roteador</text>
      </svg>
      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 22 }}>
          {[1, 2, 3, 4].map(k => (
            <div key={k} style={{ width: 6, height: 5 * k + 2, borderRadius: 1, background: barras >= k ? VERDE : 'rgba(255,255,255,.15)', transition: 'background .2s' }} />
          ))}
          <span style={{ marginLeft: 6, fontWeight: 800, color: barras >= 4 ? VERDE : '#ffd43b' }}>{barras >= 4 ? 'conectado' : 'conectando…'}</span>
        </div>
        <div style={{ fontFamily: MONO, fontSize: '.78em', color: FRACO, marginTop: 4 }}>
          rede LAB-ENSAIOS · −58 dBm<br /><Digitando texto="IP 192.168.0.42" atraso={1100} />
        </div>
      </div>
    </div>
  );
}

function Relogio() {
  // os dígitos correm de 00:00:00 até a hora certa e depois andam
  const [t, setT] = useState(0);
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => {
    const t0 = performance.now();
    const id = setInterval(() => { setT(Math.min(1, (performance.now() - t0) / 1200)); setAgora(new Date()); }, 50);
    return () => clearInterval(id);
  }, []);
  const seg = agora.getHours() * 3600 + agora.getMinutes() * 60 + agora.getSeconds();
  const s = Math.round(seg * (1 - (1 - t) ** 3));
  const hh = String(Math.floor(s / 3600)).padStart(2, '0');
  const mm = String(Math.floor(s / 60) % 60).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ fontSize: '1.9em' }}>🌐</div>
      <div style={{ color: CIANO, fontSize: '1.2em' }}>→</div>
      <div style={{ fontFamily: MONO, fontSize: '1.7em', fontWeight: 800, background: '#05090e', color: t < 1 ? '#ffd43b' : VERDE,
        padding: '2px 10px', borderRadius: 6, border: `1px solid ${t < 1 ? '#ffd43b55' : VERDE + '66'}`, letterSpacing: '.05em' }}>
        {hh}:{mm}:{ss}
      </div>
      <div style={{ fontSize: '.82em', color: FRACO, lineHeight: 1.35 }}>
        hora da internet (NTP)<br /><span style={{ color: t < 1 ? FRACO : VERDE, fontWeight: 700 }}>{t < 1 ? 'acertando…' : '✓ relógio DS3231 acertado'}</span>
      </div>
    </div>
  );
}

function Cartao() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <svg width="46" height="58" viewBox="0 0 46 58">
        <path d="M4,2 L32,2 L42,12 L42,56 L4,56 Z" fill="#1b2633" stroke={AZUL} strokeWidth="1.8" />
        {[10, 16, 22, 28].map(x => <rect key={x} x={x} y="5" width="3" height="8" fill="#ffd43b" />)}
        <text x="23" y="38" fill="#e7f5ff" fontSize="9" fontWeight="700" textAnchor="middle" fontFamily="sans-serif">16 GB</text>
      </svg>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 800 }}>cartão microSD montado</div>
        <div style={{ height: 6, background: 'rgba(255,255,255,.1)', borderRadius: 3, margin: '5px 0', overflow: 'hidden' }}>
          <div style={{ height: '100%', width: '6%', background: VERDE, animation: 'infoBarra .9s ease-out' }} />
        </div>
        <div style={{ fontFamily: MONO, fontSize: '.78em', color: CIANO }}>
          15,1 GB livres<br /><Digitando texto="> ENSAIO_0042.csv pronto para gravar" atraso={600} ms={22} />
        </div>
      </div>
    </div>
  );
}

/* um navegador montando o dashboard, bloco a bloco */
function Dashboard() {
  const f = useLoja(s => s.foto);
  const blocos = [
    ['AR', f ? `${(f.leituras?.['TT-AR'] ?? f.T.ar).toFixed(1).replace('.', ',')} °C` : '—', AZUL],
    ['SETPOINT', f ? `${Math.round(f.sp)} °C` : '—', '#ff922b'],
    ['ESTADO', f?.estado === 'RODANDO' ? 'EM ENSAIO' : 'PRONTO', VERDE],
  ];
  return (
    <div style={{ background: '#e9ecef', borderRadius: 8, overflow: 'hidden', border: '1px solid #ced4da' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 8px', background: '#dee2e6' }}>
        {['#ff6b6b', '#ffd43b', '#69db7c'].map(c => <span key={c} style={{ width: 8, height: 8, borderRadius: 4, background: c }} />)}
        <div style={{ flex: 1, background: '#fff', borderRadius: 10, padding: '1px 8px', fontFamily: MONO, fontSize: '.75em', color: '#343a40' }}>
          <Digitando texto="http://192.168.0.42" ms={45} />
        </div>
        <span style={{ fontSize: '.9em' }}>📱💻</span>
      </div>
      <div style={{ background: '#0d1724', padding: 8 }}>
        <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
          {blocos.map(([k, v, c], i) => (
            <div key={k} style={{ flex: 1, background: '#14223a', borderRadius: 5, padding: '4px 6px', animation: `infoBloco .4s ${0.8 + i * 0.3}s both` }}>
              <div style={{ fontSize: '.62em', color: FRACO }}>{k}</div>
              <div style={{ fontFamily: MONO, fontWeight: 800, color: c, fontSize: '.95em' }}>{v}</div>
            </div>
          ))}
        </div>
        <svg viewBox="0 0 200 34" style={{ width: '100%', display: 'block', background: '#14223a', borderRadius: 5, animation: 'infoBloco .4s 1.8s both' }}>
          <path d="M0,24 C30,24 40,8 70,9 S120,26 150,22 S185,12 200,12" fill="none" stroke={AZUL} strokeWidth="1.8"
            strokeDasharray="300" style={{ animation: 'infoPacote 0s', strokeDashoffset: 0 }} />
          <path d="M0,20 L200,20" stroke="#ff922b" strokeDasharray="4 3" strokeWidth="1" />
        </svg>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(25, 1fr)', gap: 2, marginTop: 6 }}>
          {Array.from({ length: 50 }, (_, i) => (
            <div key={i} style={{ aspectRatio: '1', borderRadius: 1.5, background: '#2a3546', animation: `infoBloco .25s ${2.2 + i * 0.025}s both` }} />
          ))}
        </div>
        <div style={{ fontSize: '.66em', color: FRACO, marginTop: 4, animation: 'infoBloco .3s 3.4s both' }}>50 posições · aguardando os produtos</div>
      </div>
    </div>
  );
}

function SetaMonitor() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: CIANO, fontWeight: 800 }}>
      <span style={{ fontSize: '1.8em', animation: 'infoSeta 1s ease-in-out infinite' }}>⬅</span>
      <span>monitor serial: tudo o que o ESP32 faz, linha a linha</span>
    </div>
  );
}

/* o dashboard de verdade do modo simulação, ao vivo, dentro do vídeo */
function DashboardAoVivo() {
  // cabe entre o selo do tempo (em cima) e a legenda (embaixo)
  return <div style={{ margin: '-10px -12px', maxHeight: '58vh', overflow: 'hidden', borderRadius: 10 }}><DashboardEsp /></div>;
}

const MODELOS = {
  dashboard: {
    titulo: 'Dashboard do ESP32 · ao vivo pelo Wi-Fi',
    topo: '19vh',
    caixas: [{ rotulo: 'dashboard', C: DashboardAoVivo }],
  },
  esp32: {
    titulo: 'ESP32 · conectividade',
    caixas: [
      { rotulo: 'acorda', C: Chip },
      { rotulo: 'função', C: Funcoes },
      { rotulo: 'Wi-Fi', C: WiFi },
      { rotulo: 'relógio', C: Relogio },
      { rotulo: 'cartão', C: Cartao },
      { rotulo: 'dashboard', C: Dashboard },
      { rotulo: 'monitor', C: SetaMonitor },
    ],
  },
};

export function Infografico() {
  const info = useLoja(s => s.video.info);
  const m = info && MODELOS[info.modelo];
  if (!m) return null;
  const visiveis = m.caixas.slice(0, info.passo);
  // com muitas caixas abertas, as mais antigas viram uma linha só (cabe na tela)
  const compactas = Math.max(0, visiveis.length - 4);
  return (
    <div style={{ position: 'absolute', right: '2.2vw', top: m.topo ?? '19vh', width: 'min(30vw, 470px)', pointerEvents: 'none',
      fontFamily: 'Inter, system-ui, sans-serif', fontSize: 'clamp(11px, 0.85vw, 15px)', color: '#f1f3f5', zIndex: 5 }}>
      <style>{CSS}</style>
      <div style={{ fontSize: '.72em', fontWeight: 800, letterSpacing: '.14em', color: AZUL, marginBottom: 6 }}>● {m.titulo.toUpperCase()}</div>
      {visiveis.map(({ rotulo, C }, i) => {
        const atual = i === visiveis.length - 1;
        if (i < compactas) {
          return (
            <div key={rotulo} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '3px 10px', marginBottom: 4, borderRadius: 6,
              background: 'rgba(10,20,35,.7)', color: FRACO, fontSize: '.85em' }}>
              <span style={{ color: VERDE }}>✓</span>{rotulo}
            </div>
          );
        }
        return (
          <div key={rotulo} style={{ background: 'rgba(10,20,35,.88)', backdropFilter: 'blur(8px)', borderRadius: 10, padding: '10px 12px',
            marginBottom: 8, border: `1.5px solid ${atual ? AZUL : 'rgba(255,255,255,.08)'}`, opacity: atual ? 1 : 0.72,
            boxShadow: atual ? `0 0 22px ${AZUL}44` : 'none', animation: 'infoEntra .5s ease both', transition: 'opacity .4s, border-color .4s' }}>
            {createElement(C)}
          </div>
        );
      })}
    </div>
  );
}
