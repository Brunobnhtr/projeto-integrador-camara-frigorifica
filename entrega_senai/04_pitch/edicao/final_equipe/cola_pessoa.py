"""Cola uma pessoa gerada sozinha no Gemini (a partir de uma imagem inicial recortada do vídeo do grupo) por cima dela
no vídeo do grupo. Corpo e cabeça vêm juntos do mesmo vídeo: nada balança.

- tempo: o trecho (<nome>_novo_trecho.mp4) já começa no quadro certo: o "Obrigado!" dela cai no "Obrigado!" do grupo
  (4,14 s de gemini_rostos.mp4)
- posição: a imagem inicial é o recorte (X, Y, W x H) do quadro do grupo; o vídeo dela é alinhado a essa imagem quadro
  a quadro (ECC afim, só no fundo) e volta para o recorte
- a região trocada: a pessoa antiga e a nova (máscaras DeepLab, seg_recorte.py), alargadas; dentro dela entra o vídeo
  novo inteiro (o fundo dele é o mesmo laboratório), com a cor casada no anel em volta. Os vizinhos ficam de fora.
- também gera as máscaras das pessoas (1280 x 720) atualizadas para o conserta_placas.py

Uso:  py -3.12 cola_pessoa.py pedro|leo
Ordem: pedro (gemini_rostos.mp4 -> gemini_rostos_pedro_novo.mp4), depois leo (-> gemini_rostos_leo_novo.mp4)
"""
import os
import sys
import cv2
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
PESSOAS = {
    # Pedro: "Obrigado!" em 4,70 s do vídeo dele -> trecho = quadros 13 a 156
    #   ffmpeg -i "../../videos finais/pedro_novo_obrigado.mp4" -vf "select='between(n\\,13\\,156)',setpts=N/24/TB" ...
    #   <venv>/python.exe seg_recorte.py pedro_novo_trecho.mp4 0 0 720 1280 seg_pedro_novo
    #   <venv>/python.exe seg_recorte.py gemini_rostos.mp4 1234 220 472 840 seg_pedro_antigo
    'pedro': dict(recorte=(1234, 220, 472, 840), inicio='pedro_gemini_inicio.png', seg_inicio='vis/seg_pedro_ini',
                  base='gemini_rostos.mp4', saida='gemini_rostos_pedro_novo.mp4',
                  pessoas_in='pessoa_gm', pessoas_out='pessoa_gm2',
                  corte_esq=(90, 150), limite_dir=None,    # o braço do Tauan encosta no dele: corta no ponto mais fraco
                  # o Tauan fica na frente (o braço dele aparecia cortado reto pela colagem)
                  #   seg_recorte.py gemini_rostos.mp4 1040 200 420 860 seg_tauan_base
                  #   seg_instancia.py gemini_rostos.mp4 1040 200 420 860 180 300 seg_tauan_inst
                  protege=dict(seg='seg_tauan_base', inst='seg_tauan_inst', x=1040, y=200)),
    # Leo: "Obrigado!" em 4,80 s do vídeo dele -> trecho = quadros 16 a 159
    #   <venv>/python.exe seg_recorte.py leo_novo_trecho.mp4 0 0 1080 1920 seg_leo_novo
    #   <venv>/python.exe seg_recorte.py gemini_rostos_pedro_novo.mp4 474 220 472 840 seg_leo_antigo
    'leo': dict(recorte=(474, 220, 472, 840), inicio='leo_gemini_inicio.png', seg_inicio='vis/seg_leo_ini',
                base='gemini_rostos_pedro_novo.mp4', saida='gemini_rostos_leo_novo.mp4',
                pessoas_in='pessoa_gm2', pessoas_out='pessoa_gm3',
                corte_esq=(60, 160),             # o Gilberson às vezes encosta: corta no ponto mais fraco
                limite_dir=420,                  # a cintura do Bruno se funde com a dele: nada passa da coluna 420 (o Bruno é protegido abaixo)
                # o Bruno (o do meio) fica NA FRENTE: o braço dele passa da coluna 352 e era coberto pelo fundo do vídeo
                # novo. <venv>/python.exe seg_recorte.py gemini_rostos_pedro_novo.mp4 740 200 420 860 seg_bruno_base
                # a DeepLab dá a borda fina; o Mask R-CNN (seg_instancia.py ... 740 200 420 860 210 300 seg_bruno_inst)
                # diz o que é dele: os braços dos dois se encostam e na DeepLab viram uma mancha só
                protege=dict(seg='seg_bruno_base', inst='seg_bruno_inst', x=740, y=200)),
}
NOME = sys.argv[1]
C = PESSOAS[NOME]
X, Y, W, H = C['recorte']
SAIDA = os.path.join(AQUI, C['saida'])


