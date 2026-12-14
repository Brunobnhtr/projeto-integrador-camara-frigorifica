"""Monta a proposta (parte do Leo, em off) com a voz real: videos/audio_tratado/03_pedro_proposta.wav (18,75 s).

Cada trecho de vídeo é encaixado no trecho da fala que ele ilustra (tempos da fala medidos no Whisper). Os três
primeiros vêm do vídeo do Flow ("video gemini/parte do leo.mp4", 30,9 s = V1+V2 emendados, corte seco em 14,83 s,
V3+V4 emendados); o fim é o NOSSO gêmeo digital (gravação do painel interativo):

  fala 0,0-3,9   "A nossa proposta: manter o Arduino no controle"  <- Flow 0,6-5,2   (porta abre em 2,6-4,0)
  fala 3,9-8,2   "e acrescentar um ESP32 para a conectividade."     <- Flow 8,4-13,6  (encaixe em 9,5-10,3; LED azul 10,5)
  fala 8,2-13,2  "E, como a cabine real não pode parar, construímos primeiro um gêmeo digital,"
                                                                    <- Flow 14,9-21,7 (a linha de luz vira a câmara
                                                                       real em holograma em ~11,5-12,8 da fala)
  fala 12,9-18,75 "uma réplica 3D completa, com peças comerciais reais."
                 <- broll/gemeo_holograma_para_solido.mp4 (transicao_gemeo.py): entra com fusão de 0,3 s, holograma
                    com holograma; em "uma réplica" a mesma linha de luz volta e revela o nosso gêmeo; a câmera não
                    para: aproxima, a porta do painel abre em "3D completa", e em "com peças comerciais reais" passa
                    pelo painel de comando (Arduino, ESP32, relés) e desliza até os 50 PZEM-016.
O salto 5,2 -> 8,4 cai no trecho em que o interior está parado (3 s iguais), então o corte não aparece.
O som do próprio vídeo do Flow (porta, clique da placa, ar da sala) entra por baixo da voz, com os mesmos cortes e
velocidades da imagem; no gêmeo (tela 3D, sem som) ele some aos poucos. A voz passa pelo tratamento de ambiencia.py
para não soar dublada.

Antes: node broll/grava_gemeo_cinema.mjs <pasta> grava solido|linhas leo (vite na porta 5320) -> broll/gemeo_cine_leo_*.mp4
       python transicao_gemeo.py
Uso:   python monta_leo.py
Saída: edicao/sincronizados/leo_proposta.mp4
"""
import os, subprocess
import numpy as np
import ambiencia

AQUI = os.path.dirname(os.path.abspath(__file__))
PITCH = os.path.dirname(AQUI)
VIDEO = os.path.join(PITCH, 'video gemini', 'parte do leo.mp4')
GEMEO = os.path.join(AQUI, 'broll', 'gemeo_holograma_para_solido.mp4')
VOZ = os.path.join(PITCH, 'videos', 'audio_tratado', '03_pedro_proposta.wav')
SAIDA = os.path.join(AQUI, 'sincronizados', 'leo_proposta.mp4')
SECO = SAIDA.replace('.mp4', '_seco.mp4')
CAMA_DB = -4.0   # som da cena um pouco abaixo do original (a voz é o principal)
SOME = 0.5       # s: o som do Flow some aos poucos no fim (o gêmeo não tem som)

# trechos do Flow: (início no vídeo, fim no vídeo, início na fala, fim na fala)
TRECHOS = [
    (0.6, 5.2, 0.0, 3.9),
    (8.4, 13.6, 3.9, 8.2),
    (14.9, 21.7, 8.2, 13.2),
]
ENTRA_GEMEO = 12.9    # s da fala: o gêmeo entra (fusão até o fim do último trecho do Flow)
DUR = 18.75           # fim da fala
FUNDE = TRECHOS[-1][3] - ENTRA_GEMEO

f, partes, fa, pa = [], [], [], []
for n, (v0, v1, r0, r1) in enumerate(TRECHOS):
    vel = (v1 - v0) / (r1 - r0)
    d = r1 - r0
    f.append(f'[0:v]trim=start={v0}:end={v1},setpts=(PTS-STARTPTS)/{vel:.5f},fps=24,setsar=1[v{n}]')
    partes.append(f'[v{n}]')
    sai = SOME if n == len(TRECHOS) - 1 else 0.04
    fa.append(f'[0:a]atrim=start={v0}:end={v1},asetpts=PTS-STARTPTS,atempo={vel:.5f},'
              f'afade=t=in:d=0.04,afade=t=out:st={d - sai:.3f}:d={sai}[a{n}]')
    pa.append(f'[a{n}]')
    print(f'fala {r0:5.2f}-{r1:5.2f}  <-  Flow  {v0:5.2f}-{v1:5.2f}  (x{vel:.2f})')
print(f'fala {ENTRA_GEMEO:5.2f}-{DUR:5.2f}  <-  gêmeo  0.00-{DUR - ENTRA_GEMEO:.2f}  (x1.00, fusão {FUNDE:.2f} s)')
f.append(''.join(partes) + f'concat=n={len(TRECHOS)}:v=1:a=0,settb=1/24[flow]')
f.append(f'[1:v]trim=duration={DUR - ENTRA_GEMEO:.3f},setpts=PTS-STARTPTS,scale=1280:720,fps=24,setsar=1,settb=1/24[gem]')
# arredondamento de quadros pode perder 1 quadro: repete o último e corta na duração exata da fala
f.append(f'[flow][gem]xfade=transition=fade:duration={FUNDE:.3f}:offset={ENTRA_GEMEO},'
         f'tpad=stop_mode=clone:stop_duration=0.5,trim=end_frame={round(DUR * 24)}[v]')
f.append(f'[2:a]atrim=end={DUR},asetpts=PTS-STARTPTS[a]')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', VIDEO, '-i', GEMEO, '-i', VOZ, '-filter_complex', ';'.join(f),
                '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', '16', '-preset', 'slow', '-pix_fmt', 'yuv420p',
                '-c:a', 'aac', '-b:a', '192k', SECO], check=True)
# som da cena com os mesmos cortes da imagem; depois, silêncio até o fim
fa.append(''.join(pa) + f'concat=n={len(TRECHOS)}:v=0:a=1,aresample={ambiencia.SR},apad=whole_dur={DUR}[c]')
bruto = subprocess.run(['ffmpeg', '-v', 'error', '-i', VIDEO, '-filter_complex', ';'.join(fa), '-map', '[c]',
                        '-ac', '2', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
cama = np.frombuffer(bruto, np.float32).astype(np.float64).reshape(-1, 2)
ambiencia.mixa(SECO, SAIDA, cama, CAMA_DB)
os.remove(SECO)
print('ok', SAIDA)
