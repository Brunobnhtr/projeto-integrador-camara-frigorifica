# -*- coding: utf-8 -*-
"""Gera o Resumo Expandido em .docx A PARTIR DO MODELO OFICIAL do SENAI.

O modelo já carrega a formatação que o edital exige (Times New Roman 12,
justificado, espaçamento 1,5, notas de rodapé dos autores, páginas de anexo).
Aqui só o TEXTO de cada parágrafo é trocado; estilo, seções e notas ficam.

O que muda em relação ao modelo:
  - 5 alunos (o modelo tem 4): o 5º é uma cópia do 4º, com nota de rodapé própria;
  - referências: um parágrafo por obra, alinhado à esquerda, com o destaque
    em negrito (NBR 6023; o negrito é proibido só no corpo do texto);
  - anexos: as imagens do Project Canvas e do banner, quando já existem.

Fonte do texto: RESUMO_EXPANDIDO.md (mesma pasta).
Uso:  python gera_resumo_docx.py
"""
import io, re, os, zipfile

BASE = r"c:\Users\Bruno\Documents\Estudos Programação\tecnico em eletrotecnica\projeto integrador"
KIT = os.path.join(BASE, "2026 - KIT PROJETO INTEGRADOR - ALUNO-20260821T192157Z-1-001",
                   "2026 - KIT PROJETO INTEGRADOR - ALUNO")
MODELO = os.path.join(KIT, "Resumo Expandido_modelo.docx")
PASTA = os.path.join(BASE, "entrega_senai", "02_resumo_expandido")
FONTE = os.path.join(PASTA, "RESUMO_EXPANDIDO.md")
SAIDA = os.path.join(PASTA, "RESUMO_EXPANDIDO_Gemeo_Digital_Cabine.docx")
IMG_CANVAS = os.path.join(BASE, "entrega_senai", "03_canvas", "PROJECT_CANVAS.png")
IMG_BANNER = os.path.join(BASE, "entrega_senai", "05_banner", "BANNER.png")

# ── equipe ────────────────────────────────────────────────────────────
ALUNOS = [
    "Bruno Garro Alves",
    "Gilberson do Valle",
    "Leonardo Efísio da Silva",
    "Pedro Henrique Barbosa Inacio da Silva",
    "Tauan Canuto Ribeiro",
]
ORIENTADOR = "Edgar Ferreira Barbosa"
CURSO = "Curso Técnico em Eletrotécnica"
UNIDADE = "Firjan SENAI Três Rios - RJ"
# e-mails das notas de rodapé (quem não tiver fica sem o link)
EMAILS = {
    "Bruno Garro Alves": "brunogarroalves01@gmail.com",
    "Pedro Henrique Barbosa Inacio da Silva": "Pedrottfg01@gmail.com",
    "Tauan Canuto Ribeiro": "tcanutoribeiro@gmail.com",
    "Gilberson do Valle": "gilbersonvalle@gmail.com",
    "Leonardo Efísio da Silva": "leonardoefisio@hotmail.com",
}

LINKS = [
    "Vídeo pitch (2 a 3 min): [link do YouTube, não listado]",
    "Vídeo do protótipo (até 1 min 30 s): [link do YouTube, não listado]",
]

AGRADECIMENTOS = (
    f"Agradecemos ao instrutor {ORIENTADOR} pela orientação, à Firjan SENAI pela estrutura e pelo "
    "apoio técnico e à empresa Ensaios & Controle Tech pela demanda que originou este trabalho."
)

