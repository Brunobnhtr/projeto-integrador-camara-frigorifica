"""Põe a cabeça REAL do Pedro (vídeo dele dizendo "Obrigado!", videos/videos_tratados/07d_pedro_obrigado.mp4) no corpo
do Pedro do Gemini, que já está de jaleco. O Genjutsu não tinha mudado o rosto dele.

- tempo: o "Obrigado!" real (1,72 s do clipe) cai no "Obrigado!" do Gemini (5,35 s); antes disso, o trecho em que ele
  está calado (0,40-1,55 s) vai e volta; depois, o fim (2,25-2,70 s) vai e volta
- posição: o rosto real é seguido por pontos (Lucas-Kanade); o centro dele vai para o centro da cabeça do Gemini
  (máscaras DeepLab dos recortes: seg_recorte.py), na escala das duas cabeças (137 px -> 94 px)
- cor: a pele real casada com a do Gemini (média e desvio, uma vez para o clipe todo)
- o que sobra da cabeça do Gemini fora da cabeça real vira fundo do laboratório

Uso:  py -3.12 cabeca_pedro.py   -> gemini_rostos_pedro.mp4 (1920 x 1080, mesmos quadros de gemini_rostos.mp4)
"""
import os
import cv2
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
PITCH = os.path.dirname(os.path.dirname(AQUI))
REAL = os.path.join(PITCH, 'videos', 'videos_tratados', '07d_pedro_obrigado.mp4')
GEMINI = os.path.join(AQUI, 'gemini_rostos.mp4')
SAIDA = os.path.join(AQUI, 'gemini_rostos_pedro.mp4')
RX, RY = 780, 0                 # recorte da máscara real (seg_pedro_real/)
GX, GY = 1290, 160              # recorte da máscara do Gemini (seg_pedro_gemini/)
G0 = 1.2083                     # s do vídeo do Gemini no quadro 0 de gemini_rostos.mp4
OBR_REAL, OBR_GEMINI = 1.72, 5.35
CALADO = (0.40, 1.55)
FIM = (2.25, 2.70)
ESC = 94 / 137


def le(p):
    cap = cv2.VideoCapture(p)
    fps = cap.get(cv2.CAP_PROP_FPS)
    fs = []
    while True:
        ok, f = cap.read()
        if not ok:
            return fs, fps
        fs.append(f)


def tri(x, L):
    """0 -> L -> 0 -> L ... (vai e volta) para x >= 0"""
    x = x % (2 * L)
    return x if x <= L else 2 * L - x


def instante_real(g):
    """s do clipe real que aparece no instante g do vídeo do Gemini"""
    r = g - (OBR_GEMINI - OBR_REAL)
    if r < CALADO[0]:
        return CALADO[0] + tri(CALADO[0] - r, CALADO[1] - CALADO[0])
    if r > FIM[1]:
        return FIM[1] - tri(r - FIM[1], FIM[1] - FIM[0])
    return r


def quadro(fs, fps, t):
    x = t * fps
    i = int(np.clip(np.floor(x), 0, len(fs) - 1))
    j = min(i + 1, len(fs) - 1)
    a = float(x - np.floor(x))
    return i, j, a


def suave(x, r):
    p = np.pad(x, ((r, r), (0, 0)), mode='edge')
    k = np.ones(2 * r + 1) / (2 * r + 1)
    return np.stack([np.convolve(p[:, c], k, 'valid') for c in range(x.shape[1])], 1)


reais, fps_r = le(REAL)
gem, fps_g = le(GEMINI)
mr = [cv2.imdecode(np.fromfile(os.path.join(AQUI, 'seg_pedro_real', f'{i:05d}.png'), np.uint8), 0).astype(np.float32) / 255 for i in range(len(reais))]
mg = [cv2.imdecode(np.fromfile(os.path.join(AQUI, 'seg_pedro_gemini', f'{i:05d}.png'), np.uint8), 0).astype(np.float32) / 255 for i in range(len(gem))]

# 1) âncora de cada cabeça pela máscara: linha do pescoço (a mais estreita entre o queixo e os ombros) e o meio da
#    cabeça nas linhas do rosto. Pontos seguidos escorregavam; a máscara não escorrega.
def ancora(m, faixa_pescoco):
    b = m > 0.5
    larg = b.sum(1).astype(np.float64)
    a0, a1 = faixa_pescoco
    pesc = a0 + int(np.argmin(larg[a0:a1]))
    cols = [np.nonzero(b[y])[0] for y in range(pesc - 105, pesc - 30)]
    cx = np.median([(q.min() + q.max()) / 2 for q in cols if len(q) > 20])
    return cx, pesc


cr = suave(np.array([[RX + x, RY + p] for x, p in (ancora(m, (110, 175)) for m in mr)], np.float64), 1)
cg = suave(np.array([[GX + x, GY + p] for x, p in (ancora(m, (170, 225)) for m in mg)], np.float64), 3)
# o ponto que casa: o meio do rosto (65 px acima do pescoço no real, 65 x ESC no Gemini)
cr[:, 1] -= 65
cg[:, 1] -= 65 * ESC
print('pescoço real (y):', (cr[:, 1] + 65).min().round(), '-', (cr[:, 1] + 65).max().round(),
      ' Gemini:', (cg[:, 1] + 65 * ESC).min().round(), '-', (cg[:, 1] + 65 * ESC).max().round())

# forma da cabeça tirada dos quadros limpos (25-50, sem nada da parede grudado no cabelo), alinhada pela âncora:
# o que a máscara de um quadro tiver fora dela (o objeto escuro da parede perto do cabelo) sai
acum = np.zeros_like(mr[0])
for i in range(25, 51):
    dx, dy = cr[25] - cr[i]
    acum += cv2.warpAffine(mr[i], np.float32([[1, 0, dx], [0, 1, dy]]), mr[i].shape[::-1])
