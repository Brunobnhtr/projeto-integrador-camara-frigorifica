"""Troca a tela embaralhada do monitor no vídeo do Tauan pelo painel real do gêmeo (higgsfield/referencias/DASHBOARD_TV.png:
CT-650, 50 posições, 2 reprovadas — o que o Tauan fala). Entra por cima de ../higgsfield/tauan/tauan_genjutsu_lite_placa.mp4
(a placa já corrigida), e o Tauan continua na frente da tela (máscara de pessoa do DeepLabV3, seg_pessoa.py).

O monitor é seguido quadro a quadro: homografia entre quadros vizinhos com SIFT só na tela (fora da pessoa); quando a tela
some atrás do Tauan, o movimento da parede (rastreio da placa) segura a posição até ela voltar.

Uso:  py -3.12 monitor.py rastreia   -> monitor.npz e monitor_rastreio.mp4 (conferência)
      py -3.12 monitor.py aplica     -> ../higgsfield/tauan/tauan_genjutsu_lite_placa_tela.mp4
"""
import os, subprocess, sys
import cv2
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
ED = os.path.dirname(AQUI)
ORIGINAL = os.path.join(ED, 'higgsfield', 'tauan', 'tauan_genjutsu_lite.mp4')
ENTRADA = os.path.join(ED, 'higgsfield', 'tauan', 'tauan_genjutsu_lite_placa.mp4')
SAIDA = os.path.join(ED, 'higgsfield', 'tauan', 'tauan_genjutsu_lite_placa_tela.mp4')
PAINEL = os.path.join(ED, '..', 'higgsfield', 'referencias', 'DASHBOARD_TV.png')
PESSOA = os.path.join(AQUI, 'pessoa')
REF = 10
# contorno externo do monitor no quadro 10 (medido no zoom); a tela vai até ~1 px da borda
MONITOR = np.float32([(515.0, 322.7), (775.0, 324.0), (773.3, 464.3), (515.0, 460.7)])
MOLDURA = 0.006                 # fração da largura/altura tomada pela moldura
f32 = np.float32


def le_video(caminho):
    cap = cv2.VideoCapture(caminho)
    fs = []
    while True:
        ok, f = cap.read()
        if not ok:
            break
        fs.append(f)
    return fs


def ler(caminho, flag=cv2.IMREAD_COLOR):
    return cv2.imdecode(np.fromfile(caminho, np.uint8), flag)


def pessoa(t):
    return ler(os.path.join(PESSOA, f'{t:05d}.png'), cv2.IMREAD_GRAYSCALE)


