"""Vídeo do protótipo (até 1 min 30 s): a gravação do site + a voz da equipe + legenda queimada.

1. As falas gravadas pela equipe (04_pitch/fala video maquete/fala N.wav) são limpas, cortadas e niveladas em
   04_pitch/video prototipo/audio_tratado/proto_0N.wav e copiadas como MP3 para painel_interativo/public/narracao/
   prototipo/ (o site toca o MP3 da cena no lugar da voz do navegador; cada cena dura o tempo da fala).
2. broll/grava_prototipo.mjs grava o site tocando o vídeo, em tempo real: os quadros com a hora e a hora em que cada
   MP3 começou (linha_do_tempo.json).
3. Este script junta tudo: os quadros (30 fps), cada fala no instante em que o site a tocou e a legenda, frase a
   frase, no tempo das palavras (Whisper large-v3-turbo nas falas tratadas; o texto é o que foi dito de fato).
   Para o vídeo ficar perto de 1 min 30 s sem a fala arrastar: abertura com o título (2,5 s), a cartela do pitch no
   fim (QR do site e a equipe; montagem/b10_cartela.mp4) e a trilha do pitch por baixo, abaixando quando há voz.

uso: py -3.12 monta_prototipo.py <pasta da gravação (com linha_do_tempo.json e quadros/)>
saída: 04_pitch/video prototipo/VIDEO_PROTOTIPO_FINAL.mp4 e VIDEO_PROTOTIPO_LEGENDAS.srt
"""
import difflib, json, os, re, subprocess, sys, unicodedata

AQUI = os.path.dirname(os.path.abspath(__file__))
PITCH = os.path.dirname(AQUI)
VP = os.path.join(PITCH, 'video prototipo')
TRAT = os.path.join(VP, 'audio_tratado')
FPS = 30
FADE_INI, SEGURA_FIM, FADE_FIM = 0.4, 0.6, 0.8
ABERTURA, CARTELA, FUNDE = 2.5, 7.0, 0.5           # s; as passagens são fusões de FUNDE s
LIMITE = 89.8                                      # regra do SENAI: até 1 min 30 s
M = os.path.join(AQUI, 'montagem')
FONTES = 'C:/Windows/Fonts/'

# o que foi dito em cada fala, já dividido nas frases da legenda (|); números como se leem melhor na tela
FALAS = {
    1: 'Nesta cabine, 50 produtos são ensaiados | ao mesmo tempo, no frio e no calor. | O Arduino controla o ciclo, '
       '| mas ninguém vê o que acontece lá dentro. | Uma falha só aparece no fim.',
    2: 'A nossa implementação acrescenta um ESP32 ao painel, | sem mexer no controle do Arduino. | '
       'Ele conecta no Wi-Fi, acerta o relógio | e grava tudo no cartão de memória.',
    3: 'Em cada posição, um medidor de energia | mede a tensão, a corrente e a potência do produto.',
    4: 'O ESP32 pergunta aos 50 medidores, | um por vez, por uma rede RS-485, | e recebe cada uma das leituras.',
    5: 'Tudo vira um dashboard no navegador: | a temperatura, a etapa do ensaio | '
       'e o consumo das 50 posições, | ao vivo, no computador ou no celular.',
    6: 'E quando o produto sai da faixa, | o sistema aponta na hora qual posição falhou, | '
       'quando e por quê, e grava o desvio.',
    7: 'A câmara e o painel continuam os mesmos. | Com cerca de R$ 5 mil em ESP32, medidores e rede, | '
       'o ensaio deixa de ser cego.',
}
FALADO = {'50': 'cinquenta', 'r$': '', '5': 'cinco mil reais', '5.000': 'cinco mil reais', 'mil': '', 'esp32': 'esp32',
          'rs-485': 'rs485', 'rs': 'rs', '-485': '485', 'wi-fi': 'wifi'}


def norm(w):
    w = unicodedata.normalize('NFD', w.lower())
    w = ''.join(c for c in w if unicodedata.category(c) != 'Mn')
    w = re.sub(r'[^\w$.\-]', '', w).strip('.-') if w not in ('-485',) else w
    return w


def palavras_faladas(texto):
    """palavras como soam (para casar com o Whisper)"""
    out = []
    for w in texto.replace('|', ' ').split():
        n = norm(w)
        out += (FALADO.get(n, n) or '').split()
    return out


