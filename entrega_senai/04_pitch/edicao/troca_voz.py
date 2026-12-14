"""Troca só a VOZ dos vídeos já sincronizados (sincronizados/<nome>.mp4) pela versão nova de videos/audio_tratado/,
sem refazer a sincronia da boca (a imagem é copiada como está).

Para quando a voz foi limpa de novo com os mesmos tempos (videos/limpa_voz.py). O ponto da voz usado em cada vídeo
é achado comparando o som do vídeo com a voz antiga (videos/audio_tratado_antigo/); a voz nova entra no mesmo ponto
e passa pela mesma ambiência (ar das pausas do Veo + sala), como no sincroniza.py.

Uso:   python troca_voz.py [bruno gilber pedro tauan]
"""
import os, subprocess, sys
import numpy as np
import ambiencia
from sincroniza import FALAS, OUT, PITCH, TR

ANTIGO = os.path.join(PITCH, 'videos', 'audio_tratado_antigo')
SR = 16000


def env(x, hop=160):
    e = 20 * np.log10(np.sqrt(np.mean(x[: len(x) // hop * hop].reshape(-1, hop) ** 2, 1)) + 1e-9)
    return np.maximum(e, e.max() - 50)


for nome in sys.argv[1:] or ['bruno', 'gilber', 'pedro', 'tauan']:
    video, tv, voz, _, _, _ = FALAS[nome]
    fv, fr = os.path.join(PITCH, video), os.path.join(PITCH, voz)
    saida = os.path.join(OUT, nome + '.mp4')
    atual = ambiencia.le(saida, sr=SR)
    velha = ambiencia.le(os.path.join(ANTIGO, os.path.basename(voz)), sr=SR)
    # onde o som do vídeo começa dentro da voz antiga (envelope, depois a onda)
    ea, ev = env(atual), env(velha)
    ea, ev = ea - ea.mean(), ev - ev.mean()
    k = int(np.argmax(np.correlate(ev, ea, 'valid')))
    lo, hi = max(0, k * 160 - 400), min(len(velha), k * 160 + len(atual) + 400)
    k = lo + int(np.argmax(np.correlate(velha[lo:hi], atual, 'valid')))
    r_ini = k / SR
    dur = float(subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=duration',
                                '-of', 'csv=p=0', saida], capture_output=True, text=True).stdout)
    seco = os.path.join(OUT, nome + '_seco.mp4')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', saida, '-i', fr, '-filter_complex',
                    f'[1:a]atrim=start={r_ini:.5f}:end={r_ini + dur:.5f},asetpts=PTS-STARTPTS,apad,atrim=end={dur:.4f}[a]',
                    '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', seco], check=True)
    cama = ambiencia.ar_das_pausas(fv, os.path.join(TR, tv + '.json'), int(dur * ambiencia.SR) + 4800)
    tmp = saida.replace('.mp4', '_novo.mp4')
    ambiencia.mixa(seco, tmp, cama)
    os.replace(tmp, saida); os.remove(seco)
    print(f'{nome:7s} voz a partir de {r_ini:.3f} s ({dur:.2f} s) -> {saida}')