def rastreia():
    """Cada quadro é casado DIRETO com quadros-âncora (sem acumular erro): o 10 (tela inteira à vista) e, depois de
    calculados por ele, o 192 e o 290 (o desenho da tela muda um pouco na 2ª metade). Vale a âncora com mais pontos."""
    fs = le_video(ORIGINAL)
    n = len(fs)
    cinza = [cv2.cvtColor(f, cv2.COLOR_BGR2GRAY) for f in fs]
    parede = np.load(os.path.join(ED, 'placa_tauan', 'rastreio.npz'))['H']      # K0 da placa -> quadro t
    sift = cv2.SIFT_create(4000, contrastThreshold=0.01)
    bf = cv2.BFMatcher()

    def fora_pessoa(t, m):
        m[cv2.dilate((pessoa(t) > 90).astype(np.uint8), np.ones((21, 21), np.uint8)) > 0] = 0
        return m

    def poli(H, folga):
        m = np.zeros(cinza[0].shape, np.uint8)
        cv2.fillPoly(m, [cv2.perspectiveTransform(MONITOR[None], H)[0].round().astype(np.int32)], 255)
        return cv2.dilate(m, np.ones((folga, folga), np.uint8)) if folga > 1 else m

    ancoras = {}

    def ancora(k, H):
        ancoras[k] = (H, *sift.detectAndCompute(cinza[k], fora_pessoa(k, poli(H, 1))))

    def casa(t, Hpred, largo=False):
        m = np.full(cinza[0].shape, 255, np.uint8) if largo else poli(Hpred, 201)
        k, d = sift.detectAndCompute(cinza[t], fora_pessoa(t, m))
        melhor = (None, 0)
        if d is None or len(k) < 8:
            return melhor
        for Ha, ka, da in ancoras.values():
            if da is None:
                continue
            bons = [x for x, y in bf.knnMatch(da, d, k=2) if x.distance < 0.8 * y.distance]
            if len(bons) < 10:
                continue
            S, ok = cv2.findHomography(f32([ka[x.queryIdx].pt for x in bons]), f32([k[x.trainIdx].pt for x in bons]),
                                       cv2.USAC_MAGSAC, 2.0, maxIters=20000, confidence=0.9999)
            if S is not None and ok.sum() > melhor[1]:
                melhor = (S @ Ha, int(ok.sum()))
        return melhor

    def passa(Hs, inl):
        for ordem in (range(REF + 1, n), range(REF - 1, -1, -1)):
            for t in ordem:
                a = t - 1 if t > REF else t + 1
                Hpar = parede[t] @ np.linalg.inv(parede[a]) @ Hs[a]
                H, c = casa(t, Hpar)
                if H is None or c < 10:
                    H, c = casa(t, Hpar, largo=True)      # a previsão pode ter escorregado: procura no quadro todo
                if H is None or c < 10:
                    H, c = Hpar, -c
                Hs[t], inl[t] = H, c

    Hs, inl = [None] * n, np.zeros(n, int)
    Hs[REF] = np.eye(3)
    ancora(REF, np.eye(3))
    passa(Hs, inl)
    for k in (192, 240, 264):
        assert inl[k] > 12, (k, inl[k])
        ancora(k, Hs[k])
    passa(Hs, inl)
    # trechos em que a tela some atrás do Tauan: previsão pela parede vinda dos dois lados, misturada (sem salto na volta)
    t = 0
    while t < n:
        if inl[t] > 0 or t == REF:
            t += 1; continue
        a = t - 1
        b = t
        while b < n and inl[b] <= 0:
            b += 1
        if a >= 0 and b < n:
            ida = {a: Hs[a]}
            for u in range(a + 1, b):
                ida[u] = parede[u] @ np.linalg.inv(parede[u - 1]) @ ida[u - 1]
            volta = {b: Hs[b]}
            for u in range(b - 1, a, -1):
                volta[u] = parede[u] @ np.linalg.inv(parede[u + 1]) @ volta[u + 1]
            for u in range(a + 1, b):
                w = (u - a) / (b - a)
                c = (1 - w) * cv2.perspectiveTransform(MONITOR[None], ida[u])[0] + w * cv2.perspectiveTransform(MONITOR[None], volta[u])[0]
                Hs[u] = cv2.getPerspectiveTransform(MONITOR, c.astype(f32))
        t = b
    cantos = np.array([cv2.perspectiveTransform(MONITOR[None], H)[0] for H in Hs])
    suave = cantos.copy()
    PULO = 119
    for a_, b_ in ((0, PULO), (PULO, n)):
        for i in range(a_, b_):
            j0, j1 = max(a_, i - 3), min(b_, i + 4)
            w = np.array([1, 2, 3, 4, 3, 2, 1], float)[(j0 - i + 3):(j1 - i + 3)]
            suave[i] = (cantos[j0:j1] * w[:, None, None]).sum(0) / w.sum()
    np.savez(os.path.join(AQUI, 'monitor.npz'), cantos=suave, inl=inl)
    print('pela parede:', [t for t in range(n) if inl[t] <= 0 and t != REF], ' pontos min/mediana:', inl[inl > 0].min(), int(np.median(inl[inl > 0])))
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '1280x720', '-r', '24',
                          '-i', '-', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p',
                          os.path.join(AQUI, 'monitor_rastreio.mp4')], stdin=subprocess.PIPE)
    for t, f in enumerate(fs):
        g = f.copy()
        cv2.polylines(g, [(suave[t] * 4).round().astype(np.int32)], True, (0, 255, 255), 1, cv2.LINE_AA, 2)
        cv2.putText(g, f'{t} {inl[t]}', (10, 700), 0, 0.7, (0, 0, 255), 2)
        p.stdin.write(g.tobytes())
    p.stdin.close(); p.wait()


