# -*- coding: utf-8 -*-
"""Preenche o Project Model Canvas NO MODELO OFICIAL do SENAI e exporta a imagem.

Cada caixa "Digite aqui seu texto" do modelo é reposicionada sobre a área
branca do seu bloco e recebe o texto. O fundo, os ícones, os títulos e a
fonte do modelo ficam como estão.

Saídas (nesta pasta): PROJECT_CANVAS.pptx e PROJECT_CANVAS.png (pelo PowerPoint).
Uso:  python gera_project_canvas.py
"""
import os, subprocess
from pptx import Presentation
from pptx.util import Cm, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import MSO_ANCHOR, MSO_AUTO_SIZE

BASE = r"c:\Users\Bruno\Documents\Estudos Programação\tecnico em eletrotecnica\projeto integrador"
MODELO = os.path.join(BASE, "2026 - KIT PROJETO INTEGRADOR - ALUNO-20260821T192157Z-1-001",
                      "2026 - KIT PROJETO INTEGRADOR - ALUNO", "Project Canvas_modelo.pptx")
PASTA = os.path.join(BASE, "entrega_senai", "03_canvas")
SAIDA = os.path.join(PASTA, "PROJECT_CANVAS.pptx")
PNG = os.path.join(PASTA, "PROJECT_CANVAS.png")
EXPORTA = os.path.join(PASTA, "exporta_png.ps1")

AZUL = RGBColor(0x12, 0x2B, 0x4A)