# (antes do destaque, destaque em negrito, depois) — NBR 6023, ordem alfabética
ACESSO = "Acesso em: 25 nov. 2026."
# (antes do destaque, destaque em negrito, depois) — NBR 6023, ordem alfabética.
# Documento consultado on-line leva "Disponível em: <link>. Acesso em: <data>."
# Só entram links conferidos (abriram e são o documento certo). As normas
# ABNT, IEC e a NR-10 são citadas como documento: os sites oficiais não
# deixaram conferir um link direto (veja o relatório da entrega).
REFERENCIAS = [
    ("ASSOCIAÇÃO BRASILEIRA DE NORMAS TÉCNICAS. ", "NBR 5410",
     ": instalações elétricas de baixa tensão. Rio de Janeiro: ABNT, 2004."),
    ("BRASIL. Ministério do Trabalho e Emprego. ", "NR-10",
     ": segurança em instalações e serviços em eletricidade. Brasília, DF, 2004."),
    ("ESPRESSIF SYSTEMS. ", "ESP32-WROOM-32",
     ": datasheet. Xangai: Espressif Systems, 2023. Disponível em: "
     "https://documentation.espressif.com/esp32-wroom-32_datasheet_en.pdf. " + ACESSO),
    ("GRIEVES, Michael; VICKERS, John. Digital twin: mitigating unpredictable, undesirable emergent "
     "behavior in complex systems. In: KAHLEN, Franz-Josef; FLUMERFELT, Shannon; ALVES, Anabela (ed.). ",
     "Transdisciplinary perspectives on complex systems",
     ". Cham: Springer, 2017. p. 85-113. DOI: 10.1007/978-3-319-38756-7_4. Disponível em: "
     "https://doi.org/10.1007/978-3-319-38756-7_4. " + ACESSO),
    ("INTERNATIONAL ELECTROTECHNICAL COMMISSION. ", "IEC 60068-2",
     ": environmental testing — part 2: tests. Genebra: IEC."),
    ("MICROCHIP TECHNOLOGY. ", "ATmega640/1280/1281/2560/2561",
     ": 8-bit AVR microcontroller — datasheet. Chandler: Microchip Technology. Disponível em: "
     "https://ww1.microchip.com/downloads/en/devicedoc/atmel-2549-8-bit-avr-microcontroller-atmega640-1280-1281-2560-2561_datasheet.pdf. "
     + ACESSO),
    ("MODBUS ORGANIZATION. ", "Modbus application protocol specification",
     ": V1.1b3. Hopkinton: Modbus Organization, 2012. Disponível em: "
     "https://www.modbus.org/file/secure/modbusprotocolspecification.pdf. " + ACESSO),
    ("PEACEFAIR. ", "PZEM-014/016",
     ": AC communication module. Ningbo: Ningbo Peizheng Electronic Technology, [s.d.]. Disponível em: "
     "https://www.peacefair.cn/. " + ACESSO),
]


def paragrafos_do_md():
    s = io.open(FONTE, encoding="utf-8").read()
    titulo = s.split("\n", 1)[0].lstrip("# ").strip()

    def secao(nome):
        i = s.index("## " + nome)
        j = s.find("\n## ", i + 3)
        corpo = s[i:j if j > 0 else len(s)].split("\n", 1)[1]
        corpo = re.sub(r"[*_`]", "", corpo)
        return [" ".join(p.split()) for p in corpo.split("\n\n") if p.strip()]

    concl_todo = secao("CONCLUSÃO")
    concl = [p for p in concl_todo if not p.startswith("Palavras-chave")]
    chave = next(p for p in concl_todo if p.startswith("Palavras-chave"))
    return titulo, secao("INTRODUÇÃO"), secao("METODOLOGIA"), secao("RESULTADOS"), concl, chave


def esc(t):
    return t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def troca_texto(par_xml, novo):
    """Substitui o texto do 1º <w:t> de um parágrafo e apaga os demais <w:t>
    (mantém os runs: a referência de nota de rodapé continua no lugar)."""
    ts = list(re.finditer(r"(<w:t[^>]*>)(.*?)(</w:t>)", par_xml, re.S))
    if not ts:
        return par_xml
    saida, pos = [], 0
    for k, m in enumerate(ts):
        saida.append(par_xml[pos:m.start()])
        abre = m.group(1) if "xml:space" in m.group(1) else '<w:t xml:space="preserve">'
        saida.append(abre + (esc(novo) if k == 0 else "") + m.group(3))
        pos = m.end()
    saida.append(par_xml[pos:])
    return "".join(saida)


