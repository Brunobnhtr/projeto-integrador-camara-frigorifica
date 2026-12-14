"""Corrige a placa da abertura (laboratório às 3 h): "ENSAJOS" / "Ensajos" -> "ENSAIOS" / "Ensaios".

A correção do texto foi feita pelo Bruno no GPT (placa_corrigida.png, recortada do quadro 92). Ela é alinhada ao recorte
original pelos detalhes que não mudaram (SIFT) e encaixada quadro a quadro com o mesmo rastreio/oclusão da placa do Tauan
(../placa_tauan/troca_placa.py): só a faixa do texto é trocada, com a luz, o desfoque e o granulado de cada quadro.

Uso:  py -3.12 placa_abertura.py rastreia | textura | aplica
Saída: ../../higgsfield/gerados/1a_abertura_3h_placa.mp4
"""
import os, sys
import cv2
import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'placa_tauan'))
import troca_placa as tp

AQUI = os.path.dirname(os.path.abspath(__file__))
PITCH = os.path.dirname(os.path.dirname(AQUI))
tp.AQUI = AQUI
tp.VIDEO = os.path.join(PITCH, 'higgsfield', 'gerados', '1a_abertura_3h.mp4')
tp.SAIDA = os.path.join(PITCH, 'higgsfield', 'gerados', '1a_abertura_3h_placa.mp4')
tp.K0 = 92
tp.AFIM = True
tp.LETRA_BORDA = False                     # o armário cinza-claro passa na frente
tp.PULO = 121                               # sem pulo de tempo: o clipe tem 121 quadros
tp.PAREDE = np.array([(0, 40), (600, 40), (600, 140), (420, 150), (415, 300), (0, 300)], np.int32)
RECORTE = (10, 45, 3)                      # placa_original_3x.png = quadro 92 cortado em (10, 45) e ampliado 3x
f32 = np.float32
_CONTORNO = tp.contorno


def canto_k0(img, caixa, faixas):
    """cantos da placa no quadro 92. À noite a máscara de "escuro" se confunde com a parede, então as bordas foram medidas
    no degrau de brilho perto da reta esperada (topo y = 0,0501x + 59,18; base y = 0,0326x + 157,14, resíduo <= 1 px;
    esquerda x = 31,5; direita x = 547,5)"""
    xe, xd = 31.5, 547.5
    topo = lambda x: 0.0501 * x + 59.18
    base = lambda x: 0.0326 * x + 157.14
    return f32([(xe, topo(xe)), (xd, topo(xd)), (xd, base(xd)), (xe, base(xe))])


def rastreia():
    tp.contorno = lambda img, caixa, faixas, **k: canto_k0(img, caixa, faixas)
    tp.rastreia()


def textura():
    fs = tp.le_video(tp.VIDEO)
    Ms = tp.carrega_rastreio()
    RW, RH = tp.RW, tp.RH
    # placa limpa (mediana dos quadros perto do 92, retificados)
    pilha = [cv2.warpPerspective(f, M, (RW, RH), flags=cv2.WARP_INVERSE_MAP | cv2.INTER_CUBIC)
             for f, M in zip(fs[tp.K0 - 15:tp.K0 + 6], Ms[tp.K0 - 15:tp.K0 + 6])]
    P = np.median(np.array(pilha), axis=0).astype(np.uint8)
    tp.grava(os.path.join(AQUI, 'placa_limpa.png'), P)
    # a correção do GPT, alinhada ao recorte e levada à placa retificada
    G = tp.ler(os.path.join(AQUI, 'placa_corrigida.png'))
    H_rec = np.load(os.path.join(AQUI, 'gpt_para_recorte.npy'))
    x0, y0, k = RECORTE
    rec_quadro = np.array([[1 / k, 0, x0], [0, 1 / k, y0], [0, 0, 1]])
    G_quadro = rec_quadro @ H_rec                                   # GPT -> quadro 92
    ret_quadro = Ms[tp.K0]                                          # placa retificada -> quadro 92
    N = cv2.warpPerspective(G, np.linalg.inv(ret_quadro) @ G_quadro, (RW, RH), flags=cv2.INTER_AREA)
    # mesma cor/contraste da placa limpa do vídeo
    Nf, Pf = N.astype(np.float32), P.astype(np.float32)
    N = ((Nf - Nf.mean((0, 1))) * (Pf.std((0, 1)) / (Nf.std((0, 1)) + 1e-3)) + Pf.mean((0, 1))).clip(0, 255).astype(np.uint8)
    tp.grava(os.path.join(AQUI, 'placa_nova.png'), N)
    # faixa das duas linhas de texto na placa retificada (medida em placa_compara.png)
    reg = np.zeros((RH, RW), np.uint8)
    reg[50:112, 70:1330] = 255
    reg[150:212, 330:1050] = 255
    reg = cv2.dilate(reg, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31)))
    tp.grava(os.path.join(AQUI, 'placa_regiao.png'), reg)
    tp.grava(os.path.join(AQUI, 'placa_compara.png'), np.vstack([P, N]))


if __name__ == '__main__':
    {'rastreia': rastreia, 'textura': textura, 'aplica': tp.aplica}[sys.argv[1]]()
