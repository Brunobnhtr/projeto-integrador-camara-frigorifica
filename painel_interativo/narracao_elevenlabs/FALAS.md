# Da automação ao monitoramento inteligente

**A evolução de uma cabine de ensaios térmicos com ESP32**
Projeto Integrador 2026/01 · SENAI Antônio Adolpho Lobbe · demanda da Ensaios & Controle Tech

Versão 4.2, de 12/11/2026. **A estrutura está aprovada como base para a fase de código.**
Antes de gerar os MP3, leia as falas em voz alta e feche o texto. Depois de gerar,
a duração real dos arquivos substitui as estimativas e acerta a sincronização.

Versões anteriores na mesma pasta:
- `FALAS_v4_1.md`: antes dos cinco ajustes finais.
- `FALAS_v4.md`: antes da revisão técnica.
- `FALAS_v3_narrativo.md`: a história da energia.
- `FALAS_v2_descritivo.md`: o passeio pelo painel.

---

## A mensagem central

> Uma cabine que já realiza seus ensaios evolui para um sistema conectado,
> capaz de transformar medições em informação, **sem parar o que já funciona**.

**Ao fim do vídeo, o espectador precisa ter entendido:**
1. **Antes:** a cabine já realiza os ensaios térmicos.
2. **Agora:** o ESP32 amplia o monitoramento, a aquisição e o registro dos dados.
3. **Depois:** essa estrutura abre caminho para o acompanhamento remoto, a rastreabilidade e um diagnóstico mais rápido.

**Frase de arquitetura:** o Arduino continua responsável pelo controle
térmico. O ESP32 amplia a capacidade de acompanhar, registrar e conectar as
informações geradas durante os ensaios.

---

## Os seis atos

| Ato | Pergunta que puxa o espectador | Arquivos |
|---|---|---|
| **1. O desafio** | "Se um dos 50 falhar, como saber qual foi, e quando?" | `desafio_01` a `03` |
| **2. O que já existe** | "O sistema funciona. Onde ele pode ir além?" | `base_01` a `04` |
| **3. A chegada do ESP32** | "O que ele faz, e o que ele não faz?" | `esp_01` a `05` |
| **4. Os 50 produtos conectados** | "Como isso ajuda a encontrar um problema?" | `medicao_01` a `07` |
| **5. Segurança** | "Conectar mais significa arriscar mais?" | `seguranca_01` a `04` |
| **6. O resultado e o futuro** | "O que fica, e o que vem depois?" | `futuro_01` a `04` |

**Total: 27 falas.** As durações estão no resumo do fim do arquivo.

---

## Validação técnica

O que o vídeo afirma, de onde vem a informação e como ela aparece no vídeo.