def placas_limpas(orig, cantos, RW=640, RH=360, raio=12):
    """tela original 'limpa' de cada quadro: mediana dos quadros vizinhos (+-raio) onde a pessoa não cobre, retificada"""
    Rr = f32([(0, 0), (RW, 0), (RW, RH), (0, RH)])
    Os, livres = [], []
    for t, f in enumerate(orig):
        M = cv2.getPerspectiveTransform(Rr, cantos[t])
        Os.append(cv2.warpPerspective(f, M, (RW, RH), flags=cv2.WARP_INVERSE_MAP | cv2.INTER_LINEAR))
        pe = cv2.dilate((pessoa(t) > 40).astype(np.uint8), np.ones((15, 15), np.uint8))
        dentro = cv2.warpPerspective(np.full(f.shape[:2], 255, np.uint8), M, (RW, RH), flags=cv2.WARP_INVERSE_MAP) > 250
        livres.append(dentro & (cv2.warpPerspective(pe, M, (RW, RH), flags=cv2.WARP_INVERSE_MAP | cv2.INTER_NEAREST) == 0))
    Os, livres = np.array(Os, np.float32), np.array(livres)
    placas, ok = [], []
    import warnings
    for t in range(len(orig)):
        pl = None
        for r in (raio, 3 * raio, 6 * raio):          # onde a mão fica parada, busca a tela livre mais longe
            a, b = max(0, t - r), min(len(orig), t + r + 1)
            x = np.where(livres[a:b, ..., None], Os[a:b], np.nan)
            with warnings.catch_warnings():
                warnings.simplefilter('ignore')
                m = np.nanmedian(x, axis=0)
            pl = m if pl is None else np.where(np.isnan(pl), m, pl)
            if not np.isnan(pl[..., 0]).any():
                break
        ok.append(~np.isnan(pl[..., 0]))
        placas.append(np.nan_to_num(pl))
    return placas, ok, Rr


