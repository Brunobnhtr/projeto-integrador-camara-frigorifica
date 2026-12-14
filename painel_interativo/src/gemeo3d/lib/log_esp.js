/* O monitor serial do ESP32 no vídeo da energização: as linhas que o
   firmware imprimiria, tiradas do estado do simulador.

     BOOT/WIFI/NTP/RTC/SD/UART  quando o ESP32 acorda
     MB      Modbus RTU no RS-485: quantos medidores respondem, a leitura de
             cada um (um por vez, em rodízio) e quem parou de responder
     ARD     o que o Arduino manda pela serial (etapa, temperaturas, eventos)
     SD      as linhas gravadas no cartão durante o ensaio
     ALARME  alarmes do simulador; OK quando normalizam
     ALERTA  produto reprovado (o motivo é o do simulador)

   O vídeo pode pôr um medidor em foco (só ele é lido, com a pergunta e a
   resposta) e injetar linhas próprias.

   As leituras são as do gêmeo (sim/duts.js); os nomes de rede, IP e arquivo
   são de exemplo. JS puro. */

const dois = n => String(n).padStart(2, '0');
const num = (v, c) => v.toFixed(c).replace('.', ',');
const relogio = d => d.toLocaleTimeString('pt-BR', { hour12: false });
const MAX_LINHAS = 10;
const ARQUIVO = 'ENSAIO_0042.csv';

const POLL_MS = 420;
const ARD_MS = 6000;
const SD_MS = 4500;
const ESTAVEL_MS = 900;

// eventos do simulador que o Arduino não manda ao ESP32 (manobras de disjuntor)
const SO_MANOBRA = /^(DP-|FQ-|QF|DR|Q0|QG|Chave geral|Primeira partida|Falha (injetada|removida))/;
const decimal = s => String(s).replace(/(\d)\.(\d)/g, '$1,$2');
// eventos que já viram linha de ALARME
const VIRA_ALARME = /^(EMERGÊNCIA|Limitador de sobre|Pressostato de ALTA)/;

export function criarLog() {
  return {
    linhas: [], fila: [], n: 0,
    esp: false, comunicando: new Set(), contagemAvisada: 0, mudouEm: 0,
    rr: 0, tPoll: 0, tArd: 0, tSd: 0, nSd: 0, pedido: false,
    eventoVisto: null, alarmes: new Map(), reprovados: new Set(), estado: null,
  };
}

function por(L, tag, texto, nivel = 'info', em = 0) { L.fila.push({ em, tag, texto, nivel }); }

function bootDoEsp(L, agora) {
  const d = new Date();
  const data = `${d.toLocaleDateString('pt-BR')} ${relogio(d)}`;
  [
    ['BOOT', 'ESP32 · CT-650 · firmware 1.4.2', 'info'],
    ['WIFI', 'conectando à rede "LAB-ENSAIOS"…', 'info'],
    ['WIFI', 'conectado · IP 192.168.0.42 · sinal −58 dBm', 'ok'],
    ['NTP', `hora da internet: ${data}`, 'ok'],
    ['RTC', 'relógio DS3231 acertado', 'ok'],
    ['SD', 'cartão 16 GB montado · 15,1 GB livres', 'ok'],
    ['UART', 'Arduino na linha · 115200 bit/s', 'ok'],
    ['RS485', 'barramento pronto · Modbus RTU · 9600 bit/s', 'info'],
  ].forEach(([tag, texto, nivel], k) => por(L, tag, texto, nivel, agora + 250 + k * 420));
}

function leitura(foto, i) {
  const d = foto?.duts?.[i];
  if (!d || !d.V) return null;
  return `${num(d.V, 1)} V · ${num(d.I, 3)} A · ${num(d.P, 1)} W · FP ${num(d.fp, 2)}`;
}

