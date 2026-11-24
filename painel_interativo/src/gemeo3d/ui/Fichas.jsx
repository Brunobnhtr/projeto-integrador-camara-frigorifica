/* Painel direito: ficha da peça ou do produto selecionado — ou, sem
   seleção, o resumo da câmara, do painel e dos custos. */

import { useMemo } from 'react';
import { PECAS } from '../dados/catalogo/index.js';
import { FONTES_PRECO } from '../dados/fontes_preco.js';
import { INSTANCIAS_CAMARA } from '../dados/camara_bom.js';
import { INSTANCIAS_PAINEL } from '../dados/painel_bom.js';
import { SAIDAS_RELE, SAIDAS_DIRETAS, ENTRADAS, ANALOGICAS, SERIAIS, BARRAMENTOS_ESP32, SEGMENTOS_RS485 } from '../dados/painel_io.js';
import { DUTS } from '../dados/duts.js';
import { SINAIS_INTERFACE } from '../dados/interface.js';
import { DUT_POR_ID, DEFEITOS_SEMEADOS } from '../dados/duts.js';
import { TIPOS_DUT } from '../dados/tipos_dut.js';
import { CAMARA } from '../dados/camara.js';
import { alocarCanais } from '../lib/canais.js';
import { custoCamara, custoPainel, brl } from '../lib/custos.js';
import { calcularEletrica, fmtA } from '../lib/eletrica.js';
import { COR_STATUS } from '../dados/cores_status.js';
import { useLoja } from '../estado/loja.js';
import { cartao, titulo, selo, tabela, tdChave, tdValor, fmt, AZUL } from './estilos.js';

const INSTANCIAS = { ...INSTANCIAS_CAMARA, ...INSTANCIAS_PAINEL };
const NOME_STATUS = { aguardando: 'Aguardando', em_ensaio: 'Em ensaio', aprovado: 'Aprovado', falhou: 'Reprovado' };

function Preco({ preco }) {
  const f = FONTES_PRECO[preco.fonte];
  const cor = f?.tipo === 'cotacao' ? '#2f9e44' : f?.tipo === 'anuncio' ? '#1971c2' : '#e67700';
  return (
    <div>
      <div style={{ fontSize: 18, fontWeight: 800, color: AZUL }}>{brl(preco.valor)}</div>
      <span style={selo(cor)}>{preco.estimativa ? 'estimativa' : 'cotação'} · {f?.tipo}</span>
      <span style={{ fontSize: 11, color: '#5c6b7a' }}>{preco.data}</span>
      <div style={{ fontSize: 11, color: '#5c6b7a', marginTop: 3 }}>{f?.descricao}</div>
    </div>
  );
}

function Specs({ specs }) {
  return (
    <table style={tabela}><tbody>
      {Object.entries(specs).map(([k, v]) => (
        <tr key={k}><td style={tdChave}>{k}</td><td style={tdValor}>{v}</td></tr>
      ))}
    </tbody></table>
  );
}

function AoVivoPeca({ inst, foto }) {
  if (!foto) return null;
  const linhas = [];
  const l = foto.leituras?.[inst];
  if (l !== undefined) linhas.push(['Leitura agora', `${fmt(l)} °C`]);
  if (inst === 'UC-01') {
    linhas.push(['Compressor', foto.compressor.ligado ? 'LIGADO' : foto.compressor.pedido ? 'aguardando anticiclo' : 'desligado']);
    linhas.push(['Evaporação (proxy)', `${fmt(foto.T.evap)} °C`]);
    linhas.push(['Horas de compressor', fmt(foto.compressor.horas, 2)]);
  }
  if (inst === 'RA-01') linhas.push(['Potência aplicada', `${fmt(foto.aquecDuty * 100, 0)} % · ${fmt(foto.aquecDuty * 2000, 0)} W`]);
  if (inst === 'VT-01') linhas.push(['Rotação', `${fmt(foto.ventilador.rpm, 0)} rpm`]);
  if (inst === 'PAP') linhas.push(['Contato', foto.compressor.ap ? 'ABERTO — rearme manual' : 'fechado']);
  if (inst === 'PBP') linhas.push(['Contato', foto.compressor.bp ? 'ABERTO' : 'fechado']);
  if (inst === 'SV-01') linhas.push(['Solenoide', foto.compressor.ligado ? 'aberta' : 'fechada']);
  if (inst === 'PORTA' || inst === 'SQ-PORTA') linhas.push(['Porta', foto.portaAberta ? 'ABERTA' : 'fechada']);
  if (inst === 'TT-LIM' && foto.limitadorAtuou) linhas.push(['Limitador', 'ATUOU — rearme manual']);
  if (!linhas.length) return null;
  return (
    <>
      <div style={titulo}>Ao vivo</div>
      <table style={tabela}><tbody>
        {linhas.map(([k, v]) => <tr key={k}><td style={tdChave}>{k}</td><td style={{ ...tdValor, fontWeight: 700 }}>{v}</td></tr>)}
      </tbody></table>
    </>
  );
}

