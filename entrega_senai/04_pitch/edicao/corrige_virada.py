"""Corrige os letreiros e a tela da tomada de transição após a fala do Gilberson.

Alinha as placas reais da referência do laboratório ao plano da tomada, mantém a
mudança de iluminação do vídeo e coloca o dashboard CT-650 na tela externa
quando ela acende.

Uso: py -3.12 corrige_virada.py
"""
import os
import subprocess

import cv2
import numpy as np


AQUI = os.path.dirname(os.path.abspath(__file__))
PITCH = os.path.dirname(AQUI)
VIDEO = os.path.join(PITCH, 'higgsfield', 'gerados', '3a_virada_luzes.mp4')
SAIDA = os.path.join(PITCH, 'higgsfield', 'gerados', '3a_virada_luzes_corrigida.mp4')
REFERENCIA = os.path.join(PITCH, 'higgsfield', 'referencias', 'LAB_REFERENCIA.png')
DASHBOARD = os.path.join(PITCH, 'higgsfield', 'referencias', 'DASHBOARD_TV.png')
W, H = 1280, 720
AREAS = [
    (226, 110, 590, 192),   # LABORATÓRIO DE ENSAIOS TÉRMICOS / Ensaios & Controle Tech
    (222, 193, 287, 238),   # placa azul: USO OBRIGATÓRIO DE EPI
    (297, 194, 359, 238),   # placa vermelha: PROIBIDO OPERAR SEM AUTORIZAÇÃO
    (228, 241, 274, 259),   # EXTINTOR
    (298, 241, 356, 287),   # ELETRICIDADE
    (784, 275, 899, 310),   # PAINEL DE CONTROLE
    (900, 275, 1000, 310),  # MEDIÇÃO DOS PRODUTOS
    (788, 312, 885, 365),   # telas da IHM do painel
    (1100, 134, 1170, 170), # SAÍDA
]


def ler(path, flag=cv2.IMREAD_COLOR):
    return cv2.imdecode(np.fromfile(path, np.uint8), flag)


def codificar(frames, fps):
    temp = os.path.join(AQUI, 'virada_corrigida_bruto.avi')
    writer = cv2.VideoWriter(temp, cv2.VideoWriter_fourcc(*'MJPG'), fps, (W, H))
    for frame in frames:
        writer.write(frame)
    writer.release()
    subprocess.run([
        'ffmpeg', '-v', 'error', '-y', '-i', temp,
        '-c:v', 'libx264', '-crf', '14', '-preset', 'slow',
        '-pix_fmt', 'yuv420p', '-movflags', '+faststart', SAIDA,
    ], check=True)
    os.remove(temp)


def ajustar_luz(ref, frame, livre):
    """Ajuste de cor por canal usando a borda ao redor da placa."""
    ids = livre.astype(bool)
    if ids.sum() < 200:
        return ref.astype(np.float32)
    ref_f = ref.astype(np.float32)
    alvo_f = frame.astype(np.float32)
    saida = ref_f.copy()
    for c in range(3):
        x = ref_f[..., c][ids]
        y = alvo_f[..., c][ids]
        A = np.stack([x, np.ones_like(x)], axis=1)
        ganho, offset = np.linalg.lstsq(A, y, rcond=None)[0]
        saida[..., c] = ref_f[..., c] * ganho + offset
    return saida.clip(0, 255)


