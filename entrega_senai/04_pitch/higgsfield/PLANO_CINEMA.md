# Pitch em estilo cinema · plano de tomadas (v4, 02/12)

Equipe de 4. A voz manda: os áudios tratados em `videos/audio_tratado/` definem a duração de
cada ato. A pessoa aparece **só quando a fala pede rosto**; o resto é cenário, equipamento e a
tela real do nosso painel. Saldo: **208 créditos**.

## Ferramentas e preço (medido com `higgsfield generate cost`, 02/12)

| Sigla | Ferramenta | Para quê | Preço |
|---|---|---|---|
| **CS** | Cinema Studio 4.0, 720p | 2 tomadas "de cinema" (abertura e virada) | 35 cr. / 5 s (7 cr./s) · 480p: 15 cr. / 5 s |
| **MC** | Kling 3.0 Motion Control std | a pessoa no laboratório, repetindo o take do SENAI (boca sincronizada) | **2,3 cr./s** (medido: 5 s = 11,5 cr.) |
| **SM** | Seedance 2.0 Mini, 720p | closes de equipamento (B-roll) | 1 cr./s |
| **—** | gravação de tela do site / foto com zoom lento no CapCut | dashboard, gêmeo 3D, detalhes | grátis |

## Material pronto (02/12)

| Pasta / arquivo | O que é |
|---|---|
| `videos/audio_tratado/` | **as vozes finais** (48 kHz, −16 LUFS, ruído reduzido, pontas aparadas). São a trilha de voz do CapCut. O "real" repetido da proposta já foi cortado. |
| `videos/videos_tratados/` | os takes do SENAI cortados, estabilizados, 1080p 30 fps, com o áudio limpo **sincronizado** (desvio ≤ 30 ms). São o vídeo de movimento do Motion Control. |
| `videos/legendas/*.srt` | legenda de cada fala, no tempo do próprio arquivo de `audio_tratado/` |
| `PITCH_LEGENDAS.srt` | legenda do vídeo inteiro, já na linha do tempo abaixo (importar no CapCut) |
| `videos/trata_audio.py`, `trata_video.py`, `gera_legendas.py` | os scripts, para refazer se alguém regravar |
| `higgsfield/referencias/BRUNO_LAB.png`, `GILBERSON_LAB.png`, `PEDRO_LAB_V3.png`, `TAUAN_LAB.png` | **imagens de partida do Motion Control** (corpo inteiro, mãos vazias, placas e TV corrigidas) |
| `higgsfield/referencias/LAB_DEPOIS_APAGADO.png` | início do plano 3a (laboratório escuro, TV desligada) |
| `higgsfield/compoe.py`, `corrige_imagem.py` | consertam as letras das imagens do Gemini (copiam do `LAB_REFERENCIA` ou redesenham) |

Legenda da fala do Pedro (como funciona): **exatamente como ele falou**, a pedido da equipe.
Se a montagem mudar de tempo, mova a legenda junto com o bloco de voz no CapCut.

## Duração exigida pelo SENAI (kit do aluno, "Projeto Integrador Pitch 2026.pdf")

