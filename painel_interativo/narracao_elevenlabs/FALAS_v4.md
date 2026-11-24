# Da automação ao monitoramento inteligente

**A evolução de uma cabine de ensaios térmicos com ESP32**
Projeto Integrador 2026/01 · SENAI Antônio Adolpho Lobbe · demanda da Ensaios & Controle Tech

Versão 4, de 12/11/2026, **em revisão**. Não gere os áudios antes de aprovar.
As versões anteriores estão em `FALAS_v2_descritivo.md` (o passeio pelo
painel) e `FALAS_v3_narrativo.md` (a história da energia).

---

## A mensagem central

> Uma cabine que já realiza seus ensaios evolui para um sistema conectado,
> capaz de transformar medições em informação, **sem parar o que já funciona**.

O protagonista é o **ESP32**, e não o painel elétrico. O sistema existente
nunca é mostrado como ruim: ele cumpre a sua função, e o projeto amplia o
que ele consegue fazer.

**Arco narrativo:** problema → o que já existe → a chegada do ESP32 → demonstração → segurança → resultado e futuro.

---

## Os seis atos

| Ato | Pergunta que puxa o espectador | Peso no vídeo | Arquivos |
|---|---|---|---|
| **1. O desafio** | "Se um dos 50 falhar, como saber qual foi, e quando?" | 10 % | `desafio_01` a `03` |
| **2. O que já existe** | "O sistema funciona. Onde ele pode ir além?" | 15 % | `base_01` a `04` |
| **3. A chegada do ESP32** | "O que esse componente novo faz, e o que ele não faz?" | 20 % | `esp_01` a `05` |
| **4. Os 50 produtos conectados** | "Como isso encontra um defeito de verdade?" | 30 % | `medicao_01` a `06` |
| **5. Segurança** | "Conectar mais significa arriscar mais?" | 15 % | `seguranca_01` a `04` |
| **6. O resultado e o futuro** | "O que fica de tudo isso?" | 10 % | `futuro_01` a `04` |

**Versão completa:** 26 falas, cerca de 3 min 30 s. Serve para a defesa diante da banca e para o modo narrado do painel.
**Versão de 1 min 30 s:** um corte com 10 dessas falas, para o vídeo do protótipo da entrega (veja o fim do arquivo). Os mesmos áudios servem para as duas versões.

---

## Cuidados técnicos (o que é existente, proposto e futuro)

| Categoria | O que entra | Como aparece no vídeo |
|---|---|---|
| **Já existe na empresa**, segundo a demanda | Arduino controlando o ciclo, display local, climatização da cabine, disjuntores para energizar os dispositivos | Mostrado como base sólida. Marca visual: **contorno branco**. |
| **Proposta deste projeto** | ESP32; um medidor PZEM-016 por posição; rede RS-485; relógio e cartão de memória; Wi-Fi; reorganização elétrica (DRs, quadro de medição); julgamento automático de cada produto | Mostrado como novo. Marca visual: **contorno azul** e entrada animada. |
| **Etapa seguinte** | Dashboard em uso pela empresa, monitoramento remoto e integração com outras ferramentas | Mostrado como possibilidade, com a etiqueta `próxima etapa`, **nunca como já em uso**. |

**Regras de precisão:**
- O ESP32 **não substitui** o Arduino e **não comanda** nada na câmara.
- A **precisão do ciclo térmico** não é atribuída ao ESP32. Ela vem do controle feito pelo Arduino.
- A **segurança elétrica** não é atribuída ao ESP32. Ela vem das proteções, que funcionam pelos próprios fios.
- Os **defeitos mostrados** são defeitos simulados no gêmeo digital. A legenda deixa isso claro.

---

## Regras de produção

| Regra | Como aplicar |
|---|---|
| **Cada cena revela algo** | Nenhuma cena existe só para dizer que uma peça acendeu. |
| **Mostrar antes ou durante** | A animação acontece e a voz explica o que se vê. Às vezes a imagem vem primeiro, em silêncio (`🔇`). |
| **Contorno branco ou azul** | O que já existe tem contorno branco, e o que o projeto adiciona tem contorno azul. O espectador aprende a diferença sem precisar de explicação. |
| **Dados visíveis** | Quando a voz fala de dados, eles aparecem: pacotes de luz correndo pelos fios e números nos visores. |
| **Voz e legenda não se repetem** | A voz fala a função e a legenda mostra a sigla ou o valor. |
| **Ritmo sobreposto** | A câmera começa a ir para a próxima cena no último segundo da fala. |
| **Variar a escala** | Alternar o plano aberto, o close e o percurso que acompanha o sinal. |
| **Som (`🔊`)** | Efeitos curtos. Ainda não existem no painel; podem entrar na edição do vídeo. |

