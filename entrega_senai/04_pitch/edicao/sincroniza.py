"""Troca a voz do Veo pela voz real e reajusta o tempo do vídeo para a boca acompanhar.

Como funciona:
1. Alinhamento pelo SOM, não pelas palavras: os horários de palavra do Whisper erram até meio segundo no Veo (põem o
   silêncio de uma pausa dentro da palavra vizinha, ou começam a palavra antes da hora). Então o áudio do Veo e a voz
   real são comparados quadro a quadro (10 ms: timbre MFCC + energia) e casados por DTW: pausa casa com pausa, sílaba
   com sílaba. O Whisper só serve para achar onde a fala começa e termina.
2. O caminho do DTW vira poucas retas (cada reta = um trecho do vídeo tocado numa velocidade). Desvios menores que
   0,10 s são absorvidos numa velocidade só, para o movimento não sair aos trancos.
3. Trecho em que o Veo fica calado mais tempo que a voz real: o meio é CORTADO e o seguinte entra com um leve zoom
   (disfarça o pulo); nas falas em SUAVE, sem zoom: o corte vira uma fusão de 0,25 s (o enquadramento fica sempre o do
   vídeo original). Trecho em que a voz real para e o Veo não: o vídeo segura o quadro (ou desacelera).
4. Conferência: o áudio do Veo passa pelos mesmos cortes e velocidades da imagem e é comparado com a voz real, de
   0,2 em 0,2 s. Como a boca do personagem segue o áudio do Veo, a diferença é o erro de sincronia da boca; vai no
   relatório (o olho percebe a partir de ~0,1 s).
5. O áudio do Veo é descartado; entra a voz real, "colocada na sala" (ambiencia.py: EQ de distância, eco curto de
   laboratório e o ar das pausas do próprio vídeo por baixo), para não soar dublada.

Uso:   py -3.12 sincroniza.py              (todos)   |   py -3.12 sincroniza.py gilber      (precisa do librosa)
       py -3.12 sincroniza.py gilber --video <outro.mp4>   (mesma linha do tempo e mesmo áudio do vídeo do Flow,
       ex.: o resultado da troca de rosto remontado no tempo original; os cortes e velocidades saem iguais)
Saída: edicao/sincronizados/<nome>.mp4 (1280x720, 24 fps, voz real) e <nome>_relatorio.txt
"""
import json, os, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfilt
import ambiencia

AQUI = os.path.dirname(os.path.abspath(__file__))
PITCH = os.path.dirname(AQUI)
TR = os.path.join(AQUI, 'transcricoes')
OUT = os.path.join(AQUI, 'sincronizados')
os.makedirs(OUT, exist_ok=True)

# nome: (vídeo do Flow, transcrição do vídeo, voz real, transcrição da voz, palavras da voz real a ignorar no começo/fim)
FALAS = {
    'bruno': ('video gemini/bruno.mp4', 'veo_bruno', 'videos/audio_tratado/06_bruno_valor.wav', 'real_06_bruno', 0, 0),
    'gilber': ('video gemini/gilber.mp4', 'veo_gilber', 'videos/audio_tratado/02_gilberson_problema.wav', 'real_02_gilberson', 0, 0),
    # regravado em 03/12 (texto certo, sem o "Vamos?" e o "Obrigado." da gravação velha)
    'pedro': ('video gemini/pedro.mp4', 'veo_pedro', 'videos/audio_tratado/04_pedro_como_funciona.wav', 'real_04_pedro', 0, 0),
    # regravado em 03/12 ("um desvio de menos de meio grau")
    'tauan': ('video gemini/tauan.mp4', 'veo_tauan', 'videos/audio_tratado/05_tauan_resultados.wav', 'real_05_tauan', 0, 0),
}
FPS = 24
SR, HOP = 16000, 0.01
PRE, POS = 0.30, 0.60           # respiro antes da 1ª palavra e depois da última (s)
VEL_MAX, VEL_MIN = 1.45, 0.70   # limites de velocidade normais
VEL_FALA_MAX = 1.9              # no meio da fala, acelerar até aqui é melhor que cortar
TOLERA = 0.10                   # erro de boca aceito ao juntar trechos numa velocidade só (s)
ZOOM = 1.12
SUAVE = {'gilber', 'pedro', 'tauan'}              # sem zoom: os cortes viram fusão (pedido da equipe: manter o enquadramento original)
FUNDE = 6                       # quadros da fusão (0,25 s), metade antes e metade depois do ponto do corte


