/* A estação de monitoramento ao lado da cabine: mesa, computador e uma TV
   de 65" com o dashboard do ESP32 AO VIVO, lido da foto do simulador (a
   mesma informação do dashboard do modo simulação). Com o ESP32 fora do ar,
   a TV mostra que está esperando.

   A tela é um canvas 1280 × 720 desenhado a 2 Hz e usado como textura (como
   a tela da IHM): aparece nos efeitos de cinema e em qualquer gravação.
   Em METROS (fora do group de escala 0,001). */

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useLoja } from '../estado/loja.js';
import { DUTS } from '../dados/duts.js';

const W = 1280, H = 720;
const LARGURA_M = 1.43, ALTURA_M = 0.80;
const POSICAO = [-1.95, 0, 0.75];
const ROT_Y = 0.42;

const C = { fundo: '#0d1724', cartao: '#14223a', linha: '#22344f', texto: '#e7f5ff', fraco: '#8fa3b8',
  azul: '#4dabf7', laranja: '#ff922b', verde: '#40c057', vermelho: '#fa5252', apagado: '#2a3546' };
const COR_STATUS = { aguardando: '#5c7a99', em_ensaio: '#339af0', aprovado: '#40c057', falhou: '#fa5252' };
const NOME = { DESLIGADO: 'DESLIGADO', BOOT: 'PARTINDO', AGUARDA_START: 'PRONTO', RODANDO: 'EM ENSAIO', EMERGENCIA: 'EMERGÊNCIA' };
const num = (v, c = 1) => (v == null || Number.isNaN(v) ? '—' : v.toFixed(c).replace('.', ','));
const tempo = s => `${Math.floor(s / 3600)}h${String(Math.floor(s / 60) % 60).padStart(2, '0')}`;
// as 50 posições como no rack: prateleira 5 em cima
const ORDEM = [...DUTS].sort((a, b) => b.prateleira - a.prateleira || a.indice - b.indice).map(d => d.indice);

function caixa(g, x, y, w, h, r, cor) {
  g.fillStyle = cor; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill();
}
function txt(g, s, x, y, { tam = 20, cor = C.texto, peso = 600, alinha = 'left', fonte = 'Segoe UI, Arial, sans-serif' } = {}) {
  g.fillStyle = cor; g.font = `${peso} ${tam}px ${fonte}`; g.textAlign = alinha; g.textBaseline = 'middle'; g.fillText(s, x, y);
}

