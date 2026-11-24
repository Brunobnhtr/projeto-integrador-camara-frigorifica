/* Simulação · operação ("como na vida real"):

   <DicaOperacao/>  o cartão que segue o mouse sobre a peça: o que ela é, o
                    estado agora e o que o clique faz (lib/operacao.js)
   <GuiaPartida/>   o passo a passo da partida, marcado pelo próprio estado
                    da cabine, a velocidade do tempo e o recomeço */

import { useEffect, useState } from 'react';
import { useLoja } from '../estado/loja.js';
import { comandoDaPeca } from '../lib/operacao.js';
import { todasAsPosicoes } from '../estado/modos.js';
import { cartao, titulo, botao } from './estilos.js';

export function DicaOperacao() {
  const hover = useLoja(s => s.hover);
  const operando = useLoja(s => s.modo === 'simulacao' && s.simModo === 'operar' && !s.video.ativo);
  // re-renderiza com o estado que a dica mostra
  useLoja(s => s.foto);
  useLoja(s => s.camadas.portaPainel);
  useLoja(s => s.energia);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  useEffect(() => {
    const mover = e => setPos({ x: e.clientX, y: e.clientY });
    window.addEventListener('pointermove', mover);
    return () => window.removeEventListener('pointermove', mover);
  }, []);
  const c = operando ? comandoDaPeca(hover, useLoja.getState()) : null;
  // a mãozinha do cursor só onde o clique faz alguma coisa
  useEffect(() => {
    const raiz = document.getElementById('gemeo3d-raiz');
    if (raiz) raiz.style.cursor = c?.acao ? 'pointer' : '';
  }, [c?.acao]);
  if (!c) return null;
  const raiz = document.getElementById('gemeo3d-raiz')?.getBoundingClientRect() ?? { left: 0, top: 0, width: innerWidth, height: innerHeight };
  const x = pos.x - raiz.left, y = pos.y - raiz.top;
  const esquerda = x > raiz.width - 300;          // perto da borda direita: abre para a esquerda
  return (
    <div style={{ position: 'absolute', left: esquerda ? undefined : x + 18, right: esquerda ? raiz.width - x + 18 : undefined,
      top: Math.min(y + 14, raiz.height - 140), pointerEvents: 'none', zIndex: 8, maxWidth: 280,
      background: 'rgba(13,23,36,.94)', color: '#e7f5ff', borderRadius: 10, padding: '9px 12px', fontFamily: 'Inter, system-ui, sans-serif',
      fontSize: 12, boxShadow: '0 8px 24px rgba(0,0,0,.35)', borderLeft: `4px solid ${c.cor ?? '#868e96'}` }}>
      <div style={{ fontWeight: 800, fontSize: 13.5 }}>{c.titulo}</div>
      {c.sub && <div style={{ color: '#9fb3c8', marginTop: 1 }}>{c.sub}</div>}
      {c.estado && (
        <div style={{ marginTop: 6, display: 'inline-block', fontWeight: 800, fontSize: 11, padding: '2px 8px', borderRadius: 4,
          background: c.cor ?? '#868e96', color: '#0b1520' }}>{c.estado}</div>
      )}
      {c.linhas?.map(l => <div key={l} style={{ fontFamily: 'ui-monospace, Consolas, monospace', marginTop: 4 }}>{l}</div>)}
      {c.acao && <div style={{ marginTop: 7, color: '#ffd43b', fontWeight: 700 }}>🖱 Clique para {c.acao.rotulo}</div>}
    </div>
  );
}

const VELOCIDADES = [1, 10, 60, 120, 600];

/* os passos da partida, na ordem de quem liga a cabine pela primeira vez */
const fqTodas = f => [1, 2, 3, 4, 5].every(p => f.painel[`FQ-${p}`]);

function passos(f, portaAberta) {
  const todos = (...ks) => ks.every(k => f.painel[k]);
  const qf = todos('QF1', 'QF2', 'QF3', 'QF4', 'QF5');
  const fq = fqTodas(f);
  const nDp = f.dp.filter(Boolean).length;
  return [
    { feito: portaAberta || f.energizado, texto: 'Abra a porta do painel (clique na porta)' },
    { feito: f.painel.QG, texto: 'Ligue o disjuntor geral QG' },
    { feito: qf, texto: 'Ligue os circuitos QF1 a QF5' },
    { feito: f.painel.Q0, texto: 'Gire a chave geral Q0, na porta' },
    { feito: f.boot.arduino && f.boot.esp, texto: 'Espere a IHM, o Arduino e o ESP32 partirem' },
    { feito: fq && nDp > 0, texto: `Ligue as prateleiras FQ e os disjuntores dos produtos (${nDp} de 50)`, posicoes: true },
    { feito: f.km0, texto: 'Feche a porta e aperte LIGA (S1)' },
    { feito: f.estado === 'RODANDO', texto: 'Na IHM: escolha a receita, ajuste setpoint e ciclos em ⚙ AJUSTES e toque INICIAR' },
  ];
}

