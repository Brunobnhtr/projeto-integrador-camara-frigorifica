/* Confere o gêmeo digital.

   Só o que um script pega e o olho não:
   1. catálogo: ids únicos, preço com fonte que existe, estimativa honesta;
   2. câmara: toda instância aponta para peça que existe e cabe no gabinete;
   3. régua de interface: borne único, origem existe, borne da peça existe;
   4. os 50 produtos: mix soma 50, tipo válido, cabem na célula, sem colisão;
   5. quadros (controle e medição): trilhos cabem, nada sobreposto, portas
      com folga, réguas XP + XQ iguais à XI-01, todo sinal da interface
      atendido, pinos sem repetição, 50 medidores com endereço único;
   6. elétrica: Ib ≤ In ≤ Iz em cada circuito, fontes ≤ 80 %, prateleiras,
      fuga nos DRs dos produtos e o fusível universal das posições;
   7. custos;
   8. simulação: o ciclo completo alcança −20 e +60 °C e termina com
      exatamente os dois defeitos semeados reprovados. */

import { LISTA_PECAS, PECAS } from '../src/gemeo3d/dados/catalogo/index.js';
import { FONTES_PRECO } from '../src/gemeo3d/dados/fontes_preco.js';
import { CAMARA } from '../src/gemeo3d/dados/camara.js';
import { CAMARA_BOM, INSTANCIAS_CAMARA } from '../src/gemeo3d/dados/camara_bom.js';
import { SINAIS_INTERFACE } from '../src/gemeo3d/dados/interface.js';
import { TIPOS_DUT, MIX_DUT } from '../src/gemeo3d/dados/tipos_dut.js';
import { DUTS, DUT_POR_ID, DEFEITOS_SEMEADOS } from '../src/gemeo3d/dados/duts.js';
import { QUADROS, yTrilhos } from '../src/gemeo3d/dados/painel.js';
import { PAINEL_BOM, PAINEL_TRILHOS } from '../src/gemeo3d/dados/painel_bom.js';
import { SAIDAS_RELE, SAIDAS_DIRETAS, ENTRADAS, ANALOGICAS } from '../src/gemeo3d/dados/painel_io.js';
import { alocarCanais } from '../src/gemeo3d/lib/canais.js';
import { calcularEletrica, fmtA } from '../src/gemeo3d/lib/eletrica.js';
import { custoCamara, custoPainel, custoModernizacao, brl } from '../src/gemeo3d/lib/custos.js';
import { FIOS } from '../src/gemeo3d/dados/rede.js';
import { instDoNo, energizacao } from '../src/gemeo3d/lib/rede_grafo.js';
import { estadosVisuais } from '../src/gemeo3d/lib/estados_painel.js';
import { criarGemeo, passoGemeo, fotoGemeo, acoes } from '../src/gemeo3d/sim/index.js';

let erros = 0, avisos = 0;
const err = m => { console.log('  X ' + m); erros++; };
const avi = m => { console.log('  ! ' + m); avisos++; };
const ok = m => console.log('  . ' + m);

/* ── 1. catálogo ──────────────────────────────────────────────────── */
console.log('\n=== catálogo ===');
const vistos = new Set();
for (const p of LISTA_PECAS) {
  if (vistos.has(p.id)) err(`id repetido no catálogo: ${p.id}`);
  vistos.add(p.id);
  const pr = p.preco;
  if (!pr || typeof pr.valor !== 'number' || pr.valor <= 0) { err(`${p.id}: sem preço numérico`); continue; }
  const f = FONTES_PRECO[pr.fonte];
  if (!f) { err(`${p.id}: fonte de preço "${pr.fonte}" não existe em fontes_preco.js`); continue; }
  if (!pr.data) err(`${p.id}: preço sem data`);
  if (f.tipo !== 'cotacao' && pr.estimativa !== true)
    err(`${p.id}: fonte do tipo "${f.tipo}" exige estimativa: true`);
  if (!p.dims || p.dims.length !== 3) err(`${p.id}: dims precisa ser [L, A, P]`);
  const ids = new Set();
  for (const t of p.terminais || []) {
    if (ids.has(t.id)) err(`${p.id}: borne repetido ${t.id}`);
    ids.add(t.id);
  }
}
const conferir = LISTA_PECAS.filter(p => p.conferir).length;
ok(`${LISTA_PECAS.length} peças, ids únicos, todo preço com fonte e data`);
if (conferir) avi(`${conferir} código(s) de fabricante marcados "conferir" no portal antes de comprar ou baixar CAD`);