def aplica():
    fs = le_video(ENTRADA)
    orig = le_video(ORIGINAL)
    cantos = np.load(os.path.join(AQUI, 'monitor.npz'))['cantos']
    D = ler(PAINEL).astype(np.float32)
    dh, dw = D.shape[:2]
    h, w = fs[0].shape[:2]
    # a tela dentro da moldura
    def tela(c):
        cx, cy = c.mean(0)
        return f32([(x + (cx - x) * MOLDURA * 2, y + (cy - y) * MOLDURA * 2 * 1.8) for x, y in c])
    Rd = f32([(0, 0), (dw, 0), (dw, dh), (0, dh)])
    # cor do painel como a câmera do vídeo via a tela original (quadro 10, sem a pessoa): média e contraste por canal
    M0 = cv2.getPerspectiveTransform(Rd, tela(cantos[REF]))
    W0 = cv2.warpPerspective(cv2.GaussianBlur(D, (0, 0), 1.5), M0, (w, h))
    m0 = cv2.warpPerspective(np.ones((dh, dw), np.float32), M0, (w, h)) > 0.99
    m0 &= pessoa(REF) < 40
    o0 = orig[REF].astype(np.float32)
    ma, sa = W0[m0].mean(0), W0[m0].std(0)
    mb, sb = o0[m0].mean(0), o0[m0].std(0)
    ganho = np.clip(sb / sa, 0.6, 1.2)
    desloc = mb - ma * ganho
    print('cor: ganho', ganho.round(2), 'desloc', desloc.round(1))
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{w}x{h}', '-r', '24',
                          '-i', '-', '-i', ENTRADA, '-map', '0:v', '-map', '1:a?', '-c:v', 'libx264', '-crf', '12',
                          '-preset', 'slow', '-pix_fmt', 'yuv420p', '-c:a', 'copy', SAIDA], stdin=subprocess.PIPE)
    cache = os.path.join(AQUI, 'placas_limpas.npz')
    if os.path.exists(cache) and os.path.getmtime(cache) > os.path.getmtime(os.path.join(AQUI, 'monitor.npz')):
        z = np.load(cache)
        placas, oks, Rr = list(z['placas'].astype(np.float32)), list(z['oks']), f32([(0, 0), (640, 0), (640, 360), (0, 360)])
    else:
        placas, oks, Rr = placas_limpas(orig, cantos)
        np.savez_compressed(cache, placas=np.array(placas).clip(0, 255).astype(np.uint8), oks=np.array(oks))
    rng = np.random.default_rng(11)
    for t, f in enumerate(fs):
        c = tela(cantos[t])
        M = cv2.getPerspectiveTransform(Rd, c)
        larg = (np.linalg.norm(c[1] - c[0]) + np.linalg.norm(c[2] - c[3])) / 2
        sig = 0.45 * dw / larg + 0.6 * dw / larg          # antisserrilhado + a maciez da câmera (~0,6 px no quadro)
        Wt = cv2.warpPerspective(cv2.GaussianBlur(D, (0, 0), sig), M, (w, h)) * ganho + desloc
        a = cv2.warpPerspective(np.ones((dh, dw), np.float32), M, (w, h))
        a = cv2.GaussianBlur(a, (0, 0), 0.6)
        # pessoa: o miolo vem do DeepLab; na borda, só é pessoa o que NÃO bate com a tela original limpa dos vizinhos
        pr = pessoa(t)
        miolo = cv2.erode((pr > 200).astype(np.uint8), np.ones((15, 15), np.uint8))
        faixa = cv2.dilate((pr > 40).astype(np.uint8), np.ones((15, 15), np.uint8)) & ~miolo.astype(bool)
        Mr = cv2.getPerspectiveTransform(Rr, cantos[t])
        Pw = cv2.warpPerspective(placas[t], Mr, (w, h))
        okw = cv2.warpPerspective(oks[t].astype(np.uint8), Mr, (w, h), flags=cv2.INTER_NEAREST) > 0
        la = cv2.cvtColor(cv2.GaussianBlur(orig[t], (0, 0), 1.0), cv2.COLOR_BGR2LAB).astype(np.float32)
        lb = cv2.cvtColor(cv2.GaussianBlur(Pw.clip(0, 255).astype(np.uint8), (0, 0), 1.0), cv2.COLOR_BGR2LAB).astype(np.float32)
        dif = np.sqrt(((la - lb) ** 2 * np.array([0.7, 1.5, 1.5])).sum(2))
        pe = miolo.astype(bool) | (faixa.astype(bool) & np.where(okw, dif > 18, pr > 110))
        pe = cv2.morphologyEx(pe.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        pe = cv2.morphologyEx(pe, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
        pe = cv2.GaussianBlur(pe.astype(np.float32), (0, 0), 0.8)
        a = a * (1 - pe)
        F = f.astype(np.float32)
        sel = a > 0.9
        ruido = F - cv2.GaussianBlur(F, (0, 0), 1.2)
        sd = float(np.std(ruido[sel])) if sel.sum() > 200 else 1.5
        Wt = Wt + rng.normal(0, min(sd, 4.0) * 0.7, (h, w)).astype(np.float32)[..., None]
        out = F * (1 - a[..., None]) + Wt * a[..., None]
        p.stdin.write(out.clip(0, 255).astype(np.uint8).tobytes())
    p.stdin.close(); p.wait()


if __name__ == '__main__':
    {'rastreia': rastreia, 'aplica': aplica}[sys.argv[1]]()