| Afirmação | Situação | Como o vídeo trata |
|---|---|---|
| O Arduino comanda e o ESP32 observa, registra e conecta | **Confirmado no projeto** (`painel_io.js`) | Afirmado. |
| Se o ESP32 parar, o ensaio continua | **Previsto na arquitetura.** O Arduino não depende dele. *A comprovar em bancada.* | A voz diz "a arquitetura foi pensada para..." e o vídeo mostra a consequência: o monitoramento pausa. |
| Serial entre o Arduino e o ESP32, a cada 1 s, com etapa, temperaturas e saídas | **Confirmado no projeto** | Afirmado. |
| O RS-485 tem 3 segmentos (20, 20 e 10 medidores) depois de um hub repetidor isolado | **Topologia prevista no projeto.** O modelo do repetidor é *a confirmar*. O limite de 32 é de *unit loads*, não de aparelhos, então é preciso conferir a carga dos transceptores e a capacidade de cada segmento. | Mostrado com os 3 segmentos. A discussão de *unit loads* fica fora da narração. |
| PZEM-016: Modbus RTU, 9600 bit/s, endereços de 1 a 50 | **Confirmado** (catálogo e manual) | Afirmado. |
| O PZEM-016 é um módulo sem visor, e as leituras só saem pelo RS-485 | **Confirmado** (fabricante) | As leituras aparecem num cartão flutuante, `leitura recebida pelo ESP32`, nunca num visor do módulo. |
| Detecção e registro do desvio | **Demonstrados no gêmeo**, ainda não validados fisicamente | A voz diz "na simulação". A legenda diz "exemplo de histórico no gêmeo digital". |
| Volta completa nos 50 medidores em cerca de 2 s | **Estimativa de cálculo**, não medida | A voz diz só "continuamente". A legenda mostra "≈ 2 s (estimativa)". |
| Faixa de consumo de referência por tipo de produto | **Existe no gêmeo**, com valores estimados | A voz diz "no gêmeo digital". A legenda diz que os valores reais serão definidos com a empresa. |
| A solda fria aumenta o consumo em cerca de 35 % abaixo de −5 °C | **Falha simulada**, semeada no gêmeo | Sempre chamada de "simulação". O sistema identifica o **desvio**, não a causa. |
| A emergência corta o KM0 pelos fios, sem passar pelo Arduino nem pelo ESP32 | **Confirmado no esquema do gêmeo** | Afirmado, com a legenda "conforme o esquema". |
| O limitador corta a 95 °C e rearma abaixo de 80 °C | **Ajuste de projeto** | A voz diz "o limite ajustado". O valor aparece só na legenda. |
| A reorganização elétrica (DRs, quadro de medição) | **Proposta do projeto** | Verbo no futuro: "o projeto prevê". |
| O dashboard | **Próxima etapa** | Sempre com a etiqueta `próxima etapa`. |
| O ciclo de −20 °C a +60 °C | **Receita de exemplo** do simulador | A legenda diz "receita de exemplo". *Confirmar a faixa real com a empresa.* |
| O gêmeo digital | **Visualização e simulação**, não validação física | É apresentado assim. |

---

## Regras de produção

| Regra | Como aplicar |
|---|---|
| **Cada cena revela algo** | Nenhuma cena existe só para dizer que uma peça acendeu. |
| **Recurso responde a uma necessidade** | Nunca listar especificações. Cada recurso aparece como resposta a um problema. |
| **Mostrar antes ou durante** | A animação acontece e a voz explica o que se vê. Às vezes a imagem vem primeiro, em silêncio (`🔇`). |
| **Contorno branco e azul** | Branco no que já existe, azul no que o projeto adiciona. Etiqueta `próxima etapa` no que é futuro. |
| **Dados visíveis** | Pacotes de luz correndo pelos fios. As leituras aparecem em cartões flutuantes, porque o PZEM-016 não tem visor. |
| **Voz e legenda não se repetem** | A voz fala a função. A legenda mostra a sigla, o valor e a fonte. |
| **Ritmo sobreposto** | A câmera começa a se mover para a próxima cena no último segundo da fala. Isso deixa o vídeo mais fluido, mas **não encurta a duração**, que é ditada pela locução. |
| **Som (`🔊`)** | Efeitos curtos, para a edição do vídeo. |

## Direção de voz (ElevenLabs)

- **Voz:** adulta, natural e segura, em português do Brasil. Tom de documentário tecnológico, de quem está mostrando uma descoberta.
- **Variação por ato:**
  - Ato 1: intrigante.
  - Ato 2: respeitoso.
  - Ato 3: entusiasmo contido.
  - Ato 4: investigação e depois revelação.
  - Ato 5: firme.
  - Ato 6: tranquilo.
- **Pausas:** as reticências (`...`) marcam pausas curtas dentro da fala. **Não troque as reticências por `<break>`**: o `<break time="1.5s" />` fica reservado para separar uma cena da outra, e é por ele que o áudio é cortado.
- **Ênfase:** as palavras em **negrito** pedem ênfase. Não copie os asteriscos.
- **"ESP32":** se a voz ler errado, escreva "E S P 32" só no texto enviado ao ElevenLabs.
- **Configuração:** Stability entre 40 e 50 %, Similarity 75 %, Style entre 15 e 25 %.
- **Revisão:** leia cada fala **em voz alta** antes de gerar.

