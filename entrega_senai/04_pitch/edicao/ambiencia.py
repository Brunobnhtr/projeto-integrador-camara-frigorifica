"""Coloca a voz gravada "dentro" da cena, para não soar dublada.

Por que soa dublada: a voz tratada (videos/audio_tratado/) é seca e sem nenhum ruído de fundo (piso de -58 a -73 dB),
gravada com o celular perto da boca; o vídeo mostra um laboratório, que tem eco curto e um "ar" de sala (-47 a -52 dB
nas pausas do Veo). O ouvido percebe que a voz não pertence ao lugar.

O que este módulo faz com a voz real:
1. EQ de distância: tira o grave de "boca colada no microfone" (passa-altas 110 Hz) e amacia o agudo acima de ~7 kHz.
2. Sala: reverberação curta de laboratório (paredes duras, RT60 ~0,4 s), bem baixa (-15 dB), um pouco diferente em
   cada lado (estéreo), com primeiras reflexões a 7-25 ms.
3. Cama de ambiente por baixo: o som da própria cena. Nas falas, o "ar" das pausas do Veo (sem a voz dele), repetido
   o tempo todo; na proposta (sem ninguém falando no vídeo), o áudio do próprio vídeo, com os mesmos cortes e
   velocidades da imagem (o clique da porta, etc.).
4. Junta tudo, segura os picos e devolve no mesmo volume da voz original.
"""
import json, os, subprocess
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

SR = 48000
REVERB_DB = -15.0      # nível da sala em relação à voz
RT60 = 0.40            # tempo de reverberação (s)
AR_MIN_DB = -40.0      # pausa do Veo mais alta que isso tem algum barulho (não serve de "ar")


def le(path, ss=None, to=None, canais=1, sr=SR):
    cmd = ['ffmpeg', '-v', 'error']
    if ss is not None:
        cmd += ['-ss', f'{ss:.3f}']
    if to is not None:
        cmd += ['-to', f'{to:.3f}']
    cmd += ['-i', path, '-vn', '-ac', str(canais), '-ar', str(sr), '-f', 'f32le', '-']
    x = np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).astype(np.float64)
    return x.reshape(-1, canais) if canais > 1 else x


def rms_db(x):
    return 20 * np.log10(np.sqrt(np.mean(np.square(x))) + 1e-12)


def resposta_sala(seed):
    """Resposta ao impulso da sala (só o eco, sem o som direto), com energia 1."""
    rng = np.random.default_rng(seed)
    n = int(SR * RT60 * 1.4)
    t = np.arange(n) / SR
    cauda = rng.standard_normal(n) * np.exp(-6.91 * t / RT60)
    cauda[: int(0.012 * SR)] = 0                                  # a cauda começa depois das reflexões
    cauda = sosfilt(butter(1, 4500, 'low', fs=SR, output='sos'), cauda)   # parede absorve agudo
    for ms, g in [(7, .55), (11, -.4), (16, .35), (21, -.28), (25, .22)]:  # primeiras reflexões
        cauda[int(ms * SR / 1000) + rng.integers(0, 24)] += g * 3
    return cauda / np.sqrt(np.sum(cauda ** 2))


def trata_voz(v):
    """Voz mono seca -> estéreo "na sala"."""
    v = sosfilt(butter(2, 110, 'high', fs=SR, output='sos'), v)
    v = v - 0.30 * sosfilt(butter(1, 7000, 'high', fs=SR, output='sos'), v)
    g = 10 ** (REVERB_DB / 20)
    esq = v + g * fftconvolve(v, resposta_sala(1))[: len(v)]
    dir_ = v + g * fftconvolve(v, resposta_sala(2))[: len(v)]
    return np.stack([esq, dir_], 1)


def ar_das_pausas(video, transcricao, n):
    """Repete o 'ar' das pausas do vídeo do Veo (onde ele não fala) até n amostras. Estéreo."""
    d = json.load(open(transcricao, encoding='utf-8'))
    marcas = [0.0] + [t for w in d['palavras'] for t in (w[1], w[2])] + [d['duracao']]
    pedacos = []
    for a, b in zip(marcas[0::2], marcas[1::2]):
        a, b = a + 0.15, b - 0.15                      # longe das palavras (respiração, começo de sílaba)
        if b - a < 0.4:
            continue
        p = le(video, a, b, canais=2)
        if rms_db(p) < AR_MIN_DB:
            pedacos.append(p)
    if not pedacos:
        return np.zeros((n, 2))
    f = int(0.08 * SR)                                 # emenda com fade cruzado de 80 ms
    rampa = np.linspace(0, 1, f)[:, None]
    # cada pedaço entra normal e de trás para frente, alternando, para a repetição não ficar perceptível
    serie = [p for p in pedacos for p in (p, p[::-1])]
    cama, i = serie[0], 1
    while len(cama) < n + f:
        p = serie[i % len(serie)]
        cama = np.concatenate([cama[:-f], cama[-f:] * (1 - rampa) + p[:f] * rampa, p[f:]])
        i += 1
    return cama[:n]


def mixa(video_seco, saida, cama, cama_db=0.0):
    """Troca o áudio de video_seco (voz seca) pela voz tratada + cama de ambiente; vídeo copiado sem recodificar."""
    voz = le(video_seco)
    alvo = rms_db(voz)
    mix = trata_voz(voz)
    cama = cama[: len(mix)]
    if len(cama) < len(mix):
        cama = np.pad(cama, ((0, len(mix) - len(cama)), (0, 0)))
    mix = mix + cama * 10 ** (cama_db / 20)
    # mesmo volume da voz original: a voz mono tocada nos dois lados soma +3 dB, então desconta (fica em -16 LUFS)
    mix *= 10 ** ((alvo - 3.01 - rms_db(mix)) / 20)
    pico = np.max(np.abs(mix))
    if pico > 0.97:
        mix *= 0.97 / pico
    pcm = mix.astype('<f4').tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', video_seco, '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-',
                    '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', saida],
                   input=pcm, check=True)
