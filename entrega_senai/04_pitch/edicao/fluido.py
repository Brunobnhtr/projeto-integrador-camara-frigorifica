"""Tira os trancos da imagem sincronizada, sem mexer na voz nem na sincronia (só o vídeo de sincronizados/<nome>.mp4).

De onde vêm os trancos: o sincroniza.py casa a boca com a voz real tocando cada trecho do vídeo numa velocidade
(x0,70 a x2,8) e, onde a voz real para e o Veo não, SEGURA o quadro (até 0,35 s parado). Três coisas aparecem:
  1. quadro segurado = imagem congelada de repente;
  2. desacelerar repetindo quadros (x0,8 = um quadro repetido a cada 5) = movimento "picotado";
  3. troca brusca de velocidade entre um trecho e o seguinte.
Aqui:
  - a curva "tempo do vídeo x tempo final" é alisada dentro de cada plano, sem se afastar mais que TOL da original
    (a sincronia piora no máximo isso): o quadro
    segurado vira uma câmera lenta que freia e volta, e as trocas de velocidade viram rampas;
  - cada quadro final é tirado do instante exato da curva, de uma versão do vídeo com 4x mais quadros feita por
    interpolação de movimento (minterpolate do ffmpeg): câmera lenta sem quadro repetido;
  - os cortes continuam como no sincroniza.py (fusão de FUNDE quadros nas falas SUAVE; corte com zoom nas outras).
A sincronia é medida de novo sobre a curva alisada (mesmo método do relatório) e vai para o fim do relatório.

Uso:   py -3.12 fluido.py <nome> [--sigma 3] [--tol 0.06] [--mede]      (--mede: só compara ajustes; depois do sincroniza.py, que grava sincronizados/<nome>_mapa.json)
Saída: sincronizados/<nome>.mp4 (imagem nova, áudio igual); o anterior fica em sincronizados/<nome>_trancos.mp4
"""
import json, os, shutil, subprocess, sys
import numpy as np
from PIL import Image
from scipy import sparse
from scipy.optimize import lsq_linear
import ambiencia
import sincroniza as S

AQUI = os.path.dirname(os.path.abspath(__file__))
SOBE = 4                     # quadros interpolados por quadro original (96 q/s: passo de 10 ms)
W, H = 1280, 720
SIGMA, TOL = 6.0, 0.05          # liberdade para alisar (quadros) e desvio máximo da curva original (s)
PULO = 0.15                  # salto no tempo do vídeo maior que isto = corte (não alisa por cima)


def planos(trechos, fps):
    """Curva original quadro a quadro (igual ao sincroniza.py), separada em planos nos cortes."""
    pl = []
    for a, b, vel, z, nq, corte in trechos:
        q_mov = max(1, min(nq, int(round((b - a) / vel * fps))))
        ts = [a + min(k, q_mov - 1) * vel / fps for k in range(nq)]
        salto = pl and abs(ts[0] - pl[-1]['t'][-1]) > PULO
        if not pl or corte or salto:
            pl.append({'t': [], 'z': z, 'funde': bool(corte)})
        pl[-1]['t'] += ts
    for p in pl:
        p['t'] = np.array(p['t'])
    return pl


def alisa(t, sigma, tol):
    """A curva mais suave (menor aceleração quadro a quadro) que não sai de ±tol s da original: a sincronia piora no
    máximo tol. Mínimos quadrados com limites: x = desvio da original, |x| <= tol;
    minimiza |D2 (t + x)|^2 + peso |x|^2, peso = 1/sigma^4 (sigma maior = mais liberdade para alisar)."""
    n = len(t)
    if sigma <= 0 or tol <= 0 or n < 4:
        return t.copy()
    D2 = sparse.diags([1, -2, 1], [0, 1, 2], shape=(n - 2, n), dtype=float)
    A = sparse.vstack([D2, sparse.identity(n) / sigma ** 2]).tocsr()
    b = np.concatenate([-(D2 @ t), np.zeros(n)])
    x = lsq_linear(A, b, bounds=(-tol, tol), method='trf', lsmr_tol='auto', tol=1e-10, max_iter=2000).x
    return np.maximum.accumulate(t + x)


