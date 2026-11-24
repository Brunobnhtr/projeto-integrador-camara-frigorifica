# A energia acorda a cabine

**Partida da cabine de ensaios térmicos, passo a passo, e o que acontece quando algo dá errado**
Projeto Integrador 2026/01 · gêmeo digital do painel

Versão 2.0, de 13/11/2026. **Montada no painel; texto para revisão.**
Este arquivo é a fonte do texto do ElevenLabs e das cenas do painel, como o `FALAS.md` do vídeo principal.

O que mudou da versão 1.1:
- **O texto foi reescrito** para soar como alguém explicando a cabine, e não como uma lista. Cada peça nova é apresentada pelo que ela é e por que está ali.
- **Ato 6, a medição ao vivo:** close no medidor com a leitura real do gêmeo, a conversa Modbus pergunta/resposta e o monitor serial do ESP32 na tela.
- **Ato 7, quando algo dá errado:** o tempo acelera até um produto reprovar de verdade no simulador, e depois vêm o curto num produto, o ventilador parado e a emergência.
- **Monitor serial do ESP32** na tela a partir do Ato 2. As linhas saem do estado do simulador.
- **As vistas da câmara fecham a porta do painel**, que antes ficava aberta na frente.
- **O RTC, o cartão, o conversor RS-485, o hub e o conversor 0–10 V** acendem junto com quem os alimenta, e não ficam mais cinza.

---

## A ideia

> Nada liga de uma vez. Cada peça **só acorda quando a energia chega até ela**,
> e o espectador vê isso acontecer, do cabo de entrada até o último produto.
> Depois ele vê a cabine **medindo**, e vê como ela **reage quando algo falha**.

**Ao fim do vídeo, o espectador precisa ter entendido:**
1. **O caminho da energia:** chave geral, disjuntor geral, os circuitos do painel (com o DR deles) e o quadro de medição (com os DRs dele).
2. **Energia não é permissão:** com tudo energizado, nada se mexe até o operador apertar LIGA.
3. **Quem faz o quê:** o Arduino controla o ensaio, e o ESP32 mede, registra e conecta.
4. **Como a falha aparece:** no produto (desvio de consumo e curto) e na cabine (ventilador e emergência). Ela aparece na tela, na luz vermelha, no registro e no próprio gêmeo.

**Regra das manobras:** a mão faz as manobras do operador, e disjuntores do mesmo quadro ligam **juntos**, numa fala só.

---

## Os sete atos

| Ato | Pergunta que puxa o espectador | Arquivos |
|---|---|---|
| **1. A energia entra** | "Por onde a energia entra, e onde ela para?" | `entrada_01` a `04` |
| **2. O painel acorda** | "O que cada circuito alimenta?" | `painel_01` a `05` |
| **3. Os 50 produtos** | "Como a energia chega a cada produto?" | `produtos_01` e `02` |
| **4. A permissão** | "O que falta para começar?" | `comando_01` a `03` |
| **5. O ensaio começa** | "Em que ordem as cargas ligam?" | `ensaio_01` a `05` |
| **6. A medição ao vivo** | "Como o ESP32 sabe quanto cada produto consome?" | `leitura_01` a `03` |
| **7. Quando algo dá errado** | "Como a cabine mostra uma falha?" | `falha_01` a `06` |

**Total: 28 falas, cerca de 7 min 40 s pela estimativa.** As durações estão no resumo, no fim do arquivo.

---

## Linguagem visual

| Estado | Como aparece |
|---|---|
| **Sem energia** | Cinza e translúcida. |
| **Energia na entrada, esperando a ordem** | Cor normal com brilho âmbar pulsando. |
| **Ativa** | Cor cheia, com um pulso de brilho branco no instante em que acorda. |
| **Em falha** | Brilho vermelho piscando. O produto reprovado fica vermelho na câmara. |

**Nos fios:**
- âmbar: 220 V;
- azul: 24 V;
- verde: 5 V;
- **pacotes ciano correndo:** dados (serial do Arduino, da IHM e do ESP32, e o RS-485 até os medidores).

