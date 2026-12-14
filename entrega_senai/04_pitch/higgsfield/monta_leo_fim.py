# Monta o último quadro do V1: o painel de controle verdadeiro (LEO_INICIO_V1) com a porta aberta para a esquerda e o
# interior da equipe (painel interno.png) dentro; câmera mais perto, a câmara climática escondida pela porta aberta.
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ref = sys.argv[1]
base = Image.open(f'{ref}/LEO_INICIO_V1.png').convert('RGB')
interno = Image.open(f'{ref}/painel interno.png').convert('RGB')

# recorte final (coordenadas do LEO_INICIO_V1), 16:9
X0, Y0, W = 470, 100, 996
H = round(W * 9 / 16)
k = 1920 / W
cena = base.crop((X0, Y0, X0 + W, Y0 + H)).resize((1920, 1080), Image.LANCZOS)
T = lambda x, y: (round((x - X0) * k), round((y - Y0) * k))

# abertura da porta do painel de controle (no LEO_INICIO_V1)
ax0, ay0, ax1, ay1 = 700, 222, 1146, 882
p0, p1 = T(ax0, ay0), T(ax1, ay1)
src = interno.crop((92, 30, 932, 1380))
src = src.resize((p1[0] - p0[0], p1[1] - p0[1]), Image.LANCZOS)
# sombra interna nas bordas da abertura (profundidade)
a = np.asarray(src).astype(float)
h, w = a.shape[:2]
yy, xx = np.mgrid[0:h, 0:w]
borda = np.minimum.reduce([xx, w - 1 - xx, yy, h - 1 - yy]).astype(float)
sombra = 0.55 + 0.45 * np.clip(borda / 40, 0, 1)
a = a * sombra[..., None]
cena.paste(Image.fromarray(a.clip(0, 255).astype(np.uint8)), p0)

# moldura do armário em volta da abertura (aro cinza claro)
d = ImageDraw.Draw(cena)
aro = (196, 199, 203)
d.rectangle([p0[0] - 10, p0[1] - 10, p1[0] + 10, p0[1]], fill=aro)
d.rectangle([p0[0] - 10, p0[1] - 10, p0[0], p1[1] + 10], fill=aro)
d.rectangle([p1[0], p0[1] - 10, p1[0] + 12, p1[1] + 10], fill=aro)

# porta aberta: girada para a esquerda, dobradiça na borda esquerda do armário, vindo na direção da câmera
hx = T(688, 0)[0]
ht, hb = T(0, 218)[1], T(0, 886)[1]
ox = -40
ot, ob = T(0, 140)[1], T(0, 975)[1]
porta = Image.new('RGB', (1920, 1080))
m = Image.new('L', (1920, 1080), 0)
poly = [(hx, ht), (ox, ot), (ox, ob), (hx, hb)]
ImageDraw.Draw(m).polygon(poly, fill=255)
gx = np.linspace(0, 1, 1920)[None, :].repeat(1080, 0)
cor = np.array([188, 191, 195], float)
luz = 0.80 + 0.20 * np.clip((hx - np.arange(1920)) / max(hx - ox, 1), 0, 1)[None, :].repeat(1080, 0)
pa = cor[None, None, :] * luz[..., None]
porta = Image.fromarray(pa.clip(0, 255).astype(np.uint8))
dp = ImageDraw.Draw(porta)
# reforço interno da porta (quadro em baixo-relevo) e a espessura na borda livre
def interp(t, a, b):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
def ponto(u, v):  # u: 0 dobradiça -> 1 borda livre ; v: 0 topo -> 1 base
    top = interp(u, (hx, ht), (ox, ot)); bot = interp(u, (hx, hb), (ox, ob))
    return interp(v, top, bot)
quadro = [ponto(0.12, 0.08), ponto(0.88, 0.08), ponto(0.88, 0.92), ponto(0.12, 0.92)]
dp.polygon(quadro, outline=(150, 153, 158), width=5)
dp.polygon([ponto(0.14, 0.095), ponto(0.86, 0.095), ponto(0.86, 0.905), ponto(0.14, 0.905)], outline=(214, 217, 221), width=3)
# caixa de proteção da traseira da tela (discreta)
dp.polygon([ponto(0.32, 0.17), ponto(0.66, 0.17), ponto(0.66, 0.29), ponto(0.32, 0.29)], fill=(168, 171, 176), outline=(140, 143, 148))
borda = [ponto(0.985, 0), ponto(1.0, 0), ponto(1.0, 1), ponto(0.985, 1)]
dp.polygon(borda, fill=(160, 163, 168))
mk = m.filter(ImageFilter.GaussianBlur(1.2))
# sombra da porta na parede do armário
som = Image.new('L', (1920, 1080), 0)
ImageDraw.Draw(som).polygon([(hx, ht), (hx + 60, ht + 10), (hx + 60, hb), (hx, hb)], fill=90)
som = som.filter(ImageFilter.GaussianBlur(25))
cena = Image.composite(Image.new('RGB', (1920, 1080), (0, 0, 0)), cena, som)
cena = Image.composite(porta, cena, mk)
cena.save(f'{ref}/LEO_FIM_V1_MONTADO.png')
print('ok', cena.size, 'abertura', p0, p1, 'dobradiça', hx)