/* Um passo. `est`: estados visuais com o que o vídeo sobrepõe;
   `foco`: 'P-01' (só ele é lido) ou null; `injetar`: linhas do vídeo;
   `pularBoot`: o ESP32 já estava no ar antes do vídeo (as manobras LIGA e
   INICIAR) — sem as linhas de boot. */
export function passoLog(L, { foto, est, agora, foco = null, injetar = [], pularBoot = false }) {
  for (const l of injetar) por(L, l.tag ?? 'INFO', l.texto, l.nivel ?? 'info', agora + (l.atrasoMs ?? 0));

  const esp = !!est.ESP?.pronto;
  if (pularBoot && L.n === 0 && !L.fila.length && L.eventoVisto === null && esp) L.esp = true;
  if (esp && !L.esp) bootDoEsp(L, agora);
  if (!esp && L.esp) por(L, 'BOOT', 'ESP32 sem energia', 'falha', agora);
  L.esp = esp;

  if (esp && foto) {
    const tFila = Math.max(agora, ...L.fila.map(x => x.em));   // depois do que já está na fila
    const boot = L.fila.some(x => x.tag === 'BOOT' || x.tag === 'RS485');

    // quem responde no RS-485
    const agoraCom = new Set();
    for (let i = 0; i < 50; i++) if (est[`P-${dois(i + 1)}`]?.comunicando) agoraCom.add(i);
    const perdidos = [...L.comunicando].filter(i => !agoraCom.has(i)).sort((a, b) => a - b);
    if (perdidos.length > 3) {
      // vários de uma vez (desligaram a prateleira ou todas as posições): uma linha só
      por(L, 'MB', `${perdidos.length} medidores sem resposta (P-${dois(perdidos[0] + 1)} … P-${dois(perdidos.at(-1) + 1)}) · posições sem energia`, 'falha', tFila);
    } else {
      for (const i of perdidos) por(L, 'MB', `P-${dois(i + 1)} sem resposta (3 tentativas) · posição sem energia`, 'falha', tFila);
    }
    if (agoraCom.size !== L.comunicando.size) L.mudouEm = agora;
    L.comunicando = agoraCom;
    if (!boot && agora - L.mudouEm > ESTAVEL_MS && agoraCom.size > L.contagemAvisada) {
      por(L, 'MB', `${agoraCom.size} de 50 medidores respondendo`, agoraCom.size === 50 ? 'ok' : 'info', tFila);
    }
    if (!boot && agora - L.mudouEm > ESTAVEL_MS) L.contagemAvisada = agoraCom.size;

    // leitura de um medidor por vez. O ESP32 lê os medidores o tempo todo (o
    // dashboard mostra os valores ao vivo), mas só imprime cada leitura no
    // serial durante o ensaio; fora dele, só as mudanças. O foco do vídeo
    // sempre aparece.
    const iFoco = foco ? Number(foco.slice(2)) - 1 : null;
    const imprimeLeituras = foto.estado === 'RODANDO' || iFoco !== null;
    if (!boot && imprimeLeituras && agoraCom.size && agora - L.tPoll >= POLL_MS) {
      L.tPoll = agora;
      let i;
      if (iFoco !== null && agoraCom.has(iFoco)) i = iFoco;
      else {
        const lista = [...agoraCom].sort((a, b) => a - b);
        i = lista[L.rr % lista.length];
        L.rr += 1;
      }
      const v = leitura(foto, i);
      if (iFoco !== null && i === iFoco) {
        // em foco: a pergunta e a resposta, alternadas
        if (!L.pedido) por(L, 'MB', `→ P-${dois(i + 1)} · endereço ${i + 1} · ler 10 registradores`, 'pedido', agora);
        else if (v) por(L, 'MB', `← P-${dois(i + 1)} · ${v}`, 'dado', agora);
        L.pedido = !L.pedido;
      } else if (v) por(L, 'MB', `P-${dois(i + 1)} ← ${v}`, 'dado', agora);
    }

    // o que o Arduino conta pela serial
    const ev = foto.eventos?.[0];
    const chave = ev ? `${ev.t}|${ev.texto}` : null;
    if (L.eventoVisto === null) L.eventoVisto = chave;           // o que veio antes do ESP32 não entra
    else if (chave !== L.eventoVisto) {
      const novos = [];
      for (const e of foto.eventos) { if (`${e.t}|${e.texto}` === L.eventoVisto) break; novos.push(e); }
      L.eventoVisto = chave;
      for (const e of novos.reverse()) {
        if (SO_MANOBRA.test(e.texto) || VIRA_ALARME.test(e.texto)) continue;
        por(L, 'ARD', e.texto, e.nivel === 'falha' ? 'falha' : e.nivel === 'alerta' ? 'alerta' : e.nivel === 'ok' ? 'ok' : 'info', agora);
      }
    }
    const rodando = foto.estado === 'RODANDO';
    if (rodando && L.estado !== 'RODANDO') { L.tSd = agora; L.tArd = agora; por(L, 'SD', `novo arquivo ${ARQUIVO}`, 'ok', agora); }
    L.estado = foto.estado;
    if (rodando && agora - L.tArd >= ARD_MS) {
      L.tArd = agora;
      const ar = foto.leituras?.['TT-AR'] ?? foto.T.ar;
      por(L, 'ARD', `${foto.receita.etapa} · ar ${num(ar, 1)} °C · compressor ${foto.compressor.ligado ? 'ON' : 'off'} · resistência ${Math.round(foto.aquecDuty * 100)} %`, 'info', agora);
    }
    if (rodando && agora - L.tSd >= SD_MS) {
      L.tSd = agora;
      L.nSd += 1;
      por(L, 'SD', `${ARQUIVO} · linha ${L.nSd} gravada · ${agoraCom.size} produtos`, 'info', agora);
    }

    // alarmes
    const ativos = new Map((foto.alarmes ?? []).map(a => [a.id, a]));
    for (const [id, a] of ativos) if (!L.alarmes.has(id)) por(L, 'ALARME', a.texto, a.nivel === 'falha' ? 'falha' : 'alerta', agora);
    for (const [id, a] of L.alarmes) if (!ativos.has(id)) por(L, 'OK', `normalizado: ${a.texto}`, 'ok', agora);
    L.alarmes = ativos;

    // produtos reprovados
    (foto.duts ?? []).forEach((d, i) => {
      if (d.status !== 'falhou' || L.reprovados.has(d.id)) return;
      L.reprovados.add(d.id);
      por(L, 'ALERTA', `P-${dois(i + 1)} reprovado · ${decimal(d.motivo)}`, 'falha', agora);
      por(L, 'SD', `desvio da posição ${dois(i + 1)} gravado com data e hora`, 'info', agora + 500);
    });
  }

  // a fila sai na hora de cada linha
  const prontas = L.fila.filter(x => x.em <= agora);
  if (prontas.length) {
    L.fila = L.fila.filter(x => x.em > agora);
    const h = relogio(new Date());
    for (const x of prontas) {
      const linha = { id: ++L.n, h, tag: x.tag, texto: x.texto, nivel: x.nivel };
      L.linhas.push(linha);
      // o último alerta fica fixo no rodapé da janela (as leituras não o empurram para fora)
      if (['ALARME', 'ALERTA', 'OK'].includes(x.tag) || (x.tag === 'MB' && x.nivel === 'falha')) L.fixa = linha;
      // os medidores voltaram a responder: o aviso de "sem resposta" sai do rodapé
      else if (x.tag === 'MB' && /respondendo$/.test(x.texto) && L.fixa?.tag === 'MB') L.fixa = null;
    }
    if (L.linhas.length > MAX_LINHAS) L.linhas = L.linhas.slice(-MAX_LINHAS);
  }
  return prontas.length > 0;
}