/* as prateleiras FQ-1…5 e os 50 DP de uma vez (no quadro real, um por um) */
function ligarPosicoes(ligar) {
  const { acao } = useLoja.getState();
  if (ligar) for (let p = 1; p <= 5; p++) acao('definirDisjuntor', `FQ-${p}`, true);
  todasAsPosicoes(ligar);
}

export function GuiaPartida() {
  const f = useLoja(s => s.foto);
  const portaAberta = useLoja(s => s.camadas.portaPainel);
  const velocidade = useLoja(s => s.velocidade);
  if (!f) return null;
  const ps = passos(f, portaAberta);
  const atual = ps.findIndex(p => !p.feito);
  const nDp = f.dp.filter(Boolean).length;
  const { acao, irPara, definirVelocidade } = useLoja.getState();
  return (
    <div style={{ ...cartao, width: 280, boxSizing: 'border-box', maxHeight: '100%', overflowY: 'auto' }}>
      <div style={titulo}>▶ Operação · como na vida real</div>
      <div style={{ fontSize: 12, color: '#495057', lineHeight: 1.45, marginBottom: 8 }}>
        Passe o mouse nas peças para ver o que são e como estão. <b>Clique</b> para operar: disjuntores, chave geral, botões,
        emergência, a porta da câmara e as portas dos quadros. Na IHM, toque nos botões da tela.
      </div>
      <div style={titulo}>Partida da cabine</div>
      <ol style={{ margin: 0, paddingLeft: 0, listStyle: 'none' }}>
        {ps.map((p, i) => (
          <li key={p.texto} style={{ padding: '4px 6px', borderRadius: 6, fontSize: 12,
            background: i === atual ? '#e7f5ff' : 'transparent', color: p.feito ? '#2f9e44' : i === atual ? '#1d3557' : '#868e96',
            fontWeight: i === atual ? 700 : 500 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <span style={{ width: 16, flexShrink: 0 }}>{p.feito ? '✓' : `${i + 1}.`}</span>{p.texto}
            </div>
            {p.posicoes && (
              <div style={{ display: 'flex', gap: 4, margin: '5px 0 2px 24px' }}>
                <button onClick={() => ligarPosicoes(true)} disabled={nDp === 50 && fqTodas(f)}
                  title="Liga as prateleiras FQ-1 a FQ-5 e os 50 disjuntores DP de uma vez"
                  style={{ ...botao(false, '#2f9e44'), flex: 1, fontSize: 11, padding: '3px 6px' }}>⚡ Ligar as 50</button>
                <button onClick={() => ligarPosicoes(false)} disabled={nDp === 0}
                  style={{ ...botao(false), flex: 1, fontSize: 11, padding: '3px 6px' }}>Desligar as 50</button>
              </div>
            )}
          </li>
        ))}
      </ol>
      {f.alarmes.length > 0 && (
        <div style={{ marginTop: 8, background: '#fff5f5', color: '#c92a2a', borderRadius: 6, padding: '6px 8px', fontWeight: 600 }}>
          ⚠ {f.alarmes[0].texto}
        </div>
      )}
      <div style={{ borderTop: '1px solid #e9ecef', marginTop: 10, paddingTop: 8 }}>
        <div style={{ display: 'flex', gap: 3, alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ fontSize: 11, color: '#5c6b7a', marginRight: 2 }}>Tempo</span>
          {VELOCIDADES.map(v => (
            <button key={v} onClick={() => definirVelocidade(v)} style={{ ...botao(velocidade === v), padding: '3px 6px', fontSize: 11 }}>×{v}</button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 4, marginTop: 6 }}>
          <button onClick={() => irPara('ihm')} style={{ ...botao(false), flex: 1, fontSize: 11.5 }}>Ver a porta do painel</button>
          <button onClick={() => irPara('telaIhm')} style={{ ...botao(false), flex: 1, fontSize: 11.5 }}>Ver a IHM</button>
        </div>
        <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
          <button onClick={() => irPara('geral')} style={{ ...botao(false), flex: 1, fontSize: 11.5 }}>Visão geral</button>
          <button onClick={() => acao('prepararPartida')} style={{ ...botao(false, '#c92a2a'), flex: 1, fontSize: 11.5 }}>⟲ Tudo desligado</button>
        </div>
      </div>
    </div>
  );
}