def carrega(nome):
    return json.load(open(os.path.join(TR, nome + '.json'), encoding='utf-8'))


def energia(x):
    """Energia da voz (dB) a cada 10 ms, só na faixa da fala."""
    x = sosfilt(butter(4, [150, 5000], 'band', fs=SR, output='sos'), x)
    n = int(HOP * SR)
    q = len(x) // n
    db = 10 * np.log10(np.mean(x[: q * n].reshape(q, n) ** 2, 1) + 1e-12)
    return np.convolve(db, np.ones(3) / 3, 'same')


def ativo(db):
    """Quadros com voz: até 33 dB abaixo do pico (pega sílaba fraca, como o "e" baixinho do Pedro), mas sempre
    6 dB acima do fundo (o ar de sala do Veo fica em -48 a -51 dB)."""
    return db > max(np.percentile(db, 95) - 33, np.percentile(db, 10) + 6)


def borda_fala(db, a, b):
    """Primeiro e último instante com voz dentro de [a, b]."""
    at = ativo(db)
    i, j = int(a / HOP), int(np.ceil(b / HOP))
    idx = np.nonzero(at[i:j])[0]
    return ((i + idx[0]) * HOP, (i + idx[-1] + 1) * HOP) if len(idx) else (a, b)


def caracteristicas(x, db):
    import librosa
    m = librosa.feature.mfcc(y=x.astype(np.float32), sr=SR, n_mfcc=14, n_fft=512, hop_length=int(HOP * SR),
                             win_length=400, center=True)[1:]
    n = min(m.shape[1], len(db))
    m, db = m[:, :n], db[:n]
    at = ativo(db)
    m = (m - m[:, at].mean(1, keepdims=True)) / (m[:, at].std(1, keepdims=True) + 1e-6)
    m[:, ~at] = 0                                   # silêncio do Veo (ar da sala) = silêncio da voz real (limpa)
    p95 = np.percentile(db, 95)
    e = np.clip((db - (p95 - 40)) / 40, 0, 1)
    return np.vstack([m, 4 * e[None]])


def compacta(fala, sobra=4):
    """Índices dos quadros que entram no DTW: toda a fala e só as pontas (4 quadros) de cada silêncio.
    Sem isso, quando só uma das falas tem pausa, o DTW atravessa a pausa em vez de pulá-la (custa o mesmo)."""
    manter = np.ones(len(fala), bool)
    k = 0
    while k < len(fala):
        if fala[k]:
            k += 1
            continue
        j = k
        while j < len(fala) and not fala[j]:
            j += 1
        if j - k > 2 * sobra:
            manter[k + sobra:j - sobra] = False
        k = j
    return np.nonzero(manter)[0]


def caminho(fr, fv, falar, falav):
    """DTW voz real x Veo (com as pausas encurtadas). Devolve pares (tempo na voz real, tempo no vídeo), em s,
    relativos ao começo de cada janela."""
    import librosa
    kr, kv = compacta(falar[: fr.shape[1]]), compacta(falav[: fv.shape[1]])
    _, wp = librosa.sequence.dtw(X=fr[:, kr], Y=fv[:, kv], metric='euclidean', global_constraints=True, band_rad=0.25)
    wp = wp[::-1]
    return np.column_stack([kr[wp[:, 0]], kv[wp[:, 1]]]).astype(float) * HOP


def rdp(p, eps):
    """Simplifica o caminho em poucas retas (Ramer-Douglas-Peucker)."""
    manter = {0, len(p) - 1}
    pilha = [(0, len(p) - 1)]
    while pilha:
        a, b = pilha.pop()
        if b <= a + 1:
            continue
        d = p[b] - p[a]
        seg = p[a + 1:b] - p[a]
        nrm = np.hypot(*d)
        dist = np.abs(d[0] * seg[:, 1] - d[1] * seg[:, 0]) / nrm if nrm > 0 else np.hypot(seg[:, 0], seg[:, 1])
        k = int(np.argmax(dist))
        if dist[k] > eps:
            manter.add(a + 1 + k)
            pilha += [(a, a + 1 + k), (a + 1 + k, b)]
    return [tuple(p[i]) for i in sorted(manter)]