### Qual modelo usar (boas práticas do ElevenLabs)

| | **Multilingual v2** | **Eleven v4** |
|---|---|---|
| Português do Brasil | Citado como "Portuguese (Brazil, Portugal)" | Citado só como "Portuguese (pt)". **Confira se o sotaque sai brasileiro.** |
| Pausa entre cenas | `<break time="1.5s" />` | **Não aceita `<break>`.** Usa a tag `[long pause]` e um parágrafo. |
| Direção de voz | Só pelo texto e pela pontuação | Tags de áudio: `[calm, intriguing documentary narration]`, `[firm, serious tone]` e outras |
| Estabilidade | "O mais estável em gerações longas" | Mais expressivo e menos previsível. Gere 2 ou 3 vezes e escolha a melhor. |
| Limite por geração | 10.000 caracteres | 10.000 caracteres |
| Risco | Muitos `<break>` numa geração podem acelerar a voz ou gerar ruído | O tamanho da pausa varia mais de uma geração para outra |
| Arquivo de texto | `TEXTO_ELEVENLABS.txt` (ou `_POR_ATO.txt`) | `TEXTO_ELEVENLABS_V4.txt` |

**Antes de gerar tudo, teste os dois modelos só com o Ato 1** (as 3 primeiras falas, cerca de 450 caracteres), com a mesma voz da biblioteca. Escolha uma voz que já tenha esse tom de documentário: o ElevenLabs avisa que a voz segue melhor o estilo que já tem. Depois gere o texto inteiro no modelo escolhido.

**Outras boas práticas:**
- **Velocidade:** use 1,0, a padrão. A faixa vai de 0,7 a 1,2, e valores extremos pioram a qualidade.
- **Botão "Enhance" do v4:** ele acrescenta tags de áudio sozinho, sem mudar as palavras. Se usar, confira se ele não colocou `[laughs]` ou um efeito sonoro onde não cabe.
- **Tags de áudio:** devem descrever a voz (`[low, calm voice]`), não sons. No v4, uma tag como `[applause]` vira efeito sonoro de verdade.
- **"ESP32" e "Wi-Fi":** ouça como saíram. Se a pronúncia estiver errada, troque só no texto enviado ao ElevenLabs por "E S P trinta e dois" ou "uai-fai". No Multilingual v2 não existe tag de fonema; o jeito é escrever como se fala.

### Como gerar: uma geração só, depois o corte automático

Para a entonação e o ritmo ficarem contínuos, gere **o vídeo inteiro de uma vez**. Não gere cena por cena.

1. Abra `narracao_elevenlabs/TEXTO_ELEVENLABS.txt` e copie **tudo** (4.219 caracteres). O texto já vem sem asteriscos, com as reticências e com um `<break time="1.5s" />` entre as cenas.
2. No ElevenLabs, escolha **Multilingual v2**, porque ele obedece o `<break>`. Cole o texto, gere e baixe o MP3. Salve o arquivo onde quiser, por exemplo `narracao_elevenlabs/narracao.mp3`.
3. Na pasta `painel_interativo`, rode:
   ```
   npm run narracao:cortar -- narracao_elevenlabs/narracao.mp3
   ```
   O script acha as 26 pausas entre as cenas, corta no meio do silêncio e grava `desafio_01.mp3` a `futuro_04.mp3` em `public/narracao/`. Antes de gravar, ele confere se as pausas e as durações batem. Se algo estiver errado, não grava nada e mostra uma tabela com o motivo.
4. Abra o painel e toque **▶ Corte da entrega** ou **▶ Vídeo completo**. O motor usa a duração real de cada pedaço.

