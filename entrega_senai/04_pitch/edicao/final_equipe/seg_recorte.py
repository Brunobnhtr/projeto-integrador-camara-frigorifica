"""Máscara da pessoa (DeepLabV3, 0-255) só num recorte do vídeo: rápido e com mais detalhe na cabeça.

Uso:  C:/Users/Bruno/.venvs/pitch_audio/Scripts/python.exe seg_recorte.py <video> <x> <y> <w> <h> <pasta_saida>
Saída: <pasta_saida>/00000.png ... (w x h)
"""
import os, subprocess, sys
import numpy as np
import torch
from PIL import Image
from torchvision.models.segmentation import deeplabv3_resnet101, DeepLabV3_ResNet101_Weights

video, x, y, w, h, pasta = sys.argv[1], *map(int, sys.argv[2:6]), sys.argv[6]
os.makedirs(pasta, exist_ok=True)
pesos = DeepLabV3_ResNet101_Weights.COCO_WITH_VOC_LABELS_V1
modelo = deeplabv3_resnet101(weights=pesos).eval()
PESSOA = pesos.meta['categories'].index('person')
torch.set_num_threads(os.cpu_count())
LADO = 520                                       # o recorte vai a ~520 px no lado maior para o modelo
esc = LADO / max(w, h)
lw, lh = int(round(w * esc)), int(round(h * esc))
p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', video, '-vf', f'crop={w}:{h}:{x}:{y},scale={lw}:{lh}:flags=lanczos',
                      '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
media = torch.tensor([0.485, 0.456, 0.406])[:, None, None]
desvio = torch.tensor([0.229, 0.224, 0.225])[:, None, None]
n = 0
with torch.inference_mode():
    while True:
        b = p.stdout.read(lw * lh * 3)
        if len(b) < lw * lh * 3:
            break
        t = torch.from_numpy(np.frombuffer(b, np.uint8).reshape(lh, lw, 3).copy()).permute(2, 0, 1).float() / 255
        prob = modelo(((t - media) / desvio)[None])['out'].softmax(1)[0, PESSOA]
        prob = torch.nn.functional.interpolate(prob[None, None], (h, w), mode='bilinear', align_corners=False)[0, 0]
        Image.fromarray((prob.numpy() * 255).round().astype(np.uint8)).save(os.path.join(pasta, f'{n:05d}.png'))
        n += 1
print('quadros:', n)