/* ── 2. câmara ────────────────────────────────────────────────────── */
console.log('\n=== câmara ===');
const ext = CAMARA.externa;
const cav = CAMARA.cavidade;
const dentro = (p, folga = 0) =>
  p[0] >= -ext.w / 2 - folga && p[0] <= ext.w / 2 + folga
  && p[1] >= 0 && p[1] <= ext.h + folga
  && p[2] >= -ext.d / 2 - folga && p[2] <= ext.d / 2 + folga;

const insts = new Set();
for (const l of CAMARA_BOM) {
  if (insts.has(l.inst)) err(`instância repetida: ${l.inst}`);
  insts.add(l.inst);
  if (!PECAS[l.peca]) { err(`${l.inst}: peça "${l.peca}" não existe no catálogo`); continue; }
  // a caixa de interface fica do lado de fora da parede: folga de 200 mm
  if (!dentro(l.pos, 200)) err(`${l.inst} fora do gabinete: [${l.pos}]`);
  if (l.area === 'cavidade' || l.area === 'plenum') {
    const [x, y, z] = l.pos;
    if (x < cav.x0 || x > cav.x1 || y < cav.y0 || y > cav.y1 || z < cav.z0 || z > cav.z1)
      err(`${l.inst} (área ${l.area}) fora da cavidade: [${l.pos}]`);
    if (l.area === 'plenum' && (z < CAMARA.plenum.z0 || z > CAMARA.plenum.z1 + 60))
      err(`${l.inst} declarado no plenum mas fora dele em Z (${z})`);
  }
  if (l.area === 'casa_maquinas' && l.pos[1] > CAMARA.casaMaquinas.h)
    err(`${l.inst} declarado na casa de máquinas mas está em Y = ${l.pos[1]}`);
}
ok(`${CAMARA_BOM.length} instâncias, todas no catálogo e dentro do gabinete`);

/* ── 3. régua de interface ───────────────────────────────────────── */
console.log('\n=== régua de interface câmara ↔ painel ===');
const bornes = new Set();
const sinais = new Set();
for (const s of SINAIS_INTERFACE) {
  if (bornes.has(s.borne)) err(`borne repetido na régua: ${s.borne}`);
  if (sinais.has(s.id)) err(`sinal repetido na régua: ${s.id}`);
  bornes.add(s.borne); sinais.add(s.id);
  if (!s.tipo) err(`${s.id}: sem tipo`);
  const [inst, b] = s.origem;
  if (inst.startsWith('DUT-')) {
    if (!DUT_POR_ID[inst]) err(`${s.id}: origem ${inst} não é um dos 50 produtos`);
    continue;
  }
  const l = INSTANCIAS_CAMARA[inst];
  if (!l) { err(`${s.id}: origem "${inst}" não existe na BOM da câmara`); continue; }
  const p = PECAS[l.peca];
  if (!(p.terminais || []).some(t => t.id === b))
    err(`${s.id}: a peça ${p.id} (${inst}) não tem borne "${b}"`);
}
const porRegua = SINAIS_INTERFACE.reduce((a, s) => (a[s.regua] = (a[s.regua] || 0) + 1, a), {});
ok(`${SINAIS_INTERFACE.length} bornes (${Object.entries(porRegua).map(([k, v]) => `${k} ${v}`).join(' · ')}), todos com origem real`);
const duts50 = SINAIS_INTERFACE.filter(s => s.tipo === 'dut_220vca').length;
if (duts50 !== 50) err(`a régua X4 tem ${duts50} fases de produto, esperado 50`);

