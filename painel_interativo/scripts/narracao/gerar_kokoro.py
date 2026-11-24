"""Gera a voz da narração com o Kokoro (local, gratuito, roda no processador).

Lê public/narracao/textos.json (gerado por exporta_textos.mjs), grava um
.wav por fala com o nome = chave da fala, e atualiza manifesto.json — o site
toca esses arquivos no lugar da voz do navegador.

Instalação (uma vez, num Python 3.10–3.12; o 3.14 pode não ter as rodas):
    py -3.12 -m venv .venv-voz
    .venv-voz\\Scripts\\activate
    pip install "kokoro>=0.9" soundfile
    (o português usa o espeak-ng: instale de https://github.com/espeak-ng/espeak-ng/releases)

Uso (na pasta painel_interativo):
    node scripts/narracao/exporta_textos.mjs
    python scripts/narracao/gerar_kokoro.py --voz pf_dora
Vozes em português do Brasil: pf_dora (feminina), pm_alex e pm_santa (masculinas).
"""
import argparse
import json
from pathlib import Path

PASTA = Path('public/narracao')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--voz', default='pf_dora')
    ap.add_argument('--velocidade', type=float, default=1.0)
    ap.add_argument('--refazer', action='store_true', help='gera de novo mesmo os que já existem')
    a = ap.parse_args()

    from kokoro import KPipeline  # importado aqui para a ajuda funcionar sem o pacote
    import numpy as np
    import soundfile as sf

    textos = json.loads((PASTA / 'textos.json').read_text(encoding='utf-8'))
    manifesto_p = PASTA / 'manifesto.json'
    manifesto = json.loads(manifesto_p.read_text(encoding='utf-8')) if manifesto_p.exists() else {}
    pipe = KPipeline(lang_code='p')   # 'p' = português do Brasil
    for i, t in enumerate(textos, 1):
        arq = f"{t['chave']}.wav"
        if (PASTA / arq).exists() and not a.refazer:
            manifesto[t['chave']] = arq
            continue
        partes = [audio for _, _, audio in pipe(t['texto'], voice=a.voz, speed=a.velocidade)]
        sf.write(PASTA / arq, np.concatenate(partes), 24000)
        manifesto[t['chave']] = arq
        print(f'{i}/{len(textos)} {arq}  {t["texto"][:70]}')
    manifesto_p.write_text(json.dumps(manifesto, indent=1), encoding='utf-8')
    print(f'manifesto: {len(manifesto)} falas')


if __name__ == '__main__':
    main()
