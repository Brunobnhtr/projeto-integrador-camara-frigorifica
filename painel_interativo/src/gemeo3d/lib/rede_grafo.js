/* O grafo elétrico: por onde a energia passa AGORA.

   Nó = 'INST:borne'. Arestas: os fios (dados/rede.js) e, dentro de cada
   peça, os pares de bornes que conduzem no estado atual (disjuntor fechado,
   contato NA com a bobina energizada, borne de passagem sempre...).

   energizacao(estados) → Set dos fios energizados
   caminho(origem, estados) → busca em profundidade a partir de um borne:
     segue um ramo até onde a energia para (carga ou contato aberto), depois
     volta e segue o próximo — é a ordem da narração.

   JS puro. */

import { FIOS } from '../dados/rede.js';
import { INSTANCIAS_PAINEL } from '../dados/painel_bom.js';
import { INSTANCIAS_CAMARA } from '../dados/camara_bom.js';
import { PECAS } from '../dados/catalogo/index.js';

const INST = { ...INSTANCIAS_CAMARA, ...INSTANCIAS_PAINEL };
export const instDoNo = no => no.slice(0, no.lastIndexOf(':'));
export const borneDoNo = no => no.slice(no.lastIndexOf(':') + 1);

/* tipo funcional da peça de um nó */
export function tipoDe(inst) {
  if (/^K\d+$/.test(inst)) return 'rele';
  if (inst === 'KR') return 'moduloRele';
  if (/^(XP|XQ|X0|XQ0):/.test(inst)) return 'borne';
  if (inst.startsWith('XI-01')) return 'interface';
  if (/^DUT-\d\d$/.test(inst)) return 'produto';
  const l = INST[inst];
  return l ? PECAS[l.peca]?.builder ?? 'desconhecido' : 'desconhecido';
}

/* Pares de bornes que conduzem dentro da peça, no estado atual. */
function conducao(inst, e = {}) {
  const t = tipoDe(inst);
  const fechado = e.fechado !== false && e.fechado !== undefined ? true : !!e.fechado;
  switch (t) {
    case 'borne': case 'interface': return [['1', '2']];
    case 'disjuntorDin': case 'drDin': case 'seccionadoraDin':
      return fechado ? [['1', '2'], ['3', '4']] : [];
    case 'contatorDin': return e.fechado ? [['1', '2'], ['3', '4'], ['13', '14']] : [];
    case 'ssrDissipador': return e.conduzindo ? [['1', '2']] : [];
    case 'medidorPzem': return [['L-IN', 'L-OUT']];
    case 'controladorPorta': return [['9', '10'], ...(e.rele ? [['3', '4']] : [])];
    case 'botao': return inst === 'S2' ? (e.pressionado ? [] : [['11', '12']]) : (e.pressionado ? [['13', '14']] : []);
    case 'emergencia': return e.acionado ? [] : [['11', '12'], ['21', '22']];
    case 'borne_shunt': return [['1', '2']];
    case 'sensorPT100': return [['+', '−']];
    case 'pressostato': return e.fechado === false ? [] : [['1', '2']];
    case 'chavePorta': return e.fechado === false ? [] : [['11', '12'], ['21', '22']];
    case 'fonteDin': return [];
    default: return [];
  }
}

/* KR: cada relé K1–K16 tem COM, NA, NF; nó 'KR:K4-COM' etc. */
function conducaoKR(borne, estados) {
  const m = /^K(\d+)-(COM|NA|NF)$/.exec(borne);
  if (!m) return [];
  const k = `K${m[1]}`;
  const on = !!estados[k]?.bobina;
  // o NF dos relés não é usado: sem bobina, o caminho para no COM
  const par = { COM: on ? 'NA' : null, NA: on ? 'COM' : null, NF: null }[m[2]];
  return par ? [`KR:${k}-${par}`] : [];
}