**Se o seu plano não aceitar 4.219 caracteres numa geração:** use `TEXTO_ELEVENLABS_POR_ATO.txt`. Gere um MP3 por ato, com a mesma voz e as mesmas configurações, e rode o corte com os seis arquivos na ordem:
```
npm run narracao:cortar -- ato_1.mp3 ato_2.mp3 ato_3.mp3 ato_4.mp3 ato_5.mp3 ato_6.mp3
```

**Ao mudar uma fala neste arquivo:** rode `npm run narracao:cenas`. Esse comando atualiza o painel e os dois arquivos `TEXTO_ELEVENLABS`. Depois, gere a voz de novo.

---

# ATO 1: o desafio

### desafio_01: a escala (⏱ 11 s)
- **Câmera:** plano aberto da cabine em corte, deslizando devagar pelas cinco prateleiras, com os 50 produtos ligados.
- **Na tela:** a câmara funcionando, com as setas de ar e a cor do frio.
- **🔊:** zumbido baixo do compressor.
- **Legenda:** título do projeto. Depois, `receita de exemplo: −20 °C a +60 °C`.
- **Fala:** "Imagine ensaiar **cinquenta** dispositivos eletrônicos ao mesmo tempo. Todos ligados, funcionando... enquanto uma receita de exemplo leva a temperatura de vinte graus negativos a sessenta positivos."

### desafio_02: a pergunta (⏱ 9 s)
- **Câmera:** fecha em uma prateleira com dez produtos.
- **Na tela:** sobre cada produto aparece um "?" discreto. Um deles pisca, sem dizer qual nem por quê.
- **Fala:** "Cada um reage do seu jeito. Mas se o consumo de um deles sair do padrão... **como descobrir qual foi, e quando?**"

### desafio_03: o que está em jogo (⏱ 7 s)
- **Câmera:** recua para o plano aberto.
- **Na tela:** os "?" se multiplicam pelas 50 posições e depois somem.
- **Fala:** "Controlar a temperatura não basta. É preciso acompanhar **cada dispositivo**, e guardar um histórico confiável de cada ensaio."

---

# ATO 2: o que já existe

### base_01: a base que funciona (⏱ 11 s)
- **Câmera:** o painel de controle. A porta abre e a câmera faz close no Arduino. Depois mostra a IHM, na porta.
- **Na tela:** o Arduino, a IHM, o compressor e a resistência ganham **contorno branco**, um após o outro.
- **Legenda:** `Arduino Mega: controle do ciclo · IHM: operação local`
- **Fala:** "A cabine já faz o principal. Um Arduino comanda o ciclo: liga o frio, o calor, e lê as temperaturas. E uma tela permite escolher o ensaio."

### base_02: o próximo passo (⏱ 11 s)
- **Câmera:** o quadro de medição, numa fileira de disjuntores individuais. Close num deles, que liga, e o fio leva a energia até o produto.
- **Na tela:** a alavanca sobe, com contorno branco. Ao lado do produto aparece um **gráfico vazio**, esperando para ser preenchido.
- **🔊:** "clic" do disjuntor.
- **Legenda:** `alimentação individual de cada dispositivo`
- **Fala:** "Cada dispositivo recebe a sua energia. O desafio agora é ir além: reunir as medições de cada unidade... e acompanhar como cada uma se comporta no ensaio."

### base_03: o que a demanda aponta (⏱ 10 s)
- **Câmera:** plano médio do painel, parado.
- **Na tela:** três ícones aparecem um a um ao lado do painel: um sinal de rede cortado, um ícone de conectividade limitada e um documento quase vazio.
- **Legenda:** `fonte: demanda Ensaios & Controle Tech`
- **Fala:** "A própria demanda aponta onde evoluir: não há monitoramento remoto, a conectividade é limitada... e a capacidade de registro de dados é baixa."

