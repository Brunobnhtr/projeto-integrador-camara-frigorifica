"""Leva regiões corretas do LAB_REFERENCIA (placas, TV com o dashboard real, plaquetas) para as
imagens geradas no Gemini, que saem com o mesmo enquadramento mas com as letras embaralhadas.

Uso:  python compoe.py <nome>      (nome = chave de CONF)
1. alinha o LAB_REFERENCIA à imagem (escala e deslocamento, busca pelo menor erro);
2. cola os retângulos pedidos (coordenadas na vista de 1600 px de largura), com borda suave;
   'cor': ajusta cor/brilho do pedaço ao da imagem (para a versão escura);
3. a pessoa é protegida: dentro da caixa dela, o que difere do fundo fica como está.
"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter

AQUI = os.path.dirname(os.path.abspath(__file__))
ORIG = os.path.join(AQUI, '..', 'imagem gerada inicial')
REF = os.path.join(AQUI, 'referencias', 'LAB_REFERENCIA.png')

PAREDE = (222, 232, 632, 562)      # placas, relógio, extintor, caixas e TV
PLACA_QP = (982, 343, 1104, 382)
PLACA_QM = (1128, 343, 1248, 382)
TUDO = (0, 0, 1600, 900)
LETREIRO = (280, 136, 742, 240)

CONF = {
    # arquivo, saída, retângulos do LAB_REFERENCIA, caixa da pessoa (vista 1600), ajustar cor
    'tauan': ('tauan_lab.jpg', 'TAUAN_LAB.png', [TUDO], (735, 262, 940, 835), False, -115),   # mais perto da TV
    'bruno': ('bruno_lab.jpg', 'BRUNO_LAB.png', [TUDO], (645, 200, 955, 900), False),
    'pedro': ('pedro_lab.jpg', 'PEDRO_LAB_V3.png', [LETREIRO, PAREDE, (1000, 343, 1104, 382)], (822, 252, 1002, 815), False),
    # escuro: transfere só o detalhe (letras) da referência, mantendo a luz da imagem; sem a TV (fica apagada)
    'apagado': ('Laboratório Industrial em Luz Azul Matinal.png', 'LAB_DEPOIS_APAGADO.png',
                [(272, 240, 452, 300), PLACA_QP, PLACA_QM, (512, 300, 628, 366), (540, 366, 628, 562), (500, 532, 540, 562)],
                None, True),
}

def alinha(g, R):
    """acha escala e deslocamento do REF que melhor casam com a imagem g (cinza, normalizado por bloco)"""
    H, W = g.shape
    def norm(a):
        return (a - a.mean()) / (a.std() + 1e-6)
    regs = [(int(W * .18), int(H * .15), int(W * .46), int(H * .27)), (int(W * .60), int(H * .37), int(W * .78), int(H * .70)),
            (int(W * .84), int(H * .20), int(W * .92), int(H * .26))]
    best = None
    for k in (0.995, 1.0, 1.005):
        s = W / R.width * k
        r = np.asarray(R.convert('L').resize((round(R.width * s), round(R.height * s)), Image.LANCZOS)).astype(float)
        for dx in range(-12, 13, 2):
            for dy in range(-12, 13, 2):
                e = 0
                for x0, y0, x1, y1 in regs:
                    if y0 + dy < 0 or x0 + dx < 0 or y1 + dy > r.shape[0] or x1 + dx > r.shape[1]:
                        e = 1e9; break
                    e += np.abs(norm(g[y0:y1, x0:x1]) - norm(r[y0 + dy:y1 + dy, x0 + dx:x1 + dx])).mean()
                if best is None or e < best[0]:
                    best = (e, s, dx, dy)
    e, s, dx, dy = best                                  # refina de 1 em 1 px
    r = np.asarray(R.convert('L').resize((round(R.width * s), round(R.height * s)), Image.LANCZOS)).astype(float)
    for ddx in range(dx - 2, dx + 3):
        for ddy in range(dy - 2, dy + 3):
            ee = sum(np.abs(norm(g[y0:y1, x0:x1]) - norm(r[y0 + ddy:y1 + ddy, x0 + ddx:x1 + ddx])).mean() for x0, y0, x1, y1 in regs)
            if ee < best[0]:
                best = (ee, s, ddx, ddy)
    return best

for nome in (sys.argv[1:] or CONF):
    arq, saida, rects, pessoa, cor, *mov = CONF[nome]
    mov = mov[0] if mov else 0          # desloca a pessoa na horizontal (vista 1600 px); só com TUDO
    G = Image.open(os.path.join(ORIG, arq)).convert('RGB'); W, H = G.size
    R = Image.open(REF).convert('RGB')
    e, s, dx, dy = alinha(np.asarray(G.convert('L')).astype(float), R)
    Rs = R.resize((round(R.width * s), round(R.height * s)), Image.LANCZOS)
    Ra = Image.new('RGB', (W, H)); Ra.paste(Rs, (-dx, -dy))
    cob = Image.new('L', (W, H), 0); cob.paste(255, (-dx, -dy, -dx + Rs.width, -dy + Rs.height))
    cob = np.asarray(cob.filter(ImageFilter.MinFilter(5))) > 127     # onde a referência cobre a imagem
    g, r = np.asarray(G).astype(float), np.asarray(Ra).astype(float)
    k = W / 1600
    mask = np.zeros((H, W), float); out = g.copy()
    if cor:          # detalhe: luz suave da imagem x (referência / referência suave)
        rad = max(3, W // 280)
        bl = lambda a: np.asarray(Image.fromarray(a.clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(rad))).astype(float)
        r = bl(g) * (r + 4) / (bl(r) + 4)
    for x0, y0, x1, y1 in rects:
        X0, Y0, X1, Y1 = int(x0 * k), int(y0 * k), min(W, int(x1 * k)), min(H, int(y1 * k))
        mask[Y0:Y1, X0:X1] = 1
    if pessoa:   # silhueta: onde a imagem difere do fundo, dentro da caixa da pessoa
        x0, y0, x1, y1 = [int(v * k) for v in pessoa]
        d = np.linalg.norm(g - np.asarray(Ra).astype(float), axis=2)
        sil = np.zeros((H, W), np.uint8); sil[y0:y1, x0:x1] = (d[y0:y1, x0:x1] > 38) * 255
        S = Image.fromarray(sil).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(5))
        a = np.asarray(S) > 127; f = a.copy()
        # preenche a silhueta linha a linha, mas tira o que é igual ao fundo (vão entre braço e corpo)
        cheio = np.zeros_like(a)
        for y in range(y0, y1):
            xs = np.where(a[y, x0:x1])[0]
            if len(xs) > 3: cheio[y, x0 + xs[0]:x0 + xs[-1] + 1] = True
        fundo = np.asarray(Image.fromarray(((d < 14) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(5))) > 127
        f = a | (cheio & ~fundo)
        f = np.asarray(Image.fromarray((f * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))) > 127
        mask[f] = 0
    mask[~cob] = 0
    M =Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))
    m = np.asarray(M).astype(float)[..., None] / 255
    if mov:                              # pessoa (alfa = 1 - m) recolocada mais ao lado, fundo todo da referência
        d = int(mov * k); a = np.roll(1 - m, d, axis=1); gp = np.roll(g, d, axis=1)
        out = (gp * a + r * (1 - a)).clip(0, 255).astype(np.uint8)
    else:
        out = (r * m + g * (1 - m)).clip(0, 255).astype(np.uint8)
    Image.fromarray(out).save(os.path.join(AQUI, 'referencias', saida))
    print(f'ok {saida}  alinhamento: escala {s:.4f}, dx {dx}, dy {dy}, erro {e:.2f}')
