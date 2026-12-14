"""Gera as legendas do pitch a partir do texto revisado + tempos de palavra do Whisper (turbo).

Uso:  python gera_legendas.py <pasta_com_os_json_do_whisper>
Saída: legendas/<arquivo>.srt (uma por fala, no tempo do próprio áudio tratado) e
       ../PITCH_LEGENDAS.srt (o vídeo inteiro, na linha do tempo do PLANO_CINEMA.md).
"""
import difflib, json, os, re, sys, unicodedata

AQUI = os.path.dirname(os.path.abspath(__file__))
JS = sys.argv[1]

# arquivo do whisper, texto revisado, posição no vídeo final (s), deslocamento dentro do clipe (s)
FALAS = [
    ('01_bruno_introducao', 'Imagine 50 produtos eletrônicos ligados dentro de uma câmara, indo de 20 graus negativos a 60 positivos. '
     'Um deles falha às 3 da manhã e ninguém vê.', 5.0, 0),
    ('02_gilberson_problema', 'Foi esse desafio que a Ensaios & Controle Tech nos trouxe: cabine comandada por Arduino, '
     'mas sem monitoramento remoto e sem registro. A falha só aparece no fim do ciclo e o ensaio inteiro é refeito.', 24.0, 0),
    ('03_pedro_proposta', 'A nossa proposta: manter o Arduino no controle e acrescentar um ESP32 para a conectividade. '
     'E, como a cabine real não pode parar, construímos primeiro um gêmeo digital: uma réplica 3D completa, com peças comerciais reais.', 50.0, 0),
    # Pedro: exatamente como ele falou (pedido da equipe)
    ('04_pedro_como_funciona', 'Cada um dos dispositivos tem seu próprio disjuntor e um medidor de energia. '
     'O ESP32, ele capta os dados enviados no medidor de energia utilizando a rede RS-485 e passa esses dados para um dashboard ao vivo. '
     'No painel de controle, o botão de emergência e o limitador de tensão ficam diretamente ligados a eles para risco de travamento no software.', 73.0, 0),
    ('05_tauan_resultados', 'Na simulação, o controle segurou o desvio de menos meio grau. '
     'Dos 50 produtos testados, exatamente dois foram encontrados com defeito, com hora, motivo e data.', 107.0, 0),
    ('06_bruno_valor', 'Como o painel e a câmara já existem, a modernização custa cerca de 5 mil reais, uns 100 reais por posição, '
     'e cada ensaio salvo economiza horas de máquina e de mão de obra. Além disso, o gêmeo digital é uma ferramenta de treinamento, sem risco nenhum.', 119.0, 0),
    ('07a_bruno_somos_a_equipe', 'Somos a equipe de Eletrotécnica da Firjan SENAI.', 142.0, 2.0),
]
OBRIGADO = (148.0, 151.0)
MAXC = 48

def norm(t):
    t = unicodedata.normalize('NFD', t.lower())
    return re.sub(r'[^a-z0-9]', '', ''.join(c for c in t if unicodedata.category(c) != 'Mn'))

def ts(t):
    t = max(0.0, t); ms = round(t * 1000)
    return f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}'

def cues(nome, texto):
    d = json.load(open(os.path.join(JS, nome + '.json'), encoding='utf-8'))
    ww = [w for s in d['segments'] for w in s['words']]
    tk = texto.split(' ')                          #   (espaço fixo) mantém termos juntos
    a, b = [norm(x) for x in tk], [norm(w['word']) for w in ww]
    ini, fim = [None] * len(tk), [None] * len(tk)
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if tag == 'equal' or (tag == 'replace' and i2 - i1 == j2 - j1):
            for k in range(i2 - i1):
                ini[i1 + k], fim[i1 + k] = ww[j1 + k]['start'], ww[j1 + k]['end']
        elif tag == 'replace':                      # n palavras <-> m palavras: reparte o intervalo
            t0, t1 = ww[j1]['start'], ww[j2 - 1]['end']
            for k in range(i2 - i1):
                ini[i1 + k] = t0 + (t1 - t0) * k / (i2 - i1); fim[i1 + k] = t0 + (t1 - t0) * (k + 1) / (i2 - i1)
    for k in range(len(tk)):                        # buracos: interpola pelos vizinhos
        if ini[k] is None:
            p = next((fim[j] for j in range(k - 1, -1, -1) if fim[j] is not None), 0.0)
            n = next((ini[j] for j in range(k + 1, len(tk)) if ini[j] is not None), p + 0.3)
            ini[k], fim[k] = p, n
    L = lambda c: len(' '.join(tk[i] for i in c).replace(' ', ' '))
    # 1) frases, cortando na pontuação
    fr, cur = [], []
    for k, w in enumerate(tk):
        cur.append(k)
        if re.search(r'[.:!?,]$', w):
            fr.append(cur); cur = []
    if cur: fr.append(cur)
    # 2) junta frases curtas com a seguinte (se couber e não atravessar ponto final)
    jun = []
    for c in fr:
        if jun and L(jun[-1] + c) <= MAXC and not re.search(r'[.!?]$', tk[jun[-1][-1]]):
            jun[-1] = jun[-1] + c
        else:
            jun.append(c)
    # 3) frase longa: divide em partes equilibradas (sem palavra órfã)
    out = []
    for c in jun:
        n = -(-L(c) // MAXC)
        if n <= 1:
            out.append(c); continue
        alvo, ini_p = L(c) / n, 0
        for p in range(1, n):
            melhor = min(range(ini_p + 2, len(c) - 1), key=lambda j: abs(L(c[:j]) - alvo * p))
            out.append(c[ini_p:melhor]); ini_p = melhor
        out.append(c[ini_p:])
    res = []
    for c in out:
        t0, t1 = ini[c[0]], fim[c[-1]]
        res.append([t0, max(t1, t0 + 1.0), ' '.join(tk[i] for i in c).replace(' ', ' ')])
    for i in range(len(res) - 1):                   # sem sobreposição, sem "piscar" entre legendas
        res[i][1] = min(max(res[i][1], res[i + 1][0] - 0.25 if res[i + 1][0] - res[i][1] < 0.25 else res[i][1]), res[i + 1][0])
    return res

def srt(lista):
    return '\n'.join(f'{i}\n{ts(a)} --> {ts(b)}\n{t}\n' for i, (a, b, t) in enumerate(lista, 1))

os.makedirs(os.path.join(AQUI, 'legendas'), exist_ok=True)
geral = []
for nome, texto, pos, desl in FALAS:
    cs = cues(nome, texto)
    open(os.path.join(AQUI, 'legendas', nome + '.srt'), 'w', encoding='utf-8').write(srt(cs))
    geral += [[pos + a - desl, pos + b - desl, t] for a, b, t in cs]
    print(f'{nome}: {len(cs)} legendas')
geral.append([*OBRIGADO, 'Obrigado!'])
open(os.path.join(AQUI, '..', 'PITCH_LEGENDAS.srt'), 'w', encoding='utf-8').write(srt(geral))
print(f'PITCH_LEGENDAS.srt: {len(geral)} legendas, até {ts(geral[-1][1])}')
