"""Limpa as vozes do pitch com IA (DeepFilterNet 3) e refaz videos/audio_tratado/ SEM mudar nenhum tempo.

Por quê: o tratamento antigo (trata_audio.py) usava só filtros do ffmpeg (redução de ruído por FFT + portão). O chiado
da gravação continuava por baixo da voz e o compressor ainda o levantava: no 06_bruno_valor o ruído ficou em -38,7 dB
da voz, o mesmo do original. O DeepFilterNet 3 é uma rede treinada para separar fala de ruído (chiado, ar-condicionado,
sala): no mesmo arquivo o ruído cai para -63,7 dB da voz. (Testado também o Mel-Band RoFormer, o tipo de modelo de
sites como o vocalremover: ótimo para tirar música, mas não tira chiado: -40,9 dB.)

Como os tempos não mudam: a sincronia da boca (edicao/sincroniza.py) foi feita sobre os arquivos antigos, que são
pedaços aparados (e às vezes emendados) da gravação original. Aqui a gravação original inteira é limpa e, para cada
trecho de voz do arquivo antigo, acha-se o mesmo trecho na original (correlação do envelope e depois da onda); o
arquivo novo copia a original limpa nesses mesmos tempos. Depois, a mesma cadeia de antes MENOS os filtros de ruído:
corte de graves, EQ de voz, de-esser, compressor leve, -16 LUFS / pico -1,5 dBTP.

Fala REGRAVADA: não há tempo antigo a respeitar (a sincronia da boca é refeita). Em FONTES ela é marcada como nova;
o arquivo sai da gravação inteira, só com as pontas aparadas (0,25 s antes e 0,35 s depois da voz). Se a gravação já
vier limpa (ex.: o Bruno passou o áudio do Pedro por um separador de voz + melhoria, que até devolveu os agudos acima
de 8 kHz), marque ia=False: limpar de novo só estragaria. Depois: edicao/transcreve.py e edicao/sincroniza.py <nome>.
O tratado da gravação velha continua em audio_tratado_antigo/.

Precisa do ambiente C:/Users/Bruno/.venvs/pitch_audio (torch CPU + deepfilternet; ver limpa_voz_instalar.txt).
Uso:   C:/Users/Bruno/.venvs/pitch_audio/Scripts/python.exe limpa_voz.py [nome ...]   (sem nome: todos)
"""
import json, os, re, shutil, subprocess, sys
import numpy as np
import soundfile as sf
import torch
from df.enhance import enhance, init_df

AQUI = os.path.dirname(os.path.abspath(__file__))
TRATADO = os.path.join(AQUI, 'audio_tratado')
ANTIGO = os.path.join(AQUI, 'audio_tratado_antigo')
SR = 48000
# arquivo tratado -> (gravação original, é regravação?, passa pela IA?)
FONTES = {
    '01_bruno_introducao': ('audio bruno introducao (A25).m4a', False, True),
    '02_gilberson_problema': ('gilberson audio completo.wav', False, True),
    '03_pedro_proposta': ('audio do leo gravado pelo pedro.wav', False, True),
    # regravado em 03/12 com o texto certo ("limitador de temperatura", "direto no hardware, sem risco");
    # o Bruno já separou a voz e melhorou (48 kHz, agudos recriados, pausas a -62 dB): não passa pela IA de novo
    '04_pedro_como_funciona': ('../audio pedro novo/pedro_somente_voz_melhorado.mp3', True, False),
    # regravado em 03/12; o Bruno já separou a voz e melhorou (48 kHz, pausas a -80 dB): não passa pela IA de novo
    '05_tauan_resultados': ('../audio tauan novo/audio tauan melhorado.mp3', True, False),
    '06_bruno_valor': ('audio bruno fala completa.wav', False, True),
}
CADEIA = ['highpass=f=80:poles=2', 'equalizer=f=250:t=q:w=1.2:g=-2.5', 'equalizer=f=3200:t=q:w=1.0:g=2.5',
          'deesser=i=0.4', 'acompressor=threshold=-22dB:ratio=2.5:attack=8:release=120:makeup=1.5']