/* ── 4. os 50 produtos ───────────────────────────────────────────── */
console.log('\n=== os 50 produtos sob ensaio ===');
const somaMix = Object.values(MIX_DUT).reduce((a, b) => a + b, 0);
if (somaMix !== 50) err(`MIX_DUT soma ${somaMix}, esperado 50`);
if (DUTS.length !== 50) err(`DUTS tem ${DUTS.length} posições, esperado 50`);
const cel = CAMARA.rack.celula;
const ocupadas = new Set();
for (const d of DUTS) {
  const t = TIPOS_DUT[d.tipo];
  if (!t) { err(`${d.id}: tipo "${d.tipo}" não existe`); continue; }
  const [L, A, P] = t.dims;
  if (L > cel.w || P > cel.d || A > cel.h) err(`${d.id} (${d.tipo}) ${L}×${A}×${P} não cabe na célula ${cel.w}×${cel.h}×${cel.d}`);
  const chave = `${d.prateleira}-${d.fileira}-${d.coluna}`;
  if (ocupadas.has(chave)) err(`${d.id}: posição ${chave} ocupada por outro produto`);
  ocupadas.add(chave);
  if (d.pos[1] + A > cav.y1) err(`${d.id} encosta no teto`);
}
for (const [tipo, n] of Object.entries(MIX_DUT)) {
  const real = DUTS.filter(d => d.tipo === tipo).length;
  if (real !== n) err(`mix: ${tipo} declarado ${n}, gerado ${real}`);
}
for (const def of DEFEITOS_SEMEADOS) if (!DUT_POR_ID[def.dut]) err(`defeito semeado em ${def.dut}, que não existe`);
// a prateleira de cima não pode encostar no ventilador
const vt = INSTANCIAS_CAMARA['VT-01'];
const topoRack = Math.max(...DUTS.map(d => d.pos[1] + TIPOS_DUT[d.tipo].dims[1]));
if (topoRack > vt.pos[1] - PECAS[vt.peca].dims[1] / 2)
  avi(`o produto mais alto (Y ${topoRack}) chega à altura do ventilador (base em Y ${vt.pos[1] - PECAS[vt.peca].dims[1] / 2})`);
ok(`50 produtos, ${Object.keys(MIX_DUT).length} tipos, todos cabem na célula e nenhuma posição repetida`);

/* ── 5. quadros ──────────────────────────────────────────────────── */
console.log('\n=== quadros: painel de controle (QP) e medição dos produtos (QM) ===');
const instsPainel = new Set();
for (const l of PAINEL_BOM) {
  if (instsPainel.has(l.inst) || insts.has(l.inst)) err(`instância repetida: ${l.inst}`);
  instsPainel.add(l.inst);
  if (!PECAS[l.peca]) err(`${l.inst}: peça "${l.peca}" não existe no catálogo`);
  if (!QUADROS[l.quadro]) err(`${l.inst}: quadro "${l.quadro}" não existe`);
}
for (const q of Object.values(QUADROS)) {
  const yT = yTrilhos(q);
  if (yT.sobra < 0) err(`${q.id}: os trilhos não cabem na placa (faltam ${(-yT.sobra * q.trilhos.length).toFixed(0)} mm)`);
  for (const tr of q.trilhos) {
    const ls = PAINEL_TRILHOS[q.id][tr.id];
    let fim = -Infinity;
    for (const l of ls) {
      if (l.x0 < fim - 1e-6) err(`${q.id}/${tr.id}: ${l.inst} sobrepõe a peça anterior`);
      fim = l.x1;
      const h = PECAS[l.peca].dims[1];
      if (h > tr.altura + 1e-6) err(`${q.id}/${tr.id}: ${l.inst} tem ${h} mm de altura, o trilho reserva ${tr.altura}`);
    }
    if (fim > q.util.x1) err(`${q.id}/${tr.id} passa da área útil: termina em x = ${fim.toFixed(1)} (limite ${q.util.x1})`);
    else ok(`${q.id}/${tr.id} ${tr.nome}: ${ls.length} peças, sobra ${(q.util.x1 - fim).toFixed(0)} mm`);
  }
  // porta: dentro da folha e sem peças encostando
  const G = q.gabinete;
  const naPorta = PAINEL_BOM.filter(l => l.quadro === q.id && l.area === 'porta');
  for (const l of naPorta) {
    const [w, h] = PECAS[l.peca].dims;
    if (Math.abs(l.pos[0]) + w / 2 > G.w / 2 - 30 || Math.abs(l.pos[1]) + h / 2 > G.h / 2 - 30)
      err(`${q.id} porta: ${l.inst} sai da folha da porta`);
  }
  for (let i = 0; i < naPorta.length; i++) for (let j = i + 1; j < naPorta.length; j++) {
    const a = naPorta[i], b = naPorta[j];
    const [wa, ha] = PECAS[a.peca].dims, [wb, hb] = PECAS[b.peca].dims;
    if (Math.abs(a.pos[0] - b.pos[0]) < (wa + wb) / 2 + 8 && Math.abs(a.pos[1] - b.pos[1]) < (ha + hb) / 2 + 8)
      err(`${q.id} porta: ${a.inst} e ${b.inst} encostam (folga < 8 mm)`);
  }
  ok(`${q.id}: ${naPorta.length} dispositivo(s) na porta, dentro da folha e com folga`);
}
// os dois quadros lado a lado, sem se tocar, e à direita da caixa de interface
const [qp, qm] = [QUADROS.QP, QUADROS.QM];
if (qp.posicao[0] - qp.gabinete.w / 2 < CAMARA.externa.w / 2 + CAMARA.caixaInterface.p)
  err('o painel de controle encosta na caixa de interface da câmara');
