"""Monta o vídeo do pitch inteiro: abertura, as falas (já sincronizadas e com o rosto trocado), as falas em off sobre o
gêmeo, fechamento com a equipe de verdade, cartela com a chamada à ação, trilha de fundo e legendas queimadas na imagem.

Ordem (cada bloco entra com fusão de FUNDE s, sem corte seco):
  0  demanda    cartela de abertura: a demanda (PI 2026/01, 6.01 03), a empresa, a equipe, os apresentadores e o professor
  1  abertura  o laboratório às 3 h (1a_abertura_3h, Higgsfield) e o gêmeo chegando na câmara: um produto fica
                vermelho em "Um deles falha" (broll/gemeo_cine_abertura_solido.mp4, tomada "abertura"), com a imagem
                escurecida de madrugada e um brilho vermelho pulsando no produto; voz: Bruno, introdução (em off)
  2  Gilberson  o problema                              sincronizados/gilber.mp4
  3  virada     as luzes do laboratório acendem          higgsfield/gerados/3a_virada_luzes.mp4 (sem voz)
  4  proposta   Pedro em off, termina no gêmeo           sincronizados/leo_proposta.mp4
  5  Pedro      como funciona, termina no gêmeo          sincronizados/pedro_final.mp4
  6  gêmeo      fala A em off: o gêmeo funcionando, cortes nas frases (acao, disjuntores em onda, IHM, dashboard
                na TV, falhas simuladas), etiqueta em cada corte (broll/gemeo_cine_*_solido.mp4)
  7  Tauan      os resultados (sincronizados/tauan.mp4) com o dashboard do gêmeo por cima do trecho em que a TV
                do Veo pula de lugar (48 aprovados, 2 reprovados)
  8  histórico  fala B em off: a grade das 50 posições e o histórico da posição 03 (broll/gemeo_historico.mp4)
  9  câmara     fala C em off: o gêmeo da câmara + letreiro "câmara nova (IEC 60068-2): dezenas de milhares de reais"
  10 Bruno      o valor, termina no gêmeo               higgsfield/bruno_genjutsu_lite_final.mp4
  11 fechamento os cinco juntos no laboratório, de corpo inteiro (vídeo do Gemini, três rostos trocados no Genjutsu):
                o Bruno diz "Somos a equipe de Eletrotécnica da Firjan SENAI" e todos dizem "Obrigado!", com as vozes
                reais gravadas no SENAI (FECHAMENTO = 'grade' volta ao Bruno gravado no SENAI + quadro 2 x 2)
  12 cartela    chamada à ação com o QR code do site do gêmeo (gera_qr.py), os 5 integrantes e o instrutor
Tarjas: nome e formação, no estilo telejornal, quando o Gilberson, o Pedro, o Tauan e o Bruno aparecem falando; entram,
ficam TARJA_DUR s e saem (TARJAS). Quem só fala em off não ganha tarja.
Trilha: gerada aqui mesmo (sem direito autoral): um fundo grave e tenso até a virada, depois um fundo claro com um
arpejo suave; abaixa sozinha quando alguém fala (sidechain) e sobe nos respiros.
Legendas: o Whisper transcreve o áudio final e o texto revisado de cada fala é casado com os tempos das palavras
(mesmo método do videos/gera_legendas.py); sai PITCH_LEGENDAS.srt (para o YouTube) e a legenda queimada no vídeo.

Uso:   py -3.12 monta_pitch.py            (refaz tudo)
       py -3.12 monta_pitch.py junta      (só junta os blocos já prontos, refaz trilha, legendas e o final)
Saída: entrega_senai/04_pitch/PITCH_FINAL.mp4 e PITCH_LEGENDAS.srt; blocos em edicao/montagem/
"""
import difflib, json, os, re, shutil, subprocess, sys, unicodedata
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy.ndimage import gaussian_filter
from scipy.signal import butter, fftconvolve, sosfilt

AQUI = os.path.dirname(os.path.abspath(__file__))
PITCH = os.path.dirname(AQUI)
M = os.path.join(AQUI, 'montagem')
os.makedirs(M, exist_ok=True)
W, H, FPS, SR = 1280, 720, 24, 48000
FUNDE = 0.5
FONTE = 'C:/Windows/Fonts/'
ENC = ['-c:v', 'libx264', '-crf', '16', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-r', str(FPS)]
AUD = ['-c:a', 'aac', '-b:a', '192k', '-ar', str(SR), '-ac', '2']

p = lambda *a: os.path.join(PITCH, *a)
e = lambda *a: os.path.join(AQUI, *a)
m = lambda *a: os.path.join(M, *a)

# textos revisados (o que cada um falou), na ordem do vídeo
TEXTOS = [
    'Imagine 50 produtos eletrônicos ligados dentro de uma câmara, indo de 20 graus negativos a 60 positivos. '
    'Um deles falha às 3 da manhã e ninguém vê.',
    'Foi esse desafio que a Ensaios & Controle Tech nos trouxe: cabine comandada por Arduino, mas sem monitoramento '
    'remoto e sem registro. A falha só aparece no fim do ciclo e o ensaio inteiro é refeito.',
    'A nossa proposta: manter o Arduino no controle e acrescentar um ESP32 para a conectividade. E, como a cabine real '
    'não pode parar, construímos primeiro um gêmeo digital: uma réplica 3D completa, com peças comerciais reais.',
    'Cada um dos dispositivos tem seu próprio disjuntor e um medidor de energia. O ESP32 capta os dados enviados pelo '
    'medidor de energia utilizando a rede RS-485 e passa esses dados para um dashboard ao vivo. No painel de controle, '
    'o botão de emergência e o limitador de temperatura ficam ligados diretamente no hardware, sem risco de travamento '
    'no software.',
    'No gêmeo digital, a cabine funciona como a de verdade: os disjuntores ligam em sequência, a temperatura e os ciclos '
    'são programados na tela de toque, e o dashboard mostra, em tempo real, o consumo de cada posição. E dá para simular '
    'falhas, como um ventilador travado ou um relé em curto, sem nenhum risco para equipamento ou para operador.',
    'Na simulação, o controle segurou um desvio de menos de meio grau. Dos 50 produtos testados, exatamente 2 foram '
    'encontrados com defeito, com hora, motivo e data.',
    'Cada produto ganha o seu histórico: temperatura, consumo e o momento exato da falha. É o registro e a '
    'rastreabilidade que a empresa pediu. E o diagnóstico sai na hora, não no fim do ciclo.',
    'Trocar tudo por uma câmara climática nova, dentro da norma, custaria dezenas de milhares de reais.',
    'Como o painel e a câmara já existem, a modernização custa cerca de 5 mil reais, uns 100 reais por posição, e cada '
    'ensaio salvo economiza horas de máquina e de mão de obra. Além disso, o gêmeo digital é uma ferramenta de '
    'treinamento, sem risco nenhum.',
    'Somos a equipe de Eletrotécnica da Firjan SENAI.',
]


def roda(cmd, **kw):
    subprocess.run(cmd, check=True, **kw)


def dur(f):
    return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f],
                                capture_output=True, text=True).stdout)


def fonte(nome, tam):
    return ImageFont.truetype(FONTE + nome, tam)


def texto_png(saida, linhas, largura=W, altura=H, fundo=None):
    """PNG transparente com linhas de texto: [(texto, fonte, tamanho, cor, y, alinhamento)]; fundo = (x0,y0,x1,y1,rgba)."""
    img = Image.new('RGBA', (largura, altura), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for f in fundo or []:
        d.rounded_rectangle(f[:4], radius=10, fill=f[4])
    for t, nome, tam, cor, y, al in linhas:
        ft = fonte(nome, tam)
        w = d.textlength(t, font=ft)
        x = (largura - w) / 2 if al == 'c' else al
        sombra = Image.new('RGBA', img.size, (0, 0, 0, 0))
        ImageDraw.Draw(sombra).text((x + 2, y + 2), t, font=ft, fill=(0, 0, 0, 170))
        img = Image.alpha_composite(img, sombra.filter(ImageFilter.GaussianBlur(3)))
        ImageDraw.Draw(img).text((x, y), t, font=ft, fill=cor)
        d = ImageDraw.Draw(img)
    img.save(saida)


def quadros(f, inicio=0.0, n=None):
    cmd = ['ffmpeg', '-v', 'error', '-ss', f'{inicio:.3f}', '-i', f, '-vf', f'fps={FPS},scale={W}:{H}', '-f', 'rawvideo',
           '-pix_fmt', 'rgb24', '-']
    b = subprocess.run(cmd, capture_output=True, check=True).stdout
    q = np.frombuffer(b, np.uint8).reshape(-1, H, W, 3)
    return q[:n] if n else q


def grava(q, saida):
    pr = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r',
                           str(FPS), '-i', '-', *ENC, saida], stdin=subprocess.PIPE)
    for x in q:
        pr.stdin.write(np.ascontiguousarray(x).tobytes())
    pr.stdin.close()
    pr.wait()