const ELETRICA = calcularEletrica();
const CANAIS = alocarCanais();
const dec = v => String(v).replace('.', ',');

function Tabela({ linhas }) {
  return (
    <table style={tabela}><tbody>
      {linhas.map(([k, v], i) => <tr key={i}><td style={{ ...tdChave, width: '34%' }}>{k}</td><td style={tdValor}>{v}</td></tr>)}
    </tbody></table>
  );
}
const ok = b => <span style={selo(b ? '#2f9e44' : '#e03131')}>{b ? 'OK' : 'NÃO'}</span>;

/* O que só existe para peça do painel: dimensionamento, E/S, canais. */
function DetalhePainel({ inst }) {
  const E = ELETRICA;
  const blocos = [];
  const circ = [...E.circuitos, E.geral].find(c => c.id === inst);
  if (circ) {
    blocos.push(['Dimensionamento (NBR 5410)', [
      ...circ.cargas.map(c => [c.nome, fmtA(c.I)]),
      ['Ib — corrente de projeto', <b key="ib">{fmtA(circ.Ib)}</b>],
      ['In — disjuntor', `${circ.curva}${circ.In} A`],
      ['Iz — cabo', `${dec(circ.secao)} mm² → ${fmtA(circ.Iz)} (B1, 40 °C)`],
      ['Ib ≤ In ≤ Iz', ok(circ.ok)],
      ...(circ.nota ? [['Partida', circ.nota]] : []),
    ]]);
  }
  if (inst === 'DR') blocos.push(['Dimensionamento', [['Sensibilidade', '30 mA'], ['In do DR ≥ disjuntor geral', ok(E.dr.ok)]]]);
  const f = E.fontes.find(x => x.inst === inst);
  if (f) {
    blocos.push([`Carga da fonte — ${f.nome}`, [
      ...f.itens.map(c => [c.nome, fmtA(c.I)]),
      ['Total', <b key="t">{fmtA(f.carga)} de {fmtA(f.Iout)} ({(f.uso * 100).toFixed(0)} %)</b>],
      ['≤ 80 % da nominal', ok(f.ok)],
    ]]);
  }
  const pr = E.prateleiras.find(x => x.id === inst);
  if (pr) {
    blocos.push([`Prateleira ${pr.prateleira} — 220 V`, [
      ['Produtos', `${pr.n} (${pr.P.toFixed(0)} W no pior caso)`], ['Corrente no pior caso (198 V)', <b key="i">{fmtA(pr.Ib)}</b>],
      ['Disjuntor', `${pr.curva}${pr.In} A`], ['Cabo do neutro e da fase', '1,5 mm²'], ['Ib ≤ In ≤ Iz', ok(pr.ok)],
    ]]);
  }
  const drp = E.drsProdutos.find(x => x.id === inst);
  if (drp) {
    blocos.push(['Fuga para a terra', [
      ['Prateleiras', drp.prateleiras.join(', ')], ['Produtos', `${drp.n}`],
      ['Fuga estimada', `${dec(drp.fugaMA.toFixed(1))} mA (≈ 0,25 mA por fonte chaveada)`],
      ['Limite sem desarme à toa', `${dec(drp.limiteMA.toFixed(0))} mA (30 % de ${drp.IDnMA.toFixed(0)} mA)`], ['Dentro do limite', ok(drp.ok)],
    ]]);
  }
  if (/^DP-\d\d$/.test(inst) || /^P-\d\d$/.test(inst)) {
    const d = DUTS[Number(inst.split('-')[1]) - 1];
    const c = CANAIS.duts[d.id];
    const m = E.tipos[d.tipo];
    blocos.push([inst.startsWith('DP') ? 'Posição protegida' : 'Posição medida', [
      ['Produto', `${d.id} · ${TIPOS_DUT[d.tipo].nome}`],
      ['Caminho da fase', `${c.dr} → ${c.disjuntor} → ${c.disjuntorPosicao} (C ${c.disjuntorPosicaoA} A) → ${c.medidor} → XQ:${c.borne} → tomada`],
      ['Pior caso do produto', <span key="pc">{dec(m.pMax.toFixed(1))} W · {fmtA(m.iMax)} (≤ 80 % do disjuntor) {ok(m.ok)}</span>],
      ['Modbus', `endereço ${c.endereco} · segmento ${c.segmento}`],
    ]]);
  }
  if (inst === 'HUB') {
    blocos.push(['Segmentos RS-485', SEGMENTOS_RS485.map(sg => [sg.id,
      `prateleiras ${sg.prateleiras.join(' e ')} · ${CANAIS.porSegmento[sg.id]} medidores (limite 32)`])]);
  }
  if (/^R-\d\d$/.test(inst)) {
    const a = ANALOGICAS.find(x => x.shunt === inst);
    blocos.push(['Laço 4–20 mA', [['Sensor', a.sensor], ['Entrada do Arduino', a.pino], ['Função', a.funcao]]]);
  }
  if (inst.startsWith('XP:') || inst.startsWith('XQ:')) {
    const s = SINAIS_INTERFACE.find(x => inst.endsWith(`:${x.borne}`) && inst.split(':').length === 3);
    if (s) {
      blocos.push(['Ligação', [['Sinal', s.id], ['Tipo', s.tipo],
        ['Na câmara', `XI-01 borne ${s.borne} → ${s.origem.join(' ')}`], ['Função', s.funcao]]]);
    }
  }
  if (inst === 'KR') blocos.push(['Relés de interface', SAIDAS_RELE.map(r => [`${r.rele} (${r.pino})`, r.funcao + (r.via ? ` — ${r.via}` : '')])]);
  if (inst === 'DI-1' || inst === 'DI-2') blocos.push(['Entradas', ENTRADAS.filter(e => e.modulo === inst).map(e => [`${e.entrada} (${e.pino})`, e.funcao])]);
  if (inst === 'CPU') {
    blocos.push(['E/S do Arduino', [
      ['Saídas por relé', `${SAIDAS_RELE.filter(r => r.funcao !== 'reserva').length} em uso de 16 (D22–D37)`],
      ...SAIDAS_DIRETAS.map(o => [o.pino, o.funcao]),
      ['Entradas 24 V', `${ENTRADAS.filter(e => e.funcao !== 'reserva').length} em uso de 16 (D38–D53)`],
      ['Analógicas', `${ANALOGICAS.length} sensores 4–20 mA em A0–A${ANALOGICAS.length - 1}`],
      ...SERIAIS.map(x => [x.de, `${x.para} · ${x.conteudo}`]),
    ]]);
  }
  if (inst === 'ESP') blocos.push(['Barramentos do ESP32', BARRAMENTOS_ESP32.map(b => [b.nome, `${b.pinos} → ${b.liga}`])]);
  if (!blocos.length) return null;
  return blocos.map(([t, ls]) => (
    <div key={t}><div style={titulo}>{t}</div><Tabela linhas={ls} /></div>
  ));
}

