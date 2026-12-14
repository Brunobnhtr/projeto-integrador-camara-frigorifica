# Pitch: o laboratório real (bíblia do cenário para o Higgsfield)

> A empresa do vídeo é **a mesma do gêmeo digital 3D**, só que fotorrealista. Tudo aqui sai do
> código do painel (`painel_interativo/src/gemeo3d`): medidas, cores, placas e equipamentos.
> Todo plano do Higgsfield usa o **bloco de cenário** da seção 3, para o laboratório ser o mesmo
> do começo ao fim.

## 1 · A empresa e a sala

| Item | Como é (no 3D) | Como fica no vídeo real |
|---|---|---|
| Empresa | **Ensaios & Controle Tech** | placa na parede do fundo: "LABORATÓRIO DE ENSAIOS TÉRMICOS · Ensaios & Controle Tech" |
| Sala | 9 m × 7,4 m, pé-direito 4,2 m | galpão industrial limpo, teto alto escuro com eletrocalhas |
| Piso | cinza claro, epóxi com brilho | piso epóxi cinza, **faixas amarelas de demarcação** em volta dos equipamentos |
| Paredes | barrado cinza de 1,2 m + parte de cima branca | idem, com rodapé grafite |
| Estrutura | colunas de aço perfil I | colunas metálicas cinza-escuro |
| Luz | luminárias lineares de LED penduradas | fileiras de LED branco frio (apagadas no plano 1, acendendo no plano 3) |
| Parede esquerda | janelas | janelas altas (noite azul no plano 1) |
| Parede direita | porta dupla, placa verde "SAÍDA" | idem |
| Parede do fundo | placas de segurança: "USO OBRIGATÓRIO DE EPI" (azul), "PROIBIDO OPERAR SEM AUTORIZAÇÃO" (vermelha), "⚠ PERIGO ELETRICIDADE" (amarela); extintor CO₂ num suporte de piso; **relógio de parede** | idem; o relógio marca 03:00 no plano 1 |
| Estante | estante metálica com caixas, placa "PRODUTOS AGUARDANDO ENSAIO" | idem, ao fundo |

## 2 · Os equipamentos (da esquerda para a direita)

**Estação de monitoramento** (à esquerda da câmara, girada para ela): mesa, computador e **TV de 65"**
na parede/pedestal com o dashboard do ESP32 (fundo azul-marinho escuro, a grade das 50 posições em
verde, azul e vermelho). *No roteiro antigo está 75"; o 3D tem 65". Usar 65".*

**Câmara de ensaio térmico CT-650** (o centro de tudo):
- gabinete branco/cinza-claro de aço, **1,20 m de largura × 0,85 m × 1,65 m de altura**;
- embaixo, a **casa de máquinas** (45 cm) com grelha de ventilação; o compressor fica ali;
- **porta com dobradiça à esquerda** e **visor de vidro** de 56 × 52 cm na altura dos olhos;
- dentro: cavidade de **inox**, **5 prateleiras aramadas**, **50 produtos** (2 fileiras × 5 por prateleira);
- na lateral direita, a caixa de interface, de onde sai uma **eletrocalha** até os quadros;
- faixa de −20 °C a +85 °C (o ensaio vai de −20 °C a +60 °C).

**Os 50 produtos dentro** (não são "placas verdes"): todos são produtos bivolt pequenos, cada um
ligado num cabo de força:
fontes chaveadas DIN brancas, drivers de LED, placas eletrônicas com relé, sensores fotoelétricos
cilíndricos, módulos de relé em base e condicionadores de sinal estreitos. Cada um tem um **LED**
aceso. *Visualmente:* "small mixed electronic devices (DIN-rail power supplies, LED drivers,
control boards, cylindrical sensors, relay modules), each with a small green status LED".

**Painel de controle (QP)**, à direita da câmara:
- armário elétrico **cinza-claro (RAL 7035), 1,20 m × 0,80 m**, em cima de um **pedestal de 40 cm**;
- na porta: **tela touch de 7"** (a IHM), 4 sinaleiros (branco, verde, amarelo, vermelho), 3 botões
  (verde, vermelho, azul), **botão de emergência vermelho cogumelo**, limitador de temperatura
  digital, **manopla da chave geral**, ventilador com filtro embaixo;
- plaqueta "PAINEL DE CONTROLE · Arduino + ESP32 · 220 V" e uma **antena** pequena em cima;
- por dentro: 5 trilhos DIN com disjuntores, contatores, fontes, **Arduino Mega** e **ESP32**,
  canaletas cinza e fiação organizada.

