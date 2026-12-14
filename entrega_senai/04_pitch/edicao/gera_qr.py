"""QR code do site do gêmeo digital (GitHub Pages) para a cartela final do pitch.

Uso:  C:/Users/Bruno/.venvs/pitch_audio/Scripts/python.exe gera_qr.py   -> montagem/qr_gemeo.png
(o monta_pitch.py roda no Python do sistema, que não tem o segno; por isso o QR é feito à parte)
"""
import os
import segno

AQUI = os.path.dirname(os.path.abspath(__file__))
URL = 'https://brunobnhtr.github.io/projeto-integrador-camara-frigorifica/'
os.makedirs(os.path.join(AQUI, 'montagem'), exist_ok=True)
qr = segno.make(URL, error='q', micro=False)
# 6 px por módulo, sem borda (o cartão branco da cartela já é a zona de silêncio)
qr.save(os.path.join(AQUI, 'montagem', 'qr_gemeo.png'), scale=6, border=0, dark='#05101e', light='#ffffff')
print('versão', qr.version, 'módulos', qr.symbol_size(scale=1, border=0))
