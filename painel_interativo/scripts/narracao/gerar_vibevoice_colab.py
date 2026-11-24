"""Gera a voz da narração com o Microsoft VibeVoice — no Google Colab
(gratuito, com GPU NVIDIA T4). O VibeVoice precisa de placa NVIDIA; o
computador do projeto tem uma AMD RX 580, por isso o Colab.

O VibeVoice-Realtime-0.5B é feito para inglês; o português é uma das 9
línguas "experimentais" (ver o docs/vibevoice-realtime-0.5b.md do repositório).
Ouça algumas falas antes de gerar todas. Se não ficar bom, use o Kokoro
(gerar_kokoro.py), que tem vozes próprias em pt-BR.

Como usar no Colab (Ambiente de execução → Alterar → GPU T4):
  1. Envie public/narracao/textos.json para o Colab (ícone de pasta, upload).
  2. Numa célula:
        !git clone https://github.com/microsoft/VibeVoice.git
        %cd VibeVoice
        !pip install -e .[streamingtts]
        !bash demo/download_experimental_voices.sh
        !ls demo/voices     # anote o nome da voz em português
  3. Envie este arquivo e rode:
        !python gerar_vibevoice_colab.py --textos /content/textos.json --voz <nome-da-voz-pt>
  4. Baixe a pasta /content/narracao_vibevoice (zip) e copie os .wav e o
     manifesto.json para public/narracao/ do projeto.

O script chama o demo oficial de inferência a partir de arquivo, uma fala
por vez, e pega o .wav que ele grava. Confira na saída do primeiro item
onde o demo salva o áudio; ajuste --saida_demo se for outra pasta.
"""
import argparse
import json
import shutil
import subprocess
import time
from pathlib import Path


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--textos', default='/content/textos.json')
    ap.add_argument('--voz', required=True, help='nome da voz (pasta demo/voices depois do download)')
    ap.add_argument('--modelo', default='microsoft/VibeVoice-Realtime-0.5B')
    ap.add_argument('--saida_demo', default='outputs', help='pasta onde o demo grava os .wav')
    ap.add_argument('--destino', default='/content/narracao_vibevoice')
    ap.add_argument('--limite', type=int, default=0, help='gera só as N primeiras (para ouvir antes)')
    a = ap.parse_args()

    textos = json.loads(Path(a.textos).read_text(encoding='utf-8'))
    if a.limite:
        textos = textos[:a.limite]
    destino = Path(a.destino)
    destino.mkdir(parents=True, exist_ok=True)
    manifesto = {}
    for i, t in enumerate(textos, 1):
        txt = Path(f'/tmp/fala_{t["chave"]}.txt')
        txt.write_text(t['texto'], encoding='utf-8')
        inicio = time.time()
        subprocess.run(['python', 'demo/realtime_model_inference_from_file.py', '--model_path', a.modelo,
                        '--txt_path', str(txt), '--speaker_name', a.voz], check=True)
        novos = sorted((p for p in Path(a.saida_demo).rglob('*.wav') if p.stat().st_mtime >= inicio),
                       key=lambda p: p.stat().st_mtime)
        if not novos:
            raise SystemExit(f'não achei o .wav gerado em {a.saida_demo}: confira onde o demo salva e use --saida_demo')
        arq = f'{t["chave"]}.wav'
        shutil.copy(novos[-1], destino / arq)
        manifesto[t['chave']] = arq
        print(f'{i}/{len(textos)} {arq}  {t["texto"][:70]}')
    (destino / 'manifesto.json').write_text(json.dumps(manifesto, indent=1), encoding='utf-8')
    shutil.make_archive(str(destino), 'zip', destino)
    print(f'pronto: {destino}.zip ({len(manifesto)} falas)')


if __name__ == '__main__':
    main()