**Quadro de medição (QM)**, colado ao QP, à direita:
- armário igual, **1,20 m × 1,00 m**, no mesmo pedestal, com 1 sinaleiro branco na porta;
- plaqueta "MEDIÇÃO DOS PRODUTOS · 50 disjuntores · 50 × PZEM-016 · 220 V";
- por dentro: **fileiras de 50 minidisjuntores** e **50 medidores PZEM-016** (módulos pequenos com
  display), é aqui que o Pedro passa a mão no plano 4.

## 3 · Bloco de cenário (copiar em TODO prompt)

```
SET: the thermal test laboratory of the company "Ensaios & Controle Tech": a clean industrial hall with a high dark ceiling, cable trays and linear LED lights; light grey epoxy floor with yellow safety lines; walls with a grey lower band and white upper part, steel I-beam columns. Center: a white-grey climatic test chamber, 1.2 m wide and 1.65 m tall, with a machine compartment and vent grille at the bottom, a left-hinged door with a large glass window at eye level, stainless steel interior with 5 wire shelves holding 50 small electronic devices (DIN-rail power supplies, LED drivers, control boards, cylindrical sensors, relay modules), each with a small green LED. To the right of the chamber, on a 40 cm plinth, two light grey RAL 7035 electrical cabinets side by side (0.8 m and 1.0 m wide, 1.2 m tall): the first has a 7-inch touchscreen, four pilot lights, three push buttons, a red mushroom emergency stop and a rotary main switch on its door; a cable tray runs from the chamber to the cabinets. To the left of the chamber, a monitoring desk with a computer and a 65-inch TV. Back wall: sign "LABORATÓRIO DE ENSAIOS TÉRMICOS - Ensaios & Controle Tech", blue PPE sign, red "authorized personnel only" sign, yellow electrical danger sign, a CO2 fire extinguisher on a floor stand and a round wall clock. Left wall with tall windows, right wall with a double door and a green exit sign.
```

## 4 · Fotos de referência (fazer antes dos vídeos)

Gerar **4 imagens fixas** do laboratório e usá-las como referência (`--image`) em todas as edições:
assim a câmara, os quadros e a sala saem iguais em todos os planos.

| # | Imagem | Usada em |
|---|---|---|
| R1 | vista geral do laboratório, claro, de frente | planos 3, 6, 7 |
| R2 | o mesmo laboratório à noite, luzes apagadas, só o brilho azul do visor | planos 1, 2 |
| R3 | close da câmara com a porta aberta: as prateleiras com os 50 produtos | planos 1, 2 |
| R4 | os dois quadros com a porta do QM aberta: disjuntores e medidores | plano 4 |

Custo: com Nano Banana 2, **2 créditos por imagem**, ≈ 8 a 16 créditos com repetições.

## 5 · Créditos (210 no plano Starter)

Custos medidos com `higgsfield generate cost` em 01/12/2026:

| O quê | Modelo | Custo |
|---|---|---|
| imagem de referência | Nano Banana 2 | 2 cr. por imagem |
| edição de vídeo (vídeo→vídeo) | Kling 3.0 Omni Edit, modo `std` | **1,5 cr. por segundo** (5 s = 7,5 · 30 s = 45) |
| edição de vídeo, modo `pro` | Kling 3.0 Omni Edit | 2 cr. por segundo |
| vídeo do zero, 5 s | Seedance 2.0 Mini 720p · Kling 3.0 Turbo | 5 · 7,5 cr. |

**O pitch tem ≈ 146 s com gente (planos 2 a 7).** Editar tudo em `std` custa **≈ 220 cr.**, mais que
o saldo. Por isso:
1. cortar **antes** de editar: mandar só o trecho útil de cada plano, sem os 2 s de folga;
2. plano 1 (14 s) gerado do zero em pedaços de 5 s com Seedance Mini (≈ 15 cr.);
3. os planos mais longos e "parados" (Tauan com o tablet, parte do Bruno) podem ser editados só em
   parte, com a TV e o tablet entrando por *chroma key* no CapCut;
4. **testar 1 tomada curta (5 s) antes** de cada plano para acertar o prompt (7,5 cr.).

Orçamento sugerido: referências 12 · plano 1: 15 · testes 6 × 7,5 = 45 · planos finais ≈ 130 → **≈ 200 cr.**
