# Lista de compras — Projeto Integrador (RETROFIT DE CUSTO)

Atualizado em 07/11/2026 · **24 de 37** itens com preço · total **R$ 402,94**

> **RETROFIT DE CUSTO — 07/11/2026.** A lista anterior somava **R$ 1.227,77**. Com 8 substituições e 4 itens dispensados, o total caiu para **R$ 402,94** (economia de **R$ 824,83**, 67 %). O objetivo passou a ser o **mínimo necessário para executar o ensaio**, preservando o que tem peso didático (Modbus RTU/RS-485, proteção individual por posição, cadeia de emergência em hardware) e cortando acabamento industrial e superdimensionamento.

> **O que o retrofit NÃO cortou, de propósito:** o módulo N4AIC24 (POT-01, R$ 104,68) com Modbus RTU/RS-485 — é o item de maior peso didático do projeto; o PTC autolimitante (CAM-03); o relé de interface KM1 e a botoeira de emergência (cadeia de segurança em hardware).

> **A câmara foi redesenhada para isso (revisão V13 do CAD).** Cavidade de 260×180×190 mm (8,9 L brutos, era 300×200×250 / 15,0 L) e isolante de 20 mm colado **por fora** do acrílico (era 1 mm por dentro). Nessa câmara o modelo térmico do projeto calcula equilíbrio de **−10,8 °C com UMA pastilha** — a câmara antiga chegava a −5,0 °C com DUAS. O CAD V13 passa nos dois validadores: 0 erros em 2.171 verificações geométricas e 43 de 43 na integração.

> **Correção dentro do retrofit (T3, ALI-03).** A primeira versão baixou o conversor de 24→12 V para 3 A, supondo que o ramal de 12 V só teria ventoinhas e LEDs. Errado: com **uma** pastilha, o Peltier passou a operar em 12 V (antes eram duas em série em 24 V) e agora é esse ramal que o alimenta — 5,74 A no arranque, 4,84 A em regime. Com ventoinhas e LEDs, ~6,3 A contínuos. O T3 foi redimensionado para **10 A** e o fusível do ramal de 12 V passa de 5 A para **8 A**.

> **O aquecedor caiu de 50 W para 15 W — e aqui potência a mais é risco, não folga.** A câmara nova tem UA de 0,441 W/K contra 1,46 W/K da antiga, então precisa de só 12,5 W para manter +60 °C (eram 48 W). Com 30 W o ar chegaria a 100 °C sem controle, no limite de amolecimento do acrílico; com 15 W o pior caso para em 66 °C e a corrente cai de 4,2 A para 1,25 A, o que alivia o módulo MOSFET e o fusível F3.

> Não entram na lista porque o SENAI fornece: Cabos de alimentação e de sinal; Trilho DIN 35 mm; Canaletas perfuradas 30×30 e 25×25; Parafusos, porcas e arruelas; Gabinete/painel 600×800×250 (ou 700×700×250); Chapa de acrílico (corte da câmara); Bornes internos de distribuição (BD-24V, BD-POT, BD-5V, BD-AUX, BD-0V); Sinaleiros industriais LED 22 mm 24 Vcc (Verde H1, Azul H2, Amarelo H3, Vermelho H4).


## Retrofit — o que mudou

