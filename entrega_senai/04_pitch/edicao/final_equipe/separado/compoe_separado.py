"""Take final separado (2/2): os cinco recortados, um a um, no fundo limpo do laboratório (fundo_lab.png).

- Colegas (Gilberson, Leo, Tauan, Pedro): do take antigo (gemini_rostos_leo_novo.mp4, rostos já trocados),
  mais afastados e meio passo para o fundo (escala 0,94, pés mais perto do horizonte).
- Bruno: do vídeo novo do Gemini (bruno_gemini.mp4). O Gemini o fez alto demais (câmera baixa); ele é reduzido
  para a mesma altura que tinha no take antigo e fica no centro, à frente.
Recorte: o fundo é removido com o RVM (rvm_fundo.py -> rvm_bruno_*, rvm_grupo_*), que dá a borda inteira (cabelo,
ombros, mãos) e as cores sem o fundo antigo; no take antigo os cinco estavam ombro a ombro, então cada pixel do
recorte fica com quem tem o corpo (máscara Mask R-CNN) mais perto dele (dono) — sem isso a borda do vizinho ia junto
e virava um "fantasma" quando eles eram afastados. Para não parecer colagem: cor de cada pessoa casada com a luz do fundo, luz do fundo vazando na borda, sombra de contato, reflexo no piso brilhante e o mesmo grão em tudo.

Tempo: o bloco segue o vídeo do Bruno (T0 a T1). O "Obrigado!" dos colegas no take antigo (boca abrindo em 3,90 s)
cai no "Obrigado!" do Bruno (t_antigo).

Uso:  py -3.12 compoe_separado.py previa [s do vídeo do Bruno]   -> previa.png
      py -3.12 compoe_separado.py video                         -> separado_1080.mp4 (com o áudio do Gemini, prévia)
"""
import os, subprocess, sys
import cv2
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
FE = os.path.dirname(AQUI)
W, H, FPS = 1920, 1080, 24
ANTIGO = os.path.join(FE, 'gemini_rostos_leo_novo.mp4')
NOVO = os.path.join(AQUI, 'bruno_gemini.mp4')
HORIZONTE = 430                  # altura da câmera no quadro: quem vai para trás tem os pés mais perto daqui
T0, T1 = 0.89, 6.60              # trecho usado do vídeo do Bruno (s)
OBR_NOVO, OBR_ANTIGO = 4.90, 3.90   # "Obrigado!" no vídeo do Bruno e no take antigo (s)
DUR_ANTIGO = 6.0
ler = lambda c, f=cv2.IMREAD_COLOR: cv2.imdecode(np.fromfile(c, np.uint8), f)
grava = lambda c, im: cv2.imencode('.png', im)[1].tofile(c)

# nome: (vídeo, recorte x y w h, máscara DeepLab, máscara Mask R-CNN, novo centro x, escala)
PESSOAS = {
    'gilberson': (ANTIGO, (270, 200, 360, 860), 'seg_gil_base', 'seg_gil_inst', 330, 0.94),
    'leo':       (ANTIGO, (560, 220, 330, 840), 'seg_leo_base', 'seg_leo_inst', 640, 0.94),
    'tauan':     (ANTIGO, (1040, 200, 420, 860), 'seg_tauan_base', 'seg_tauan_inst', 1280, 0.94),
    'pedro':     (ANTIGO, (1300, 200, 420, 860), 'seg_pedro_base', 'seg_pedro_inst', 1590, 0.94),
    'bruno':     (NOVO, (680, 90, 560, 990), 'seg_bruno_novo', None, 960, None),   # escala: mesma altura do antigo
    'bruno_antigo': (ANTIGO, (740, 200, 420, 860), 'seg_bruno_base', 'seg_bruno_inst', 960, 1.0),  # só para medir
}
ORDEM = ['gilberson', 'leo', 'tauan', 'pedro', 'bruno']           # de trás para a frente
BRUNO_PES = 1045                 # pés do Bruno no quadro (à frente dos colegas)


