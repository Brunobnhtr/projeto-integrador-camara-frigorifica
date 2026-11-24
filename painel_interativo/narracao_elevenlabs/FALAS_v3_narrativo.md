# Roteiro do vídeo: como a câmara térmica funciona por dentro

Versão 3, de 12/11/2026, **em revisão**. Não gere os áudios antes de aprovar.
A versão anterior, descritiva, está em `FALAS_v2_descritivo.md`.

**O que muda na V3:** o vídeo deixa de ser uma lista de peças acendendo e
passa a contar uma história. Cada ato responde a uma pergunta que nasceu no
ato anterior, e um produto (o **produto 27**) é acompanhado do começo ao fim.
A precisão técnica é a mesma da V2.

---

## A história em cinco atos

| Ato | Pergunta que puxa o espectador | Conteúdo | Arquivos |
|---|---|---|---|
| **1. Gancho** | "Como dois quadros comandam tudo isso?" | A câmara já funcionando, e depois tudo apagando | `abertura_01` a `03` |
| **2. Descoberta** | "De onde vem a energia?" e "quem vai mandar os contatores fecharem?" | Da entrada de 220 V até os 50 produtos | `partida_01` a `12` |
| **3. Ação** | "Por que o contator não desliga quando o operador solta o botão?" | O LIGA, o selo e o início do ciclo | `liga_01` a `03`, `ciclo_01` a `07` |
| **4. Clímax** | "E se algo der errado?" | A emergência, mostrando que o corte é feito pelos fios | `emergencia_01` a `04` |
| **5. Recompensa** | "E o nosso produto?" | O caminho completo até o produto 27, e o fecho | `produto_01` a `03`, `encerramento_01` |

**Total: 33 falas, cerca de 5 min.**

Três ganchos atravessam o vídeo e são pagos mais tarde:
- **Os contatores parados:** aparecem na `partida_04` e fecham na `ciclo_03`.
- **O limitador:** aparece na `partida_06`, reaparece na `ciclo_04` e é a chave do clímax na `emergencia_03`.
- **O produto 27:** aparece na `partida_10`, volta na `ciclo_06` e fecha o vídeo no Ato 5.

---

## Regras de produção

| Regra | Como aplicar |
|---|---|
| **Nenhuma cena só para dizer que algo acendeu** | Cada cena revela algo, cria uma expectativa ou faz a história andar. |
| **Mostrar antes ou durante, nunca só falar** | A animação acontece e a voz explica o que se vê. Às vezes a imagem vem primeiro, em silêncio. |
| **Sem energia: apagado** | Cinza, sem brilho e meio transparente, como algo ainda bloqueado. Quando a energia chega, a peça ganha a cor real com um pulso de luz. |
| **Energia nos fios** | Um brilho corre pelo fio na cor do potencial. Em momentos de "viagem", a câmera **acompanha o brilho**. |
| **Peças da porta** | São vistas de fora, com a porta fechada. Peças da placa: a porta abre e a câmera entra. |
| **Peças pequenas** | Relés, disjuntor individual e medidor: close bem próximo, com contorno e etiqueta. |
| **Voz e legenda não se repetem** | A voz fala a função ("contator do compressor") e a legenda mostra a sigla (`KM1`). |
| **Ritmo sobreposto** | A câmera **começa a ir para a próxima cena no último segundo da fala**. Ela não espera em silêncio. |
| **Variar a escala** | Alternar o plano aberto (a máquina toda) com o close (um contato) e o percurso (seguindo o fio). |
| **Silêncio é recurso** | Em três momentos marcados (`🔇`), a imagem fica sozinha por 1 a 3 s. |
| **Som** | Marcado como `🔊`. Alguns efeitos já existem no painel, outros seriam para a edição do vídeo (veja o fim do arquivo). |

---

## Direção de voz (ElevenLabs)

