// Grava o vídeo "O protótipo em 1 min 30 s" do site em tempo real (Chrome sem janela, mudo, na placa de vídeo).
// Cada quadro do screencast vem com a hora; cada MP3 que o site toca é anotado com a hora em que começou.
// Versão final: sem a barra de título do site, sem os botões do modo cinema e sem a legenda aproximada do site
// (a legenda é queimada depois, palavra a palavra, por monta_prototipo.py).
// uso: node grava_prototipo.mjs <url> <pasta de saída>
import { spawn, execSync } from "node:child_process";
import { writeFileSync, mkdirSync } from 'node:fs';

const [, , URL_SITE, OUT] = process.argv;
const QUADROS = `${OUT}/quadros`;
mkdirSync(QUADROS, { recursive: true });
const PORTA = 9347;
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--mute-audio', `--remote-debugging-port=${PORTA}`, `--user-data-dir=${OUT}/perfil_${Date.now()}`,
  '--window-size=1920,1080', '--no-first-run', '--no-default-browser-check', '--autoplay-policy=no-user-gesture-required',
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
let id = 0; const pend = new Map(); const erros = []; const quadros = [];
let gravando = false;
ws.addEventListener('message', ({ data }) => {
  const m = JSON.parse(data);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return; }
  if (m.method === 'Page.screencastFrame') {
    ws.send(JSON.stringify({ id: ++id, method: 'Page.screencastFrameAck', params: { sessionId: m.params.sessionId } }));
    if (!gravando) return;
    const n = quadros.length;
    const nome = `q${String(n).padStart(5, '0')}.jpg`;
    writeFileSync(`${QUADROS}/${nome}`, Buffer.from(m.params.data, 'base64'));
    quadros.push({ nome, t: m.params.metadata.timestamp });
  }
  if (m.method === 'Runtime.exceptionThrown') erros.push('EXCEÇÃO: ' + (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).slice(0, 300));
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') erros.push('console: ' + m.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 300));
});
const cdp = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const avaliar = async (expr, gesto = false) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: gesto });
  if (r.result?.exceptionDetails) erros.push('avaliar: ' + (r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails.text).slice(0, 300));
  return r.result?.result?.value;
};
const clicar = texto => avaliar(`(() => { const b = [...document.querySelectorAll('button, a, [role=button], div')].reverse()
  .find(b => b.textContent.trim().startsWith(${JSON.stringify(texto)}) && b.offsetParent); if (!b) return false; b.click(); return true; })()`, true);

await cdp('Runtime.enable'); await cdp('Page.enable');
await cdp('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
// anota a hora (relógio de parede, ms) em que cada áudio começa a tocar
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `
  window.__audios = [];
  const play0 = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (...a) {
    const el = this;
    el.addEventListener('playing', () => window.__audios.push({ src: el.currentSrc || el.src, t: Date.now(), pos: el.currentTime }), { once: true });
    return play0.apply(this, a);
  };` });
await cdp('Page.navigate', { url: URL_SITE });
for (let i = 0; i < 100; i++) { if (await avaliar(`!!window.__loja && document.body.innerText.includes('Apresentação')`)) break; await esperar(300); }
await esperar(3000);
// card "Apresentação"
for (let i = 0; i < 60; i++) { if (await avaliar(`!!document.querySelector('button.modo-cartao')`)) break; await esperar(500); }
console.log('apresentação:', await avaliar(`(() => { const b = [...document.querySelectorAll('button.modo-cartao')].find(b => b.textContent.includes('Apresentação'));
  if (!b) return document.body.innerText.slice(0, 200); b.click(); return true; })()`, true));
await esperar(4000);
await avaliar(`(() => { const s = window.__loja.getState(); window.__loja.setState({ cinema: { ...s.cinema, aoTocar: true, legendas: false } });
  const st = document.createElement('style');
  st.textContent = 'header{display:none!important} .cine-botao{visibility:hidden!important}';
  document.head.appendChild(st); window.dispatchEvent(new Event('resize')); return true; })()`);
// aquecimento: deixa o 3D carregar tudo
await esperar(8000);
await cdp('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
await esperar(500);
const tIni = Date.now();
console.log('tocar:', await avaliar(`(() => { const b = [...document.querySelectorAll('button')].find(b => b.textContent.includes('O protótipo em 1 min 30 s'));
  if (!b) return false; b.click(); return true; })()`, true));
const tPlay = Date.now();
await esperar(250);                                            // o modo cinema já entrou: daqui em diante só o vídeo
gravando = true;
let tFim = null;
for (let i = 0; i < 2000; i++) {
  if (!(await avaliar(`window.__loja.getState().video.ativo`))) { tFim = Date.now(); break; }
  if (i % 50 === 0) console.log('…', Math.round((Date.now() - tPlay) / 1000), 's', await avaliar(`window.__loja.getState().video.cena?.id`));
  await esperar(100);
}
gravando = false;
await cdp('Page.stopScreencast');
const audios = await avaliar(`window.__audios`);
writeFileSync(`${OUT}/linha_do_tempo.json`, JSON.stringify({ tIni, tPlay, tFim, quadros, audios }, null, 1));
console.log('quadros:', quadros.length, 'áudios:', JSON.stringify(audios));
console.log('erros:', erros.length ? erros.join('\n') : 'nenhum');
ws.close(); try { execSync(`taskkill /PID ${chrome.pid} /T /F`, { stdio: "ignore" }); } catch {} process.exit(0);