def le(f):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-map', '0:a:0', '-ac', '1', '-af', 'aresample=resampler=soxr',
                        '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, np.float32).astype(np.float64)


def envelope(x, hop=480):
    """energia em dB por 10 ms, só na faixa da voz (300-3400 Hz), sem a média (compara formas, não volumes)."""
    X = np.fft.rfft(x[: len(x) // hop * hop].reshape(-1, hop) * np.hanning(hop), axis=1)
    fr = np.fft.rfftfreq(hop, 1 / SR)
    e = 10 * np.log10((np.abs(X[:, (fr > 300) & (fr < 3400)]) ** 2).sum(1) + 1e-10)
    return np.maximum(e, e.max() - 45)


def mapa(antigo, original):
    """Para cada pedaço de 0,6 s com voz do arquivo antigo, o deslocamento (amostras) até a gravação original."""
    ea, eo = envelope(antigo), envelope(original)
    ea, eo = ea - ea.mean(), eo - eo.mean()
    J, P = 60, 30                                   # janela 0,6 s, passo 0,3 s (em quadros de 10 ms)
    voz = ea > np.percentile(ea, 60)
    var = np.convolve(eo ** 2, np.ones(J), 'valid') - np.convolve(eo, np.ones(J), 'valid') ** 2 / J
    norma = np.sqrt(np.maximum(var, 0))
    norma[norma < 1e-3 * norma.max()] = np.inf      # trecho chapado (silêncio): não serve de comparação
    pontos = []
    for i in range(0, len(ea) - J, P):
        if voz[i:i + J].mean() < 0.4:
            continue
        a = ea[i:i + J] - ea[i:i + J].mean()
        c = np.correlate(eo, a, 'valid')
        r = c / (norma * np.linalg.norm(a) + 1e-9)
        k = int(np.argmax(r))
        # refina na onda (±15 ms)
        s0, s1 = i * 480, (i + J) * 480
        o = (k - i) * 480
        seg = antigo[s0:s1]
        lo, hi = max(0, s0 + o - 720), min(len(original), s1 + o + 720)
        cc = np.correlate(original[lo:hi], seg, 'valid')
        o = lo + int(np.argmax(np.abs(cc))) - s0
        pontos.append((s0, s1, o, float(r[k])))
    return pontos


def trechos(pontos, n):
    """Agrupa os deslocamentos iguais (±3 ms) em trechos contínuos; a troca fica no meio da pausa entre eles."""
    bons = [p for p in pontos if p[3] > 0.8]
    grupos = []
    for s0, s1, o, _ in bons:
        if grupos and abs(np.median(grupos[-1]['o']) - o) <= 144:
            grupos[-1]['o'].append(o); grupos[-1]['fim'] = s1
        else:
            grupos.append({'ini': s0, 'fim': s1, 'o': [o]})
    grupos = [g for g in grupos if len(g['o']) >= 2 or len(bons) < 4]
    for g in grupos:
        g['o'] = int(np.median(g['o']))
    for a, b in zip(grupos, grupos[1:]):
        meio = (a['fim'] + b['ini']) // 2
        a['fim'], b['ini'] = meio, meio
    grupos[0]['ini'], grupos[-1]['fim'] = 0, n
    return grupos


def loudnorm(x, saida):
    filt = ','.join(CADEIA)
    ent = ['-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-']
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', *ent, '-af', filt + ',loudnorm=I=-16:TP=-1.5:LRA=7:print_format=json',
                        '-f', 'null', '-'], input=x.astype('<f4').tobytes(), capture_output=True)
    m = json.loads(re.findall(r'\{[^{}]*"input_i"[^{}]*\}', r.stderr.decode('utf-8', 'replace'))[-1])
    ln = (f"loudnorm=I=-16:TP=-1.5:LRA=7:measured_I={m['input_i']}:measured_TP={m['input_tp']}"
          f":measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *ent, '-af', f'{filt},{ln},aresample={SR}', '-c:a', 'pcm_s24le', saida],
                   input=x.astype('<f4').tobytes(), check=True)