**Monitor serial do ESP32:** janela à esquerda, com hora, etiqueta e texto.
- `MB` é o Modbus: leituras e medidores sem resposta.
- `ARD` é o que o Arduino manda.
- `SD` é o cartão.
- `ALARME` e `ALERTA` são as falhas.

**Tempo acelerado:** um selo `⏩ ×600 · 1 h 12 min de ensaio` aparece enquanto o simulador corre rápido.

**Portas:** as portas dos quadros abrem no gêmeo para mostrar o lado de dentro com a cabine energizada. As vistas da câmara fecham a porta do painel. Na vida real, a partida por etapas é feita por profissional habilitado, com EPI.

---

## Validação técnica

| Afirmação | Situação | Como o vídeo trata |
|---|---|---|
| Entrada 220 V: X0; Q0 seccionadora; QG 25 A | **Confirmado no projeto** (`painel_bom.js`) | Afirmado. |
| O QG alimenta dois ramos: o QF5 (quadro de medição) e o DR 30 mA da câmara e do painel (QF1 a QF4) | **Corrigido no projeto em 13/11/2026** (`rede.js`) | Afirmado. |
| DR-P1: prateleiras 1 e 2 · DR-P2: prateleiras 3 a 5 | **Confirmado no projeto** | Afirmado ("as de baixo e as de cima"). |
| Na primeira partida, os disjuntores começam desligados | **Procedimento de comissionamento** | A voz diz "na primeira partida". |
| A IHM, o Arduino e o ESP32 partem em poucos segundos | **Tempos do gêmeo:** 2 s, 3 s e 6 s, estimados | "em poucos segundos". |
| S1 → KM0 com selo 13-14; a emergência e o S2 em série | **Confirmado no esquema do gêmeo** | Afirmado. |
| O PZEM-016 de 10 A tem shunt interno: a fase do produto passa por dentro dele | **Confirmado no catálogo** (`pzem-016`, bornes L-IN e L-OUT) | Afirmado. |
| O ESP32 lê os 50 medidores um por vez, por Modbus RTU a 9600 bit/s | **Confirmado no projeto** | Afirmado. O log mostra um medidor por linha, mais devagar que o real, para dar tempo de ler. |
| Rede Wi-Fi "LAB-ENSAIOS", IP, nome do arquivo `ENSAIO_0042.csv` | **Exemplos** | Aparecem só no log, como exemplo. |
| A placa da posição 9 tem solda fria e consome mais abaixo de −5 °C | **Defeito semeado no simulador** (`DEFEITOS_SEMEADOS`) | "Falha simulada", na nota do cartão. |
| O produto reprova a cerca de 1 h 26 min do ciclo | **Resultado do gêmeo** (tolerância do tipo, ±15 %) | O tempo acelera até a reprovação acontecer. |
| Ventilador comandado e parado vira alarme | **Alarme do gêmeo.** No projeto físico, a detecção ainda precisa de um sinal (rotação do EC ou diferença de temperatura): **a definir** | A voz diz "o sistema percebe", sem dizer como. |
| A emergência desfaz o selo do KM0 e desliga todas as cargas | **Confirmado no esquema** | Afirmado. |
| Depois de destravada, nada religa sozinho | **Lógica do gêmeo** (`destravarEmergencia`) | Afirmado. |

---

## Direção de voz (ElevenLabs)

Use a **mesma voz e as mesmas configurações** do vídeo principal. O tom geral é de **alguém explicando a cabine para um colega**: perto, tranquilo e sem pressa.

| Ato | Tom | Tag no Eleven v4 |
|---|---|---|
| 1. A energia entra | Calmo, com suspense | `[calm, suspenseful documentary narration]` |
| 2. O painel acorda | Curiosidade, despertar | `[curious, warm explanatory tone]` |
| 3. Os 50 produtos | Seguro e caloroso | `[warm, confident tone]` |
| 4. A permissão | Firme e pausado | `[firm, deliberate tone]` |
| 5. O ensaio começa | Satisfação, subindo | `[uplifting, satisfied tone]` |
| 6. A medição ao vivo | Curioso, didático | `[curious, clear teaching tone]` |
| 7. Quando algo dá errado | Sério, investigativo, e calmo no fecho | `[serious, investigative tone]` |

