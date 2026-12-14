"""Conserta os textos das imagens geradas no Gemini/ChatGPT e põe o dashboard real na TV.

Uso:  python corrige_imagem.py <nome>        (nome = chave de IMAGENS abaixo)
Lê de  ../imagem gerada inicial/<arquivo>  e grava em  referencias/<saida>.
Coordenadas em pixels do arquivo original (2752 x 1536), medidas com grade.
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

AQUI = os.path.dirname(os.path.abspath(__file__))
ORIG = os.path.join(AQUI, '..', 'imagem gerada inicial')
B = 'C:/Windows/Fonts/arialbd.ttf'
DASH = os.path.join(AQUI, 'referencias', 'DASHBOARD_TV.png')

EPI = [('USO', .62), ('OBRIGATÓRIO', .62), ('DE EPI', .62)]
PROIB = [('PROIBIDO', .6), ('OPERAR SEM', .6), ('AUTORIZAÇÃO', .6)]
QP = [('PAINEL DE CONTROLE', .80), ('Arduino + ESP32 · 220 V', .64)]
QM = [('MEDIÇÃO DOS PRODUTOS', .80), ('50 × PZEM-016 · 220 V', .64)]
CX = [('PRODUTOS', .8), ('AGUARDANDO ENSAIO', .8)]

# tipo: 'placa' (fundo cor amostrada, texto) | 'plaqueta' (com borda clara) | 'etiqueta' (papel) | 'tv' (quadrilátero TL TR BR BL)
IMAGENS = {
    'pedro': ('pedro_lab.jpg', 'PEDRO_LAB.png', [
        ('placa', (493, 519, 583, 547), [('EXTINTOR', .9)], 'white'),
        ('placa', (647, 579, 759, 607), [('ELETRICIDADE', .9)], '#111'),
        ('plaqueta', (1693, 600, 1892, 649), QP, 'white'),
        ('plaqueta', (1947, 600, 2138, 649), QM, 'white'),
        ('etiqueta', (960, 548, 1018, 574), CX),
        ('etiqueta', (919, 596, 973, 618), CX),
        ('etiqueta', (994, 596, 1050, 618), CX),
        ('etiqueta', (1008, 871, 1056, 891), CX),
        ('etiqueta', (888, 912, 955, 940), CX),
        ('etiqueta', (1006, 909, 1070, 937), CX),
        ('tv', [(400, 629), (922, 628), (926, 882), (410, 906)]),
    ]),
    # grupo: Gilberson cobre parte da placa vermelha e da amarela -> proteção de oclusão (último campo True)
    'juntos': ('4 juntos.jpg', 'QUATRO_JUNTOS.png', [
        ('placa', (485, 419, 608, 495), EPI, 'white'),
        ('placa', (648, 422, 762, 498), PROIB, 'white', True),
        ('placa', (494, 521, 583, 547), [('EXTINTOR', .9)], 'white'),
        ('placa', (647, 579, 759, 607), [('ELETRICIDADE', .9)], '#111', True),
        ('etiqueta', (960, 548, 1019, 574), CX),
        ('etiqueta', (916, 597, 973, 620), CX),
    ]),
    # Gilberson (laboratório antes, penumbra): só as etiquetas das caixas; a 3ª fica atrás da cabeça (corta em x=1019)
    'gilberson': ('gilber_lab.jpg', 'GILBERSON_LAB.png', [
        ('etiq_amostra', (918, 557, 978, 584), CX),
        ('etiq_amostra', (871, 612, 936, 639), CX),
        ('etiq_amostra', (974, 612, 1039, 639), CX, 1019),
    ]),
}

def amostra(im, box, recuo=0):
    """cor de fundo: mediana de um anel de 2 px por dentro da borda (recuo: px a pular, ex.: moldura)"""
    x0, y0, x1, y1 = box[0] + recuo, box[1] + recuo, box[2] - recuo, box[3] - recuo
    box = (x0, y0, x1, y1)
    a = np.asarray(im.crop(box)).reshape(y1 - y0, x1 - x0, 3)
    anel = np.concatenate([a[1:3].reshape(-1, 3), a[-3:-1].reshape(-1, 3), a[:, 1:3].reshape(-1, 3), a[:, -3:-1].reshape(-1, 3)])
    return tuple(int(v) for v in np.median(anel, axis=0))

def texto(lay, linhas, cor, pad=0.10, larg=0.9):
    d = ImageDraw.Draw(lay); w, h = lay.size
    alt = h * (1 - 2 * pad) / len(linhas)
    for i, (t, esc) in enumerate(linhas):
        tam = max(5, int(alt * esc)); f = ImageFont.truetype(B, tam)
        while d.textlength(t, font=f) > w * larg and tam > 5:
            tam -= 1; f = ImageFont.truetype(B, tam)
        d.text(((w - d.textlength(t, font=f)) / 2, h * pad + alt * i + (alt - tam) / 2 - tam * 0.1), t, font=f, fill=cor)

def aplica(im, item):
    tipo = item[0]
    if tipo == 'tv':
        q = item[1]; dash = Image.open(DASH).convert('RGB')
        src = [(0, 0), (dash.width, 0), (dash.width, dash.height), (0, dash.height)]
        A, bv = [], []
        for (X, Y), (x, y) in zip(q, src):
            A += [[X, Y, 1, 0, 0, 0, -x * X, -x * Y], [0, 0, 0, X, Y, 1, -y * X, -y * Y]]; bv += [x, y]
        coef = np.linalg.solve(np.array(A, float), np.array(bv, float))
        warp = dash.transform(im.size, Image.PERSPECTIVE, coef, Image.BICUBIC).filter(ImageFilter.GaussianBlur(0.5))
        mask = Image.new('L', im.size, 0); ImageDraw.Draw(mask).polygon(q, fill=255)
        im.paste(warp, (0, 0), mask.filter(ImageFilter.GaussianBlur(1.0)))
        return
    box, linhas = item[1], item[2]
    x0, y0, x1, y1 = box; w, h = x1 - x0, y1 - y0
    if tipo == 'etiq_amostra':      # etiqueta com a cor/luz da própria cena; 4º campo opcional = corta em x
        fundo = amostra(im, box, recuo=2)
        tinta = tuple(int(v * 0.22) for v in fundo)
        lay = Image.new('RGB', (w, h), fundo); texto(lay, linhas, tinta, pad=0.10, larg=0.88)
        lay = lay.filter(ImageFilter.GaussianBlur(0.7))
        m = Image.new('L', (w, h), 0)
        xc = (item[3] - x0) if len(item) > 3 else w
        ImageDraw.Draw(m).rectangle([1, 1, min(w, xc) - 2, h - 2], fill=255)
        im.paste(lay, (x0, y0), m.filter(ImageFilter.GaussianBlur(0.8)))
        return
    if tipo == 'etiqueta':
        lay = Image.new('RGB', (w, h), '#f2efe8'); texto(lay, linhas, '#1d2733', pad=0.08, larg=0.92)
        lay = lay.filter(ImageFilter.GaussianBlur(0.6))
    else:
        fundo = amostra(im, box, recuo=max(3, h // 9) if tipo == 'plaqueta' else (max(3, h // 8) if item[-1] is True else 0))
        lay = Image.new('RGB', (w, h), fundo)
        if tipo == 'plaqueta':
            ImageDraw.Draw(lay).rectangle([0, 0, w - 1, h - 1], outline='#dfe5ea', width=max(2, h // 18))
            texto(lay, linhas, item[3], pad=0.12, larg=0.90)
        else:
            texto(lay, linhas, item[3], pad=0.06, larg=0.88)
        lay = lay.filter(ImageFilter.GaussianBlur(0.7))
    # mistura as bordas para não parecer recortado
    m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).rectangle([1, 1, w - 2, h - 2], fill=255)
    if item[-1] is True:
        # oclusão: onde o pixel original foge das cores da placa (pele, cabelo, roupa), mantém o original
        orig = np.asarray(im.crop(box)).astype(float).reshape(h, w, 3)
        from PIL import ImageColor
        pal = [amostra(im, box, recuo=max(3, h // 8)), ImageColor.getrgb(item[3])] if tipo != 'etiqueta' else [(242, 239, 232), (200, 160, 110)]
        dist = np.min([np.linalg.norm(orig - np.array(c, float), axis=2) for c in pal], axis=0)
        # cores de transição (borda suavizada das letras antigas) também são "da placa"
        pal.append(tuple((np.array(pal[0]) + np.array(pal[1])) / 2))
        dist = np.minimum(dist, np.linalg.norm(orig - np.array(pal[-1], float), axis=2))
        # abertura: só manchas grandes (cabeça, jaleco) contam como "na frente"; traços finos não
        occ = Image.fromarray(np.where(dist >= 70, 255, 0).astype(np.uint8))
        occ = occ.filter(ImageFilter.MinFilter(7)).filter(ImageFilter.MaxFilter(11)).filter(ImageFilter.GaussianBlur(1.0))
        m = Image.fromarray(np.minimum(np.asarray(m), 255 - np.asarray(occ)).astype(np.uint8))
        im.paste(lay, (x0, y0), m)
    else:
        im.paste(lay, (x0, y0), m.filter(ImageFilter.GaussianBlur(0.8)))

for nome in (sys.argv[1:] or IMAGENS):
    arq, saida, itens = IMAGENS[nome]
    im = Image.open(os.path.join(ORIG, arq)).convert('RGB')
    for it in itens:
        aplica(im, it)
    im.save(os.path.join(AQUI, 'referencias', saida))
    print('ok', saida)