| ID | Ação | Antes | Depois | Economia |
|---|---|---|---|---|
| CAM-01 | substituído | R$ 171,31 | R$ 16,25 | R$ 155,06 |
| CTR-01 | substituído | R$ 66,19 | R$ 19,79 | R$ 46,40 |
| CTR-05 | substituído | R$ 89,77 | R$ 6,99 | R$ 82,78 |
| POT-04 | substituído | R$ 22,52 | R$ 4,39 | R$ 18,13 |
| CMD-10 | substituído | R$ 179,59 | R$ 16,86 | R$ 162,73 |
| ALI-03 | substituído | R$ 28,18 | R$ 20,42 | R$ 7,76 |
| ELE-01 | substituído | R$ 28,29 | R$ 6,99 | R$ 21,30 |
| ELE-03 | substituído | R$ 25,49 | R$ 4,23 | R$ 21,26 |
| CAM-03 | substituído | R$ 34,23 | R$ 17,99 | R$ 16,24 |
| CAM-05 | dispensado | R$ 0,00 | — | R$ 0,00 |
| CTR-02 | dispensado | R$ 105,89 | — | R$ 105,89 |
| CTR-04 | dispensado | R$ 80,14 | — | R$ 80,14 |
| ELE-06 | dispensado | R$ 39,27 | — | R$ 39,27 |
| POT-05 | dispensado | R$ 11,00 | — | R$ 11,00 |
| | | **R$ 881,87** | **R$ 113,91** | **R$ 767,96** |


## Bloco 1 · Núcleo térmico da câmara