def transcreve():
    cache = os.path.join(TRAT, 'whisper.json')
    if os.path.exists(cache):
        return json.load(open(cache, encoding='utf-8'))
    import warnings, whisper
    warnings.filterwarnings('ignore')
    m = whisper.load_model('large-v3-turbo')
    res = {}
    for i in FALAS:
        r = m.transcribe(os.path.join(TRAT, f'proto_0{i}.wav'), language='pt', word_timestamps=True)
        res[str(i)] = [(w['word'].strip(), w['start'], w['end']) for s in r['segments'] for w in s['words']]
    json.dump(res, open(cache, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    return res


def tempos_das_frases(i, ws):
    """início e fim (s, dentro da fala) de cada frase da legenda, pelas palavras do Whisper"""
    frases = [f.strip() for f in FALAS[i].split('|')]
    minhas, dona = [], []
    for k, f in enumerate(frases):
        p = palavras_faladas(f)
        minhas += p; dona += [k] * len(p)
    deles = []
    for w, a, b in ws:
        for x in (FALADO.get(norm(w), norm(w)) or '').split():
            deles.append((x, a, b))
    sm = difflib.SequenceMatcher(None, minhas, [d[0] for d in deles], autojunk=False)
    mapa = {}
    for tag, a0, a1, b0, b1 in sm.get_opcodes():
        if tag == 'equal':
            for k in range(a1 - a0):
                mapa[a0 + k] = deles[b0 + k]
    out = []
    for k in range(len(frases)):
        idx = [j for j in range(len(minhas)) if dona[j] == k and j in mapa]
        assert idx, f'fala {i}, frase {k}: nenhuma palavra casou'
        out.append((frases[k], mapa[idx[0]][1], mapa[idx[-1]][2]))
    return out


def abertura_png(grav, quadro):
    """o primeiro quadro do vídeo, escurecido e desfocado, com o título"""
    from PIL import Image, ImageDraw, ImageFilter, ImageFont
    im = Image.open(os.path.join(grav, 'quadros', quadro)).convert('RGB').resize((1920, 1080))
    im = Image.blend(im.filter(ImageFilter.GaussianBlur(14)), Image.new('RGB', im.size, (10, 22, 40)), 0.62)
    d = ImageDraw.Draw(im)
    linhas = [('GÊMEO DIGITAL · PROJETO INTEGRADOR', 'segoeuib.ttf', 30, (116, 192, 252), 380, 10),
              ('Cabine de ensaio térmico', 'segoeuib.ttf', 92, (255, 255, 255), 440, 0),
              ('O protótipo funcionando: ESP32, medição e dashboard', 'segoeuil.ttf', 40, (215, 225, 238), 580, 0),
              ('Técnico em Eletrotécnica · Firjan SENAI', 'segoeuil.ttf', 30, (160, 175, 195), 660, 0)]
    for texto, fonte, tam, cor, y, esp in linhas:
        f = ImageFont.truetype(FONTES + fonte, tam)
        if esp:                                     # letras espaçadas
            larg = sum(d.textlength(c, font=f) for c in texto) + esp * (len(texto) - 1)
            x = (1920 - larg) / 2
            for c in texto:
                d.text((x, y), c, font=f, fill=cor); x += d.textlength(c, font=f) + esp
        else:
            d.text(((1920 - d.textlength(texto, font=f)) / 2, y), texto, font=f, fill=cor)
    saida = os.path.join(grav, 'abertura.png')
    im.save(saida)
    return saida


def ts(x):
    h, r = divmod(max(x, 0), 3600); m, s = divmod(r, 60)
    return f'{int(h):02d}:{int(m):02d}:{s:06.3f}'.replace('.', ',')


def main(grav):
    L = json.load(open(os.path.join(grav, 'linha_do_tempo.json'), encoding='utf-8'))
    q = L['quadros']
    t0 = q[0]['t']
    tfim = (L['tFim'] / 1000 - t0) if L.get('tFim') else q[-1]['t'] - t0
    q = [x for x in q if x['t'] - t0 <= tfim]
    # quadros com a duração real de cada um; o último fica parado e escurece
    lista = os.path.join(grav, 'lista.txt')
    with open(lista, 'w') as f:
        for a, b in zip(q, q[1:]):
            f.write(f"file 'quadros/{a['nome']}'\nduration {b['t'] - a['t']:.4f}\n")
        f.write(f"file 'quadros/{q[-1]['nome']}'\nduration {SEGURA_FIM:.3f}\nfile 'quadros/{q[-1]['nome']}'\n")
    T_PRINC = q[-1]['t'] - t0 + SEGURA_FIM
    T = ABERTURA + T_PRINC + CARTELA - 2 * FUNDE
    if T > LIMITE:                                  # a cartela encurta para caber no limite
        T = LIMITE
    D = ABERTURA - FUNDE                            # deslocamento do vídeo principal no final

    ws = transcreve()
    ent, fc, cues = [], [], []
    for k, a in enumerate(L['audios']):
        i = int(re.search(r'proto_0(\d)', a['src']).group(1))
        ini = (a['t'] - a['pos'] * 1000) / 1000 - t0 + D
        ent += ['-i', os.path.join(TRAT, f'proto_0{i}.wav')]
        fc.append(f'[{k + 1}:a]adelay={int(round(ini * 1000))}:all=1[a{k}]')
        for texto, s0, s1 in tempos_das_frases(i, ws[str(i)]):
            cues.append((ini + s0 - 0.05, ini + s1 + 0.25, texto))
        print(f'fala {i}: {ini:6.2f} s')
    # a legenda some antes da próxima entrar
    cues = [(a, min(b, cues[n + 1][0] - 0.04) if n + 1 < len(cues) else b, t) for n, (a, b, t) in enumerate(cues)]
    srt = '\n'.join(f'{n + 1}\n{ts(a)} --> {ts(b)}\n{t}\n' for n, (a, b, t) in enumerate(cues))
    srt_out = os.path.join(VP, 'VIDEO_PROTOTIPO_LEGENDAS.srt')
    open(srt_out, 'w', encoding='utf-8').write(srt)
    open(os.path.join(grav, 'leg.srt'), 'w', encoding='utf-8').write(srt)

    n = len(L['audios'])
    png = abertura_png(grav, q[0]['nome'])
    k_ab, k_cart, k_tr = n + 1, n + 2, n + 3
    ent += ['-loop', '1', '-t', f'{ABERTURA}', '-i', png, '-i', os.path.join(M, 'b10_cartela.mp4'),
            '-ss', f'{175.385 - T:.3f}', '-i', os.path.join(M, 'trilha.wav')]
    # voz + trilha do pitch (o fim dela é o fim do pitch: sobe na cartela), abaixando quando há voz
    fc.append(''.join(f'[a{k}]' for k in range(n)) + f'amix=inputs={n}:normalize=0,apad,atrim=end={T:.3f},asplit=2[voz][voz2]')
    fc.append(f'[{k_tr}:a]atrim=end={T:.3f},volume=-13dB,afade=t=in:d=1.5[tr];'
              f'[tr][voz2]sidechaincompress=threshold=0.02:ratio=6:attack=40:release=500[trd]')
    fc.append(f'[voz][trd]amix=inputs=2:normalize=0,afade=t=out:st={T - FADE_FIM:.3f}:d={FADE_FIM},'
              f'loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000[a]')
    estilo = ('FontName=Segoe UI Semibold,FontSize=20,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,'
              'BorderStyle=1,Outline=1.2,Shadow=0,MarginV=22,Alignment=2')
    norma = f'fps={FPS},scale=1920:1080:flags=lanczos,setsar=1,format=yuv420p,settb=1/{FPS}'
    fc.append(f'[{k_ab}:v]{norma},fade=t=in:d={FADE_INI}[ab]')
    fc.append(f'[0:v]{norma}[pr]')
    fc.append(f'[{k_cart}:v]trim=end={CARTELA},setpts=PTS-STARTPTS,{norma}[ca]')
    fc.append(f'[ab][pr]xfade=transition=fade:duration={FUNDE}:offset={ABERTURA - FUNDE:.3f},settb=1/{FPS}[x1]')
    fc.append(f'[x1][ca]xfade=transition=fade:duration={FUNDE}:offset={ABERTURA - FUNDE + T_PRINC - FUNDE:.3f},'
              f"settb=1/{FPS},subtitles=leg.srt:force_style='{estilo}',"
              f'fade=t=out:st={T - FADE_FIM:.3f}:d={FADE_FIM},format=yuv420p[v]')
    saida = os.path.join(VP, 'VIDEO_PROTOTIPO_FINAL.mp4')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', 'lista.txt',
                    *ent,
                    '-filter_complex', ';'.join(fc), '-map', '[v]', '-map', '[a]', '-t', f'{T:.3f}',
                    '-c:v', 'libx264', '-crf', '17', '-preset', 'slow', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
                    '-movflags', '+faststart', saida], check=True, cwd=grav)
    print(f'{os.path.basename(saida)}: {T:.1f} s ({int(T // 60)}:{T % 60:04.1f}); {len(cues)} legendas')


if __name__ == '__main__':
    main(sys.argv[1])