function desenhar(g, f) {
  g.fillStyle = C.fundo; g.fillRect(0, 0, W, H);
  const noAr = f?.boot?.esp && f?.energizado;
  txt(g, 'CT-650 · Monitoramento do ensaio', 28, 42, { tam: 34, peso: 800 });
  txt(g, noAr ? '● ESP32 · Wi-Fi · ao vivo' : '○ ESP32 fora do ar', W - 28, 42, { tam: 22, cor: noAr ? '#69db7c' : '#ffd43b', alinha: 'right' });
  if (!f || !noAr) {
    txt(g, 'Aguardando o ESP32…', W / 2, H / 2 - 20, { tam: 44, cor: C.fraco, alinha: 'center' });
    txt(g, 'o dashboard entra no ar quando o painel é energizado', W / 2, H / 2 + 30, { tam: 24, cor: C.fraco, alinha: 'center' });
    return;
  }
  const estado = f.manutencao && f.estado === 'AGUARDA_START' ? 'MANUTENÇÃO +25 °C' : NOME[f.estado] ?? f.estado;
  const corEstado = f.estado === 'RODANDO' ? C.verde : f.estado === 'EMERGENCIA' ? C.vermelho : '#adb5bd';
  // o selo do estado logo depois do título
  g.font = '800 34px Segoe UI, Arial, sans-serif'; const xs = 28 + g.measureText('CT-650 · Monitoramento do ensaio').width + 18;
  g.font = '800 22px Segoe UI, Arial, sans-serif'; const lw = g.measureText(estado).width + 28;
  caixa(g, xs, 24, lw, 38, 7, corEstado); txt(g, estado, xs + 14, 43, { tam: 22, peso: 800, cor: '#0b1520' });

  // receita e etapa
  caixa(g, 28, 84, 590, 96, 12, C.cartao);
  txt(g, 'RECEITA · ETAPA', 46, 108, { tam: 16, cor: C.fraco });
  txt(g, f.receita.nome, 46, 138, { tam: 25, peso: 700 });
  const dec = f.receita.iniciadaEm != null && f.estado === 'RODANDO' ? ` · ${tempo(f.t - f.receita.iniciadaEm)} de ensaio` : '';
  txt(g, (f.estado === 'RODANDO' ? `etapa ${f.receita.idx + 1}/${f.receita.n} · ${f.receita.etapa}` : 'aguardando INICIAR') + dec, 46, 166, { tam: 19, cor: C.fraco });

  // valores
  const val = (i, rot, v, un, cor) => {
    const x = 28 + i * 200;
    caixa(g, x, 196, 190, 96, 12, C.cartao);
    txt(g, rot, x + 16, 220, { tam: 16, cor: C.fraco });
    txt(g, v, x + 16, 262, { tam: 38, peso: 800, cor, fonte: 'Consolas, monospace' });
    txt(g, un, x + 176, 266, { tam: 18, cor: C.fraco, alinha: 'right' });
  };
  val(0, 'AR', num(f.leituras['TT-AR'] ?? f.T.ar), '°C', C.azul);
  val(1, 'SETPOINT', num(f.sp, 0), '°C', C.laranja);
  val(2, 'COMPRESSOR', f.compressor.ligado ? 'ON' : 'off', '', f.compressor.ligado ? C.azul : C.fraco);

  // tendência do ar e do setpoint (−30…+90 °C)
  const gx = 28, gy = 308, gw = 590, gh = 300;
  caixa(g, gx, gy, gw, gh, 12, C.cartao);
  txt(g, 'ar (azul) · setpoint (laranja)', gx + 16, gy + 22, { tam: 16, cor: C.fraco });
  const yv = v => gy + gh - 16 - ((v + 30) / 120) * (gh - 50);
  g.strokeStyle = C.linha; g.setLineDash([4, 6]); g.lineWidth = 1.5;
  for (const v of [60, 0, -20]) {
    g.beginPath(); g.moveTo(gx + 10, yv(v)); g.lineTo(gx + gw - 10, yv(v)); g.stroke();
    txt(g, `${v} °C`, gx + gw - 14, yv(v) - 10, { tam: 14, cor: C.fraco, alinha: 'right' });
  }
  g.setLineDash([]);
  const pts = f.tendencia ?? [];
  if (pts.length > 1) {
    const t0 = pts[0].t, t1 = pts.at(-1).t;
    const xv = t => gx + 14 + ((t - t0) / Math.max(1, t1 - t0)) * (gw - 28);
    for (const [k, cor, lw2, tra] of [['sp', C.laranja, 2, [8, 6]], ['ar', C.azul, 3.5, []]]) {
      g.strokeStyle = cor; g.lineWidth = lw2; g.setLineDash(tra); g.beginPath();
      pts.forEach((p, i) => (i ? g.lineTo(xv(p.t), yv(p[k])) : g.moveTo(xv(p.t), yv(p[k]))));
      g.stroke();
    }
    g.setLineDash([]);
  }

  // as 50 posições
  const px = 648, py = 84;
  txt(g, 'Produtos · 50 medidores PZEM', px, py + 14, { tam: 24, peso: 700 });
  txt(g, 'W por posição', W - 28, py + 14, { tam: 17, cor: C.fraco, alinha: 'right' });
  const cw = 58, ch = 66, gap = 3.5;
  ORDEM.forEach((i, k) => {
    const x = px + (k % 10) * (cw + gap), y = py + 40 + Math.floor(k / 10) * (ch + gap);
    const d = f.duts[i];
    const lig = f.dp[i] && d?.V > 0;
    const fim = d?.status === 'aprovado' || d?.status === 'falhou';    // o resultado fica depois do ciclo
    const aceso = lig || fim;
    caixa(g, x, y, cw, ch, 5, !aceso ? C.apagado : COR_STATUS[d.status] ?? COR_STATUS.aguardando);
    txt(g, String(i + 1).padStart(2, '0'), x + cw / 2, y + 22, { tam: 18, peso: 800, alinha: 'center', cor: aceso ? '#fff' : '#5c6b7a', fonte: 'Consolas, monospace' });
    txt(g, lig ? num(d.P) : d?.status === 'aprovado' ? '✔' : d?.status === 'falhou' ? '✖' : '—', x + cw / 2, y + 47, { tam: 17, alinha: 'center', cor: aceso ? '#fff' : '#5c6b7a', fonte: 'Consolas, monospace' });
  });
  const c = f.contagem;
  const yc = py + 40 + 5 * (ch + gap) + 26;
  txt(g, `✔ ${c.aprovado}`, px, yc, { tam: 26, peso: 800, cor: C.verde });
  txt(g, `✖ ${c.falhou}`, px + 110, yc, { tam: 26, peso: 800, cor: C.vermelho });
  txt(g, `◔ ${c.em_ensaio}`, px + 220, yc, { tam: 26, peso: 800, cor: '#339af0' });
  txt(g, `${num(f.potenciaW, 0)} W · ${num(f.energiaKWh, 2)} kWh`, W - 28, yc, { tam: 22, alinha: 'right', fonte: 'Consolas, monospace' });

  // ensaio interrompido, alarme ativo, ou o produto reprovado mais recente
  const al = f.interrompido && f.estado !== 'RODANDO' ? { nivel: 'falha', texto: `Ensaio interrompido: ${f.interrompido.motivo}` } : f.alarmes?.[0];
  const ruim = f.duts.findIndex(d => d.status === 'falhou');
  if (al || ruim >= 0) {
    caixa(g, px, yc + 28, W - 28 - px, 56, 10, al ? (al.nivel === 'falha' ? '#c92a2a' : '#e67700') : '#3b1219');
    const msg = al ? `⚠ ${al.texto}` : `⚠ posição ${String(ruim + 1).padStart(2, '0')} reprovada · ${f.duts[ruim].motivo ?? ''}`;
    txt(g, msg.slice(0, 54), px + 16, yc + 56, { tam: 20, peso: 800, cor: al ? '#fff' : '#ff8787' });
  }
}

