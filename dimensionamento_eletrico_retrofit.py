# -*- coding: utf-8 -*-
"""Dimensionamento eletrico do projeto RETROFIT (07/11/2026).

Roda a partir da raiz do projeto:   python dimensionamento_eletrico_retrofit.py

Por que este arquivo existe: o retrofit moveu o Peltier do barramento de 24 V
para o ramal de 12 V (uma pastilha e 12 V; duas em serie eram 24 V). Isso muda a
arvore de cargas, os fusiveis, as bitolas e a queda de tensao. Os documentos das
camadas 3 e 4 foram reescritos a partir dos numeros que saem daqui.

A corrente da pastilha NAO e chutada: vem do modelo termico do projeto
(cad_corte/V13_RETROFIT_1_PELTIER/termica_v13.py), resolvido no ponto de
operacao, igual ao que a analise termica usa.

Hipoteses marcadas com (H) sao valores de catalogo/estimativa que a bancada
tem de confirmar. Tudo o mais e calculado.
"""
from __future__ import annotations

import os
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
CAD = os.path.join(ROOT, 'painel_interativo', 'cad_corte')
sys.path.insert(0, os.path.join(CAD, 'V13_RETROFIT_1_PELTIER'))
sys.path.insert(0, CAD)

import parametros_v13 as P
import termica_v13 as T

K = 273.15
LIN = '=' * 78

# --------------------------------------------------------------------------- #
# Constantes de dimensionamento
# --------------------------------------------------------------------------- #
RHO_CU = 0.0225        # ohm.mm2/m — cobre a 70 C (condutor em canaleta, PVC 70 C)
QUEDA_MAX_PCT = 3.0    # % — limite de projeto para queda de tensao em cada ramal
BITOLAS = (0.5, 0.75, 1.0, 1.5, 2.5, 4.0)   # mm2 comerciais
# Capacidade de conducao (A) — NBR 5410 tab. 36, 2 condutores carregados,
# metodo B1 (eletroduto/canaleta embutida), PVC 70 C, a 30 C.
AMPACIDADE = {0.5: 7.0, 0.75: 9.0, 1.0: 11.0, 1.5: 15.5, 2.5: 21.0, 4.0: 28.0}
# Serie comercial de fusiveis de lamina ATO/ATC e cartucho
FUSIVEIS = (1, 2, 3, 4, 5, 7.5, 10, 15, 20, 25, 30)

ETA_CONV = 0.88        # (H) rendimento tipico de conversor buck chaveado


def titulo(t):
    print('\n' + LIN)
    print(t)
    print(LIN)


def fusivel_para(i_cont, i_pico=None, fator=1.5):
    """Menor fusivel comercial acima de fator*i_cont e que tolere o pico."""
    alvo = i_cont * fator
    if i_pico:
        alvo = max(alvo, i_pico * 1.15)
    for f in FUSIVEIS:
        if f >= alvo:
            return f
    return FUSIVEIS[-1]


def bitola_para(i_cont, comprimento_m, tensao_v):
    """Menor bitola que atende ampacidade E queda de tensao."""
    limite_v = tensao_v * QUEDA_MAX_PCT / 100.0
    for s in BITOLAS:
        if AMPACIDADE[s] < i_cont:
            continue
        # ida e volta: 2 x comprimento
        dv = 2.0 * RHO_CU * comprimento_m * i_cont / s
        if dv <= limite_v:
            return s, dv, dv / tensao_v * 100.0
    s = BITOLAS[-1]
    dv = 2.0 * RHO_CU * comprimento_m * i_cont / s
    return s, dv, dv / tensao_v * 100.0


