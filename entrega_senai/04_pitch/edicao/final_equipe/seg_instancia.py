"""Máscara de UMA pessoa (Mask R-CNN, separa pessoas encostadas) num recorte do vídeo: a que cobre o ponto (px, py)
do recorte. A DeepLab (seg_recorte.py) vê "pessoa" mas junta dois braços que se tocam numa mancha só; esta diz de quem
é cada pedaço. Usada junto com a DeepLab (que tem a borda mais fina) no cola_pessoa.py.

Uso:  C:/Users/Bruno/.venvs/pitch_audio/Scripts/python.exe seg_instancia.py <video> <x> <y> <w> <h> <px> <py> <pasta_saida>
Saída: <pasta_saida>/00000.png ... (w x h, 0-255)
"""
import os, subprocess, sys
import numpy as np
import torch
from PIL import Image
from torchvision.models.detection import maskrcnn_resnet50_fpn_v2, MaskRCNN_ResNet50_FPN_V2_Weights

video, x, y, w, h, px, py, pasta = sys.argv[1], *map(int, sys.argv[2:8]), sys.argv[8]
os.makedirs(pasta, exist_ok=True)
modelo = maskrcnn_resnet50_fpn_v2(weights=MaskRCNN_ResNet50_FPN_V2_Weights.COCO_V1).eval()
torch.set_num_threads(os.cpu_count())
p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', video, '-vf', f'crop={w}:{h}:{x}:{y}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                     stdout=subprocess.PIPE)
n = 0
anterior = None
with torch.inference_mode():
    while True:
        b = p.stdout.read(w * h * 3)
        if len(b) < w * h * 3:
            break
        img = torch.from_numpy(np.frombuffer(b, np.uint8).reshape(h, w, 3).copy()).permute(2, 0, 1).float() / 255
        r = modelo([img])[0]
        ok = (r['labels'] == 1) & (r['scores'] > 0.5)
        ms = r['masks'][ok, 0].numpy()
        if len(ms):
            # a pessoa do ponto (px, py); se nenhuma o cobre, a que mais se parece com a do quadro anterior
            k = int(np.argmax(ms[:, py, px]))
            if ms[k, py, px] < 0.5 and anterior is not None:
                k = int(np.argmax([(np.minimum(m, anterior)).sum() / (np.maximum(m, anterior).sum() + 1) for m in ms]))
            m = ms[k]
        else:
            m = anterior if anterior is not None else np.zeros((h, w), np.float32)
        anterior = m
        Image.fromarray((m * 255).clip(0, 255).astype(np.uint8)).save(os.path.join(pasta, f'{n:05d}.png'))
        n += 1
print('quadros:', n)