### base_04: a oportunidade (⏱ 7 s)
- **Câmera:** o painel inteiro, com uma luz suave crescendo sobre ele.
- **Na tela:** os três ícones somem. Os contornos brancos permanecem.
- **Fala:** "O sistema cumpre a sua função. A oportunidade é ir além... **sem parar o que já funciona**."

---

# ATO 3: a chegada do ESP32

### esp_01: a entrada (⏱ 7 s)
- **Câmera:** close no trilho, ao lado do Arduino, num espaço vazio.
- **Na tela:** o ESP32 **desce e se encaixa no trilho**, com **contorno azul** e um pulso de luz.
- **🔊:** "clique" de encaixe e um tom curto e brilhante.
- **Legenda:** `ESP32: novo`
- **Fala:** "É aqui que entra o **ESP32**. Ele não substitui o Arduino... ele chega **ao lado** dele."

### esp_02: cada um no seu papel (⏱ 8 s)
- **Câmera:** enquadra o Arduino e o ESP32 juntos.
- **Na tela:** duas etiquetas aparecem, `Arduino: controle térmico` (branca) e `ESP32: acompanha, registra, conecta` (azul).
- **Fala:** "A divisão é clara. O Arduino continua responsável pelo **controle térmico**. O ESP32 amplia a capacidade de **acompanhar, registrar e conectar**."

### esp_03: a conversa (⏱ 13 s)
- **Câmera:** acompanha o fio serial entre os dois, passando pelo conversor de nível.
- **Na tela:** a cada segundo, um pacote de luz vai do Arduino ao ESP32, com as etiquetas `etapa · temperaturas · saídas`. No ESP32, o pacote recebe um carimbo `data · hora`.
- **Legenda:** `Serial a cada 1 s · conversor de nível 5 V ↔ 3,3 V`
- **Fala:** "O Arduino continua informando o andamento do ensaio: a etapa, as temperaturas, o que está ligado. O ESP32 recebe tudo a cada segundo... e associa à **data e à hora**."

### esp_04: para que serve cada recurso (⏱ 12 s)
- **Câmera:** começa no ESP32. Um pacote azul sai em direção aos medidores. Outro caminho recebe a data e a hora do relógio. Os dados seguem para o cartão de memória. Por último aparece a conexão Wi-Fi, pela antena externa.
- **Na tela:** cada caminho acende quando é citado. Os módulos do relógio e do cartão aparecem como **módulos externos** ligados ao ESP32. O Wi-Fi aparece como parte do próprio ESP32.
- **Legenda:** `medidores (RS-485) · relógio DS3231 · cartão microSD · Wi-Fi`
- **Fala:** "O ESP32 consulta os medidores, marca cada leitura com a hora de um relógio dedicado e guarda tudo num cartão de memória. E o Wi-Fi abre caminho para o **ambiente digital**."

### esp_05: modernizar sem interromper (⏱ 11 s)
- **Câmera:** plano médio, com o painel e a câmara ao fundo.
- **Na tela:** o ESP32 apaga de propósito. **O Arduino continua aceso, o H2 continua verde e a câmara continua funcionando.** Ao lado, o gráfico de registro **para de ser preenchido** e fica um trecho vazio. Depois o ESP32 volta e o gráfico retoma.
- **Legenda:** `ESP32 parado → controle continua · monitoramento pausado`
- **Fala:** "A arquitetura foi pensada para manter o controle independente. Se o ESP32 parar, o Arduino continua conduzindo o ensaio. O monitoramento pausa... mas **o controle térmico permanece**."

---

# ATO 4: os 50 produtos conectados