As regras do vídeo principal continuam valendo:
- As reticências (`...`) marcam pausas curtas.
- O **negrito** pede ênfase.
- Os números estão escritos por extenso.

---

# ATO 1: a energia entra

### entrada_01: tudo apagado (⏱ 13 s)
- **Câmera:** plano aberto com o painel, o quadro de medição e a câmara. A porta do painel fica fechada.
- **Na tela:** todas as peças cinza, **sem energia**.
- **Legenda:** `cinza = sem energia` `entrada: um cabo de 220 V`
- **Fala:** "Esta é a nossa cabine de ensaios térmicos... e, por enquanto, ela está completamente desligada. Tudo o que aparece em cinza está sem energia. E toda a energia que vai acordar a cabine chega por um único cabo, de duzentos e vinte volts."

### entrada_02: por etapas (⏱ 12 s)
- **Câmera:** o painel por dentro, com a porta aberta. Os disjuntores estão todos para baixo.
- **Legenda:** `primeira partida: tudo desligado` `NR-10: profissional habilitado`
- **Fala:** "Na primeira partida, todos os disjuntores começam desligados. Assim, a energia entra aos poucos, uma etapa de cada vez... e, se alguma coisa estiver errada, a gente descobre **exatamente onde**."

### entrada_03: o disjuntor geral, sem tensão (⏱ 14 s)
- **Câmera:** close no QG.
- **Mão:** sobe a alavanca do QG no meio da fala. Ele sobe, mas não acende.
- **Legenda:** `QG: disjuntor geral 25 A`
- **Fala:** "Este é o disjuntor geral. Ele protege o cabo de entrada: se passar corrente demais, ele desarma antes que o cabo esquente. Como a chave geral ainda está aberta, posso ligá-lo com segurança... ainda não existe tensão aqui dentro."

### entrada_04: a chave geral (⏱ 18 s)
- **Câmera:** close na manopla da Q0, de fora. Depois do giro, a porta abre e a câmera mostra o painel.
- **Mão:** gira a manopla logo no começo da fala.
- **Na tela:** a energia âmbar corre do X0 à Q0 e ao QG e se divide em dois ramos: um para na entrada do QF5, e o outro passa pelo DR e para no pente de QF1 a QF4. As entradas dos disjuntores ficam com o âmbar pulsando. Um cartão mostra os dois ramos.
- **Legenda:** `Q0 → QG → dois ramos` `DR 30 mA: câmara e painel · QF5: quadro de medição`
- **Fala:** "Porta fechada. Agora sim, giramos a chave geral. A energia passa pelo disjuntor geral e se divide em dois caminhos: um vai para o quadro de medição, e o outro passa pelo DR... o dispositivo que desliga tudo se perceber uma fuga de corrente, como a de alguém tomando choque. O brilho amarelo mostra **onde a energia chegou e parou**."

---

# ATO 2: o painel acorda

### painel_01: os cinco circuitos, de uma vez (⏱ 15 s)
- **Câmera:** a fileira inteira, do QF1 ao QF5.
- **Mão:** sobe o QF1 no começo da fala, e os outros quatro sobem em onda.
- **Legenda:** `QF1 compressor · QF2 resistência · QF3 ventilador` `QF4 fontes e limitador · QF5 quadro de medição`
- **Fala:** "Agora ligamos os cinco disjuntores dos circuitos, todos juntos. Cada um cuida de uma parte da cabine: o compressor, a resistência, o ventilador, as fontes do comando... e o quadro de medição. Se um deles tiver problema, só aquela parte desliga."

### painel_02: a força espera (⏱ 13 s)
- **Câmera:** os contatores KM1 e KM2. Depois a casa de máquinas, com a porta do painel fechada.
- **Na tela:** a energia para nos contatos abertos. O compressor, a resistência e o ventilador continuam cinza.
- **Legenda:** `contator: chave de força acionada por bobina`
- **Fala:** "Repare que nada começou a funcionar. A energia chegou até os contatores, essas chaves grandes que fecham quando a bobina delas é energizada... e parou ali. O compressor e a resistência só ligam quando o contator fechar."

