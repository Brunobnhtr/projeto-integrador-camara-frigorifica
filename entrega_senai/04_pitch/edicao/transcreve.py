"""Transcreve, palavra por palavra (Whisper turbo), os vídeos do Flow e as vozes reais tratadas.

Saída: edicao/transcricoes/<nome>.json  ({"duracao": s, "palavras": [[palavra, ini, fim], ...]})
Uso:   py -3.12 transcreve.py          (pula o que já foi transcrito)
"""
import json, os, subprocess, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
PITCH = os.path.dirname(AQUI)
OUT = os.path.join(AQUI, 'transcricoes')
os.makedirs(OUT, exist_ok=True)

FONTES = {
    'veo_bruno': 'video gemini/bruno.mp4',
    'veo_gilber': 'video gemini/gilber.mp4',
    'veo_pedro': 'video gemini/pedro.mp4',
    'veo_tauan': 'video gemini/tauan.mp4',
    'real_02_gilberson': 'videos/audio_tratado/02_gilberson_problema.wav',
    'real_03_proposta': 'videos/audio_tratado/03_pedro_proposta.wav',
    'real_04_pedro': 'videos/audio_tratado/04_pedro_como_funciona.wav',
    'real_05_tauan': 'videos/audio_tratado/05_tauan_resultados.wav',
    'real_06_bruno': 'videos/audio_tratado/06_bruno_valor.wav',
    'nova_A_gemeo': 'audio falas novas/A_gemeo_em_acao.m4a',
    'nova_B_rastreabilidade': 'audio falas novas/B_rastreabilidade.m4a',
    'nova_C_camara': 'audio falas novas/C_camara_nova.m4a',
}


def duracao(f):
    return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f],
                                capture_output=True, text=True).stdout)


def main():
    import whisper
    modelo = None
    for nome, rel in FONTES.items():
        destino = os.path.join(OUT, nome + '.json')
        if os.path.exists(destino) and '--refaz' not in sys.argv:
            continue
        modelo = modelo or whisper.load_model('turbo')
        f = os.path.join(PITCH, rel)
        r = modelo.transcribe(f, language='pt', word_timestamps=True)
        pal = [[w['word'].strip(), round(w['start'], 3), round(w['end'], 3)] for s in r['segments'] for w in s['words']]
        json.dump({'fonte': rel, 'duracao': duracao(f), 'texto': r['text'].strip(), 'palavras': pal},
                  open(destino, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print(nome, len(pal), 'palavras')


if __name__ == '__main__':
    main()