# --------------------------------------------------------------------------- #
# 1. A corrente da pastilha, do modelo termico
# --------------------------------------------------------------------------- #
def peltier(tamb_c=25.0):
    tamb = tamb_c + K
    t_ar, _, _ = T.equilibrio_frio(tamb, posicoes=True, ventoinhas=True)
    ua = T.UA() + T.UA_pontes()['total']
    q = ua * (tamb - t_ar) + T.ganho_interno(True, True)
    qc, pe, th, tc, i = T.tec_ponto(t_ar, tamb, 0.10, T.RTH_FRIO_COM_VENT,
                                    q / T.N_TEC)
    # arranque: camara ainda no ambiente, lado frio sem carga -> corrente maxima
    _, pe0, _, _, i0 = T.tec_ponto(tamb, tamb, 0.10, T.RTH_FRIO_COM_VENT, 0.0)
    return dict(t_ar=t_ar - K, i_regime=i, pe_regime=pe, i_arranque=i0,
                pe_arranque=pe0, th=th - K, tc=tc - K, qc=qc)


def main():
    pel = peltier(25.0)
    pel30 = peltier(30.0)

    titulo('0. DE ONDE VEM CADA NUMERO')
    print(f'  geometria ......... parametros_v13.py  '
          f'({P.W_GROSS:g} x {P.D_GROSS:g} x {P.H_GROSS:g} mm, isolante {P.E:g} mm EXTERNO)')
    print(f'  fisica ............ termica_v13.py  (N_TEC = {T.N_TEC}, V_TEC = {T.V_TEC:g} V)')
    print(f'  PTC ............... {P.PTC_POT_W:g} W / {P.PTC_V:g} V '
          f'= {P.PTC_POT_W / P.PTC_V:.2f} A')
    print(f'  cobre ............. rho = {RHO_CU} ohm.mm2/m a 70 C')
    print(f'  queda admitida .... {QUEDA_MAX_PCT:g} % por ramal')

    # ---------------------------------------------------------------- 1
    titulo('1. A PASTILHA PELTIER — agora alimentada em 12 V (era 24 V com duas)')
    print(f'  {"condicao":<34} {"I (A)":>7} {"Pe (W)":>8} {"Th (C)":>8} {"Tc (C)":>8}')
    print(f'  {"arranque (camara a 25 C)":<34} {pel["i_arranque"]:7.2f} '
          f'{pel["pe_arranque"]:8.1f} {"-":>8} {"-":>8}')
    print(f'  {"regime (equilibrio a 25 C amb)":<34} {pel["i_regime"]:7.2f} '
          f'{pel["pe_regime"]:8.1f} {pel["th"]:8.1f} {pel["tc"]:8.1f}')
    print(f'  {"regime (equilibrio a 30 C amb)":<34} {pel30["i_regime"]:7.2f} '
          f'{pel30["pe_regime"]:8.1f} {pel30["th"]:8.1f} {pel30["tc"]:8.1f}')
    print()
    print('  O ARRANQUE e o numero que dimensiona fusivel e condutor: com a camara')
    print('  ainda na temperatura ambiente o lado frio nao tem carga, o dT da pastilha')
    print('  e zero e a corrente e a maxima do ciclo.')
    i_pel = pel['i_arranque']

    # ---------------------------------------------------------------- 2
    titulo('2. ARVORE DE CARGAS')
    # (nome, tensao, I continua, I pico, (H)?)
    cargas_12 = [
        ('Pastilha Peltier TEC1-12706 (MOS1)', pel['i_regime'], i_pel, False),
        ('Ventoinha do dissipador quente', 0.20, 0.30, True),
        ('2x ventoinha dos dutos 40 mm', 0.30, 0.45, True),
        ('8 posicoes de ensaio (LED + 1 k)', 0.080, 0.080, False),
    ]
    cargas_12_alt = [
        ('Aquecedor PTC (MOS2) — alternativo ao Peltier',
         P.PTC_POT_W / P.PTC_V, P.PTC_POT_W / P.PTC_V * 1.6, False),
    ]
    cargas_5 = [
        ('Arduino Mega 2560 R3', 0.10, 0.15, True),
        ('ESP32-WROOM-32U (pico de TX Wi-Fi)', 0.12, 0.35, True),
        ('Display OLED 0,96" I2C', 0.02, 0.03, True),
        ('Modulo 8 reles 5 V (bobinas + opto)', 0.56, 0.64, True),
        ('MAX485 + RTC + conversor de nivel', 0.03, 0.05, True),
    ]

    def soma(lst):
        return sum(c[1] for c in lst), sum(c[2] for c in lst)

    i12_c, i12_p = soma(cargas_12)
    i5_c, i5_p = soma(cargas_5)
    i_ptc = P.PTC_POT_W / P.PTC_V

    print('  RAMAL DE 12 V (atras do T3) — modo FRIO, que e o pior caso')
    for n, ic, ip, h in cargas_12:
        print(f'    {n:<48} {ic:5.2f} A  (pico {ip:4.2f} A){"  (H)" if h else ""}')
    print(f'    {"TOTAL CONTINUO":<48} {i12_c:5.2f} A  (pico {i12_p:4.2f} A)')
    print()
    print('  RAMAL DE 12 V — modo QUENTE (o PTC substitui a pastilha, nao soma)')
    for n, ic, ip, h in cargas_12_alt:
        print(f'    {n:<48} {ic:5.2f} A  (pico {ip:4.2f} A)')
    i12_quente = i12_c - pel['i_regime'] + i_ptc
    print(f'    {"TOTAL CONTINUO no modo quente":<48} {i12_quente:5.2f} A')
    print('    O controle e bivalente: refrigera OU aquece, nunca os dois. Mesmo')
    print('    assim o ramal e dimensionado pelo modo frio, que e maior.')
    print()
    print('  RAMAL DE 5 V (atras do T2)')
    for n, ic, ip, h in cargas_5:
        print(f'    {n:<48} {ic:5.2f} A  (pico {ip:4.2f} A){"  (H)" if h else ""}')
    print(f'    {"TOTAL CONTINUO":<48} {i5_c:5.2f} A  (pico {i5_p:4.2f} A)')
    print()
    # 24 V: refletir os ramais pelos conversores
    p12 = 12.0 * i12_p
    p5 = 5.0 * i5_p
    i24_t3 = p12 / ETA_CONV / 24.0
    i24_t2 = p5 / ETA_CONV / 24.0
    cargas_24 = [
        ('T3 (24->12 V) refletido, no pico do ramal de 12 V', i24_t3),
        ('T2 (24->5 V) refletido, no pico do ramal de 5 V', i24_t2),
        ('Modulo N4AIC24 (alimentacao permanente)', 0.05),
        ('Bobina do rele de interface KM1', 0.03),
        ('4 sinaleiros LED 22 mm 24 V', 0.08),
    ]
    i24 = sum(c[1] for c in cargas_24)
    print(f'  RAMAL DE 24 V (saida da fonte PS1) — eta do conversor = {ETA_CONV:.2f} (H)')
    for n, ic in cargas_24:
        print(f'    {n:<48} {ic:5.2f} A')
    print(f'    {"TOTAL":<48} {i24:5.2f} A')
    print(f'    A fonte e de 10 A: folga de {(10 - i24) / 10 * 100:.0f} %.')

    # ---------------------------------------------------------------- 3
    titulo('3. FUSIVEIS — antes (projeto original) x agora')
    linhas = [
        ('F1', 'Geral de 24 V, apos a fonte', i24, None, 10, 'cartucho'),
        ('F2', 'Ramal do T2 (logica 5 V)', i24_t2, None, 2, 'cartucho'),
        ('F3', 'Ramal do PTC (MOS2)', i_ptc, i_ptc * 1.6, 5, 'lamina ATO'),
        ('F4', 'Ramal de 12 V, saida do T3', i12_c, i12_p, 5, 'lamina ATO'),
        ('F5..F12', 'Uma posicao de ensaio (cada)', 0.010, 0.010, 1, 'lamina ATO'),
    ]
    print(f'  {"id":<9} {"circuito":<30} {"I cont":>7} {"I pico":>7} '
          f'{"antes":>6} {"AGORA":>6}  formato')
    for id_, desc, ic, ip, antes, fmt in linhas:
        f = fusivel_para(ic, ip)
        marca = '' if f == antes else '   <-- MUDOU'
        print(f'  {id_:<9} {desc:<30} {ic:6.2f}A {(f"{ip:6.2f}A" if ip else "     -"):>7} '
              f'{antes:5g}A {f:5g}A  {fmt}{marca}')
    print()
    print('  F3 CAIU de 5 A para 3 A: o PTC de 15 W em 12 V puxa 1,25 A continuos,')
    print('  contra 4,17 A do PTC de 50 W. Quem fixa o valor em 3 A e a corrente de')
    print('  partida do PTC frio (resistencia baixa a frio), estimada em 1,6x (H) — por')
    print('  isso nao e 2 A. Fusivel de 5 A num ramal de 1,25 A nao protege o fio.')
    print('  F4 SUBIU de 5 A para 10 A: o ramal de 12 V passou a carregar a pastilha.')
    print('  F1 CAIU de 10 A para 7,5 A: com o Peltier atras do T3, o barramento de')
    print('  24 V ficou com 4,18 A. Manter 10 A ali deixaria o fusivel generico acima')
    print('  da propria carga somada dos ramais.')
    print('  F5..F12 seguem em 1 A: protegem o CABO da posicao, nao o LED de 10 mA.')

    # ---------------------------------------------------------------- 4
    titulo('4. CONDUTORES — bitola por ampacidade E queda de tensao')
    trechos = [
        ('PS1 -> F1 -> BD-24V', 24.0, i24, 0.8),
        ('BD-24V -> T3', 24.0, i24_t3, 0.5),
        ('BD-24V -> T2', 24.0, i24_t2, 0.5),
        ('T3 -> F4 -> BD-12V', 12.0, i12_p, 0.5),
        ('BD-12V -> MOS1 -> pastilha Peltier', 12.0, i_pel, 1.8),
        ('BD-12V -> MOS2 -> PTC', 12.0, i_ptc * 1.6, 1.8),
        ('BD-12V -> ventoinhas da camara', 12.0, 0.75, 1.8),
        ('BD-12V -> uma posicao de ensaio', 12.0, 0.010, 2.2),
        ('T2 -> BD-5V -> logica', 5.0, i5_p, 0.6),
    ]
    print(f'  {"trecho":<38} {"V":>4} {"I":>6} {"L":>5} {"bitola":>8} '
          f'{"queda":>7} {"%":>6}')
    for nome, v, i, l in trechos:
        s, dv, pct = bitola_para(max(i, 0.05), l, v)
        print(f'  {nome:<38} {v:3.0f}V {i:5.2f}A {l:4.1f}m {s:6.2f}mm2 '
              f'{dv:6.3f}V {pct:5.2f}%')
    print()
    print('  O criterio que manda aqui e a QUEDA, nao a ampacidade: 0,5 mm2 conduz 7 A,')
    print('  mas em 12 V cada 0,36 V de queda ja sao 3 %. O trecho critico e o da')
    print('  pastilha, que junta a maior corrente com o maior comprimento.')
    print('  Minimo de projeto: 0,5 mm2 em sinal e 0,75 mm2 em potencia, mesmo onde o')
    print('  calculo permitiria menos — robustez mecanica de bancada didatica.')

    # ---------------------------------------------------------------- 5
    titulo('5. RENOVACAO DE AR — a comporta encolheu com a camara')
    import importlib.util
    v12 = os.path.join(CAD, 'V12_SUPORTES_PTC_LAMPADAS_FANS_INTERNAS', 'parametros_v12.py')
    sys.path.insert(0, os.path.dirname(v12))
    spec = importlib.util.spec_from_file_location('parametros_v12', v12)
    P12 = importlib.util.module_from_spec(spec)
    sys.modules['parametros_v12'] = P12
    spec.loader.exec_module(P12)
    sys.path.pop(0)

    a_antes = P12.COMP_W * P12.COMP_H / 1e6
    a_agora = P.COMP_W * P.COMP_H / 1e6
    vol_antes = P12.resumo()['vol_livre_L'] / 1000.0
    vol = P.resumo()['vol_livre_L'] / 1000.0
    print(f'  area livre da comporta ... antes {a_antes * 1e6:.0f} mm2  '
          f'agora {a_agora * 1e6:.0f} mm2  ({(a_agora / a_antes - 1) * 100:+.0f} %)')
    print(f'  volume livre da camara ... antes {vol_antes * 1000:.2f} L  '
          f'agora {vol * 1000:.2f} L  ({(vol / vol_antes - 1) * 100:+.0f} %)')
    lento = (vol / a_agora) / (vol_antes / a_antes)
    print()
    print(f'  {"v na comporta (H)":>18} {"vazao":>12} {"1 troca":>10} {"5 trocas":>10}')
    for v in (0.3, 0.5, 1.0, 2.0):
        q = v * a_agora                      # m3/s
        t1 = vol / q
        print(f'  {v:15.1f} m/s {q * 3600:9.2f} m3/h {t1:8.0f} s {5 * t1:8.0f} s')
    print()
    print('  (H) A velocidade na comporta NAO foi medida: depende da ventoinha de 40 mm,')
    print('  da perda de carga dos dutos e da comporta oposta. Os numeros acima sao a')
    print('  faixa plausivel, nao resultado de ensaio.')
    print(f'  O que o calculo garante, sem depender da velocidade: o tempo de renovacao')
    print(f'  e proporcional a volume/area. A area caiu {(1 - a_agora / a_antes) * 100:.0f} % '
          f'e o volume caiu {(1 - vol / vol_antes) * 100:.0f} %,')
    print(f'  entao a renovacao ficou {lento:.2f}x mais lenta que na camara antiga,')
    print('  qualquer que seja a ventoinha. Aceitavel porque a comporta so abre FORA')
    print('  do ensaio em regime.')

    # ---------------------------------------------------------------- 6
    titulo('6. SINTESE PARA OS DOCUMENTOS')
    print(f'  - A pastilha e 12 V / {i_pel:.2f} A no arranque, {pel["i_regime"]:.2f} A em regime.')
    print(f'  - O ramal de 12 V carrega {i12_c:.2f} A continuos (pico {i12_p:.2f} A).')
    print(f'  - T3 tem de ser de 10 A. LM2596 (3 A) e XL4016 (8 A nominais, ~5 A reais)')
    print('    NAO servem.')
    print(f'  - F4 (ramal de 12 V): {fusivel_para(i12_c, i12_p):g} A '
          f'(era 5 A). F3 (PTC): {fusivel_para(i_ptc, i_ptc * 1.6):g} A (era 5 A). '
          f'F1 (geral 24 V): {fusivel_para(i24):g} A (era 10 A).')
    print(f'  - A fonte de 24 V / 10 A atende com {(10 - i24) / 10 * 100:.0f} % de folga.')
    s_pel, dv_pel, pct_pel = bitola_para(i_pel, 1.8, 12.0)
    print(f'  - Trecho critico de condutor: BD-12V -> pastilha, {s_pel:g} mm2 '
          f'({dv_pel:.3f} V = {pct_pel:.2f} % de queda em 1,8 m).')
    print('  - O barramento BD-POT de 24 V NAO alimenta mais o Peltier: so T2, T3 e')
    print('    o N4AIC24. A cadeia de emergencia do KM1 tem de cortar o que alimenta')
    print('    o T3, senao a pastilha continua energizada com a emergencia acionada.')
    print()


if __name__ == '__main__':
    main()
