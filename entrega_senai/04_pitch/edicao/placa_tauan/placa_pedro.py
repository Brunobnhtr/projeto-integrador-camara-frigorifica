"""Corrige a 2ª linha da plaquinha "PAINEL DE CONTROLE" no vídeo do Pedro: "Gedoras - ESPSZ - 230 F" -> "Arduino + ESP32 - 220 V"
(como no vídeo do Leo). A plaquinha original fica (azul, parafusos, filete branco, desfoque); só a 2ª linha é apagada e
reescrita. Segue a plaquinha quadro a quadro (SIFT na frente do painel contra o quadro 240). O Pedro nunca passa na frente.

Uso:  py -3.12 placa_pedro.py      -> ../higgsfield/pedro/pedro_genjutsu_lite_placa.mp4  (+ pedro_*.png de conferência)
"""
import os, subprocess
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from troca_placa import AQUI, ED, contorno, grava, le_video, linhas_texto

VIDEO = os.path.join(ED, 'higgsfield', 'pedro', 'pedro_genjutsu_lite.mp4')
SAIDA = os.path.join(ED, 'higgsfield', 'pedro', 'pedro_genjutsu_lite_placa.mp4')
K0 = 240
FRENTE = np.array([(30, 150), (395, 150), (395, 720), (30, 720)], np.int32)   # frente do painel no quadro 240
CAIXA = (75, 160, 365, 245)
FAIXAS = {'topo': (110, 330), 'base': (110, 330), 'esq': (185, 222), 'dir': (185, 222)}
TEXTO = 'Arduino + ESP32 - 220 V'
FONTE = 'C:/Windows/Fonts/arialbd.ttf'
RW, RH = 1050, 230
RET = np.float32([(0, 0), (RW, 0), (RW, RH), (0, RH)])
f32 = np.float32


def rastreia(fs):
    cinza = [cv2.cvtColor(f, cv2.COLOR_BGR2GRAY) for f in fs]
    sift = cv2.SIFT_create(6000, contrastThreshold=0.02)
    mk = np.zeros(cinza[0].shape, np.uint8)
    cv2.fillPoly(mk, [FRENTE], 255)
    kr, dr = sift.detectAndCompute(cinza[K0], mk)
    bf = cv2.BFMatcher()
    n = len(fs)
    Hs, inl = [None] * n, np.zeros(n, int)
    Hs[K0] = np.eye(3)
    for ordem in (range(K0 + 1, n), range(K0 - 1, -1, -1)):
        for t in ordem:
            ant = t - 1 if t > K0 else t + 1
            m = cv2.dilate(cv2.warpPerspective(mk, Hs[ant], mk.shape[::-1]), np.ones((61, 61), np.uint8))
            k, d = sift.detectAndCompute(cinza[t], m)
            H, c = None, 0
            if d is not None and len(k) >= 10:
                bons = [a for a, b in bf.knnMatch(d, dr, k=2) if a.distance < 0.75 * b.distance]
                if len(bons) >= 12:
                    H, ok = cv2.findHomography(f32([kr[a.trainIdx].pt for a in bons]), f32([k[a.queryIdx].pt for a in bons]),
                                               cv2.USAC_MAGSAC, 2.0, maxIters=20000, confidence=0.9999)
                    c = int(ok.sum()) if ok is not None else 0
            if H is None or c < 25:
                H, c = Hs[ant], -c
            Hs[t], inl[t] = H, c
    print('inliers min/mediana:', inl[inl > 0].min(), int(np.median(inl[inl > 0])), ' fracos:', [t for t in range(n) if inl[t] <= 0 and t != K0])
    canto = contorno(fs[K0], CAIXA, FAIXAS)
    print('cantos K0:', canto.round(1).tolist())
    cantos = np.array([cv2.perspectiveTransform(canto[None], H)[0] for H in Hs])
    suave = cantos.copy()
    for i in range(n):
        j0, j1 = max(0, i - 2), min(n, i + 3)
        w = np.array([1, 2, 3, 2, 1], float)[(j0 - i + 2):(j1 - i + 2)]
        suave[i] = (cantos[j0:j1] * w[:, None, None]).sum(0) / w.sum()
    return [cv2.getPerspectiveTransform(RET, s.astype(f32)) for s in suave]


