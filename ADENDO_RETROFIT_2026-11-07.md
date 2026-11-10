# Adendo de retrofit — 07/11/2026

**Este documento prevalece sobre os demais onde houver conflito.**

O custo da lista de compras chegou a R$ 1.227,77 só na parte de um integrante.
O objetivo do projeto passou a ser o **mínimo necessário para executar o ensaio**,
e a lista caiu para **R$ 398,94** (−68 %). Oito itens foram substituídos, quatro
dispensados, e três trocas mudaram a engenharia — não só o preço.

Os documentos das camadas 0 a 5 e o dossiê `RESUMO_PROJETO_INTEGRADOR_PARA_IA.md`
descrevem a arquitetura **anterior**. Esta tabela diz o que leva a frente.

---

## 1. Substituições de componente

| ID | Documentos dizem | **Vale agora** | Preço |
|---|---|---|---|
| CAM-01 | Kit Peltier duplo, 2× TEC1-12706 em série em 24 Vcc | **1 pastilha TEC1-12706 em 12 Vcc** | 171,31 → 16,25 |
| CAM-03 | Aquecedor PTC 50 W (alguns docs: 80 W / 24 V) | **PTC 12 V / 15 W isolado** | 34,23 → 17,99 |
| POT-04 | 2× ponte-H BTS7960 (IBT-2) | **2× módulo chave MOSFET 15 A / 400 W com PWM** | 22,52 → 5,59 |
| CTR-05 | IHM ES3C28P, ESP32-S3 2,8" toque | **Display OLED 0,96" I2C SSD1306** | 89,77 → 6,99 |
| CTR-01 | Mega 2560 com ESP8266 integrado | **Mega 2560 R3 comum (CH340)**; o Wi-Fi é do ESP32 (CTR-03) | 66,19 → 19,79 |
| CMD-10 | Placa de distribuição 8 canais em trilho DIN, com chave e LED por canal | **Caixa de fusíveis de lâmina 8 vias** | 179,59 → 16,86 |
| ALI-03 | T3: conversor 24→12 V de 15–20 A | **T3: conversor 24→12 V de 10 A** (ver §3) | 28,18 → 20,42 |
| POT-07 | *(não existia)* | **INA219 I2C** — repõe o diagnóstico de corrente que o `IS` do BTS7960 fazia | — → 6,99 |
| ELE-01 / ELE-03 | — | mesmos itens, anúncios mais baratos | 53,78 → 11,22 |

## 1-bis. Ajustes de 10/11/2026

| ID | Mudou | Por quê |
|---|---|---|
| **POT-04** | módulo MOSFET → **AOD4184/D4184 isolado, com bornes de parafuso** (R$ 5,59 → 4,39) | O modelo anterior vinha com o lado do **sinal sem conector**, só com os furos: obrigaria a soldar barra de pinos. **Ganho extra: o optoacoplador isola o Arduino da potência** |
| **CAM-05** | AM2315C **dispensado** | Decisão: só DS18B20 no projeto |
| **POT-03** | DS18B20 de 2 → **4 sondas**, e vira **o sensor do PID** | Assume o papel que era do AM2315C, mais retorno, limite do PTC e dissipador |

⚠️ **O projeto perdeu a medição de umidade** com a saída do AM2315C. A câmara deixa
de registrar umidade relativa, ponto de orvalho e condensação — que apareciam como
argumento do ensaio e na descrição do projeto. **Corrigir o texto do relatório**, em
vez de deixar a promessa escrita.

⚠️ **A regra "0 V comum entre o módulo e o Arduino" foi REVOGADA.** Com optoacoplador,
os dois lados são isolados e **não devem** ser unidos: ligá-los anula a isolação e
devolve o ruído de chaveamento ao 0 V da lógica.

⚠️ **Antes de comprar o POT-04, conferir na foto do anúncio:** o módulo tem de mostrar
**bornes verdes de parafuso nos três lados** (sinal, entrada e saída). Se o lado do
sinal aparecer com furos vazios ou barra de pinos, é o modelo errado.

---

## 2. Itens dispensados — não comprar

| ID | Era | Por que saiu |
|---|---|---|
| CTR-02 | Adaptador DIN do Mega com bornes | Só suporte mecânico. O Mega vai na chapa com espaçadores M3. −R$ 105,89 |
| CTR-04 | DNLCB30, base DIN do ESP32 | Idem, na mesma chapa. −R$ 80,14 |
| ELE-06 | 2 réguas de borne plugável 8 vias | Conforto de montagem; o chicote passa direto pelos prensa-cabos. −R$ 39,27 |
| POT-05 | 2 suportes SPCI4 | Eram das placas BTS7960, que saíram do projeto. −R$ 11,00 |

⚠️ **ELE-06 saiu, mas a regra que ele garantia continua valendo:** os 8 positivos
de 12 V e os 8 retornos do shunt ficam em bornes **separados**, nunca no mesmo.

---

## 3. Mudanças de engenharia, não de preço

### 3.1 O Peltier mudou de barramento: 24 V → **12 V**