def paragrafo_referencia(modelo_xml, antes, destaque, depois):
    """Um parágrafo de referência: 3 runs (normal, negrito, normal), à esquerda."""
    run = re.search(r"<w:r\b.*?</w:r>", modelo_xml, re.S).group(0)

    def r(texto, negrito):
        x = re.sub(r"(<w:t[^>]*>).*?(</w:t>)", lambda m: m.group(1) + esc(texto) + m.group(2), run, flags=re.S)
        if negrito:
            x = x.replace("<w:rPr>", '<w:rPr><w:b w:val="1"/><w:bCs w:val="1"/>', 1)
        return x

    ini = modelo_xml.index(run)
    corpo = modelo_xml[:ini] + r(antes, False) + r(destaque, True) + r(depois, False) + modelo_xml[ini + len(run):]
    corpo = corpo.replace('<w:jc w:val="both"/>', '<w:jc w:val="left"/>')
    # ABNT: referências em espaço simples, separadas por uma linha em branco
    return corpo.replace("<w:pPr>", '<w:pPr><w:spacing w:after="240" w:line="240" w:lineRule="auto"/>', 1)


def main():
    titulo, intro, metodo, result, concl, chave = paragrafos_do_md()
    assert len(intro) == 2 and len(metodo) == 2 and len(result) == 2 and len(concl) == 1, \
        (len(intro), len(metodo), len(result), len(concl))

    MAPA = {
        0: titulo.upper(),
        2: ALUNOS[0], 3: ALUNOS[1], 4: ALUNOS[2], 5: ALUNOS[3],
        6: ORIENTADOR,
        10: intro[0], 12: intro[1],
        16: metodo[0], 17: "",       # marcador "(Objetivos)" do modelo
        19: metodo[1], 20: "",       # marcador "(Desenvolvimento)"
        24: result[0], 26: result[1],
        30: concl[0], 31: "",        # marcador "(Resultados e conclusões)"
        33: chave,
        36: AGRADECIMENTOS,
        41: "",                      # instrução do modelo ("Observação: acrescentar…")
        43: "",                      # instrução do modelo ("(Resumo Expandido de 600 a 700 palavras)")
    }

    zin = zipfile.ZipFile(MODELO)
    doc = zin.read("word/document.xml").decode("utf-8")
    notas = zin.read("word/footnotes.xml").decode("utf-8")

    partes, pos = [], 0
    for i, m in enumerate(re.finditer(r"<w:p\b.*?</w:p>", doc, re.S)):
        partes.append(doc[pos:m.start()])
        par = m.group(0)
        if i in MAPA:
            par = troca_texto(par, MAPA[i])
        if i == 5:
            # 5º aluno: cópia do 4º, com a nota de rodapé nova (id 5)
            quinto = troca_texto(m.group(0), ALUNOS[4])
            quinto = re.sub(r'(<w:footnoteReference[^>]*w:id=")\d+(")', r"\g<1>5\2", quinto)
            par = par + quinto
        if i == 39:
            par = "".join(paragrafo_referencia(m.group(0), *ref) for ref in REFERENCIAS)
        partes.append(par)
        pos = m.end()
    partes.append(doc[pos:])
    novo_doc = "".join(partes)

    # notas de rodapé: textos novos + a nota 5 (cópia da 3)
    def nota(fid):
        return re.search(rf'<w:footnote w:id="{fid}">.*?</w:footnote>', notas, re.S).group(0)

    rels = zin.read("word/_rels/footnotes.xml.rels").decode("utf-8")

    def preencher_nota(xml, partes, email, rid):
        """Mantém os runs do modelo (fonte, tamanho, link azul sublinhado);
        troca o texto de cada um e tira o vermelho dos campos "a preencher".
        Sem e-mail, o link sai da nota."""
        k = iter(partes)
        xml = re.sub(r"(<w:t(?: [^>]*)?>)[^<]*(</w:t>)",
                     lambda m: m.group(1) + esc(next(k)) + m.group(2), xml)
        xml = xml.replace('w:val="ff0000"', 'w:val="000000"')
        xml = re.sub(r'(<w:hyperlink [^>]*r:id=")\w+(")', rf"\g<1>{rid}\2", xml)
        if not email:
            xml = re.sub(r"<w:hyperlink\b.*?</w:hyperlink>", "", xml, flags=re.S)
        return xml

    # ordem no documento: alunos 1–4 = notas 0–3, aluno 5 = nota 5 (nova), orientador = nota 4
    notas_aluno = {0: 0, 1: 1, 2: 2, 3: 3, 4: 5}
    novas = notas
    n5_modelo = nota(3).replace('w:id="3"', 'w:id="5"', 1)
    for aluno, fid in notas_aluno.items():
        email = EMAILS.get(ALUNOS[aluno], "")
        partes = [" Formando do Curso ", "Técnico em Eletrotécnica", " da Firjan SENAI ", "Três Rios ",
                  "- RJ, " if email else "- RJ", email, ";"]
        rid = f"rId{fid + 1}"
        if fid == 5:
            novas = novas.replace("</w:footnotes>", preencher_nota(n5_modelo, partes, email, rid) + "</w:footnotes>")
            rels = rels.replace("</Relationships>",
                                f'<Relationship Id="{rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/'
                                f'relationships/hyperlink" Target="mailto:x" TargetMode="External"/></Relationships>')
        else:
            novas = novas.replace(nota(fid), preencher_nota(nota(fid), partes, email, rid))
        rels = re.sub(rf'(Id="{rid}"[^>]*Target=")[^"]*(")', rf"\g<1>mailto:{email or 'x'}\2", rels)
    email = EMAILS.get(ORIENTADOR, "")
    novas = novas.replace(nota(4), preencher_nota(
        nota(4), [" Instrutor orientador do Curso Técnico em Eletrotécnica da Firjan SENAI ", "Três Rios ",
                  "- RJ, " if email else "- RJ", email, "."], email, "rId5"))
    rels = re.sub(r'(Id="rId5"[^>]*Target=")[^"]*(")', rf"\g<1>mailto:{email or 'x'}\2", rels)

    with zipfile.ZipFile(SAIDA, "w", zipfile.ZIP_DEFLATED) as zout:
        for item in zin.infolist():
            dados = zin.read(item.filename)
            if item.filename == "word/document.xml":
                dados = novo_doc.encode("utf-8")
            elif item.filename == "word/footnotes.xml":
                dados = novas.encode("utf-8")
            elif item.filename == "word/_rels/footnotes.xml.rels":
                dados = rels.encode("utf-8")
            zout.writestr(item, dados)

    anexar_imagens()
    conferir()


