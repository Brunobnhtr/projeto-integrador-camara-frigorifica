"""O Seedance redesenhou as plaquinhas da parede com letras embaralhadas. A câmera do clipe é parada e o enquadramento é o
do laboratório original (LAB_REFERENCIA.png), então cada placa volta do original, alinhada pelo fundo (SIFT) e com um
ajuste fino local, com a luz do quadro e o recorte das pessoas (DeepLab, pasta pessoa/ feita por
../monitor_tauan/seg_pessoa.py).

Uso:  py -3.12 conserta_placas.py [video saida pasta_pessoa desfoque]
      sem argumentos: equipe_seedance.mp4 -> equipe_seedance_placas.mp4 (vídeo sem áudio; o áudio real entra depois)
      grupo do Flow:  py -3.12 conserta_placas.py grupo_genjutsu.mp4 grupo_genjutsu_placas.mp4 pessoa_gj 1.6
"""
import os, glob, sys
import cv2
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
ARGS = sys.argv[1:] or ['equipe_seedance.mp4', 'equipe_seedance_placas.mp4', 'pessoa', '0.7']
VIDEO, SAIDA, PESSOA = (os.path.join(AQUI, a) for a in ARGS[:3])
DESFOQUE = float(ARGS[3])            # o fundo do clipe é mais macio que o original
W, H = 1280, 720
# áreas trocadas, em pixels do original reduzido a 1280 x 720: (x0, y0, x1, y1)
AREAS = [(226, 110, 590, 192),        # LABORATÓRIO DE ENSAIOS TÉRMICOS / Ensaios & Controle Tech
         (222, 193, 287, 238),        # USO OBRIGATÓRIO DE EPI
         (297, 194, 359, 238),        # PROIBIDO OPERAR SEM AUTORIZAÇÃO
         (228, 241, 274, 259),        # EXTINTOR
         (298, 241, 356, 287),        # ELETRICIDADE
         (200, 290, 432, 422),        # tela do monitor
         (900, 275, 1000, 308),       # MEDIÇÃO DOS PRODUTOS / 50 x PZEM-016 - 220 V
         (1100, 134, 1170, 170)]      # SAÍDA


def ler(p, flag=cv2.IMREAD_COLOR):
    return cv2.imdecode(np.fromfile(p, np.uint8), flag)


cap = cv2.VideoCapture(VIDEO)
fps = cap.get(cv2.CAP_PROP_FPS)
fs = []
while True:
    ok, f = cap.read()
    if not ok:
        break
    fs.append(f)
pessoas = [ler(p, cv2.IMREAD_GRAYSCALE) for p in sorted(glob.glob(os.path.join(PESSOA, '*.png')))]
if os.environ.get('TESTE'):
    fs = fs[:len(pessoas)]
assert len(pessoas) == len(fs), (len(pessoas), len(fs))
F = cv2.resize(ler(os.path.join(AQUI, '..', '..', 'higgsfield', 'referencias', 'LAB_REFERENCIA.png')), (W, H),
               interpolation=cv2.INTER_AREA)

# 1) o original -> o clipe (homografia do fundo; a câmera não anda, então uma só para o clipe inteiro)
s = cv2.SIFT_create(6000)
fundo = np.zeros((H, W), np.uint8)
fundo[:150] = 255
fundo[:, :60] = 255
fundo[:, 1180:] = 255
kf, df = s.detectAndCompute(cv2.cvtColor(F, cv2.COLOR_BGR2GRAY), fundo)
Hs = []
for i in range(0, len(fs), 12):
    kv, dv = s.detectAndCompute(cv2.cvtColor(fs[i], cv2.COLOR_BGR2GRAY), fundo)
    mm = [a for a, b in cv2.BFMatcher().knnMatch(df, dv, k=2) if a.distance < 0.75 * b.distance]
    Hm, _ = cv2.findHomography(np.float32([kf[a.queryIdx].pt for a in mm]), np.float32([kv[a.trainIdx].pt for a in mm]),
                               cv2.USAC_MAGSAC, 2.0)
    Hs.append(Hm / Hm[2, 2])