if (qm.posicao[0] - qm.gabinete.w / 2 < qp.posicao[0] + qp.gabinete.w / 2 + 20)
  err('o quadro de medição encosta no painel de controle');

// réguas XP (QP, X1–X3) + XQ (QM, X4) = espelho da XI-01, borne a borne
const saida = [...Object.values(PAINEL_TRILHOS.QP), ...Object.values(PAINEL_TRILHOS.QM)].flat()
  .filter(l => l.peca === 'borne-2-5' && /^X[PQ]:X\d:/.test(l.inst)).map(l => l.inst.slice(3));
if (JSON.stringify(saida) !== JSON.stringify(SINAIS_INTERFACE.map(s => s.borne)))
  err('as réguas XP + XQ não repetem a XI-01 da câmara na mesma ordem');
else ok(`réguas XP + XQ = XI-01: ${saida.length} bornes na mesma ordem`);

// todo sinal da interface tem quem atenda nos quadros
const ac = alocarCanais();
const atendidos = new Map();
const marca = (ids, por) => (ids || []).forEach(id => atendidos.set(id, por));
SAIDAS_RELE.forEach(r => marca(r.sinal, r.rele));
SAIDAS_DIRETAS.forEach(o => marca(o.sinal, o.pino));
ENTRADAS.forEach(e => marca(e.sinal, e.entrada));
ANALOGICAS.forEach(a => marca(a.sinal, `${a.pino}/${a.shunt}`));
marca(['CMP-L', 'CMP-N'], 'QF1 + KM1');
marca(['RES-L', 'RES-N'], 'QF2 + KM2 + SSR-01');
marca(['CMP-PE', 'RES-PE', 'VT-PE'], 'barra PE');
marca(['LUZ1-', 'LUZ2-', 'VIS-'], '0 V da PS1');
for (const d of DUTS) marca([`${d.id}-L`], `${ac.duts[d.id].disjuntorPosicao} + ${ac.duts[d.id].medidor}`);
marca([1, 2, 3, 4, 5].map(p => `N-P${p}`), 'neutro do FQ da prateleira');
marca([1, 2, 3, 4, 5].map(p => `PE-P${p}`), 'barra PE do QM');
const semDono = SINAIS_INTERFACE.filter(s => !atendidos.has(s.id)).map(s => s.id);
if (semDono.length) err(`sinais da interface sem ninguém nos quadros: ${semDono.join(', ')}`);
else ok(`os ${SINAIS_INTERFACE.length} sinais da interface têm quem leia, comande ou alimente`);

// pinos do Arduino sem repetição
const pinos = [...SAIDAS_RELE.map(r => r.pino), ...SAIDAS_DIRETAS.map(o => o.pino), ...ENTRADAS.map(e => e.pino), ...ANALOGICAS.map(a => a.pino)];
const repet = pinos.filter((p, i) => pinos.indexOf(p) !== i);
if (repet.length) err(`pino do Arduino usado duas vezes: ${[...new Set(repet)].join(', ')}`);
else ok(`${pinos.length} pinos do Arduino, nenhum repetido`);

// medidores dos produtos (ESP32, RS-485)
const enderecos = new Set();
for (const d of DUTS) {
  const c = ac.duts[d.id];
  if (enderecos.has(c.endereco)) err(`${d.id}: endereço Modbus ${c.endereco} repetido`);
  enderecos.add(c.endereco);
  if (c.endereco < 1 || c.endereco > 247) err(`${d.id}: endereço Modbus ${c.endereco} fora de 1–247`);
  for (const i of [c.medidor, c.disjuntorPosicao, c.disjuntor, c.dr])
    if (!instsPainel.has(i)) err(`${d.id}: ${i} não existe na BOM dos quadros`);
  const linhaMed = PAINEL_BOM.find(l => l.inst === c.medidor);
  if (linhaMed && linhaMed.trilho !== `Q${d.prateleira + 1}`) err(`${d.id}: o medidor ${c.medidor} não está no trilho da prateleira ${d.prateleira}`);
}
for (const [sg, n] of Object.entries(ac.porSegmento)) if (n > 32) err(`segmento RS-485 ${sg} com ${n} medidores (máx. 32)`);
ok(`${ac.medidores} medidores PZEM-016 · endereços 1–${ac.medidores} sem repetição · segmentos `
  + `${Object.entries(ac.porSegmento).map(([k, v]) => `${k}=${v}`).join(' ')} · ${ac.entradasAnalogicas} temperaturas no Arduino`);