function FichaPeca({ inst }) {
  const linha = INSTANCIAS[inst];
  const p = PECAS[linha.peca];
  const foto = useLoja(s => s.foto);
  const doPainel = ['placa', 'porta', 'gabinete'].includes(linha.area);
  const bornes = doPainel ? [] : SINAIS_INTERFACE.filter(s => s.origem[0] === inst);
  return (
    <div>
      <div style={{ fontSize: 11, color: '#5c6b7a', fontWeight: 700 }}>{inst} · {p.categoria}</div>
      <div style={{ fontSize: 15, fontWeight: 800, color: AZUL, lineHeight: 1.25, margin: '2px 0 4px' }}>{p.nome}</div>
      <div style={{ marginBottom: 6 }}>
        <b>{p.fabricante}</b> · <code>{p.codigo}</code>{' '}
        {p.conferir && <span style={selo('#e67700')} title="Confirmar o código no portal do fabricante antes de comprar ou baixar o CAD">conferir código</span>}
      </div>
      {linha.funcao && <div style={{ marginBottom: 6, color: '#344054' }}>📍 {linha.funcao}</div>}
      <AoVivoPeca inst={inst} foto={foto} />
      <DetalhePainel inst={inst} />
      <div style={titulo}>Especificação</div>
      <Specs specs={p.specs} />
      {p.certificacoes?.length > 0 && (
        <div style={{ margin: '6px 0' }}>{p.certificacoes.map(c => <span key={c} style={selo('#495057')}>{c}</span>)}</div>
      )}
      <div style={titulo}>Preço</div>
      <Preco preco={p.preco} />
      {bornes.length > 0 && (
        <>
          <div style={titulo}>Ligação na régua de interface</div>
          <table style={tabela}><tbody>
            {bornes.map(s => (
              <tr key={s.id}><td style={{ ...tdChave, width: '22%' }}><code>{s.borne}</code></td>
                <td style={tdValor}><b>{s.origem[1]}</b> → {s.funcao}</td></tr>
            ))}
          </tbody></table>
        </>
      )}
      <div style={titulo}>Por que está aqui</div>
      <div style={{ color: '#344054', lineHeight: 1.45 }}>{p.descricao}</div>
      <div style={{ marginTop: 8, fontSize: 11, color: '#868e96' }}>
        Modelo 3D: {p.modelo?.glb ? `GLB do fabricante quando disponível (${p.modelo.glb}) · ` : ''}procedural
      </div>
    </div>
  );
}

