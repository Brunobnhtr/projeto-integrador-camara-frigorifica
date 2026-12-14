"""Cola de volta no vídeo do Gemini ("videos finais/teste_video_final.mp4") só as cabeças do Gilberson, do Tauan e do
Pedro trocadas no Genjutsu. Eles foram mandados ampliados, lado a lado (rostos3.mp4: janelas de 240 x 405 do original,
ampliadas para 640 x 1080), para o rosto sair com mais detalhe; o Genjutsu devolveu rostos3_genjutsu.mp4 (1280 x 720).

Por quadro e por pessoa: o painel volta para a escala do original (com o ajuste fino de posição medido no corpo), a
cabeça é seguida por pontos (Lucas-Kanade), a cor é casada com o original no entorno e só uma elipse em volta da cabeça
entra, com borda macia. Bruno e Leo ficam como o Gemini fez.

Uso:  py -3.12 cola_rostos.py   -> gemini_rostos.mp4 (6 s: do quadro 29 ao 172 do original, sem áudio)
"""
import os
import cv2
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
ORIGINAL = os.path.join(AQUI, '..', '..', 'videos finais', 'teste_video_final.mp4')
INI = 29                                   # quadro do original que é o 0 do mosaico (s 1,2)
JAN = [(340, 200), (1075, 200), (1335, 200)]          # canto das janelas de 240 x 405 no original (G, T, P)
JW, JH = 240, 405
PW = 1280 / 3                              # largura de um painel na saída do Genjutsu
K = JW / PW                                # painel do Genjutsu -> janela do original (0,5625)
# caixa da cabeça (com barba e pescoço) no 1º quadro do Genjutsu, em pixels do painel
CAIXA = [(140, 105, 280, 320), (168, 100, 343, 330), (142, 105, 292, 330)]
SAIDA = os.path.join(AQUI, 'gemini_rostos.mp4')


def le(p):
    cap = cv2.VideoCapture(p)
    fs = []
    while True:
        ok, f = cap.read()
        if not ok:
            return fs
        fs.append(f)


def suave(x, r=3):
    x = np.asarray(x, np.float64)
    k = np.ones(2 * r + 1) / (2 * r + 1)
    p = np.pad(x, ((r, r),) + ((0, 0),) * (x.ndim - 1), mode='edge')
    return np.stack([np.convolve(p[:, j], k, 'valid') for j in range(x.shape[1])], 1) if x.ndim > 1 else np.convolve(p, k, 'valid')


orig = le(ORIGINAL)
gj = le(os.path.join(AQUI, 'rostos3_genjutsu.mp4'))
mos = le(os.path.join(AQUI, 'rostos3.mp4'))
n = len(gj)
paineis = [[f[:, int(round(PW * p)):int(round(PW * p)) + 426] for f in gj] for p in range(3)]

desl, centros = [], []
for p in range(3):
    # 1) ajuste fino: o painel do Genjutsu x o mosaico original, no corpo (metade de baixo)
    d = []
    for i in range(n):
        a = cv2.cvtColor(cv2.resize(mos[i][:, 640 * p:640 * (p + 1)], (426, 720), interpolation=cv2.INTER_AREA),
                         cv2.COLOR_BGR2GRAY).astype(np.float32)[380:]
        b = cv2.cvtColor(paineis[p][i], cv2.COLOR_BGR2GRAY).astype(np.float32)[380:]
        (dx, dy), r = cv2.phaseCorrelate(a, b)
        d.append((dx, dy) if r > 0.3 and abs(dx) < 6 and abs(dy) < 6 else (np.nan, np.nan))
    d = np.array(d)
    for j in range(2):
        ok = ~np.isnan(d[:, j])
        d[:, j] = np.interp(np.arange(n), np.nonzero(ok)[0], d[ok, j])
    desl.append(suave(d, 4))
    # 2) a cabeça: pontos dentro da caixa seguidos quadro a quadro; o centro anda pela mediana
    x0, y0, x1, y1 = CAIXA[p]
    c = np.array([(x0 + x1) / 2, (y0 + y1) / 2])
    cs = [c.copy()]
    ant = cv2.cvtColor(paineis[p][0], cv2.COLOR_BGR2GRAY)
    for i in range(1, n):
        g = cv2.cvtColor(paineis[p][i], cv2.COLOR_BGR2GRAY)
        hw, hh = (x1 - x0) / 2, (y1 - y0) / 2
        m = np.zeros_like(ant)
        m[int(c[1] - hh * 0.7):int(c[1] + hh * 0.5), int(c[0] - hw * 0.7):int(c[0] + hw * 0.7)] = 255
        pts = cv2.goodFeaturesToTrack(ant, 80, 0.01, 4, mask=m)
        if pts is not None and len(pts) > 6:
            nov, st, _ = cv2.calcOpticalFlowPyrLK(ant, g, pts, None, winSize=(21, 21), maxLevel=3)
            ok = st.ravel() == 1
            if ok.sum() > 5:
                c = c + np.median((nov - pts)[ok].reshape(-1, 2), 0)
        cs.append(c.copy())
        ant = g
    centros.append(suave(np.array(cs), 2))
    print(f'painel {p}: desloc médio {desl[p].mean(0).round(2)}, a cabeça andou até {np.abs(centros[p] - centros[p][0]).max(0).round(1)} px')

tmp = SAIDA.replace('.mp4', '_bruto.avi')
w = cv2.VideoWriter(tmp, cv2.VideoWriter_fourcc(*'MJPG'), 24, (1920, 1080))
for i in range(n):
    out = orig[INI + i].astype(np.float32)
    for p in range(3):
        (jx, jy), (dx, dy), (cx, cy) = JAN[p], desl[p][i], centros[p][i]
        x0, y0, x1, y1 = CAIXA[p]
        # painel -> quadro original (escala K, tirando o ajuste fino), e o mesmo para a máscara
        A = np.float32([[K, 0, jx - K * dx], [0, K, jy - K * dy]])
        P = cv2.warpAffine(paineis[p][i].astype(np.float32), A, (1920, 1080), flags=cv2.INTER_CUBIC)
        m = np.zeros((720, 426), np.float32)
        cv2.ellipse(m, (int(cx), int(cy)), (int((x1 - x0) / 2), int((y1 - y0) / 2)), 0, 0, 360, 1.0, -1)
        M = cv2.warpAffine(m, A, (1920, 1080), flags=cv2.INTER_LINEAR)
        M = cv2.GaussianBlur(M, (0, 0), 3.5)
        # cor: a·x + b por canal, no anel em volta da cabeça
        anel = (cv2.dilate((M > 0.02).astype(np.uint8), np.ones((25, 25), np.uint8)) > 0) & (M < 0.02)
        anel[:jy] = False
        anel[jy + JH:] = False
        anel[:, :jx] = False
        anel[:, jx + JW:] = False
        for ch in range(3):
            X = np.stack([P[..., ch][anel], np.ones(anel.sum(), np.float32)], 1)
            g, b = np.linalg.lstsq(X, out[..., ch][anel], rcond=None)[0]
            P[..., ch] = P[..., ch] * np.clip(g, 0.85, 1.15) + np.clip(b, -25, 25)
        out = out * (1 - M[..., None]) + P * M[..., None]
    w.write(out.clip(0, 255).astype(np.uint8))
w.release()
os.system(f'ffmpeg -v error -y -i "{tmp}" -c:v libx264 -crf 14 -preset slow -pix_fmt yuv420p "{SAIDA}"')
os.remove(tmp)
print('ok', SAIDA)