### painel_03: as fontes e a porta (⏱ 16 s)
- **Câmera:** close nas fontes PS1 e PS2. Depois a porta do painel, de frente e de fora.
- **Na tela:** o fio azul (24 V) e o verde (5 V) acendem. O H1 acende branco na porta, e o limitador acende.
- **Legenda:** `PS1: 24 V do comando · PS2: 5 V da eletrônica` `H1: painel energizado`
- **Fala:** "As fontes acendem na hora. Uma transforma os duzentos e vinte volts em vinte e quatro, para o comando e os sensores. A outra, em cinco volts, para a eletrônica. Na porta, a luz branca avisa: **painel energizado**... e o limitador de temperatura já começa a vigiar a resistência, por conta própria."

### painel_04: o Arduino e a tela (⏱ 15 s)
- **Câmera:** close no Arduino. Depois a IHM, de perto.
- **Na tela:** a IHM mostra `Carregando o programa do Arduino…`, e depois aparece a tela principal.
- **Legenda:** `Arduino Mega: controla o ensaio` `IHM: tela de toque 7"`
- **Fala:** "Com os cinco volts, acorda o cérebro da cabine: o Arduino. É ele quem controla o ensaio, lendo os sensores e ligando cada carga na hora certa. A tela de toque acende junto, mostra que está carregando... e, em poucos segundos, aparece a tela principal."

### painel_05: o ESP32 e o monitor serial (⏱ 18 s)
- **Câmera:** close no ESP32. Depois o relógio e o cartão.
- **Na tela:** o **monitor serial** do ESP32 abre à esquerda e mostra o boot, o Wi-Fi, a hora da internet, o relógio, o cartão e o barramento RS-485. As placas do relógio, do cartão e do RS-485 acendem. Pacotes de dados correm na serial entre o Arduino e o ESP32.
- **Legenda:** `ESP32: medição, registro e Wi-Fi` `relógio DS3231 · cartão microSD`
- **Fala:** "Ao lado do Arduino, acorda o ESP32. Ele cuida da medição e do registro: conecta no Wi-Fi, acerta o relógio pela internet e prepara o cartão de memória onde o ensaio vai ser gravado. Nesta janela, você acompanha tudo o que ele está fazendo... é o **monitor serial** dele."

---

# ATO 3: os 50 produtos

### produtos_01: o quadro de medição, de uma vez (⏱ 15 s)
- **Câmera:** o quadro de medição inteiro, com a porta aberta.
- **Mão:** sobe o FQ-1. As outras prateleiras sobem em onda, e os 50 disjuntores individuais logo depois, prateleira por prateleira.
- **Na tela:** cada produto na câmara acende quando a onda passa pela posição dele. O log mostra `50 de 50 medidores respondendo`.
- **Legenda:** `DR-P1: prateleiras 1 e 2 · DR-P2: 3 a 5` `FQ-1 … FQ-5 · DP-01 … DP-50`
- **Fala:** "Agora o quadro de medição, onde ficam os cinquenta produtos. Ele tem dois DRs próprios, um para as prateleiras de baixo e outro para as de cima. Ligamos tudo de uma vez: os disjuntores das cinco prateleiras... e os cinquenta disjuntores individuais, **um para cada produto**."

### produtos_02: cada posição tem o seu (⏱ 14 s)
- **Câmera:** close na posição 01, no disjuntor e no medidor. Depois recua até ver os 50 medidores.
- **Na tela:** pacotes ciano correm pelo RS-485, do hub até os medidores. O log mostra as primeiras leituras.
- **Legenda:** `cada posição: disjuntor + medidor PZEM-016`
- **Fala:** "Cada produto tem o seu próprio disjuntor e o seu próprio medidor. Assim, se um produto der curto, só ele desliga... e o ensaio dos outros continua. E veja os pacotes correndo pelo cabo: o ESP32 já está **chamando os cinquenta medidores**."

---

# ATO 4: a permissão

