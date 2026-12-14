# O protótipo em 1 minuto e meio

**Vídeo do protótipo para a entrega do SENAI (até 1 min 30 s): o que a implementação acrescenta e o que ela resolve**
Projeto Integrador 2026/01 · demanda 6.01 03 · gêmeo digital da cabine de ensaio térmico

Versão 2.0, de 25/11/2026.
Este arquivo é a fonte do texto do ElevenLabs e das cenas do vídeo `prototipo` do painel
(montagem em `src/gemeo3d/lib/cenas/roteiro_energizacao.js`, bloco "O protótipo").

O que mudou da versão 1: o vídeo **não conta mais a partida da cabine** (energia, disjuntores).
A cabine já começa **em ensaio**, e o assunto é só a demanda: o problema, o ESP32, a medição,
a rede, o dashboard, a falha detectada e o custo.

Regras:
- **Tempo:** até 1 min 30 s, contando as transições. Uma ideia por cena, frases curtas.
- As reticências (`...`) marcam pausas curtas; o **negrito** pede ênfase; os números ficam por extenso.
- O que a tela mostra é **o simulador de verdade**: as leituras, o dashboard e a falha da posição 09.

Para gerar a voz: o texto pronto sai em `TEXTO_ELEVENLABS_PROTOTIPO.txt` (ou `_V4.txt`). Gere um
MP3 único e corte com `npm run narracao:cortar -- --video prototipo narracao_elevenlabs/<arquivo>.mp3`.

---

# ATO 1: o protótipo

### proto_01: o problema (⏱ 12 s)
- **Câmera:** plano aberto: a cabine em ensaio, com os 50 produtos ligados.
- **Legenda:** `50 produtos em ensaio ao mesmo tempo` `antes: sem monitoramento e sem registro`
- **Fala:** "Nesta cabine, cinquenta produtos são ensaiados ao mesmo tempo, no frio e no calor. O Arduino controla o ciclo... mas ninguém vê o que acontece lá dentro. Uma falha só aparece no fim."

### proto_02: o ESP32 (⏱ 11 s)
- **Câmera:** close no Arduino e no ESP32, no painel.
- **Na tela:** o infográfico do ESP32: chip, Wi-Fi, relógio e cartão.
- **Legenda:** `novo: ESP32 ao lado do Arduino` `Wi-Fi · relógio · cartão de memória`
- **Fala:** "A nossa implementação acrescenta um ESP32 ao painel, sem mexer no controle do Arduino. Ele conecta no Wi-Fi, acerta o relógio e grava tudo num cartão de memória."

### proto_03: a medição (⏱ 8 s)
- **Câmera:** close num medidor do quadro de medição, com a leitura ao vivo ao lado.
- **Legenda:** `novo: um medidor PZEM-016 por posição` `tensão · corrente · potência`
- **Fala:** "Em cada posição, um medidor de energia mede a tensão, a corrente e a potência do produto."

### proto_04: a rede (⏱ 8 s)
- **Câmera:** o quadro de medição inteiro; o monitor serial mostra a pergunta e a resposta.
- **Legenda:** `novo: rede RS-485 · Modbus` `50 medidores, um por vez`
- **Fala:** "O ESP32 pergunta aos cinquenta medidores, um por vez, por uma rede RS-485... e recebe cada leitura."

### proto_05: o dashboard (⏱ 10 s)
- **Câmera:** plano aberto da cabine; o dashboard ao vivo ocupa a direita da tela.
- **Na tela:** o dashboard de verdade: temperatura, receita, gráfico e as 50 posições.
- **Legenda:** `dashboard no navegador, pelo Wi-Fi` `computador ou celular`
- **Fala:** "Tudo vira um dashboard no navegador: a temperatura, a etapa do ensaio e o consumo das cinquenta posições, **ao vivo**, no computador ou no celular."

### proto_06: a falha detectada (⏱ 11 s)
- **Câmera:** o produto da posição 09, com o gráfico do consumo.
- **Na tela:** o tempo acelera; o consumo sai da faixa; o alerta aparece no monitor serial.
- **Legenda:** `posição 09: fora da faixa` `alerta na hora, com data e hora`
- **Fala:** "E quando um produto sai da faixa, o sistema aponta **na hora** qual posição falhou, quando e por quê... e grava o desvio."

### proto_07: o resultado (⏱ 10 s)
- **Câmera:** plano aberto da cabine.
- **Legenda:** `câmara e painel: os mesmos de antes` `modernização: ≈ R$ 5 mil`
- **Fala:** "A câmara e o painel continuam os mesmos. Com cerca de cinco mil reais em ESP32, medidores e rede... o ensaio **deixa de ser cego**."

---

## Resumo de durações

| # | Cena | Fala |
|---|---|---|
| 1 | `proto_01` | 12 s |
| 2 | `proto_02` | 11 s |
| 3 | `proto_03` | 8 s |
| 4 | `proto_04` | 8 s |
| 5 | `proto_05` | 10 s |
| 6 | `proto_06` | 11 s |
| 7 | `proto_07` | 10 s |
| | **Total** | **≈ 70 s de fala + ≈ 10 s de transições ≈ 1 min 20 s** |