function BarraDesvio({ medido, esperado, tol }) {
  if (!esperado) return null;
  const desvio = (medido - esperado) / esperado;
  const pos = Math.max(-1, Math.min(1, desvio / (tol * 2)));
  const fora = Math.abs(desvio) > tol;
  return (
    <div style={{ margin: '4px 0 2px' }}>
      <div style={{ position: 'relative', height: 14, background: '#f1f3f5', borderRadius: 7, border: '1px solid #dee2e6' }}>
        <div style={{ position: 'absolute', left: '25%', width: '50%', top: 0, bottom: 0, background: '#d3f9d8', borderRadius: 7 }} />
        <div style={{ position: 'absolute', left: `${50 + pos * 50}%`, top: -2, width: 4, height: 18, marginLeft: -2,
          background: fora ? '#e03131' : '#2f9e44', borderRadius: 2 }} />
      </div>
      <div style={{ fontSize: 11, color: '#5c6b7a' }}>faixa verde = ±{(tol * 100).toFixed(0)} % · desvio {(desvio * 100).toFixed(1)} %</div>
    </div>
  );
}

function FichaDut({ id }) {
  const d = DUT_POR_ID[id];
  const t = TIPOS_DUT[d.tipo];
  const vivo = useLoja(s => s.foto?.duts[d.indice]);
  const canal = CANAIS.duts[id];
  const borne = SINAIS_INTERFACE.find(s => s.id === `${id}-L`);
  const defeito = DEFEITOS_SEMEADOS.find(x => x.dut === id);
  const st = vivo?.status ?? 'aguardando';
  return (
    <div>
      <div style={{ fontSize: 11, color: '#5c6b7a', fontWeight: 700 }}>{id} · produto sob ensaio · {t.categoria}</div>
      <div style={{ fontSize: 15, fontWeight: 800, color: AZUL, lineHeight: 1.25, margin: '2px 0 4px' }}>{t.nome}</div>
      <div style={{ color: '#5c6b7a', marginBottom: 6 }}>repr.: {t.repr} · série <code>{d.serie}</code></div>
      <div style={{ marginBottom: 8 }}>
        <span style={{ ...selo(COR_STATUS[st]), fontSize: 12 }}>{NOME_STATUS[st]}</span>
        {vivo?.motivo && <div style={{ color: '#c92a2a', marginTop: 4, fontWeight: 600 }}>{vivo.motivo}</div>}
      </div>
      <div style={titulo}>Ao vivo — medidor {canal.medidor} (PZEM-016)</div>
      <table style={tabela}><tbody>
        <tr><td style={tdChave}>Corpo do produto</td><td style={{ ...tdValor, fontWeight: 700 }}>{fmt(vivo?.T)} °C</td></tr>
        <tr><td style={tdChave}>Potência medida</td><td style={{ ...tdValor, fontWeight: 700 }}>{fmt(vivo?.P)} W</td></tr>
        <tr><td style={tdChave}>Potência esperada</td><td style={tdValor}>{fmt(vivo?.pEsperada, 2)} W ± {(t.tolP * 100).toFixed(0)} %</td></tr>
        <tr><td style={tdChave}>Tensão · corrente · FP</td><td style={tdValor}>{fmt(vivo?.V, 0)} V · {fmt((vivo?.I ?? 0) * 1000, 0)} mA · {fmt(vivo?.fp, 2)}</td></tr>
      </tbody></table>
      <BarraDesvio medido={vivo?.P ?? 0} esperado={vivo?.pEsperada ?? 0} tol={t.tolP} />
      <div style={titulo}>Onde está, como é energizado e medido</div>
      <table style={tabela}><tbody>
        <tr><td style={tdChave}>Posição</td><td style={tdValor}>prateleira {d.prateleira} · fileira {d.fileira} · coluna {d.coluna} · tomada 220 V</td></tr>
        <tr><td style={tdChave}>Energia</td><td style={tdValor}>QF5 → <code>{canal.dr}</code> → <code>{canal.disjuntor}</code> → minidisjuntor <code>{canal.disjuntorPosicao}</code> (C {canal.disjuntorPosicaoA} A)</td></tr>
        <tr><td style={tdChave}>Medição (ESP32)</td><td style={tdValor}><code>{canal.medidor}</code> · Modbus {canal.endereco} · segmento {canal.segmento}</td></tr>
        <tr><td style={tdChave}>Bornes</td><td style={tdValor}>quadro <code>XQ:{borne?.borne}</code> → câmara <code>XI-01 {borne?.borne}</code> · neutro <code>{d.neutro}</code></td></tr>
      </tbody></table>
      <div style={titulo}>Especificação do produto</div>
      <table style={tabela}><tbody>
        <tr><td style={tdChave}>Faixa de operação</td><td style={tdValor}>{t.faixa[0]} … +{t.faixa[1]} °C</td></tr>
        <tr><td style={tdChave}>Corpo máximo</td><td style={tdValor}>{t.tMaxCorpo} °C</td></tr>
        <tr><td style={tdChave}>Alimentação</td><td style={tdValor}>bivolt 100–240 Vca (ensaio em 220 V)</td></tr>
        <tr><td style={tdChave}>Consumo nominal</td><td style={tdValor}>{fmt(t.pNomW)} W · FP {fmt(t.fp, 2)} · aprova com ±{(t.tolP * 100).toFixed(0)} %</td></tr>
        <tr><td style={tdChave}>Carga de ensaio</td><td style={tdValor}>{t.carga}</td></tr>
      </tbody></table>
      {defeito && (
        <div style={{ marginTop: 8, padding: 8, borderRadius: 6, background: '#fff4e6', border: '1px solid #ffd8a8', fontSize: 11.5 }}>
          <b>Defeito semeado para a demonstração:</b> {defeito.descricao}
        </div>
      )}
    </div>
  );
}