- **Voz:** adulta, natural, segura, em português do Brasil sem sotaque carregado. O gênero da voz fica a seu critério.
- **Tom:** de quem está mostrando uma descoberta, não lendo um manual. Conversa, mas com autoridade técnica.
- **Variação por ato:**
  - Ato 1: calmo e intrigante.
  - Ato 2: curioso, de descoberta.
  - Ato 3: confiante, com satisfação quando algo "funciona".
  - Ato 4: mais firme e mais lento, sem gritar.
  - Ato 5: tranquilo, de conclusão.
- **Pausas:** as reticências (`...`) no texto marcam uma pausa curta antes de uma revelação. No modelo **Multilingual v2** também dá para usar `<break time="0.8s" />` no lugar delas.
- **Ênfase:** as palavras em **negrito** dentro das falas são as que pedem ênfase. Não copie os asteriscos para o ElevenLabs.
- **Configuração:** Stability entre 40 e 50 % (abaixo disso a voz varia mais e fica mais expressiva), Similarity 75 %, Style entre 15 e 25 %. Use a mesma voz e as mesmas configurações em todas as falas.
- **Arquivo:** MP3, com o nome exato da cena, salvo em `painel_interativo/public/narracao/`.
- **Revisão:** antes de gerar, leia cada fala **em voz alta**. Se tropeçar, a frase está longa.

---

# ATO 1: o gancho

### abertura_01: a máquina em ação (cerca de 12 s)
- **Câmera:** começa bem perto de um medidor, com os números mudando no visor. Recua devagar e passa pelas prateleiras da câmara em corte, com os 50 produtos ligados e o ar circulando em setas azuis.
- **Na tela:** tudo funcionando. Ensaio rodando, H2 verde, câmara azulada de frio.
- **🔊:** zumbido do compressor e do ventilador, baixo.
- **Legenda:** nenhuma. Só o título do projeto aparece e some.
- **Fala:** "Imagine colocar **50 produtos** dentro de uma câmara... levar todos de vinte graus negativos a sessenta positivos, medir o consumo de cada um, o tempo todo... e ainda garantir que tudo pare **na hora** se alguma coisa sair do controle."
- **Transição:** a câmera continua recuando até mostrar os dois quadros ao lado da câmara.

### abertura_02: a pergunta (cerca de 6 s)
- **Câmera:** plano aberto, com os dois quadros em primeiro plano e a câmara ao fundo.
- **Na tela:** os quadros com as portas fechadas e os sinaleiros acesos.
- **Fala:** "É isso que este sistema faz. A pergunta é: como **dois quadros elétricos** conseguem comandar tudo isso?"

### abertura_03: apagando tudo (cerca de 7 s)
- **Câmera:** parada no plano aberto.
- **Na tela:** os equipamentos **apagam em sequência**. Primeiro a câmara (o ventilador para, o azul some), depois os 50 produtos em onda, os sinaleiros e o quadro de medição. Fica aceso só o cabo de entrada.
- **🔊:** som de desligamento, o zumbido caindo de tom.
- **Fala:** "Para descobrir, vamos desligar tudo... e começar de onde tudo depende: **a energia**."
- **Transição:** 🔇 1 s de silêncio, e a câmera desce até o cabo.

---

# ATO 2: a descoberta. De onde vem a energia?

### partida_01: o cabo (cerca de 6 s)
- **Câmera:** close no cabo de entrada e no borne X0.
- **Na tela:** os três condutores piscam um de cada vez: fase, neutro e terra.
- **Legenda:** `X0: 220 V · L · N · PE`
- **Fala:** "Tudo começa neste cabo: 220 volts da rede da fábrica. Fase, neutro... e terra."

### partida_02: a chave geral (cerca de 5 s)
- **Câmera:** porta do painel de controle, de frente, com a manopla do Q0 em close médio.
- **Na tela:** a manopla gira de 0 para I.
- **🔊:** "clac" seco da chave.
- **Legenda:** `Q0: chave geral`
- **Fala:** "O operador gira a chave geral... e a energia entra."
- **Transição:** a porta já começa a abrir no fim da fala.