## Direção de voz (ElevenLabs)

- **Voz:** adulta, natural e segura, em português do Brasil. Tom de documentário tecnológico, de quem está mostrando uma descoberta, e não lendo um manual.
- **Variação por ato:**
  - Ato 1: intrigante.
  - Ato 2: respeitoso e calmo.
  - Ato 3: entusiasmo contido.
  - Ato 4: curiosidade e depois revelação.
  - Ato 5: firme.
  - Ato 6: tranquilo, de conclusão.
- **Pausas:** as reticências (`...`) marcam pausas antes de uma revelação. No modelo **Multilingual v2** dá para usar `<break time="0.8s" />` no lugar delas.
- **Ênfase:** as palavras em **negrito** pedem ênfase. Não copie os asteriscos para o ElevenLabs.
- **"ESP32":** se a voz ler errado, escreva "E S P 32" só no texto enviado ao ElevenLabs.
- **Configuração:** Stability entre 40 e 50 %, Similarity 75 %, Style entre 15 e 25 %. Use a mesma voz e as mesmas configurações em todas as falas.
- **Arquivo:** MP3, com o nome exato da cena, salvo em `painel_interativo/public/narracao/`.
- **Revisão:** leia cada fala **em voz alta** antes de gerar.

---

# ATO 1: o desafio

### desafio_01: a escala (cerca de 9 s)
- **Câmera:** começa no plano aberto da cabine em corte e desliza devagar pelas cinco prateleiras, com os 50 produtos ligados.
- **Na tela:** a câmara funcionando, com as setas de ar e a cor do frio.
- **🔊:** zumbido baixo do compressor.
- **Legenda:** o título do projeto aparece e some.
- **Fala:** "Imagine ensaiar **cinquenta** dispositivos eletrônicos ao mesmo tempo. Todos ligados, funcionando... enquanto a temperatura vai de vinte graus negativos a sessenta positivos."

### desafio_02: a pergunta (cerca de 9 s)
- **Câmera:** fecha em uma prateleira com dez produtos.
- **Na tela:** sobre cada produto aparece um "?" discreto. Um deles pisca, sem dizer qual nem por quê.
- **Fala:** "Cada um reage do seu jeito ao frio e ao calor. E se um deles começar a falhar no meio do ensaio... **como saber qual foi, e quando?**"

### desafio_03: o que está em jogo (cerca de 7 s)
- **Câmera:** recua para o plano aberto.
- **Na tela:** os "?" se multiplicam pelas 50 posições e depois somem.
- **Fala:** "Controlar a temperatura não basta. É preciso acompanhar **cada dispositivo**, e guardar um histórico confiável de cada ensaio."

---

# ATO 2: o que já existe

### base_01: a base que funciona (cerca de 11 s)
- **Câmera:** vai até o painel de controle. A porta abre e a câmera faz close no Arduino. Depois mostra a IHM, na porta.
- **Na tela:** o Arduino, a IHM, o compressor e a resistência ganham **contorno branco**, um após o outro.
- **Legenda:** `Arduino Mega: controle do ciclo · IHM: operação local`
- **Fala:** "A cabine já faz o principal. Um Arduino comanda o ciclo: liga o frio, liga o calor, lê as temperaturas. E uma tela permite ao operador escolher o ensaio."

### base_02: os disjuntores (cerca de 9 s)
- **Câmera:** o quadro de medição, numa fileira de disjuntores individuais. Close num deles, que liga.
- **Na tela:** a alavanca sobe, com contorno branco. Um fio leva a energia ao produto. Depois do produto, a linha **some num "?"**.
- **🔊:** "clic" do disjuntor.
- **Legenda:** `um disjuntor por dispositivo`
- **Fala:** "Cada dispositivo é energizado pelo seu disjuntor. Mas, depois de ligado... o consumo de cada um **não é acompanhado individualmente**."

### base_03: onde pode melhorar (cerca de 9 s)
- **Câmera:** plano médio do painel, parado.
- **Na tela:** três ícones aparecem um a um ao lado do painel: um sinal de rede cortado, um documento quase vazio e um relógio de espera.
- **Legenda:** `sem acesso remoto · registro limitado · diagnóstico demorado`
- **Fala:** "Não há acompanhamento remoto, o registro dos dados é limitado... e quando algo dá errado, descobrir a causa **leva tempo**."

