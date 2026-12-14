"""Linha de luz azul que atravessa a tela e troca uma imagem pela outra (o efeito do vídeo do Flow), sem corte seco.

varre(nova, antiga, u): u de 0 a 1 é o avanço da linha (já suavizado aqui); à esquerda da linha fica a imagem nova,
à direita a antiga. Usado em transicao_gemeo.py (holograma -> gêmeo, parte do Leo) e cobre_gemeo.py (Bruno e Pedro -> gêmeo).
"""
import subprocess
import numpy as np

W, H, FPS = 1280, 720, 24
CIANO = np.array([90, 220, 255], np.float32)
_x = np.arange(W, dtype=np.float32)[None, :, None]


def quadros(f):
    """Todos os quadros de um vídeo 1280x720 como array (n, H, W, 3) uint8."""
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-vf', f'scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                       capture_output=True, check=True).stdout
    return np.frombuffer(p, np.uint8).reshape(-1, H, W, 3)


def codificador(saida, audio_de=None):
    """Processo do ffmpeg que recebe quadros rgb24 no stdin; com audio_de, copia o áudio desse vídeo."""
    cmd = ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-']
    if audio_de:
        cmd += ['-i', audio_de, '-map', '0:v', '-map', '1:a', '-c:a', 'copy']
    cmd += ['-c:v', 'libx264', '-crf', '16', '-preset', 'slow', '-pix_fmt', 'yuv420p', saida]
    return subprocess.Popen(cmd, stdin=subprocess.PIPE)


def avanco(t, ini, fim):
    """0 antes de ini, 1 depois de fim, curva macia no meio."""
    u = float(np.clip((t - ini) / (fim - ini), 0, 1))
    return u * u * (3 - 2 * u)


def varre(nova, antiga, u):
    if u <= 0:
        return antiga
    if u >= 1:
        return nova
    L = -0.04 * W + u * 1.08 * W                               # a linha entra e sai fora da tela
    a, b = nova.astype(np.float32), antiga.astype(np.float32)
    m = np.clip((L - _x) / 5 + 0.5, 0, 1)
    q = a * m + b * (1 - m)
    d = _x - L
    brilho = 0.55 * np.exp(-(d / 26) ** 2) + 0.9 * np.exp(-(d / 3.5) ** 2)       # halo + núcleo
    rastro = 0.18 * np.exp(-np.maximum(-d, 0) / 70) * (d < 0)                  # resto de luz na imagem nova
    q = q + (brilho + rastro) * CIANO + 0.6 * np.exp(-(d / 2.2) ** 2) * 255     # núcleo quase branco
    return np.clip(q, 0, 255).astype(np.uint8)