# id da caixa no modelo → (área branca do bloco em cm: x, y, largura, altura), tamanho da fonte, linhas
# (linha que começa com "• " vira item; "##" vira linha em negrito)
BLOCOS = {
    # POR QUÊ?
    6: ((1.45, 5.85, 4.65, 2.75), 7.5, [
        "50 produtos energizados ensaiados de −20 a +60 °C sem monitoramento remoto e sem registro.",
        "A falha no meio do ciclo só aparece no fim: não se sabe quando nem por quê, e o ensaio é refeito.",
    ]),
    7: ((1.45, 10.25, 4.65, 3.15), 7.0, [
        "• Desvio ≤ 0,5 K nos patamares",
        "• Falha de produto detectada na hora, com data, hora e motivo",
        "• V, A e W das 50 posições lidos pelo ESP32",
        "• Elétrica dimensionada pela NBR 5410",
        "• Gêmeo digital validado até dez/2026",
    ]),
    10: ((1.45, 15.15, 4.65, 3.05), 7.0, [
        "• Ensaio confiável e rastreável",
        "• Acompanhamento remoto ao vivo",
        "• Diagnóstico de falha imediato",
        "• Menos risco elétrico",
        "• Treino de operadores sem risco",
        "• Pronto para supervisório",
    ]),
    # O QUÊ?
    9: ((7.05, 5.45, 4.45, 5.35), 8.0, [
        "##Gêmeo digital 3D da cabine de ensaio térmico",
        "Réplica funcional, no navegador, da câmara climática, do painel de controle "
        "(Arduino no comando, ESP32 na conectividade) e do quadro de medição dos 50 produtos.",
        "Simulador do ciclo térmico, IHM de toque e dashboard ao vivo.",
    ]),
    11: ((7.05, 12.75, 4.45, 5.45), 7.0, [
        "• Ciclos de −20 a +60 °C, com receitas e ajuste de setpoint e ciclos",
        "• Compressor e resistência de 2 kW com controle PI",
        "• 50 posições com minidisjuntor e medidor PZEM-016 (Modbus RS-485)",
        "• Emergência, selo e limitador em hardware",
        "• Registro em cartão SD com RTC",
        "• Dashboard Wi-Fi e IHM Nextion",
        "• Validador automático dos 725 fios",
    ]),
    # QUEM?
    14: ((12.35, 5.85, 4.6, 2.75), 7.0, [
        "• Ensaios & Controle Tech (cliente)",
        "• Firjan SENAI e banca avaliadora",
        "• Operadores da cabine",
        "• Fornecedores de componentes",
        "• Normas NBR 5410, NR-10, IEC 60068-2",
    ]),
    13: ((12.35, 10.25, 4.6, 3.1), 7.0, [
        "Bruno Garro Alves",
        "Gilberson do Valle",
        "Leonardo Efísio da Silva",
        "Pedro Henrique B. Inacio da Silva",
        "Tauan Canuto Ribeiro",
        "##Orientador: Edgar Ferreira Barbosa",
    ]),
    # COMO?
    15: ((17.55, 5.45, 4.6, 3.15), 7.0, [
        "• A cabine real não para durante o projeto",
        "• Arduino segue no controle; o ESP32 acrescenta conectividade",
        "• Só componentes comerciais, com preço e fonte",
        "• Simulação baseada na física da câmara",
    ]),
    17: ((17.55, 10.25, 4.6, 3.1), 7.0, [
        "1. Pesquisa e demanda",
        "2. Projeto elétrico e dimensionamento",
        "3. Modelo 3D da cabine e dos quadros",
        "4. Simulador e lógica de controle",
        "5. IHM, dashboard e vídeos",
        "6. Resumo, canvas, pitch e banner",
    ]),
    # FUNDAMENTO DO PROJETO
    12: ((12.4, 15.95, 9.75, 2.25), 7.5, [
        "• Não interromper a operação atual da cabine   • Compatível com a infraestrutura elétrica existente",
        "• Implantação inicial restrita a ambiente de testes   • Conformidade com as normas de segurança elétrica",
        "• Prazo do período letivo",
    ]),
    # QUANDO? QUANTO?
    16: ((23.0, 5.45, 9.45, 2.95), 7.0, [
        "• Simulação diferente da cabine real → parâmetros de datasheet e conferência na montagem",
        "• Ruído no RS-485 com 50 medidores → 3 segmentos, terminação e cabo blindado",
        "• Travamento do software → emergência e limitador atuam em hardware",
        "• Variação de preço → orçamento com fonte e data",
    ]),
    19: ((23.0, 10.2, 9.45, 3.1), 7.5, [
        "ago/2026 · demanda e pesquisa",
        "set/2026 · projeto elétrico e dimensionamento",
        "out/2026 · gêmeo digital 3D e simulador",
        "nov/2026 · operação, IHM, dashboard e vídeos",
        "dez/2026 · entrega e apresentação à banca",
    ]),
    18: ((23.0, 15.0, 9.45, 3.2), 7.5, [
        "##Só o que a fábrica não tem (câmara e painel já existem):",
        "• 50 medidores PZEM-016: R$ 4.250",
        "• ESP32, antena, relógio + SD, nível lógico: R$ 290",
        "• Rede RS-485 (conversor, hub, cabo, terminais): R$ 488",
        "##Modernização: ≈ R$ 5.030 (≈ R$ 100 por posição)",
    ]),
}


def preencher(shape, area, tam, linhas):
    x, y, w, h = area
    shape.left, shape.top, shape.width, shape.height = Cm(x), Cm(y), Cm(w), Cm(h)
    tf = shape.text_frame
    tf.word_wrap = True
    tf.auto_size = MSO_AUTO_SIZE.NONE
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    for lado in ("margin_left", "margin_right", "margin_top", "margin_bottom"):
        setattr(tf, lado, Cm(0.1))
    tf.clear()
    for k, linha in enumerate(linhas):
        p = tf.paragraphs[0] if k == 0 else tf.add_paragraph()
        negrito = linha.startswith("##")
        r = p.add_run()
        r.text = linha[2:] if negrito else linha
        r.font.size = Pt(tam)
        r.font.bold = negrito
        r.font.color.rgb = AZUL
        p.space_after = Pt(1.5)


def main():
    p = Presentation(MODELO)
    s = p.slides[0]
    usados = set()
    for sh in s.shapes:
        if sh.shape_id in BLOCOS:
            preencher(sh, *BLOCOS[sh.shape_id])
            usados.add(sh.shape_id)
    assert usados == set(BLOCOS), set(BLOCOS) - usados
    p.save(SAIDA)
    print("pptx:", SAIDA)
    subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", EXPORTA, SAIDA, PNG, "3000"], check=True)


main()
