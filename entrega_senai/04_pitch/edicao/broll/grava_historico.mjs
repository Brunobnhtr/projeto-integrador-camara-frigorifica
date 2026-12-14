// Fotos do dashboard 2D do gêmeo para a fala B (rastreabilidade): a grade das 50 posições com o produto reprovado e o
// histórico dele (gráfico, instante da reprovação, tabela dos pontos gravados). Chrome sem janela e MUDO, vite na
// porta 5320; porta de depuração própria (9346) para poder rodar junto com o grava_gemeo_cinema.mjs.
//
// uso: node grava_historico.mjs <pasta>   -> <pasta>/hist_0_tela.png, hist_1_grade.png, hist_2_historico.png
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';

const [OUT = 'cine_novo'] = process.argv.slice(2);
const PORTA = 9346;
mkdirSync(OUT, { recursive: true });
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--mute-audio', `--remote-debugging-port=${PORTA}`, `--user-data-dir=${OUT}/perfil_hist`,
  '--window-size=1920,1080', '--no-first-run', '--no-default-browser-check',
  '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', 'about:blank',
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
  if (m.method === 'Runtime.exceptionThrown') erros.push((m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).slice(0, 300));
});
const cdp = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const avaliar = async (expr, gesto = false) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: gesto });
  if (r.result?.exceptionDetails) erros.push('avaliar: ' + (r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails.text).slice(0, 300));
  return r.result?.result?.value;
};
const clicar = texto => avaliar(`(() => { const b = [...document.querySelectorAll('button')].find(b => b.textContent.includes(${JSON.stringify(texto)})); if (!b) return false; b.click(); return true; })()`, true);
const foto = async nome => {
  const r = await cdp('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`${OUT}/${nome}.png`, Buffer.from(r.result.data, 'base64')); console.log('foto', nome);
};

await cdp('Runtime.enable'); await cdp('Page.enable');
await cdp('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 2, mobile: false });   // fotos em 3840 x 2160: as aproximações ficam nítidas
await cdp('Page.navigate', { url: 'http://127.0.0.1:5320/' });
for (let i = 0; i < 100; i++) { if (await avaliar(`!![...document.querySelectorAll('button')].find(b => b.textContent.includes('Simulação real'))`)) break; await esperar(300); }
await esperar(4000);
console.log('simulação:', await clicar('Simulação real')); await esperar(2500);
console.log('partida:', await avaliar(`(() => { const { acao } = window.__loja.getState();
  for (const q of ['QG','Q0','QF1','QF2','QF3','QF4','QF5','FQ-1','FQ-2','FQ-3','FQ-4','FQ-5']) acao('definirDisjuntor', q, true);
  for (let i = 1; i <= 50; i++) acao('definirDisjuntor', 'DP-' + String(i).padStart(2, '0'), true);
  acao('porta', false); acao('ligarComando'); acao('definirReceita', 'CICLO'); acao('fixarDefeitos', true); acao('iniciar'); return true; })()`, true));
await esperar(6000);
await avaliar(`(() => { const s = window.__loja.getState(); s.acao('ligarComando'); s.acao('iniciar'); return true; })()`, true);
await esperar(3000);
// os defeitos fixos do validador (posições 03 e 09, os "exatamente dois" do pitch): o ciclo inteiro a ×600
console.log('ciclo:', await avaliar(`(() => { window.__loja.getState().definirVelocidade(600); return true; })()`, true));
for (let i = 0; i < 60; i++) {
  await esperar(1000);
  if (await avaliar(`!!window.__loja.getState().foto?.receita?.concluida`)) { console.log('ciclo concluído em', i + 1, 's'); break; }
}
await avaliar(`(() => { window.__loja.getState().definirVelocidade(1); return true; })()`);
await esperar(1500);
await foto('hist_0_tela');
const reprov = await avaliar(`(() => { const f = window.__loja.getState().foto; return f.duts.map((d, i) => d.status === 'falhou' ? i : -1).filter(i => i >= 0); })()`);
console.log('reprovados:', JSON.stringify(reprov));
await foto('hist_1_grade');
// clica no botão da posição reprovada (o texto do botão começa com o número da posição)
const n = String(reprov[0] + 1).padStart(2, '0');
console.log('clique:', await avaliar(`(() => { const b = [...document.querySelectorAll('button')].find(b => b.firstChild?.textContent === ${JSON.stringify(n)}); if (!b) return false; b.click(); return true; })()`, true));
await esperar(2000);
await foto('hist_2_historico');
console.log('erros:', erros.length ? erros.join('\n') : 'nenhum');
ws.close(); chrome.kill(); process.exit(0);
