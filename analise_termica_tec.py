# -*- coding: utf-8 -*-
"""Analise termica da camara — versao RETROFIT (V13), 8 cenarios.

Roda a partir da raiz do projeto:   python analise_termica_tec.py

A fisica esta em painel_interativo/cad_corte/V13_RETROFIT_1_PELTIER/termica_v13.py
e as dimensoes em parametros_v13.py, da revisao V13 do CAD.

O que mudou em relacao a versao anterior deste arquivo (que lia parametros_v11
e termica.py com N_TEC = 2):
  - UMA pastilha TEC1-12706 em 12 V, nao duas em serie em 24 V;
  - camara de 260 x 180 x 190 mm (8,89 L), nao 300 x 200 x 250 (15,0 L);
  - isolante de 20 mm colado POR FORA do acrilico, nao 1 mm por dentro;
  - PTC de 15 W / 12 V, nao 80 W / 24 V.

Nada aqui usa "60 W de capacidade": a capacidade da Peltier e recalculada em
cada ponto de operacao pelo modelo de tres termos.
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

# Alvos do ensaio
ALVO_FRIO_C = 5.0
ALVO_QUENTE_C = 50.0
# Limite pratico do PMMA (acrilico) na parede proxima ao PTC
LIMITE_PMMA_C = 60.0


def c(v):
    return v - K


def fmt_c(v):
    return 'sem solucao' if v is None else f'{c(v):7.1f} C'


def linha(titulo):
    print('\n' + LIN)
    print(titulo)
    print(LIN)


def main():
    r = P.resumo()
    pontes = T.UA_pontes()
    ua = T.UA() + pontes['total']

    linha('DADOS DE ENTRADA (todos de V13_RETROFIT_1_PELTIER/parametros_v13.py)')
    print(f'  camara interna bruta ...... {P.W_GROSS:g} x {P.D_GROSS:g} x {P.H_GROSS:g} mm '
          f'= {r["vol_bruto_L"]:.2f} L')
    print(f'  volume livre (PTC + dissipador descontados) = {r["vol_livre_L"]:.2f} L')
    print(f'  area interna (6 faces) .... {T.area_interna():.4f} m2')
    print(f'  isolante .................. {P.E:g} mm POR FORA do acrilico, '
          f'k = {P.ISO_K:g} W/mK')
    print(f'  U das paredes ............. {T.U_global():.3f} W/m2K')
    print(f'  UA paredes ................ {T.UA():.3f} W/K')
    print(f'  UA pontes termicas ........ {pontes["total"]:.4f} W/K  '
          f'(tirantes {pontes["tirantes"]:.4f} + grampos {pontes["grampos"]:.4f} '
          f'+ junta {pontes["junta_porta"]:.4f})')
    print(f'  UA total .................. {ua:.3f} W/K')
    print(f'  {T.N_TEC}x TEC1-12706 a {T.V_TEC:g} V, alfa={T.ALPHA} V/K, '
          f'R={T.R_ELEC} ohm, K={T.K_TEC} W/K')
    print(f'  PTC ....................... {P.PTC_POT_W:g} W / {P.PTC_V:g} V '
          f'= {P.PTC_POT_W / P.PTC_V:.2f} A')
    print()
    print('  REFERENCIA PARA COMPARAR: a camara anterior (15,0 L, isolante de 1 mm por')
    print('  dentro, DUAS pastilhas) tinha area de 0,3700 m2 e UA de 1,46 W/K.')

    # ------------------------------------------------------------------ 1 e 2
    linha(f'CENARIO 1 e 2 — refrigeracao: ambiente 25 C e 30 C, alvo {ALVO_FRIO_C:g} C')
    print(f'  {"ambiente":>10} {"Rth quente":>11} {"T ar":>11} {"Qc total":>10} '
          f'{"Qh rejeitado":>13} {"Th":>10} {"atende?":>9}')
    for tamb_c in (25.0, 30.0):
        for rth in (0.10, 0.15):
            t_ar, qc, qh = T.equilibrio_frio(tamb_c + K, rth, posicoes=True)
            th = tamb_c + qh * rth
            ok = 'SIM' if (t_ar and c(t_ar) <= ALVO_FRIO_C) else 'NAO'
            print(f'  {tamb_c:9.0f} C {rth:10.2f}  {fmt_c(t_ar)} {qc:9.1f} W '
                  f'{qh:12.1f} W {th:9.1f} C {ok:>9}')
    print('  Qh e o calor que o dissipador QUENTE tem de rejeitar (Qc + potencia')
    print('  eletrica). E esse numero que dimensiona o dissipador externo.')
    print()
    print('  Com UMA pastilha o Qh caiu junto: o dissipador quente de um unico modulo')
    print('  rejeita cerca de metade do que o conjunto duplo rejeitava, o que torna')
    print('  viavel usar dissipador + ventoinha de cooler de PC reaproveitado.')

    # --------------------------------------------------------------------- 3
    linha(f'CENARIO 3 — aquecimento: ambiente 25 C, alvo {ALVO_QUENTE_C:g} C')
    print(f'  {"posicoes":>10} {"PTC necessario":>16} {"T com PTC 15 W":>18} '
          f'{"T com PTC 30 W":>18}')
    for pos in (False, True):
        p_nec = T.potencia_para(25 + K, ALVO_QUENTE_C + K, posicoes=pos)
        t15, _ = T.equilibrio_quente(25 + K, 15, posicoes=pos)
        t30, _ = T.equilibrio_quente(25 + K, 30, posicoes=pos)
        print(f'  {"ligadas" if pos else "apagadas":>10} {p_nec:14.1f} W '
              f'{c(t15):15.1f} C {c(t30):15.1f} C')
    print()
    print(f'  O PTC ESCOLHIDO E O DE {P.PTC_POT_W:g} W ({P.PTC_V:g} V, '
          f'{P.PTC_POT_W / P.PTC_V:.2f} A) — ver a lista de materiais.')
    print('  ATENCAO AO RACIOCINIO QUE FOI DESCARTADO: na camara antiga o PTC de 80 W')
    print('  dava 2,3x de margem sobre os 34 W necessarios, e levado ao maximo parava')
    print('  em 81 C. Aqui a mesma logica de margem REPROVA:')
    for p_w in (15, 30, 50, 80):
        t, _ = T.equilibrio_quente(25 + K, p_w)
        t30, _ = T.equilibrio_quente(30 + K, p_w)
        risco = '' if c(t) <= 80 else '   <-- PMMA amolece'
        print(f'    PTC de {p_w:3d} W -> {c(t):5.0f} C a 25 C de ambiente, '
              f'{c(t30):5.0f} C a 30 C{risco}')
    print('  Menos volume e mais isolante cortam a potencia necessaria junto. Nesta')
    print('  camara, potencia de aquecimento a mais e RISCO, nao folga.')
    print(f'  Limite pratico do PMMA: nao passar de {LIMITE_PMMA_C:g} C na parede perto do PTC.')
    print()
    print('  O PTC continua tendo de ser MODULADO por PWM (agora no modulo MOSFET MOS2,')
    print('  nao mais na ponte-H BTS7960). A diferenca e que com 15 W o pior caso de')
    print('  falha do controle para em 66 C, nao em 100 C.')
    print()
    print('  ATENCAO — ISTO E MODELO, NAO ENSAIO. As temperaturas dependem de hipoteses')
    print('  que so a bancada fecha: eficiencia do dissipador (0,10-0,15 K/W), contato')
    print('  termico da pastilha, qualidade da vedacao e do isopor de 20 mm. Um contato')
    print('  ruim come 10-20 K e o modelo nao ve.')

    # --------------------------------------------------------------------- 4
    linha('CENARIO 4 — as 8 posicoes de LED acesas (~1 W dentro da camara)')
    t_off, q_off, _ = T.equilibrio_frio(25 + K, 0.10, posicoes=False)
    t_on, q_on, _ = T.equilibrio_frio(25 + K, 0.10, posicoes=True)
    print(f'  8 posicoes apagadas ... {fmt_c(t_off)}   carga {q_off:5.1f} W')
    print(f'  8 posicoes acesas ..... {fmt_c(t_on)}   carga {q_on:5.1f} W')
    print(f'  penalidade ............ {c(t_on) - c(t_off):+5.1f} K  '
          f'(as posicoes ficam dentro do volume refrigerado)')
    print('  As 8 posicoes somam ~1 W. O ensaio de frio pode rodar com elas acesas,')
    print('  que e o caso real. A penalidade subiu um pouco em relacao a camara grande')
    print('  porque o mesmo 1 W agora e despejado num UA tres vezes menor.')

    # --------------------------------------------------------------------- 5
    linha('CENARIO 5 — ventoinhas funcionando normalmente x paradas')
    t_v, q_v, _ = T.equilibrio_frio(25 + K, 0.10, ventoinhas=True)
    t_s, q_s, _ = T.equilibrio_frio(25 + K, 0.10, ventoinhas=False)
    print(f'  ventoinhas ligadas ..... {fmt_c(t_v)}   carga {q_v:5.1f} W   '
          f'U {T.U_global(ventoinhas=True):.3f}')
    print(f'  ventoinhas paradas ..... {fmt_c(t_s)}   carga {q_s:5.1f} W   '
          f'U {T.U_global(ventoinhas=False):.3f}')
    print('  ATENCAO: a temperatura MEDIA quase nao piora com as ventoinhas paradas —')
    print('  o que cai e o vazamento pelas paredes. Entao o intertravamento NAO se')
    print('  justifica por temperatura media. Ele se justifica por tres coisas:')
    print('    a) sem circulacao o ar estratifica e o sensor nao ve o ponto quente;')
    print('    b) o PTC ligado sem escoamento superaquece a propria carcaca;')
    print('    c) o dissipador frio sem escoamento forma gelo e perde capacidade.')
    print('  Com 20 mm de isolante o item (a) ficou MAIS critico, nao menos: a parede')
    print('  quase nao troca, entao o unico mecanismo de homogeneizacao e a ventoinha.')

    # --------------------------------------------------------------------- 6
    linha('CENARIO 6 — dissipador quente com diferentes resistencias termicas')
    print(f'  {"Rth (K/W)":>10} {"T ar":>11} {"Qc":>9} {"Qh":>9} {"Th":>10} '
          f'{"observacao":>24}')
    for rth in (0.05, 0.08, 0.10, 0.15, 0.20, 0.30, 0.45, 0.60):
        t_ar, qc, qh = T.equilibrio_frio(25 + K, rth)
        th = 25 + qh * rth
        if t_ar is None:
            obs = 'nao refrigera'
        elif th > 70:
            obs = 'Th>70 C: risco p/ TEC'
        elif th > 55:
            obs = 'Th alta, mas atende'
        elif c(t_ar) > ALVO_FRIO_C:
            obs = f'NAO atinge {ALVO_FRIO_C:g} C'
        else:
            obs = 'ok'
        print(f'  {rth:10.2f} {fmt_c(t_ar)} {qc:8.1f} {qh:8.1f} {th:9.1f} C {obs:>24}')
    print('  Referencia pratica: cooler de CPU torre pequeno ~0,10 a 0,15 K/W;')
    print('  bloco de aluminio sem aleta ~0,5 K/W. Com UMA pastilha o Qh e menor, e')
    print('  por isso a mesma Rth entrega Th mais baixa que no conjunto duplo — e o')
    print('  que permite reaproveitar um cooler de PC em vez de comprar radiador duplo.')

    # --------------------------------------------------------------------- 7
    linha('CENARIO 7 — a decisao do isolante: 1, 10, 20 e 30 mm')
    print(f'  {"iso (mm)":>9} {"U (W/m2K)":>11} {"UA total":>9} '
          f'{"T ar (25 C amb)":>17} {"PTC p/ 50 C":>12} {"ganho vs 1 mm":>14}')
    base = None
    for iso in (1.0, 10.0, 20.0, 30.0):
        u = T.U_global(iso)
        uat = T.UA(iso) + pontes['total']
        t_ar, qc, _ = T.equilibrio_frio(25 + K, 0.10, iso_mm=iso)
        p_q = T.potencia_para(25 + K, ALVO_QUENTE_C + K, iso_mm=iso)
        if base is None:
            base = c(t_ar)
        print(f'  {iso:9.1f} {u:11.3f} {uat:9.3f} {fmt_c(t_ar):>17} '
              f'{p_q:10.1f} W {c(t_ar) - base:+12.1f} K')
    print(f'  O valor do projeto passou a ser {P.E:g} mm, colado POR FORA do acrilico.')
    print('  Por dentro, 20 mm comeriam 40 mm de cada eixo da cavidade e quebrariam')
    print('  dutos, bocas e alojamentos das ventoinhas, desenhados para 1 mm. Por fora')
    print('  a resistencia em serie e a mesma: e/k nao sabe de que lado esta.')
    print('  A tabela mostra os dois efeitos ao mesmo tempo: o isolante derruba a')
    print('  temperatura de frio E derruba a potencia de aquecimento necessaria.')

    # ------------------------------------------- 8. veredito da decisao -----
    linha(f'CENARIO 8 — VEREDITO: a camara V13 com UMA pastilha atende o alvo de '
          f'{ALVO_FRIO_C:g} C?')
    print(f'  {"ambiente":>9} {"Rth quente":>11} {"T ar":>9} {"margem":>8} '
          f'{"alvo":>12}')
    veredito = {}
    for tamb in (25, 30, 35):
        for rth in (0.10, 0.15):
            t, q, qh = T.equilibrio_frio(tamb + K, rth, posicoes=True)
            ok = t is not None and t <= ALVO_FRIO_C + K
            veredito[(tamb, rth)] = ok
            marg = f'{ALVO_FRIO_C - c(t):+6.1f} K' if t else '     -'
            print(f'  {tamb:8d} C {rth:10.2f} {fmt_c(t):>9} {marg:>8} '
                  f'{"ATENDE" if ok else "NAO ATENDE":>12}')
    n_ok = sum(veredito.values())
    print()
    print(f'  {n_ok} de {len(veredito)} casos atendem (todos com as 8 posicoes ACESAS,')
    print('  que e o caso real do ensaio).')
    if n_ok == len(veredito):
        print('  A camara V13 atende o alvo de 5 C em TODOS os casos testados, inclusive')
        print('  com 35 C de ambiente e dissipador ruim (0,15 K/W) — justamente o caso')
        print('  que a camara anterior NAO fechava nem com duas pastilhas.')
        print()
        print('  COMPARACAO QUE IMPORTA (25 C de ambiente, Rth 0,10, 8 posicoes ACESAS):')
        print('    camara antiga, 15,0 L, isolante 1 mm, DUAS pastilhas .... -5,0 C')
        t13, _, _ = T.equilibrio_frio(25 + K, 0.10, posicoes=True)
        print(f'    camara V13,    8,9 L, isolante 20 mm, UMA pastilha ..... {c(t13):.1f} C')
        print('  O ganho nao vem da pastilha: vem de cortar 30 % da area de troca e')
        print('  multiplicar o isolante por 20.')
    else:
        print('  ATENCAO: nao fecha em todos os casos. Rever isolante ou dissipador.')

    # ---------------------------------------------------------- sintese -----
    linha('SINTESE E RISCOS')
    t5, q5, qh5 = T.equilibrio_frio(25 + K, 0.10, posicoes=True)
    qc1, pe1, th1, tc1, i1 = T.tec_ponto(t5, 25 + K, 0.10, T.RTH_FRIO_COM_VENT,
                                         q5 / T.N_TEC)
    _, pe0, _, _, i0 = T.tec_ponto(25 + K, 25 + K, 0.10, T.RTH_FRIO_COM_VENT, 0.0)
    th_tot = 25 + K + (q5 + T.N_TEC * pe1) * 0.10
    print(f'  - 25 C de ambiente, Rth 0,10 K/W, 8 posicoes acesas: a camara')
    print(f'    estabiliza em {fmt_c(t5)}. Com as posicoes apagadas, '
          f'{fmt_c(T.equilibrio_frio(25 + K, 0.10)[0])}.')
    print(f'  - O dissipador quente rejeita {qh5:.0f} W a {th_tot - K:.0f} C, ou seja '
          f'{qh5 / q5:.1f}x a carga de parede:')
    print('    o gargalo continua sendo o dissipador externo, nao o isolamento.')
    print(f'  - A pastilha puxa {pe1:.0f} W ({i1:.2f} A a {T.V_TEC:g} V) em regime e '
          f'{pe0:.0f} W ({i0:.2f} A) no arranque.')
    print('    ATENCAO: essa corrente agora sai do ramal de 12 V, nao do barramento de')
    print('    24 V. E o numero que dimensiona T3, F4 e os condutores — ver')
    print('    dimensionamento_eletrico_retrofit.py.')
    print(f'  - O PTC de {P.PTC_POT_W:g} W precisa de '
          f'{T.potencia_para(25 + K, ALVO_QUENTE_C + K):.1f} W para manter '
          f'{ALVO_QUENTE_C:g} C: sobra controlavel por PWM.')
    print('  - Sem o vao do kit Peltier na tampa tecnica (CAM-05) nada disso acontece:')
    print('    a peca segue em branco de proposito, e agora o dissipador quente tem de')
    print('    atravessar 20 mm de isopor ALEM dos 5 mm de acrilico.')
    print('  - Nada aqui substitui medicao. E um modelo de primeira ordem, sem')
    print('    resistencia de contato, sem aleta do lado frio e sem gradiente interno.')
    print('  - Os dutos externos NAO entram no UA: estao dentro do envelope isolado.')
    print()


if __name__ == '__main__':
    main()
