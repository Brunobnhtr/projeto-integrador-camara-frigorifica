"""Junta os cinco vídeos do Flow (cada um sozinho no verde, "videos finais/") numa cena só, no laboratório, já no tempo
do fechamento: o Bruno fala, todos dizem "Obrigado!" juntos. Esse vídeo vai inteiro para UMA troca de rosto no
Genjutsu (os cinco de uma vez: o Genjutsu só aceita vídeos de 4 s ou mais e cobra por segundo).

Tempo (T = s do vídeo novo):
  Bruno    sem a pausa do Flow entre a frase e o "Obrigado!"
  outros   o trecho em que escutam (depois do zoom inicial do Flow) um pouco mais lento, para o "Obrigado!" de cada um
           cair junto com o do Bruno; no fim, vai e volta nos últimos quadros sorrindo

Uso:  py -3.12 grupo_flow.py   -> grupo_flow.mp4 (1920 x 1080, sem áudio) e grupo_flow_quadro.png
"""
import os
import cv2
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
PITCH = os.path.dirname(os.path.dirname(AQUI))
FINAIS = os.path.join(PITCH, 'videos finais')
W, H, FPS = 1920, 1080, 24
DUR = 4.6
CORTE_BRUNO = 2.95              # T em que o Bruno pula a pausa
PULO_BRUNO = 4.55               # s do Flow em que ele volta (o "Obrigado!" dele começa em 4,73)
T_OBR = CORTE_BRUNO + 4.73 - PULO_BRUNO
# nome: (início útil no Flow, começo do "Obrigado!" no Flow, centro x, escala, ordem de desenho)
PESSOAS = {'gilberson': (1.60, 4.21, 330, 0.70, 0), 'pedro': (1.40, 4.24, 1590, 0.70, 0),
           'leo': (1.40, 4.23, 690, 0.70, 1), 'tauan': (1.40, 4.08, 1230, 0.70, 1),
           'bruno': (None, 4.73, 960, 0.76, 2)}


def le(nome):
    cap = cv2.VideoCapture(os.path.join(FINAIS, nome + '.mp4'))
    fs = []
    while True:
        ok, f = cap.read()
        if not ok:
            return fs
        fs.append(f)


def instante(nome, T):
    """s do Flow que aparece no instante T"""
    ini, obr, *_ = PESSOAS[nome]
    if nome == 'bruno':
        return T + 0.2 if T < CORTE_BRUNO else PULO_BRUNO + (T - CORTE_BRUNO)
    t = ini + (obr - ini) * T / T_OBR if T < T_OBR else obr + (T - T_OBR)
    fim = 4.92
    return t if t <= fim else 2 * fim - t


def quadro(fs, t):
    x = t * FPS
    i = int(np.clip(np.floor(x), 0, len(fs) - 1))
    j = min(i + 1, len(fs) - 1)
    a = x - np.floor(x)
    return fs[i] if a < 0.02 else cv2.addWeighted(fs[i], 1 - a, fs[j], a, 0)


def chave(f):
    """recorte do verde: alfa e cor sem o reflexo verde"""
    f = f.astype(np.float32)
    b, g, r = f[..., 0], f[..., 1], f[..., 2]
    verde = g - np.maximum(r, b)
    a = 1 - np.clip((verde - 25) / 45, 0, 1)
    a = cv2.GaussianBlur(cv2.erode(a, np.ones((3, 3), np.uint8)), (0, 0), 0.8)
    f[..., 1] = np.minimum(g, np.maximum(r, b) + 6)                 # tira o verde que respinga na borda
    return f, a


