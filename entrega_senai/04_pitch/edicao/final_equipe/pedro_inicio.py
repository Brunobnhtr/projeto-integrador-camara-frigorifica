"""Imagem inicial (9:16) do Pedro sozinho para o Gemini: o quadro 12 de gemini_rostos_pedro.mp4 (rosto real, jaleco),
recortado em volta dele, com o resto trocado pelo laboratório vazio (sem o braço do Tauan).

Antes:  ffmpeg -ss 0.5 -i gemini_rostos_pedro.mp4 -frames:v 1 vis/pedro_q12.png
        <venv>/python.exe seg_recorte.py vis/pedro_q12.png 1234 220 472 840 vis/seg_pedro_ini
Uso:    py -3.12 pedro_inicio.py   -> pedro_gemini_inicio.png (1080 x 1920)
"""
import os
import cv2
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
X, Y, W, H = 1234, 220, 472, 840          # recorte no quadro 1920 x 1080 (o mesmo do vídeo do grupo)


def ler(p, flag=cv2.IMREAD_COLOR):
    return cv2.imdecode(np.fromfile(p, np.uint8), flag)


q = ler(os.path.join(AQUI, 'vis', 'pedro_q12.png')).astype(np.float32)
lab = ler(os.path.join(AQUI, '..', '..', 'higgsfield', 'referencias', 'LAB_REFERENCIA.png'))
lab = cv2.resize(lab, (1920, 1080), interpolation=cv2.INTER_AREA).astype(np.float32)
m = ler(os.path.join(AQUI, 'vis', 'seg_pedro_ini', '00000.png'), 0).astype(np.float32) / 255

# só o Pedro: as máscaras dos dois se tocam no braço; em cada linha, corta no ponto mais fraco entre eles
for y in range(H):
    c = 90 + int(np.argmin(cv2.GaussianBlur(m[y:y + 1, 90:150], (0, 0), 2)[0]))
    m[y, :c + 2] = 0
b = (m > 0.5).astype(np.uint8)
n, rot, st, _ = cv2.connectedComponentsWithStats(b)
pedro = rot[400, 236]
m = m * (rot == pedro)
m = cv2.GaussianBlur(cv2.erode(m, np.ones((3, 3), np.uint8)), (0, 0), 1.0)

Q, L = q[Y:Y + H, X:X + W], lab[Y:Y + H, X:X + W].copy()
# cor do laboratório casada com a do vídeo no fundo longe de pessoas (a·x + b por canal)
fundo = cv2.erode((m < 0.02).astype(np.uint8), np.ones((25, 25), np.uint8)) > 0
fundo[:, :150] = False                                       # a faixa do Tauan não vale
for c in range(3):
    A = np.stack([L[..., c][fundo], np.ones(fundo.sum(), np.float32)], 1)
    g, k = np.linalg.lstsq(A, Q[..., c][fundo], rcond=None)[0]
    L[..., c] = L[..., c] * np.clip(g, 0.8, 1.2) + np.clip(k, -30, 30)
# longe do Tauan fica o próprio vídeo (com as placas e o chão dele); só a faixa da esquerda vira laboratório
esq = np.zeros((H, W), np.float32)
esq[:, :175] = 1
esq = cv2.GaussianBlur(esq, (0, 0), 12)
base = Q * (1 - esq[..., None]) + L * esq[..., None]
img = base * (1 - m[..., None]) + Q * m[..., None]
img = cv2.resize(img.clip(0, 255), (1080, 1920), interpolation=cv2.INTER_LANCZOS4)
img = cv2.addWeighted(img, 1.3, cv2.GaussianBlur(img, (0, 0), 2.0), -0.3, 0)
cv2.imencode('.png', img.clip(0, 255).astype(np.uint8))[1].tofile(os.path.join(AQUI, 'pedro_gemini_inicio.png'))
print('ok')