### base_04: a oportunidade (cerca de 7 s)
- **Câmera:** o painel inteiro, com uma luz suave crescendo sobre ele.
- **Na tela:** os três ícones somem. Os contornos brancos permanecem.
- **Fala:** "Nada disso torna o sistema ruim. Ele cumpre a sua função. A oportunidade é ir além... **sem parar o que já funciona**."

---

# ATO 3: a chegada do ESP32

### esp_01: a entrada (cerca de 6 s)
- **Câmera:** close no trilho, ao lado do Arduino, num espaço vazio.
- **Na tela:** o ESP32 **desce e se encaixa no trilho**, com **contorno azul** e um pulso de luz.
- **🔊:** um "clique" de encaixe e um tom curto e brilhante.
- **Legenda:** `ESP32: novo`
- **Fala:** "É aqui que entra o **ESP32**. Ele não substitui o Arduino... ele chega **ao lado** dele."

### esp_02: cada um no seu papel (cerca de 8 s)
- **Câmera:** enquadra o Arduino e o ESP32 juntos.
- **Na tela:** duas etiquetas aparecem, `Arduino: comanda` (branca) e `ESP32: observa, registra, conecta` (azul).
- **Fala:** "A divisão é clara. O Arduino continua **comandando** a câmara. O ESP32 **observa, registra e conecta**."

### esp_03: a conversa (cerca de 11 s)
- **Câmera:** acompanha o fio serial entre os dois, passando pelo conversor de nível.
- **Na tela:** a cada segundo, um pacote de luz vai do Arduino ao ESP32, com etiquetas pequenas (`etapa · 9 temperaturas · saídas`). Um pacote menor volta, com a etiqueta `hora`.
- **Legenda:** `Serial · NL-01 (5 V ↔ 3,3 V)`
- **Fala:** "Os dois conversam por um fio. A cada segundo, o Arduino conta ao ESP32 como está o ensaio: a etapa, as temperaturas, o que está ligado. E o ESP32 devolve só uma coisa... **a hora certa**."

### esp_04: os quatro caminhos (cerca de 11 s)
- **Câmera:** gira devagar em volta do ESP32. Cada caminho acende quando é citado: o RS-485, o relógio DS3231, o microSD e a antena no alto do painel.
- **Na tela:** quatro linhas azuis saem do ESP32, cada uma com o seu ícone.
- **Legenda:** `RS-485 · relógio DS3231 · microSD · Wi-Fi`
- **Fala:** "Em volta dele, quatro caminhos: uma rede para os medidores... um relógio que não perde a hora... um cartão de memória para o registro... e o Wi-Fi, com uma antena no alto do painel."

### esp_05: modernizar sem interromper (cerca de 8 s)
- **Câmera:** plano médio. O ESP32 apaga de propósito, como numa simulação de falha, enquanto a câmara continua funcionando ao fundo.
- **Na tela:** o ESP32 fica cinza. O H2 continua verde e o Arduino continua aceso. Depois o ESP32 volta.
- **Legenda:** `ESP32 parado → ensaio continua`
- **Fala:** "E um detalhe importante: se o ESP32 parar, **o ensaio continua**. A modernização não cria um novo ponto de falha para a câmara."

---

# ATO 4: os 50 produtos conectados

### medicao_01: um medidor por posição (cerca de 10 s)
- **Câmera:** close bem próximo num medidor do quadro de medição, que ganha **contorno azul**. Depois acompanha o fio até o produto.
- **Na tela:** o visor mostra os valores do simulador (`V · A · W · FP`).
- **Legenda:** `PZEM-016: um por posição`
- **Fala:** "Agora, cada posição tem **o seu próprio medidor**. Ele fica no caminho da energia do produto e mede tensão, corrente, potência e fator de potência."

### medicao_02: a chamada (cerca de 10 s)
- **Câmera:** **acompanha um pacote de dados** do ESP32 pelo RS-485 até o hub, pelo segmento até o medidor, e de volta.
- **Na tela:** sai um pacote azul com a etiqueta `endereço 27?` e volta um pacote com os valores.
- **Legenda:** `Modbus RTU · endereços 1 a 50 · 3 segmentos`
- **Fala:** "Cada medidor tem um endereço, de um a cinquenta. O ESP32 chama **um por um** pela rede... e cada um responde com a sua leitura."

### medicao_03: a volta completa (cerca de 7 s)
- **Câmera:** recua até mostrar os 50 medidores e o ESP32 no mesmo plano.
- **Na tela:** uma **onda de pacotes** percorre os 50 medidores em sequência, e repete.
- **🔊:** uma sequência rítmica de "tics" suaves.
- **Legenda:** `volta completa ≈ 2 s`
- **Fala:** "A volta completa nos cinquenta leva cerca de **dois segundos**. E se repete, o ensaio inteiro."