### medicao_01: um medidor por posição (⏱ 10 s)
- **Câmera:** close bem próximo num medidor do quadro de medição, que ganha **contorno azul**. Depois acompanha o fio até o produto.
- **Na tela:** o PZEM-016 **não tem visor**. Ao lado dele aparece um **cartão flutuante** com os valores recebidos pela comunicação (`V · A · W · FP`), identificado como `leitura recebida pelo ESP32`. Nunca desenhe números no corpo do módulo.
- **Legenda:** `PZEM-016: um por posição`
- **Fala:** "Agora, cada posição tem **o seu próprio medidor**. Ele fica no caminho da energia do produto e mede tensão, corrente, potência e fator de potência."

### medicao_02: a chamada (⏱ 12 s)
- **Câmera:** mostra o hub e **os três trechos da rede**, cada um com uma cor. Depois acompanha um pacote do ESP32, pelo hub e pelo trecho, até um medidor, e de volta.
- **Na tela:** sai um pacote azul com a etiqueta `endereço 27?` e volta um pacote com os valores.
- **Legenda:** `Modbus RTU · 9600 bit/s · 3 trechos: 20 + 20 + 10 medidores`
- **Fala:** "Cada medidor tem um endereço, de um a cinquenta, em três trechos da rede. O ESP32 chama **um por um**... e cada um responde com a sua leitura."

### medicao_03: sem parar (⏱ 6 s)
- **Câmera:** recua até mostrar os 50 medidores e o ESP32 no mesmo plano.
- **Na tela:** uma **onda de pacotes** percorre os 50 medidores em sequência, e repete.
- **🔊:** sequência rítmica de "tics" suaves.
- **Legenda:** `volta completa ≈ 2 s (estimativa de cálculo · a medir em bancada)`
- **Fala:** "E isso não para: os cinquenta são consultados em sequência, **continuamente**, durante todo o ensaio."

### medicao_04: a investigação, parte 1: o normal (⏱ 9 s)
- **Câmera:** close numa placa de controle, com um gráfico ao lado.
- **Na tela:** o gráfico mostra a **faixa de referência**, que muda com a temperatura, e a leitura real andando dentro dela, em verde.
- **Legenda:** `faixa de referência no gêmeo: estimada · valores reais a definir com a empresa`
- **Fala:** "No gêmeo digital, cada tipo de produto tem uma faixa de consumo esperada para cada temperatura. Dentro dela... **está tudo normal**."

### medicao_05: a investigação, parte 2: algo muda (⏱ 12 s)
*É a cena mais importante do vídeo.*
- **Câmera:** continua no mesmo enquadramento, sem cortar.
- **Na tela:** 🔇 **cerca de 2 s só com imagem**, que também apresentam o medidor no corte de 1 min 23 s, onde a `medicao_01` não entra:
  - **De 0 a 1 s:** close no PZEM-016, com o fio RS-485 acendendo.
  - **De 1 a 2 s:** o cartão flutuante aparece com `V · A · W · FP`.
  - **A partir de 2 s:** a temperatura do ar cruza os −5 °C, a linha de potência **sobe e sai da faixa** e o cartão fica vermelho. Só então entra a fala.
- **🔊:** um alerta curto e grave.
- **Legenda:** `falha simulada: solda fria · +35 % de consumo abaixo de −5 °C`
- **Fala:** "Observe esta placa. **Nesta simulação**, uma falha ligada a uma solda fria faz o consumo subir trinta e cinco por cento abaixo de cinco graus negativos."

### medicao_06: a investigação, parte 3: a informação revela (⏱ 9 s)
- **Câmera:** do medidor vermelho até o ESP32, e depois um close no cartão de memória.
- **Na tela:** surge uma linha de registro, `posição · temperatura · potência · horário`, e a posição fica marcada no mapa das 50.
- **Legenda:** `desvio identificado e registrado`
- **Fala:** "Na simulação, a leitura sai da faixa... e o sistema identifica **a posição**, a temperatura e o horário do desvio."