def retas(wp, fala, falav):
    """Caminho do DTW -> pontos (r, v) ligados por retas.
    - Dentro de cada trecho com voz real: um v por quadro, simplificado em retas (RDP).
    - Pausa da voz real: uma reta só, da última sílaba antes dela à primeira depois (lá dentro o DTW não é confiável).
    - Saltos pequenos (< 0,3 s) e "paradas" curtas no meio da fala viram aceleração/desaceleração suave, não corte."""
    kr = np.round(wp[:, 0] / HOP).astype(int)
    nr = kr[-1] + 1
    fala = np.resize(fala, nr) if len(fala) < nr else fala[:nr]
    tem = np.unique(kr)                                          # quadros fora do DTW (meio das pausas): interpola
    ini = np.interp(np.arange(nr), tem, [wp[kr == k, 1].max() for k in tem])   # início da sílaba: último v casado
    fim = np.interp(np.arange(nr), tem, [wp[kr == k, 1].min() for k in tem])   # fim da sílaba: primeiro v casado
    meio = (ini + fim) / 2
    idx = np.nonzero(fala)[0]
    blocos = []
    if len(idx):
        a = b = idx[0]
        for k in idx[1:]:
            if k - b > 15:
                blocos.append((a, b))
                a = k
            b = k
        blocos.append((a, b))
    pts = [(0.0, wp[0, 1])]
    for a, b in blocos:
        if b - a < 2:
            continue
        v = meio[a:b + 1].copy()
        v[0], v[-1] = ini[a], fim[b]
        v = np.maximum.accumulate(v)
        # pontas do bloco: a 1ª/última sílaba real tem de casar com sílaba do Veo, não com o fim da pausa dele
        sv = falav[np.clip(np.round(v / HOP).astype(int), 0, len(falav) - 1)]
        if sv.any():
            k0, k1 = int(np.argmax(sv)), len(sv) - 1 - int(np.argmax(sv[::-1]))
            v[:k0] = v[k0] - (k0 - np.arange(k0)) * HOP
            v[k1 + 1:] = v[k1] + (np.arange(k1 + 1, len(v)) - k1) * HOP
        pts += rdp(np.column_stack([np.arange(a, b + 1) * HOP, v]), 0.04)
    pts.append((wp[-1, 0], wp[-1, 1]))
    pts = [pts[0]] + [p for p, q in zip(pts[1:], pts) if p[0] > q[0] + 1e-6 and p[1] >= q[1]]

    def em_fala(r0, r1):
        return fala[int(r0 / HOP):max(int(r0 / HOP) + 1, int(r1 / HOP))].mean() > 0.5
    while True:   # absorve saltos e paradas curtas no meio da fala
        mudou = False
        for k in range(1, len(pts) - 2):
            (r0, v0), (r1, v1) = pts[k], pts[k + 1]
            dr, dv = r1 - r0, v1 - v0
            if not em_fala(r0, r1):
                continue
            if (dr < 0.12 and dv < 0.3 and dv / dr > VEL_FALA_MAX) or (dr < 0.25 and dv / dr < 0.35):
                pts[k:k + 2] = [((r0 + r1) / 2, (v0 + v1) / 2)]
                mudou = True
                break
        if not mudou:
            return pts, meio


def suaviza(pts, vr, fala):
    """Junta retas vizinhas quando a velocidade resultante é aceitável e a boca não erra mais que TOLERA.
    O erro só conta onde a voz real está soando (nas pausas o DTW casa silêncio com silêncio em qualquer ponto)."""
    pts = list(pts)
    while True:
        melhor = None
        for k in range(1, len(pts) - 1):
            (r0, v0), (r2, v2) = pts[k - 1], pts[k + 1]
            if r2 - r0 < 1e-6:
                continue
            vel = (v2 - v0) / (r2 - r0)
            if not (VEL_MIN <= vel <= VEL_FALA_MAX):
                continue
            i0, i2 = int(round(r0 / HOP)), min(len(vr) - 1, int(round(r2 / HOP)))
            rr = np.arange(i0, i2 + 1) * HOP
            ok = fala[i0:i2 + 1]
            dev = np.max(np.abs(vr[i0:i2 + 1] - (v0 + (rr - r0) * vel))[ok]) if ok.any() else 0.0
            if dev < TOLERA and (melhor is None or dev < melhor[0]):
                melhor = (dev, k)
        if not melhor:
            return pts
        pts.pop(melhor[1])


