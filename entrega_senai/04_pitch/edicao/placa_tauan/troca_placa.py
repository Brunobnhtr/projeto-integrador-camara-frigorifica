"""Troca o texto errado da placa no vídeo do Tauan ("ENBAIOS" / "Controie") pelas letras da placa do vídeo do Bruno.

A chapa azul original do Tauan fica (cor, reflexos, parafusos, desfoque); só o texto é apagado e reescrito com as letras
recortadas da placa do Bruno. A placa é seguida quadro a quadro por homografia (SIFT contra o quadro 120, onde ela aparece
inteira); a cabeça do Tauan e o armário continuam na frente (máscara de oclusão pela diferença com a placa limpa).

Uso:  py -3.12 troca_placa.py rastreia   -> rastreio.npz e rastreio.mp4 (conferência do contorno)
      py -3.12 troca_placa.py textura    -> placa_nova.png (placa retificada já corrigida)
      py -3.12 troca_placa.py aplica     -> ../higgsfield/tauan/tauan_genjutsu_lite_placa.mp4
"""
import os, subprocess, sys
import cv2
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
ED = os.path.dirname(AQUI)
VIDEO = os.path.join(ED, 'higgsfield', 'tauan', 'tauan_genjutsu_lite.mp4')
SAIDA = os.path.join(ED, 'higgsfield', 'tauan', 'tauan_genjutsu_lite_placa.mp4')
BRUNO = os.path.join(ED, 'higgsfield', 'bruno_genjutsu_lite_final.mp4')
K0 = 120                       # quadro de referência do Tauan
PULO = 119                     # o pulo de tempo do vídeo (não suaviza através dele)
# parede no quadro K0 (mesmo plano da placa): a placa, as plaquinhas, o relógio e o extintor; fora o armário e o teto
PAREDE = np.array([(600, 62), (1180, 40), (1180, 150), (815, 168), (812, 318), (655, 330), (600, 330)], np.int32)
RW, RH = 1400, 250             # placa retificada (pixels), proporção ajustada depois pelo contorno medido
f32 = np.float32


def ler(caminho):
    return cv2.imdecode(np.fromfile(caminho, np.uint8), cv2.IMREAD_COLOR)


def grava(caminho, img):
    cv2.imencode(os.path.splitext(caminho)[1], img)[1].tofile(caminho)



def le_video(caminho):
    cap = cv2.VideoCapture(caminho)
    fs = []
    while True:
        ok, f = cap.read()
        if not ok:
            break
        fs.append(f)
    return fs


def mascara_navy(img):
    """Chapa azul-escura: mais escura que a parede e puxada para o azul (o texto branco é fechado pela morfologia)."""
    b, g, r = [img[..., i].astype(int) for i in range(3)]
    v = (b + g + r) / 3
    m = ((v < 118) & (b > r + 8)).astype(np.uint8) * 255
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    return cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_RECT, (31, 31)))