### medicao_07: a investigação, parte 4: o resultado (⏱ 7 s)
- **Câmera:** recua do produto até o mapa das 50 posições. Só uma está destacada.
- **Na tela:** as outras 49 ficam verdes e uma fica vermelha, com uma lupa sobre ela.
- **Fala:** "Em vez de procurar o problema entre cinquenta unidades, a equipe já sabe **por onde começar** a investigar."

---

# ATO 5: segurança

### seguranca_01: a infraestrutura prevista (⏱ 13 s)
- **Câmera:** passa pelo DR do painel, pelo quadro de medição com os DRs dele e pela fileira de disjuntores individuais.
- **Na tela:** cada proteção ganha o seu contorno: azul no que o projeto propõe, branco no que já existe.
- **Legenda:** `proposta: DR 30 mA · quadro de medição · proteção individual`
- **Fala:** "Mais conexão não pode significar mais risco. Por isso o projeto também prevê reorganizar a infraestrutura: proteção contra choque, um quadro só para a medição... e proteção para cada produto."

### seguranca_02: a emergência (⏱ 12 s)
- **Câmera:** close no botão de emergência. Depois a porta abre e a câmera mostra a placa em plano médio.
- **Na tela:** 🔇 1 s. O botão **afunda e trava**. O brilho se apaga de trás para frente: o contator de comando, os contatores, o compressor e a resistência.
- **🔊:** batida seca e dois "clonc" de contatores.
- **Legenda:** `SE → KM0 → KM1 · KM2 (conforme o esquema)`
- **Fala:** "E a segurança não passa por nenhum programa. Um golpe na emergência... e o contator de comando cai. Compressor e resistência desligam **pelos próprios fios**."

### seguranca_03: o limitador (⏱ 9 s)
- **Câmera:** o limitador, **na porta, visto de fora**. Depois a resistência, no plenum.
- **Na tela:** o visor do limitador mostra a temperatura subindo até o limite. O relé abre e a resistência apaga.
- **Legenda:** `limitador N1040 · ajuste de projeto: 95 °C`
- **Fala:** "O mesmo vale para o calor: um limitador independente corta a resistência se ela passar do limite ajustado, **mesmo que o Arduino falhe**."

### seguranca_04: físico e digital (⏱ 11 s)
- **Câmera:** tela dividida. De um lado o contator aberto (contorno branco), do outro o ESP32 gravando o evento (contorno azul).
- **Na tela:** surge a linha `emergência · data · hora` no registro.
- **Fala:** "O Arduino e o ESP32 só são **avisados**. O ESP32 grava o evento, com data e hora. A proteção é física... **a informação é digital**."

---

# ATO 6: o resultado e o futuro

### futuro_01: o histórico (⏱ 9 s)
- **Câmera:** close no cartão de memória. Linhas de registro sobem pela tela como um arquivo se formando.
- **Na tela:** o resumo do ensaio com os números reais do simulador no fim da receita, por exemplo `desvios identificados: 2`, com a posição e o momento de cada um.
- **Legenda:** `exemplo de histórico no gêmeo digital`
- **Fala:** "O histórico reúne as temperaturas registradas, as leituras dos medidores... e os desvios identificados, com a posição e o horário."

### futuro_02: a próxima etapa (⏱ 8 s)
- **Câmera:** sai pela antena do painel. Uma tela de navegador aparece flutuando, com as 50 posições em cores.
- **Na tela:** a tela do navegador recebe a etiqueta grande `próxima etapa`.
- **Legenda:** `dashboard · próxima etapa`
- **Fala:** "E pelo Wi-Fi, esse histórico pode chegar a um painel no navegador. É a **próxima etapa**: o monitoramento remoto."

### futuro_03: o gêmeo digital (⏱ 8 s)
- **Câmera:** plano aberto do gêmeo digital inteiro, com uma camada de "raio-x" mostrando todos os fios por um instante.
- **Na tela:** os fios acendem de uma vez e voltam ao normal.
- **Legenda:** `gêmeo digital: visualização e simulação · validação física: etapa de bancada`
- **Fala:** "Antes da montagem, tudo isso ganha vida neste **gêmeo digital**: as conexões, os sinais e diferentes condições de funcionamento, simulados."

