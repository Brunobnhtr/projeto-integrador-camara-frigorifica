// Grava o gêmeo digital 3D de verdade (painel interativo rodando no vite, porta 5320) para cobrir falas do pitch.
// Chrome sem janela e MUDO, renderizando na placa de vídeo (no software o 3D sai com peças fantasma).
// A cabine é ligada (todos os disjuntores, LIGA, INICIAR, tempo x60) e a câmera segue a sequência pedida.
//
// uso: node grava_gemeo.mjs <pasta de saída> <teste|grava> [gpu|sw] [sequência]
//   sequência = "preset:segundos,preset:segundos,..." (presets em painel_interativo/src/gemeo3d/cena/presets.js)
//   ex.: "geral:1.5,painel:6.5,medicao:5"  -> tomada do Bruno (broll/gemeo_geral_ate_painel.mp4)
//        "geral:2.6,medicao:5"              -> tomada do Leo   (broll/gemeo_geral_ate_medicao.mp4)
// saída: <pasta>/gravacao.mp4 (1280x720, 24 fps) + teste_geral.png / teste_fim.png
import { spawn, execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';

const [OUT, MODO = 'teste', RENDER = 'gpu', SEQ = 'geral:1.5,painel:6.5,medicao:5'] = process.argv.slice(2);
const passos = SEQ.split(',').map(p => { const [preset, s] = p.split(':'); return { preset, s: Number(s) }; });
const PORTA = 9343;
mkdirSync(`${OUT}/quadros`, { recursive: true });
const flags = RENDER === 'gpu'
  ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization']
  : ['--enable-unsafe-swiftshader'];
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--mute-audio', `--remote-debugging-port=${PORTA}`, `--user-data-dir=${OUT}/perfil`,
  '--window-size=1920,1080', '--no-first-run', '--no-default-browser-check', ...flags, 'about:blank',
], { stdio: 'ignore' });
const esperar = ms => new Promise(r => setTimeout(r, ms));
let alvo;
for (let i = 0; i < 50 && !alvo; i++) {
  try { alvo = (await (await fetch(`http://127.0.0.1:${PORTA}/json`)).json()).find(t => t.type === 'page'); } catch {}
  if (!alvo) await esperar(200);
}
const ws = new WebSocket(alvo.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));
let id = 0; const pend = new Map(); const erros = []; const quadros = [];
ws.addEventListener('message', ({ data }) => {
  const m = JSON.parse(data);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return; }
  if (m.method === 'Runtime.exceptionThrown') erros.push('EXCEÇÃO: ' + (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).slice(0, 300));
  if (m.method === 'Page.screencastFrame') {
    const n = quadros.length;
    writeFileSync(`${OUT}/quadros/q${String(n).padStart(5, '0')}.jpg`, Buffer.from(m.params.data, 'base64'));
    quadros.push(m.params.metadata.timestamp);
    ws.send(JSON.stringify({ id: ++id, method: 'Page.screencastFrameAck', params: { sessionId: m.params.sessionId } }));
  }
});
const cdp = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const avaliar = async (expr, gesto = false) => (await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: gesto })).result?.result?.value;
const clicar = texto => avaliar(`(() => { const b = [...document.querySelectorAll('button')].find(b => b.textContent.includes(${JSON.stringify(texto)})); if (!b) return false; b.click(); return true; })()`, true);
const print = async nome => {
  const r = await cdp('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`${OUT}/${nome}.png`, Buffer.from(r.result.data, 'base64')); console.log('print', nome);
};

await cdp('Runtime.enable'); await cdp('Page.enable');
await cdp('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await cdp('Page.navigate', { url: 'http://127.0.0.1:5320/' });
for (let i = 0; i < 100; i++) { if (await avaliar(`!![...document.querySelectorAll('button')].find(b => b.textContent.includes('Simulação real'))`)) break; await esperar(300); }
await esperar(4000);
console.log('gpu:', await avaliar(`(() => { const c = document.createElement('canvas').getContext('webgl2'); const d = c && c.getExtension('WEBGL_debug_renderer_info'); return d ? c.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'sem info'; })()`));
console.log('simulação:', await clicar('Simulação real')); await esperar(2500);
console.log('partida:', await avaliar(`(() => { const { acao } = window.__loja.getState();
  for (const q of ['QG','Q0','QF1','QF2','QF3','QF4','QF5','FQ-1','FQ-2','FQ-3','FQ-4','FQ-5']) acao('definirDisjuntor', q, true);
  for (let i = 1; i <= 50; i++) acao('definirDisjuntor', 'DP-' + String(i).padStart(2, '0'), true);
  acao('porta', false); acao('ligarComando'); acao('iniciar'); window.__loja.getState().definirVelocidade(60); return true; })()`, true));
await esperar(12000);
await avaliar(`(() => { const s = window.__loja.getState(); window.__loja.setState({ camadas: { ...s.camadas, rotulos: false }, maoLigada: false }); s.irPara(${JSON.stringify(passos[0].preset)}); return true; })()`);
await esperar(5000);
await print('teste_geral');
if (MODO === 'grava') {
  await cdp('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
  for (const [k, p] of passos.entries()) {
    if (k > 0) await avaliar(`window.__loja.getState().irPara(${JSON.stringify(p.preset)})`);
    await esperar(p.s * 1000);
  }
  await cdp('Page.stopScreencast');
  writeFileSync(`${OUT}/quadros/tempos.json`, JSON.stringify(quadros));
  console.log('quadros:', quadros.length, 'duração:', (quadros.at(-1) - quadros[0]).toFixed(2), 's');
  // o screencast entrega quadros em intervalos irregulares: cada um dura até o próximo, depois 24 fps fixos
  const lista = quadros.map((t, i) => `file 'q${String(i).padStart(5, '0')}.jpg'\nduration ${((quadros[i + 1] ?? t + 1 / 24) - t).toFixed(5)}`);
  lista.push(`file 'q${String(quadros.length - 1).padStart(5, '0')}.jpg'`);
  writeFileSync(`${OUT}/quadros/lista.txt`, lista.join('\n') + '\n');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', `${OUT}/quadros/lista.txt`,
    '-vf', 'fps=24,scale=1280:720:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-crf', '16', '-preset', 'slow', `${OUT}/gravacao.mp4`]);
  console.log('vídeo:', `${OUT}/gravacao.mp4`);
  await print('teste_fim');
}
console.log('erros:', erros.length ? erros.join('\n') : 'nenhum');
ws.close(); chrome.kill(); process.exit(0);