def contorno(img, caixa, faixas, busca=7, mascara=None):
    """Cantos da placa (TL, TR, BR, BL). A máscara azul dá a borda aproximada; cada ponto é refinado no degrau de brilho
    (parede clara -> chapa escura) dentro de +-busca px, e uma reta robusta é ajustada por borda. faixas: trechos livres."""
    x0, y0, x1, y1 = caixa
    m = (mascara or mascara_navy)(img)[y0:y1, x0:x1] > 0
    v = cv2.GaussianBlur(img.mean(2).astype(np.float32), (0, 0), 0.8)

    def degrau(perfil, c, sinal):
        """posição sub-pixel do maior degrau (sinal +1: claro->escuro no sentido do perfil) perto de c"""
        a, b = max(1, int(c) - busca), min(len(perfil) - 2, int(c) + busca)
        d = sinal * (perfil[a - 1:b - 1] - perfil[a + 1:b + 1])
        i = int(np.argmax(d))
        if 0 < i < len(d) - 1:
            den = d[i - 1] - 2 * d[i] + d[i + 1]
            return a + i + (0.5 * (d[i - 1] - d[i + 1]) / den if den else 0)
        return a + i

    pts = {'topo': [], 'base': [], 'esq': [], 'dir': []}
    for x in range(*faixas['topo']):
        c = np.flatnonzero(m[:, x - x0])
        if len(c): pts['topo'].append((x, degrau(v[:, x], y0 + c[0], +1)))
    for x in range(*faixas['base']):
        c = np.flatnonzero(m[:, x - x0])
        if len(c): pts['base'].append((x, degrau(v[:, x], y0 + c[-1], -1)))
    for y in range(*faixas['esq']):
        c = np.flatnonzero(m[y - y0])
        if len(c): pts['esq'].append((degrau(v[y], x0 + c[0], +1), y))
    for y in range(*faixas['dir']):
        c = np.flatnonzero(m[y - y0])
        if len(c): pts['dir'].append((degrau(v[y], x0 + c[-1], -1), y))
    retas = {k: cv2.fitLine(f32(p), cv2.DIST_HUBER, 0, 0.01, 0.01).ravel() for k, p in pts.items()}

    def cruza(a, b):
        (vx1, vy1, x1_, y1_), (vx2, vy2, x2_, y2_) = retas[a], retas[b]
        t = np.linalg.solve([[vx1, -vx2], [vy1, -vy2]], [x2_ - x1_, y2_ - y1_])[0]
        return (x1_ + t * vx1, y1_ + t * vy1)
    return f32([cruza('topo', 'esq'), cruza('topo', 'dir'), cruza('base', 'dir'), cruza('base', 'esq')])


def rastreia():
    fs = le_video(VIDEO)
    cinza = [cv2.cvtColor(f, cv2.COLOR_BGR2GRAY) for f in fs]
    sift = cv2.SIFT_create(6000, contrastThreshold=0.02)
    mk = np.zeros(cinza[0].shape, np.uint8)
    cv2.fillPoly(mk, [PAREDE], 255)
    kr, dr = sift.detectAndCompute(cinza[K0], mk)
    bf = cv2.BFMatcher()
    n = len(fs)
    Hs = [None] * n
    inl = np.zeros(n, int)
    Hs[K0] = np.eye(3)

    def casa(t, Hpred):
        m = cv2.warpPerspective(mk, Hpred, mk.shape[::-1])
        m = cv2.dilate(m, np.ones((61, 61), np.uint8))
        k, d = sift.detectAndCompute(cinza[t], m)
        if d is None or len(k) < 10:
            return None, 0
        bons = [a for a, b in bf.knnMatch(d, dr, k=2) if a.distance < 0.75 * b.distance]
        if len(bons) < 12:
            return None, 0
        src = f32([kr[a.trainIdx].pt for a in bons])
        dst = f32([k[a.queryIdx].pt for a in bons])
        H, ok = cv2.findHomography(src, dst, cv2.USAC_MAGSAC, 2.0, maxIters=20000, confidence=0.9999)
        return H, int(ok.sum()) if ok is not None else 0

    for ordem in (range(K0 + 1, n), range(K0 - 1, -1, -1)):
        for t in ordem:
            ant = t - 1 if t > K0 else t + 1
            H, c = casa(t, Hs[ant])
            if H is None or c < 25:      # pouca parede à vista: aproveita o quadro vizinho
                H, c = Hs[ant], -c
            Hs[t], inl[t] = H, c
    canto = contorno(fs[K0], (640, 50, 1170, 194),
                     {'topo': (700, 1110), 'base': (735, 806), 'esq': (120, 175), 'dir': (85, 150)})
    cantos = np.array([cv2.perspectiveTransform(canto[None], H)[0] for H in Hs])
    # alisamento leve (tremida de medida), sem atravessar o pulo de tempo
    suave = cantos.copy()
    for a, b in ((0, PULO), (PULO, n)):
        for i in range(a, b):
            j0, j1 = max(a, i - 2), min(b, i + 3)
            w = np.array([1, 2, 3, 2, 1], float)[(j0 - i + 2):(j1 - i + 2)]
            suave[i] = (cantos[j0:j1] * w[:, None, None]).sum(0) / w.sum()
    Hsu = [cv2.getPerspectiveTransform(canto, s.astype(f32)) for s in suave]
    np.savez(os.path.join(AQUI, 'rastreio.npz'), H=np.array(Hsu), canto=canto, inl=inl)
    print('quadros com pouca parede:', [(t, -c) for t, c in enumerate(inl) if c <= 0])
    print('inliers min/mediana:', inl[inl > 0].min(), int(np.median(inl[inl > 0])))
    print('cantos K0:', canto.round(1).tolist())
    # conferência
    out = os.path.join(AQUI, 'rastreio.mp4')
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '1280x720', '-r', '24',
                          '-i', '-', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
    for t, f in enumerate(fs):
        g = f.copy()
        cv2.polylines(g, [cv2.perspectiveTransform(canto[None], Hsu[t])[0].round().astype(np.int32)], True, (0, 255, 255), 1,
                      cv2.LINE_AA)
        cv2.putText(g, f'{t} {inl[t]}', (10, 700), 0, 0.7, (0, 0, 255), 2)
        p.stdin.write(g.tobytes())
    p.stdin.close(); p.wait()