FORMA = cv2.dilate((acum / 26 > 0.5).astype(np.float32), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))

# 3) cor: pele do rosto real -> pele do rosto do Gemini (oval central do rosto)
def pele(img, cx, cy, rx, ry):
    m = np.zeros(img.shape[:2], np.uint8)
    cv2.ellipse(m, (int(cx), int(cy)), (int(rx), int(ry)), 0, 0, 360, 255, -1)
    return img[m > 0].astype(np.float32)
pr = np.concatenate([pele(reais[i], cr[i][0], cr[i][1] - 5, 26, 28) for i in range(0, len(reais), 6)])
pg = np.concatenate([pele(gem[i], cg[i][0], cg[i][1] - 5, 18, 19) for i in range(0, len(gem), 6)])
mu_r, sd_r, mu_g, sd_g = pr.mean(0), pr.std(0), pg.mean(0), pg.std(0)
ganho = np.clip(sd_g / sd_r, 0.7, 1.3)
print('cor real -> gemini:', mu_r.round(1), '->', mu_g.round(1), 'ganho', ganho.round(2))

# 4) fundo do laboratório atrás da cabeça (o enquadramento do Gemini é o do laboratório original)
lab = cv2.imdecode(np.fromfile(os.path.join(PITCH, 'higgsfield', 'referencias', 'LAB_REFERENCIA.png'), np.uint8), 1)
lab = cv2.GaussianBlur(cv2.resize(lab, (1920, 1080), interpolation=cv2.INTER_AREA), (0, 0), 1.0).astype(np.float32)

tmp = SAIDA.replace('.mp4', '_bruto.avi')
w = cv2.VideoWriter(tmp, cv2.VideoWriter_fourcc(*'MJPG'), fps_g, (1920, 1080))
for k, f in enumerate(gem):
    t = instante_real(G0 + k / fps_g)
    i, j, a = quadro(reais, fps_r, t)
    R = cv2.addWeighted(reais[i], 1 - a, reais[j], a, 0).astype(np.float32)
    M = mr[i] * (1 - a) + mr[j] * a
    cx, cy = cr[i] * (1 - a) + cr[j] * a
    # só a cabeça e o pescoço: máscara real dentro de um oval (tira o que gruda no cabelo)
    oval = np.zeros(M.shape, np.float32)
    cv2.ellipse(oval, (int(cx - RX), int(cy - RY - 5)), (64, 95), 0, 0, 360, 1.0, -1)
    corte = np.zeros_like(M)
    corte[:int(cy - RY + 65 + 10)] = 1                                  # até um pouco abaixo do pescoço
    corte = cv2.GaussianBlur(corte, (0, 0), 6)
    Mr = np.zeros((1080, 1920), np.float32)
    dx, dy = np.array([cx, cy]) - cr[25]
    forma = cv2.warpAffine(FORMA, np.float32([[1, 0, dx], [0, 1, dy]]), M.shape[::-1])
    # nada esverdeado (pele e cabelo não são verdes: é a parede de trás) e a borda de cima do vídeo real some aos poucos
    Rc = R[RY:RY + M.shape[0], RX:RX + M.shape[1]]
    verde = ((Rc[..., 1] - np.maximum(Rc[..., 0], Rc[..., 2])) > 4).astype(np.float32)
    verde = cv2.dilate(verde, np.ones((5, 5), np.uint8))
    topo = np.clip((np.arange(M.shape[0], dtype=np.float32)[:, None] - 1) / 8, 0, 1)
    Mr[RY:RY + M.shape[0], RX:RX + M.shape[1]] = cv2.GaussianBlur(M * oval * corte * forma * (1 - verde) * topo, (0, 0), 1.2)
    R = ((R - mu_r) * ganho + mu_g).clip(0, 255)
    R = cv2.addWeighted(R, 1.35, cv2.GaussianBlur(R, (0, 0), 1.6), -0.35, 0)      # o vídeo de celular é mais macio
    # real -> Gemini: escala ESC em volta do rosto real, centro no centro da cabeça do Gemini
    gx, gy = cg[k]
    A = np.float32([[ESC, 0, gx - ESC * cx], [0, ESC, gy - ESC * cy]])
    Rw = cv2.warpAffine(R, A, (1920, 1080), flags=cv2.INTER_AREA)
    Mw = cv2.warpAffine(Mr, A, (1920, 1080), flags=cv2.INTER_LINEAR)
    out = f.astype(np.float32)
    # a cabeça do Gemini (acima do colarinho) que não fica coberta vira fundo
    Mg = np.zeros((1080, 1920), np.float32)
    mgk = mg[k].copy()
    mgk[int(gy - GY + 65 * ESC + 4):] = 0                              # só acima do pescoço
    y_topo_real = int(round(A[1, 2] + ESC * (RY + 9)))                  # onde fica a borda de cima do vídeo real
    mgk[:max(y_topo_real - GY, 0)] = 0                                  # acima dela fica o cabelo do Gemini
    Mg[GY:GY + mgk.shape[0], GX:GX + mgk.shape[1]] = mgk
    Mg = cv2.GaussianBlur(cv2.dilate(Mg, np.ones((5, 5), np.uint8)), (0, 0), 1.5)
    out = out * (1 - Mg[..., None]) + lab * Mg[..., None]
    out = out * (1 - Mw[..., None]) + Rw * Mw[..., None]
    w.write(out.clip(0, 255).astype(np.uint8))
w.release()
os.system(f'ffmpeg -v error -y -i "{tmp}" -c:v libx264 -crf 14 -preset slow -pix_fmt yuv420p "{SAIDA}"')
os.remove(tmp)
print('ok', SAIDA)