### comando_01: tudo ligado, nada gira (⏱ 11 s)
- **Câmera:** plano aberto, com a porta do painel fechada.
- **Na tela:** a IHM mostra `Comando desligado · Aperte LIGA (S1)`.
- **Legenda:** `energizado ≠ liberado`
- **Fala:** "Tudo energizado... e, mesmo assim, nada gira. Isso é de propósito: ter energia não é o mesmo que ter **permissão** para ligar. Falta o operador dar a partida no comando."

### comando_02: o LIGA e o selo (⏱ 18 s)
- **Câmera:** close no S1, de fora. Depois a porta abre e a câmera faz close no KM0, com o cartão do selo.
- **Mão:** aperta o S1 no começo da fala.
- **Legenda:** `S1 → KM0 · selo 13-14`
- **Fala:** "Um toque no botão verde, o LIGA. Os vinte e quatro volts passam pelo botão de emergência, pelo botão desliga... e fecham o contator de comando. Quando o dedo sai, ele continua fechado, porque passa a alimentar a própria bobina. É o que se chama de **selo**."

### comando_03: as bobinas liberadas (⏱ 11 s)
- **Câmera:** o módulo de relés. Depois a IHM, de perto.
- **Na tela:** a IHM mostra `Comando LIGADO (KM0 selado)`, e o INICIAR fica verde.
- **Legenda:** `KM0 selado: 24 V para as bobinas`
- **Fala:** "A partir de agora, os contatores das cargas podem ser acionados. E repare: basta apertar a emergência para desfazer esse selo... e **tudo para** na hora."

---

# ATO 5: o ensaio começa

### ensaio_01: a receita (⏱ 11 s)
- **Câmera:** a IHM, de perto.
- **Mão:** toca `Ciclo frio-quente` depois de "ou o ciclo completo".
- **Legenda:** `receita de exemplo: ciclo −20 °C / +60 °C`
- **Fala:** "Na tela, o operador escolhe o tipo de ensaio: só frio, só calor... ou o ciclo completo, que vai de vinte graus negativos até sessenta positivos."

### ensaio_02: INICIAR (⏱ 14 s)
- **Câmera:** a IHM. Depois a câmera faz close no Arduino, com a lista dos intertravamentos.
- **Mão:** toca **▶ INICIAR** no começo da fala.
- **Legenda:** `intertravamentos conferidos pelo Arduino (conforme o projeto)`
- **Fala:** "Ao tocar em iniciar, o Arduino faz uma checagem antes de ligar qualquer coisa. A porta da câmara está fechada? A emergência está solta? O comando está ligado? O limitador está normal? **Tudo certo**..."

### ensaio_03: primeiro o ar, depois o frio (⏱ 13 s)
- **Câmera:** o plenum, com a câmara em corte e a porta do painel fechada. Depois a casa de máquinas.
- **Legenda:** `K4 → ventilador · K3 → solenoide · K1 → KM1 → compressor`
- **Fala:** "Primeiro, ele liga o ventilador, para o ar circular por toda a câmara. Depois vem o frio: o pressostato confere a pressão do gás, o contator fecha... e o compressor parte."

### ensaio_04: o calor, sob vigilância (⏱ 14 s)
- **Câmera:** o limitador, na porta. Depois o SSR, por dentro.
- **Legenda:** `limitador → KM2 · SSR: 0 % na descida`
- **Fala:** "A resistência também fica liberada, mas sempre com a autorização do limitador. Agora, na descida da temperatura, ela fica em zero: só entra para acertar a temperatura com precisão... sem passar do ponto."

### ensaio_05: luz verde (⏱ 11 s)
- **Câmera:** close no H2. Depois o plano aberto, todo colorido.
- **Na tela:** 🔇 1 s, e o **H2 acende verde**.
- **Legenda:** `H2: ensaio em andamento`
- **Fala:** "Luz verde: o ensaio está em andamento. Do cabo de entrada até o último produto, cada peça só ligou **quando chegou a sua vez**."

---

# ATO 6: a medição ao vivo