# ---------------------------------------------------------------- placa nova (retificada)
RW, RH = 1400, 255             # placa retificada: 3x o tamanho no quadro 120, proporção ~5,5:1 das duas placas
CANTO_BRUNO = dict(arquivo='bruno_228.png', caixa=(170, 50, 660, 190),
                   faixas={'topo': (230, 600), 'base': (360, 600), 'esq': (95, 155), 'dir': (95, 155)})
RET = f32([(0, 0), (RW, 0), (RW, RH), (0, RH)])
LETRA_BORDA = True            # na borda da oclusão, branco neutro conta como letra antiga (não serve se houver objeto claro na frente)
AFIM = False                  # True: ajuste afim de luz por quadro (imagem lavada/escura, ex.: abertura noturna)
GANHO_CINZA = False           # True: um ganho só de brilho (cenas escuras, onde a razão por canal é instável)
LIMPOS = (60, 145)              # quadros em que a cabeça do Tauan não passa na frente da placa


def carrega_rastreio():
    z = np.load(os.path.join(AQUI, 'rastreio.npz'))
    Q = cv2.getPerspectiveTransform(RET, z['canto'])
    return [H @ Q for H in z['H']]          # placa retificada -> quadro t


def largura(M):
    c = cv2.perspectiveTransform(RET[None], M)[0]
    return (np.linalg.norm(c[1] - c[0]) + np.linalg.norm(c[2] - c[3])) / 2


def linhas_texto(img, borda=0.06):
    """caixas (x0, y0, x1, y1) das duas linhas de texto claro da placa retificada, e a máscara do texto"""
    v = img.mean(2)
    h, w = v.shape
    miolo = v[int(h * borda):int(h * (1 - borda)), int(w * borda):int(w * (1 - borda))]
    fundo, claro = np.percentile(miolo, 40), np.percentile(miolo, 99.5)
    m = (v > fundo + 0.45 * (claro - fundo)).astype(np.uint8)
    m[:int(h * borda)] = 0; m[int(h * (1 - borda)):] = 0; m[:, :int(w * borda)] = 0; m[:, int(w * (1 - borda)):] = 0
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    lin = m.sum(1) > 3
    faixas, i = [], 0
    while i < h:
        if lin[i]:
            j = i
            while j < h and lin[j]: j += 1
            if j - i > 8: faixas.append((i, j))
            i = j
        else:
            i += 1
    caixas = []
    for a, b in faixas[:2]:
        cols = np.flatnonzero(m[a:b].sum(0) > 0)
        caixas.append((int(cols[0]), a, int(cols[-1]) + 1, b))
    return caixas, m, fundo, claro