### partida_03: os guardas da entrada (cerca de 14 s)
- **Câmera:** entra na placa e acompanha o brilho do X0 até o QG e o DR.
- **Na tela:** o QG acende e depois o DR acende. No DR aparece uma animação simples, com duas setas (a que vai e a que volta) do mesmo tamanho.
- **Legenda:** `QG: disjuntor geral` e depois `DR: diferencial 30 mA`
- **Fala:** "Os primeiros a recebê-la são os guardas da entrada. O disjuntor geral protege contra sobrecarga e curto-circuito. E o DR vigia algo mais sutil: se faltarem **trinta milésimos de ampère** entre o que vai e o que volta, é sinal de que a corrente achou outro caminho, talvez uma pessoa. E ele desliga tudo."

### partida_04: o primeiro mistério (cerca de 11 s)
- **Câmera:** desce pelo trilho de disjuntores. O brilho corre por QF1 e QF2 e **para** na entrada do KM1 e do KM2. A câmera faz close nos contatores.
- **Na tela:** QF1 e QF2 acesos. KM1 e KM2 ficam **meio acesos**, com um cadeado aberto girando sobre eles.
- **Legenda:** `QF1 → KM1 (compressor) · QF2 → KM2 (resistência)`
- **Fala:** "Daqui a energia se divide em cinco circuitos. Os dois primeiros vão para o compressor e para a resistência... mas param aqui. Os contatores estão abertos. Quem vai mandar fechar? **Guarde essa pergunta.**"

### partida_05: duas tensões (cerca de 11 s)
- **Câmera:** QF3 com os relés K3 e K4 em close rápido. Depois desliza para QF4 e as fontes PS1 e PS2.
- **Na tela:** QF3 acende e K3 e K4 ficam meio acesos. QF4 acende, depois PS1, e na saída dela aparece `24 V`. Depois PS2, com `5 V`.
- **Legenda:** `QF3 → K3 · K4` e `QF4 → PS1 24 V · PS2 5 V`
- **Fala:** "O terceiro circuito espera pelo ventilador e pela válvula do refrigerante. O quarto alimenta duas fontes: uma de **24 volts**, baixa e segura para os botões e sensores, e uma de **5**, para a eletrônica."

### partida_06: o aparelho que vai importar depois (cerca de 12 s)
- **Câmera:** a porta fecha. Vista de frente: emergência, botões e limitador. No fim, um close no limitador.
- **Na tela:** a emergência, o S2 e o S1 acendem (o S1 meio aceso, porque está aberto). O visor do **limitador N1040** acende mostrando a temperatura.
- **Legenda:** `SE · S2 · S1 · LIM (N1040)`
- **Fala:** "Na porta, o comando ganha vida: a emergência, os botões... e um aparelho que vai ser **muito importante** mais adiante. O limitador de temperatura. Ele vigia a resistência sozinho, **sem obedecer a nenhum programa**."
- **Depois da fala:** 🔇 1 s. O **H1 acende branco**, com um 🔊 "tic" suave. A imagem fala sozinha.

### partida_07: os sentidos da máquina (cerca de 7 s)
- **Câmera:** sai do painel seguindo um fio de 24 V até a câmara em corte e mostra 4 pontos rápidos: o pressostato, a chave da porta, o sensor do ar e o sensor da resistência.
- **Na tela:** os sensores acendem em cascata, cada um com um pulso.
- **Legenda:** `PAP · SQ-PORTA · TT-AR · TT-LIM`
- **Fala:** "Os 24 volts também chegam à câmara: sensores de pressão, de porta e de temperatura. São **os sentidos** da máquina."

### partida_08: o cérebro acorda (cerca de 9 s)
- **Câmera:** volta ao painel, a porta abre e a câmera faz close no Arduino e no ESP32. A porta fecha e a câmera mostra a IHM.
- **Na tela:** os LEDs do Arduino e do ESP32 acendem, os módulos DI-1 e DI-2 acendem, e a **tela da IHM acende** com o logotipo.
- **Legenda:** `PS2 → Arduino Mega · ESP32 · IHM`
- **Fala:** "E com 5 volts acorda **o cérebro**: o Arduino, que comanda... o ESP32, que conecta tudo à rede... e a tela do operador."