def anexar_imagens():
    """Põe as imagens do canvas e do banner nos anexos (python-docx)."""
    from docx import Document
    from docx.shared import Cm
    from docx.enum.text import WD_ALIGN_PARAGRAPH
    d = Document(SAIDA)
    alvo = {"ANEXO 2": (IMG_CANVAS, 16.5), "ANEXO 3": (IMG_BANNER, 13.0)}
    from docx.shared import Pt
    ps = d.paragraphs
    for k, p in enumerate(ps):
        if p.text.strip().startswith("ANEXO 1"):
            for j, linha in enumerate(LINKS, start=1):
                r = ps[k + j].add_run(linha)
                r.font.name, r.font.size = "Times New Roman", Pt(12)
        for chave, (img, largura) in alvo.items():
            if p.text.strip().startswith(chave) and os.path.exists(img):
                destino = ps[k + 1]
                destino.alignment = WD_ALIGN_PARAGRAPH.CENTER
                destino.add_run().add_picture(img, width=Cm(largura))
                print("  anexo:", chave, "←", os.path.basename(img))
    d.save(SAIDA)


def conferir():
    z = zipfile.ZipFile(SAIDA)
    x = z.read("word/document.xml").decode("utf-8")
    pars = ["".join(re.findall(r"<w:t[^>]*>(.*?)</w:t>", p, re.S)) for p in re.findall(r"<w:p\b.*?</w:p>", x, re.S)]
    print("gerado:", os.path.basename(SAIDA))
    for l in pars[:8]:
        print("  ·", l[:100])
    ini = next(i for i, t in enumerate(pars) if t.strip() == "INTRODUÇÃO")
    fim = next(i for i, t in enumerate(pars) if t.startswith("Palavras-chave"))
    corpo = [t for t in pars[ini:fim] if t.strip() not in ("INTRODUÇÃO", "METODOLOGIA", "RESULTADOS", "CONCLUSÃO")]
    n = sum(len(t.split()) for t in corpo)
    print(f"corpo (introdução → conclusão): {n} palavras", "✔" if 600 <= n <= 700 else "✖ FORA DE 600–700")


main()