Hg = np.median(Hs, axis=0)
Fw = cv2.warpPerspective(F, Hg, (W, H), flags=cv2.INTER_AREA)
Fw = cv2.GaussianBlur(Fw, (0, 0), DESFOQUE)

# fundo do clipe sem as pessoas: mediana no tempo, só onde não há pessoa
pilha = np.array(fs[::4], np.float32)
pm = np.array(pessoas[::4]) > 60
pilha[pm] = np.nan
limpo = np.nanmedian(pilha, axis=0)
limpo = np.where(np.isnan(limpo), np.median(np.array(fs[::4]), axis=0), limpo).astype(np.float32)

# 2) cada área: ajuste fino de posição (correlação de fase com o fundo limpo) e de luz (a·x + b no anel em volta)
remendos = []
for x0, y0, x1, y1 in AREAS:
    m = 14
    X0, Y0, X1, Y1 = max(x0 - m, 0), max(y0 - m, 0), min(x1 + m, W), min(y1 + m, H)
    a = cv2.cvtColor(Fw[Y0:Y1, X0:X1], cv2.COLOR_BGR2GRAY).astype(np.float32)
    b = cv2.cvtColor(limpo[Y0:Y1, X0:X1].astype(np.uint8), cv2.COLOR_BGR2GRAY).astype(np.float32)
    jan = cv2.createHanningWindow(a.shape[::-1], cv2.CV_32F)
    (dx, dy), resp = cv2.phaseCorrelate(a, b, jan)
    if resp < 0.15 or abs(dx) > 6 or abs(dy) > 6:
        dx = dy = 0.0
    T = np.float32([[1, 0, dx], [0, 1, dy]])
    Fl = cv2.warpAffine(Fw, T, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
    alfa = np.zeros((H, W), np.float32)
    alfa[y0:y1, x0:x1] = 1
    alfa = cv2.GaussianBlur(alfa, (0, 0), 2.5)
    anel = (cv2.dilate((alfa > 0.02).astype(np.uint8), np.ones((15, 15), np.uint8)) > 0) & (alfa < 0.02)
    livre = anel & ~(np.array(pessoas[::4]) > 40).any(0)
    g = []
    for c in range(3):
        A = np.stack([Fl[..., c][livre].astype(np.float32), np.ones(livre.sum(), np.float32)], 1)
        g.append(np.linalg.lstsq(A, limpo[..., c][livre], rcond=None)[0])
    g = np.array(g)
    Fl = (Fl.astype(np.float32) * g[:, 0] + g[:, 1]).clip(0, 255)
    remendos.append((Fl, alfa))
    print(f'área {(x0, y0, x1, y1)}: desloc ({dx:+.2f}, {dy:+.2f}) resp {resp:.2f}  ganho {g[:, 0].round(2)} {g[:, 1].round(1)}')

# 3) quadro a quadro, sem cobrir as pessoas, com o granulado do clipe
rng = np.random.default_rng(1)
ruido = float(np.std(cv2.subtract(fs[0], cv2.GaussianBlur(fs[0], (0, 0), 1.2)).astype(np.float32)[200:260, 620:700]))
tmp = SAIDA.replace('.mp4', '_bruto.avi')
w = cv2.VideoWriter(tmp, cv2.VideoWriter_fourcc(*'MJPG'), fps, (W, H))
for f, pr in zip(fs, pessoas):
    pessoa = cv2.dilate((pr > 90).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))).astype(np.float32)
    pessoa = cv2.GaussianBlur(pessoa, (0, 0), 1.5)
    out = f.astype(np.float32)
    for Fl, alfa in remendos:
        a = (alfa * (1 - pessoa))[..., None]
        out = out * (1 - a) + (Fl + rng.normal(0, ruido * 0.6, Fl.shape)) * a
    w.write(out.clip(0, 255).astype(np.uint8))
w.release()
os.system(f'ffmpeg -v error -y -i "{tmp}" -c:v libx264 -crf 14 -preset slow -pix_fmt yuv420p "{SAIDA}"')
os.remove(tmp)
print('ok', SAIDA)