### partida_09: o maior circuito (cerca de 10 s)
- **Câmera:** close no QF5, depois **acompanha o cabo** até o quadro de medição. A porta dele abre e a câmera mostra DR-P1, DR-P2 e a fileira FQ-1 a FQ-5.
- **Na tela:** QF5 acende, depois DR-P1 e DR-P2, e depois FQ-1 a FQ-5 em sequência.
- **Legenda:** `QF5 → quadro de medição · DR-P1 · DR-P2 · FQ-1…5`
- **Fala:** "Falta o quinto circuito, e ele é **o maior**. Vai para um segundo quadro, só de medição, com os seus próprios DRs e um disjuntor para cada prateleira."

### partida_10: o nosso produto (cerca de 14 s)
- **Câmera:** close **bem próximo** no DP-27 e no P-27. Depois acompanha o fio até a câmara, no produto 27, na terceira prateleira, que ganha um contorno de destaque que vai até o fim do vídeo.
- **Na tela:** a alavanca do DP-27 sobe, o visor do P-27 acende e o produto 27 acende na câmara. O visor mostra tensão, corrente e potência com os valores do simulador.
- **🔊:** "clic" do minidisjuntor.
- **Legenda:** `DP-27: disjuntor individual · P-27: medidor PZEM-016 · DUT-27`
- **Fala:** "Vamos escolher um produto para acompanhar: o **27**, na terceira prateleira. Ele tem um disjuntor só dele e um medidor só dele. Quando o disjuntor liga, o produto recebe energia... e o medidor começa a contar: tensão, corrente, potência."

### partida_11: vezes cinquenta (cerca de 6 s)
- **Câmera:** abre o plano para mostrar o quadro de medição e a câmara lado a lado.
- **Na tela:** **onda** dos outros 49. Cada disjuntor, o medidor dele e o produto acendem juntos, prateleira por prateleira, em cerca de 4 s. No fim, o H5 acende.
- **🔊:** uma sequência de cliques acelerando.
- **Legenda:** `50 posições · H5: produtos energizados`
- **Fala:** "Agora multiplique isso por **50**."
- **Depois da fala:** 🔇 a onda termina sem narração.

### partida_12: o painel vivo, a câmara parada (cerca de 9 s)
- **Câmera:** plano aberto. O painel está todo aceso e a câmara está parada, sem o azul e sem as setas de ar. Fecha devagar na IHM.
- **Na tela:** a IHM mostra a tela principal. O botão S1 pisca devagar.
- **Legenda:** `Pronto: aguardando LIGA`
- **Fala:** "O painel está vivo. Os 50 produtos estão sendo medidos. Mas a câmara continua parada... porque **ninguém deu a ordem** ainda."

---

# ATO 3: a ação. Como a câmara ganha vida?

### liga_01: a ordem (cerca de 9 s)
- **Câmera:** close no S1, na porta. Quando o botão afunda, a câmera **acompanha o brilho** pela emergência e pelo S2 até entrar na placa, no KM0.
- **Na tela:** o S1 afunda, a SE e o S2 dão um pulso, e o brilho de 24 V corre pelo caminho.
- **Legenda:** `S1 (NA) · SE e S2 (NF) · KM0`
- **Fala:** "A ordem começa com um botão: o liga. Os 24 volts atravessam a emergência, o botão desliga... e chegam ao contator de comando."

### liga_02: a surpresa (cerca de 7 s)
- **Câmera:** tela dividida, com o KM0 de um lado e o botão S1 do outro.
- **Na tela:** o KM0 fecha (a armadura desce e a peça acende). Depois o S1 **volta para cima**, e o KM0 **continua aceso**.
- **🔊:** "clonc" do contator fechando.
- **Legenda:** `KM0 fechado · S1 solto`
- **Fala:** "Ele fecha. E agora, repare: o operador solta o botão... e o contator **continua ligado**."

