// Grava o gêmeo digital 3D com a câmera ANDANDO o tempo todo (travelling), para cobrir falas do pitch.
// Chrome sem janela e MUDO, na placa de vídeo, vite na porta 5320. Precisa do gancho de dev window.__tres
// (painel_interativo/src/gemeo3d/cena/Cena.jsx) para mexer na câmera e na cena.
//
// Cada TOMADA tem um trajeto (posição e alvo por tempo, curva suave entre os pontos; a câmera nunca para) e eventos
// no tempo marcado (abrir a porta do painel). Os dois "looks":
//   solido  -> o gêmeo como ele é
//   linhas  -> o mesmo gêmeo só em linhas azuis brilhando num fundo escuro (igual ao modelo 3D do vídeo do Flow);
//              a montagem passa uma linha de luz que troca as linhas pelo sólido (varredura.py)
// A gravação é quadro a quadro com o relógio da cena controlado: movimento liso e igual nas duas.
//
// uso: node grava_gemeo_cinema.mjs <pasta> foto  <solido|linhas> <tomada> [t1,t2,...]  -> fotos nesses tempos
//      node grava_gemeo_cinema.mjs <pasta> grava <solido|linhas> <tomada>              -> <pasta>/<tomada>_<look>.mp4
//      (1280x720, 24 fps; copie para broll/gemeo_cine_<tomada>_<look>.mp4); tomadas: leo, bruno, pedro, abertura, tv
import { spawn, execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';

// tempos em s a partir do começo da tomada; posições em metros (presets.js)
const TOMADAS = {
  // Leo: "uma réplica 3D completa, com peças comerciais reais." (monta_leo.py)
  leo: {
    trajeto: [
      { t: 0.0, pos: [0.95, 1.10, 3.75], alvo: [0.90, 0.85, 0.00] },   // de frente: câmara à esquerda, painéis à direita
      { t: 2.3, pos: [1.25, 1.06, 2.95], alvo: [1.25, 0.90, 0.20] },   // aproxima, puxando para os painéis
      { t: 3.7, pos: [1.52, 1.02, 2.00], alvo: [1.46, 0.92, 0.16] },   // de frente para o painel de comando aberto
      { t: 5.1, pos: [1.88, 0.96, 1.40], alvo: [1.95, 0.92, 0.16] },   // desliza para o quadro de medição
      { t: 6.6, pos: [2.20, 0.93, 1.18], alvo: [2.16, 0.90, 0.16] },   // perto dos 50 PZEM-016
    ],
    eventos: [{ t: 2.0, js: `s.alternarCamada('portaPainel')` }],     // a porta do painel abre no caminho
  },
  // Bruno: "o Gêmeo Digital é uma ferramenta de treinamento, sem risco nenhum." (cobre_gemeo.py)
  bruno: {
    trajeto: [
      { t: 0.0, pos: [-0.95, 1.75, 3.65], alvo: [0.35, 0.95, 0.00] },  // do alto, pela esquerda: computador e cabine
      { t: 2.2, pos: [0.45, 1.45, 2.70], alvo: [1.05, 1.00, 0.20] },   // contorna, descendo para os painéis
      { t: 4.6, pos: [1.28, 1.38, 1.32], alvo: [1.33, 1.24, 0.43] },   // na porta do painel: IHM com o ensaio rodando
    ],
    eventos: [],
  },
  // Pedro (regravado): "No painel de controle, o botão de emergência e o limitador de temperatura ficam ligados direto
  // no hardware, sem risco de travamento do software." (cobre_gemeo.py). Porta do painel QP: centro em x 1,33 / y 1,00,
  // face em z 0,43; emergência SE (+185, +50 mm), limitador LIM (-150, -90 mm), sinaleiros a +165 mm.
  pedro: {
    trajeto: [
      { t: 0.0, pos: [2.05, 1.40, 2.45], alvo: [1.36, 1.06, 0.43] },   // "No painel de controle": a porta, de lado
      { t: 2.6, pos: [1.62, 1.16, 0.98], alvo: [1.50, 1.07, 0.43] },   // "o botão de emergência": chega no cogumelo
      { t: 3.6, pos: [1.56, 1.12, 0.88], alvo: [1.50, 1.06, 0.43] },   //   (apertado em 3,2 s: sinaleiro vermelho)
      { t: 5.2, pos: [1.20, 0.98, 0.80], alvo: [1.19, 0.92, 0.43] },   // "e o limitador de temperatura"
      { t: 6.0, pos: [1.22, 1.04, 1.10], alvo: [1.22, 0.95, 0.43] },   //   recua um pouco (a porta vai abrir)
      { t: 8.6, pos: [1.42, 1.02, 1.80], alvo: [1.36, 0.95, 0.16] },   // "ficam ligados direto no hardware": porta aberta
      { t: 12.2, pos: [1.30, 0.98, 1.05], alvo: [1.30, 0.94, 0.16] },  // "sem risco de travamento do software": Arduino/ESP32
    ],
    eventos: [
      { t: 3.2, js: `s.acao('socarEmergencia')` },
      { t: 6.3, js: `s.alternarCamada('portaPainel')` },
    ],
  },
  // Abertura (Bruno em off): "indo de 20 graus negativos a 60 positivos. Um deles falha às 3 da manhã e ninguém vê."
  // A câmera chega devagar no visor da câmara; os 50 produtos acesos e, em 5,2 s, um deles (DUT-08: a placa da frente, no centro da prateleira de baixo) fica vermelho.
  // (cor dos produtos: loja.energia, a mesma chave do vídeo da energização; 'a' aceso, 'f' falha)
  abertura: {
    trajeto: [
      { t: 0.0, pos: [0.85, 1.30, 3.70], alvo: [0.05, 0.95, 0.00] },
      { t: 4.5, pos: [0.30, 1.04, 2.25], alvo: [0.00, 0.88, 0.00] },
      { t: 9.6, pos: [0.05, 0.92, 1.25], alvo: [0.00, 0.80, 0.00] },
    ],
    eventos: [
      { t: 0.0, js: `window.__loja.setState({ energia: Object.fromEntries(Array.from({ length: 50 }, (_, i) => ['DUT-' + String(i + 1).padStart(2, '0'), 'ativa'])) })` },
      { t: 5.2, js: `window.__loja.setState({ energia: { ...window.__loja.getState().energia, 'DUT-08': 'falha' } })` },
    ],
  },
  // Respiro entre o Pedro e o Tauan (sem voz, com letreiro): a câmera chega na TV com o dashboard ao vivo
  tv: {
    trajeto: [
      { t: 0.0, pos: [0.10, 1.70, 3.80], alvo: [-1.55, 1.40, 0.45] },
      { t: 3.0, pos: [-0.55, 1.62, 3.00], alvo: [-1.95, 1.50, 0.48] },
      { t: 6.5, pos: [-1.12, 1.56, 2.35], alvo: [-2.06, 1.55, 0.49] },
    ],
    // o ensaio da preparação às vezes fica em PRONTO: liga o comando e dá INICIAR de novo, acelerado
    eventos: [{ t: 0.0, js: `s.acao('ligarComando')` }, { t: 0.3, js: `s.acao('iniciar'); s.definirVelocidade(600)` }],
  },

  // ---- falas novas (FALAS_NOVAS_PARA_GRAVAR.md), fala A: o gêmeo em ação; fala C: a câmara nova
  // A1 "No gêmeo digital, a cabine funciona como a de verdade."
  acao: {
    trajeto: [
      { t: 0.0, pos: [3.70, 2.15, 4.30], alvo: [1.05, 0.90, 0.00] },
      { t: 2.5, pos: [3.00, 1.80, 3.70], alvo: [0.90, 0.92, 0.00] },
      { t: 5.0, pos: [2.30, 1.55, 3.25], alvo: [0.75, 0.95, 0.00] },
    ],
    eventos: [],
  },
  // A2 "Os disjuntores ligam em sequência": o quadro de medição aberto, os 50 DP desligados antes e ligando em onda
  disjuntores: {
    antes: `s.alternarCamada('portaPainel'); for (let i = 1; i <= 50; i++) s.acao('definirDisjuntor', 'DP-' + String(i).padStart(2, '0'), false)`,
    trajeto: [
      { t: 0.0, pos: [2.05, 0.98, 1.75], alvo: [2.12, 0.94, 0.16] },
      { t: 3.4, pos: [2.25, 0.96, 1.50], alvo: [2.18, 0.94, 0.16] },
    ],
    eventos: Array.from({ length: 50 }, (_, i) => ({
      t: +(0.5 + 2.2 * i / 49).toFixed(3), js: `s.acao('definirDisjuntor', 'DP-${String(i + 1).padStart(2, '0')}', true)` })),
  },
  // A3 "a temperatura e os ciclos são programados na tela de toque": a receita passa de "Ensaio frio" para o
  // "Ciclo frio-quente (−20 / +60 °C)" (o destaque e o setpoint da tela mudam)
  ihm: {
    antes: `s.acao('definirReceita', 'FRIO')`,
    trajeto: [
      { t: 0.0, pos: [1.45, 1.30, 1.55], alvo: [1.33, 1.20, 0.43] },
      { t: 4.4, pos: [1.33, 1.36, 0.85], alvo: [1.33, 1.33, 0.43] },
    ],
    eventos: [{ t: 2.0, js: `s.acao('definirReceita', 'CICLO')` }],
  },
  // A5 "E dá para simular falhas, como um ventilador travado ou um relé em curto, sem nenhum risco para o equipamento
  // ou para o operador.": o ensaio rodando; a câmera sai da câmara e chega na porta do painel (IHM e sinaleiros), onde
  // as duas falhas aparecem; depois recua para o conjunto
  falhas: {
    antes: `s.acao('ligarComando'); s.acao('iniciar')`,
    trajeto: [
      { t: 0.0, pos: [0.95, 1.35, 2.30], alvo: [0.20, 1.00, 0.00] },
      { t: 2.4, pos: [1.55, 1.28, 1.45], alvo: [1.33, 1.15, 0.43] },
      { t: 5.2, pos: [1.48, 1.26, 1.22], alvo: [1.33, 1.15, 0.43] },
      { t: 8.0, pos: [2.60, 1.70, 2.90], alvo: [1.00, 1.00, 0.20] },
    ],
    eventos: [
      { t: 2.5, js: `s.acao('injetarFalha', 'ventiladorParado', true)` },
      { t: 4.3, js: `s.acao('injetarFalha', 'ssrEmCurto', true)` },
    ],
  },
  // C "Trocar tudo por uma câmara climática nova, dentro da norma, custaria dezenas de milhares de reais."
  camara: {
    trajeto: [
      { t: 0.0, pos: [-0.90, 1.30, 2.60], alvo: [0.00, 0.95, 0.00] },
      { t: 3.5, pos: [0.00, 1.20, 2.40], alvo: [0.05, 0.95, 0.00] },
      { t: 7.0, pos: [0.90, 1.25, 2.60], alvo: [0.10, 0.95, 0.00] },
    ],
    eventos: [],
  },
};

const [OUT, MODO = 'foto', LOOK = 'solido', TOMADA = 'leo', TEMPOS] = process.argv.slice(2);
const { trajeto: TRAJETO, eventos: EVENTOS, antes: ANTES } = TOMADAS[TOMADA];
const DURACAO = TRAJETO.at(-1).t;
const PASTA = `${OUT}/quadros_${TOMADA}_${LOOK}`;
const PORTA = 9345;
mkdirSync(PASTA, { recursive: true });
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--mute-audio', `--remote-debugging-port=${PORTA}`, `--user-data-dir=${OUT}/perfil`,
  '--window-size=1920,1080', '--no-first-run', '--no-default-browser-check',
  '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', 'about:blank',
], { stdio: 'ignore' });
const esperar = ms => new Promise(r => setTimeout(r, ms));
let alvo;
for (let i = 0; i < 50 && !alvo; i++) {
  try { alvo = (await (await fetch(`http://127.0.0.1:${PORTA}/json`)).json()).find(t => t.type === 'page'); } catch {}
  if (!alvo) await esperar(200);
}
const ws = new WebSocket(alvo.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));
let id = 0; const pend = new Map(); const erros = [];
ws.addEventListener('message', ({ data }) => {
  const m = JSON.parse(data);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return; }
  if (m.method === 'Runtime.exceptionThrown') erros.push('EXCEÇÃO: ' + (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).slice(0, 300));
});
const cdp = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const avaliar = async (expr, gesto = false) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: gesto });
  if (r.result?.exceptionDetails) erros.push('avaliar: ' + (r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails.text).slice(0, 300));
  return r.result?.result?.value;
};
const clicar = texto => avaliar(`(() => { const b = [...document.querySelectorAll('button')].find(b => b.textContent.includes(${JSON.stringify(texto)})); if (!b) return false; b.click(); return true; })()`, true);
const print = async nome => {
  const r = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
  writeFileSync(`${OUT}/${nome}.jpg`, Buffer.from(r.result.data, 'base64')); console.log('foto', nome);
};