def camadas(pl, funde, fps):
    """Para cada quadro final: [(t no vídeo, peso, zoom)]; nos cortes SUAVE, fusão de `funde` quadros."""
    h = funde // 2
    saida, ini = [], 0
    for p in pl:
        saida += [[(float(t), 1.0, p['z'])] for t in p['t']]
    for g in range(1, len(pl)):
        ini += len(pl[g - 1]['t'])
        if not pl[g]['funde']:
            continue
        A, B = pl[g - 1], pl[g]
        va = (A['t'][-1] - A['t'][-4]) / 3 if len(A['t']) > 3 else 1 / fps
        vb = (B['t'][3] - B['t'][0]) / 3 if len(B['t']) > 3 else 1 / fps
        for j in range(2 * h):
            n = ini - h + j
            if not 0 <= n < len(saida):
                continue
            wb = (j + 0.5) / (2 * h)
            ta = A['t'][n - (ini - len(A['t']))] if n < ini else A['t'][-1] + va * (n - ini + 1)
            tb = B['t'][0] - vb * (ini - n) if n < ini else B['t'][n - ini]
            saida[n] = [(float(ta), 1 - wb, A['z']), (float(tb), wb, B['z'])]
    return saida


def erro_sinc(seq, dbv, dbr, fps):
    """Mesmo método do confere() do sincroniza.py, sobre a curva quadro a quadro (camada de maior peso)."""
    tq = np.array([max(c, key=lambda x: x[1])[0] for c in seq])
    tl = np.arange(int(len(tq) / fps / S.HOP)) * S.HOP
    tv = np.interp(tl, np.arange(len(tq)) / fps, tq)
    piso = np.percentile(dbv, 95) - 35
    ev = np.clip(np.interp(tv / S.HOP, np.arange(len(dbv)), dbv), piso, None)
    n = min(len(ev), len(dbr))
    ev = ev[:n]
    er = np.clip(dbr[:n], np.percentile(dbr[:n], 95) - 35, None)
    at = S.ativo(er)
    Wj, L, res = 80, 30, []
    for i in range(L, n - Wj - L, 20):
        if at[i:i + Wj].mean() < 0.4 or er[i:i + Wj].std() < 3:
            continue
        x = er[i:i + Wj] - er[i:i + Wj].mean()

        def corr(k):
            y = ev[i + k:i + k + Wj] - ev[i + k:i + k + Wj].mean()
            return np.dot(x, y) / (np.linalg.norm(y) + 1e-9)
        res.append(((i + Wj / 2) * S.HOP, max(range(-L, L + 1), key=corr) * S.HOP))
    return res


def resumo(erro):
    med = np.median([abs(e) for _, e in erro]) if erro else 0
    return med, sum(1 for _, e in erro if abs(e) > 0.10), len(erro)


def trancos(seq, fps):
    tq = np.array([max(c, key=lambda x: x[1])[0] for c in seq])
    d = np.diff(tq) * fps                                   # velocidade quadro a quadro (1 = normal)
    parado = int(np.sum(d < 1e-4))
    return parado, float(np.max(np.abs(np.diff(d[(d > -1) & (d < 5)]))) if len(d) > 2 else 0)


def leitor(video, fim):
    vf = f'fps={S.FPS},minterpolate=fps={S.FPS * SOBE}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,scale={W}:{H}'
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-t', f'{fim:.3f}', '-i', video, '-vf', vf, '-f', 'rawvideo',
                          '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
    i, tam = 0, W * H * 3
    try:
        while True:
            b = p.stdout.read(tam)
            if len(b) < tam:
                break
            yield i, np.frombuffer(b, np.uint8).reshape(H, W, 3)
            i += 1
    finally:                                   # parou de ler antes do fim: encerra o ffmpeg sem "broken pipe"
        p.kill()
        p.wait()


def zoom(img, z):
    if not z:
        return img
    cw, ch = W / S.ZOOM, H / S.ZOOM
    x, y = (W - cw) / 2, (H - ch) / 2.6
    return np.asarray(Image.fromarray(img).resize((W, H), Image.LANCZOS, box=(x, y, x + cw, y + ch)))