Esta é a consequência mais importante do retrofit e **invalida o diagrama
unifilar** dos documentos antigos. Duas pastilhas em série pedem 24 V; **uma**
pastilha pede 12 V. O Peltier saiu do barramento `BD-POT` de 24 V e passou para
o ramal de 12 V, atrás do T3.

Correntes calculadas pelo modelo do projeto (`termica_v13.py`):

| Condição | Corrente da pastilha em 12 V | Potência elétrica |
|---|---|---|
| Arranque (câmara a 25 °C) | **5,74 A** | 68,9 W |
| Regime (equilíbrio a −10,8 °C) | **4,84 A** | 58,1 W |

Carga total do ramal de 12 V: pastilha 5,74 A + ventoinha do dissipador e 2 dos
dutos (~0,5 A) + 8 posições de LED (0,08 A) ≈ **6,3 A contínuos**.

**Consequências a aplicar:**

- **T3 dimensionado para 10 A.** A primeira versão deste retrofit o baixou para
  3 A (LM2596), por ter suposto que o ramal de 12 V só teria ventoinhas e LEDs.
  Erro corrigido: não servem LM2596 de 3 A nem XL4016 de 8 A nominais (o XL4016
  entrega ~5 A contínuos sem dissipador grande).
- **F4, fusível do ramal de 12 V: 5 A → 10 A.**
- **F3 (ramal do PTC): ~5 A → 3 A.** O PTC de 15 W em 12 V puxa 1,25 A contínuos,
  contra 4,17 A do de 50 W. Quem fixa o valor em 3 A, e não em 2 A, é a corrente de
  partida do PTC frio, estimada em 1,6× — hipótese a confirmar com a peça real.
- **F1 (geral de 24 V): 10 A → 7,5 A.** Com a potência térmica atrás do T3, o
  barramento de 24 V ficou com 4,18 A.
- O barramento de 24 V (`BD-POT`) agora alimenta **só** o T2, o T3 e o N4AIC24.

### 3.2 Ponte-H → MOSFET: não existe reversão de polaridade

No projeto o Peltier só refrigera e o PTC só aquece. Nenhum dos dois inverte
polaridade, então a ponte-H era o componente errado: pagava-se pelos quatro
braços e usava-se um. Dois módulos MOSFET com entrada de gatilho de 3,3–5 V
aceitam o mesmo PWM do Arduino. **MOS1 = pastilha Peltier, MOS2 = PTC.**

O negativo da carga passa pelo módulo, então **0 V comum entre módulo e
Arduino**. Onde os documentos dizem "BTS1"/"BTS2" ou "BTS7960", leia "MOS1"/"MOS2".

### 3.3 A câmara foi redesenhada: revisão **V13** do CAD

| Item | Documentos dizem | **Vale agora (V13)** |
|---|---|---|
| Cavidade interna bruta | 300 × 200 × 250 mm | **260 × 180 × 190 mm** |
| Volume | 15,0 L | **8,89 L** bruto / 8,35 L livre |
| Corpo externo (acrílico) | 310 × 210 × 260 | **270 × 190 × 200** |
| Largura com dutos | 390 mm | **350 mm** |
| Isolante | 1 mm, face **interna** | **20 mm, face EXTERNA** |
| Área interna | 0,3700 m² | **0,2608 m²** |
| UA (paredes + pontes) | 1,46 W/K | **0,441 W/K** |

CAD, listas de corte, prévias e relatório em
`painel_interativo/cad_corte/V13_RETROFIT_1_PELTIER/`.
**0 erros em 2.171 verificações geométricas; 43 de 43 na integração.**
Continua **NÃO LIBERADO PARA CORTE** (falta medir o kit Peltier e o PTC reais).

### 3.4 Desempenho térmico: a câmara nova com UMA pastilha é mais fria que a antiga com DUAS

Ambiente 25 °C, ventoinhas ligadas, 8 posições dissipando 0,12 W cada:

| Grandeza | Antes (15 L, 1 mm, **2** pastilhas) | **Agora (8,9 L, 20 mm, 1 pastilha)** |
|---|---|---|
| Equilíbrio frio | −5,0 °C | **−10,8 °C** (ΔT 35,8 K) |
| PTC para manter +50 °C | 33,4 W | **8,1 W** |
| PTC para manter +60 °C | 48,0 W | **12,5 W** |

A 30 °C de ambiente: equilíbrio frio de −6,7 °C.

### 3.5 O aquecedor é 15 W — e aqui potência a mais é risco, não folga

A escolha inicial foi 30 W, por analogia com a folga de 2,3× que os 80 W davam
na câmara de 15 L. O cálculo reprovou:

| PTC | Pior caso sem controle (amb. 25 °C) | Pior caso (amb. 30 °C) |
|---|---|---|
| 30 W | **100 °C** | 105 °C |
| 15 W | **66 °C** | 71 °C |

Com UA de 0,441 W/K, 30 W sem controle levam o ar a 100 °C — **pior que os 80 W
na câmara grande** (81 °C) e no limite de amolecimento do acrílico. Menos volume
e mais isolante cortam a potência necessária junto.

