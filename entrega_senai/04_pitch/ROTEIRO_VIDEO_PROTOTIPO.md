# Vídeo do protótipo: até 1 min 30 s

> **Regra do SENAI:** vídeo próprio sobre o **funcionamento do protótipo**, de **até 1 min 30 s**,
> com narração e legendas. Deve mostrar *"o que não deu tempo de aparecer no Pitch"*.
>
> ⚠️ **Os vídeos que já existem no site não servem como estão:** a energização completa tem
> ~7 min 40 s e o corte tem ~2 min 55 s. Este roteiro é um terceiro corte, feito para caber em
> **1 min 25 s** (159 palavras de narração: ~1 min 16 s falando, mais as pausas).

> ✅ **Atualizado em 25/11/2026: o vídeo agora está pronto no próprio site.** Em
> **🎬 Vídeos de apresentação → "O protótipo em 1 min 30 s"** a cabine liga sozinha, com
> narração, legendas e o simulador de verdade (8 cenas, ~1 min 28 s). O texto está em
> `painel_interativo/narracao_elevenlabs/FALAS_PROTOTIPO.md`.
>
> **Para entregar:**
> 1. Gerem a voz no ElevenLabs com `TEXTO_ELEVENLABS_PROTOTIPO.txt` (ou `_V4.txt`) e cortem:
>    `npm run narracao:cortar -- --video prototipo narracao_elevenlabs/<arquivo>.mp3`.
> 2. Gravem a tela do computador enquanto o vídeo toca no site (Xbox Game Bar: Win + Alt + R, ou OBS), em tela cheia.
> 3. Publiquem no YouTube como **não listado** e colem o link no Anexo 1 do resumo.
>
> O roteiro manual abaixo fica como alternativa, se preferirem operar a simulação ao vivo.

## Como gravar

1. Abra o site e escolha **🕹️ Simulação real**, no modo **▶ Operação**.
2. Ligue a gravação de tela do computador em 1080p (Xbox Game Bar: Win + Alt + R, ou OBS).
3. Faça as ações da coluna **Tela**, no ritmo da narração. Grave a narração separada
   (pela voz de um integrante ou pela ElevenLabs) e junte as duas na edição.
4. Legende com o próprio texto da narração.

## Roteiro

| Tempo | Tela (o que fazer no 3D) | Narração |
|---|---|---|
| 0:00–0:10 | Visão geral girando lentamente: câmara, painel e quadro de medição | Este é o gêmeo digital da cabine de ensaios térmicos: a câmara, o painel de controle e o quadro de medição dos cinquenta produtos. |
| 0:10–0:24 | Passar o mouse e clicar: abrir a porta do painel, ligar o QG, os circuitos QF e a chave Q0; a energia corre pelos fios | Tudo funciona como na vida real. Abrimos o painel, ligamos o disjuntor geral e os circuitos, giramos a chave geral, e a energia percorre cada fio até a carga. |
| 0:24–0:34 | Botão "⚡ Ligar as 50"; aproximar os medidores PZEM | Cada posição tem o próprio disjuntor e um medidor de energia, lido pelo ESP32 em rede Modbus. |
| 0:34–0:48 | Na IHM: tocar em ⚙ AJUSTES, mudar setpoint e ciclos, OK, apertar LIGA e INICIAR | Na tela de toque, o operador escolhe a receita, ajusta o setpoint e o número de ciclos e inicia o ensaio. O Arduino comanda o compressor e a resistência. |
| 0:48–1:02 | Tempo em ×600; dashboard com a curva de temperatura e o monitor serial rolando | No dashboard, servido pelo ESP32 pelo Wi-Fi, acompanhamos ao vivo a temperatura, o consumo de cada produto e o registro gravado no cartão. |
| 1:02–1:15 | Grade das 50 posições com uma ficando vermelha; alerta fixo no log | Quando um produto falha, o sistema avisa na hora: qual posição, em que momento e por quê. |
| 1:15–1:25 | Clicar no botão de emergência; tudo desliga; destravar | E a emergência corta as cargas direto no hardware, mesmo que o software trave. O ensaio deixa de ser cego. |

## Legendas

Use o texto da coluna **Narração** como legenda, uma linha por frase. Na edição, confira se o
vídeo terminou **antes de 1:30**.
