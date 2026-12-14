"""Coloca o membro central à frente dos vizinhos no take final.

Usa os pixels do vídeo antes das substituições laterais e a máscara de pessoas
já calculada para a versão final. O limite variável mantém a máscara no corpo
central onde os ombros e braços encostam nos integrantes ao lado.
"""
import os
import subprocess

import cv2
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
ENTRADA = os.path.join(AQUI, "gemini_rostos_placas.mp4")
FONTE = os.path.join(AQUI, "gemini_rostos_720.mp4")
SAIDA = os.path.join(AQUI, "gemini_rostos_centro_frente.mp4")
MASCARAS = os.path.join(AQUI, "pessoa_gm3")
W, H, FPS = 1280, 720, 24

# Perfil do limite direito da silhueta central no enquadramento 1280 x 720.
# O centro desloca alguns pixels ao falar; a posição é ajustada pela cabeça.
PERFIL = np.float32([
    (0, 760), (270, 760), (290, 735), (300, 733), (320, 735),
    (340, 744), (360, 753), (380, 754), (400, 753), (420, 736),
    (440, 734), (460, 734), (480, 730), (540, 730), (720, 730),
])


def le_frames(caminho):
    cap = cv2.VideoCapture(caminho)
    frames = []
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        if frame.shape[1] != W or frame.shape[0] != H:
            frame = cv2.resize(frame, (W, H), interpolation=cv2.INTER_AREA)
        frames.append(frame)
    cap.release()
    return frames


def aplica():
    base = le_frames(ENTRADA)
    fonte = le_frames(FONTE)
    assert len(base) == len(fonte), (len(base), len(fonte))
    assert len(base) == 144, len(base)

    proc = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24",
         "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-i", ENTRADA,
         "-map", "0:v", "-map", "1:a?", "-c:v", "libx264", "-crf", "14",
         "-preset", "slow", "-pix_fmt", "yuv420p", "-c:a", "copy", SAIDA],
        stdin=subprocess.PIPE,
    )

    yy, xx = np.indices((H, W))
    perfil = np.interp(np.arange(H), PERFIL[:, 0], PERFIL[:, 1]).astype(np.float32)
    perfil = cv2.GaussianBlur(perfil.reshape(-1, 1), (0, 0), 3).ravel()

    for k, (fundo, central) in enumerate(zip(base, fonte)):
        path = os.path.join(MASCARAS, f"{k:05d}.png")
        mask = cv2.imdecode(np.fromfile(path, np.uint8), cv2.IMREAD_GRAYSCALE)

        cabeca = (mask[175:270, 585:700] > 150)
        dx = float(np.median(np.nonzero(cabeca)[1]) + 585 - 640) if cabeca.any() else 0.0
        limite = np.clip(perfil + dx, 0, W - 1)
        roi = (xx >= 540 + dx) & (xx <= limite[:, None])
        silhueta = ((mask > 120) & roi).astype(np.uint8)
        alpha = cv2.GaussianBlur(silhueta.astype(np.float32), (0, 0), 0.8)

        out = fundo.astype(np.float32) * (1 - alpha[..., None]) + central.astype(np.float32) * alpha[..., None]
        proc.stdin.write(out.clip(0, 255).astype(np.uint8).tobytes())

    proc.stdin.close()
    if proc.wait() != 0:
        raise RuntimeError("ffmpeg falhou ao renderizar o take final")
    print("ok", SAIDA)


if __name__ == "__main__":
    aplica()