def le(p):
    cap = cv2.VideoCapture(p)
    fs = []
    while True:
        ok, f = cap.read()
        if not ok:
            return fs
        fs.append(f)


def ler(p, flag=cv2.IMREAD_GRAYSCALE):
    return cv2.imdecode(np.fromfile(p, np.uint8), flag)


def suave(x, r):
    p = np.pad(x, ((r, r), (0, 0)), mode='edge')
    k = np.ones(2 * r + 1) / (2 * r + 1)
    return np.stack([np.convolve(p[:, c], k, 'valid') for c in range(x.shape[1])], 1)


grupo = le(os.path.join(AQUI, C['base']))
novo = le(os.path.join(AQUI, f'{NOME}_novo_trecho.mp4'))
n = len(grupo)
assert len(novo) >= n, (len(novo), n)
VH, VW = novo[0].shape[:2]
SX, SY = W / VW, H / VH                              # vídeo dela -> recorte do grupo
ini = cv2.resize(ler(os.path.join(AQUI, C['inicio']), cv2.IMREAD_COLOR), (VW, VH), interpolation=cv2.INTER_AREA)
# o ECC olha só o fundo: a pessoa da imagem inicial (alargada) fica de fora
pi = cv2.resize(ler(os.path.join(AQUI, C['seg_inicio'], '00000.png')), (VW, VH), interpolation=cv2.INTER_LINEAR)
fundo_ecc = (cv2.dilate((pi > 60).astype(np.uint8), np.ones((61, 61), np.uint8)) == 0).astype(np.uint8)


