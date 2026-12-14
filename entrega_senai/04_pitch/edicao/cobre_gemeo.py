"""Cobre o fim de uma fala com o gêmeo digital de verdade (gravação do painel interativo), sem corte seco: na pausa,
a linha de luz azul (varredura.py, a mesma da parte do Leo) atravessa a tela e revela o gêmeo, que vai até o fim do
vídeo com a câmera andando (broll/gemeo_cine_<nome>_solido.mp4, tomada <nome> do broll/grava_gemeo_cinema.mjs).

bruno: no vídeo do Genjutsu, em "o Gêmeo Digital é uma ferramenta de treinamento, sem risco nenhum" a boca quase não
       abre. A linha passa logo depois de "Além disso,"; a câmera vem do alto (computador do dashboard e cabine) até a
       porta do painel com a IHM rodando o ensaio.
pedro: o vídeo do Flow foi gerado com o texto antigo ("limitador de tensão ficam diretamente ligados a eles para
       risco"); a voz regravada diz o certo ("limitador de temperatura ficam ligados diretamente no hardware, sem
       risco"), então a boca não pode bater nesse trecho. A linha passa na pausa depois de "dashboard ao vivo." e o
       gêmeo mostra o que a fala diz: a porta do painel, o botão de emergência sendo apertado (acende FALHA), o
       limitador de temperatura, a porta abrindo (ligados no hardware) e o trilho do Arduino e do ESP32.
       (Para a troca de rosto no Higgsfield basta o Flow de 1,2 a 20 s: o resto é o gêmeo; remonta_genjutsu.py.)

Uso:   python cobre_gemeo.py [bruno] [pedro]
"""
import os, sys
from varredura import FPS, avanco, codificador, quadros, varre

AQUI = os.path.dirname(os.path.abspath(__file__))
# nome: (vídeo da pessoa, já com a voz; saída; a linha de luz entra e sai (s))
CORTES = {
    'bruno': ('higgsfield/bruno_genjutsu_lite_com_voz.mp4', 'higgsfield/bruno_genjutsu_lite_final.mp4', 11.75, 12.55),
    'pedro': ('sincronizados/pedro.mp4', 'sincronizados/pedro_final.mp4', 18.95, 19.65),
}

for nome in sys.argv[1:] or list(CORTES):
    base_f, saida_f, ini, fim = CORTES[nome]
    base_f, saida = os.path.join(AQUI, base_f), os.path.join(AQUI, saida_f)
    base, gem = quadros(base_f), quadros(os.path.join(AQUI, 'broll', f'gemeo_cine_{nome}_solido.mp4'))
    k0 = round(ini * FPS)                   # o gêmeo começa a andar quando a linha entra
    assert len(base) - k0 <= len(gem), f'{nome}: gravação do gêmeo curta demais'
    enc = codificador(saida, audio_de=base_f)
    for k in range(len(base)):
        q = base[k] if k < k0 else varre(gem[k - k0], base[k], avanco(k / FPS, ini, fim))
        enc.stdin.write(q.tobytes())
    enc.stdin.close(); enc.wait()
    print(f'{nome}: linha de luz em {ini}-{fim} s, gêmeo até o fim ({(len(base) - k0) / FPS:.2f} s) -> {saida_f}')