def main():
    cap = cv2.VideoCapture(VIDEO)
    fps = cap.get(cv2.CAP_PROP_FPS) or 24.0
    frames = []
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        if frame.shape[1] != W or frame.shape[0] != H:
            frame = cv2.resize(frame, (W, H), interpolation=cv2.INTER_AREA)
        frames.append(frame)
    cap.release()
    if not frames:
        raise RuntimeError(f'Não foi possível abrir {VIDEO}')

    ref = cv2.resize(ler(REFERENCIA), (W, H), interpolation=cv2.INTER_AREA)
    ref_gray = cv2.cvtColor(ref, cv2.COLOR_BGR2GRAY)
    borda = np.zeros((H, W), np.uint8)
    borda[:155] = 255
    borda[:, :65] = 255
    borda[:, 1180:] = 255
    sift = cv2.SIFT_create(6000)
    kp_ref, desc_ref = sift.detectAndCompute(ref_gray, borda)
    matcher = cv2.BFMatcher()
    homografias = []
    for i in range(0, len(frames), 12):
        cinza = cv2.cvtColor(frames[i], cv2.COLOR_BGR2GRAY)
        kp, desc = sift.detectAndCompute(cinza, borda)
        if desc is None:
            continue
        pares = [a for a, b in matcher.knnMatch(desc_ref, desc, k=2) if a.distance < 0.75 * b.distance]
        if len(pares) < 12:
            continue
        Hm, _ = cv2.findHomography(
            np.float32([kp_ref[a.queryIdx].pt for a in pares]),
            np.float32([kp[a.trainIdx].pt for a in pares]),
            cv2.USAC_MAGSAC, 2.0,
        )
        if Hm is not None and abs(Hm[2, 2]) > 1e-8:
            homografias.append(Hm / Hm[2, 2])
    if not homografias:
        raise RuntimeError('Não consegui alinhar a referência do laboratório ao vídeo.')

    Href = np.median(homografias, axis=0)
    ref_warp = cv2.warpPerspective(ref, Href, (W, H), flags=cv2.INTER_CUBIC)
    ref_warp = cv2.GaussianBlur(ref_warp, (0, 0), 0.7)
    mediana = np.median(np.asarray(frames[::4], dtype=np.float32), axis=0).astype(np.uint8)

    patches = []
    for x0, y0, x1, y1 in AREAS:
        margem = 14
        X0, Y0 = max(0, x0 - margem), max(0, y0 - margem)
        X1, Y1 = min(W, x1 + margem), min(H, y1 + margem)
        a = cv2.cvtColor(ref_warp[Y0:Y1, X0:X1], cv2.COLOR_BGR2GRAY).astype(np.float32)
        b = cv2.cvtColor(mediana[Y0:Y1, X0:X1], cv2.COLOR_BGR2GRAY).astype(np.float32)
        janela = cv2.createHanningWindow(a.shape[::-1], cv2.CV_32F)
        (dx, dy), resp = cv2.phaseCorrelate(a, b, janela)
        if resp < 0.15 or abs(dx) > 6 or abs(dy) > 6:
            dx = dy = 0.0
        T = np.float32([[1, 0, dx], [0, 1, dy]])
        patch_ref = cv2.warpAffine(ref_warp[Y0:Y1, X0:X1], T, (X1 - X0, Y1 - Y0),
                                   flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
        alpha = np.zeros((Y1 - Y0, X1 - X0), np.float32)
        alpha[y0 - Y0:y1 - Y0, x0 - X0:x1 - X0] = 1.0
        alpha = cv2.GaussianBlur(alpha, (0, 0), 2.5)
        anel = (cv2.dilate((alpha > 0.02).astype(np.uint8), np.ones((15, 15), np.uint8)) > 0) & (alpha < 0.02)
        patches.append((X0, Y0, X1, Y1, patch_ref, alpha, anel))
        print(f'área {(x0, y0, x1, y1)}: desloc ({dx:+.2f}, {dy:+.2f}), resposta {resp:.2f}')

    # A tela do monitor é um plano quase frontal e fica parada durante toda a tomada.
    dashboard = ler(DASHBOARD)
    canto_dashboard = np.float32([[0, 0], [dashboard.shape[1] - 1, 0],
                                  [dashboard.shape[1] - 1, dashboard.shape[0] - 1],
                                  [0, dashboard.shape[0] - 1]])
    canto_tela = np.float32([[195, 304], [421, 305], [419, 411], [196, 411]])
    Htela = cv2.getPerspectiveTransform(canto_dashboard, canto_tela)
    dashboard = cv2.warpPerspective(dashboard, Htela, (W, H), flags=cv2.INTER_AREA)
    mascara_tela = cv2.warpPerspective(np.full(dashboard.shape[:2], 255, np.uint8), Htela, (W, H))
    mascara_tela = cv2.GaussianBlur(mascara_tela.astype(np.float32) / 255, (0, 0), 0.8)
    dashboard = cv2.GaussianBlur(dashboard, (0, 0), 0.35)

    saida = []
    for i, frame in enumerate(frames):
        out = frame.astype(np.float32)
        for X0, Y0, X1, Y1, patch_ref, alpha, anel in patches:
            alvo = frame[Y0:Y1, X0:X1]
            iluminado = ajustar_luz(patch_ref, alvo, anel)
            out[Y0:Y1, X0:X1] = (out[Y0:Y1, X0:X1] * (1 - alpha[..., None])
                                  + iluminado * alpha[..., None])

        t = i / fps
        tela_ligada = np.clip((t - 2.75) / 0.45, 0, 1)
        if tela_ligada > 0:
            alfa = (mascara_tela * tela_ligada)[..., None]
            out = out * (1 - alfa) + dashboard.astype(np.float32) * alfa
        saida.append(out.clip(0, 255).astype(np.uint8))

    codificar(saida, fps)
    print(f'ok: {SAIDA}')


if __name__ == '__main__':
    main()