def placa_nova(fs, Ms):
    pilha = [cv2.warpPerspective(f, M, (RW, RH), flags=cv2.WARP_INVERSE_MAP | cv2.INTER_CUBIC) for f, M in
             zip(fs[K0 - 60:K0 + 60], Ms[K0 - 60:K0 + 60])]
    P = np.median(np.array(pilha), axis=0).astype(np.uint8)
    caix, mT, _, _ = linhas_texto(P, borda=0.07)
    print('linhas:', caix)
    x0, y0, x1, y1 = caix[1]
    so2 = np.zeros_like(mT)
    so2[y0 - 2:y1 + 2, x0 - 2:x1 + 2] = mT[y0 - 2:y1 + 2, x0 - 2:x1 + 2]
    apaga = cv2.dilate(so2 * 255, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))
    fundo = cv2.inpaint(P, apaga, 9, cv2.INPAINT_TELEA).astype(np.float32)
    lisa = cv2.GaussianBlur(fundo, (0, 0), 5)
    k = cv2.GaussianBlur(apaga.astype(np.float32) / 255, (0, 0), 3)[..., None]
    fundo = fundo * (1 - k) + lisa * k
    v = P.mean(2)
    sel = (mT > 0) & (v > np.percentile(v[mT > 0], 70))
    cor = np.median(P[sel].astype(np.float32), axis=0)
    # texto novo do tamanho da linha antiga (altura das maiúsculas, centrado no mesmo lugar)
    fonte = ImageFont.truetype(FONTE, 200)
    img = Image.new('L', (3000, 400), 0)
    ImageDraw.Draw(img).text((20, 50), TEXTO, font=fonte, fill=255)
    a = np.array(img, np.float32) / 255
    ys, xs = np.nonzero(a > 0.5)
    a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    s = (y1 - y0) / a.shape[0]
    nw, nh = int(round(a.shape[1] * s)), int(round(a.shape[0] * s))
    a = cv2.resize(a, (nw, nh), interpolation=cv2.INTER_AREA)
    print(f'linha 2: antiga {x1 - x0} px de largura, nova {nw} px')
    # mesma maciez das letras da 1ª linha
    a = cv2.GaussianBlur(a, (0, 0), 2.1)
    alfa = np.zeros((RH, RW), np.float32)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    px, py = int(round(cx - nw / 2)), int(round(cy - nh / 2))
    alfa[py:py + nh, px:px + nw] = a
    N = fundo * (1 - alfa[..., None]) + cor * alfa[..., None]
    reg = np.zeros((RH, RW), np.uint8)
    reg[min(y0, py):max(y1, py + nh), min(x0, px):max(x1, px + nw)] = 255
    reg = cv2.dilate(reg, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25)))
    grava(os.path.join(AQUI, 'pedro_compara.png'), np.vstack([P, N.clip(0, 255).astype(np.uint8)]))
    return P.astype(np.float32), N, cv2.GaussianBlur(reg.astype(np.float32) / 255, (0, 0), 5)


def aplica():
    fs = le_video(VIDEO)
    Ms = rastreia(fs)
    P, N, reg = placa_nova(fs, Ms)
    h, w = fs[0].shape[:2]
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{w}x{h}', '-r', '24',
                          '-i', '-', '-i', VIDEO, '-map', '0:v', '-map', '1:a?', '-c:v', 'libx264', '-crf', '12',
                          '-preset', 'slow', '-pix_fmt', 'yuv420p', '-c:a', 'copy', SAIDA], stdin=subprocess.PIPE)
    rng = np.random.default_rng(7)
    for f, M in zip(fs, Ms):
        c = cv2.perspectiveTransform(RET[None], M)[0]
        esc = RW / ((np.linalg.norm(c[1] - c[0]) + np.linalg.norm(c[2] - c[3])) / 2)
        sig = 0.45 * esc
        Nw = cv2.warpPerspective(cv2.GaussianBlur(N, (0, 0), sig), M, (w, h))
        Pw = cv2.warpPerspective(cv2.GaussianBlur(P, (0, 0), sig), M, (w, h))
        Rw = cv2.warpPerspective(reg, M, (w, h))
        F = f.astype(np.float32)
        sel = Rw > 0.5
        g = (np.median(F[sel], 0) + 1) / (np.median(Pw[sel], 0) + 1) if sel.sum() > 100 else np.ones(3)
        ruido = F - cv2.GaussianBlur(F, (0, 0), 1.2)
        sd = float(np.std(ruido[sel])) if sel.sum() > 100 else 1.5
        novo = Nw * g + rng.normal(0, min(sd, 4.0) * 0.8, (h, w)).astype(np.float32)[..., None]
        out = F * (1 - Rw[..., None]) + novo * Rw[..., None]
        p.stdin.write(out.clip(0, 255).astype(np.uint8).tobytes())
    p.stdin.close(); p.wait()


if __name__ == '__main__':
    aplica()