def ruido_rel(x):
    w = SR // 20
    e = 20 * np.log10(np.sqrt(np.mean(x[: len(x) // w * w].reshape(-1, w) ** 2, 1)) + 1e-9)
    return np.percentile(e, 10) - np.percentile(e, 90)


def pontas(x):
    """início e fim da voz (como o trata_audio.py): 0,25 s antes e 0,35 s depois."""
    w = SR // 20
    e = 20 * np.log10(np.sqrt(np.mean(x[: len(x) // w * w].reshape(-1, w) ** 2, 1)) + 1e-9)
    ruido, voz = np.percentile(e, 10), np.percentile(e, 90)
    ativo = np.where(e > ruido + 0.35 * (voz - ruido))[0]
    return int(max(0, ativo[0] * w - 0.25 * SR)), int(min(len(x), (ativo[-1] + 1) * w + 0.35 * SR))


nomes = [n for n in sys.argv[1:] if not n.startswith('--')] or list(FONTES)
os.makedirs(ANTIGO, exist_ok=True)
modelo, estado, _ = init_df()
for nome in nomes:
    fonte, regravado, ia = FONTES[nome]
    alvo = os.path.join(TRATADO, nome + '.wav')
    velho = os.path.join(ANTIGO, nome + '.wav')
    if not os.path.exists(velho):
        shutil.copy2(alvo, velho)                    # guarda o antigo uma vez só (é a referência de tempo)
    original = le(os.path.join(AQUI, fonte))
    limpo = (enhance(modelo, estado, torch.from_numpy(original.astype(np.float32))[None])[0].numpy().astype(np.float64)
             if ia else original)
    if regravado:
        a, b = pontas(limpo)
        novo = limpo[a:b].copy()
        g = [{'o': a}]
    else:
        antigo = le(velho)
        g = trechos(mapa(antigo, original), len(antigo))
        novo = np.zeros(len(antigo))
        X = 480                                      # emenda com fade cruzado de 10 ms
        for k, t in enumerate(g):
            a, b = max(0, t['ini'] - X // 2), min(len(antigo), t['fim'] + X // 2)
            idx = np.arange(a, b) + t['o']
            ok = (idx >= 0) & (idx < len(limpo))
            pedaco = np.zeros(b - a); pedaco[ok] = limpo[idx[ok]]
            rampa = np.ones(b - a)
            if k > 0:
                rampa[:X] = np.linspace(0, 1, X)
            if k < len(g) - 1:
                rampa[-X:] = np.linspace(1, 0, X)
            novo[a:b] += pedaco * rampa
    # pontas macias, como antes
    novo[: int(0.08 * SR)] *= np.linspace(0, 1, int(0.08 * SR))
    novo[-int(0.15 * SR):] *= np.linspace(1, 0, int(0.15 * SR))
    loudnorm(novo, alvo)
    if regravado:
        print(f'{nome:24s} regravado: voz de {g[0]["o"] / SR:.2f} s, {len(novo) / SR:.2f} s · '
              f'ruído {ruido_rel(le(alvo)):.1f} dB da voz' + ('' if ia else ' (sem IA: já veio limpo)'))
        continue
    # confere: o novo tem que bater com o antigo no tempo (correlação do envelope com deslocamento zero)
    ea, en = envelope(antigo), envelope(le(alvo))
    lag = int(np.argmax(np.correlate(en - en.mean(), (ea - ea.mean())[50:-50], 'valid'))) - 50
    print(f'{nome:24s} {len(g)} trecho(s) {[round(t["o"] / SR, 3) for t in g]} s · desvio {lag * 10:+d} ms · '
          f'ruído {ruido_rel(antigo):.1f} -> {ruido_rel(le(alvo)):.1f} dB da voz')
