/* A tela da IHM Nextion 7" (800 × 480), desenhada em canvas.

   desenharIhm(ctx, foto, estados, agora) desenha a tela do momento e
   devolve as ZONAS de toque [{ id, x, y, w, h }] — o mesmo desenho vale
   para a textura no 3D e para o toque (uv → pixel → zona).

   Páginas: 'principal' (grandezas, receita, AJUSTES, INICIAR/PARAR) e
   'ajustes' (setpoint frio e quente, tempo de patamar, ciclos, com − e +). */

import { RECEITAS, AJUSTE_PADRAO, LIMITES_AJUSTE, AJUSTES_DA_RECEITA, montarReceita } from '../sim/receitas.js';

export const LARGURA = 800;
export const ALTURA = 480;

const C = { fundo: '#0b1622', painel: '#13243a', linha: '#1f3a5c', texto: '#e7f5ff', fraco: '#7f9bb8', verde: '#2fb344', vermelho: '#e03131', amarelo: '#fab005', azul: '#339af0' };

function ret(g, x, y, w, h, r, cor) {
  g.fillStyle = cor;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}
function txt(g, s, x, y, { tam = 22, cor = C.texto, peso = 600, alinha = 'left' } = {}) {
  g.fillStyle = cor;
  g.font = `${peso} ${tam}px Segoe UI, Arial, sans-serif`;
  g.textAlign = alinha;
  g.textBaseline = 'middle';
  g.fillText(s, x, y);
}
const fmt = (v, c = 1) => (v === undefined || v === null || Number.isNaN(v) ? '—' : v.toFixed(c).replace('.', ','));
const hora = () => new Date().toTimeString().slice(0, 5);