def textura():
    fs = le_video(VIDEO)
    Ms = carrega_rastreio()
    # placa limpa do Tauan: mediana dos quadros em que ela aparece grande, já retificados
    pilha = []
    for t, (f, M) in enumerate(zip(fs, Ms)):
        if not LIMPOS[0] <= t <= LIMPOS[1]:
            continue
        r = cv2.warpPerspective(f, M, (RW, RH), flags=cv2.WARP_INVERSE_MAP | cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT,
                                borderValue=(0, 0, 0))
        v = cv2.warpPerspective(np.full(f.shape[:2], 255, np.uint8), M, (RW, RH), flags=cv2.WARP_INVERSE_MAP)
        pilha.append(np.where(v[..., None] > 250, r.astype(np.float32), np.nan))
    P = np.nanmedian(np.array(pilha), axis=0)
    print('quadros na placa limpa:', len(pilha), ' sem dado:', int(np.isnan(P[..., 0]).sum()))
    P = np.nan_to_num(P).clip(0, 255).astype(np.uint8)
    grava(os.path.join(AQUI, 'placa_limpa.png'), P)
    caixT, mT, fundoT, claroT = linhas_texto(P)
    # letras do Bruno
    b = ler(os.path.join(AQUI, CANTO_BRUNO['arquivo']))
    cb = contorno(b, CANTO_BRUNO['caixa'], CANTO_BRUNO['faixas'])
    B = cv2.warpPerspective(b, cv2.getPerspectiveTransform(cb, RET), (RW, RH), flags=cv2.INTER_CUBIC)
    grava(os.path.join(AQUI, 'placa_bruno_reta.png'), B)
    caixB, mB, fundoB, claroB = linhas_texto(B)
    print('linhas Tauan:', caixT, ' Bruno:', caixB)
    # letras do Bruno como transparência: brilho acima da própria chapa (texto apagado), sem levar o fundo junto
    apagaB = cv2.dilate(mB * 255, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))
    chapaB = cv2.GaussianBlur(cv2.inpaint(B, apagaB, 9, cv2.INPAINT_TELEA), (0, 0), 4).mean(2)
    alfaB = ((B.mean(2) - chapaB) / (claroB - chapaB.mean())).clip(0, 1)
    alfaB = np.where(apagaB > 0, alfaB, 0).astype(np.float32)
    alfaB = np.clip((alfaB - 0.06) / 0.94, 0, 1) ** 0.8     # o traço do Tauan é um pouco mais cheio
    # apaga o texto do Tauan (a chapa, os reflexos e os parafusos ficam)
    apaga = cv2.dilate(mT * 255, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))
    fundo = cv2.inpaint(P, apaga, 9, cv2.INPAINT_TELEA)
    lisa = cv2.GaussianBlur(fundo, (0, 0), 6)
    k = cv2.GaussianBlur(apaga.astype(np.float32) / 255, (0, 0), 3)[..., None]
    fundo = (fundo * (1 - k) + lisa * k).astype(np.float32)
    # cor do texto do Tauan (os pixels mais claros das letras)
    vt = P.mean(2)
    sel = (mT > 0) & (vt > np.percentile(vt[mT > 0], 70))
    cor = np.median(P[sel].astype(np.float32), axis=0)
    alfa = np.zeros((RH, RW), np.float32)
    for (tx0, ty0, tx1, ty1), (bx0, by0, bx1, by1) in zip(caixT, caixB):
        pad = 6
        rec = alfaB[max(0, by0 - pad):by1 + pad, max(0, bx0 - pad):bx1 + pad]
        s = (ty1 - ty0) / (by1 - by0)
        sx = float(np.clip((tx1 - tx0) / ((bx1 - bx0) * s), 0.92, 1.08))
        nw, nh = int(round(rec.shape[1] * s * sx)), int(round(rec.shape[0] * s))
        rec = cv2.resize(rec.astype(np.float32), (nw, nh), interpolation=cv2.INTER_CUBIC if s > 1 else cv2.INTER_AREA)
        cx, cy = (tx0 + tx1) / 2, (ty0 + ty1) / 2
        x0, y0 = int(round(cx - nw / 2)), int(round(cy - nh / 2))
        alfa[y0:y0 + nh, x0:x0 + nw] = np.maximum(alfa[y0:y0 + nh, x0:x0 + nw], rec.clip(0, 1))
        print(f'linha: escala {s:.2f}, largura x{sx:.2f}')
    N = fundo * (1 - alfa[..., None]) + cor * alfa[..., None]
    grava(os.path.join(AQUI, 'placa_nova.png'), N.clip(0, 255).astype(np.uint8))
    # região que muda: as linhas de texto (antigas e novas) com folga
    reg = np.zeros((RH, RW), np.uint8)
    for x0, y0, x1, y1 in caixT:
        reg[y0:y1, x0:x1] = 255
    reg = np.maximum(reg, (alfa > 0.02).astype(np.uint8) * 255)
    reg = cv2.dilate(reg, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31)))
    grava(os.path.join(AQUI, 'placa_regiao.png'), reg)
    grava(os.path.join(AQUI, 'placa_compara.png'), np.vstack([P, B, N.clip(0, 255).astype(np.uint8)]))