/* fios por nó */
const ADJ = new Map();
for (const f of FIOS) {
  for (const [a, b] of [[f.de, f.para], [f.para, f.de]]) {
    if (!ADJ.has(a)) ADJ.set(a, []);
    ADJ.get(a).push({ fio: f, outro: b });
  }
}

/* Bornes da régua XI-01: 'XI-01:X1:3' — o próprio nó já é a passagem. */
function internos(no, estados) {
  const inst = instDoNo(no);
  const b = borneDoNo(no);
  if (inst === 'KR') return conducaoKR(b, estados);
  if (inst.startsWith('XI-01')) return [];
  const t = tipoDe(inst);
  const e = estados[inst] ?? {};
  const pares = t === 'borne'
    ? [['1', '2']]
    : (INST[inst] && PECAS[INST[inst].peca]?.id === 'borne-shunt-250') ? [['1', '2']] : conducao(inst, e);
  const r = [];
  for (const [x, y] of pares) {
    if (b === x) r.push(`${inst}:${y}`);
    else if (b === y) r.push(`${inst}:${x}`);
  }
  return r;
}

/* As fontes de energia do sistema, conforme o estado. */
export function fontes(estados) {
  const s = ['X0:L:1', 'X0:N:1'];
  if (estados.PS1?.ligado) s.push('PS1:+V', 'PS1:+V2', 'PS1:-V', 'PS1:-V2');
  if (estados.PS2?.ligado) s.push('PS2:+V', 'PS2:-V');
  if (estados.CPU?.pronto) s.push(...[22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 9, 10].map(d => `CPU:D${d}`), 'CPU:TX1', 'CPU:TX2');
  if (estados.ESP?.pronto) s.push('ESP:GPIO17', 'ESP:GPIO25', 'ESP:GPIO21', 'ESP:GPIO18', 'RS-1:A', 'RS-1:B', 'HUB:S1A', 'HUB:S2A', 'HUB:S3A');
  return s;
}

/* Fios energizados agora (BFS a partir das fontes). */
export function energizacao(estados) {
  const vivos = new Set();
  const vistos = new Set();
  const fila = [...fontes(estados)];
  // o 'X0:L:1' só está vivo se a rede chega: sempre (a rede da fábrica)
  while (fila.length) {
    const no = fila.shift();
    if (vistos.has(no)) continue;
    vistos.add(no);
    for (const { fio, outro } of ADJ.get(no) ?? []) {
      if (fio.pot === 'PE') continue;
      vivos.add(fio.id);
      if (!vistos.has(outro)) fila.push(outro);
    }
    for (const o of internos(no, estados)) if (!vistos.has(o)) fila.push(o);
  }
  // o primeiro trecho dentro da passagem X0 (1 → 2) já fica representado
  return vivos;
}

/* Caminho da energia a partir de um borne, em profundidade.
   Eventos: { tipo: 'fio', fio, de, para }
            { tipo: 'passa', inst, de, para }   (atravessa a peça)
            { tipo: 'para', inst, no, motivo }  ('aberto' | 'carga') */
/* distância (em saltos) de cada nó até a fonte mais próxima, pelo que conduz */
function distancias(estados) {
  const d = new Map();
  const fila = fontes(estados).map(n => [n, 0]);
  while (fila.length) {
    const [no, k] = fila.shift();
    if (d.has(no)) continue;
    d.set(no, k);
    for (const { fio, outro } of ADJ.get(no) ?? []) if (fio.pot !== 'PE' && !d.has(outro)) fila.push([outro, k + 1]);
    for (const o of internos(no, estados)) if (!d.has(o)) fila.push([o, k + 1]);
  }
  return d;
}