await cdp('Runtime.enable'); await cdp('Page.enable');
await cdp('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await cdp('Page.navigate', { url: 'http://127.0.0.1:5320/' });
for (let i = 0; i < 100; i++) { if (await avaliar(`!![...document.querySelectorAll('button')].find(b => b.textContent.includes('Simulação real'))`)) break; await esperar(300); }
await esperar(4000);
console.log('simulação:', await clicar('Simulação real')); await esperar(2500);
console.log('partida:', await avaliar(`(() => { const { acao } = window.__loja.getState();
  for (const q of ['QG','Q0','QF1','QF2','QF3','QF4','QF5','FQ-1','FQ-2','FQ-3','FQ-4','FQ-5']) acao('definirDisjuntor', q, true);
  for (let i = 1; i <= 50; i++) acao('definirDisjuntor', 'DP-' + String(i).padStart(2, '0'), true);
  acao('porta', false); acao('ligarComando'); acao('iniciar'); window.__loja.getState().definirVelocidade(60); return true; })()`, true));
await esperar(12000);

// tela limpa: só o 3D, ocupando a janela inteira; sem rótulos e sem a mão
await avaliar(`(() => {
  const st = document.createElement('style');
  st.textContent = '#gemeo3d-raiz{position:fixed!important;inset:0!important;z-index:99999!important}' +
                   '#gemeo3d-raiz > :not(:first-child){display:none!important}';
  document.head.appendChild(st);
  const s = window.__loja.getState();
  window.__loja.setState({ camadas: { ...s.camadas, rotulos: false }, maoLigada: false, selecionado: null });
  if (s.camadas.portaPainel) s.alternarCamada('portaPainel');
  window.dispatchEvent(new Event('resize'));
  return true; })()`);
await esperar(1500);
// preparo da tomada antes de gravar (abrir porta, desligar disjuntores, corte...): dá tempo das animações acabarem
if (ANTES) { await avaliar(`(() => { const s = window.__loja.getState(); ${ANTES}; return true; })()`); await esperar(3000); }

// a câmera em função do tempo (Hermite com tangentes de Catmull-Rom; nunca fica parada)
await avaliar(`(() => {
  const K = ${JSON.stringify(TRAJETO)}, EV = ${JSON.stringify(EVENTOS)};
  const comp = (t, ch, c) => {
    if (t <= K[0].t) return K[0][ch][c];
    if (t >= K.at(-1).t) return K.at(-1)[ch][c];
    let i = 0; while (K[i + 1].t < t) i++;
    const a = K[i], b = K[i + 1], h = b.t - a.t, u = (t - a.t) / h;
    const tg = j => j <= 0 ? (K[1][ch][c] - K[0][ch][c]) / (K[1].t - K[0].t)            // já entra andando
               : j >= K.length - 1 ? 0.5 * (K[j][ch][c] - K[j - 1][ch][c]) / (K[j].t - K[j - 1].t)   // e sai andando
               : (K[j + 1][ch][c] - K[j - 1][ch][c]) / (K[j + 1].t - K[j - 1].t);
    const m0 = tg(i) * h, m1 = tg(i + 1) * h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * a[ch][c] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * b[ch][c] + (u3 - u2) * m1;
  };
  const aplicar = t => {
    const c = window.__tres().controls;
    c.setLookAt(comp(t, 'pos', 0), comp(t, 'pos', 1), comp(t, 'pos', 2), comp(t, 'alvo', 0), comp(t, 'alvo', 1), comp(t, 'alvo', 2), false);
    window.__tres().invalidate();
  };
  const rodar = (dur, comEventos = true) => new Promise(fim => {
    const T0 = Date.now(), feitos = new Set();
    const passo = () => {
      const t = (Date.now() - T0) / 1000;
      const s = window.__loja.getState();
      if (comEventos) EV.forEach((e, k) => { if (t >= e.t && !feitos.has(k)) { feitos.add(k); new Function('s', e.js)(s); } });
      aplicar(Math.min(t, dur));
      if (t < dur) requestAnimationFrame(passo); else fim(T0);
    };
    requestAnimationFrame(passo);
  });
  window.__cine = { aplicar, rodar };
  return true; })()`);

if (LOOK === 'linhas') {
  console.log('linhas:', await avaliar(`(async () => {
    const url = performance.getEntriesByType('resource').map(e => e.name).find(n => /\\/deps\\/three\\.js/.test(n));
    const THREE = await import(url ?? '/node_modules/three/build/three.module.js');
    const { scene } = window.__tres();
    const ADD = THREE.AdditiveBlending;
    const linha = new THREE.LineBasicMaterial({ color: 0x5ad8ff, transparent: true, opacity: 0.85, blending: ADD, depthWrite: false });
    const fundo = new THREE.MeshBasicMaterial({ color: 0x0c4a6e, transparent: true, opacity: 0.10, blending: ADD, depthWrite: false, side: THREE.DoubleSide });
    const malha = new THREE.MeshBasicMaterial({ color: 0x3cc8ff, wireframe: true, transparent: true, opacity: 0.30, blending: ADD, depthWrite: false });
    const bordas = new Map(); let n = 0;
    const lista = []; scene.traverse(o => lista.push(o));
    for (const o of lista) {
      if (o.isInstancedMesh) { o.material = malha; n++; continue; }
      if (o.isMesh) {
        o.material = fundo;
        let g = bordas.get(o.geometry.uuid);
        if (!g) { g = new THREE.EdgesGeometry(o.geometry, 28); bordas.set(o.geometry.uuid, g); }
        const l = new THREE.LineSegments(g, linha); l.raycast = () => {}; o.add(l); n++;
      } else if (o.isLine && !o.isLineSegments) { o.material = linha; }
      else if (o.isSprite || o.isPoints) { o.visible = false; }
    }
    scene.background = new THREE.Color(0x030b14);
    scene.fog = null;
    const grade = new THREE.GridHelper(14, 56, 0x1f7fb0, 0x0e3f5c);
    grade.material.transparent = true; grade.material.opacity = 0.55; grade.material.blending = ADD; grade.position.y = 0.002;
    scene.add(grade);
    window.__tres().invalidate();
    return n + ' malhas em linhas'; })()`));
  await esperar(2500);
}

if (MODO === 'foto') {
  for (const t of (TEMPOS ?? TRAJETO.map(k => k.t).join(',')).split(',').map(Number)) {
    await avaliar(`(() => { const s = window.__loja.getState(); window.__cine.feitosFoto ??= new Set();
      ${JSON.stringify(EVENTOS)}.forEach((e, k) => { if (e.t <= ${t} && !window.__cine.feitosFoto.has(k)) { window.__cine.feitosFoto.add(k); new Function('s', e.js)(s); } });
      window.__cine.aplicar(${t}); return true; })()`);
    await esperar(1800);
    await print(`${TOMADA}_${LOOK}_t${t}`);
  }
} else {
  // 1ª passada em tempo real, sem gravar: compila sombreadores e carrega tudo que aparece no caminho
  await avaliar(`window.__cine.rodar(${DURACAO}, false)`);
  await avaliar(`(() => { window.__cine.aplicar(0); return true; })()`);
  await esperar(2500);
  // gravação QUADRO A QUADRO: o relógio da cena para e cada quadro anda exatamente 1/24 s (porta, ventiladores,
  // câmera), por mais que a foto demore; as duas passadas (sólido e linhas) saem idênticas no movimento
  await avaliar(`(() => {
    const g = window.__tres();
    g.setFrameloop('never');
    g.clock.autoStart = false; g.clock.running = false;      // senão o advance soma o tempo real ao virtual
    window.__cine.base = g.clock.elapsedTime + 0.05; window.__cine.feitos = new Set();
    window.__cine.quadro = t => {
      const s = window.__loja.getState();
      ${JSON.stringify(EVENTOS)}.forEach((e, k) => { if (t >= e.t && !window.__cine.feitos.has(k)) { window.__cine.feitos.add(k); new Function('s', e.js)(s); } });
      window.__cine.aplicar(t);
      g.advance(window.__cine.base + t);
      return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true))));
    };
    return true; })()`);
  await avaliar(`window.__cine.quadro(0)`); await esperar(500);
  const N = Math.round(DURACAO * 24);
  for (let k = 0; k <= N; k++) {
    await avaliar(`window.__cine.quadro(${k / 24})`);
    const r = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 93 });
    writeFileSync(`${PASTA}/q${String(k).padStart(5, '0')}.jpg`, Buffer.from(r.result.data, 'base64'));
    if (k % 24 === 0) console.log('quadro', k, '/', N);
  }
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '24', '-i', `${PASTA}/q%05d.jpg`,
    '-vf', 'scale=1280:720:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-crf', '16', '-preset', 'slow', `${OUT}/${TOMADA}_${LOOK}.mp4`]);
  console.log('vídeo:', `${OUT}/${TOMADA}_${LOOK}.mp4`);
}
console.log('erros:', erros.length ? erros.join('\n') : 'nenhum');
ws.close(); chrome.kill(); process.exit(0);