const NOME_CAT = {
  gabinete: 'Gabinete e montagem', ihm: 'IHM Nextion', controle: 'Arduino', conectividade: 'ESP32, antena e registro',
  alimentacao: 'Fontes', protecao: 'Proteção (disjuntores, DR, fusíveis)', potencia: 'Contatores e SSR', seguranca: 'Segurança',
  medicao: 'Medição dos 50 produtos (PZEM-016)', interface: 'Relés de interface e entradas', bornes: 'Bornes', sinalizacao: 'Sinaleiros',
  comando: 'Botões', comunicacao: 'Comunicação',
};

function Resumo() {
  const cam = useMemo(() => custoCamara(), []);
  const pai = useMemo(() => custoPainel(), []);
  const E = ELETRICA;
  const cats = Object.entries(pai.porCategoria).sort((a, b) => b[1] - a[1]);
  return (
    <div>
      <div style={{ fontSize: 15, fontWeight: 800, color: AZUL }}>{CAMARA.nome}</div>
      <div style={{ color: '#5c6b7a', marginBottom: 8 }}>
        {CAMARA.volumeL} L · {CAMARA.faixa.min} a +{CAMARA.faixa.max} °C · 220 V monofásico · 50 produtos energizados
      </div>
      <div style={{ padding: 8, borderRadius: 8, background: '#e7f5ff', border: '1px solid #a5d8ff', marginBottom: 8, lineHeight: 1.45 }}>
        <b>Arduino no comando, ESP32 na conectividade.</b> O Arduino Mega (o que a fábrica já usa) roda o ciclo
        térmico, os relés de interface e a IHM local. O ESP32 lê os 50 medidores de energia dos produtos
        (um PZEM-016 por posição, na entrada de 220 V), grava o registro e serve o dashboard pelo Wi-Fi.
        Emergência, limitador e pressostato são ligados por fio.
      </div>
      <div style={titulo}>Custos (estimativa)</div>
      <table style={tabela}><tbody>
        <tr><td style={tdChave}>Câmara</td><td style={{ ...tdValor, fontWeight: 700 }}>{brl(cam.total)}</td></tr>
        <tr><td style={tdChave}>Painel + quadro de medição</td><td style={{ ...tdValor, fontWeight: 700 }}>{brl(pai.total)}</td></tr>
        <tr><td style={tdChave}>Total</td><td style={{ ...tdValor, fontWeight: 800, color: AZUL }}>{brl(cam.total + pai.total)}</td></tr>
      </tbody></table>
      <details style={{ margin: '4px 0 8px' }}>
        <summary style={{ cursor: 'pointer', fontSize: 12, color: '#1971c2' }}>painel por categoria</summary>
        <table style={tabela}><tbody>
          {cats.map(([c, v]) => <tr key={c}><td style={tdChave}>{NOME_CAT[c] ?? c}</td><td style={tdValor}>{brl(v)}</td></tr>)}
        </tbody></table>
      </details>
      <div style={{ fontSize: 11, color: '#868e96', marginBottom: 8 }}>Os produtos ensaiados são do cliente e não entram na conta.</div>
      <div style={titulo}>Elétrica (220 V)</div>
      <div style={{ lineHeight: 1.55 }}>
        Alimentador {fmtA(E.geral.Ib)} → disjuntor C{E.geral.In} A, cabo 4 mm² {ok(E.geral.ok && E.dr.ok)}<br />
        DR 30 mA da câmara e do painel (QF1–QF4) · QF5 sai antes dele, sem DR em série<br />
        Circuitos QF1–QF5 {ok(E.circuitos.every(c => c.ok))} · fontes {ok(E.fontes.every(f => f.ok))}<br />
        Produtos: {E.pProdutos.toFixed(0)} W / {fmtA(E.iProdutos)} em 220 V · 2 DRs próprios, 5 disjuntores de prateleira, 50 minidisjuntores C 2 A
        {' '}{ok(E.prateleiras.every(p => p.ok) && E.drsProdutos.every(d => d.ok))}
      </div>
      <div style={{ ...titulo, marginTop: 10 }}>Como usar</div>
      <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.5, color: '#344054' }}>
        <li>Clique em qualquer peça, borne ou produto para ver a ficha.</li>
        <li>Duplo clique na porta da câmara abre e fecha (o simulador sente); no gabinete de um quadro, abre e fecha as portas dos quadros.</li>
        <li><b>Iniciar</b> roda o ciclo −20 / +60 °C; a cor da placa sob cada produto é o status.</li>
      </ul>
    </div>
  );
}

export function PainelFicha() {
  const sel = useLoja(s => s.selecionado);
  return (
    <div style={{ ...cartao, width: 340, maxHeight: '100%', overflowY: 'auto', boxSizing: 'border-box' }}>
      {sel && (
        <button onClick={() => useLoja.getState().selecionar(null)}
          style={{ float: 'right', border: 'none', background: 'none', cursor: 'pointer', fontSize: 16, color: '#868e96' }}
          title="Fechar">✕</button>
      )}
      {!sel && <Resumo />}
      {sel?.tipo === 'peca' && <FichaPeca inst={sel.inst} />}
      {sel?.tipo === 'dut' && <FichaDut id={sel.id} />}
    </div>
  );
}