- **Pitch: entre 2 min e 3 min** ("Precisa ter até 3 min (entre 2min e 3min)"; o guia diz "duração
  máxima de três minutos" e "Explore bem os 3 minutos!").
- **Vídeo do protótipo: até 1 min 30 s**, com narração e legendas. É o do site (gêmeo 3D,
  "O protótipo em 1 min 30 s", ~1 min 28 s): **não entra aqui**.
- Os dois precisam de **legendas**, áudio claro, edição limpa (poucas transições e pausas), pelo
  menos 1 integrante aparecendo, sem imagens da internet, YouTube **não listado**.
- O pitch precisa ter os 6 elementos: abertura impactante, problema, solução, benefícios,
  investimento e **chamada à ação** (ex.: "Conheça o gêmeo digital no nosso site").

**Nossas vozes somam 1 min 55 s** (13,7 + 16,8 + 19,3 + 29,1 + 11,9 + 17,9 + ~6 do fechamento):
abaixo do mínimo. A montagem abaixo leva o vídeo a **2 min 40 s**, com respiros de cena (música
e dados na tela) entre os atos, e ainda sobra margem para os 3 min.

## Linha do tempo (2:40)

Marcados com ➕: os trechos novos, só para dar respiro e completar o tempo (sem voz; música e um
dado na tela em letreiro do CapCut).

| # | Tempo | Voz (arquivo tratado) | Imagem | Fonte | Créditos |
|---|---|---|---|---|---|
| 1a | 0:00–0:05 | (trilha) | laboratório ANTES às 3 h, câmera avançando até o visor azul da câmara | **SM** de `lab_antes_noite_ref.png` (trocado de CS em 02/12) | 5 |
| 1b | 0:05–0:10 | Bruno, introdução (0:05–0:19) | close dentro da câmara: um LED verde pisca e fica vermelho | SM | 5 |
| 1c | 0:10–0:14 | | relógio marcando 3:00, mesa vazia | foto + zoom lento | 0 |
| 1d | 0:14–0:19 | "…e ninguém vê." | o laboratório escuro, vazio, plano geral | foto `LAB_ANTES_NOITE` + zoom lento | 0 |
| ➕ E1 | 0:19–0:24 | (trilha) · letreiro "7h · Ensaios & Controle Tech" | o dia nasce: a luz da janela avança pela sala | SM de `LAB_ANTES` | 5 |
| 2a | 0:24–0:30 | Gilberson (0:24–0:41) | Gilberson diante da câmara, preocupado | **MC** 6 s (`mc_entradas/2a_gilberson_0-6s.mp4`) + `GILBERSON_LAB.png` | 14 |
| 2b | 0:30–0:35 | "…sem monitoramento… sem registro." | o painel só com Arduino, sem rede | SM | 5 |
| 2c | 0:35–0:41 | "…o ensaio inteiro é refeito." | a prancheta com o relatório; a câmara | foto + zoom lento | 0 |
| ➕ E2 | 0:41–0:45 | (trilha) · letreiro "1 falha = o ensaio inteiro refeito" | a câmara parada, fria | foto `LAB_ANTES` + zoom | 0 |
| 3a | 0:45–0:50 | (trilha sobe) | **a virada:** luzes acendem fileira por fileira, a TV liga | **SM**, `LAB_DEPOIS_APAGADO` → `LAB_REFERENCIA_1672` (trocado de CS em 02/12) | 5 |
| 3b | 0:50–0:56 | Pedro em off, proposta (0:50–1:09) | macro do ESP32 sendo encaixado no trilho DIN | SM | 5 |
| 3c | 0:56–1:09 | "…gêmeo digital… réplica 3D…" | o gêmeo 3D girando e abrindo o painel | gravação de tela | 0 |
| ➕ E3 | 1:09–1:13 | (trilha) · letreiro "725 fios conferidos pelo validador" | o 3D por dentro do painel | gravação de tela | 0 |
| 4a | 1:13–1:18 | Pedro, como funciona (1:13–1:42) | Pedro aponta o quadro de medição aberto | **MC** 5 s (`mc_entradas/4a_pedro_0-5s_espelhado.mp4`: take **espelhado** para ele apontar para o quadro; depois dos 5 s ele segura uma peça) + `PEDRO_LAB_V3.png` | 12 |
| 4b | 1:20–1:25 | "…rede RS-485…" | macro dos disjuntores e medidores PZEM com display aceso | SM | 5 |
| 4c | 1:25–1:33 | "…dashboard ao vivo." | dashboard real, ao vivo | gravação de tela | 0 |
| 4d | 1:33–1:38 | "…botão de emergência…" | mão aperta o cogumelo vermelho; sinaleiros mudam | SM | 5 |
| 4e | 1:38–1:42 | "…sem risco de travamento…" | ~~Pedro fecha a fala~~ → gêmeo 3D com o botão de emergência | gravação de tela (corta 9 cr. de MC) | 0 |
| ➕ E4 | 1:42–1:47 | (trilha) · letreiro "falha detectada na hora" | o dashboard: uma posição fica vermelha | gravação de tela | 0 |
| 5a | 1:47–1:53 | Tauan (1:47–1:59) | Tauan ao lado da TV com o dashboard (sem tablet: no take ele não segura nada) | **MC** 6 s (`mc_entradas/5a_tauan_0-6s.mp4`) + `TAUAN_LAB.png` (Tauan ao lado da TV: ele aponta para cima/esquerda) | 14 |
| 5b | 1:53–1:59 | "…dois com defeito…" | relatório com as posições 03 e 09 em vermelho | gravação de tela | 0 |
| 6a | 1:59–2:03 | "Como o painel e a câmara já existem," | o painel de controle e a câmara (sem pessoa) | foto `LAB_REFERENCIA` + zoom lento | 0 |
| 6a′ | 2:03–2:11 | "…custa cerca de 5 mil reais, uns 100 reais por posição…" | Bruno no centro; aponta a TV com as 50 posições | **MC** 8 s (`mc_entradas/6a_bruno_4-12s.mp4`: nos primeiros 4 s do take ele anda) + `BRUNO_LAB.png` | 19 |
| 6b | 2:07–2:12 | "…horas de máquina…" | a câmara abrindo, produtos saudáveis, LEDs verdes | SM | 5 |
| 6c | 2:12–2:17 | "…ferramenta de treinamento…" | gêmeo 3D no modo apresentação | gravação de tela | 0 |
| ➕ E5 | 2:17–2:22 | (trilha) · letreiro "≈ R$ 100 por posição" | o laboratório funcionando, plano geral, a TV com o dashboard | SM de `LAB_REFERENCIA` | 5 |
| 7a | 2:22–2:28 | "Somos a equipe de Eletrotécnica da Firjan SENAI." | Bruno | **MC** 4 s (`mc_entradas/7a_bruno_somos_1.8s-fim.mp4`) + `BRUNO_LAB.png` | 10 |
| 7b | 2:28–2:33 | os quatro "Obrigado!" (montados) | os quatro juntos, sorrindo e acenando | SM da foto do grupo | 5 |
| 7c | 2:33–2:40 | (trilha) · **chamada à ação** | cartela: título, os 4 nomes, orientador, logo, "Conheça o gêmeo digital" + link/QR do site | CapCut | 0 |


> **Regra do Motion Control (02/12):** ele copia o deslocamento e a direção dos gestos do take a partir de onde a pessoa está na imagem. Por isso cada trecho foi escolhido onde a pessoa quase não anda, e a pessoa foi posta na imagem onde o gesto aponta para algo real. O Pedro tem o take espelhado. **Imagem + voz não funciona:** o Seedance inventa outra fala ("5 milhões de dólares") e a boca segue essa fala inventada, não a voz real (teste `testes/seedance_bruno_teste1.mp4`, 8 cr.).

**Total previsto: 177 créditos**, com 31 de reserva para refazer o que sair ruim. Primeiro,
**1 teste de MC de 5 s** no Bruno, para confirmar rosto e boca.

> **Teste feito em 02/12** (`testes/mc_bruno_teste1.mp4`, 11,5 cr., saldo 196,5): rosto, corpo e boca bons; a câmera do celular, que acompanhou o Bruno no take, também se move no resultado. Com isso, as letras pequenas (plaquetas, TV) saem borradas. O letreiro grande fica legível. Esse teste já serve como os primeiros 5 s do plano 6a. Com o preço real (2,3 cr./s) o MC restante (≈ 31 s) custa ≈ 71 cr. em vez de 53; o total do plano fica ≈ 180 cr., reserva ≈ 16.

> Para chegar mais perto dos 3 min sem gastar crédito, alongue os ➕ com as gravações de tela do
> site (grátis). Não passe de 2:55: o limite é rígido.
>
> Para economizar: as duas tomadas CS em 480p custam 15 cada (economia de 40 cr.), mas perdem
> nitidez. Prefiro 720p só nelas, que são as de impacto.

**Prompts dos ➕ gerados (SM, 5 s, 720p):**
- E1 (`--start-image LAB_ANTES.png`): `Time-lapse of early morning: warm sunlight from the tall windows on the left slowly sweeps across the epoxy floor and the white test chamber; the room goes from dim blue to soft daylight. Locked-off camera, no people, keep every object exactly as in the image.`
- E5 (`--start-image LAB_REFERENCIA.png`): `Slow cinematic push-in across the bright laboratory toward the test chamber; the TV dashboard glows on the left, the pilot lights on the grey cabinets are on. No people, keep every object, sign and text exactly as in the image.`

## Imagens de partida que faltam (Gemini/ChatGPT, grátis)

Além de `LAB_REFERENCIA`, `LAB_ANTES`, `LAB_ANTES_NOITE` e `LAB_DEPOIS_APAGADO`
(ver `PROMPTS_IMAGENS_GEMINI.md`), os closes precisam de um quadro inicial cada:

| Para | Prompt (anexar o `LAB_REFERENCIA` como referência de estilo) |
|---|---|
| 1b | `Close-up through the glass window of a white climatic test chamber at night, stainless steel interior, wire shelves with small electronic devices (DIN-rail power supplies, LED drivers, relay modules), each with a small green LED; one device in the center, its LED red. Cold blue glow, dark room reflected in the glass, shallow depth of field, photorealistic, 16:9.` |
| 2b | `Close-up of the open door of a light grey RAL 7035 electrical control cabinet: DIN rails with an Arduino Mega board, relays and contactors, grey wiring ducts, neat wiring; no network module, no antenna. Dim early-morning light, photorealistic, 16:9. No text.` |
| 3b | `Macro shot inside a light grey electrical cabinet: a hand in a black nitrile glove clicks a small ESP32 module in a DIN-rail enclosure onto a DIN rail next to an Arduino Mega; grey wiring ducts, ferrules, bright clean light, shallow depth of field, photorealistic, 16:9.` |
| 4b | `Macro shot of the inside of an electrical cabinet: two long rows of white single-pole miniature circuit breakers on DIN rails, and below them rows of small blue energy meter modules with tiny backlit LCD screens, neat grey wiring ducts, bright clean light, shallow depth of field, photorealistic, 16:9.` |
| 4d | `Close-up of the door of a light grey electrical cabinet: a red mushroom emergency stop button on a yellow round plate, four pilot lights (white, green, amber, red) and three push buttons; a hand about to press the red button. Bright industrial light, photorealistic, 16:9.` |
| 6b | `The left-hinged door of a white climatic test chamber opening, revealing a stainless steel interior with 5 wire shelves full of small electronic devices, all with green LEDs; bright clean laboratory light, photorealistic, 16:9.` |
| 7b | prompt "Os quatro juntos" do `PROMPTS_IMAGENS_GEMINI.md` |

## Prompts de vídeo

**1a · CS · abertura** (`--mode omni_reference --start-image LAB_ANTES_NOITE.png`, 5 s, 720p):
```
Slow cinematic dolly-in through a dark, empty thermal test laboratory at 3 a.m. The only light is the cold blue glow of the climatic test chamber window and its small green LEDs, reflecting on the epoxy floor. Dust particles float in the blue light. Nobody in the room. The camera glides at waist height toward the chamber window. Moody, quiet, tense. Keep the room and every object exactly as in the image. No text added.
```

**3a · CS · a virada** (`--mode omni_reference --start-image LAB_DEPOIS_APAGADO.png --end-image LAB_REFERENCIA.png`, 5 s, 720p):
```
Locked-off wide shot of a thermal test laboratory. The ceiling LED lights switch on row by row from the back of the room to the front, the room fills with bright cool light, then the large TV on the left turns on. The camera stays still. Keep every object, sign and text exactly as in the images. No people.
```

**1b, 2b, 3b, 4b, 4d, 6b · SM** (`--start-image <quadro>`, 5 s, 720p): descrever **um** movimento só.
- 1b: `Slow push-in toward the red LED. The green LEDs stay on; the red one blinks twice and stays red. Quiet, tense, no camera shake.`
- 2b: `Slow lateral camera slide along the open cabinet. Nothing moves inside. Dim cold light.`
- 3b: `The gloved hand clicks the ESP32 module onto the DIN rail; a small blue LED on it turns on. Slow push-in.`
- 4b: `Slow lateral camera slide along the rows of breakers and meters; the small LCD numbers flicker as they update.`
- 4d: `The hand presses the red emergency stop button firmly; the green pilot light turns off and the red one turns on.`
- 6b: `The chamber door swings open slowly; cool air mist rolls out; all the green LEDs are lit.`

**MC · pessoas**: workflow `kling3_0_motion_control`, imagem = a foto da pessoa no laboratório
(Gemini), vídeo = o trecho de `videos/videos_tratados/` indicado na tabela. O áudio entra depois,
no CapCut, do mesmo arquivo (já sincronizado).
