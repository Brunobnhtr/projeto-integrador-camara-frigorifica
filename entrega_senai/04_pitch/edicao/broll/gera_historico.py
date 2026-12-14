"""Vídeo da fala B (rastreabilidade) a partir das fotos do dashboard do gêmeo (grava_historico.mjs, em 3840 x 2160):
aproximações suaves que acompanham a fala (tempos do Whisper em edicao/transcricoes/nova_B_rastreabilidade.json).

  0,9-3,0  "Cada produto ganha o seu histórico"            a grade das 50 posições, chegando nas 2 vermelhas (03 e 09)
  3,3-6,1  "temperatura, consumo e o momento exato da falha" a janela do histórico abre; a câmera vai ao gráfico
  6,8-9,8  "É o registro e a rastreabilidade que a empresa pediu" desce para a tabela dos pontos gravados
 10,5-13,2 "e o diagnóstico sai na hora, não no fim do ciclo" fecha no aviso "Reprovado em 02:06 de ensaio"

O tempo do vídeo é o tempo do arquivo de áudio menos INICIO (o monta_pitch corta o áudio no mesmo ponto).
Uso:  py -3.12 gera_historico.py   -> broll/gemeo_historico.mp4 (1280 x 720, 24 fps)
"""
import os
import subprocess
import cv2
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
INICIO, FIM = 0.5, 14.0                     # s do áudio B que o vídeo cobre
FPS, W, H = 24, 1280, 720
K = 2                                       # as fotos são 2x a tela (coordenadas abaixo em px da tela 1920 x 1080)
FUSAO = (3.15, 3.45)                        # a grade vira a janela do histórico

# (t do áudio, x, y, largura) da janela 16:9 que aparece; entre um e outro, curva suave
GRADE = [(0.5, 1290, 330, 630), (3.45, 1530, 452, 372)]
HIST = [(3.15, 285, 150, 1350), (4.0, 300, 165, 1320), (6.1, 440, 230, 1040), (6.8, 440, 250, 1040),
        (9.6, 440, 420, 1040), (10.4, 445, 200, 820), (14.0, 445, 172, 700)]


def ler(p):
    return cv2.imdecode(np.fromfile(p, np.uint8), cv2.IMREAD_COLOR)


def janela(keys, t):
    if t <= keys[0][0]:
        return np.array(keys[0][1:], float)
    for a, b in zip(keys, keys[1:]):
        if t <= b[0]:
            u = (t - a[0]) / (b[0] - a[0])
            u = u * u * (3 - 2 * u)
            return np.array(a[1:], float) * (1 - u) + np.array(b[1:], float) * u
    return np.array(keys[-1][1:], float)


def quadro(fontes, x, y, w):
    """recorte (x, y, w x 9/16 w) em px da tela -> 1280 x 720, sem serrilhado (usa a metade da resolução se encolhe)"""
    esc = W / (w * K)
    img, k = (fontes[1], K / 2) if esc < 0.75 else (fontes[0], K)
    esc = W / (w * k)
    M = np.float32([[esc, 0, -x * k * esc], [0, esc, -y * k * esc]])
    return cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def piramide(p):
    a = ler(p)
    return a, cv2.resize(a, (a.shape[1] // 2, a.shape[0] // 2), interpolation=cv2.INTER_AREA)


grade = piramide(os.path.join(AQUI, 'cine_novo', 'hist_1_grade.png'))
hist = piramide(os.path.join(AQUI, 'cine_novo', 'hist_2_historico.png'))
saida = os.path.join(AQUI, 'gemeo_historico.mp4')
ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS),
                       '-i', '-', '-c:v', 'libx264', '-crf', '16', '-preset', 'slow', '-pix_fmt', 'yuv420p', saida],
                      stdin=subprocess.PIPE)
n = int(round((FIM - INICIO) * FPS))
for i in range(n):
    t = INICIO + i / FPS
    a = np.clip((t - FUSAO[0]) / (FUSAO[1] - FUSAO[0]), 0, 1)
    q = None
    if a < 1:
        q = quadro(grade, *janela(GRADE, t)).astype(np.float32)
    if a > 0:
        h = quadro(hist, *janela(HIST, t)).astype(np.float32)
        q = h if q is None else q * (1 - a) + h * a
    ff.stdin.write(q.clip(0, 255).astype(np.uint8).tobytes())
ff.stdin.close()
ff.wait()
print('ok', saida, n, 'quadros')
