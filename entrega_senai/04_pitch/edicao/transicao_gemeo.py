"""Transição "holograma -> gêmeo de verdade" para a parte do Leo, no mesmo estilo do vídeo do Flow.

No Flow, uma linha de luz azul passa da esquerda para a direita e transforma a câmara real em linhas azuis (holograma).
Aqui é o caminho de volta, com o NOSSO gêmeo: ele aparece em linhas azuis (broll/gemeo_cine_leo_linhas.mp4) e a mesma
linha de luz passa e revela o gêmeo como ele é (broll/gemeo_cine_leo_solido.mp4). As duas gravações têm exatamente o
mesmo movimento de câmera (broll/grava_gemeo_cinema.mjs, quadro a quadro), então a troca fica no lugar.

Uso:   python transicao_gemeo.py
Saída: broll/gemeo_holograma_para_solido.mp4 (1280x720, 24 fps, mesma duração das gravações)
"""
import os
from varredura import FPS, avanco, codificador, quadros, varre

AQUI = os.path.dirname(os.path.abspath(__file__))
SOLIDO = os.path.join(AQUI, 'broll', 'gemeo_cine_leo_solido.mp4')
LINHAS = os.path.join(AQUI, 'broll', 'gemeo_cine_leo_linhas.mp4')
SAIDA = os.path.join(AQUI, 'broll', 'gemeo_holograma_para_solido.mp4')
VARRE_INI, VARRE_FIM = 0.45, 1.45   # s: a linha atravessa a tela (antes: só holograma; depois: só o gêmeo)

sol, lin = quadros(SOLIDO), quadros(LINHAS)
n = min(len(sol), len(lin))
enc = codificador(SAIDA)
for k in range(n):
    enc.stdin.write(varre(sol[k], lin[k], avanco(k / FPS, VARRE_INI, VARRE_FIM)).tobytes())
enc.stdin.close(); enc.wait()
print(f'ok: {n} quadros ({n / FPS:.2f} s), varredura {VARRE_INI}-{VARRE_FIM} s ->', SAIDA)