def aplica():
    fs = le_video(VIDEO)
    Ms = carrega_rastreio()
    P = ler(os.path.join(AQUI, 'placa_limpa.png')).astype(np.float32)
    N = ler(os.path.join(AQUI, 'placa_nova.png')).astype(np.float32)
    reg = ler(os.path.join(AQUI, 'placa_regiao.png'))[..., 0].astype(np.float32) / 255
    reg = cv2.GaussianBlur(reg, (0, 0), 6)
    h, w = fs[0].shape[:2]
    larg0 = largura(Ms[K0])
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{w}x{h}', '-r', '24',
                          '-i', '-', '-i', VIDEO, '-map', '0:v', '-map', '1:a?', '-c:v', 'libx264', '-crf', '12',
                          '-preset', 'slow', '-pix_fmt', 'yuv420p', '-c:a', 'copy', SAIDA], stdin=subprocess.PIPE)
    rng = np.random.default_rng(7)
    conf = []
    for t, (f, M) in enumerate(zip(fs, Ms)):
        esc = RW / largura(M)                       # pixels da placa retificada por pixel do quadro
        sig = max(0.0, 0.45 * esc)                  # antisserrilhado ao reduzir + a maciez do vídeo
        Nw = cv2.warpPerspective(cv2.GaussianBlur(N, (0, 0), sig) if sig > 0.3 else N, M, (w, h), flags=cv2.INTER_LINEAR)
        Pw = cv2.warpPerspective(cv2.GaussianBlur(P, (0, 0), sig) if sig > 0.3 else P, M, (w, h), flags=cv2.INTER_LINEAR)
        Rw = cv2.warpPerspective(reg, M, (w, h), flags=cv2.INTER_LINEAR)
        dentro = Rw > 0.01
        if not dentro.any():
            p.stdin.write(f.tobytes()); continue
        F = f.astype(np.float32)
        # luz do quadro: ganho por canal entre o quadro e a placa limpa onde não há nada na frente
        def ganho(livre):
            sel = dentro & livre
            if sel.sum() < 200:
                return np.ones(3, np.float32), np.zeros(3, np.float32)
            if AFIM:       # brilho e nível do preto juntos (quadro = a * placa + b), ajustado nas letras e na chapa
                x, y = Pw[sel].reshape(-1, 3), F[sel].reshape(-1, 3)
                ab = [np.polyfit(x[:, c], y[:, c], 1) for c in range(3)]
                a_ = np.clip([v[0] for v in ab], 0.5, 2.0)
                b_ = np.array([np.mean(y[:, c] - a_[c] * x[:, c]) for c in range(3)])
                return a_.astype(np.float32), b_.astype(np.float32)
            g = (np.median(F[sel], 0) + 1) / (np.median(Pw[sel], 0) + 1)
            return (np.full(3, g.mean(), np.float32) if GANHO_CINZA else g), np.zeros(3, np.float32)

        def luz(X, g):
            return X * g[0] + g[1]
        g = ganho(np.ones_like(dentro))
        # o que está na frente (cabeça, armário): diferença de cor contra a placa limpa, ignorando contornos finos de letra
        def frente(g):
            a = cv2.cvtColor(cv2.GaussianBlur(F, (0, 0), 1.5).clip(0, 255).astype(np.uint8), cv2.COLOR_BGR2LAB).astype(np.float32)
            b = cv2.cvtColor(cv2.GaussianBlur(luz(Pw, g), (0, 0), 1.5).clip(0, 255).astype(np.uint8), cv2.COLOR_BGR2LAB).astype(np.float32)
            d = np.sqrt(((a - b) ** 2 * np.array([0.6, 1.6, 1.6])).sum(2))
            m = ((d > 22) & dentro).astype(np.uint8)
            m = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
            n, lab, st, _ = cv2.connectedComponentsWithStats(m)
            for i in range(1, n):
                if st[i, cv2.CC_STAT_AREA] < 60:
                    m[lab == i] = 0
            m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
            m = cv2.dilate(m, np.ones((3, 3), np.uint8))
            # a margem não pode cobrir o que é chapa/letra: lá o quadro bate com a placa limpa (sem o desfoque)
            a2 = cv2.cvtColor(F.clip(0, 255).astype(np.uint8), cv2.COLOR_BGR2LAB).astype(np.float32)
            b2 = cv2.cvtColor(luz(Pw, g).clip(0, 255).astype(np.uint8), cv2.COLOR_BGR2LAB).astype(np.float32)
            d2 = np.sqrt(((a2 - b2) ** 2 * np.array([0.6, 1.6, 1.6])).sum(2))
            borda = m & ~cv2.erode(m, np.ones((9, 9), np.uint8))
            letra = (a2[..., 0] > 140) & (np.abs(a2[..., 1] - 128) < 7) & (a2[..., 2] < 134)   # branco neutro/azulado
            m[(borda > 0) & ((d2 < 14) | (letra & LETRA_BORDA))] = 0
            return m
        occ = frente(g)
        g = ganho(occ == 0)
        occ = frente(g)
        occ_s = cv2.GaussianBlur(occ.astype(np.float32), (0, 0), 0.9)
        # granulado do vídeo sobre a placa nova
        livre = dentro & (occ == 0)
        ruido = F - cv2.GaussianBlur(F, (0, 0), 1.2)
        sd = float(np.std(ruido[livre])) if livre.sum() > 200 else 1.5
        gr = rng.normal(0, min(sd, 4.0) * 0.8, (h, w)).astype(np.float32)[..., None]
        novo = luz(Nw, g) + gr
        a = (Rw * (1 - occ_s))[..., None]
        out = F * (1 - a) + novo * a
        p.stdin.write(out.clip(0, 255).astype(np.uint8).tobytes())
        conf.append((t, round(float(occ[dentro].mean()), 3), np.round(g[0], 2).tolist(), np.round(g[1], 1).tolist()))
    p.stdin.close(); p.wait()
    for c in conf[::20]:
        print(c)


if __name__ == '__main__':
    {'rastreia': rastreia, 'textura': textura, 'aplica': aplica}[sys.argv[1]]()
