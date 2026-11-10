# Painel elétrico V12 — integração dos suportes e ventiladores

<!-- RETROFIT-2026-11-07 -->
> ⚠️ **ARQUITETURA SUPERADA EM 07/11/2026.** Um retrofit de custo trocou 8 itens e
> dispensou 4, cortando a lista de R$ 1.227,77 para R$ 398,94. Três mudanças afetam
> a engenharia descrita abaixo: o Peltier passou de **2 pastilhas em 24 V** para
> **1 pastilha em 12 V** (e mudou de barramento), as pontes-H BTS7960 viraram
> **módulos MOSFET**, e a câmara foi redesenhada de **15,0 L** para **8,89 L** com
> isolante de **20 mm por fora** (revisão V13 do CAD). O aquecedor PTC caiu para
> **12 V / 15 W**.
>
> **Onde este documento conflitar, vale o [adendo de retrofit](../ADENDO_RETROFIT_2026-11-07.md).**

Permanece o gabinete **600×800×250 mm**, quatro trilhos DIN. A V12 muda os suportes internos das lâmpadas e a posição das duas fans dos dutos. A especificação elétrica de potência foi revisada desde esta versão e segue provisória: não comprar nem energizar o ramal do PTC.

## Mapa das saídas a verificar

- G2/P1: **PTC 12 V/15 W** e **1× pastilha Peltier em 12 V**, ambos no ramal do **T3 (24→12 V / 10 A)**, com F4 de 10 A no ramal e F3 de 3 A no PTC. O corte de emergência é o KM1 na **entrada do T3**. Dimensionamento em `dimensionamento_eletrico_retrofit.py`.
- ⚠️ **Espaço no painel mudou com o retrofit:** saíram as 2 placas BTS7960 com dissipador e seus 2 suportes DIN; entraram 2 módulos MOSFET (bem menores), o T3 de 10 A (maior que o LM2596) e o INA219. Saíram também o adaptador DIN do Mega e a base DIN do ESP32 — os dois vão em chapa com espaçadores M3. **Refazer a conferência de ocupação dos trilhos antes de furar.**
- G3/P3: 8 posições de ensaio em LED 12 V (9 a 11 mA cada) **independentes**, com o retorno passando pelo módulo de aquisição N4AIC24 (22 canais de corrente + 2 de tensão, Modbus RTU) montado no painel — só 8 canais de corrente em uso. O positivo de cada posição vem do BD-12V pela sua chave no bloco de 8 porta-fusíveis seccionáveis (F-P). As tensões das barras de 24 V e 12 V entram nos canais V1 e V2 do próprio módulo, sem divisor externo.
- G4/P2: **duas fans internas dos dutos** + **duas fans frias do conjunto Peltier**, além das ventoinhas quentes externas, cada qual com proteção/fonte de tensão nominal e opcional tacômetro conforme hardware.
- G5/P4: sensores de temperatura, umidade e sobretemperatura; cabeamento de baixa tensão segregado dos atuadores.

A furação de G1..G6 em PNL-05 permanece apenas em GRAVACAO. T2 24→5,0 V/5 A e T3 24→12 V/20 A também são propostas, não itens aprovados: confirmar modelos, fichas, entrada máxima/transientes, capacidade contínua e térmica. Não energizar nem adaptar bitola/fusível sem medir corrente nominal, capacidade dos conectores e componentes. A interface elétrica do gabinete com a câmara ainda depende da documentação de sensores e do dimensionamento de cabos. Desenhos anteriores V11 preservados.
