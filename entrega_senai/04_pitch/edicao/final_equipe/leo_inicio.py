"""Imagem inicial (9:16) do Leo sozinho para o Gemini, como a do Pedro (pedro_inicio.py): o quadro 12 do vídeo do grupo
(gemini_rostos_pedro_novo.mp4), recortado em volta dele, com o Gilberson e o Bruno trocados pelo laboratório vazio.
O rosto que o Gemini fez não é o dele: a cabeça real (refs/2_leo.jpg, metade esquerda, de frente) entra no lugar,
na imagem já ampliada (assim o rosto fica nítido).

Antes:  ffmpeg -ss 0.5 -i gemini_rostos_pedro_novo.mp4 -frames:v 1 vis/leo_q12.png
        <venv>/python.exe seg_recorte.py vis/leo_q12.png 474 220 472 840 vis/seg_leo_ini
        <venv>/python.exe seg_recorte.py refs/2_leo.jpg 0 0 940 1200 vis/seg_leo_foto
Uso:    py -3.12 leo_inicio.py   -> leo_gemini_inicio.png (1080 x 1920)
"""
import os
import cv2
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
X, Y, W, H = 474, 220, 472, 840               # recorte no quadro 1920 x 1080 do grupo
SW, SH = 1080, 1920


def ler(p, flag=cv2.IMREAD_COLOR):
    return cv2.imdecode(np.fromfile(p, np.uint8), flag)


q = ler(os.path.join(AQUI, 'vis', 'leo_q12.png')).astype(np.float32)
lab = ler(os.path.join(AQUI, '..', '..', 'higgsfield', 'referencias', 'LAB_REFERENCIA.png'))
lab = cv2.resize(lab, (1920, 1080), interpolation=cv2.INTER_AREA).astype(np.float32)
m = ler(os.path.join(AQUI, 'vis', 'seg_leo_ini', '00000.png'), 0).astype(np.float32) / 255

b = (m > 0.4).astype(np.uint8)
_, rot, _, _ = cv2.connectedComponentsWithStats(b)
leo = (rot == rot[400, 236]).astype(np.float32)
outros = ((m > 0.2) & (leo < 0.5)).astype(np.float32)
outros = cv2.GaussianBlur(cv2.dilate(outros, np.ones((21, 21), np.uint8)), (0, 0), 6)
m = cv2.GaussianBlur(m * cv2.dilate(leo, np.ones((5, 5), np.uint8)), (0, 0), 0.8)

Q, L = q[Y:Y + H, X:X + W], lab[Y:Y + H, X:X + W].copy()
fundo = cv2.erode(((m < 0.02) & (outros < 0.02)).astype(np.uint8), np.ones((15, 15), np.uint8)) > 0
for c in range(3):
    A = np.stack([L[..., c][fundo], np.ones(fundo.sum(), np.float32)], 1)
    g, k = np.linalg.lstsq(A, Q[..., c][fundo], rcond=None)[0]
    L[..., c] = L[..., c] * np.clip(g, 0.8, 1.2) + np.clip(k, -30, 30)
base = Q * (1 - outros[..., None]) + L * outros[..., None]
img = base * (1 - m[..., None]) + Q * m[..., None]
img = cv2.resize(img.clip(0, 255), (SW, SH), interpolation=cv2.INTER_LANCZOS4)
img = cv2.addWeighted(img, 1.3, cv2.GaussianBlur(img, (0, 0), 2.0), -0.3, 0)
cv2.imencode('.png', img.clip(0, 255).astype(np.uint8))[1].tofile(os.path.join(AQUI, 'vis', 'leo_base.png'))
Lup = cv2.resize(L, (SW, SH), interpolation=cv2.INTER_LANCZOS4)          # laboratório atrás dele, ampliado
mup = cv2.resize(m, (SW, SH), interpolation=cv2.INTER_LINEAR)

# ---- cabeça real
F = ler(os.path.join(AQUI, 'refs', '2_leo.jpg')).astype(np.float32)
mf = np.zeros(F.shape[:2], np.float32)
mf[:1200, :940] = ler(os.path.join(AQUI, 'vis', 'seg_leo_foto', '00000.png'), 0).astype(np.float32) / 255
mf[:, 940:] = 0                                                         # só a metade esquerda (o rosto de perto)
# borda: a parede bege sai (o cabelo é escuro; a pele é mais rosada que a parede)
b, g, r = F[..., 0], F[..., 1], F[..., 2]
parede = (g > 0.86 * r) & (b < 0.85 * g) & ((r + g + b) / 3 > 105)
faixa = cv2.dilate(((mf > 0.05) & (mf < 0.95)).astype(np.uint8), np.ones((31, 31), np.uint8)) > 0
mf[faixa & parede] = 0
mf = cv2.morphologyEx(mf, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
# corte abaixo do queixo (y 560 na foto), com pescoço para cobrir o do corpo: a gola da camiseta não entra
corte = np.clip((625 - np.arange(F.shape[0], dtype=np.float32)) / 30, 0, 1)[:, None]
mf = cv2.GaussianBlur(mf * corte, (0, 0), 2.0)

# olho esq., olho dir., base do nariz, boca, queixo
FOTO_PTS = np.float32([[403, 343], [515, 347], [458, 420], [460, 462], [458, 560]])
ALVO_PTS = np.float32([[512, 282], [580, 283], [548, 318], [548, 343], [548, 395]])
A, _ = cv2.estimateAffinePartial2D(FOTO_PTS, ALVO_PTS)
print('escala da cabeça', np.hypot(A[0, 0], A[0, 1]).round(3), 'giro', np.degrees(np.arctan2(A[1, 0], A[0, 0])).round(1))
Fw = cv2.warpAffine(F, A, (SW, SH), flags=cv2.INTER_AREA)
Mw = cv2.warpAffine(mf, A, (SW, SH), flags=cv2.INTER_LINEAR)


def oval(cx, cy, rx, ry, forma):
    o = np.zeros(forma, np.uint8)
    cv2.ellipse(o, (int(cx), int(cy)), (int(rx), int(ry)), 0, 0, 360, 255, -1)
    return o > 0


# cor: pele da foto (luz de fora) -> pele do rosto do Gemini (luz do laboratório)
pf = oval(460, 440, 80, 100, F.shape[:2])
pa = oval(548, 325, 38, 50, (SH, SW))
mu_f, sd_f = F[pf].mean(0), F[pf].std(0)
mu_a, sd_a = img[pa].mean(0), img[pa].std(0)
ganho = np.clip(sd_a / sd_f, 0.75, 1.25)
Fw = ((Fw - mu_f) * ganho + mu_a).clip(0, 255)
print('cor foto -> alvo', mu_f.round(1), '->', mu_a.round(1), 'ganho', ganho.round(2))

# a cabeça do Gemini que sobrar fora da cabeça real (acima do pescoço) vira laboratório
velha = mup.copy()
velha[385:] = 0
velha = cv2.GaussianBlur(cv2.dilate(velha, np.ones((7, 7), np.uint8)), (0, 0), 2)
out = img * (1 - velha[..., None]) + Lup * velha[..., None]
out = out * (1 - Mw[..., None]) + Fw * Mw[..., None]
cv2.imencode('.png', out.clip(0, 255).astype(np.uint8))[1].tofile(os.path.join(AQUI, 'leo_gemini_inicio.png'))
print('ok')
