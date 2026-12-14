"""Recorta a pessoa (alfa 0-255) de cada foto com DeepLabV3 (classe 'person'), em resolução cheia.
Uso: C:/Users/Bruno/.venvs/pitch_audio/Scripts/python.exe recorta.py <entrada> <saida_rgba.png>"""
import sys
import numpy as np
import torch
from PIL import Image
from torchvision.models.segmentation import deeplabv3_resnet101, DeepLabV3_ResNet101_Weights

pesos = DeepLabV3_ResNet101_Weights.COCO_WITH_VOC_LABELS_V1
modelo = deeplabv3_resnet101(weights=pesos).eval()
PESSOA = pesos.meta['categories'].index('person')
for ent, sai in zip(sys.argv[1::2], sys.argv[2::2]):
    im = Image.open(ent).convert('RGB')
    w, h = im.size
    esc = 1024 / max(w, h)
    x = torch.from_numpy(np.array(im.resize((int(w * esc), int(h * esc)), Image.BICUBIC))).permute(2, 0, 1).float() / 255
    x = ((x - torch.tensor([0.485, 0.456, 0.406])[:, None, None]) / torch.tensor([0.229, 0.224, 0.225])[:, None, None])[None]
    with torch.inference_mode():
        p = modelo(x)['out'].softmax(1)[0, PESSOA]
        p = torch.nn.functional.interpolate(p[None, None], (h, w), mode='bilinear', align_corners=False)[0, 0].numpy()
    rgba = np.dstack([np.array(im), (p * 255).round().astype(np.uint8)])
    Image.fromarray(rgba, 'RGBA').save(sai)
    print(sai, w, h)