export function caminho(origem, estados, { evitar = new Set(), pot } = {}) {
  const eventos = [];
  const vistos = new Set([...evitar]);
  const dist = distancias(estados);
  // só a jusante: a energia não "volta" para a fonte
  const desce = (a, b) => !dist.has(a) || !dist.has(b) || dist.get(b) > dist.get(a);
  const visitar = no => {
    vistos.add(no);
    let saiu = false;
    for (const { fio, outro } of ADJ.get(no) ?? []) {
      if (vistos.has(outro) || fio.pot === 'PE' || !desce(no, outro)) continue;
      if (pot && !pot.includes(fio.pot)) continue;
      saiu = true;
      eventos.push({ tipo: 'fio', fio, de: no, para: outro });
      chegar(outro);
    }
    return saiu;
  };
  const chegar = no => {
    if (vistos.has(no)) return;
    vistos.add(no);
    const inst = instDoNo(no);
    const t0 = tipoDe(inst);
    const b0 = borneDoNo(no);
    const ehChave = CHAVES.has(t0) && !(t0 === 'contatorDin' && (b0 === 'A1' || b0 === 'A2'))
      && !(t0 === 'controladorPorta' && (b0 === '1' || b0 === '2'));
    // carga (fonte, bobina, módulo, sinaleiro...): é narrada ao receber energia, mesmo que o fio continue
    if (no !== origem && !ehChave && !['borne', 'interface', 'desconhecido'].includes(t0)) eventos.push({ tipo: 'para', inst, no, motivo: 'carga' });
    const dentro = internos(no, estados).filter(o => !vistos.has(o) && desce(no, o));
    // primeiro atravessa a peça; depois segue pelos outros fios do mesmo borne (ponte, pente)
    let continuou = false;
    for (const o of dentro) {
      eventos.push({ tipo: 'passa', inst, de: no, para: o });
      vistos.add(o);
      visitar(o);
      continuou = true;
    }
    continuou = visitar(no) || continuou;
    if (!continuou && ehChave) eventos.push({ tipo: 'para', inst, no, motivo: 'aberto' });
  };
  chegar(origem);
  return eventos;
}

const CHAVES = new Set(['disjuntorDin', 'drDin', 'seccionadoraDin', 'contatorDin', 'ssrDissipador', 'rele', 'moduloRele',
  'botao', 'emergencia', 'controladorPorta', 'pressostato', 'chavePorta', 'sensorPT100']);

export const fiosDoNo = no => (ADJ.get(no) ?? []).map(a => a.fio);

/* A peça conduz agora (disjuntor fechado, contato fechado, botão NF solto...)? */
export const conduzAgora = (inst, estados) => conducao(inst, estados[inst] ?? {}).length > 0;
export const ehChave = inst => CHAVES.has(tipoDe(inst));
/* saltos de cada nó até a fonte mais próxima (a ordem em que a energia chega) */
export const distanciasDaFonte = distancias;

/* Caminho mais curto de um borne até outro, pelo que conduz agora.
   Devolve os mesmos eventos de caminho() (só os do trajeto) ou null. */
export function caminhoAte(origem, destino, estados, { pot } = {}) {
  const pai = new Map([[origem, null]]);
  const fila = [origem];
  while (fila.length) {
    const no = fila.shift();
    if (no === destino) break;
    for (const { fio, outro } of ADJ.get(no) ?? []) {
      if (pai.has(outro) || fio.pot === 'PE' || (pot && !pot.includes(fio.pot))) continue;
      pai.set(outro, { de: no, fio });
      fila.push(outro);
    }
    for (const o of internos(no, estados)) {
      if (pai.has(o)) continue;
      pai.set(o, { de: no, passa: instDoNo(no) });
      fila.push(o);
    }
  }
  if (!pai.has(destino)) return null;
  const ev = [];
  for (let no = destino; pai.get(no); no = pai.get(no).de) {
    const p = pai.get(no);
    ev.unshift(p.fio ? { tipo: 'fio', fio: p.fio, de: p.de, para: no } : { tipo: 'passa', inst: p.passa, de: p.de, para: no });
  }
  ev.push({ tipo: 'para', inst: instDoNo(destino), no: destino, motivo: 'carga' });
  return ev;
}