/* ── 6. elétrica ─────────────────────────────────────────────────── */
console.log('\n=== dimensionamento elétrico (220 V, NBR 5410) ===');
const E = calcularEletrica();
for (const c of [...E.circuitos, E.geral]) {
  const txt = `${c.id} ${c.desc}: Ib ${fmtA(c.Ib)} ≤ In ${c.curva}${c.In} ≤ Iz ${fmtA(c.Iz)} (${c.secao} mm²)`;
  if (c.ok) ok(txt); else err(txt);
  if (c.okPartida === false) err(`${c.id}: a partida do compressor dispara o disjuntor`);
}
if (!E.dr.ok) err('DR com corrente nominal menor que o disjuntor geral');
for (const f of E.fontes) {
  const txt = `${f.inst} ${f.nome}: ${fmtA(f.carga)} de ${fmtA(f.Iout)} (${(f.uso * 100).toFixed(0)} %)`;
  if (f.ok) ok(txt); else err(`${txt} — passa de 80 %`);
}
for (const p of E.prateleiras) if (!p.ok) err(`${p.id}: ${fmtA(p.Ib)} com disjuntor ${p.curva}${p.In}`);
ok(`prateleiras (220 V): ${E.prateleiras.map(p => `${p.prateleira}=${p.P.toFixed(0)} W/${fmtA(p.Ib)}`).join(' · ')} (C10 cada)`);
for (const d of E.drsProdutos) {
  const txt = `${d.id}: ${d.n} produtos, fuga ≈ ${d.fugaMA.toFixed(1)} mA (limite ${d.limiteMA.toFixed(0)} mA)`;
  if (d.ok) ok(txt); else err(`${txt} — o DR desarmaria à toa`);
}
for (const [t, v] of Object.entries(E.tipos)) {
  if (!v.ok) err(`${t}: ${fmtA(v.iMax)} passa de 80 % do minidisjuntor C ${v.disjuntor} A`);
  if (v.pMax < 0.4) err(`${t}: ${v.pMax.toFixed(2)} W, abaixo do que o PZEM-016 começa a medir (0,4 W)`);
}
ok(`minidisjuntor C 2 A em todas as posições: o maior produto puxa ${fmtA(Math.max(...Object.values(E.tipos).map(v => v.iMax)))}`);

/* ── 6b. rede elétrica (fiação) ──────────────────────────────────── */
console.log('\n=== rede elétrica: fios de borne a borne ===');
const existe = inst => instsPainel.has(inst) || insts.has(inst) || inst.startsWith('XI-01') || /^DUT-\d\d$/.test(inst) || inst === 'CHICOTE' || inst === 'KR';
let pontasRuins = 0;
for (const f of FIOS) for (const no of [f.de, f.para]) if (!existe(instDoNo(no))) { pontasRuins++; if (pontasRuins < 6) err(`${f.id}: ponta ${no} não é peça de nenhuma BOM`); }
const porBorne = new Map();
for (const f of FIOS) for (const no of [f.de, f.para]) porBorne.set(no, (porBorne.get(no) || 0) + 1);
const lotados = [...porBorne.entries()].filter(([no, n]) => n > 3 && !no.startsWith('XI-01'));
if (lotados.length) avi(`${lotados.length} borne(s) com mais de 3 fios (pede ponte/pente): ${lotados.slice(0, 4).map(([no, n]) => `${no}=${n}`).join(', ')}`);
ok(`${FIOS.length} fios, toda ponta numa peça real`);

/* ── 7. custos ───────────────────────────────────────────────────── */
console.log('\n=== custos (estimativa) ===');
const cc = custoCamara(), cp = custoPainel();
ok(`câmara ${brl(cc.total)} · painel + quadro de medição ${brl(cp.total)} · total ${brl(cc.total + cp.total)}`);
const cm = custoModernizacao();
for (const i of cm.itens) if (!i.qtd) err(`modernização: ${i.id} não está na BOM do painel`);
ok(`MODERNIZAÇÃO (o que a fábrica não tem): componentes ${brl(cm.componentes)} + instalação da rede ${brl(cm.instalacao)} = ${brl(cm.total)}`);
ok('  ' + cm.itens.map(i => `${i.qtd}× ${i.id} ${brl(i.total)}`).join(' · '));

