/* Grava a simulação em execução: captura a aba inteira (cena 3D, cartão da
   narração, IHM) com o som da aba, e baixa um .webm ao parar.

   Usa só APIs do navegador (getDisplayMedia + MediaRecorder): gratuito,
   sem servidor. O navegador pede para escolher "esta aba" e marcar
   "compartilhar áudio da aba" — os áudios pré-gerados da narração entram;
   a voz do sistema (Web Speech) pode não entrar, depende do navegador. */

let gravador = null;
let partes = [];

export const gravando = () => !!gravador && gravador.state === 'recording';

export async function comecarGravacao(aoParar) {
  if (gravando()) return;
  const stream = await navigator.mediaDevices.getDisplayMedia({
    video: { frameRate: 30 },
    audio: true,
    preferCurrentTab: true,
    selfBrowserSurface: 'include',
  });
  const tipo = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
    .find(t => MediaRecorder.isTypeSupported(t));
  partes = [];
  gravador = new MediaRecorder(stream, { mimeType: tipo, videoBitsPerSecond: 6_000_000 });
  gravador.ondataavailable = e => { if (e.data.size) partes.push(e.data); };
  gravador.onstop = () => {
    stream.getTracks().forEach(t => t.stop());
    const blob = new Blob(partes, { type: 'video/webm' });
    const a = document.createElement('a');
    const quando = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
    a.href = URL.createObjectURL(blob);
    a.download = `simulacao-ct650-${quando}.webm`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    gravador = null;
    aoParar?.();
  };
  // o usuário parou pelo botão do navegador
  stream.getVideoTracks()[0].addEventListener('ended', () => pararGravacao());
  gravador.start(1000);
}

export function pararGravacao() {
  if (gravador && gravador.state !== 'inactive') gravador.stop();
}
