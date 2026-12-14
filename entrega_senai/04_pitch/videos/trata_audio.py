"""Trata as vozes do pitch antes do Higgsfield/CapCut.

Uso:  python trata_audio.py <entrada> <saida.wav> [--ini S] [--fim S] [--corta S-S ...] [--ruido leve|normal|forte]

1. mede o ruído de fundo do arquivo (janelas de 50 ms, percentil 10);
2. apara o silêncio das pontas (deixa 0,25 s antes e 0,35 s depois da voz);
3. cadeia ffmpeg: mono 48 kHz -> corte de graves (80 Hz) -> redução de ruído (FFT)
   -> portão suave (abaixa 12 dB nas pausas, ajustado ao ruído medido) -> EQ de voz
   (-2,5 dB em 250 Hz, +2,5 dB em 3,2 kHz) -> de-esser -> compressor 3:1
   -> loudness -16 LUFS, pico -1,5 dBTP (duas passadas de loudnorm).
"""
import argparse, json, re, subprocess, sys
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument('entrada'); ap.add_argument('saida')
ap.add_argument('--ini', type=float); ap.add_argument('--fim', type=float)
ap.add_argument('--corta', nargs='*', default=[], help='trechos a remover (s), ex.: 12.40-12.95')
ap.add_argument('--ruido', default='normal', choices=['leve', 'normal', 'forte'])
ap.add_argument('--sem-aparar', action='store_true', help='não apara as pontas (mantém a sincronia com o vídeo)')
a = ap.parse_args()
SR = 48000

def ff(args):
    return subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-y', *args],
                          capture_output=True, text=True, encoding='utf-8', errors='replace')

# --- 1. medir (sobre o áudio bruto, já com os cortes pedidos) ---
pre = []
if a.ini is not None or a.fim is not None:
    pre.append(f"atrim=start={a.ini or 0}" + (f":end={a.fim}" if a.fim else '') + ",asetpts=PTS-STARTPTS")
if a.corta:
    cond = '+'.join(f"between(t,{x.split('-')[0]},{x.split('-')[1]})" for x in a.corta)
    pre.append(f"aselect='not({cond})',asetpts=N/SR/TB")
pre += ['aformat=channel_layouts=mono', f'aresample={SR}:resampler=soxr', 'highpass=f=80:poles=2']
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', a.entrada, '-map', '0:a:0', '-af', ','.join(pre),
                      '-f', 'f32le', '-'], capture_output=True).stdout
x = np.frombuffer(raw, np.float32)
w = int(0.05 * SR)
env = 20 * np.log10(np.sqrt(np.mean(x[:len(x) // w * w].reshape(-1, w) ** 2, axis=1)) + 1e-9)
ruido = float(np.percentile(env, 10))
voz = float(np.percentile(env, 90))
lim = ruido + 0.35 * (voz - ruido)                    # limiar "tem voz"
ativo = np.where(env > lim)[0]
t0 = max(0.0, ativo[0] * 0.05 - 0.25)
t1 = min(len(x) / SR, (ativo[-1] + 1) * 0.05 + 0.35)
if a.sem_aparar:
    t0, t1 = 0.0, len(x) / SR

# --- 2/3. cadeia ---
nr = {'leve': 8, 'normal': 12, 'forte': 18}[a.ruido]
gate_thr = 10 ** ((ruido + 8) / 20)                   # portão 8 dB acima do ruído
f = pre + [
    f'atrim=start={t0:.3f}:end={t1:.3f},asetpts=PTS-STARTPTS',
    f'afftdn=nr={nr}:nf={max(-80, round(ruido))}:tn=1',
    f'agate=threshold={gate_thr:.5f}:range=0.25:ratio=2:attack=5:release=180:knee=4',
    'equalizer=f=250:t=q:w=1.2:g=-2.5',
    'equalizer=f=3200:t=q:w=1.0:g=2.5',
    'deesser=i=0.4',
    'acompressor=threshold=-22dB:ratio=3:attack=8:release=120:makeup=2',
    'afade=t=in:d=0.08', f'afade=t=out:st={t1 - t0 - 0.15:.3f}:d=0.15',
]
base = ','.join(f)
r = ff(['-i', a.entrada, '-map', '0:a:0', '-af', base + ',loudnorm=I=-16:TP=-1.5:LRA=7:print_format=json', '-f', 'null', '-'])
m = json.loads(re.findall(r'\{[^{}]*"input_i"[^{}]*\}', r.stderr)[-1])
ln = (f"loudnorm=I=-16:TP=-1.5:LRA=7:measured_I={m['input_i']}:measured_TP={m['input_tp']}"
      f":measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
r = ff(['-i', a.entrada, '-map', '0:a:0', '-af', base + ',' + ln + f',aresample={SR}', '-c:a', 'pcm_s24le', a.saida])
if r.returncode:
    sys.exit(r.stderr[-2000:])
print(f"ok  {a.saida}  voz {t0:.2f}-{t1:.2f} s · ruído {ruido:.0f} dB, voz {voz:.0f} dB · {float(m['input_i']):.1f} -> -16 LUFS")
