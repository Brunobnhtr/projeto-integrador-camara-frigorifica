"""Máscara da pessoa (probabilidade 0-255) em cada quadro de um vídeo, com DeepLabV3 (torchvision, classe 'person').

Uso:   C:/Users/Bruno/.venvs/pitch_audio/Scripts/python.exe seg_pessoa.py <video.mp4> <pasta_saida>
Saída: <pasta_saida>/00000.png ... (cinza, mesmo tamanho do vídeo)
"""
import os, subprocess, sys
import numpy as np
import torch
from PIL import Image
from torchvision.models.segmentation import deeplabv3_resnet101, DeepLabV3_ResNet101_Weights

video, pasta = sys.argv[1], sys.argv[2]
os.makedirs(pasta, exist_ok=True)
pesos = DeepLabV3_ResNet101_Weights.COCO_WITH_VOC_LABELS_V1
modelo = deeplabv3_resnet101(weights=pesos).eval()
PESSOA = pesos.meta['categories'].index('person')
torch.set_num_threads(os.cpu_count())
W, H = 1280, 720
LW, LH = 1024, 576            # resolução de trabalho
p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', video, '-vf', f'scale={LW}:{LH}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                     stdout=subprocess.PIPE)
media = torch.tensor([0.485, 0.456, 0.406])[:, None, None]
desvio = torch.tensor([0.229, 0.224, 0.225])[:, None, None]
n = 0
with torch.inference_mode():
    while True:
        b = p.stdout.read(LW * LH * 3)
        if len(b) < LW * LH * 3:
            break
        x = torch.from_numpy(np.frombuffer(b, np.uint8).reshape(LH, LW, 3).copy()).permute(2, 0, 1).float() / 255
        x = ((x - media) / desvio)[None]
        prob = modelo(x)['out'].softmax(1)[0, PESSOA]
        prob = torch.nn.functional.interpolate(prob[None, None], (H, W), mode='bilinear', align_corners=False)[0, 0]
        Image.fromarray((prob.numpy() * 255).round().astype(np.uint8)).save(os.path.join(pasta, f'{n:05d}.png'))
        n += 1
        if n % 25 == 0:
            print(n, flush=True)
print('quadros:', n)
