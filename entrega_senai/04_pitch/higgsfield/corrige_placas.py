import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
k = im.width / 2576
B = 'C:/Windows/Fonts/arialbd.ttf'
def placa(box, fundo, linhas, cor='white', borda=None, pad=0.10):
    x0, y0, x1, y1 = [int(v * k) for v in box]
    w, h = x1 - x0, y1 - y0
    lay = Image.new('RGB', (w, h), fundo)
    d = ImageDraw.Draw(lay)
    if borda: d.rectangle([0, 0, w - 1, h - 1], outline=borda, width=max(2, int(h * 0.05)))
    n = len(linhas)
    alt = (h * (1 - 2 * pad)) / n
    for i, (txt, esc) in enumerate(linhas):
        tam = int(alt * esc)
        f = ImageFont.truetype(B, tam)
        while d.textlength(txt, font=f) > w * 0.9 and tam > 6:
            tam -= 1; f = ImageFont.truetype(B, tam)
        tw = d.textlength(txt, font=f)
        y = h * pad + alt * i + (alt - tam) / 2 - tam * 0.08
        d.text(((w - tw) / 2, y), txt, font=f, fill=cor)
    lay = lay.filter(ImageFilter.GaussianBlur(0.8))
    im.paste(lay, (x0, y0))
placa((336, 234, 1172, 412), '#1f3a68', [('LABORATÓRIO DE ENSAIOS TÉRMICOS', 0.62), ('Ensaios & Controle Tech', 0.5)])
placa((345, 440, 456, 521), '#1c6fc9', [('USO', .62), ('OBRIGATÓRIO', .62), ('DE EPI', .62)])
placa((483, 443, 588, 523), '#c92a2a', [('PROIBIDO', .6), ('OPERAR SEM', .6), ('AUTORIZAÇÃO', .6)])
placa((357, 548, 431, 566), '#c92a2a', [('EXTINTOR', .9)], pad=0.05)
placa((497, 598, 576, 613), '#f2c230', [('ELETRICIDADE', .9)], cor='#111', pad=0.05)
placa((1636, 632, 1860, 688), '#2a4d7a', [('PAINEL DE CONTROLE', .62), ('Arduino + ESP32 · 220 V', .55)], borda='#c8d2dc')
placa((1920, 632, 2124, 686), '#2a4d7a', [('MEDIÇÃO DOS PRODUTOS', .62), ('50 × PZEM-016 · 220 V', .55)], borda='#c8d2dc')
im.save(dst)

# --- tela da TV: o dashboard real em perspectiva ---
import numpy as np
im = Image.open(dst).convert('RGB')
dash = Image.open(sys.argv[3]).convert('RGB')
dst_q = [(270, 1092), (1113, 1080), (1115, 1548), (293, 1630)]   # TL TR BR BL (px do original 4096)
dst_q = [(x * im.width / 4096, y * im.width / 4096) for x, y in dst_q]
src_q = [(0, 0), (dash.width, 0), (dash.width, dash.height), (0, dash.height)]
A = []; bv = []
for (X, Y), (x, y) in zip(dst_q, src_q):
    A.append([X, Y, 1, 0, 0, 0, -x * X, -x * Y]); bv.append(x)
    A.append([0, 0, 0, X, Y, 1, -y * X, -y * Y]); bv.append(y)
coef = np.linalg.solve(np.array(A, float), np.array(bv, float))
warp = dash.transform(im.size, Image.PERSPECTIVE, coef, Image.BICUBIC)
mask = Image.new('L', im.size, 0)
ImageDraw.Draw(mask).polygon(dst_q, fill=255)
mask = mask.filter(ImageFilter.GaussianBlur(1.2))
warp = warp.filter(ImageFilter.GaussianBlur(0.6))
im.paste(warp, (0, 0), mask)
im.save(dst)

# --- etiquetas das caixas da estante (px do original 4096) ---
im = Image.open(dst).convert('RGB')
s = im.width / 4096
ox, oy = 1080, 800
def etiqueta(x0, y0, x1, y1, linhas, corte=None):
    corte = int((corte + ox) * s) if corte else None
    x0, y0, x1, y1 = [int(v * s) for v in (x0 + ox, y0 + oy, x1 + ox, y1 + oy)]
    w, h = x1 - x0, y1 - y0
    lay = Image.new('RGB', (w, h), '#f4f1ea')
    d = ImageDraw.Draw(lay)
    alt = h * 0.84 / len(linhas)
    for i, (txt, esc) in enumerate(linhas):
        tam = int(alt * esc); f = ImageFont.truetype(B, tam)
        while d.textlength(txt, font=f) > w * 0.92 and tam > 5:
            tam -= 1; f = ImageFont.truetype(B, tam)
        tw = d.textlength(txt, font=f)
        d.text(((w - tw) / 2, h * 0.08 + alt * i + (alt - tam) / 2 - tam * 0.08), txt, font=f, fill='#1d2733')
    lay = lay.filter(ImageFilter.GaussianBlur(0.7))
    if corte: lay = lay.crop((0, 0, corte - x0, h))
    im.paste(lay, (x0, y0))
DOIS = [('PRODUTOS', .8), ('AGUARDANDO ENSAIO', .8)]
etiqueta(128, 78, 242, 105, DOIS)
etiqueta(68, 173, 168, 209, DOIS)
etiqueta(210, 173, 324, 209, DOIS)
etiqueta(301, 671, 407, 724, DOIS, corte=346)
etiqueta(68, 756, 174, 814, DOIS)
etiqueta(285, 753, 391, 807, DOIS, corte=346)
im.save(dst)
