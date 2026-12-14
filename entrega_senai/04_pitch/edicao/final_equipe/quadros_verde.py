"""Quadro inicial de cada um para o Flow: a foto real recortada (recorta.py), de corpo inteiro, sobre fundo verde liso,
vertical 9:16 (a pessoa ocupa a tela, o rosto sai grande). Os vídeos voltam para cá e eu junto os cinco no laboratório.

Uso:  py -3.12 quadros_verde.py   -> verde/<nome>_inicio.png (1080 x 1920)
"""
import os
import cv2
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
W, H = 1080, 1920
VERDE = (64, 177, 0)            # BGR do verde de chroma (#00B140)
ALT, PE = 1480, 1790            # altura da pessoa e linha dos pés
os.makedirs(os.path.join(AQUI, 'verde'), exist_ok=True)

for nome in ['gilberson', 'leo', 'bruno', 'tauan', 'pedro']:
    im = cv2.imdecode(np.fromfile(os.path.join(AQUI, nome + '.png'), np.uint8), cv2.IMREAD_UNCHANGED)
    rgb, a = im[..., :3].astype(np.float32), im[..., 3].astype(np.float32) / 255
    _, lab, st, _ = cv2.connectedComponentsWithStats((a > 0.5).astype(np.uint8))
    a = a * (lab == 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA])))       # só a pessoa (sem braço de vizinho)
    a = np.clip((a - 0.45) / 0.3, 0, 1)
    a = cv2.GaussianBlur(cv2.erode(a, np.ones((3, 3), np.uint8)), (0, 0), 1.0)
    ys, xs = np.nonzero(a > 0.5)
    rgb, a = rgb[ys.min():ys.max() + 1, xs.min():xs.max() + 1], a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    esc = ALT / rgb.shape[0]
    nw, nh = int(round(rgb.shape[1] * esc)), ALT
    rgb = cv2.resize(rgb, (nw, nh), interpolation=cv2.INTER_LANCZOS4)
    a = cv2.resize(a, (nw, nh), interpolation=cv2.INTER_LINEAR)
    if esc > 1.3:                                                          # foto pequena: devolve um pouco de nitidez
        rgb = cv2.addWeighted(rgb, 1.5, cv2.GaussianBlur(rgb, (0, 0), 2.0), -0.5, 0)
    if nw > W - 40:                                                        # braços abertos: reduz para caber
        k = (W - 40) / nw
        rgb, a = cv2.resize(rgb, None, fx=k, fy=k, interpolation=cv2.INTER_AREA), cv2.resize(a, None, fx=k, fy=k)
        nh, nw = a.shape
    x0, y0 = (W - nw) // 2, PE - nh
    img = np.full((H, W, 3), VERDE, np.float32)
    al = a[..., None]
    img[y0:y0 + nh, x0:x0 + nw] = img[y0:y0 + nh, x0:x0 + nw] * (1 - al) + rgb.clip(0, 255) * al
    if nome == 'bruno':                     # sobras do fundo da foto: faixa escura ao lado do pescoço e um fio branco no ombro
        hsv = cv2.cvtColor(img.clip(0, 255).astype(np.uint8), cv2.COLOR_BGR2HSV)
        v, sat = hsv[..., 2].astype(int), hsv[..., 1].astype(int)
        zona = np.zeros((H, W), bool)
        zona[452:540, 505:542] = True
        b_, g_, r_ = [img[..., c].astype(int) for c in range(3)]
        sobra = zona & ((v < 115) | ((g_ > r_ + 25) & (g_ > b_ + 25)))
        zona2 = np.zeros((H, W), bool)
        zona2[520:556, 440:530] = True
        sobra |= zona2 & (((v > 130) & (sat < 80)) | ((g_ > r_ + 25) & (g_ > b_ + 25)))
        sobra = cv2.dilate(sobra.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
        img[sobra] = VERDE
    cv2.imencode('.png', img.clip(0, 255).astype(np.uint8))[1].tofile(os.path.join(AQUI, 'verde', f'{nome}_inicio.png'))
    print(nome, f'escala {esc:.2f}')