export function desenharIhm(g, foto, est, agora = performance.now(), pagina = 'principal') {
  const zonas = [];
  // quase preto: o preto PURO vira branco no mapeamento de tons AgX do modo cinema
  g.fillStyle = '#05070a';
  g.fillRect(0, 0, LARGURA, ALTURA);
  if (!foto || !est.IHM?.ligado) return zonas;               // tela apagada

  g.fillStyle = C.fundo;
  g.fillRect(0, 0, LARGURA, ALTURA);

  // ── partida: o Arduino ainda carregando ──
  if (!est.CPU?.pronto) {
    txt(g, 'CT-650', 400, 170, { tam: 64, peso: 800, alinha: 'center' });
    txt(g, 'Cabine de ensaio térmico', 400, 225, { tam: 24, cor: C.fraco, alinha: 'center' });
    txt(g, 'Carregando o programa do Arduino…', 400, 300, { tam: 22, alinha: 'center' });
    ret(g, 200, 330, 400, 14, 7, C.linha);
    const p = (agora / 1400) % 1;
    ret(g, 200, 330, 400 * p, 14, 7, C.azul);
    return zonas;
  }

  // ── cabeçalho ──
  ret(g, 0, 0, LARGURA, 54, 0, C.painel);
  const estado = foto.manutencao && foto.estado === 'AGUARDA_START' ? 'MANUTENÇÃO +25 °C'
    : { AGUARDA_START: 'PRONTO', RODANDO: 'EM ENSAIO', EMERGENCIA: 'EMERGÊNCIA', BOOT: 'PARTINDO' }[foto.estado] ?? foto.estado;
  txt(g, `CT-650 · ${estado}`, 18, 27, { tam: 24, peso: 800 });
  const wifi = est.ESP?.pronto;
  txt(g, wifi ? `Wi-Fi ● ${hora()}` : 'Wi-Fi conectando…', 782, 27, { tam: 18, cor: wifi ? C.verde : C.amarelo, alinha: 'right' });

  // tela AJUSTES (durante o ensaio os ajustes ficam travados: volta à principal)
  if (pagina === 'ajustes' && foto.estado !== 'RODANDO') return telaAjustes(g, foto, zonas);

  // ── alarme ──
  const al = foto.alarmes[0];
  let y0 = 62;
  if (al) {
    ret(g, 10, y0, 780, 40, 8, al.nivel === 'falha' ? C.vermelho : C.amarelo);
    txt(g, `⚠ ${al.texto}`, 22, y0 + 20, { tam: 19, cor: '#111', peso: 700 });
    y0 += 48;
  }

  // ── grandezas ──
  const card = (x, rot, val, un, cor = C.texto) => {
    ret(g, x, y0, 185, 92, 10, C.painel);
    txt(g, rot, x + 14, y0 + 22, { tam: 16, cor: C.fraco });
    txt(g, val, x + 14, y0 + 60, { tam: 36, peso: 800, cor });
    txt(g, un, x + 172, y0 + 64, { tam: 16, cor: C.fraco, alinha: 'right' });
  };
  card(10, 'AR', fmt(foto.leituras['TT-AR'] ?? foto.T.ar), '°C');
  card(205, 'SETPOINT', fmt(foto.sp, 0), '°C', C.amarelo);
  card(400, 'COMPRESSOR', foto.compressor.ligado ? 'ON' : 'off', '', foto.compressor.ligado ? C.azul : C.fraco);
  card(595, 'RESISTÊNCIA', fmt(foto.aquecDuty * 100, 0), '%', foto.aquecDuty > 0.02 ? '#ff922b' : C.fraco);
  y0 += 104;

  if (foto.estado === 'RODANDO') {
    ret(g, 10, y0, 780, 120, 10, C.painel);
    txt(g, foto.receita.etapa, 26, y0 + 30, { tam: 26, peso: 800 });
    txt(g, `etapa ${foto.receita.idx + 1}/${foto.receita.n} · ${foto.receita.nome}`, 26, y0 + 66, { tam: 18, cor: C.fraco });
    const c = foto.contagem;
    txt(g, `Produtos: ✔ ${c.aprovado}  ✖ ${c.falhou}  ◔ ${c.em_ensaio}`, 26, y0 + 98, { tam: 20 });
    y0 += 130;
    ret(g, 560, y0, 230, 70, 12, C.vermelho);
    txt(g, '■ PARAR', 675, y0 + 35, { tam: 28, peso: 800, alinha: 'center' });
    zonas.push({ id: 'parar', x: 560, y: y0, w: 230, h: 70 });
    txt(g, `${fmt(foto.potenciaW, 0)} W · ${fmt(foto.energiaKWh, 2)} kWh`, 20, y0 + 35, { tam: 20, cor: C.fraco });
    return zonas;
  }

  // ── tela principal: receita, AJUSTES e INICIAR ──
  txt(g, 'Receita', 14, y0 + 14, { tam: 18, cor: C.fraco });
  Object.keys(RECEITAS).forEach((id, i) => {
    const x = 10 + i * 197, y = y0 + 30;
    const sel = foto.receita.id === id;
    const r = montarReceita(id, foto.ajuste);
    ret(g, x, y, 189, 66, 10, sel ? C.azul : C.painel);
    txt(g, r.nome.replace(/\s*\(.*$/, '').replace('Ciclo frio-quente', 'Ciclo frio/quente'), x + 95, y + 22, { tam: 17, peso: 700, alinha: 'center' });
    txt(g, (r.nome.match(/\((.*)\)/) ?? [])[1] ?? '', x + 95, y + 46, { tam: 14, cor: sel ? '#e7f5ff' : C.fraco, alinha: 'center' });
    zonas.push({ id: `receita:${id}`, x, y, w: 189, h: 66 });
  });
  {
    const x = 601, y = y0 + 30;
    ret(g, x, y, 189, 66, 10, '#3b2f63');
    txt(g, '⚙ AJUSTES', x + 95, y + 22, { tam: 18, peso: 800, alinha: 'center' });
    txt(g, resumoAjuste(foto), x + 95, y + 46, { tam: 14, cor: '#d0bfff', alinha: 'center' });
    zonas.push({ id: 'pagina:ajustes', x, y, w: 189, h: 66 });
  }
  y0 += 108;
  const pode = foto.km0 && !foto.emergencia;
  ret(g, 10, y0, 500, 84, 12, C.painel);
  txt(g, foto.km0 ? 'Comando LIGADO (KM0 selado)' : 'Comando desligado', 26, y0 + 28, { tam: 20, peso: 700, cor: foto.km0 ? C.verde : C.amarelo });
  txt(g, foto.km0 ? 'Pronto para iniciar.' : 'Aperte LIGA (S1) na porta do painel.', 26, y0 + 60, { tam: 17, cor: C.fraco });
  ret(g, 524, y0, 266, 84, 14, pode ? C.verde : '#2b3a4a');
  txt(g, '▶ INICIAR', 657, y0 + 42, { tam: 32, peso: 800, alinha: 'center', cor: pode ? '#fff' : '#6c7f93' });
  if (pode) zonas.push({ id: 'iniciar', x: 524, y: y0, w: 266, h: 84 });
  return zonas;
}

/* o que está diferente do padrão, para o botão AJUSTES */
function resumoAjuste(foto) {
  const a = foto.ajuste ?? AJUSTE_PADRAO;
  const usados = AJUSTES_DA_RECEITA[foto.receita.id] ?? [];
  const p = usados.filter(k => a[k] != null && a[k] !== AJUSTE_PADRAO[k]).map(k => valorAjuste(k, a[k]));
  return p.length ? p.join(' · ') : 'setpoint · tempo · ciclos';
}
function valorAjuste(campo, v) {
  if (v == null) return 'padrão';
  const L = LIMITES_AJUSTE[campo];
  if (campo === 'ciclos') return `${v}×`;
  return `${v > 0 && L.un === '°C' ? '+' : ''}${String(v).replace('-', '−')} ${L.un}`;
}

/* ── tela AJUSTES: os parâmetros da receita com − e + ── */
function telaAjustes(g, foto, zonas) {
  const a = foto.ajuste ?? AJUSTE_PADRAO;
  const usados = AJUSTES_DA_RECEITA[foto.receita.id] ?? [];
  const r = montarReceita(foto.receita.id, a);
  txt(g, 'Ajustes da receita', 18, 84, { tam: 24, peso: 800 });
  txt(g, r.nome, 18, 114, { tam: 17, cor: C.fraco });
  const minPadrao = valorDoAjuste({ receita: foto.receita }, 'patamarMin');
  Object.entries(LIMITES_AJUSTE).forEach(([campo, L], i) => {
    const y = 136 + i * 74;
    const usa = usados.includes(campo);
    ret(g, 10, y, 780, 66, 10, C.painel);
    txt(g, L.nome, 26, y + 22, { tam: 20, peso: 700, cor: usa ? C.texto : '#4c627a' });
    const dica = !usa ? 'não usado nesta receita'
      : campo === 'patamarMin' ? `por patamar · padrão ${minPadrao} min` : campo === 'ciclos' ? 'frio → quente, repetido'
        : `de ${valorAjuste(campo, L.min)} a ${valorAjuste(campo, L.max)}`;
    txt(g, dica, 26, y + 48, { tam: 14, cor: usa ? C.fraco : '#4c627a' });
    const v = valorDoAjuste(foto, campo);
    const btn = (x, s, id, pode) => {
      ret(g, x, y + 7, 76, 52, 10, pode ? C.azul : '#22344f');
      txt(g, s, x + 38, y + 33, { tam: 30, peso: 800, alinha: 'center', cor: pode ? '#fff' : '#4c627a' });
      if (pode) zonas.push({ id, x, y: y + 7, w: 76, h: 52 });
    };
    btn(430, '−', `aj:${campo}:-`, usa && v > L.min);
    txt(g, valorAjuste(campo, v), 610, y + 33, { tam: 28, peso: 800, alinha: 'center', cor: usa ? C.amarelo : '#4c627a' });
    btn(706, '+', `aj:${campo}:+`, usa && v < L.max);
  });
  const y = 434;
  ret(g, 10, y, 230, 42, 10, '#22344f');
  txt(g, '↺ Valores padrão', 125, y + 21, { tam: 18, peso: 700, alinha: 'center' });
  zonas.push({ id: 'aj:padrao', x: 10, y, w: 230, h: 42 });
  ret(g, 560, y, 230, 42, 10, C.verde);
  txt(g, '✔ OK, voltar', 675, y + 21, { tam: 20, peso: 800, alinha: 'center', cor: '#fff' });
  zonas.push({ id: 'pagina:principal', x: 560, y, w: 230, h: 42 });
  return zonas;
}

/* o valor em vigor de um ajuste (o patamar sem ajuste é o da receita) */
export function valorDoAjuste(foto, campo) {
  const minPadrao = (RECEITAS[foto.receita.id].etapas.find(e => e.tipo === 'patamar')?.duracao ?? 0) / 60;
  return foto.ajuste?.[campo] ?? (campo === 'patamarMin' ? minPadrao : AJUSTE_PADRAO[campo]);
}

/* o próximo valor de um ajuste ao tocar − ou + */
export function proximoAjuste(foto, campo, sentido) {
  const L = LIMITES_AJUSTE[campo];
  return Math.min(L.max, Math.max(L.min, valorDoAjuste(foto, campo) + (sentido === '+' ? L.passo : -L.passo)));
}

export function zonaEm(zonas, x, y) {
  return zonas.find(z => x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h)?.id ?? null;
}