### leitura_01: o medidor por dentro (⏱ 16 s)
- **Câmera:** close no medidor P-01, com a porta do quadro de medição aberta.
- **Na tela:** o cartão do medidor com a **leitura ao vivo** do gêmeo (tensão, corrente, potência e FP), que muda a cada leitura, e a conversa `→ ESP32 … / ← P-01 … CRC ok`. A fase do produto brilha passando pelo medidor.
- **Legenda:** `PZEM-016: a fase do produto passa por dentro dele` `mede V · A · W · FP · kWh`
- **Fala:** "Vamos olhar de perto um desses medidores. A fase do produto passa **por dentro dele**. Enquanto o produto funciona, ele mede a tensão, a corrente que o produto puxa e, multiplicando as duas, a potência... várias vezes por segundo."

### leitura_02: pergunta e resposta (⏱ 17 s)
- **Câmera:** o hub RS-485 e o conversor, com os pacotes correndo. O log fica em foco na posição 01, com a pergunta e a resposta.
- **Legenda:** `Modbus RTU · 9600 bit/s` `endereços 1 a 50, um por vez`
- **Fala:** "Só que o medidor não tem visor. Quem lê os valores é o ESP32, pelo cabo de comunicação. Ele pergunta para um medidor de cada vez: posição um, quanto você está medindo? E o medidor responde. Depois a posição dois, a três... até a cinquenta. E começa tudo de novo."

### leitura_03: tudo vira registro (⏱ 14 s)
- **Câmera:** close no relógio e no cartão.
- **Na tela:** o log volta a ler as 50 posições em rodízio e mostra as linhas `SD` sendo gravadas.
- **Legenda:** `cartão: um arquivo por ensaio` `data e hora do relógio DS3231`
- **Fala:** "Cada resposta vira uma linha no cartão de memória, com a data e a hora do relógio. No fim, cada produto tem a sua história completa: quanto consumiu, em que temperatura... e **em que momento**."

---

# ATO 7: quando algo dá errado

### falha_01: o tempo acelera (⏱ 14 s)
- **Câmera:** plano aberto. Depois a porta do painel, de fora, com a temperatura despencando na IHM.
- **Na tela:** o selo `⏩ ×600` aparece. A temperatura da IHM despenca, e o log segue lendo. O simulador corre até o **primeiro produto reprovar de verdade** e volta ao tempo real sozinho.
- **Legenda:** `tempo acelerado no gêmeo` `ciclo: descida até −20 °C`
- **Fala:** "Agora vamos acelerar o tempo. Mais de uma hora de ensaio passa em poucos segundos: a câmara esfria, chegando perto dos vinte graus negativos... e o ESP32 continua lendo os cinquenta produtos, o tempo todo."

### falha_02: um produto sai da faixa (⏱ 20 s)
- **Câmera:** close no produto da posição 09, que fica **vermelho**.
- **Na tela:** o cartão com o gráfico do consumo saindo da faixa esperada. O log mostra `ALERTA P-09 reprovado`, com o motivo do simulador, e a IHM conta `✖ 1`.
- **Legenda:** `posição 09: placa de controle` `falha simulada: solda fria abaixo de −5 °C`
- **Fala:** "E aqui está o motivo de tudo isso. A placa da posição nove começou a consumir mais do que deveria, quando passou de cinco graus negativos. É uma solda fria... um defeito que, em temperatura ambiente, **ninguém perceberia**. O ESP32 registra o desvio, e a tela conta um produto reprovado."

### falha_03: curto num produto (⏱ 16 s)
- **Câmera:** o quadro de medição, de frente.
- **Na tela:** o DP-23 desarma, e a alavanca cai. A posição 23 fica vermelha e apaga, e o log mostra `P-23 sem resposta`.
- **Legenda:** `DP-23 desarmou · posição 23 isolada` `as outras 49 seguem no ensaio`
- **Fala:** "E se um produto entrar em curto? O disjuntor dele desarma na hora. Só aquela posição apaga, o medidor para de responder, e o ESP32 anota o horário exato... enquanto os outros **quarenta e nove** seguem no ensaio."