### medicao_04: o que é normal (cerca de 10 s)
- **Câmera:** close num produto, com um gráfico pequeno ao lado.
- **Na tela:** o gráfico mostra uma faixa da potência esperada, que muda com a temperatura, e a leitura real andando dentro dela.
- **Legenda:** `potência esperada (T) ± tolerância`
- **Fala:** "Para cada tipo de produto, o ESP32 sabe quanto ele **deveria** consumir naquela temperatura. Se a leitura sair dessa faixa... algo mudou dentro dele."

### medicao_05: um defeito de verdade (cerca de 12 s)
*É a cena mais importante do vídeo.*
- **Câmera:** close na placa de controle que tem o defeito semeado no simulador. O gráfico continua ao lado.
- **Na tela:** 🔇 **cerca de 2 s só com imagem.** A temperatura do ar cruza os −5 °C e a linha de potência **salta para fora da faixa**. O medidor fica vermelho. Só então entra a fala.
- **🔊:** um alerta curto e grave.
- **Legenda:** `defeito simulado: solda fria · +35 % abaixo de −5 °C`
- **Fala:** "Olhe esta placa de controle. Abaixo de cinco graus negativos, o consumo dela sobe mais de **trinta por cento**. Uma solda fria, invisível a olho nu... mas **não para o medidor**."

### medicao_06: na hora certa (cerca de 10 s)
- **Câmera:** do produto reprovado até o ESP32, e depois um close no cartão de memória.
- **Na tela:** surge uma linha de registro: `posição · temperatura · potência · hora`. O produto fica marcado como reprovado.
- **Legenda:** `reprovado · posição, temperatura e horário registrados`
- **Fala:** "O produto é reprovado **na hora**, com a posição, a temperatura e o horário exatos. O que antes levaria tempo para descobrir... agora fica registrado no instante em que acontece."

---

# ATO 5: segurança

### seguranca_01: a infraestrutura (cerca de 11 s)
- **Câmera:** passa pelo DR do painel, pelo quadro de medição com os DRs dele e pela fileira de disjuntores individuais.
- **Na tela:** cada proteção ganha o seu contorno: azul no que é novo e branco no que já existia.
- **Legenda:** `DR 30 mA · quadro de medição · um disjuntor por produto`
- **Fala:** "Conectar mais não pode significar arriscar mais. Por isso a infraestrutura também foi reorganizada: proteção contra choque, um quadro só para a medição, e um disjuntor para cada produto."

### seguranca_02: a emergência (cerca de 11 s)
- **Câmera:** close no botão de emergência. Depois a porta abre e a câmera mostra a placa em plano médio.
- **Na tela:** 🔇 1 s. O botão **afunda e trava**. O brilho se apaga de trás para frente: o contator de comando cai, depois os contatores, depois o compressor e a resistência.
- **🔊:** batida seca e dois "clonc" de contatores abrindo.
- **Legenda:** `SE → KM0 → KM1 · KM2`
- **Fala:** "E a segurança não passa por nenhum programa. Um golpe na emergência... e o contator de comando cai. Compressor e resistência desligam **pelos próprios fios**."

### seguranca_03: o limitador (cerca de 9 s)
- **Câmera:** o limitador N1040, **na porta, visto de fora**. Depois a resistência, no plenum.
- **Na tela:** o visor do limitador mostra a temperatura subindo até 95 °C. O relé abre e a resistência apaga.
- **Legenda:** `limitador independente · corte a 95 °C`
- **Fala:** "O mesmo vale para o calor: um limitador independente corta a resistência se ela passar de **noventa e cinco graus**, mesmo que o Arduino falhe."

### seguranca_04: físico e digital (cerca de 8 s)
- **Câmera:** tela dividida. De um lado o contator aberto (contorno branco), do outro o ESP32 gravando o evento (contorno azul).
- **Na tela:** surge a linha `emergência · hora` no registro.
- **Fala:** "O Arduino e o ESP32 só são **avisados**. O ESP32 grava o evento, com data e hora. A proteção é física... **a informação é digital**."

---

# ATO 6: o resultado e o futuro

### futuro_01: o histórico (cerca de 10 s)
- **Câmera:** close no cartão de memória. Linhas de registro sobem pela tela como um arquivo se formando.
- **Na tela:** um resumo do ensaio: `48 aprovados · 2 reprovados`, com o motivo de cada reprovação. Use os números reais do fim da receita no simulador.
- **Legenda:** `registro completo do ensaio`
- **Fala:** "No fim de cada ensaio, fica o histórico completo: cada temperatura, cada leitura, cada produto aprovado ou reprovado, e o motivo."