def t_antigo(t):
    """s do vídeo do Bruno -> s do take antigo. O "Obrigado!" dos colegas (boca abrindo em 3,90 s do take antigo,
    visto quadro a quadro) cai no "Obrigado!" do Bruno; antes disso o take antigo anda um pouco mais devagar para
    caber desde o começo, e depois anda normal."""
    if t <= OBR_NOVO:
        return max(OBR_ANTIGO - (OBR_NOVO - t) * OBR_ANTIGO / (OBR_NOVO - T0), 0.0)
    return min(OBR_ANTIGO + (t - OBR_NOVO), DUR_ANTIGO - 1 / FPS)


# recorte do RVM (rvm_fundo.py): cores sem o fundo antigo (_fgr) e transparência (_pha), lidos uma vez por pessoa
RVM = {ANTIGO: os.path.join(AQUI, 'rvm_grupo'), NOVO: os.path.join(AQUI, 'rvm_bruno')}
FGR, PHA = {}, {}


def le_video(video, quadros, rec, cinza=False):
    """só os recortes pedidos (k -> imagem), lidos numa passada"""
    x, y, w, h = rec
    c = 1 if cinza else 3
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', video, '-f', 'rawvideo', '-pix_fmt', 'gray' if cinza else 'bgr24',
                          '-'], stdout=subprocess.PIPE)
    out, k = {}, 0
    while True:
        b = p.stdout.read(W * H * c)
        if len(b) < W * H * c:
            break
        if k in quadros:
            out[k] = np.frombuffer(b, np.uint8).reshape(H, W, c)[y:y + h, x:x + w].copy()
        k += 1
    p.wait()
    return out


def carrega(nome, quadros):
    video, rec = PESSOAS[nome][:2]
    FGR[nome] = le_video(RVM[video] + '_fgr.mp4', quadros, rec)
    PHA[nome] = {k: v[..., 0] for k, v in le_video(RVM[video] + '_pha.mp4', quadros, rec, cinza=True).items()}


def instancia(nome, k, rec):
    """máscara Mask R-CNN da pessoa (no recorte rec), 0-1"""
    x0, y0, w0, h0 = PESSOAS[nome][1]
    i = (ler(os.path.join(FE, PESSOAS[nome][3], f'{k:05d}.png'), 0) > 127).astype(np.float32)
    x, y, w, h = rec
    out = np.zeros((h, w), np.float32)
    xa, ya, xb, yb = max(x, x0), max(y, y0), min(x + w, x0 + w0), min(y + h, y0 + h0)
    if xb > xa and yb > ya:
        out[ya - y:yb - y, xa - x:xb - x] = i[ya - y0:yb - y0, xa - x0:xb - x0]
    return out