# 1) alinhamento: vídeo dela -> imagem inicial (ECC afim), suavizado no tempo
def cinza(x):
    return cv2.GaussianBlur(cv2.cvtColor(x, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255, (0, 0), 1.5)


g0 = cinza(ini)
Ws = []
Wp = np.eye(2, 3, dtype=np.float32)
for k in range(n):
    _, Wp = cv2.findTransformECC(g0, cinza(novo[k]), Wp.copy(), cv2.MOTION_AFFINE,
                                 (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 100, 1e-6), fundo_ecc, 5)
    Ws.append(Wp.ravel())
Ws = suave(np.array(Ws, np.float64), 3)
print('alinhamento: escala x', Ws[:, 0].min().round(4), '-', Ws[:, 0].max().round(4),
      ' desloc x', Ws[:, 2].min().round(2), '-', Ws[:, 2].max().round(2),
      ' desloc y', Ws[:, 5].min().round(2), '-', Ws[:, 5].max().round(2))


def mapa(k):
    """quadro do grupo (1920 x 1080) -> pixel do vídeo dela (para WARP_INVERSE_MAP)"""
    Wk = np.vstack([Ws[k].reshape(2, 3), [0, 0, 1]])
    S = np.array([[1 / SX, 0, -X / SX], [0, 1 / SY, -Y / SY], [0, 0, 1]])     # grupo -> imagem inicial
    return (Wk @ S)[:2].astype(np.float32)


def para_grupo(img, k, interp=cv2.INTER_AREA):
    return cv2.warpAffine(img, mapa(k), (1920, 1080), flags=interp | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)


def separa(m):
    """máscara do recorte antigo: a pessoa (a que passa pelo meio do recorte) e os vizinhos"""
    p = m.copy()
    if C['corte_esq']:
        a, b = C['corte_esq']
        for y in range(m.shape[0]):
            c = a + int(np.argmin(cv2.GaussianBlur(m[y:y + 1, a:b], (0, 0), 2)[0]))
            p[y, :c + 2] = 0
    if C['limite_dir']:
        p[:, C['limite_dir']:] = 0
    _, rot, _, _ = cv2.connectedComponentsWithStats((p > 0.5).astype(np.uint8))
    p = p * (rot == rot[400, W // 2])
    # vizinho é só o que está longe dela: a borda macia da máscara dela (0,3-0,5) não conta (deixava um contorno)
    perto = cv2.dilate((p > 0.3).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
    return p, m * (perto == 0)


def protegido(k):
    """máscara (1920 x 1080) de quem fica na frente da pessoa colada (o Bruno no caso do Leo), ou None"""
    P = C.get('protege')
    if not P:
        return None
    m = ler(os.path.join(AQUI, P['seg'], f'{k:05d}.png')).astype(np.float32) / 255
    h, w = m.shape
    inst = ler(os.path.join(AQUI, P['inst'], f'{k:05d}.png')) > 127
    dele = cv2.dilate(inst.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))).astype(np.float32)
    m = m * cv2.GaussianBlur(dele, (0, 0), 1.5)
    m = np.clip((m - 0.45) / 0.3, 0, 1)        # justa: sem alargar (alargada trazia junto um fiapo do Leo antigo)
    out = np.zeros((1080, 1920), np.float32)
    out[P['y']:P['y'] + h, P['x']:P['x'] + w] = cv2.GaussianBlur(m, (0, 0), 1.2)
    return out


tmp = SAIDA.replace('.mp4', '_bruto.avi')
PO = os.path.join(AQUI, C['pessoas_out'])
os.makedirs(PO, exist_ok=True)
w = cv2.VideoWriter(tmp, cv2.VideoWriter_fourcc(*'MJPG'), 24, (1920, 1080))
el = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (r, r))
cor, regioes = [], []
for k in range(n):
    base = grupo[k].astype(np.float32)
    ma = ler(os.path.join(AQUI, f'seg_{NOME}_antigo', f'{k:05d}.png')).astype(np.float32) / 255
    mn = ler(os.path.join(AQUI, f'seg_{NOME}_novo', f'{k:05d}.png')).astype(np.float32) / 255
    pa, va = separa(ma)
    antigo = np.zeros((1080, 1920), np.float32)
    antigo[Y:Y + H, X:X + W] = pa
    vizinhos = np.zeros((1080, 1920), np.float32)
    vizinhos[Y:Y + H, X:X + W] = va
    vizinhos = cv2.dilate((vizinhos > 0.3).astype(np.float32), el(9))
    Nv = para_grupo(novo[k].astype(np.float32), k)
    Mn = para_grupo(mn, k, cv2.INTER_LINEAR)
    fora = np.ones((1080, 1920), np.float32)
    fora[Y:Y + H, X:X + W] = 0
    Mn[fora > 0] = 0                                              # fora da imagem inicial não há a pessoa
    # região trocada: as duas versões dela alargadas, sem os vizinhos, dentro do recorte
    R = cv2.dilate(((antigo > 0.3) | (Mn > 0.3)).astype(np.float32), el(31))
    R *= 1 - vizinhos
    R[:Y + 4] = 0
    R[:, :X + 4] = 0
    R[:, X + W - 4:] = 0
    R[Y + H - 4:] = 0
    if C['limite_dir']:
        R[:, X + C['limite_dir']:] = 0
    Rf = cv2.GaussianBlur(R, (0, 0), 5) * R.clip(0, 1)            # borda macia só para dentro
    Rf = cv2.GaussianBlur(Rf, (0, 0), 2)
    pr = protegido(k)
    if pr is not None:
        Rf *= 1 - pr                                              # quem está na frente não é coberto
    # cor do vídeo dela -> cor do grupo, no anel em volta da região (fora de pessoas)
    anel = (cv2.dilate(R, el(41)) > 0) & (R < 0.5) & (vizinhos < 0.5) & (antigo < 0.1) & (fora < 0.5)
    ab = []
    for c in range(3):
        A = np.stack([Nv[..., c][anel], np.ones(anel.sum(), np.float32)], 1)
        ab.append(np.linalg.lstsq(A, base[..., c][anel], rcond=None)[0])
    cor.append(np.array(ab).ravel())
    regioes.append((Rf.astype(np.float16), Mn.astype(np.float16)))
cor = suave(np.array(cor), 6)
print('cor (ganho, desloc) por canal, média:', cor.mean(0).round(2))

for k in range(n):
    base = grupo[k].astype(np.float32)
    Rf, Mn = (x.astype(np.float32) for x in regioes[k])
    Nv = para_grupo(novo[k].astype(np.float32), k)
    for c in range(3):
        g, b = cor[k][2 * c], cor[k][2 * c + 1]
        Nv[..., c] = Nv[..., c] * np.clip(g, 0.8, 1.2) + np.clip(b, -30, 30)
    out = base * (1 - Rf[..., None]) + Nv * Rf[..., None]
    w.write(out.clip(0, 255).astype(np.uint8))
    # máscara das pessoas para as placas: a anterior, com a região trocada vindo da pessoa nova
    pg = ler(os.path.join(AQUI, C['pessoas_in'], f'{k:05d}.png')).astype(np.float32)
    r7 = cv2.resize(Rf, (1280, 720), interpolation=cv2.INTER_AREA)
    m7 = cv2.resize(Mn, (1280, 720), interpolation=cv2.INTER_AREA) * 255
    pg = pg * (1 - r7) + m7 * r7
    cv2.imencode('.png', pg.clip(0, 255).astype(np.uint8))[1].tofile(os.path.join(PO, f'{k:05d}.png'))
w.release()
os.system(f'ffmpeg -v error -y -i "{tmp}" -c:v libx264 -crf 14 -preset slow -pix_fmt yuv420p "{SAIDA}"')
os.remove(tmp)
print('ok', SAIDA)