### liga_03: o selo (cerca de 13 s)
- **Câmera:** close no contato 13-14 do KM0, com o caminho do selo brilhando em paralelo ao S1. Depois a câmera vai ao módulo de relés, nos relés K1 e K2.
- **Na tela:** o caminho pelo S1 apaga e o caminho pelo selo continua brilhando. K1 e K2 ficam meio acesos.
- **Legenda:** `KM0 13-14: selo · 24 V → K1 · K2`
- **Fala:** "O segredo está num contato do próprio contator, ligado ao lado do botão. Ele **se segura sozinho**: é o selo. Só a emergência ou o desliga conseguem desfazê-lo. E com isso, os 24 volts chegam ao comando dos contatores que estavam esperando."

### ciclo_01: a conferência (cerca de 11 s)
- **Câmera:** close na IHM: o dedo toca INICIAR. A porta abre e a câmera mostra o Arduino e os módulos de entrada.
- **Na tela:** a receita aparece na tela. Quatro ✓ verdes aparecem um a um, cada um sobre a entrada correspondente.
- **Legenda:** `✓ porta · ✓ emergência · ✓ comando · ✓ limitador`
- **Fala:** "Na tela, o operador escolhe a receita e toca em iniciar. Mas antes de obedecer, o Arduino confere: porta fechada, emergência solta, comando ligado, limitador normal... **Tudo certo.**"

### ciclo_02: o ar e o refrigerante (cerca de 7 s)
- **Câmera:** close rápido em K4 e K3. Depois corte para a câmara: o ventilador começa a girar e as setas de ar aparecem. Por fim a solenoide, na casa de máquinas.
- **Na tela:** K4, depois o ventilador VT-01. K3, depois a solenoide SV-01.
- **🔊:** o ventilador acelerando.
- **Legenda:** `K4 → VT-01 · K3 → SV-01`
- **Fala:** "Primeiro, o ar precisa circular: o ventilador gira. Depois, a válvula abre caminho para o refrigerante."

### ciclo_03: a resposta ao primeiro mistério (cerca de 11 s)
- **Câmera:** close no KM1 (o mesmo enquadramento da `partida_04`, para o espectador reconhecer). Depois a câmera acompanha o fio até o compressor, na casa de máquinas.
- **Na tela:** K1 acende, depois o pressostato de alta pulsa, o **KM1 fecha** e o cadeado some. O compressor vibra e a câmara começa a ficar azul.
- **🔊:** "clonc" do contator e o compressor partindo.
- **Legenda:** `K1 → PAP → KM1 → UC-01 compressor`
- **Fala:** "**Lembra da pergunta?** É agora que o contator do compressor fecha, mas só se o pressostato de alta concordar. O compressor parte... e **o frio começa**."

### ciclo_04: o limitador de novo (cerca de 10 s)
- **Câmera:** K2. Corte rápido para o limitador, **na porta, visto de fora**. Volta ao KM2, na placa.
- **Na tela:** K2 acende, o limitador pulsa (com o relé dele fechado) e o KM2 fecha.
- **Legenda:** `K2 → LIM (N1040) → KM2`
- **Fala:** "O contator da resistência também fecha. E aqui aparece de novo o limitador: o caminho passa **por dentro dele**. Se ele não deixar, nenhum programa consegue ligar o calor."

### ciclo_05: o controle fino (cerca de 11 s)
- **Câmera:** close no SSR. Depois um corte para o sensor do ar, na câmara, com um gráfico pequeno da temperatura caindo no canto da tela.
- **Na tela:** o SSR fica meio aceso em `0 %`. A temperatura cai: `25 °C → −20 °C`.
- **Legenda:** `SSR-01 · TT-AR → A0`
- **Fala:** "Quem dosa o calor é o relé de estado sólido. A cada segundo, o Arduino lê a temperatura do ar e decide: mais frio, ou um pouco de calor, para chegar ao alvo **sem passar dele**."

