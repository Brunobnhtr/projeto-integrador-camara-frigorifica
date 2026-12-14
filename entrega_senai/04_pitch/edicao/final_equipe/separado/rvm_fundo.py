"""Remove o fundo de um vídeo com o RVM (Robust Video Matting, rvm_mobilenetv3_fp32.torchscript).

Saída: <saida>_fgr.mp4 (as cores da pessoa, já sem o fundo antigo misturado na borda) e <saida>_pha.mp4 (a
transparência, 0-255 em cinza). O RVM é recorrente: usa os quadros anteriores, e a borda não treme.

Uso:  C:/Users/Bruno/.venvs/pitch_audio/Scripts/python.exe rvm_fundo.py <video> <saida> [downsample]
"""
import subprocess, sys
import numpy as np
import torch

MODELO = r'C:/Users/Bruno/.modelos/rvm/rvm_mobilenetv3_fp32.torchscript'
video, saida = sys.argv[1], sys.argv[2]
ds = float(sys.argv[3]) if len(sys.argv) > 3 else 0.375
W, H = map(int, subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height',
                                '-of', 'csv=p=0', video], capture_output=True, text=True).stdout.strip().split(','))
torch.set_num_threads(torch.get_num_threads())
modelo = torch.jit.load(MODELO).eval()
le = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', video, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
enc = lambda nome, fmt: subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', fmt, '-s', f'{W}x{H}',
                                          '-r', '24', '-i', '-', '-c:v', 'libx264', '-crf', '10', '-preset', 'medium',
                                          '-pix_fmt', 'yuv444p', nome], stdin=subprocess.PIPE)
ef, ea = enc(saida + '_fgr.mp4', 'rgb24'), enc(saida + '_pha.mp4', 'gray')
rec, n = [None] * 4, 0
with torch.no_grad():
    while True:
        b = le.stdout.read(W * H * 3)
        if len(b) < W * H * 3:
            break
        src = torch.from_numpy(np.frombuffer(b, np.uint8).reshape(H, W, 3).copy()).permute(2, 0, 1)[None].float() / 255
        fgr, pha, *rec = modelo(src, *rec, ds)
        ef.stdin.write((fgr[0].permute(1, 2, 0).clamp(0, 1).numpy() * 255 + 0.5).astype(np.uint8).tobytes())
        ea.stdin.write((pha[0, 0].clamp(0, 1).numpy() * 255 + 0.5).astype(np.uint8).tobytes())
        n += 1
for p in (ef, ea):
    p.stdin.close(); p.wait()
print('quadros:', n)