O PTC **continua sem termostato ST-1/ST-2**: é autolimitante por construção.

---

## 4. O que o retrofit NÃO cortou, de propósito

- **N4AIC24 (POT-01, R$ 104,68)** com Modbus RTU/RS-485 — item de maior peso
  didático do projeto e agora o mais caro da lista. Comunicação industrial é
  conteúdo de curso técnico; shunt em protoboard não é.
- **Proteção individual por posição de ensaio** — a caixa de fusíveis de lâmina
  mantém o fusível de 1 A por canal. Vale a mesma regra crítica da placa antiga:
  o **retorno** de cada posição não vai para a barra de 0 V, vai para o canal
  `I1..I8` do N4AIC24 e sai pelo `GND` dele.
- **Cadeia de segurança em hardware** — KM1, botoeira de emergência com trava e
  o selo físico, independentes de microcontrolador.
- **O PTC autolimitante.**

---

## 5. Pendências que este adendo não resolve

Os documentos abaixo têm **cálculos** amarrados aos números antigos e precisam de
revisão própria, não só de substituição de peça:

1. `camada_3_eletrica/30_forca_e_distribuicao.md` e
   `35_dimensionamento_compras.md` — **bitola dos condutores e fusíveis do ramal
   de 12 V**, que passou de ~2 A para 6,3 A contínuos (§3.1).
2. `camada_3_eletrica/31_comando_e_protecoes.md` — F1/F2/F3 e o diagrama da
   cadeia de emergência com o Peltier fora do `BD-POT`.
3. `camada_4_programacao/40_firmware_arduino.md` — pinos e lógica de PWM: dois
   MOSFET em vez de duas pontes-H, e o display OLED I2C em vez da IHM serial.
## 5-bis. Estado da revisão documental (atualizado em 08/11/2026)

✅ **Concluído.** Os cálculos foram refeitos e os documentos reescritos sobre eles:

| Item | Onde |
|---|---|
| Modelo térmico com `N_TEC = 1` e `parametros_v13` | `analise_termica_tec.py` (8 cenários) e `termica_v13.py` |
| Árvore de cargas, fusíveis, bitolas e queda de tensão | **`dimensionamento_eletrico_retrofit.py`** (novo) |
| Diagrama unifilar e os barramentos | Doc 02 §2.1, §2.2 e §2.2-R |
| Dimensionamento de potência e condutores | Doc 30 (bloco do Peltier reescrito) |
| F1 a F12 e a árvore de proteções | Doc 31 §0 e `dimensionamento_eletrico_retrofit.py` §3 |
| Pinos, PWM, INA219 e perdas de proteção | Doc 40 §40.3-R, §40.8 e o código |
| Fiação dos módulos MOSFET | Doc 32 §32.3-R; lista de ligações no Doc 34 |
| Placa PI-1 (C1/C2 fora, pull-down no gatilho) | Doc 33 |
| Cotas da câmara, sensores, calha e dreno | Doc 12 e `RELATORIO_V13.md` |
| Tempo de renovação de ar | `dimensionamento_eletrico_retrofit.py` §5 — **1,27× mais lenta**, calculado |
| Dossiê, visão geral, lista de materiais, comissionamento | RESUMO, Docs 01, 03, 05, 11, 20, 42, 50, README, PROMPT |

⚠️ **O que continua em aberto, e por quê:**

1. **CAM-25 × CAM-26.** O Doc 12 declarou a bandeja CAM-25 retirada em 31/10/2026 e
   substituída pelas tiras CAM-26, mas **o gerador de CAD continua desenhando a
   CAM-25 e não tem a CAM-26**. Divergência anterior ao retrofit. A V13 recotou a
   CAM-25 (190 × 80) em vez de apagá-la, para não remover peça sem decisão. **Decidir
   antes do corte.**
2. **Shunt do INA219.** O módulo vem com 0,1 Ω, que satura em ~3,2 A; o arranque da
   pastilha é 5,74 A. Tem de ser trocado por 0,05 Ω, e a calibração ajustada.
3. **Pull-down do gatilho dos módulos MOSFET.** Medir com ohmímetro antes de ligar a
   carga: módulo com pull-up é inaceitável (o reset do Arduino ligaria a carga).
4. **Tempo de decaimento do BD-12V na emergência.** O corte agora é antes de um
   conversor chaveado; os capacitores do T3 seguram a carga por alguns instantes.
   Medir no comissionamento em vez de afirmar "corte instantâneo".
5. **Potência real do PTC comprado.** Se vier de 30 W em vez de 15 W, o pior caso
   sai de 66 °C para 100 °C e a discussão de ST-1/ST-2 volta inteira.
6. **Registro local em SD.** Ficou sem meio físico com a saída da IHM ES3C28P. Hoje
   o log vai para o ESP32 + Firebase; SD local pediria um módulo SPI (~R$ 5).
7. **Simulador (`sim/index.js`) usa `UA = 4,0 W/K`**, agora 9× o UA real de
   0,441 W/K. As conclusões qualitativas seguem válidas; números absolutos tirados
   dele erram por quase uma ordem de grandeza. Ver Doc 43 §43.0.