### ciclo_06: e o nosso produto? (cerca de 13 s)
- **Câmera:** close no produto 27 com o contorno. Depois o P-27, e depois o barramento RS-485 com um pulso indo ao ESP32 e voltando. Abre para mostrar a onda dos 50 medidores respondendo.
- **Na tela:** o visor do P-27 atualiza. Ao lado do ESP32 aparece um ícone de arquivo sendo gravado, com data e hora.
- **Legenda:** `P-27 → RS-485 → ESP32 · registro no cartão SD`
- **Fala:** "E o nosso produto 27? A cada 2 segundos, o ESP32 pergunta ao medidor dele quanto ele consome, e faz o mesmo com os outros 49. Se algum sair da faixa, no frio ou no calor, é **reprovado**. Tudo gravado, com data e hora."

### ciclo_07: sinal verde, e a dúvida (cerca de 9 s)
- **Câmera:** close no H2, que acende verde. Depois um plano aberto da câmara funcionando. No fim, a câmera **se aproxima devagar do botão de emergência**.
- **Na tela:** H2 verde. O simulador volta para o tempo real.
- **Legenda:** `H2: ensaio em andamento`
- **Fala:** "Sinal verde. O ensaio está rodando... Mas **e se alguma coisa der errado?**"

---

# ATO 4: o clímax. A emergência

*A voz fica mais firme e mais lenta neste ato.*

### emergencia_01: o golpe (cerca de 6 s)
- **Câmera:** close no botão de emergência.
- **Na tela:** 🔇 1,5 s parado. Depois o cogumelo **afunda e trava**, com um tremor leve. Os dois contatos ficam destacados em vermelho.
- **🔊:** batida seca no botão.
- **Legenda:** `SE: 2 contatos NF`
- **Fala:** "Um golpe no botão. Ele trava... e abre dois contatos ao mesmo tempo."

### emergencia_02: a cascata (cerca de 12 s)
- **Câmera:** a porta abre. Plano médio da placa, para ver tudo de uma vez.
- **Na tela:** 🔇 **primeiro a imagem, sem voz, por cerca de 2 s.** O brilho se apaga **de trás para frente**: o KM0 cai, depois o KM1 e o KM2, e depois a câmara (o compressor para e o azul começa a sumir). Só então entra a fala, explicando o que o espectador acabou de ver.
- **🔊:** dois "clonc" de contator abrindo e o compressor desligando.
- **Legenda:** `KM0 → KM1 · KM2 → UC-01 · RA-01`
- **Fala:** "Olhe a sequência. O primeiro contato corta o contator de comando, e o selo se desfaz. Sem ele, os contatores do compressor e da resistência perdem a força e abrem. **Tudo parou.**"

### emergencia_03: a revelação (cerca de 9 s)
- **Câmera:** close lento no KM1 aberto, com a mola em evidência.
- **Na tela:** sobre a placa aparece um contorno do caminho que foi cortado, com o Arduino **fora** dele.
- **Legenda:** `corte por hardware`
- **Fala:** "E aqui está o detalhe mais importante: **nada disso passou pelo Arduino**. Foram só fios e molas. Mesmo que o programa travasse, a máquina pararia do mesmo jeito."

### emergencia_04: o aviso e a volta (cerca de 12 s)
- **Câmera:** a entrada E5 no módulo DI-1. A porta fecha e a câmera mostra o H4 e a IHM. Termina no botão de emergência, com uma seta circular de destravar.
- **Na tela:** a E5 apaga, o **H4 acende vermelho**, o H2 apaga e a IHM mostra o alarme. Depois aparece a seta de destravar.
- **Legenda:** `E5 → Arduino · H4: falha · destravar SE → LIGA`
- **Fala:** "O segundo contato só avisa o Arduino, que registra o motivo e acende o alarme. Para voltar, é preciso destravar o botão e apertar liga de novo. A máquina **nunca volta sozinha**."

---

# ATO 5: a recompensa. O caminho do nosso produto

*Estas três falas também servem para o roteiro "a energia até um produto", que abre quando o usuário clica em qualquer produto no painel. Por isso o texto diz "este produto" e o número aparece só na legenda.*

