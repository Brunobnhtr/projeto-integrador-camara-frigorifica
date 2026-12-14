"""Limpa (DeepFilterNet 3) as vozes do fechamento gravado no SENAI: o "Somos a equipe..." do Bruno e os quatro
"Obrigado!". Mesmo tratamento das falas (limpa_voz.py): IA tira o chiado, depois corte de graves, EQ de voz, de-esser,
compressor leve e -16 LUFS. O tempo não muda (o arquivo sai com a mesma duração do vídeo, para ficar em sincronia).

Uso:   C:/Users/Bruno/.venvs/pitch_audio/Scripts/python.exe limpa_fechamento.py
Saída: audio_tratado/07a_bruno_somos_a_equipe.wav, 07b_bruno_obrigado.wav, 07c_..., 07d_..., 07e_...
"""
import json, os, re, subprocess
import numpy as np
import torch
from df.enhance import enhance, init_df

AQUI = os.path.dirname(os.path.abspath(__file__))
SR = 48000
CLIPES = ['07a_bruno_somos_a_equipe', '07b_bruno_obrigado', '07c_gilberson_obrigado', '07d_pedro_obrigado',
          '07e_tauan_obrigado']
CADEIA = ['highpass=f=80:poles=2', 'equalizer=f=250:t=q:w=1.2:g=-2.5', 'equalizer=f=3200:t=q:w=1.0:g=2.5',
          'deesser=i=0.4', 'acompressor=threshold=-22dB:ratio=2.5:attack=8:release=120:makeup=1.5']


def le(f):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-map', '0:a:0', '-ac', '1', '-af', 'aresample=resampler=soxr',
                        '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, np.float32).copy()


def grava(x, saida):
    ent = ['-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-']
    filt = ','.join(CADEIA)
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', *ent, '-af', filt + ',loudnorm=I=-16:TP=-1.5:LRA=7:print_format=json',
                        '-f', 'null', '-'], input=x.astype('<f4').tobytes(), capture_output=True)
    m = json.loads(re.findall(r'\{[^{}]*"input_i"[^{}]*\}', r.stderr.decode('utf-8', 'replace'))[-1])
    ln = (f"loudnorm=I=-16:TP=-1.5:LRA=7:measured_I={m['input_i']}:measured_TP={m['input_tp']}"
          f":measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *ent, '-af', f'{filt},{ln},aresample={SR}', '-c:a', 'pcm_s24le', saida],
                   input=x.astype('<f4').tobytes(), check=True)


modelo, estado, _ = init_df()
for nome in CLIPES:
    x = le(os.path.join(AQUI, 'videos_tratados', nome + '.mp4'))
    limpo = enhance(modelo, estado, torch.from_numpy(x)[None])[0].numpy()
    grava(limpo, os.path.join(AQUI, 'audio_tratado', nome + '.wav'))
    print(nome, f'{len(limpo) / SR:.2f} s')
