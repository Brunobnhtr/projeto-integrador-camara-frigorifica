# -*- coding: utf-8 -*-
"""Preenche o banner NO MODELO OFICIAL do SENAI (90 × 120 cm) e exporta a imagem.

Troca só o texto de cada caixa (o 1º run guarda fonte, cor e tamanho do
modelo) e põe imagens do gêmeo digital nos lugares dos gráficos de exemplo.

Imagens de entrada (nesta pasta): img_3d.png (vista da cabine) e
img_dashboard.png (posições do dashboard). Saídas: BANNER.pptx, BANNER.png.
Uso:  python gera_banner.py
"""
import os, subprocess, copy
from pptx import Presentation
from pptx.util import Emu, Cm

BASE = r"c:\Users\Bruno\Documents\Estudos Programação\tecnico em eletrotecnica\projeto integrador"
MODELO = os.path.join(BASE, "2026 - KIT PROJETO INTEGRADOR - ALUNO-20260821T192157Z-1-001",
                      "2026 - KIT PROJETO INTEGRADOR - ALUNO", "Banner Projeto Integrador SENAI.pptx")
PASTA = os.path.join(BASE, "entrega_senai", "05_banner")
SAIDA, PNG = os.path.join(PASTA, "BANNER.pptx"), os.path.join(PASTA, "BANNER.png")

TEXTOS = {
    152: "Gêmeo digital de cabine climatizada para ensaios térmicos",
    150: ["Bruno Garro Alves", "Gilberson do Valle", "Leonardo Efísio da Silva",
          "Pedro Henrique B. Inacio da Silva", "Tauan Canuto Ribeiro",
          "Instrutor: Edgar Ferreira Barbosa", "Curso: Técnico em Eletrotécnica"],
    151: "A empresa Ensaios & Controle Tech ensaia até 50 dispositivos eletrônicos energizados ao "
         "mesmo tempo, em ciclos de calor e frio. Sem monitoramento remoto nem registro, a falha de um "
         "produto só aparece no fim do ciclo. O projeto moderniza a cabine: o Arduino segue no controle "
         "e o ESP32 traz conectividade, registro e diagnóstico em tempo real.",
    154: "CONTROLE", 153: "CONEXÃO", 155: "REGISTRO",
    149: "O projeto em números",
    146: "50", 147: "725",
    148: "posições medidas · fios",
    156: "Como a cabine real não pode parar, construímos um gêmeo digital: réplica 3D funcional da "
         "câmara, do painel e do quadro de medição, com peças comerciais reais. O painel segue a NBR "
         "5410, com emergência e limitador em hardware. Cada posição tem medidor PZEM-016 lido pelo "
         "ESP32 em Modbus RS-485, e um simulador reproduz a física do ensaio.",
    158: "Num ciclo de −20 a +60 °C, o controle manteve desvio máximo de 0,46 K nos patamares, e o "
         "sistema apontou exatamente os 2 produtos com defeito entre os 50, com hora e motivo. Um "
         "validador automático confere os 725 fios, os disjuntores e as fontes. A modernização custa "
         "cerca de R$ 5 mil, pois a câmara e o painel já existem.",
    160: "O ensaio deixa de ser cego: passa a ser observável, registrado e diagnosticado a distância, "
         "sem trocar o controle existente. O gêmeo digital validou a elétrica, o comando e as falhas "
         "antes de mexer na cabine real e ainda serve para treinar operadores. Próximo passo: montar "
         "o painel físico e comparar dados reais e simulados.",
    164: "0,46 K", 161: "desvio no patamar",
    165: "2 de 2", 162: "defeitos detectados",
}
IMAGENS = {102: "img_3d.png", 109: "img_dashboard.png"}   # id do gráfico de exemplo → imagem
# onde cada imagem cabe sem cobrir títulos e rótulos (cm: x, y, largura, altura)
AREAS = {102: (30.4, 12.2, 10.6, 10.4), 109: (21.0, 27.0, 18.6, 7.4)}
LARGURA_ROTULO = {153: 6.0, 154: 6.0, 155: 6.0}             # CONTROLE/CONEXÃO/REGISTRO numa linha
APAGAR = {110, 111}                                       # ícones de pessoa (perfil dos participantes)


def todas(shapes):
    for sh in shapes:
        yield sh
        if sh.shape_type == 6:
            yield from todas(sh.shapes)


def por_texto(sh, valor):
    tf = sh.text_frame
    linhas = valor if isinstance(valor, list) else [valor]
    paras = tf.paragraphs
    modelo_p = paras[0]
    run0 = copy.deepcopy(modelo_p.runs[0]._r) if modelo_p.runs else None
    # remove os parágrafos extras
    for p in paras[1:]:
        p._p.getparent().remove(p._p)
    for r in list(modelo_p.runs)[1:]:
        r._r.getparent().remove(r._r)
    modelo_p.runs[0].text = linhas[0]
    for linha in linhas[1:]:
        novo = copy.deepcopy(modelo_p._p)
        modelo_p._p.getparent().append(novo)
        from pptx.text.text import _Paragraph
        _Paragraph(novo, modelo_p._parent).runs[0].text = linha
    _ = run0


def encaixar(sh, img, slide):
    """Imagem centrada no lugar do gráfico, sem distorcer."""
    from PIL import Image
    w, h = Image.open(img).size
    L, T, W, H = [Cm(v) for v in AREAS[sh.shape_id]]
    esc = min(W / w, H / h)
    nw, nh = int(w * esc), int(h * esc)
    slide.shapes.add_picture(img, L + (W - nw) // 2, T + (H - nh) // 2, nw, nh)
    sh._element.getparent().remove(sh._element)


def main():
    p = Presentation(MODELO)
    s = p.slides[0]
    vistos = set()
    for sh in list(todas(s.shapes)):
        if sh.shape_id in TEXTOS:
            por_texto(sh, TEXTOS[sh.shape_id]); vistos.add(sh.shape_id)
            if sh.shape_id in LARGURA_ROTULO:
                sh.width = Cm(LARGURA_ROTULO[sh.shape_id])
        elif sh.shape_id in IMAGENS:
            encaixar(sh, os.path.join(PASTA, IMAGENS[sh.shape_id]), s); vistos.add(sh.shape_id)
        elif sh.shape_id in APAGAR:
            sh._element.getparent().remove(sh._element); vistos.add(sh.shape_id)
    falta = (set(TEXTOS) | set(IMAGENS) | APAGAR) - vistos
    assert not falta, falta
    p.save(SAIDA)
    print("pptx:", SAIDA, "·", round(Emu(p.slide_width).cm, 1), "×", round(Emu(p.slide_height).cm, 1), "cm")
    subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File",
                    os.path.join(PASTA, "exporta_png.ps1"), SAIDA, PNG, "2400"], check=True)


main()
