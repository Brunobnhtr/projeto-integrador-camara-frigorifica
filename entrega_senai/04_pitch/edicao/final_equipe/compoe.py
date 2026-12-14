"""Foto da equipe no laboratório, montada com as fotos REAIS de cada um (recorta.py) sobre o laboratório vazio
(higgsfield/referencias/LAB_REFERENCIA.png, o mesmo dos vídeos do Flow). O Leo vem da foto 'equipe com leo.png'.
Vira o quadro inicial do vídeo do fechamento (Flow): o Bruno no meio, meio passo à frente, os quatro em volta, de corpo
inteiro e a uns 4 m da câmera.

Uso:  py -3.12 compoe.py   -> equipe_flow_inicio.png (1920x1080)
"""
import os
import cv2
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
FUNDO = os.path.join(AQUI, '..', '..', 'higgsfield', 'referencias', 'LAB_REFERENCIA.png')
W, H = 1920, 1080
# (arquivo, centro x, base dos pés y, altura em px) - o Bruno no meio, meio passo à frente (mais baixo e maior)
PESSOAS = [('gilberson', 470, 985, 720), ('pedro', 1470, 985, 715), ('leo', 715, 990, 695),
           ('tauan', 1215, 990, 725), ('bruno', 960, 1030, 760)]
CLAREIA = 1.08                  # o laboratório é claro: as pessoas um pouco mais claras para casar com a luz


def ler(p, flag=cv2.IMREAD_UNCHANGED):
    return cv2.imdecode(np.fromfile(p, np.uint8), flag)


def recorte(nome):
    im = ler(os.path.join(AQUI, nome + '.png'))
    rgb, a = im[..., :3].astype(np.float32), im[..., 3].astype(np.float32) / 255
    m = (a > 0.5).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    maior = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
    a = a * (lab == maior)                                    # só a pessoa principal (tira braço de vizinho)
    a = np.clip((a - 0.45) / 0.3, 0, 1)
    a = cv2.erode(a, np.ones((3, 3), np.uint8))                # sem o halo da parede de trás
    a = cv2.GaussianBlur(a, (0, 0), 1.0)
    ys, xs = np.nonzero(a > 0.5)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    return rgb[y0:y1, x0:x1], a[y0:y1, x0:x1]


def cor_jaleco(rgb, a):
    b, g, r = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    v = rgb.mean(2)
    sel = (a > 0.9) & (b > r + 15) & (v < 130) & (v > 25)
    return np.median(rgb[sel], 0)


fundo = cv2.resize(ler(FUNDO, cv2.IMREAD_COLOR), (W, H), interpolation=cv2.INTER_AREA).astype(np.float32)
pessoas = {n: recorte(n) for n, *_ in PESSOAS}
alvo = np.median([cor_jaleco(*pessoas[n]) for n in pessoas], axis=0)        # o mesmo azul-marinho para todos
img = fundo.copy()
# sombras de contato no chão primeiro
sombra = np.zeros((H, W), np.float32)
for n, cx, pe, alt in PESSOAS:
    rgb, a = pessoas[n]
    larg = rgb.shape[1] * alt / rgb.shape[0]
    cv2.ellipse(sombra, (int(cx), int(pe - 4)), (int(min(larg, alt * 0.32) * 0.55), 16), 0, 0, 360, 1.0, -1)
sombra = cv2.GaussianBlur(sombra, (0, 0), 12)
img *= (1 - 0.45 * sombra)[..., None]
for n, cx, pe, alt in PESSOAS:
    rgb, a = pessoas[n]
    k = np.clip(alvo / cor_jaleco(rgb, a), 0.8, 1.25)
    k = k / k.mean() * np.clip(k.mean(), 0.85, 1.2)
    rgb = (rgb * k * CLAREIA).clip(0, 255)
    esc = alt / rgb.shape[0]
    nw, nh = int(round(rgb.shape[1] * esc)), int(round(rgb.shape[0] * esc))
    interp = cv2.INTER_AREA if esc < 1 else cv2.INTER_CUBIC
    rgb, a = cv2.resize(rgb, (nw, nh), interpolation=interp), cv2.resize(a, (nw, nh), interpolation=interp)
    x0, y0 = int(round(cx - nw / 2)), int(round(pe - nh))
    xa, ya, xb, yb = max(0, x0), max(0, y0), min(W, x0 + nw), min(H, y0 + nh)
    sub_a = a[ya - y0:yb - y0, xa - x0:xb - x0, None]
    img[ya:yb, xa:xb] = img[ya:yb, xa:xb] * (1 - sub_a) + rgb[ya - y0:yb - y0, xa - x0:xb - x0] * sub_a
cv2.imencode('.png', img.clip(0, 255).astype(np.uint8))[1].tofile(os.path.join(AQUI, 'equipe_flow_inicio.png'))
print('ok', alvo.round(1))
