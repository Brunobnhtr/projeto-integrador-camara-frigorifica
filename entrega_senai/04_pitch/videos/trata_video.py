"""Prepara os takes gravados no SENAI para o Higgsfield (Motion Control) e o CapCut.

Para cada take: corta no trecho falado, estabiliza (deshake), converte para
1080p 30 fps H.264 e troca o áudio da câmera pelo áudio do microfone tratado, sincronizado
(offset medido por correlação do envelope: 0,85 a 0,93).

Uso:  python trata_video.py            (todos)    |    python trata_video.py gilberson
Saída: videos_tratados/
"""
import os, subprocess, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(AQUI, 'videos_tratados')
os.makedirs(OUT, exist_ok=True)

# nome, vídeo, áudio do microfone (None = usa o da câmera), offset (s em que o wav começa no vídeo),
# início e fim do trecho no vídeo (s)
TAKES = [
    ('02_gilberson_problema', 'fala gilberson completa.mp4', 'gilberson audio completo.wav', 3.43, 3.5, 21.5),
    ('04_pedro_como_funciona', 'Fala pedro completa.mp4', 'audio pedro completo.wav', -1.90, 0.4, 27.2),
    ('05_tauan_resultados', 'Fala thauan completa.mp4', 'audio tauan.wav', 0.93, 1.0, 13.4),
    ('06_bruno_valor', 'fala bruno completa.mp4', 'audio bruno fala completa.wav', -1.48, 0.0, 16.8),
    ('07a_bruno_somos_a_equipe', 'fechamento bruno.mp4', None, 0, 0.0, None),
    ('07b_bruno_obrigado', 'bruno obrigado.mp4', None, 0, 0.0, None),
    ('07c_gilberson_obrigado', 'gilberson obrigado.mp4', None, 0, 0.0, None),
    ('07d_pedro_obrigado', 'pedro obrigado.mp4', None, 0, 0.0, None),
    ('07e_tauan_obrigado', 'tauan obrigado.mp4', None, 0, 0.0, None),
]

def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8', errors='replace', cwd=AQUI)
    if r.returncode:
        sys.exit(f"falhou: {' '.join(cmd)[:200]}\n{r.stderr[-1500:]}")
    return r

def dur(f):
    return float(run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).stdout)

filtro = sys.argv[1].lower() if len(sys.argv) > 1 else ''
for nome, vid, wav, off, vs, ve in TAKES:
    if filtro and filtro not in nome:
        continue
    ve = ve or dur(os.path.join(AQUI, vid))
    tmp_a = os.path.join(OUT, f'_{nome}.wav')
    # áudio
    if wav:
        run([sys.executable, 'trata_audio.py', wav, tmp_a, '--ini', f'{vs - off:.3f}', '--fim', f'{ve - off:.3f}', '--sem-aparar'])
    else:
        run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{vs}', '-to', f'{ve}', '-i', vid, '-vn', '-c:a', 'pcm_s16le', f'{tmp_a}.cam.wav'])
        run([sys.executable, 'trata_audio.py', f'{tmp_a}.cam.wav', tmp_a, '--ruido', 'forte', '--sem-aparar'])
        os.remove(f'{tmp_a}.cam.wav')
    # vídeo: estabiliza + 1080p30 + áudio tratado
    corte = ['-ss', f'{vs}', '-to', f'{ve}', '-i', vid]
    # deshake (o vid.stab deste ffmpeg corrompia quadros em blocos nos vídeos HEVC 60 fps do celular)
    vf = ('fps=30,deshake=rx=32:ry=32:edge=mirror,crop=iw*0.96:ih*0.96,'
          'unsharp=5:5:0.4,scale=1920:1080:flags=lanczos,format=yuv420p')
    saida = os.path.join(OUT, f'{nome}.mp4')
    run(['ffmpeg', '-v', 'error', '-y', *corte, '-i', tmp_a, '-map', '0:v:0', '-map', '1:a:0', '-vf', vf,
         '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-c:a', 'aac', '-b:a', '256k', '-shortest',
         '-movflags', '+faststart', saida])
    os.remove(tmp_a)
    print(f'ok  {nome}.mp4  ({ve - vs:.1f} s)', flush=True)