def alfa(nome, k, _=None):
    """transparência do RVM; no take antigo (os cinco juntos) fica só a pessoa: a máscara de instância dela,
    alargada (a borda fina continua sendo a do RVM), menos o vizinho que encosta nela"""
    a = PHA[nome][k].astype(np.float32) / 255
    video, rec, _, inst, *_ = PESSOAS[nome]
    if inst is None:                                          # sozinho no vídeo: fica só o maior pedaço
        _, lab, st, _ = cv2.connectedComponentsWithStats((a > 0.5).astype(np.uint8))
        if len(st) > 1:
            a = a * cv2.dilate((lab == 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))).astype(np.uint8),
                               np.ones((15, 15), np.uint8))
        return a
    x, y, w, h = rec
    el = lambda d: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (d, d))
    inst = instancia(nome, k, rec)
    # transparência fraca do RVM = riscos do fundo antigo (as placas azul e vermelha atrás da cabeça do Gilberson)
    a = np.clip((a - 0.12) / 0.78, 0, 1)
    # o miolo da pessoa (máscara encolhida) é sempre opaco; a borda fina continua sendo a do RVM
    a = np.maximum(a, cv2.GaussianBlur(cv2.erode(inst, el(11)), (0, 0), 2))
    # nada além de ~10 px do corpo, a não ser o que o RVM tem certeza (a máscara às vezes corta o alto da cabeça)
    perto = np.maximum(cv2.GaussianBlur(cv2.dilate(inst, el(19)), (0, 0), 3) * 1.3, (a > 0.7).astype(np.float32))
    # na borda, cor de placa (vermelho ou azul vivo) não é de ninguém: são as placas atrás da cabeça do Gilberson
    hsv = cv2.cvtColor(FGR[nome][k], cv2.COLOR_BGR2HSV)
    hh, ss, vv = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    placa = ((ss > 140) & (vv > 110) & ((hh < 5) | (hh > 165) | ((hh > 95) & (hh < 130)))).astype(np.float32)
    borda = 1 - cv2.GaussianBlur(cv2.erode(inst, el(21)), (0, 0), 2)
    a = a * (1 - cv2.GaussianBlur(cv2.dilate(placa, el(5)), (0, 0), 1.5) * borda)
    # fios finos grudados no contorno (a borda do rosto trocado no take antigo) somem; dedos e cabelo ficam
    aberto = cv2.morphologyEx((a > 0.35).astype(np.uint8), cv2.MORPH_OPEN, el(9))
    a = a * np.maximum(cv2.GaussianBlur(cv2.dilate(aberto, el(5)).astype(np.float32), (0, 0), 1.2), 1 - borda)
    return a * np.clip(perto, 0, 1) * dono(k)[nome][y:y + h, x:x + w]


# o Bruno antigo ficava encostado (e às vezes na frente) do braço do Leo e do Tauan: esse pedaço não existe no take.
# Ele vem de um quadro em que o braço está livre, seguindo o balanço do corpo (os braços ficam parados, caídos).
BRACO_LIVRE = {'leo': 8, 'tauan': 28}