# ---------------------------------------------------------------- 1 abertura
VOZ_ABRE, GEMEO_ABRE, FALHA_ABRE = 1.3, 5.8, 5.2      # voz entra; gêmeo entra; o produto falha (s da tomada)


def abertura():
    # o gêmeo de madrugada: mais escuro e azulado, com vinheta; o produto que falha ganha um brilho vermelho pulsando
    g = quadros(e('broll', 'gemeo_cine_abertura_solido.mp4'))
    yy, xx = np.mgrid[0:H, 0:W]
    vin = 1 - 0.55 * (((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2) / 2
    regiao = (xx > 0.2 * W) & (xx < 0.8 * W) & (yy > 0.3 * H) & (yy < 0.88 * H)
    saida = []
    for k, f in enumerate(g):
        f = f.astype(np.float32)
        t = k / FPS
        R, G, B = f[..., 0], f[..., 1], f[..., 2]
        verm = (R > 110) & (R > 1.7 * G) & (R > 1.7 * B) & regiao if t >= FALHA_ABRE else np.zeros((H, W), bool)
        n = f * 0.55
        n[..., 0] *= 0.85
        n[..., 2] = n[..., 2] * 1.18 + 6
        n *= vin[..., None]
        if verm.any():
            n[verm] = f[verm] * np.array([1.25, 0.55, 0.5])
            pulso = (0.65 + 0.35 * np.sin(2 * np.pi * 1.4 * (t - FALHA_ABRE))) * min(1, (t - FALHA_ABRE) / 0.4)
            b1, b2 = gaussian_filter(verm.astype(np.float32), 10), gaussian_filter(verm.astype(np.float32), 34)
            brilho = 0.55 * b1 / b1.max() + 0.45 * b2 / b2.max()        # mesma força, seja qual for o tamanho
            n += brilho[..., None] * np.array([255, 50, 40]) * pulso * 0.85
        saida.append(np.clip(n, 0, 255).astype(np.uint8))
    grava(saida, m('ab_gemeo.mp4'))
    # o laboratório às 3 h, um pouco mais lento (5 s -> 6,4 s, com quadros interpolados) e o letreiro da hora
    roda(['ffmpeg', '-v', 'error', '-y', '-i', p('higgsfield', 'gerados', '1a_abertura_3h_placa.mp4'), '-vf',
          f'setpts=PTS*{(GEMEO_ABRE + FUNDE + 0.25) / 5.0417:.4f},minterpolate=fps={FPS}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,'
          f'scale={W}:{H}', '-an', *ENC, m('ab_noite.mp4')])
    texto_png(m('ab_hora.png'), [('03:00', 'segoeuisl.ttf', 60, (235, 240, 255, 235), 40, 56)])
    total = GEMEO_ABRE + dur(m('ab_gemeo.mp4'))
    fc = (f'[0:v]fade=in:st=0:d=0.8[n0];[2:v]format=rgba,fade=in:st=0.9:d=0.6:alpha=1,fade=out:st=4.4:d=0.8:alpha=1[hora];'
          f'[n0][hora]overlay=0:0:shortest=1[n1];[n1]settb=1/{FPS},fps={FPS}[n];[1:v]settb=1/{FPS},fps={FPS}[g];'
          f'[n][g]xfade=transition=fade:duration={FUNDE + 0.1}:offset={GEMEO_ABRE:.3f},'
          f'fade=out:st={total - 0.7:.3f}:d=0.7,tpad=stop_mode=add:stop_duration=0.35[v];'
          f'[3:a]adelay={int(VOZ_ABRE * 1000)}:all=1,apad,atrim=end={total + 0.35:.3f}[a]')
    roda(['ffmpeg', '-v', 'error', '-y', '-i', m('ab_noite.mp4'), '-i', m('ab_gemeo.mp4'), '-framerate', str(FPS), '-loop', '1', '-i',
          m('ab_hora.png'), '-i', p('videos', 'audio_tratado', '01_bruno_introducao.wav'), '-filter_complex', fc,
          '-map', '[v]', '-map', '[a]', *ENC, *AUD, m('b01_abertura.mp4')])


# ---------------------------------------------------------------- 6, 8, 9 falas novas sobre o gêmeo (voz em off)
# Gravadas pelo Bruno no celular (audio falas novas/), melhoradas por ele (audio_tratado/08..10 .mp3, mesma gravação e
# mesmos tempos) e levadas a -16 LUFS em mono (*_melhorado.wav); os tempos
# das palavras vêm do Whisper (transcricoes/nova_*.json). Cada corte entra quando a frase dele começa.
# corte: (s do áudio em que entra, tomada do gêmeo, s da tomada em que começa, etiqueta no canto)
FALA_A = dict(audio='08_A_gemeo_em_acao_melhorado', de=0.4, ate=24.3, saida='b06_gemeo_em_acao', cortes=[
    (0.4, 'gemeo_cine_acao_solido.mp4', 0.0, 'Gêmeo digital 3D'),                                 # "a cabine funciona como a de verdade"
    (4.7, 'gemeo_cine_disjuntores_solido.mp4', 0.45, '50 disjuntores, um por posição'),            # "os disjuntores ligam em sequência"
    (7.0, 'gemeo_cine_ihm_solido.mp4', 0.3, 'IHM touch: receitas de ensaio'),                     # "programados na tela de toque"
    (10.8, 'gemeo_cine_tv_solido.mp4', 0.3, 'Dashboard: consumo de cada posição (PZEM-016)'),      # "o dashboard mostra..."
    (15.3, 'gemeo_cine_falhas_solido.mp4', 0.0, 'Falhas simuladas: ventilador parado · SSR em curto'),  # ventilador 17,8 s; relé 19,6 s
])
FALA_B = dict(audio='09_B_rastreabilidade_melhorado', de=0.5, ate=14.2, saida='b08_rastreabilidade', cortes=[
    (0.5, 'gemeo_historico.mp4', 0.0, None),                     # gera_historico.py: já acompanha a fala a partir de 0,5 s
])
FALA_C = dict(audio='10_C_camara_nova_melhorado', de=0.6, ate=8.7, saida='b09_camara_nova', cortes=[
    (0.6, 'gemeo_cine_camara_solido.mp4', 0.0, None),
], letreiro=(3.0, [('Câmara climática nova (norma IEC 60068-2)', 'seguisb.ttf', 30, (255, 255, 255, 255), 52, 'c'),
                   ('dezenas de milhares de reais', 'segoeuib.ttf', 34, (255, 196, 90, 255), 94, 'c')],
                  [(250, 40, 1030, 146, (5, 15, 30, 175))]))
CORTE_FUNDE = 0.25


def etiqueta(saida, texto):
    ft = fonte('seguisb.ttf', 24)
    lg = ImageDraw.Draw(Image.new('RGBA', (1, 1))).textlength(texto, font=ft)
    texto_png(saida, [(texto, 'seguisb.ttf', 24, (255, 255, 255, 255), 40, 52)], fundo=[(36, 34, 36 + lg + 32, 78, (5, 15, 30, 170))])


def fala_gemeo(F):
    """Bloco de voz em off sobre tomadas do gêmeo: cortes com fusão curta, etiqueta em cada um, letreiro opcional."""
    a0, a1, cortes = F['de'], F['ate'], F['cortes']
    n = int(round((a1 - a0) * FPS))
    cache = {}

    def q(k, t):                                   # quadro do corte k no instante t do áudio (congela no fim da tomada)
        if k not in cache:
            for j in [j for j in cache if j < k - 1]:
                del cache[j]
            cache[k] = quadros(e('broll', cortes[k][1]))
        f = cache[k]
        return f[min(int(round((t - cortes[k][0] + cortes[k][2]) * FPS)), len(f) - 1)].astype(np.float32)

    def rgba(png):
        x = np.asarray(Image.open(png).convert('RGBA'), np.float32)
        return x[..., :3], x[..., 3:] / 255
    etq = []
    for k, c in enumerate(cortes):
        if c[3]:
            etiqueta(m(f'{F["saida"]}_etq{k}.png'), c[3])
            etq.append(rgba(m(f'{F["saida"]}_etq{k}.png')))
        else:
            etq.append(None)
    let = None
    if F.get('letreiro'):
        t_let, linhas, fundo = F['letreiro']
        texto_png(m(f'{F["saida"]}_letreiro.png'), linhas, fundo=fundo)
        let = (t_let, *rgba(m(f'{F["saida"]}_letreiro.png')))

    def gera():
        for i in range(n):
            t = a0 + i / FPS
            k = max(j for j, c in enumerate(cortes) if c[0] <= t + 1e-6)
            x = q(k, t)
            u = (t - cortes[k][0]) / CORTE_FUNDE
            if k > 0 and u < 1:
                x = q(k - 1, t) * (1 - u) + x * u
            # etiqueta: entra 0,3 s depois do corte, sai 0,3 s antes do próximo
            fim = cortes[k + 1][0] if k + 1 < len(cortes) else a1
            if etq[k] is not None:
                al = np.clip(min((t - cortes[k][0] - 0.3) / 0.3, (fim - 0.3 - t) / 0.3), 0, 1)
                if al > 0:
                    x = x * (1 - etq[k][1] * al) + etq[k][0] * etq[k][1] * al
            if let:
                al = np.clip(min((t - let[0]) / 0.4, (a1 - 0.2 - t) / 0.4), 0, 1)
                if al > 0:
                    x = x * (1 - let[2] * al) + let[1] * let[2] * al
            yield x.clip(0, 255).astype(np.uint8)
    grava(gera(), m(F['saida'] + '_v.mp4'))
    d = n / FPS
    roda(['ffmpeg', '-v', 'error', '-y', '-i', m(F['saida'] + '_v.mp4'), '-i', p('videos', 'audio_tratado', F['audio'] + '.wav'),
          '-filter_complex', f'[1:a]atrim=start={a0:.3f}:end={a1:.3f},asetpts=PTS-STARTPTS,afade=in:d=0.05,'
          f'afade=out:st={d - 0.25:.3f}:d=0.25,aresample={SR},apad,atrim=end={d:.3f}[a]',
          '-map', '0:v', '-map', '[a]', '-c:v', 'copy', *AUD, m(F['saida'] + '.mp4')])


def falas_gemeo():
    for F in (FALA_A, FALA_B, FALA_C):
        fala_gemeo(F)


# ---------------------------------------------------------------- 7 Tauan: inserção do dashboard
# Em 4,6-8,1 s do vídeo do Tauan (Veo) a TV some do lado direito dele, aparece flutuando e volta do outro lado. Por cima
# desse trecho entra o dashboard do gêmeo com o resultado (48 aprovados, 2 reprovados), na hora em que ele diz
# "Dos 50 produtos testados, exatamente 2..."; a voz dele continua.
TAUAN_INS = (4.55, 8.10)                  # s do vídeo do Tauan
TAUAN_JANELAS = [(0.0, 0, 0, 1920), (0.35, 0, 0, 1920), (3.2, 1470, 400, 450), (9.0, 1470, 400, 450)]   # (s da inserção, x, y, w) da tela


def tauan():
    import cv2
    foto = cv2.cvtColor(cv2.imdecode(np.fromfile(e('broll', 'cine_novo', 'hist_1_grade.png'), np.uint8), cv2.IMREAD_COLOR),
                        cv2.COLOR_BGR2RGB)
    meia = cv2.resize(foto, (foto.shape[1] // 2, foto.shape[0] // 2), interpolation=cv2.INTER_AREA)

    def janela(t):
        for a, b in zip(TAUAN_JANELAS, TAUAN_JANELAS[1:]):
            if t <= b[0]:
                u = np.clip((t - a[0]) / (b[0] - a[0]), 0, 1)
                u = u * u * (3 - 2 * u)
                return np.array(a[1:], float) * (1 - u) + np.array(b[1:], float) * u
        return np.array(TAUAN_JANELAS[-1][1:], float)

    def recorte(x, y, w):                 # (x, y, w) em px da tela 1920 x 1080; a foto é 2x
        img, k = (meia, 1) if W / (w * 2) < 0.75 else (foto, 2)
        s = W / (w * k)
        M = np.float32([[s, 0, -x * k * s], [0, s, -y * k * s]])
        return cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)

    etiqueta(m('tauan_etq.png'), 'Simulação: 48 aprovados · 2 reprovados (posições 03 e 09)')
    ex = np.asarray(Image.open(m('tauan_etq.png')).convert('RGBA'), np.float32)
    etq, al_e = ex[..., :3], ex[..., 3:] / 255
    v = quadros(e('sincronizados', 'tauan.mp4'))
    a, b = TAUAN_INS
    FD = 0.25

    def gera():
        for i, f in enumerate(v):
            t = i / FPS
            if a - FD < t < b + FD:
                al = np.clip(min((t - (a - FD)) / FD, (b + FD - t) / FD), 0, 1)
                q = recorte(*janela(t - a))
                ae = np.clip(min((t - a - 0.4) / 0.3, (b - 0.2 - t) / 0.3), 0, 1)
                q = q * (1 - al_e * ae) + etq * al_e * ae
                f = (f * (1 - al) + q * al).clip(0, 255).astype(np.uint8)
            yield f
    grava(gera(), m('b07_tauan_v.mp4'))
    roda(['ffmpeg', '-v', 'error', '-y', '-i', m('b07_tauan_v.mp4'), '-i', e('sincronizados', 'tauan.mp4'), '-map', '0:v', '-map', '1:a',
          '-c:v', 'copy', *AUD, '-shortest', m('b07_tauan.mp4')])


# ---------------------------------------------------------------- (antigo 6) respiro (a TV), sem voz: fora da montagem
def respiro():
    texto_png(m('tv_letreiro.png'), [('O ensaio acelerado no gêmeo: cada falha aparece na hora,', 'seguisb.ttf', 30,
                                      (255, 255, 255, 255), 584, 'c'),
                                     ('com a posição e o motivo.', 'seguisb.ttf', 30, (120, 220, 255, 255), 624, 'c')],
              fundo=[(160, 572, 1120, 672, (5, 15, 30, 170))])
    d = dur(e('broll', 'gemeo_cine_tv_solido.mp4'))
    roda(['ffmpeg', '-v', 'error', '-y', '-i', e('broll', 'gemeo_cine_tv_solido.mp4'), '-framerate', str(FPS), '-loop', '1', '-i',
          m('tv_letreiro.png'), '-filter_complex',
          f'[1:v]format=rgba,fade=in:st=0.8:d=0.5:alpha=1,fade=out:st={d - 0.9:.2f}:d=0.5:alpha=1[t];'
          f'[0:v]scale={W}:{H}[b];[b][t]overlay=0:0:shortest=1[v]', '-map', '[v]', '-t', f'{d:.3f}', *ENC, m('b06_respiro_tv.mp4')])


# ---------------------------------------------------------------- 9 fechamento
# FECHAMENTO = 'gemini': os cinco juntos no laboratório, de corpo inteiro. O vídeo é do Gemini (começou da montagem com as
#   fotos reais, final_equipe/equipe_flow_inicio.png); os rostos do Gilberson, do Tauan e do Pedro foram trocados no
#   Genjutsu (final_equipe/cola_rostos.py), as placas da parede recolocadas (final_equipe/conserta_placas.py) e o
#   membro central passa à frente dos vizinhos (final_equipe/prioriza_membro_meio.py).
#   A voz é a real: o vídeo anda mais rápido ou mais devagar por trechos para cada parte da frase do Bruno cair na boca
#   (pontos medidos com o Whisper e o volume da fala nos dois áudios) e o "Obrigado!" é o coro das quatro gravações.
# FECHAMENTO = 'separado': cada um recortado e posto, afastado dos outros, no fundo limpo do laboratório
#   (final_equipe/separado/: fundo_e_inicio.py e compoe_separado.py). O Bruno vem de um vídeo novo do Gemini, só dele,
#   reduzido à altura certa; os quatro colegas vêm do take 'gemini'. A voz é a gravação nova do Bruno (frase + "Obrigado!",
#   11_bruno_final_melhorado) e o vídeo anda mais rápido ou mais devagar por trechos para a boca cair em cada palavra;
#   o "Obrigado!" do Gilberson, do Pedro e do Tauan entra junto, em coro.
# FECHAMENTO = 'grupo': a versão anterior (cinco do Flow, meio corpo, rostos trocados juntos).
# FECHAMENTO = 'grade': o Bruno gravado no SENAI e os quatro "Obrigado!" num quadro 2 x 2.
FECHAMENTO = 'separado'
# (s no vídeo do Gemini do Bruno, s no bloco): começo do trecho, "Somos", "equipe", "eletrotécnica", "Firjan",
# fim da frase, "Obrigado!" e o fim dele. Medidos com o Whisper e o silêncio nos dois áudios.
# o "O" do "Obrigado!" é fraco: o começo dele foi visto na boca (Gemini 4,90 s) e no volume da gravação (5,80 s)
SEPARADO_MAPA = [(0.89, 0.0), (1.39, 0.50), (1.86, 0.96), (2.38, 1.48), (3.54, 2.38), (4.52, 3.12), (4.90, 3.92),
                 (5.80, 4.48)]
SEPARADO_OBR = 3.92                            # "Obrigado!" no bloco
SEPARADO_FRASE = ('11_bruno_final_melhorado', 1.88 + 0.05, 7.03)   # frase e "Obrigado!" (s no arquivo)
# (s no vídeo do Gemini, s no bloco): começo do trecho trocado, começo da frase, "Eletrotécnica", "Firjan", fim da frase
GEMINI_MAPA = [(1.2083, 0.0), (1.50, 0.70), (2.54, 1.57), (3.68, 2.45), (4.60, 3.19)]
GEMINI_OBR = 3.19 + (5.35 - 4.60)              # "Obrigado!" no bloco (depois da frase o vídeo anda normal)
GEMINI_FRASE = ('07a_bruno_somos_a_equipe', 2.47 - 0.70, 5.10)   # o áudio começa 0,70 s antes da fala
GRUPO_LENTO, GRUPO_ATE = 1.18, 2.60            # (versão 'grupo') fator e fim (s do clipe) do trecho mais lento
GRUPO_FRASE = 0.30 * GRUPO_LENTO               # a boca do Bruno começa a frase aqui (s do bloco)
GRUPO_OBR = GRUPO_ATE * GRUPO_LENTO + (3.13 - GRUPO_ATE)       # "Obrigado!" de todos (s do bloco)
# voz real: (arquivo, início da fala no arquivo, fim)
GRUPO_FRASE_AUDIO = ('07a_bruno_somos_a_equipe', 2.47, 5.10)
GRUPO_OBRIGADOS = [('07b_bruno_obrigado', 2.96, 3.75), ('07c_gilberson_obrigado', 3.04, 3.72),
                   ('07d_pedro_obrigado', 1.72, 2.25), ('07e_tauan_obrigado', 5.62, 6.48)]


def fechamento():
    if FECHAMENTO == 'grade':
        return fechamento_grade()
    at = lambda n: p('videos', 'audio_tratado', n + '.wav')
    obrigados = GRUPO_OBRIGADOS
    if FECHAMENTO in ('gemini', 'separado'):
        if FECHAMENTO == 'gemini':
            v, mapa = e('final_equipe', 'gemini_rostos_centro_frente.mp4'), GEMINI_MAPA
        else:
            v, mapa = e('final_equipe', 'separado', 'separado_1080.mp4'), SEPARADO_MAPA
            obrigados = [o for o in GRUPO_OBRIGADOS if not o[0].startswith('07b_bruno')]   # o dele está na gravação
        t0 = mapa[0][0]
        pontos = mapa + [(t0 + dur(v), mapa[-1][1] + t0 + dur(v) - mapa[-1][0])]
        segs = []
        for k, ((ga, ba), (gb, bb)) in enumerate(zip(pontos[:-1], pontos[1:])):
            segs.append(f'[s{k}]trim={ga - t0:.4f}:{gb - t0:.4f},setpts={(bb - ba) / (gb - ga):.4f}*(PTS-STARTPTS)[t{k}]')
        nseg = len(segs)
        vf = (f'[0:v]split={nseg}' + ''.join(f'[s{k}]' for k in range(nseg)) + ';' + ';'.join(segs) + ';' +
              ''.join(f'[t{k}]' for k in range(nseg)) + f'concat=n={nseg}:v=1:a=0,framerate=fps={FPS},scale={W}:{H},setsar=1[v]')
        d, atraso = pontos[-1][1], 0.0
        nome, ini, fim = GEMINI_FRASE if FECHAMENTO == 'gemini' else SEPARADO_FRASE
        obr = GEMINI_OBR if FECHAMENTO == 'gemini' else SEPARADO_OBR
    else:
        v = e('final_equipe', 'grupo_genjutsu_placas.mp4')
        d = GRUPO_ATE * GRUPO_LENTO + dur(v) - GRUPO_ATE
        vf = (f'[0:v]split=2[v1][v2];[v1]trim=0:{GRUPO_ATE},setpts={GRUPO_LENTO}*(PTS-STARTPTS),framerate=fps={FPS}[l];'
              f'[v2]trim=start={GRUPO_ATE},setpts=PTS-STARTPTS[n];[l][n]concat=n=2:v=1:a=0,fps={FPS},scale={W}:{H},setsar=1[v]')
        (nome, ini, fim), obr, atraso = GRUPO_FRASE_AUDIO, GRUPO_OBR, GRUPO_FRASE
    ent = ['-i', v, '-i', at(nome)]
    fc = [vf, f'[1:a]atrim=start={ini - 0.05:.3f}:end={fim:.3f},asetpts=PTS-STARTPTS,afade=in:d=0.04,'
              f'afade=out:st={fim - ini - 0.1:.3f}:d=0.15,aresample={SR},adelay={int(max(atraso - 0.05, 0) * 1000)}:all=1[f]']
    mix = ['[f]']
    for k, (n, a0, a1) in enumerate(obrigados):
        ent += ['-i', at(n)]
        fc.append(f'[{2 + k}:a]atrim=start={a0 - 0.04:.3f}:end={a1:.3f},asetpts=PTS-STARTPTS,afade=in:d=0.03,'
                  f'afade=out:st={a1 - a0 - 0.08:.3f}:d=0.12,loudnorm=I=-19:TP=-3,aresample={SR},'
                  f'adelay={int((obr - 0.04) * 1000)}:all=1[o{k}]')
        mix.append(f'[o{k}]')
    fc.append(f'{"".join(mix)}amix=inputs={len(mix)}:normalize=0:duration=longest,apad,atrim=end={d:.3f},'
              f'afade=out:st={d - 0.3:.3f}:d=0.3[a]')
    roda(['ffmpeg', '-v', 'error', '-y', *ent, '-filter_complex', ';'.join(fc), '-map', '[v]', '-map', '[a]',
          '-t', f'{d:.3f}', *ENC, *AUD, m('b09_fechamento.mp4')])


def obrigados_legenda(ini9):
    """(início, fim) de cada legenda "Obrigado!" no vídeo final"""
    if FECHAMENTO in ('gemini', 'grupo', 'separado'):
        o = {'gemini': GEMINI_OBR, 'grupo': GRUPO_OBR, 'separado': SEPARADO_OBR}[FECHAMENTO]
        return [(ini9 + o - 0.1, ini9 + o + 1.2)]
    fe = ini9 + (EQUIPE_FIM - EQUIPE_INI) - 0.4             # o quadro 2 x 2 começa aqui
    return [(fe + VEZ + k * PASSO - 0.1, fe + VEZ + k * PASSO + 1.05) for k in range(4)]


# ---------------------------------------------------------------- 9 fechamento (versão anterior, em grade)
# clipe, onde a pessoa está (centro x, de 1920) e o instante do "Obrigado!" (s do clipe)
OBRIGADOS = [('07c_gilberson_obrigado', 'Gilberson do Valle', 1035, 2.90, 0.80),
             ('07b_bruno_obrigado', 'Bruno Garro Alves', 960, 2.90, 0.70),
             ('07d_pedro_obrigado', 'Pedro H. B. Inacio da Silva', 1040, 1.70, 0.55),
             ('07e_tauan_obrigado', 'Tauan Canuto Ribeiro', 1020, 5.80, 0.65)]
VEZ, PASSO, GRADE = 0.6, 1.25, 6.6          # 1º "Obrigado!" (s do quadro 2 x 2), intervalo, duração do quadro
EQUIPE_INI, EQUIPE_FIM = 1.75, 5.45         # trecho usado do "Somos a equipe..." (s do clipe)
# (a versão com os cinco juntos no laboratório, animada no Seedance 2.0 Mini, ficou ruim e saiu: final_equipe/)


def fechamento_grade():
    vt = lambda n: p('videos', 'videos_tratados', n + '.mp4')
    at = lambda n: p('videos', 'audio_tratado', n + '.wav')
    eq = EQUIPE_FIM - EQUIPE_INI
    # "Somos a equipe...": o vídeo real inteiro (ele de corpo inteiro, de braços abertos)
    roda(['ffmpeg', '-v', 'error', '-y', '-ss', f'{EQUIPE_INI}', '-t', f'{eq:.3f}', '-i', vt('07a_bruno_somos_a_equipe'),
          '-ss', f'{EQUIPE_INI}', '-t', f'{eq:.3f}', '-i', at('07a_bruno_somos_a_equipe'), '-filter_complex',
          f'[0:v]fps={FPS},scale={W}:{H},setsar=1[v];[1:a]afade=in:d=0.08,afade=out:st={eq - 0.15:.3f}:d=0.15[a]',
          '-map', '[v]', '-map', '[a]', *ENC, *AUD, m('fe_equipe.mp4')])
    # o quadro 2 x 2: cada um diz "Obrigado!" na sua vez; quem não está falando fica um pouco apagado
    ent, fc, mix = [], [], []
    for k, (nome, rotulo, cx, fala, dfala) in enumerate(OBRIGADOS):
        vez = VEZ + k * PASSO
        desl = fala - vez                                    # onde o clipe começa para a fala cair na vez dele
        ent += ['-i', vt(nome)]
        x0 = int(min(max(cx - 720, 0), 1920 - 1440))
        fim_todos = VEZ + 3 * PASSO + 0.9
        apaga = (f"eq=brightness=-0.13:saturation=0.6:"
                 f"enable='not(between(t,{vez - 0.2:.2f},{vez + dfala + 0.25:.2f})+gte(t,{fim_todos:.2f}))'")
        # a pessoa não congela: o clipe vai e volta (ida, volta, ida); se a fala vem cedo, começa voltando
        a0 = max(desl, 0.0)
        seg = f'trim=start={a0:.3f},setpts=PTS-STARTPTS'
        pre = f'[p{k}]trim=end={-desl:.3f},setpts=PTS-STARTPTS,reverse[pr{k}];' if desl < 0 else ''
        fc.append(f'[{k}:v]fps={FPS},split=4[s{k}][r{k}][t{k}][p{k}];' + pre +
                  f'[s{k}]{seg}[f{k}];[r{k}]{seg},reverse[rv{k}];[t{k}]{seg}[f2{k}];' +
                  (f'[pr{k}]' if desl < 0 else '') + f'[f{k}][rv{k}][f2{k}]concat=n={4 if desl < 0 else 3}:v=1:a=0,' +
                  f'trim=duration={GRADE:.3f},setpts=PTS-STARTPTS,crop=1440:810:{x0}:40,scale=636:356,setsar=1,{apaga}[q{k}]')
        if desl >= 0:
            fc[-1] = fc[-1].replace(f'[{k}:v]fps={FPS},split=4[s{k}][r{k}][t{k}][p{k}];', f'[{k}:v]fps={FPS},split=3[s{k}][r{k}][t{k}];')
    for k, (nome, rotulo, cx, fala, dfala) in enumerate(OBRIGADOS):
        ent += ['-i', at(nome)]
        vez = VEZ + k * PASSO
        a0 = fala - 0.12
        fc.append(f'[{4 + k}:a]atrim=start={a0:.3f}:end={fala + dfala + 0.2:.3f},asetpts=PTS-STARTPTS,'
                  f'afade=in:d=0.04,afade=out:st={dfala + 0.17:.3f}:d=0.15,loudnorm=I=-16:TP=-2,aresample={SR},'
                  f'adelay={int((vez - 0.12) * 1000)}:all=1[o{k}]')
        mix.append(f'[o{k}]')
    # nomes embaixo de cada quadro
    linhas = []
    for k, (_, rotulo, *_r) in enumerate(OBRIGADOS):
        cx, cy = (k % 2) * 640 + 320, (k // 2) * 360 + 360
        f = fonte('seguisb.ttf', 24)
        w = ImageDraw.Draw(Image.new('RGBA', (1, 1))).textlength(rotulo, font=f)
        linhas.append((rotulo, 'seguisb.ttf', 24, (255, 255, 255, 255), cy - 44, int(cx - w / 2)))
    caixas = [((k % 2) * 640 + 320 - 190, (k // 2) * 360 + 360 - 50, (k % 2) * 640 + 320 + 190, (k // 2) * 360 + 360 - 10,
               (5, 15, 30, 150)) for k in range(4)]
    texto_png(m('fe_nomes.png'), linhas, fundo=caixas)
    fc.append(f'color=c=0x05101e:s={W}x{H}:r={FPS}:d={GRADE:.3f}[fundo];'
              f'[fundo][q0]overlay=2:2[g0];[g0][q1]overlay=642:2[g1];[g1][q2]overlay=2:362[g2];[g2][q3]overlay=642:362[g3];'
              f'[{8}:v]format=rgba[nomes];[g3][nomes]overlay=0:0:shortest=1[v];'
              f'{"".join(mix)}amix=inputs=4:normalize=0:duration=longest,apad,atrim=end={GRADE:.3f}[a]')
    roda(['ffmpeg', '-v', 'error', '-y', *ent, '-framerate', str(FPS), '-loop', '1', '-i', m('fe_nomes.png'), '-filter_complex', ';'.join(fc),
          '-map', '[v]', '-map', '[a]', '-t', f'{GRADE:.3f}', *ENC, *AUD, m('fe_grade.mp4')])
    roda(['ffmpeg', '-v', 'error', '-y', '-i', m('fe_equipe.mp4'), '-i', m('fe_grade.mp4'), '-filter_complex',
          f'[0:v]settb=1/{FPS}[a0];[1:v]settb=1/{FPS}[b0];[a0][b0]xfade=transition=fade:duration=0.4:offset={eq - 0.4:.3f}[v];'
          f'[0:a][1:a]acrossfade=d=0.15[a]', '-map', '[v]', '-map', '[a]', *ENC, *AUD, m('b09_fechamento.mp4')])


# ---------------------------------------------------------------- 0 abertura: a demanda e a equipe
INTRO = 6.0


def intro():
    texto_png(m('in_texto.png'), [
        ('PROJETO INTEGRADOR 2026/01  ·  DEMANDA 6.01 03', 'seguisb.ttf', 22, (90, 216, 255, 255), 96, 'c'),
        ('Implementação de Sistema de Controle Inteligente', 'segoeuib.ttf', 40, (255, 255, 255, 255), 140, 'c'),
        ('com ESP32 para Cabine Climatizada', 'segoeuib.ttf', 40, (255, 255, 255, 255), 192, 'c'),
        ('Empresa demandante: Ensaios & Controle Tech', 'segoeui.ttf', 26, (225, 235, 245, 255), 262, 'c'),
        ('EQUIPE DE ELETROTÉCNICA  ·  FIRJAN SENAI SESI', 'seguisb.ttf', 24, (255, 196, 90, 255), 350, 'c'),
        ('Apresentadores', 'segoeuisl.ttf', 22, (190, 205, 225, 255), 398, 'c'),
        ('Bruno Garro Alves  ·  Gilberson do Valle  ·  Leonardo Efísio da Silva', 'segoeui.ttf', 26, (245, 248, 252, 255), 432, 'c'),
        ('Pedro Henrique B. Inacio da Silva  ·  Tauan Canuto Ribeiro', 'segoeui.ttf', 26, (245, 248, 252, 255), 470, 'c'),
        ('Professor: Edgar Ferreira Barbosa', 'seguisb.ttf', 26, (255, 255, 255, 255), 540, 'c'),
        ('Técnico em Eletrotécnica', 'segoeuil.ttf', 22, (205, 216, 232, 255), 580, 'c'),
    ])
    roda(['ffmpeg', '-v', 'error', '-y', '-i', e('broll', 'gemeo_cine_acao_solido.mp4'), '-framerate', str(FPS), '-loop', '1', '-i', m('in_texto.png'),
          '-filter_complex',
          f'[0:v]scale={W}:{H},setpts=PTS*1.3,tpad=stop_mode=clone:stop_duration=3,trim=duration={INTRO},gblur=sigma=12,'
          f'eq=brightness=-0.30:saturation=0.6,drawbox=c=0x030a16@0.62:t=fill,colorbalance=bs=0.10:bm=0.06,fade=in:d=0.6[b];'
          f'[1:v]format=rgba,fade=in:st=0.3:d=0.7:alpha=1[t];[b][t]overlay=0:0:shortest=1[v]',
          '-map', '[v]', '-t', f'{INTRO}', *ENC, m('b00_intro.mp4')])


# ---------------------------------------------------------------- tarjas de nome (estilo telejornal)
# entram quando a pessoa aparece falando, ficam TARJA_DUR s e saem (não ficam na tela o tempo todo)
FORMACAO = 'Estudante do Técnico em Eletrotécnica  ·  Firjan SENAI SESI'
TARJAS = [  # (vídeo de entrada, saída, nome, s do bloco em que entra)
    (e('sincronizados', 'gilber.mp4'), 'b02_gilber_tarja.mp4', 'Gilberson do Valle', 1.0),
    (e('sincronizados', 'pedro_final.mp4'), 'b05_pedro_tarja.mp4', 'Pedro Henrique B. Inacio da Silva', 0.8),
    (m('b07_tauan.mp4'), 'b07_tauan_tarja.mp4', 'Tauan Canuto Ribeiro', 0.6),
    (e('higgsfield', 'bruno_genjutsu_lite_final.mp4'), 'b10_bruno_tarja.mp4', 'Bruno Garro Alves', 0.8),
]
TARJA_DUR, TARJA_X, TARJA_Y = 3.6, 48, 500          # y: acima da legenda


def tarja_png(saida, nome):
    f1, f2 = fonte('segoeuib.ttf', 30), fonte('segoeui.ttf', 19)
    d = ImageDraw.Draw(Image.new('RGBA', (1, 1)))
    l1, l2 = d.textlength(nome, font=f1) + 44, d.textlength(FORMACAO, font=f2) + 44
    lg = int(max(l1, l2)) + 10
    img = Image.new('RGBA', (lg + 20, 110), (0, 0, 0, 0))
    sombra = Image.new('RGBA', img.size, (0, 0, 0, 0))
    ImageDraw.Draw(sombra).rectangle((4, 6, lg + 4, 96), fill=(0, 0, 0, 120))
    img = Image.alpha_composite(img, sombra.filter(ImageFilter.GaussianBlur(6)))
    d = ImageDraw.Draw(img)
    d.rectangle((0, 0, lg, 54), fill=(10, 72, 150, 240))             # faixa azul: o nome
    d.rectangle((0, 54, lg, 92), fill=(245, 247, 250, 240))          # faixa clara: a formação
    d.rectangle((0, 0, 7, 92), fill=(255, 150, 30, 255))             # filete laranja
    d.text((24, 7), nome, font=f1, fill=(255, 255, 255, 255))
    d.text((24, 61), FORMACAO, font=f2, fill=(20, 35, 60, 255))
    img.save(saida)


def tarjas():
    for ent, sai, nome, t0 in TARJAS:
        png = m(sai.replace('.mp4', '.png'))
        tarja_png(png, nome)
        t1 = t0 + TARJA_DUR
        # desliza da esquerda (0,4 s, suave) e volta para a esquerda no fim
        u_in = f'min(max((t-{t0})/0.4,0),1)'
        u_out = f'min(max((t-{t1 - 0.4})/0.4,0),1)'
        ease = lambda u: f'(({u})*({u})*(3-2*({u})))'
        x = f'{TARJA_X}-(w+{TARJA_X})*(1-{ease(u_in)})-(w+{TARJA_X})*{ease(u_out)}'
        roda(['ffmpeg', '-v', 'error', '-y', '-i', ent, '-framerate', str(FPS), '-loop', '1', '-i', png, '-filter_complex',
              f"[0:v]fps={FPS},scale={W}:{H},setsar=1[b];[1:v]format=rgba[t];"
              f"[b][t]overlay=x='{x}':y={TARJA_Y}:enable='between(t,{t0},{t1})':shortest=1[v]",
              '-map', '[v]', '-map', '0:a', '-c:a', 'copy', *ENC, m(sai)])


# ---------------------------------------------------------------- 10 cartela
CARTELA = 9.0                   # tempo para apontar o celular para o QR
QR_URL = ('brunobnhtr.github.io/', 'projeto-integrador-camara-frigorifica')
TXT_L = 900                     # coluna do texto (esquerda); o QR fica na direita, centrado em QR_CX
QR_CX, QR_Y, QR_MARGEM = 1040, 150, 18


def cartela():
    qr_png = m('qr_gemeo.png')
    if not os.path.exists(qr_png):
        sys.exit('falta montagem/qr_gemeo.png: rode antes  <venv pitch_audio>/python.exe gera_qr.py')
    texto_png(m('ct_texto_esq.png'), [
        ('O ensaio deixa de ser cego.', 'segoeuib.ttf', 54, (255, 255, 255, 255), 128, 'c'),
        ('Conheça o nosso gêmeo digital 3D', 'seguisb.ttf', 38, (90, 216, 255, 255), 222, 'c'),
        ('e veja o ensaio acontecer ao vivo.', 'segoeui.ttf', 30, (225, 235, 245, 255), 272, 'c'),
        ('Gêmeo digital de cabine climatizada para ensaios térmicos', 'segoeuisl.ttf', 26, (210, 220, 235, 255), 400, 'c'),
        ('Bruno Garro Alves  ·  Gilberson do Valle  ·  Leonardo Efísio da Silva', 'segoeui.ttf', 24, (240, 244, 250, 255), 458, 'c'),
        ('Pedro Henrique B. Inacio da Silva  ·  Tauan Canuto Ribeiro', 'segoeui.ttf', 24, (240, 244, 250, 255), 492, 'c'),
        ('Instrutor: Edgar Ferreira Barbosa  ·  Técnico em Eletrotécnica  ·  Firjan SENAI', 'segoeuil.ttf', 22,
         (205, 216, 232, 255), 556, 'c'),
        # aviso pedido pela equipe (09/12/2026), vale para o pitch e para o vídeo do protótipo (mesma cartela)
        ('Vídeo produzido com o uso de inteligência artificial.', 'segoeuii.ttf', 20, (170, 185, 205, 255), 606, 'c'),
    ], largura=TXT_L)
    # coluna da direita: cartão branco com o QR, a chamada e o endereço
    qr = Image.open(qr_png).convert('RGBA')
    lado = qr.width + 2 * QR_MARGEM
    x0 = QR_CX - lado // 2
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sombra = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(sombra).rounded_rectangle((x0 + 3, QR_Y + 5, x0 + lado + 3, QR_Y + lado + 5), radius=16, fill=(0, 0, 0, 150))
    img = Image.alpha_composite(img, sombra.filter(ImageFilter.GaussianBlur(8)))
    ImageDraw.Draw(img).rounded_rectangle((x0, QR_Y, x0 + lado, QR_Y + lado), radius=16, fill=(255, 255, 255, 255))
    img.alpha_composite(qr, (x0 + QR_MARGEM, QR_Y + QR_MARGEM))
    img.alpha_composite(Image.open(m('ct_texto_esq.png')), (0, 0))
    y = QR_Y + lado + 16
    for t, nome, tam, cor, dy in [('Aponte a câmera do celular', 'seguisb.ttf', 22, (90, 216, 255, 255), 0),
                                  (QR_URL[0], 'segoeui.ttf', 16, (215, 225, 238, 255), 36),
                                  (QR_URL[1], 'segoeui.ttf', 16, (215, 225, 238, 255), 58)]:
        ft = fonte(nome, tam)
        d = ImageDraw.Draw(img)
        x = QR_CX - d.textlength(t, font=ft) / 2
        s = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(s).text((x + 2, y + dy + 2), t, font=ft, fill=(0, 0, 0, 170))
        img = Image.alpha_composite(img, s.filter(ImageFilter.GaussianBlur(3)))
        ImageDraw.Draw(img).text((x, y + dy), t, font=ft, fill=cor)
    img.save(m('ct_texto.png'))
    roda(['ffmpeg', '-v', 'error', '-y', '-i', e('broll', 'gemeo_cine_leo_solido.mp4'), '-framerate', str(FPS), '-loop', '1', '-i', m('ct_texto.png'),
          '-filter_complex',
          f'[0:v]scale={W}:{H},setpts=PTS*1.15,tpad=stop_mode=clone:stop_duration=4,trim=duration={CARTELA},gblur=sigma=14,eq=brightness=-0.30:saturation=0.6,drawbox=c=0x030a16@0.62:t=fill,'
          f'colorbalance=bs=0.10:bm=0.06[b];[1:v]format=rgba,fade=in:st=0.5:d=0.9:alpha=1[t];'
          f'[b][t]overlay=0:0:shortest=1,fade=out:st={CARTELA - 1.0}:d=1.0[v]',
          '-map', '[v]', '-t', f'{CARTELA}', *ENC, m('b10_cartela.mp4')])


# ---------------------------------------------------------------- trilha (sintetizada)
def trilha(T, virada, respiros, saida):
    """Fundo musical sem direito autoral: grave e tenso até a virada; claro, com arpejo suave, depois."""
    n = int(T * SR)
    t = np.arange(n) / SR
    rng = np.random.default_rng(7)

    def pad(freqs, lfo):
        x = np.zeros(n)
        for f in freqs:
            for dt in (-0.6, 0.0, 0.7):
                x += np.sin(2 * np.pi * (f + dt) * t + rng.uniform(0, 6.28)) / (1 + f / 200)
        return x * (0.75 + 0.25 * np.sin(2 * np.pi * lfo * t))

    escuro = pad([55.0, 82.41, 110.0, 130.81], 0.11)
    escuro += 0.25 * np.sin(2 * np.pi * 41.2 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.9 * t)) ** 4   # pulso grave
    claro = pad([65.41, 98.0, 130.81, 164.81, 196.0, 246.94, 293.66], 0.07)
    # arpejo (100 bpm, colcheias) com decaimento curto
    notas = [523.25, 659.25, 783.99, 987.77, 1174.66, 987.77, 783.99, 659.25]
    arp = np.zeros(n)
    passo = 60 / 100 / 2
    for i, t0 in enumerate(np.arange(virada + 2.0, T, passo)):
        a = int(t0 * SR)
        L = min(int(1.2 * SR), n - a)
        tt = np.arange(L) / SR
        arp[a:a + L] += np.sin(2 * np.pi * notas[i % 8] * tt) * np.exp(-tt * 5) * 0.35
    lp = lambda x, fc: sosfilt(butter(2, fc, 'low', fs=SR, output='sos'), x)
    escuro, claro, arp = lp(escuro, 700), lp(claro, 1800), lp(arp, 3500)
    # subida na virada: ruído filtrado que abre
    sobe = lp(rng.standard_normal(n), 2500) * np.clip((t - (virada - 1.0)) / 2.5, 0, 1) * np.clip((virada + 2.5 - t) / 0.8, 0, 1)
    k = np.clip((t - virada) / 2.0, 0, 1)
    x = escuro / np.abs(escuro).max() * (1 - k) + (claro / np.abs(claro).max() + arp * 0.9) * k + sobe * 0.15
    # reverberação curta
    ir = rng.standard_normal(int(1.6 * SR)) * np.exp(-np.arange(int(1.6 * SR)) / SR * 3.5)
    x = x + fftconvolve(x, ir)[:n] / np.sqrt((ir ** 2).sum()) * 0.35
    # sobe nos respiros (sem voz); entra e sai suave
    nivel = np.full(n, 0.55)
    for a, b in respiros:
        nivel += 0.45 * np.clip(np.minimum((t - a) / 0.8, (b - t) / 0.8), 0, 1)
    x *= nivel * np.clip(t / 1.5, 0, 1) * np.clip((T - t) / 2.0, 0, 1)
    x = x / np.abs(x).max() * 0.5
    st = np.stack([x, np.roll(x, int(0.012 * SR))], 1)
    roda(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_s16le', saida],
         input=st.astype('<f4').tobytes())


# ---------------------------------------------------------------- legendas
MAXC = 46


def norm(s):
    s = unicodedata.normalize('NFD', s.lower())
    return re.sub(r'[^a-z0-9]', '', ''.join(c for c in s if unicodedata.category(c) != 'Mn'))


def ts(x):
    ms = round(max(0.0, x) * 1000)
    return f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}'


def cues(texto, ww):
    """Texto revisado + palavras do Whisper [(palavra, ini, fim)] -> legendas [[ini, fim, texto]] (gera_legendas.py)."""
    tk = texto.split(' ')
    a, b = [norm(x) for x in tk], [norm(w[0]) for w in ww]
    ini, fim = [None] * len(tk), [None] * len(tk)
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if tag == 'equal' or (tag == 'replace' and i2 - i1 == j2 - j1):
            for k in range(i2 - i1):
                ini[i1 + k], fim[i1 + k] = ww[j1 + k][1], ww[j1 + k][2]
        elif tag == 'replace':
            t0, t1 = ww[j1][1], ww[j2 - 1][2]
            for k in range(i2 - i1):
                ini[i1 + k] = t0 + (t1 - t0) * k / (i2 - i1); fim[i1 + k] = t0 + (t1 - t0) * (k + 1) / (i2 - i1)
    for k in range(len(tk)):
        if ini[k] is None:
            pv = next((fim[j] for j in range(k - 1, -1, -1) if fim[j] is not None), None)
            nx = next((ini[j] for j in range(k + 1, len(tk)) if ini[j] is not None), None)
            pv = pv if pv is not None else (nx - 0.3 if nx is not None else 0.0)
            nx = nx if nx is not None else pv + 0.3
            ini[k], fim[k] = pv, nx
    L = lambda c: len(' '.join(tk[i] for i in c))
    fr, cur = [], []
    for k, w in enumerate(tk):
        cur.append(k)
        if re.search(r'[.:!?,]$', w):
            fr.append(cur); cur = []
    if cur:
        fr.append(cur)
    jun = []
    for c in fr:
        if jun and L(jun[-1] + c) <= MAXC and not re.search(r'[.!?]$', tk[jun[-1][-1]]):
            jun[-1] = jun[-1] + c
        else:
            jun.append(c)
    out = []
    for c in jun:
        nn = -(-L(c) // MAXC)
        if nn <= 1:
            out.append(c); continue
        alvo, i0 = L(c) / nn, 0
        for q in range(1, nn):
            melhor = min(range(i0 + 2, len(c) - 1), key=lambda j: abs(L(c[:j]) - alvo * q))
            out.append(c[i0:melhor]); i0 = melhor
        out.append(c[i0:])
    # o Whisper às vezes estica a última palavra pelo silêncio: a legenda não fica mais que o tempo de leitura
    res = []
    for c in out:
        txt = ' '.join(tk[i] for i in c)
        a = ini[c[0]]
        res.append([a, min(max(fim[c[-1]], a + 1.0), a + 1.2 + 0.07 * len(txt)), txt])
    return res


def legendas(video, inicios, obrigados):
    """inicios: instante do vídeo final em que cada fala de TEXTOS começa (só para separar as falas)."""
    import warnings, whisper
    warnings.filterwarnings('ignore')
    r = whisper.load_model('turbo').transcribe(video, language='pt', word_timestamps=True)
    ww = [(w['word'].strip(), w['start'], w['end']) for s in r['segments'] for w in s['words']]
    todas = []
    for k, texto in enumerate(TEXTOS):
        a = inicios[k] - 0.3
        b = inicios[k + 1] - 0.3 if k + 1 < len(inicios) else obrigados[0][0] - 0.1
        todas += cues(texto, [w for w in ww if a <= w[1] < b])
    todas += [[a, b, 'Obrigado!'] for a, b in obrigados]
    todas.sort(key=lambda c: c[0])
    for i in range(len(todas) - 1):                 # sem sobrepor; emenda buracos curtos (a legenda não pisca)
        prox = todas[i + 1][0]
        todas[i][1] = prox if prox - todas[i][1] < 0.3 else min(todas[i][1], prox)
    return todas


def srt(lista):
    return '\n'.join(f'{i}\n{ts(a)} --> {ts(b)}\n{t}\n' for i, (a, b, t) in enumerate(lista, 1))


# ---------------------------------------------------------------- junta tudo
BLOCOS = [  # (arquivo, tem voz?, índice em TEXTOS da fala que começa nele, ou None)
    (m('b00_intro.mp4'), False, None),
    (m('b01_abertura.mp4'), True, 0),
    (m('b02_gilber_tarja.mp4'), True, 1),
    (p('higgsfield', 'gerados', '3a_virada_luzes_corrigida.mp4'), False, None),
    (e('sincronizados', 'leo_proposta.mp4'), True, 2),
    (m('b05_pedro_tarja.mp4'), True, 3),
    (m('b06_gemeo_em_acao.mp4'), True, 4),
    (m('b07_tauan_tarja.mp4'), True, 5),
    (m('b08_rastreabilidade.mp4'), True, 6),
    (m('b09_camara_nova.mp4'), True, 7),
    (m('b10_bruno_tarja.mp4'), True, 8),
    (m('b09_fechamento.mp4'), True, 9),
    (m('b10_cartela.mp4'), False, None),
]


def junta():
    ds = [dur(f) for f, *_ in BLOCOS]
    idx_fechamento = next(k for k, (f, *_r) in enumerate(BLOCOS) if f == m('b09_fechamento.mp4'))
    ini = [0.0]
    for d in ds[:-1]:
        ini.append(ini[-1] + d - FUNDE)
    T = ini[-1] + ds[-1]
    ent, fc, aud = [], [], []
    for k, (f, voz, _) in enumerate(BLOCOS):
        ent += ['-i', f]
        fc.append(f'[{k}:v]fps={FPS},scale={W}:{H},setsar=1,format=yuv420p,settb=1/{FPS}[v{k}]')
        if voz:
            fc.append(f'[{k}:a]aresample={SR},aformat=channel_layouts=stereo,adelay={int(round(ini[k] * 1000))}:all=1[a{k}]')
            aud.append(f'[a{k}]')
    rot = 'v0'
    for k in range(1, len(BLOCOS)):
        transicao = 'fadeblack' if k == idx_fechamento else 'fade'
        fc.append(f'[{rot}][v{k}]xfade=transition={transicao}:duration={FUNDE}:offset={ini[k]:.4f},settb=1/{FPS}[x{k}]')
        rot = f'x{k}'
    # trilha: a virada é o bloco das luzes; respiros = blocos sem voz (a abertura com a demanda, a virada, a cartela)
    respiros = [(ini[k], ini[k] + ds[k]) for k, (_, voz, _) in enumerate(BLOCOS) if not voz]
    virada = next(k for k, (f, *_) in enumerate(BLOCOS) if os.path.basename(f).startswith('3a_virada_luzes'))
    trilha(T, ini[virada] + 0.5, respiros, m('trilha.wav'))
    ent += ['-i', m('trilha.wav')]
    nt = len(BLOCOS)
    fc.append(f'{"".join(aud)}amix=inputs={len(aud)}:normalize=0:duration=longest,apad,atrim=end={T:.4f},asplit=2[voz][voz2]')
    fc.append(f'[{nt}:a]volume=-13dB[tr];[tr][voz2]sidechaincompress=threshold=0.02:ratio=6:attack=40:release=500[trd]')
    fc.append(f'[voz][trd]amix=inputs=2:normalize=0,alimiter=limit=0.9[a]')
    fc.append(f'[{rot}]null[v]')
    seco = m('pitch_sem_legenda.mp4')
    roda(['ffmpeg', '-v', 'error', '-y', *ent, '-filter_complex', ';'.join(fc), '-map', '[v]', '-map', '[a]',
          '-t', f'{T:.4f}', *ENC, *AUD, seco])
    # volume final: -15 LUFS (o YouTube abaixa o que passar de -14)
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', seco, '-af', 'loudnorm=I=-15:TP=-1.5:LRA=11:print_format=json',
                        '-f', 'null', '-'], capture_output=True)
    mm = json.loads(re.findall(r'\{[^{}]*"input_i"[^{}]*\}', r.stderr.decode('utf-8', 'replace'))[-1])
    ln = (f"loudnorm=I=-15:TP=-1.5:LRA=11:measured_I={mm['input_i']}:measured_TP={mm['input_tp']}:measured_LRA={mm['input_lra']}"
          f":measured_thresh={mm['input_thresh']}:offset={mm['target_offset']}:linear=true")
    # Reusa as legendas existentes quando a duração e o áudio não mudaram.
    args = sys.argv[1:]
    if '--reusa-legendas' in args:
        shutil.copy2(m('legendas.srt'), p('PITCH_LEGENDAS.srt'))
        nleg = sum('-->' in linha for linha in open(m('legendas.srt'), encoding='utf-8'))
    else:
        inicios = [ini[k] for k, (_, _, i) in enumerate(BLOCOS) if i is not None]
        obr = obrigados_legenda(ini[[f for f, *_ in BLOCOS].index(m('b09_fechamento.mp4'))])
        leg = legendas(seco, inicios, obr)
        open(p('PITCH_LEGENDAS.srt'), 'w', encoding='utf-8').write(srt(leg))
        shutil.copy2(p('PITCH_LEGENDAS.srt'), m('legendas.srt'))
        nleg = len(leg)
    estilo = ('FontName=Segoe UI Semibold,FontSize=17,PrimaryColour=&H00FFFFFF,OutlineColour=&H00101010,BackColour=&H80000000,'
              'BorderStyle=1,Outline=1.6,Shadow=0.8,MarginV=22,Alignment=2')
    saida = p(args[args.index('--saida') + 1]) if '--saida' in args else p('PITCH_FINAL.mp4')
    roda(['ffmpeg', '-v', 'error', '-y', '-i', 'pitch_sem_legenda.mp4', '-vf', f"subtitles=legendas.srt:force_style='{estilo}'",
          '-af', ln + f',aresample={SR}', *ENC, *AUD, '-movflags', '+faststart', saida], cwd=M)
    print(f'{os.path.basename(saida)}: {T:.1f} s ({int(T // 60)}:{T % 60:04.1f}); {nleg} legendas')
    for k, (f, *_r) in enumerate(BLOCOS):
        print(f'  {ini[k]:6.1f} s  {os.path.basename(f)}')


if __name__ == '__main__':
    if 'junta' not in sys.argv[1:]:
        intro(); abertura(); falas_gemeo(); tauan(); tarjas(); fechamento(); cartela()
    junta()