def segmentos(pts, calado):
    """Retas (r, v) -> trechos do vídeo: (v0, v1, velocidade, zoom, segundos segurando o quadro no fim)."""
    segs, notas, zoom, sobra = [], [], False, 0.0
    for (r0, v0), (r1, v1) in zip(pts, pts[1:]):
        dv, dr = v1 - v0, r1 - r0 + sobra
        sobra = 0.0
        if dr <= 0.03:                       # pausa que só o Veo tem: pula direto para o fim dela
            sobra = dr
            if dv > 0.1:
                zoom = not zoom
                notas.append(f'CORTE {v0:.2f}->{v1:.2f} s do vídeo (pausa do Veo que a voz real não tem)')
            continue
        if dv <= 0.02:                       # pausa que só a voz real tem: segura o quadro
            segs.append((v0, v0 + 1 / FPS, 1.0, zoom, dr - 1 / FPS))
            notas.append(f'segura o quadro {dr:.2f} s em {v0:.2f} s do vídeo (pausa da voz real)')
            continue
        vel = dv / dr
        if vel > VEL_MAX and (dv - dr * 1.1 < 0.35 or (vel <= VEL_FALA_MAX and not calado(v0, v1))):
            segs.append((v0, v1, vel, zoom, 0.0))       # acelerar um pouco é melhor que um corte relâmpago
        elif vel > VEL_MAX:
            v = 1.1 if vel > 1.75 else 1.0
            fica = dr * v
            if fica < 0.3:
                zoom = not zoom
                segs.append((v1 - fica, v1, v, zoom, 0.0))
                cortado = (v0, v1 - fica)
            else:
                a = fica / 2
                segs.append((v0, v0 + a, v, zoom, 0.0))
                zoom = not zoom
                segs.append((v1 - (fica - a), v1, v, zoom, 0.0))
                cortado = (v0 + a, v1 - (fica - a))
            notas.append(f'CORTE {cortado[0]:.2f}->{cortado[1]:.2f} s do vídeo'
                         f' ({"pausa do Veo" if calado(v0, v1) else "trecho a mais do Veo"}, {dv - fica:.1f} s a menos)')
        elif vel < VEL_MIN:
            segs.append((v0, v1, VEL_MIN, zoom, dr - dv / VEL_MIN))
            notas.append(f'segura o quadro {dr - dv / VEL_MIN:.2f} s em {v1:.2f} s do vídeo (Veo mais rápido que a voz)')
        else:
            segs.append((v0, v1, vel, zoom, 0.0))
    return segs, notas


def quadros(segs):
    """Número exato de quadros de cada trecho, sem acumular arredondamento (fim de cada trecho no quadro mais próximo)."""
    t, q0, out = 0.0, 0, []
    for a, b, vel, _, cg in segs:
        t += (b - a) / vel + cg
        q1 = int(round(t * FPS))
        out.append(q1 - q0)
        q0 = q1
    return out


def confere(segs, dbv, dbr):
    """Erro de sincronia da boca: a energia do áudio do Veo, levada pelos mesmos cortes e velocidades da imagem
    (quadro a quadro, exatamente como o vídeo final), comparada com a voz real em janelas de 0,8 s.
    Devolve [(instante no vídeo final, erro em s)]; erro > 0 = boca atrasada."""
    piso = np.percentile(dbv, 95) - 35
    t0, ev = 0.0, []
    for (a, b, vel, _, cg), nq in zip(segs, quadros(segs)):
        d = nq / FPS
        tl = np.arange(int(round(d / HOP))) * HOP
        v = a + tl * vel
        e = np.interp(v / HOP, np.arange(len(dbv)), dbv)
        e[tl > (b - a) / vel] = piso          # quadro segurado: boca parada
        ev.append(e)
    ev = np.concatenate(ev)
    n = min(len(ev), len(dbr))
    ev = np.clip(ev[:n], piso, None)
    er = np.clip(dbr[:n], np.percentile(dbr[:n], 95) - 35, None)
    at = ativo(er)
    W, L, res = 80, 30, []
    for i in range(L, n - W - L, 20):
        if at[i:i + W].mean() < 0.4 or er[i:i + W].std() < 3:
            continue
        x = er[i:i + W] - er[i:i + W].mean()

        def corr(k):
            y = ev[i + k:i + k + W] - ev[i + k:i + k + W].mean()
            return np.dot(x, y) / (np.linalg.norm(y) + 1e-9)
        res.append(((i + W / 2) * HOP, max(range(-L, L + 1), key=corr) * HOP))
    return res