### futuro_04: o fecho (⏱ 7 s)
- **Câmera:** recua até o mesmo plano da `desafio_01`, agora sem os "?". Cada posição tem um indicador verde, e as posições com desvio aparecem em vermelho.
- **Na tela:** aparece o título do projeto.
- **🔊:** o zumbido da abertura volta.
- **Fala:** "O Arduino comanda. O ESP32 conecta. E cinquenta ensaios deixam de ser só ensaios... para virar **informação**."

---

## Resumo de durações

Cálculo: **2,5 palavras por segundo** (ritmo de narração calmo), **+0,6 s por reticências** e **+ os silêncios `🔇` marcados**. A duração real depende da voz escolhida. Depois de gerar os áudios, a soma real substitui esta estimativa.

| Ato | Falas | Duração |
|---|---|---|
| 1. O desafio | 3 | 27 s |
| 2. O que já existe | 4 | 39 s |
| 3. A chegada do ESP32 | 5 | 51 s |
| 4. Os 50 conectados | 7 | 1 min 05 s |
| 5. Segurança | 4 | 45 s |
| 6. Resultado e futuro | 4 | 32 s |
| **Total da locução** | **27** | **4 min 19 s** |
| + cartelas de abertura e fim (cerca de 6 s) | | **cerca de 4 min 25 s** |

## Corte de até 1 min 25 s (vídeo do protótipo da entrega)

Usa só falas da versão completa, sem áudio extra. A meta é ficar abaixo de 1 min 25 s, com margem para o limite de 1 min 30 s.

| # | Fala | Papel no corte | Duração |
|---|---|---|---|
| 1 | `desafio_01` | a escala | 11 s |
| 2 | `desafio_02` | a pergunta | 9 s |
| 3 | `esp_01` | o ESP32 entra | 7 s |
| 4 | `esp_02` | a divisão de papéis | 8 s |
| 5 | `medicao_05` | a falha simulada | 12 s |
| 6 | `medicao_06` | o desvio identificado (responde à pergunta) | 9 s |
| 7 | `seguranca_02` | a segurança física | 12 s |
| 8 | `futuro_04` | o fecho | 7 s |
| | **Locução** | | **75 s** |
| | Cartelas de abertura e fim | | 4 s |
| | Transições (cerca de 0,5 s entre as falas) | | 4 s |
| | **Total** | | **cerca de 1 min 23 s** |

**Medidor no corte:** a `medicao_01` não entra no corte. O medidor é apresentado pela imagem nos 2 s de silêncio do início da `medicao_05` (close no PZEM-016 e cartão com as leituras), sem fala nova e sem mudar a duração.

---

## Duas experiências no painel

| Experiência | Conteúdo |
|---|---|
| **1. Assistir ao vídeo** | Esta V4.2, com a história completa da modernização e o ESP32 como protagonista. Tem duas versões: a completa e o corte da entrega. |
| **2. Explorar o painel** | O usuário clica nos componentes ou aciona LIGA, INICIAR e emergência, e recebe explicações técnicas curtas. O conteúdo vem da V2, revisado. É um segundo conjunto de falas. |

As duas experiências usam o mesmo ambiente 3D, mas as narrativas não se misturam.

## Decisões

| Decisão | Situação |
|---|---|
| Duas experiências no painel | **Aprovado** |
| Faixa de −20 a +60 °C | **Fica como receita de exemplo**, na voz e na legenda, até a empresa confirmar a faixa real. |
| Limite de 1 min 30 s no caderno do Pitch | **Não confirmado.** O caderno não está entre os arquivos do projeto, e só o roteiro antigo cita esse limite. O corte de cerca de 1 min 23 s já fica dentro dele, com margem. |
