"""Take final separado (1/2): o fundo limpo e o quadro inicial do Bruno para o Gemini.

- fundo_lab.png: LAB_REFERENCIA alinhado (ECC) ao enquadramento do vídeo do Gemini, 1920 x 1080, sem ninguém.
- bruno_inicio_gemini.png: o mesmo fundo com só o Bruno no centro (recortado do quadro 120 do take antigo).

Uso:  py -3.12 fundo_e_inicio.py
"""
import os, subprocess
import cv2
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
FE = os.path.dirname(AQUI)
REF = os.path.join(FE, '..', '..', 'higgsfield', 'referencias', 'LAB_REFERENCIA.png')
VIDEO = os.path.join(FE, 'gemini_rostos_leo_novo.mp4')
QUADRO = 120                       # Bruno de frente, parado, boca fechada
ler = lambda c, f=cv2.IMREAD_COLOR: cv2.imdecode(np.fromfile(c, np.uint8), f)
grava = lambda c, im: cv2.imencode('.png', im)[1].tofile(c)


def quadro(k):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', VIDEO, '-vf', 'select=eq(n\\,%d)' % k, '-frames:v', '1',
                        '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, np.uint8).reshape(1080, 1920, 3).copy()


ref = ler(REF)
fr = quadro(QUADRO)
ref0 = cv2.resize(ref, (1920, 1080), interpolation=cv2.INTER_AREA)
# alinha só pelo que não tem gente: faixa de cima e as laterais
m = np.zeros((1080, 1920), np.uint8)
m[:330] = 1; m[:, :300] = 1; m[:, 1640:] = 1
g = lambda im: cv2.GaussianBlur(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), (0, 0), 2).astype(np.float32) / 255
H = np.eye(3, dtype=np.float32)
_, H = cv2.findTransformECC(g(fr), g(ref0), H, cv2.MOTION_HOMOGRAPHY,
                            (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 300, 1e-6), m, 5)
S = np.diag([ref.shape[1] / 1920, ref.shape[0] / 1080, 1]).astype(np.float32)
fundo = cv2.warpPerspective(ref, S @ H, (1920, 1080), flags=cv2.INTER_AREA | cv2.WARP_INVERSE_MAP,
                            borderMode=cv2.BORDER_REPLICATE)
print('H =', np.round(H, 4).tolist())
erro = np.abs(fundo.astype(int) - fr.astype(int)).mean(axis=2)
print('diferença média no fundo (0-255):', round(float(erro[m > 0].mean()), 1))
grava(os.path.join(AQUI, 'fundo_lab.png'), fundo)

# Bruno: DeepLab (borda fina) x Mask R-CNN (só ele), no recorte 740 200 420 860
x, y = 740, 200
s = ler(os.path.join(FE, 'seg_bruno_base', f'{QUADRO:05d}.png'), 0).astype(np.float32) / 255
i = (ler(os.path.join(FE, 'seg_bruno_inst', f'{QUADRO:05d}.png'), 0) > 127).astype(np.uint8)
i = cv2.GaussianBlur(cv2.dilate(i, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))).astype(np.float32), (0, 0), 1.5)
a = np.clip((s * i - 0.55) / 0.25, 0, 1)
a = cv2.erode(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))   # tira a franja do fundo antigo
a = cv2.GaussianBlur(a, (0, 0), 1.2)
A = np.zeros((1080, 1920), np.float32)
A[y:y + a.shape[0], x:x + a.shape[1]] = a
A = A[..., None]
ini = (fr * A + fundo * (1 - A)).astype(np.uint8)
grava(os.path.join(AQUI, 'bruno_inicio_gemini.png'), ini)
grava(os.path.join(AQUI, 'bruno_quadro120_alfa.png'), np.dstack([fr, (A[..., 0] * 255).astype(np.uint8)]))