| ID | Item | Qtd | Loja | Preço | Link |
|---|---|---|---|---|---|
| ✅ CAM-01 | Kit Peltier 1x TEC1-12706 com dissipador e ventoinha (RETROFIT) | 1 kit | AliExpress | R$ 16,25 | [abrir](https://pt.aliexpress.com/item/1005005875973764.html) |
| CAM-01 | Kit Peltier 1x TEC1-12706 com dissipador e ventoinha (RETROFIT) | 1 kit | AliExpress | R$ 59,49 | [abrir](https://pt.aliexpress.com/item/1005002934915370.html) |
| CAM-02 | Ventoinha 12 V com 3 fios (tacômetro) para o dissipador do lado quente — substitui as do kit CAM-01 | Igual ao kit (normalmente 2) | SENAI | a confirmar | [abrir]() |
| ✅ CAM-03 | Aquecedor Ceramico PTC 12 V / 15 W isolado (RETROFIT - era 50 W) | 1 | AliExpress | R$ 17,99 | [abrir](https://pt.aliexpress.com/item/1005005218381381.html) |
| CAM-03 | Aquecedor Ceramico PTC 12 V / 15 W isolado (RETROFIT - era 50 W) | 1 | AliExpress | R$ 6,99 | [abrir](https://pt.aliexpress.com/item/1005007536241797.html) |
| ✅ CAM-04 | Ventoinha axial quadrada 40×40×10 mm 12 V (boca dos dutos VD1/VD2) | 2 | AliExpress | R$ 19,59 | [abrir](https://pt.aliexpress.com/item/4000099669773.html?spm=a2g0o.productlist.main.4.4c46537fa2sN6U&algo_pvid=38d1e470-b012-4565-bc66-f31761beb403&aem_p4p_detail=202611011207453580095309187770004029396&algo_exp_id=38d1e470-b012-4565-bc66-f31761beb403-3&pdp_ext_f=%7B%22order%22%3A%22535%22%2C%22spu_best_type%22%3A%22price%22%2C%22eval%22%3A%221%22%2C%22fromPage%22%3A%22search%22%7D&pdp_npi=6%40dis%21BRL%2130.33%218.37%21%21%215.16%211.42%21%402101d33417935636653291387e0fb5%2112000042805828185%21sea%21BR%213065125785%21ACX%211%210%21n_tag%3A-29919%3Bd%3Aaa051b3c%3Bm03_new_user%3A-29894%3BpisId%3A5000000218180663&curPageLogUid=Hol1j6jgOBQb&utparam-url=scene%3Asearch%7Cquery_from%3A%7Cx_object_id%3A4000099669773%7C_p_origin_prod%3A&search_p4p_id=202611011207453580095309187770004029396_1) |

## Bloco 2 · Vedação e montagem da câmara

| ID | Item | Qtd | Loja | Preço | Link |
|---|---|---|---|---|---|
| ✅ VED-03 | Fita adesiva de alumínio 50 mm | 1 rolo 20 m | AliExpress | R$ 9,49 | [abrir](https://pt.aliexpress.com/item/1005010545038133.html?spm=a2g0o.productlist.main.1.326712c8m98oEp&algo_pvid=9b3cbdde-596b-4166-9168-486c4c3face2&pdp_ext_f=%7B%22order%22%3A%22435%22%2C%22spu_best_type%22%3A%22price%22%2C%22eval%22%3A%221%22%2C%22fromPage%22%3A%22search%22%7D&utparam-url=scene%3Asearch%7Cquery_from%3A%7Cx_object_id%3A1005010545038133%7C_p_origin_prod%3A) |
| ✅ VED-04 | Perfil EPDM tubular autoadesivo 9 × 6 mm | ~1,5 m | AliExpress | R$ 6,99 | [abrir](https://pt.aliexpress.com/item/1005012600375752.html) |
| VED-08 | Calha coletora de condensado sob o Peltier (parede traseira) com saída de dreno | 1 | SENAI | a confirmar | [abrir]() |
| VED-09 | Mangueira de silicone Ø interno 8 mm (dreno + respiro no mesmo tubo) | 1 m | SENAI | a confirmar | [abrir]() |
| VED-14 | Recipiente fechado 1–2 L para o condensado (pote com tampa rosqueável) | 1 | — | a procurar | — |
| VED-15 | Conector passa-parede com espigão 8 mm (saída do dreno na parede traseira) | 2 (câmara + tampa do pote) | — | a procurar | — |

## Bloco 3 · Cargas de ensaio (LED 12 V)

| ID | Item | Qtd | Loja | Preço | Link |
|---|---|---|---|---|---|
| ✅ ELE-01 | LED 5 mm difuso (kit) | 8 | AliExpress | R$ 6,99 | [abrir](https://pt.aliexpress.com/item/32731407139.html) |
| ✅ ELE-03 | Borne 2 vias 5,08 mm para PCB | 8 (4 por placa) | AliExpress | R$ 4,23 | [abrir](https://pt.aliexpress.com/item/32828459901.html) |
| ✅ ELE-04 | Placa ilhada 7 × 9 cm (90 × 70 mm) pronta — 2 unidades | 2 placas (ou kit com 5) | AliExpress | R$ 6,99 | [abrir](https://pt.aliexpress.com/item/1005001990562066.html) |

## Bloco 4 · Controle e interface

| ID | Item | Qtd | Loja | Preço | Link |
|---|---|---|---|---|---|
| ✅ CTR-01 | Arduino Mega 2560 R3 (CH340) - sem WiFi integrado (RETROFIT) | 1 | AliExpress | R$ 19,79 | [abrir](https://pt.aliexpress.com/item/1005006140649564.html) |
| ✅ CTR-03 | ESP32-WROOM-32U (DevKit 30 pinos, u.FL) | 1 | AliExpress | R$ 18,06 | [abrir](https://pt.aliexpress.com/item/1005010136688086.html?spm=a2g0o.detail.0.0.7551dznvdznv9J&mp=1&gatewayAdapt=glo2bra) |
| ✅ CTR-05 | Display OLED 0,96 pol. I2C SSD1306 (RETROFIT - substitui a IHM de 2,8 pol.) | 1 | AliExpress | R$ 6,99 | [abrir](https://pt.aliexpress.com/item/1005005466730295.html) |
| ✅ CTR-07 | Conversor de nível lógico bidirecional 4 canais | 1 | AliExpress | R$ 6,99 | [abrir](https://pt.aliexpress.com/item/1005010711885762.html?spm=a2g0o.productlist.main.5.720e668bnvvOup&algo_pvid=fb478f97-968d-4e43-901a-64a789beb57c&pdp_ext_f=%7B%22order%22%3A%2273%22%2C%22spu_best_type%22%3A%22price%22%2C%22eval%22%3A%221%22%2C%22fromPage%22%3A%22search%22%7D&utparam-url=scene%3Asearch%7Cquery_from%3A%7Cx_object_id%3A1005010711885762%7C_p_origin_prod%3A) |
| ✅ CTR-08 | Módulo RTC DS3231 | 1 | AliExpress | R$ 6,99 | [abrir](https://pt.aliexpress.com/item/1005006174455227.html?spm=a2g0o.productlist.main.3.3dac32339GJhsp&algo_pvid=7f11d93e-718e-4d0c-98e6-e618a7568231&pdp_ext_f=%7B%22order%22%3A%22221%22%2C%22spu_best_type%22%3A%22price%22%2C%22eval%22%3A%221%22%2C%22fromPage%22%3A%22search%22%7D&utparam-url=scene%3Asearch%7Cquery_from%3A%7Cx_object_id%3A1005006174455227%7C_p_origin_prod%3A) |
| ✅ CTR-10 | Barra de pinos fêmea 1×40 vias 2,54 mm (soquete do RTC e Level Shifter) | 1 barra (ou kit com 5) | AliExpress | R$ 6,99 | [abrir](https://pt.aliexpress.com/item/1005007476809536.html?spm=a2g0o.productlist.main.5.21756acaN0aFq0&algo_pvid=d4d6c565-2c27-45c5-907d-b4682d5b1f7e&pdp_ext_f=%7B%22order%22%3A%223739%22%2C%22spu_best_type%22%3A%22price%22%2C%22eval%22%3A%221%22%2C%22fromPage%22%3A%22search%22%7D&utparam-url=scene%3Asearch%7Cquery_from%3A%7Cx_object_id%3A1005007476809536%7C_p_origin_prod%3A) |

## Bloco 5 · Sensores e potência

| ID | Item | Qtd | Loja | Preço | Link |
|---|---|---|---|---|---|
| ✅ POT-01 | Módulo N4AIC24 — 22 canais 0–20 mA + 2 canais 0–30 V, RS-485 (eletechsup) | 1 | AliExpress | R$ 104,68 | [abrir](https://pt.aliexpress.com/item/1005006985583356.html) |
| ✅ POT-03 | DS18B20 a prova d'agua + adaptador com pull-up 4,7 kOhm - 4 unidades (RETROFIT) | 4 sondas | AliExpress | R$ 5,20 | [abrir](https://pt.aliexpress.com/item/1005004899620913.html) |
| POT-03 | DS18B20 a prova d'agua + adaptador com pull-up 4,7 kOhm - 4 unidades (RETROFIT) | 4 sondas | AliExpress | R$ 6,50 | [abrir](https://pt.aliexpress.com/item/1005007908839006.html) |
| ✅ POT-04 | Modulo MOSFET isolado D4184 com optoacoplador e BORNES DE PARAFUSO (RETROFIT) | 2 | AliExpress | R$ 4,39 | [abrir](https://pt.aliexpress.com/item/1005001326798020.html) |
| POT-04 | Modulo MOSFET isolado D4184 com optoacoplador e BORNES DE PARAFUSO (RETROFIT) | 2 | AliExpress | R$ 6,99 | [abrir](https://pt.aliexpress.com/item/1005013292634433.html) |
| ✅ POT-06 | Módulo MAX485 TTL ↔ RS-485 | 1 | AliExpress | R$ 15,79 | [abrir](https://pt.aliexpress.com/item/1005013470998668.html?spm=a2g0o.productlist.main.1.61e2312cnGxJcD&algo_pvid=b3218557-73b1-44a7-a488-44c91a9a66ac&pdp_ext_f=%7B%22order%22%3A%221%22%2C%22spu_best_type%22%3A%22price%22%2C%22eval%22%3A%221%22%2C%22fromPage%22%3A%22search%22%7D&utparam-url=scene%3Asearch%7Cquery_from%3A%7Cx_object_id%3A1005013470998668%7C_p_origin_prod%3A) |
| ✅ POT-07 | Módulo sensor de corrente INA219 I2C (RETROFIT — repõe o diagnóstico perdido com a BTS7960) | 1 | AliExpress | R$ 6,99 | [abrir](https://pt.aliexpress.com/item/1005006960298791.html) |

## Bloco 6 · Comando e proteção

| ID | Item | Qtd | Loja | Preço | Link |
|---|---|---|---|---|---|
| ✅ CMD-01 | KM1 — Relé 14 pinos 24 Vcc (HH64P / LY4NJ 10 A) + base DIN PTF14A | 1 | AliExpress | R$ 12,78 + frete R$ 20,51 | [abrir](https://pt.aliexpress.com/item/1005004340587966.html) |
| ✅ CMD-02 | Módulo de 8 relés 5 V com optoacoplador para trilho DIN | 1 | AliExpress | R$ 34,00 | [abrir](https://pt.aliexpress.com/item/1005010643720820.html?spm=a2g0o.productlist.main.12.720e668bnvvOup&aem_p4p_detail=20261101134431645656303908800004006297&algo_pvid=fb478f97-968d-4e43-901a-64a789beb57c&pdp_ext_f=%7B%22order%22%3A%22488%22%2C%22eval%22%3A%221%22%2C%22fromPage%22%3A%22search%22%7D&utparam-url=scene%3Asearch%7Cquery_from%3A%7Cx_object_id%3A1005010643720820%7C_p_origin_prod%3A&search_p4p_id=20261101134431645656303908800004006297_3) |
| ✅ CMD-10 | Caixa de fusiveis de lamina 8 vias (RETROFIT - substitui a placa DIN de 8 canais) | 1 | AliExpress | R$ 16,86 | [abrir](https://pt.aliexpress.com/item/1005005781273635.html) |

## Bloco 7 · Alimentação

| ID | Item | Qtd | Loja | Preço | Link |
|---|---|---|---|---|---|
| ✅ ALI-02 | Conversor Step-Down T2 (24 Vcc → 5,0 Vcc / 5 A) — Lógica e Sensores | 1 | AliExpress | R$ 6,99 | [abrir](https://pt.aliexpress.com/item/1005007415134223.html?spm=a2g0o.productlist.main.2.27dd44f3CxfFZj&algo_pvid=76026cb9-1a88-4797-a967-3d1f5770648d&pdp_ext_f=%7B%22order%22%3A%22244%22%2C%22eval%22%3A%221%22%2C%22fromPage%22%3A%22search%22%7D&utparam-url=scene%3Asearch%7Cquery_from%3A%7Cx_object_id%3A1005007415134223%7C_p_origin_prod%3A) |
| ✅ ALI-03 | Conversor Step-Down T3 (24 Vcc para 12 Vcc / 10 A) - CORRIGIDO no retrofit | 1 | AliExpress | R$ 20,42 | [abrir](https://pt.aliexpress.com/item/1005004783369830.html) |
| ALI-03 | Conversor Step-Down T3 (24 Vcc para 12 Vcc / 10 A) - CORRIGIDO no retrofit | 1 | AliExpress | R$ 20,24 | [abrir](https://pt.aliexpress.com/item/1005004330749650.html) |
| ALI-04 | Cabo de força PP 3 × 1,0 mm² com plugue 10 A (NBR 14136) + prensa-cabo de entrada | 1 (1,5–2 m) | — | a procurar | — |

## Bloco 10 · Montagem do painel e acabamento

| ID | Item | Qtd | Loja | Preço | Link |
|---|---|---|---|---|---|
| MON-01 | Terminal tubular (ilhós) SIMPLES — kit sortido 0,25 a 2,5 mm² | 1 kit (~1000 peças) | — | a procurar | — |
| MON-02 | Terminal tubular DUPLO (2 fios num borne) 0,5 / 0,75 / 1,0 / 1,5 mm² | ~20 de cada bitola | — | a procurar | — |
| MON-03 | Anilhas de identificação de cabos (marcadores 0–9 e letras) | 1 kit para 0,5–1,5 mm² | — | a procurar | — |
| MON-04 | Tubo termorretrátil — kit sortido 2:1 (1 a 10 mm) | 1 kit | — | a procurar | — |
| MON-05 | Abraçadeiras de nylon + bases adesivas | 100 + 20 | — | a procurar | — |
| MON-06 | Etiquetas de sinalização NR-10 (risco de choque) e identificação do painel | 1 kit | — | a procurar | — |

## Bloco 11 · Maquete (base e cenário)

| ID | Item | Qtd | Loja | Preço | Link |
|---|---|---|---|---|---|
| MAQ-01 | Chapa de pinus para a base da maquete 1500 × 500 mm | 1 (espessura 18–20 mm) | — | a procurar | — |


## Dispensados no retrofit — NÃO COMPRAR

Ficam registrados aqui (e na Lista 2 do site) para o relatório mostrar a decisão.

| ID | Item | Custo evitado | Por quê |
|---|---|---|---|
| CAM-05 | Sensor AM2315C (temperatura + umidade) | R$ 0,00 | o projeto passa a usar SOMENTE DS18B20.
⚠️ CONSEQUENCIAS REAIS, nao so economia:
1. O AM2315C era O SENSOR DO CONTROLE PID. Esse papel passa para um DS18B20 (POT-03).
2. O projeto PERDE a medicao de UMIDADE. A camara deixa de poder registrar umidade relativa, ponto de orvalho e condensacao - que eram argumento do ensaio e aparecem na descricao do projeto como 'camara de temperatura e umidade'. Reescrever essa parte do relatorio em vez de deixar a promessa no texto.
3. O barramento I2C fica so com o RTC DS3231 e o INA219.
4. O DS18B20 e mais lento (750 ms em 12 bits) que o AM2315C, mas a constante de tempo da camara e de minutos: nao e limitacao pratica para o PID. |
| ELE-06 | Régua de borne plugável 8 vias 5,08 mm (macho + fêmea) | R$ 39,27 | as duas reguas plugaveis eram conforto de montagem (desmontar a camara em dois movimentos). O chicote passa direto pelos prensa-cabos. ATENCAO: a regra que elas garantiam continua valendo na fiacao direta - os 8 positivos de 12 V e os 8 retornos do shunt ficam em bornes SEPARADOS, nunca no mesmo. Economia de R$ 39,27. |
| CTR-02 | Adaptador DIN do Mega com bornes parafuso | R$ 105,89 | era so suporte mecanico do Mega. O Mega vai fixado na chapa/MDF com espacadores M3 (parafusos do SENAI) e os sinais saem por terminais comuns. Economia de R$ 105,89 sem perder nenhuma funcao eletrica. |
| CTR-04 | DNLCB30 — base DIN para ESP32 | R$ 80,14 | era so base de bornes DIN do ESP32. O ESP32 vai na mesma chapa do Mega com espacadores M3, alimentado em 5 V pelo T2 (ALI-02). Economia de R$ 80,14. |
| POT-05 | Suporte SPCI4 para trilho DIN (placa BTS7960) | R$ 11,00 | eram os suportes DIN das placas BTS7960, que sairam do projeto (substituidas pelos modulos MOSFET, POT-04). Economia de R$ 11,00. |


## Economia sem gastar nada (não entra na lista)

- **Reduzir a câmara para ~5 L** e usar isopor de embalagem de 20–30 mm no lugar do EPS de 1 mm. É o que torna o Peltier único viável — a mudança mais barata e de maior efeito do retrofit.
- **Dissipador e ventoinha de cooler de PC descartado** no lado quente do Peltier: melhor que o dissipador de catálogo e já vem com a ventoinha.
- **Pedir ao SENAI antes de comprar**: Arduino Mega, ventoinhas, pasta térmica e porta-fusíveis costumam existir no laboratório. Cada item movido para a Lista 2 sai do custo do grupo.
- **Fechar tudo em um único pedido no AliExpress**: pedidos separados multiplicam frete.