def cor_de_dentro(rgb, a):
    """a faixa da borda (uns 4 px) leva a cor de logo ali dentro do corpo: no take antigo o RVM pintava a borda da
    careca do Gilberson com o azul e o vermelho das placas atrás dela"""
    dentro = cv2.erode((a > 0.9).astype(np.float32), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    f = rgb.astype(np.float32)
    ext, peso = f * dentro[..., None], dentro.copy()
    for s in (3, 8):                                          # convolução normalizada: espalha a cor de dentro
        num = cv2.GaussianBlur(f * dentro[..., None], (0, 0), s)
        den = cv2.GaussianBlur(dentro, (0, 0), s)[..., None]
        ext = np.where(peso[..., None] > 0, ext, num / np.maximum(den, 1e-4))
        peso = np.maximum(peso, (den[..., 0] > 1e-3).astype(np.float32))
    w = (1 - cv2.GaussianBlur(dentro, (0, 0), 1.5))[..., None] * 0.85
    return (f * (1 - w) + ext * w).clip(0, 255).astype(np.uint8)


def recorte(nome, k):
    rgb, a = _recorte(nome, k)
    if PESSOAS[nome][0] == ANTIGO:
        rgb = cor_de_dentro(rgb, a)
    return rgb, a


def _recorte(nome, k):
    """cores e transparência da pessoa no quadro k, com o lado tapado pelo Bruno antigo refeito"""
    rgb, a = FGR[nome][k], alfa(nome, k)
    if nome not in BRACO_LIVRE:
        return rgb, a
    r, rec = BRACO_LIVRE[nome], PESSOAS[nome][1]
    el = lambda d: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (d, d))
    inst_k = instancia(nome, k, rec)
    tapado = cv2.dilate(instancia('bruno_antigo', k, rec), el(15)) * cv2.dilate(inst_k, el(81))
    if tapado.sum() < 30:
        return rgb, a
    # quanto o corpo andou entre o quadro livre e este (correlação de fase no tronco)
    tronco = lambda q: (cv2.cvtColor(FGR[nome][q], cv2.COLOR_BGR2GRAY).astype(np.float32)
                        * cv2.erode(instancia(nome, q, rec), el(31)))
    (dx, dy), _ = cv2.phaseCorrelate(tronco(r), tronco(k))
    T = np.float32([[1, 0, dx], [0, 1, dy]])
    h, w = a.shape
    rgb_r = cv2.warpAffine(FGR[nome][r], T, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    a_r = cv2.warpAffine(alfa(nome, r), T, (w, h), flags=cv2.INTER_LINEAR)
    p = cv2.GaussianBlur(tapado, (0, 0), 4)
    rgb = (rgb * (1 - p[..., None]) + rgb_r * p[..., None]).astype(np.uint8)
    return rgb, a * (1 - p) + a_r * p


GRUPO = ['gilberson', 'leo', 'tauan', 'pedro', 'bruno_antigo']
_DONO = {}


def dono(k):
    """divide o take antigo entre os cinco: cada pixel é de quem tem o corpo (máscara Mask R-CNN) mais perto dele.
    Assim a borda do vizinho que encostava (braço, ombro, casaco) não vai junto quando eles são afastados.
    O Bruno antigo não aparece no final: onde a máscara dele encosta na de um colega (o braço do Tauan, que a
    máscara dele invadia), o pixel fica com o colega."""
    if k in _DONO:
        return _DONO[k]
    dist = []
    for n in GRUPO:
        m = instancia(n, k, (0, 0, W, H))
        d = cv2.distanceTransform((m < 0.5).astype(np.uint8), cv2.DIST_L2, 5)
        if n == 'bruno_antigo':
            d = d + 4                                         # perde o empate (e a borda de 4 px) para os colegas
        dist.append(np.minimum(d, 60))                        # longe de todos (> 60 px): de ninguém
    dist = np.stack(dist)
    lab = np.argmin(dist, 0)
    longe = dist.min(0) >= 60
    out = {}
    for i, n in enumerate(GRUPO):
        g = ((lab == i) & ~longe).astype(np.float32)
        out[n] = cv2.GaussianBlur(g, (0, 0), 1.2)             # costura macia, sem degrau
    if len(_DONO) > 40:
        _DONO.clear()
    _DONO[k] = out
    return out


def medidas(nome, crops):
    """centro x, pés e topo da cabeça (mediana de vários quadros: o corpo mexe, a âncora não)"""
    x, y = PESSOAS[nome][1][:2]
    cx, pe, topo = [], [], []
    for k in sorted(crops)[::6]:
        ys, xs = np.nonzero(alfa(nome, k, crops[k]) > 0.5)
        cx.append(np.median(xs) + x); pe.append(ys.max() + y); topo.append(ys.min() + y)
    return float(np.median(cx)), float(np.median(pe)), float(np.median(topo))


def cor(nome, crops, fundo):
    """ganho e desvio por canal (Lab) que levam o fundo em volta da pessoa ao fundo limpo"""
    x, y, w, h = PESSOAS[nome][1]
    if PESSOAS[nome][0] == NOVO:
        return None                                           # o Bruno: casado depois, pelo próprio corpo
    src, dst = [], []
    for k in sorted(crops)[::12]:
        a = alfa(nome, k, crops[k])
        anel = (cv2.dilate((a > 0.1).astype(np.uint8), np.ones((41, 41), np.uint8)) > 0) & (a < 0.05)
        src.append(cv2.cvtColor(crops[k], cv2.COLOR_BGR2LAB)[anel])
        dst.append(cv2.cvtColor(fundo[y:y + h, x:x + w], cv2.COLOR_BGR2LAB)[anel])
    s, d = np.concatenate(src).astype(np.float32), np.concatenate(dst).astype(np.float32)
    ganho = np.clip(d.std(0) / (s.std(0) + 1e-3), 0.85, 1.15)
    return ganho, d.mean(0) - s.mean(0) * ganho


def aplica_cor(rgb, c, forca=0.7):
    if c is None:
        return rgb
    ganho, desv = c
    lab = cv2.cvtColor(rgb, cv2.COLOR_BGR2LAB).astype(np.float32)
    lab = lab * (1 + (ganho - 1) * forca) + desv * forca
    return cv2.cvtColor(np.clip(lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)


class Pessoa:
    def __init__(self, nome, crops, fundo, ref_altura=None):
        self.nome, self.crops = nome, crops
        video, (self.x, self.y, w, h), _, _, self.ncx, esc = PESSOAS[nome]
        self.cx, self.pe, self.topo = medidas(nome, crops)
        if esc is None:                                       # Bruno: altura do Bruno antigo, pés à frente
            esc = ref_altura / (self.pe - self.topo)
            self.pe_novo = BRUNO_PES
        else:
            self.pe_novo = HORIZONTE + (self.pe - HORIZONTE) * esc
        self.esc = esc
        self.c = cor(nome, crops, fundo)
        e = esc
        self.M = np.float32([[e, 0, self.ncx - e * self.cx + e * self.x], [0, e, self.pe_novo - e * self.pe + e * self.y]])
        # reflexo: mesma escala, de cabeça para baixo em torno da linha dos pés
        self.R = np.float32([[e, 0, self.M[0, 2]], [0, -e, 2 * self.pe_novo - self.M[1, 2]]])

    def desenha(self, tela, k, plano_borrado):
        rgb, a = recorte(self.nome, k)                        # as cores do RVM: a borda já vem sem o fundo antigo
        rgb = aplica_cor(rgb, self.c)
        if self.esc < 0.9:                                    # reduzir muito deixa mais nítido que os outros
            rgb = cv2.GaussianBlur(rgb, (0, 0), 0.5)
        A = cv2.warpAffine(a, self.M, (W, H), flags=cv2.INTER_LINEAR)
        C = cv2.warpAffine(rgb, self.M, (W, H), flags=cv2.INTER_AREA if self.esc < 1 else cv2.INTER_LANCZOS4).astype(np.float32)
        # reflexo no piso: bem fraco, borrado e sumindo com a distância dos pés
        Ar = cv2.warpAffine(a, self.R, (W, H), flags=cv2.INTER_LINEAR)
        Cr = cv2.warpAffine(rgb, self.R, (W, H), flags=cv2.INTER_LINEAR).astype(np.float32)
        yy = np.arange(H, dtype=np.float32)[:, None] - self.pe_novo
        f = np.where(yy > 0, 0.16 * np.exp(-yy / 110), 0)
        Ar = cv2.GaussianBlur(Ar, (0, 0), 3) * f
        Cr = cv2.GaussianBlur(Cr, (0, 0), 3)
        tela = Cr * Ar[..., None] + tela * (1 - Ar[..., None])
        # sombra de contato (os pés no chão) e uma sombra larga bem fraca
        ys, xs = np.nonzero(A > 0.5)
        if len(ys):
            pe = int(self.pe_novo); larg = (xs.max() - xs.min()) // 2; cx = int((xs.max() + xs.min()) / 2)
            m = np.zeros((H, W), np.float32)
            cv2.ellipse(m, (cx, pe - 3), (max(int(larg * 0.75), 20), 12), 0, 0, 360, 0.55, -1)
            cv2.ellipse(m, (cx, pe), (int(larg * 1.2), 30), 0, 0, 360, 0.18, -1)
            m = cv2.GaussianBlur(m, (0, 0), 8)
            tela = tela * (1 - m[..., None])
        # luz do fundo vazando na borda
        borda = np.clip(A * (1 - A) * 4, 0, 1)[..., None] * 0.15
        C = C * (1 - borda) + plano_borrado * borda
        return C * A[..., None] + tela * (1 - A[..., None])


def casa_bruno(bruno, colegas, fundo):
    """o Bruno veio de outro vídeo: leva a média e o contraste do casaco/rosto dele para perto dos colegas"""
    def stats(p, ks):
        v = []
        for k in ks:
            a = alfa(p.nome, k, p.crops[k]) > 0.8
            v.append(cv2.cvtColor(p.crops[k], cv2.COLOR_BGR2LAB)[a])
        v = np.concatenate(v).astype(np.float32)
        return v.mean(0), v.std(0)
    mb, sb = stats(bruno, sorted(bruno.crops)[::20])
    ms, ss = [], []
    for p in colegas:
        m, s = stats(p, sorted(p.crops)[::30]); ms.append(m); ss.append(s)
    mc, sc = np.mean(ms, 0), np.mean(ss, 0)
    ganho = np.ones(3, np.float32)                            # a cor da roupa é dele: mexe só no brilho,
    desv = np.float32([(mc[0] - mb[0]) * 0.5, 0, 0])          # meio caminho até o brilho médio dos colegas
    bruno.c = (ganho, desv)
    print('Bruno: ganho', np.round(ganho, 3), 'desvio', np.round(desv, 1))


def prepara():
    fundo = ler(os.path.join(AQUI, 'fundo_lab.png'))
    n_ant = int(DUR_ANTIGO * FPS)
    ks_novo = list(range(int(round(T0 * FPS)), int(round(T1 * FPS))))
    ks_ant = sorted({min(int(round(t_antigo(k / FPS) * FPS)), n_ant - 1) for k in ks_novo} | set(range(0, n_ant, 6))
                    | set(BRACO_LIVRE.values()))
    for n in ORDEM[:-1]:
        carrega(n, set(ks_ant))
    colegas = [Pessoa(n, le_video(ANTIGO, set(ks_ant), PESSOAS[n][1]), fundo) for n in ORDEM[:-1]]
    # altura do Bruno no take antigo (os colegas continuam com o tamanho que tinham perto dele)
    carrega('bruno_antigo', set(range(0, n_ant, 6)))
    _, pe_a, topo_a = medidas('bruno_antigo', PHA['bruno_antigo'])
    carrega('bruno', set(ks_novo))
    bruno = Pessoa('bruno', le_video(NOVO, set(ks_novo), PESSOAS['bruno'][1]), fundo, ref_altura=pe_a - topo_a)
    casa_bruno(bruno, colegas, fundo)
    for p in colegas + [bruno]:
        print(f'{p.nome:10s} centro {p.cx:7.1f} -> {p.ncx}   pés {p.pe:7.1f} -> {p.pe_novo:7.1f}   escala {p.esc:.3f}')
    return fundo, colegas, bruno, ks_novo


def quadro(k_novo, fundo, colegas, bruno, rng):
    tela = fundo.astype(np.float32)
    borrado = cv2.GaussianBlur(tela, (0, 0), 12)
    ka = min(int(round(t_antigo(k_novo / FPS) * FPS)), int(DUR_ANTIGO * FPS) - 1)
    for p in colegas:
        tela = p.desenha(tela, ka, borrado)
    tela = bruno.desenha(tela, k_novo, borrado)
    tela += rng.normal(0, 1.8, tela.shape[:2]).astype(np.float32)[..., None]     # o mesmo grão em tudo
    return np.clip(tela, 0, 255).astype(np.uint8)


if __name__ == '__main__':
    fundo, colegas, bruno, ks = prepara()
    rng = np.random.default_rng(7)
    if sys.argv[1] == 'previa':
        t = float(sys.argv[2]) if len(sys.argv) > 2 else 3.0
        k = min(ks, key=lambda q: abs(q / FPS - t))
        grava(os.path.join(AQUI, 'previa.png'), quadro(k, fundo, colegas, bruno, rng))
    else:
        saida = os.path.join(AQUI, 'separado_1080.mp4')
        enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}',
                                '-r', str(FPS), '-i', '-', '-ss', f'{T0}', '-t', f'{T1 - T0}', '-i', NOVO,
                                '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-crf', '14', '-preset', 'slow',
                                '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', saida],
                               stdin=subprocess.PIPE)
        for k in ks:
            enc.stdin.write(quadro(k, fundo, colegas, bruno, rng).tobytes())
        enc.stdin.close(); enc.wait()
        print('ok', saida)