/* ── 8. simulação ────────────────────────────────────────────────── */
console.log('\n=== simulação: ciclo −20 / +60 °C ===');
const g = criarGemeo();
acoes.fixarDefeitos(g, true);      // o validador confere os dois defeitos de sempre (o ensaio normal sorteia)
// sequência real: liga Q0 + QG, espera o boot, aperta LIGA (sela o KM0), inicia
if (fotoGemeo(g).estado !== 'DESLIGADO') err('o painel deveria começar desligado');
acoes.ligarPainel(g);
passoGemeo(g, 10);
if (!fotoGemeo(g).boot.esp) err('o ESP32 não terminou de partir em 10 s');
if (acoes.iniciar(g)) err('iniciou sem o comando (KM0) ligado');
if (!acoes.ligarComando(g)) err('LIGA não selou o KM0');
if (!acoes.iniciar(g)) err('não iniciou com o painel ligado e o KM0 selado');
let minAr = Infinity, maxAr = -Infinity, piorDesvio = 0;
let f;
for (let s = 0; s < 6 * 3600; s += 10) {
  passoGemeo(g, 10);
  f = fotoGemeo(g);
  minAr = Math.min(minAr, f.T.ar); maxAr = Math.max(maxAr, f.T.ar);
  if (f.receita.etapa.startsWith('Patamar') && f.receita.tEtapa > 300)
    piorDesvio = Math.max(piorDesvio, Math.abs(f.T.ar - f.sp));
  if (f.receita.concluida) break;
}
if (!f.receita.concluida) err('o ciclo não terminou em 6 h de simulação');
else ok(`ciclo concluído em ${(f.t / 60).toFixed(0)} min, ${f.energiaKWh.toFixed(2)} kWh`);
if (minAr > CAMARA.faixa.min + 1) err(`não chegou a ${CAMARA.faixa.min} °C (mínimo ${minAr.toFixed(1)} °C)`);
if (maxAr < 59) err(`não chegou a +60 °C (máximo ${maxAr.toFixed(1)} °C)`);
if (piorDesvio > 1.0) err(`desvio no patamar de ${piorDesvio.toFixed(2)} K — o controle promete ≤ 1 K`);
else ok(`pior desvio no patamar: ${piorDesvio.toFixed(2)} K`);

// a rede tem de concordar com o simulador: compressor ligado = fio dele energizado
{
  const g2 = criarGemeo();
  acoes.fixarDefeitos(g2, true);
  acoes.ligarPainel(g2); passoGemeo(g2, 10); acoes.ligarComando(g2); acoes.iniciar(g2); passoGemeo(g2, 20);
  const f2 = fotoGemeo(g2);
  const vivos = energizacao(estadosVisuais(f2));
  const fioCmp = FIOS.find(x => x.via === 'camara' && x.para === 'UC-01:L');
  if (f2.compressor.ligado && !vivos.has(fioCmp.id)) err('o compressor está ligado no simulador, mas a rede não energiza o fio dele');
  acoes.socarEmergencia(g2); passoGemeo(g2, 2);
  const vivos2 = energizacao(estadosVisuais(fotoGemeo(g2)));
  if (vivos2.has(fioCmp.id)) err('com a emergência acionada, o fio do compressor continua energizado na rede');
  else ok(`rede e simulador concordam: ${vivos.size} fios energizados rodando; a emergência desenergiza o compressor`);
}

const reprovados = f.duts.filter(d => d.status === 'falhou').map(d => d.id).sort();
const esperados = DEFEITOS_SEMEADOS.map(d => d.dut).sort();
if (JSON.stringify(reprovados) !== JSON.stringify(esperados))
  err(`reprovados ${JSON.stringify(reprovados)}, esperado exatamente os semeados ${JSON.stringify(esperados)}`);
else ok(`${f.contagem.aprovado} aprovados, ${f.contagem.falhou} reprovados — exatamente os defeitos semeados (${esperados.join(', ')})`);

console.log(erros ? `\nFALHOU — ${erros} erro(s), ${avisos} aviso(s)`
                  : `\nOK — gêmeo digital consistente (${avisos} aviso(s))`);
process.exit(erros ? 1 : 0);