### futuro_02: o caminho aberto (cerca de 9 s)
- **Câmera:** sai pela antena do painel. Uma tela de navegador aparece flutuando, com as 50 posições em cores.
- **Na tela:** a tela do navegador recebe a etiqueta `próxima etapa`.
- **Legenda:** `dashboard pelo Wi-Fi · próxima etapa`
- **Fala:** "E pelo Wi-Fi, tudo isso pode ser acompanhado no navegador, ao vivo. É o caminho aberto para o **monitoramento remoto**."

### futuro_03: testado antes de montar (cerca de 9 s)
- **Câmera:** plano aberto do gêmeo digital inteiro, com uma camada de "raio-x" mostrando todos os fios por um instante.
- **Na tela:** os fios acendem de uma vez e voltam ao normal.
- **Legenda:** `gêmeo digital · fiação e lógica validadas`
- **Fala:** "E antes de montar qualquer peça, tudo isso foi construído e testado aqui, neste **gêmeo digital**: cada fio, cada sinal, cada falha."

### futuro_04: o fecho (cerca de 8 s)
- **Câmera:** recua até o mesmo plano da `desafio_01`, agora sem os "?". Cada produto tem um pequeno indicador verde, e os dois reprovados aparecem em vermelho.
- **Na tela:** aparece o título do projeto.
- **🔊:** o zumbido da abertura volta.
- **Fala:** "O Arduino comanda. O ESP32 conecta. E cinquenta ensaios deixam de ser só ensaios... para virar **informação**."

---

## Corte de 1 min 30 s (vídeo do protótipo da entrega)

O caderno do Pitch pede um vídeo do protótipo com **até 1 min 30 s**, com
narração e legendas. Este corte usa só falas da versão completa, sem gerar
áudio extra:

| # | Fala | Duração aproximada |
|---|---|---|
| 1 | `desafio_01` | 9 s |
| 2 | `desafio_02` | 9 s |
| 3 | `esp_01` | 6 s |
| 4 | `esp_02` | 8 s |
| 5 | `medicao_02` | 10 s |
| 6 | `medicao_05` | 12 s |
| 7 | `medicao_06` | 10 s |
| 8 | `seguranca_02` | 11 s |
| 9 | `seguranca_04` | 8 s |
| 10 | `futuro_04` | 8 s |
| | **Total** | **cerca de 1 min 31 s**, com o ritmo sobreposto fica abaixo de 1 min 30 s |

---

## O que a V4 exige no painel (para quando formos ao código)

| Mudança | Motivo |
|---|---|
| **Contorno branco e contorno azul** | Separar o que já existe do que o projeto adiciona. |
| **ESP32 "entrando" no trilho** e simulação dele desligando | Para as cenas `esp_01` e `esp_05`. |
| **Pacotes de dados animados** na serial e no RS-485 | Para as cenas `esp_03`, `medicao_02` e `medicao_03`. |
| **Gráfico de potência esperada e real** | Para as cenas `medicao_04` e `medicao_05`, usando o defeito que já existe no simulador. |
| **Linha de registro e resumo do ensaio** | Para as cenas `medicao_06`, `seguranca_04` e `futuro_01`. |
| **Modo "vídeo completo" e modo "corte 1:30"** | Encadeiam as cenas e a simulação sozinhos, para gravar a tela. |
| **Áudio por nome de arquivo** | O painel procura `esp_03.mp3` e os outros pelo nome. |

## Decisões em aberto

1. **Narração dos botões do painel:** os botões LIGA, INICIAR e emergência continuam com uma narração própria, a visita técnica da V2, ou o painel passa a ter só o vídeo da V4? A visita técnica exigiria um segundo conjunto de áudios.
2. **O que já existia na empresa:** confirme se o sistema atual **não mede** o consumo de cada posição (a cena `base_02` afirma isso). Confirme também se a reorganização elétrica (DRs, quadro de medição) é proposta do projeto ou se já existia.
3. **Dashboard:** fica como `próxima etapa`, como está, ou o projeto apresenta o dashboard como parte da entrega?
4. **Vídeo da entrega:** o corte de 1 min 30 s é o vídeo que vai para o SENAI? E a versão completa fica para a defesa e para o painel?
5. **Defeitos:** mostrar só a placa com solda fria, ou também o segundo defeito simulado (o módulo de relés)?