def main():
    args = sys.argv[1:]
    sigma, tol = SIGMA, TOL
    if '--sigma' in args:
        i = args.index('--sigma'); sigma = float(args[i + 1]); del args[i:i + 2]
    if '--tol' in args:
        i = args.index('--tol'); tol = float(args[i + 1]); del args[i:i + 2]
    mede = '--mede' in args
    nome = [a for a in args if not a.startswith('--')][0]
    m = json.load(open(os.path.join(S.OUT, nome + '_mapa.json'), encoding='utf-8'))
    fps, video = m['fps'], os.path.join(S.PITCH, m['video'])
    pl0 = planos(m['trechos'], fps)
    pl1 = [dict(p, t=alisa(p['t'], sigma, tol)) for p in pl0]
    funde = m['funde'] if m['suave'] else 0
    seq0, seq1 = camadas(pl0, funde, fps), camadas(pl1, funde, fps)

    # sincronia antes x depois (mesma medida)
    dbv = S.energia(ambiencia.le(video, sr=S.SR))
    dbr = S.energia(ambiencia.le(os.path.join(S.PITCH, m['voz']), sr=S.SR))[int(round(m['r_ini'] / S.HOP)):]
    e0, e1 = erro_sinc(seq0, dbv, dbr, fps), erro_sinc(seq1, dbv, dbr, fps)
    if mede:                                       # só as medidas, para escolher sigma e tol (sem gerar vídeo)
        for sg, tl in [(3, .03), (3, .04), (3, .05), (6, .04), (6, .05), (6, .06), (12, .05), (12, .08)]:
            q = camadas([dict(p, t=alisa(p['t'], sg, tl)) for p in pl0], funde, fps)
            r, p = resumo(erro_sinc(q, dbv, dbr, fps)), trancos(q, fps)
            print(f'sigma {sg} tol {tl}: parados {p[0]}, tranco {p[1]:.2f}, típico {r[0]*1000:.0f} ms, >100 ms {r[1]}/{r[2]}')
        r, p = resumo(e0), trancos(seq0, fps)
        print(f'original: parados {p[0]}, tranco {p[1]:.2f}, típico {r[0]*1000:.0f} ms, >100 ms {r[1]}/{r[2]}')
        return

    # quadros: índice na versão interpolada; guarda só o necessário, libera depois do último uso
    precisa = [[(int(round(t * fps * SOBE)), w, z) for t, w, z in c] for c in seq1]
    ultimo = {}
    for n, c in enumerate(precisa):
        for k, _, _ in c:
            ultimo[k] = n
    cache, fonte = {}, leitor(video, max(ultimo) / (fps * SOBE) + 0.5)
    lido = -1
    alvo = os.path.join(S.OUT, nome + '.mp4')
    antigo = os.path.join(S.OUT, nome + '_trancos.mp4')
    shutil.copy2(alvo, antigo)
    tmp = os.path.join(S.OUT, nome + '_fluido_tmp.mp4')
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
                            '-r', str(fps), '-i', '-', '-i', antigo, '-map', '0:v', '-map', '1:a', '-c:v', 'libx264',
                            '-crf', '16', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-c:a', 'copy', tmp],
                           stdin=subprocess.PIPE)
    ultimo_quadro = None
    for n, c in enumerate(precisa):
        acc = np.zeros((H, W, 3), np.float32)
        for k, w, z in c:
            while lido < k:
                try:
                    lido, q = next(fonte)
                except StopIteration:
                    break
                if lido in ultimo:
                    cache[lido] = q
                ultimo_quadro = q
            img = cache.get(k, ultimo_quadro)            # depois do fim do vídeo: último quadro
            acc += zoom(img, z).astype(np.float32) * w
        enc.stdin.write(np.clip(acc + 0.5, 0, 255).astype(np.uint8).tobytes())
        for k, _, _ in c:
            if ultimo.get(k) == n:
                cache.pop(k, None)
    fonte.close()
    enc.stdin.close()
    enc.wait()
    os.replace(tmp, alvo)

    r0, r1 = resumo(e0), resumo(e1)
    p0, p1 = trancos(seq0, fps), trancos(seq1, fps)
    rel = ['', f'FLUIDO (fluido.py, sigma {sigma:g} quadros, tubo ±{tol * 1000:.0f} ms, interpolação {SOBE}x):',
           f'  quadros parados: {p0[0]} -> {p1[0]}  |  maior tranco de velocidade entre quadros: {p0[1]:.2f} -> {p1[1]:.2f}',
           f'  sincronia: típico {r0[0] * 1000:.0f} -> {r1[0] * 1000:.0f} ms; acima de 100 ms: {r0[1]}/{r0[2]} -> {r1[1]}/{r1[2]}']
    rel += [f'    em {t:5.1f} s: boca {"atrasada" if e > 0 else "adiantada"} {abs(e) * 1000:.0f} ms' for t, e in e1 if abs(e) > 0.10]
    with open(os.path.join(S.OUT, nome + '_relatorio.txt'), 'a', encoding='utf-8') as f:
        f.write('\n'.join(rel) + '\n')
    print('\n'.join(rel))


if __name__ == '__main__':
    main()
