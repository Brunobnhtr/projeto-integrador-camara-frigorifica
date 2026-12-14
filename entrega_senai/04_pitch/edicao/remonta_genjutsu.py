"""Prepara a troca de rosto (Higgsfield Genjutsu Lite) sobre o vídeo ORIGINAL do Flow e devolve o resultado para a
linha do tempo do Flow, para a sincronia com a voz real (sincroniza.py --video) ser aplicada depois, por cima.

Por quê: a IA copia a boca melhor de um movimento contínuo; o vídeo já sincronizado tem cortes, quadros segurados e
velocidades trocadas. Então ela recebe o Flow só sem as pausas longas que a sincronia corta de qualquer jeito (economiza
crédito), e o resultado volta para os tempos do Flow (as partes tiradas viram quadro parado, que não é usado) com o
áudio do Veo, que é o que o sincroniza.py usa para casar com a voz real: os cortes e velocidades saem iguais.

Uso:   python remonta_genjutsu.py entrada <nome>              -> higgsfield/<nome>/<nome>_flow_entrada.mp4 (vai pro Higgsfield)
       python remonta_genjutsu.py volta <nome> <resultado.mp4> -> higgsfield/<nome>/<nome>_genjutsu_linha_flow.mp4
       depois: py -3.12 sincroniza.py <nome> --video higgsfield/<nome>/<nome>_genjutsu_linha_flow.mp4
"""
import os, subprocess, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
PITCH = os.path.dirname(AQUI)
# nome: (vídeo do Flow, pedaços mandados para a IA (s do Flow)); a margem cobre as fusões e trechos de 0,1 s da sincronia
PEDACOS = {
    'gilber': ('video gemini/gilber.mp4', [(0.30, 12.70), (16.20, None)]),   # tira a pausa do Veo de 12,4-16,4 s
    'pedro': ('video gemini/pedro.mp4', [(1.20, 20.00)]),                     # depois de ~19 s é o gêmeo (cobre_gemeo.py)
    'tauan': ('video gemini/tauan.mp4', [(0.00, 4.80), (5.65, 13.75)]),       # tira a pausa do Veo de 4,8-5,65 s
}


def dur(f):
    return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f],
                                capture_output=True, text=True).stdout)


modo, nome = sys.argv[1], sys.argv[2]
flow_rel, pedacos = PEDACOS[nome]
flow = os.path.join(PITCH, flow_rel)
total = dur(flow)
pedacos = [(a, b if b is not None else total) for a, b in pedacos]
pasta = os.path.join(AQUI, 'higgsfield', nome)
os.makedirs(pasta, exist_ok=True)

if modo == 'entrada':
    f, rot = [], ''
    for k, (a, b) in enumerate(pedacos):
        f += [f'[0:v]trim=start={a}:end={b},setpts=PTS-STARTPTS[v{k}]', f'[0:a]atrim=start={a}:end={b},asetpts=PTS-STARTPTS[a{k}]']
        rot += f'[v{k}][a{k}]'
    f.append(rot + f'concat=n={len(pedacos)}:v=1:a=1[v][a]')
    saida = os.path.join(pasta, f'{nome}_flow_entrada.mp4')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', flow, '-filter_complex', ';'.join(f), '-map', '[v]', '-map', '[a]',
                    '-r', '24', '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', '-pix_fmt', 'yuv420p',
                    '-c:a', 'aac', '-b:a', '192k', saida], check=True)
    print('ok', saida, f'{dur(saida):.2f} s')
else:
    res = sys.argv[3]
    # cada pedaço do resultado volta para o seu lugar no Flow; antes, entre e depois: o quadro vizinho parado
    f, rot, t_res, t_flow = [], '', 0.0, 0.0
    for k, (a, b) in enumerate(pedacos):
        antes = a - t_flow                      # buraco no Flow antes deste pedaço (s)
        f.append(f'[0:v]trim=start={t_res:.4f}:end={t_res + (b - a):.4f},setpts=PTS-STARTPTS,fps=24,scale=1280:720,setsar=1,'
                 f'tpad=start_mode=clone:start_duration={antes:.4f}[v{k}]')
        rot += f'[v{k}]'
        t_res += b - a
        t_flow = b
    f.append(rot + f'concat=n={len(pedacos)}:v=1:a=0,tpad=stop_mode=clone:stop_duration={total - t_flow + 0.5:.3f},'
             f'trim=duration={total:.4f}[v]')
    saida = os.path.join(pasta, f'{nome}_genjutsu_linha_flow.mp4')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', res, '-i', flow, '-filter_complex', ';'.join(f),
                    '-map', '[v]', '-map', '1:a', '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', '-pix_fmt', 'yuv420p',
                    '-c:a', 'copy', '-shortest', saida], check=True)
    print('ok', saida, f'{dur(saida):.2f} s (Flow: {total:.2f} s)')