export function TvDashboard() {
  const acum = useRef(1);
  const mat = useRef();
  const textura = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);
  useEffect(() => () => textura.dispose(), [textura]);
  // redesenha 2 vezes por segundo (a foto do simulador chega a 4 Hz)
  useFrame((st, dt) => {
    acum.current += dt;
    if (acum.current < 0.5) return;
    acum.current = 0;
    const t = mat.current?.map;           // a textura pelo material (como a tela da IHM)
    if (!t) return;
    desenhar(t.image.getContext('2d'), useLoja.getState().foto);
    t.needsUpdate = true;
    st.invalidate();
  });
  const cinza = '#2b2f35';
  return (
    <group position={POSICAO} rotation={[0, ROT_Y, 0]}>
      {/* mesa */}
      <mesh position={[0, 0.76, 0.1]}><boxGeometry args={[1.6, 0.04, 0.75]} /><meshStandardMaterial color="#d6dbe0" roughness={0.5} /></mesh>
      {[[-0.75, -0.22], [0.75, -0.22], [-0.75, 0.42], [0.75, 0.42]].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 0.37, z]}><boxGeometry args={[0.05, 0.74, 0.05]} /><meshStandardMaterial color="#7d868f" metalness={0.6} roughness={0.4} /></mesh>
      ))}
      {/* computador: monitor (com o dashboard), teclado e gabinete */}
      <group position={[0.45, 0.98, 0.15]} rotation={[0, -0.25, 0]}>
        <mesh><boxGeometry args={[0.55, 0.33, 0.03]} /><meshStandardMaterial color="#15181c" /></mesh>
        <mesh position={[0, 0, 0.017]}><planeGeometry args={[0.52, 0.29]} /><meshBasicMaterial map={textura} toneMapped={false} /></mesh>
      </group>
      <mesh position={[0.45, 0.8, 0.12]}><boxGeometry args={[0.18, 0.04, 0.14]} /><meshStandardMaterial color="#15181c" /></mesh>
      <mesh position={[0.3, 0.785, 0.42]}><boxGeometry args={[0.45, 0.02, 0.15]} /><meshStandardMaterial color="#202326" /></mesh>
      <mesh position={[-0.55, 0.99, 0.0]}><boxGeometry args={[0.2, 0.42, 0.42]} /><meshStandardMaterial color="#202326" /></mesh>
      {/* TV de 65" no pedestal, atrás da mesa */}
      <group position={[0, 1.62, -0.28]}>
        <mesh><boxGeometry args={[LARGURA_M + 0.04, ALTURA_M + 0.04, 0.05]} /><meshStandardMaterial color={cinza} roughness={0.4} metalness={0.3} /></mesh>
        <mesh position={[0, 0, 0.026]}>
          <planeGeometry args={[LARGURA_M, ALTURA_M]} />
          <meshBasicMaterial ref={mat} map={textura} toneMapped={false} />
        </mesh>
      </group>
      <mesh position={[0, 0.6, -0.33]}><boxGeometry args={[0.08, 1.2, 0.06]} /><meshStandardMaterial color={cinza} metalness={0.5} /></mesh>
      <mesh position={[0, 0.02, -0.33]}><boxGeometry args={[0.7, 0.04, 0.45]} /><meshStandardMaterial color={cinza} metalness={0.5} /></mesh>
    </group>
  );
}