### falha_04: o ventilador parado (⏱ 20 s)
- **Câmera:** o plenum, onde o ventilador fica **vermelho**. Depois a porta do painel, de fora, com o H4 vermelho aceso e o alarme na IHM.
- **Na tela:** o log mostra `ALARME Ventilador comandado e parado` e, quando o problema se resolve, `OK normalizado`.
- **Legenda:** `alarme: ventilador comandado e parado` `H4: luz vermelha de falha`
- **Fala:** "Agora, uma falha da própria cabine: o ventilador recebeu a ordem de girar, mas está parado. O sistema percebe, acende a **luz vermelha** na porta e mostra o alarme na tela. Resolvido o problema, o alarme se apaga... mas continua registrado no cartão."

### falha_05: a emergência (⏱ 16 s)
- **Câmera:** close na emergência, de fora. Depois a porta abre e a câmera mostra o painel por dentro.
- **Mão:** um golpe no cogumelo no começo da fala.
- **Na tela:** o KM0 abre, e os fios azuis do comando apagam de uma vez. Os contatores voltam ao âmbar, o compressor e o ventilador voltam ao cinza, o H4 acende vermelho e a IHM mostra `EMERGÊNCIA`.
- **Legenda:** `emergência: o selo do KM0 se desfaz` `todas as cargas desligam`
- **Fala:** "E se alguém precisar parar tudo de uma vez? Um golpe no botão de emergência. O selo do contator de comando se desfaz, e todas as cargas desligam **no mesmo instante**. Repare na energia sumindo dos fios do comando."

### falha_06: nada volta sozinho (⏱ 17 s)
- **Câmera:** a porta, de fora. Depois o plano aberto.
- **Na tela:** a emergência é destravada, e a IHM volta a `Comando desligado`.
- **Legenda:** `destravar não religa nada` `o operador confere, aperta LIGA e inicia`
- **Fala:** "Mesmo depois de destravar a emergência, nada volta a ligar sozinho: o operador precisa conferir a cabine, apertar o LIGA... e iniciar de novo. É assim que o gêmeo digital mostra, peça por peça, como a cabine funciona... e **como ela se protege**."

---

## Resumo de durações

O cálculo é o mesmo do vídeo principal: 2,5 palavras por segundo, mais 0,6 s por reticências e os silêncios. Os números finais saem do `npm run narracao:cenas`.

| Ato | Falas | Duração |
|---|---|---|
| 1. A energia entra | 4 | 71 s |
| 2. O painel acorda | 5 | 93 s |
| 3. Os 50 produtos | 2 | 36 s |
| 4. A permissão | 3 | 43 s |
| 5. O ensaio começa | 5 | 63 s |
| 6. A medição ao vivo | 3 | 51 s |
| 7. Quando algo dá errado | 6 | 103 s |
| **Total da locução** | **28** | **cerca de 7 min 40 s** |

## Corte de até 3 min

| # | Fala | Papel no corte | Duração |
|---|---|---|---|
| 1 | `entrada_04` | a energia entra | 25 s |
| 2 | `painel_01` | os cinco circuitos | 17 s |
| 3 | `painel_05` | o ESP32 e o monitor serial | 20 s |
| 4 | `produtos_01` | o quadro de medição | 19 s |
| 5 | `comando_02` | a permissão | 19 s |
| 6 | `ensaio_02` | INICIAR | 14 s |
| 7 | `leitura_02` | pergunta e resposta | 21 s |
| 8 | `falha_02` | um produto sai da faixa | 21 s |
| 9 | `falha_05` | a emergência | 16 s |
| | **Locução, com transições** | | **cerca de 2 min 55 s** |

## Como gerar a voz

O fluxo é o mesmo do vídeo principal: uma geração só, cortada depois.
1. Copie **tudo** de um destes arquivos:
   - `TEXTO_ELEVENLABS_ENERGIZACAO.txt`, para o Multilingual v2, que entende o `<break>`;
   - `TEXTO_ELEVENLABS_ENERGIZACAO_V4.txt`, para o Eleven v4.
2. Gere o MP3 com a **mesma voz** do vídeo principal e salve nesta pasta.
3. Na pasta `painel_interativo`, rode:
   ```
   npm run narracao:cortar -- --video energizacao narracao_elevenlabs/<arquivo>.mp3
   ```
   Os 28 pedaços vão para `public/narracao/energizacao/`.