### produto_01: de volta ao produto (cerca de 4 s)
- **Câmera:** plano aberto da câmara, que fecha no produto 27 (no vídeo) ou no produto clicado (no painel).
- **Na tela:** só o produto escolhido fica aceso. O resto fica apagado.
- **Legenda:** `DUT-27 · prateleira 3`
- **Fala:** "Agora, o caminho completo até este produto."

### produto_02: a viagem (cerca de 9 s)
- **Câmera:** **acompanha o brilho** em ritmo rápido pelo Q0, o QG, o DR, o QF5, o cabo entre os quadros, o DR-P e o FQ da prateleira. A câmera "voa" junto com a energia.
- **Na tela:** cada peça acende no instante em que o brilho passa por ela.
- **Legenda:** a sigla de cada peça aparece no momento em que o brilho passa: `Q0 · QG · DR · QF5 · DR-P2 · FQ-3`
- **Fala:** "Chave geral. Disjuntor geral. DR. O quinto circuito. O DR do quadro de medição. O disjuntor da prateleira..."
- **Direção:** fala em ritmo de lista, cada item acompanhando a câmera.

### produto_03: os dois que são só dele (cerca de 10 s)
- **Câmera:** close no DP e no P do produto. Depois acompanha o fio até a tomada, na câmara.
- **Na tela:** o DP e o P acendem e o produto acende. Um pulso vai e volta no RS-485.
- **Legenda:** `DP-27 · P-27 (endereço 27) · tomada do DUT-27`
- **Fala:** "E por fim, os dois que são só dele: o disjuntor individual, que protege... e o medidor, que conta cada watt e responde ao ESP32 por um endereço só seu."

### encerramento_01: o fecho (cerca de 14 s)
*Só no vídeo.*
- **Câmera:** recua devagar, do produto 27 até o plano aberto da `abertura_02`, a mesma imagem, agora com tudo aceso e funcionando.
- **Na tela:** a câmara azul, os 50 medidores ativos, H2 verde. No fim aparece o título do projeto.
- **🔊:** o zumbido do compressor e do ventilador volta, igual à abertura.
- **Fala:** "Uma entrada de 220 volts. Cinco circuitos. Um contator que se segura sozinho. Cinquenta produtos, cada um protegido e medido separadamente. E, acima de tudo... uma proteção que **não depende de nenhum programa**."

---

## O que a V3 exige no painel (para quando formos ao código)

| Mudança | Motivo |
|---|---|
| Novo roteiro **"abertura"** | Mostra a câmara rodando e depois apaga tudo, só no visual, sem mexer no simulador. |
| Novo roteiro **"encerramento"** | Fecha o vídeo. Pode ficar acessível só pelo modo de gravação. |
| Modo **"vídeo completo"** | Encadeia os atos 1 a 5 numa sequência só, apertando os botões sozinho. |
| **Produto 27** como protagonista | A partida passa a usar o DUT-27 no lugar do DUT-01, com contorno de destaque persistente. |
| **Câmera antecipada** | A câmera começa a se mover no último segundo de cada fala. |
| **Silêncios marcados** | O roteiro passa a ter passos sem fala, com duração fixa (os `🔇`). |
| **Tela dividida** | Para a cena `liga_02`. A alternativa mais simples são dois cortes rápidos. |
| **Áudio por nome de arquivo** | O painel passa a procurar `partida_01.mp3` e outros pelo nome, não pelo hash do texto. |
| **Efeitos sonoros `🔊`** | Ainda não existem no painel. Ou adicionamos alguns arquivos curtos, ou ficam para a edição do vídeo. |

## Decisões em aberto

1. **Efeitos sonoros:** colocar no painel ou só na edição do vídeo?
2. **Tela dividida** na `liga_02` ou dois cortes rápidos?
3. **Produto 27:** serve, ou prefere outro produto como protagonista (por exemplo, um tipo de produto mais reconhecível)?
4. **"Talvez uma pessoa"** na `partida_03`: fica, ou soa dramático demais para a banca?
5. **Voz:** já tem uma voz escolhida no ElevenLabs, ou quer que eu sugira o tipo para procurar na biblioteca de vozes?