def cabeca_gilberson(f, a):
    """no Flow o alto da cabeça do Gilberson ficou fora do quadro: completa com uma meia-elipse da cor da cabeça
    (o Genjutsu redesenha a cabeça inteira por cima)"""
    lin = a[2] > 0.5
    xs = np.nonzero(lin)[0]
    if len(xs) < 20:
        return f, a
    x0, x1 = xs.min(), xs.max()
    ext = 70
    f = np.vstack([np.zeros((ext, f.shape[1], 3), np.float32), f])
    a = np.vstack([np.zeros((ext, a.shape[1]), np.float32), a])
    meio, larg = (x0 + x1) // 2, (x1 - x0) // 6
    pele = f[ext + 95:ext + 120, meio - larg:meio + larg].reshape(-1, 3)        # testa (o Gilberson tem a cabeça raspada)
    cor = np.median(pele, 0)
    topo = f[ext:ext + 60, x0:x1 + 1]
    escuro = (topo.mean(2) < 0.75 * cor.mean())[..., None]                     # o cabelo do Flow vira pele também
    f[ext:ext + 60, x0:x1 + 1] = np.where(escuro, cor * 0.93, topo)
    m = np.zeros(a.shape, np.float32)
    cv2.ellipse(m, ((x0 + x1) // 2, ext + 4), (int((x1 - x0) * 0.47), ext - 22), 0, 180, 360, 1.0, -1)
    m = cv2.GaussianBlur(m, (0, 0), 3)
    f[:ext + 4] = f[:ext + 4] * (1 - m[:ext + 4, :, None]) + cor * m[:ext + 4, :, None]
    a[:ext + 4] = np.maximum(a[:ext + 4], m[:ext + 4])
    # emenda macia e um pouco de volume (mais claro no alto, como a luz de cima)
    faixa = slice(0, ext + 70)
    sombra = np.linspace(1.08, 0.97, ext + 70)[:, None, None]
    suave = cv2.GaussianBlur(f[faixa], (0, 0), 6) * sombra
    pm = cv2.GaussianBlur((a[faixa] > 0.5).astype(np.float32), (0, 0), 4)[..., None] * np.linspace(1, 0, ext + 70)[:, None, None] ** 0.6
    f[faixa] = f[faixa] * (1 - pm) + suave * pm
    return f, a


fundo = cv2.imdecode(np.fromfile(os.path.join(PITCH, 'higgsfield', 'referencias', 'LAB_REFERENCIA.png'), np.uint8), 1)
fundo = cv2.GaussianBlur(cv2.resize(fundo, (W, H), interpolation=cv2.INTER_AREA), (0, 0), 2.2).astype(np.float32)
videos = {n: le(n) for n in PESSOAS}
ordem = sorted(PESSOAS, key=lambda n: PESSOAS[n][4])
saida = os.path.join(AQUI, 'grupo_flow.mp4')
tmp = saida.replace('.mp4', '_bruto.avi')
w = cv2.VideoWriter(tmp, cv2.VideoWriter_fourcc(*'MJPG'), FPS, (W, H))
for k in range(int(round(DUR * FPS))):
    T = k / FPS
    img = fundo.copy()
    for n in ordem:
        _, _, cx, esc, _ = PESSOAS[n]
        f, a = chave(quadro(videos[n], instante(n, T)))
        if n == 'gilberson':
            f, a = cabeca_gilberson(f, a)
        nw, nh = int(round(f.shape[1] * esc)), int(round(f.shape[0] * esc))
        f, a = cv2.resize(f, (nw, nh), interpolation=cv2.INTER_AREA), cv2.resize(a, (nw, nh), interpolation=cv2.INTER_AREA)
        x0, y0 = int(cx - nw / 2), H - nh                            # o corte de baixo do Flow fica na borda de baixo
        xa, xb = max(0, x0), min(W, x0 + nw)
        sa = a[:, xa - x0:xb - x0, None]
        img[y0:, xa:xb] = img[y0:, xa:xb] * (1 - sa) + f[:, xa - x0:xb - x0] * sa
    q = img.clip(0, 255).astype(np.uint8)
    w.write(q)
    if abs(T - 1.5) < 0.5 / FPS:
        cv2.imencode('.png', q)[1].tofile(os.path.join(AQUI, 'grupo_flow_quadro.png'))
w.release()
os.system(f'ffmpeg -v error -y -i "{tmp}" -c:v libx264 -crf 14 -preset slow -pix_fmt yuv420p "{saida}"')
os.remove(tmp)
print('ok', saida, f'Obrigado em T = {T_OBR:.2f} s')