def main():
    args = sys.argv[1:]
    outro = None
    if '--video' in args:
        i = args.index('--video'); outro = args[i + 1]; del args[i:i + 2]
    alvo = args or list(FALAS)
    for nome in alvo:
        video, tv, voz, tr, corta_ini, corta_fim = FALAS[nome]
        if outro:
            video = os.path.relpath(os.path.abspath(outro), PITCH)
        fv, fr = os.path.join(PITCH, video), os.path.join(PITCH, voz)
        veo, real = carrega(tv), carrega(tr)
        xv, xr = ambiencia.le(fv, sr=SR), ambiencia.le(fr, sr=SR)
        dbv, dbr = energia(xv), energia(xr)

        # onde a fala começa e termina (Whisper para achar as palavras, energia para o instante exato)
        pv, pr = veo['palavras'], real['palavras']
        v_a, v_b = borda_fala(dbv, pv[0][1], pv[-1][2])
        rp = pr[corta_ini:len(pr) - corta_fim]
        r_a, r_b = borda_fala(dbr, rp[0][1], rp[-1][2])
        lim_r = borda_fala(dbr, pr[len(pr) - corta_fim][1], pr[-1][2])[0] - 0.05 if corta_fim else real['duracao']
        pre = min(PRE, v_a, r_a)
        pos = max(0.0, min(POS, veo['duracao'] - 0.05 - v_b, lim_r - r_b))
        v_ini, v_fim, r_ini, r_fim = v_a - pre, v_b + pos, r_a - pre, r_b + pos

        iv = slice(int(round(v_ini / HOP)), int(round(v_fim / HOP)))
        ir = slice(int(round(r_ini / HOP)), int(round(r_fim / HOP)))
        cv = caracteristicas(xv[int(v_ini * SR):int(v_fim * SR)], dbv[iv])
        cr = caracteristicas(xr[int(r_ini * SR):int(r_fim * SR)], dbr[ir])
        wp = caminho(cr, cv, ativo(dbr[ir]), ativo(dbv[iv]))
        # v(r) quadro a quadro (média quando o DTW anda só no vídeo)
        fala = ativo(dbr[ir])
        pts, vr = retas(wp, fala, ativo(dbv[iv]))
        pts = suaviza(pts, vr, fala[: len(vr)])
        pts = [(r + r_ini, v + v_ini) for r, v in pts]
        pts[-1] = (r_fim, min(pts[-1][1], v_fim))
        at_v = ativo(dbv)
        calado = lambda a, b: at_v[int(a / HOP):max(int(a / HOP) + 1, int(b / HOP))].mean() < 0.4
        segs, notas = segmentos(pts, calado)

        filtros = []
        suave = nome in SUAVE
        nqs = quadros(segs)
        vivos = [(n, sg, nq) for n, (sg, nq) in enumerate(zip(segs, nqs)) if nq > 0]
        # corte = onde o zoom alterna; na fala suave, cada lado do corte ganha FUNDE/2 quadros para a fusão
        corte = [k > 0 and vivos[k][1][3] != vivos[k - 1][1][3] for k in range(len(vivos))]
        h = FUNDE // 2
        rot, total = None, 0
        for k, (n, (a, b, vel, z, congela), nq) in enumerate(vivos):
            ei = h if suave and corte[k] else 0
            ef = h if suave and k + 1 < len(vivos) and corte[k + 1] else 0
            ini = max(0.0, a - ei * vel / FPS)
            f = f'[0:v]trim=start={ini:.4f}:end={b + 0.1 + (ef + 4) * vel / FPS:.4f},setpts=(PTS-STARTPTS)/{vel:.5f}'
            if z and not suave:
                f += f',crop=iw/{ZOOM}:ih/{ZOOM}:(iw-iw/{ZOOM})/2:(ih-ih/{ZOOM})/2.6,scale=1280:720'
            # quadros exatos: o que passar de (b - a)/vel é o quadro segurado; corta no número certo
            q_mov = max(1, min(nq, int(round((b - a) / vel * FPS))))
            q_tot = nq + ei + ef
            q_mov = q_mov + ei + (ef if q_mov == nq else 0)
            f += f',fps={FPS},trim=end_frame={q_mov},tpad=stop_mode=clone:stop={q_tot - q_mov + 1},trim=end_frame={q_tot},setpts=PTS-STARTPTS'
            f += f',setsar=1,settb=1/{FPS}[v{n}]'
            filtros.append(f)
            if rot is None:
                rot, total = f'v{n}', q_tot
            elif suave and corte[k]:
                filtros.append(f'[{rot}][v{n}]xfade=transition=fade:duration={FUNDE / FPS:.4f}:offset={(total - FUNDE) / FPS:.4f},settb=1/{FPS}[j{n}]')
                rot, total = f'j{n}', total + q_tot - FUNDE
            else:
                filtros.append(f'[{rot}][v{n}]concat=n=2:v=1:a=0,settb=1/{FPS}[j{n}]')
                rot, total = f'j{n}', total + q_tot
        filtros.append(f'[{rot}]null[v]')
        dur = sum(quadros(segs)) / FPS
        assert abs(dur - (r_fim - r_ini)) < 0.06, (dur, r_fim - r_ini)
        filtros.append(f'[1:a]atrim=start={r_ini:.4f}:end={r_fim:.4f},asetpts=PTS-STARTPTS,apad,atrim=end={dur:.4f}[a]')
        saida = os.path.join(OUT, nome + '.mp4')
        seco = os.path.join(OUT, nome + '_seco.mp4')
        cmd = ['ffmpeg', '-v', 'error', '-y', '-i', fv, '-i', fr, '-filter_complex', ';'.join(filtros), '-map', '[v]', '-map', '[a]',
               '-c:v', 'libx264', '-crf', '16', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', seco]
        subprocess.run(cmd, check=True)
        cama = ambiencia.ar_das_pausas(fv, os.path.join(TR, tv + '.json'), int(dur * ambiencia.SR) + 4800)
        ambiencia.mixa(seco, saida, cama)
        os.remove(seco)

        # mapa de tempo para o fluido.py (refaz a imagem sem trancos: curva de velocidade suave + quadros interpolados)
        json.dump({'video': video, 'voz': voz, 'r_ini': r_ini, 'r_fim': r_fim, 'suave': suave, 'zoom': ZOOM,
                   'funde': FUNDE, 'fps': FPS,
                   'trechos': [[a, b, vel, bool(z), nq, bool(c)] for (n, (a, b, vel, z, _), nq), c in zip(vivos, corte)]},
                  open(os.path.join(OUT, nome + '_mapa.json'), 'w', encoding='utf-8'), indent=1)

        erro = confere(segs, dbv, dbr[int(round(r_ini / HOP)):])
        fora = [(t, e) for t, e in erro if abs(e) > 0.10]
        med = np.median([abs(e) for _, e in erro]) if erro else 0
        rel = [f'{nome}: vídeo {video} ({veo["duracao"]:.1f} s) + voz {voz}',
               f'trecho da voz real: {r_ini:.2f} -> {r_fim:.2f} s  |  duração final {dur:.2f} s', '',
               f'SINCRONIA DA BOCA: erro típico {med * 1000:.0f} ms; {len(fora)} de {len(erro)} pontos acima de 100 ms']
        rel += [f'  em {t:5.1f} s do vídeo final: boca {"atrasada" if e > 0 else "adiantada"} {abs(e) * 1000:.0f} ms' for t, e in fora]
        rel += ['', 'retas (voz real s -> vídeo s):'] + [f'  {r:6.2f} -> {v:6.2f}' for r, v in pts]
        rel += ['', 'trechos (vídeo s, velocidade, zoom):']
        rel += [f'  {a:6.2f}-{b:6.2f}  x{vel:.2f}{"  zoom" if z and nome not in SUAVE else ""}{f"  segura {c:.2f} s" if c else ""}' for a, b, vel, z, c in segs]
        rel += ['', 'observações:'] + [f'  {n}' for n in notas or ['nenhuma']]
        open(os.path.join(OUT, nome + '_relatorio.txt'), 'w', encoding='utf-8').write('\n'.join(rel) + '\n')
        print(f'{nome}: {dur:.1f} s, {len(segs)} trechos, {sum(1 for n in notas if n.startswith("CORTE"))} corte(s); '
              f'sincronia: típico {med * 1000:.0f} ms, {len(fora)}/{len(erro)} pontos > 100 ms')


if __name__ == '__main__':
    main()
