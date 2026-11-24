# Roteiro do vídeo: gêmeo digital da câmara térmica

Versão 2, de 12/11/2026, **em revisão**. Não gere os áudios antes de o texto ser aprovado.

Este arquivo é o roteiro completo, cena por cena. Cada cena tem a câmera, o
que aparece, o que acende, a animação, a legenda e a **fala**. A fala é o
texto que vai para o ElevenLabs, e cada uma já tem o nome do seu arquivo `.mp3`.

---

## Como gerar a voz

1. ElevenLabs, Text to Speech, modelo **Eleven Multilingual v2** (ou v3), em português.
2. Use **a mesma voz e as mesmas configurações** em todas as falas. Sugestão: Stability 50 %, Similarity 75 %, Style 0 a 15 %.
3. Copie só o texto entre aspas da linha **Fala**.
4. Baixe em **MP3** e salve com o nome exato da cena, por exemplo `partida_01.mp3`.
5. Coloque os arquivos em `painel_interativo/public/narracao/`.
6. Se faltar algum arquivo, o painel usa a voz do navegador só naquela fala.

---

## Regras visuais (valem para o vídeo inteiro)

| Regra | Como fica na tela |
|---|---|
| **Sem energia** | A peça fica apagada: cinza, sem brilho e meio transparente, como algo ainda bloqueado. |
| **Recebeu energia** | A peça ganha a cor real com um pulso de luz rápido. Ela fica acesa até o fim do roteiro. |
| **Energia nos fios** | Um brilho corre pelo fio, de onde a energia sai até onde chega, na cor do potencial (220 V, 24 V, 5 V, sinal). |
| **Grupo de peças** | Quando a fala cita várias peças, elas acendem uma após a outra, em menos de um segundo, na ordem da fala. |
| **Peças da porta** | São sempre vistas **de fora, com a porta fechada**, do jeito que o operador vê. |
| **Peças da placa** | A porta abre (cerca de meio segundo) e a câmera entra de frente para a placa. |
| **Peça pequena** | É o caso dos relés K1 a K10 dentro do módulo, do medidor e do disjuntor individual. A câmera chega bem perto, a peça ganha contorno destacado e uma etiqueta com a sigla. |
| **Legenda** | Embaixo da tela, com a **sigla técnica** (QF1, KM1…). A voz fala a **função** ("disjuntor do compressor"). |
| **Ritmo** | A cena seguinte só começa quando a fala e a animação terminam. Há 0,3 s de respiro entre cenas. |

**Lugares da cena 3D citados abaixo**

- **Painel de controle (QP).** Na *porta*: IHM, sinaleiros H1 a H4, botões S1 (liga), S2 (desliga) e S3 (rearme), emergência SE, limitador N1040 e manopla do Q0. Na *placa*: borne X0, QG, DR, QF1 a QF5, KM0 a KM2, módulo de relés K1 a K10, fontes PS1 e PS2, Arduino, ESP32, módulos de entrada DI-1 e DI-2 e SSR.
- **Quadro de medição (QM).** Na *porta*: sinaleiro H5. Na *placa*: DR-P1, DR-P2, FQ-1 a FQ-5, DP-01 a DP-50, medidores P-01 a P-50 e hub RS-485.
- **Câmara.** Na *casa de máquinas*: compressor, solenoide e pressostatos. No *plenum*: evaporador, resistência e ventilador. Na *cavidade*: as 5 prateleiras com os 50 produtos e os sensores.

---

# 1. Partida do painel

*Começa com tudo apagado e termina com o painel pronto, esperando o LIGA. 14 cenas, cerca de 2 min.*

### Cena partida_01: o painel desligado (cerca de 9 s)
- **Câmera:** plano aberto com os dois quadros e a câmara ao fundo. Desce devagar até o cabo de entrada, embaixo do painel de controle.
- **Porta:** fechada.
- **Na tela:** tudo apagado. Só o cabo de entrada e o borne X0 aparecem com cor.
- **Animação:** nenhuma energia ainda. Os três condutores do cabo (fase, neutro e terra) piscam um de cada vez quando são citados.
- **Legenda:** `Entrada 220 V: X0 (L, N, PE)`
- **Fala:** "Este é o painel da câmara térmica, ainda desligado. A rede de 220 volts chega aqui embaixo, pelo cabo de entrada: fase, neutro e terra."

### Cena partida_02: a chave geral (cerca de 6 s)
- **Câmera:** porta do painel de controle, de frente, com zoom médio na manopla do Q0.
- **Porta:** fechada.
- **Acende:** manopla Q0. Ela gira de 0 para I.
- **Animação:** a manopla gira e um pulso de luz sai dela.
- **Legenda:** `Q0: chave geral`
- **Fala:** "O operador gira a chave geral na porta. A partir de agora, a energia entra no painel."

### Cena partida_03: proteção da entrada (cerca de 10 s)
- **Câmera:** a porta abre. Zoom no topo da placa, do QG ao DR.
- **Porta:** abre.
- **Acende:** primeiro QG, depois DR.
- **Animação:** a energia corre do X0 ao Q0, depois ao QG e depois ao DR.
- **Legenda:** `QG: disjuntor geral 25 A` e depois `DR: diferencial 30 mA`
- **Fala:** "Ela passa primeiro pelo disjuntor geral, que protege o cabo de entrada, e pelo DR, que desliga tudo se perceber uma fuga de corrente, como num choque elétrico."

### Cena partida_04: força do compressor e da resistência (cerca de 10 s)
- **Câmera:** desliza pelo trilho de disjuntores e para em QF1 e QF2, com os contatores KM1 e KM2 no mesmo enquadramento.
- **Porta:** aberta.
- **Acende:** QF1 e QF2 com cor cheia. KM1 e KM2 ficam **meio acesos** (energia na entrada, contatos abertos).
- **Animação:** a energia sai do DR, desce por QF1 e para na entrada do KM1. Depois desce por QF2 e para na entrada do KM2. Um ícone de cadeado aberto aparece nos contatores.
- **Legenda:** `QF1 → KM1 (compressor)` e `QF2 → KM2 (resistência)`
- **Fala:** "Daqui a energia se divide. Os dois primeiros disjuntores alimentam os contatores do compressor e da resistência. Eles ficam abertos, esperando o comando."

### Cena partida_05: ventilador e solenoide (cerca de 6 s)
- **Câmera:** QF3 e, em seguida, zoom próximo no módulo de relés, nos relés K3 e K4.
- **Porta:** aberta.
- **Acende:** QF3. Os relés K3 e K4 ficam meio acesos, esperando.
- **Animação:** a energia corre de QF3 até os contatos de K3 e K4. Os dois relés ganham contorno e etiqueta.
- **Legenda:** `QF3 → K3 (solenoide) · K4 (ventilador)`
- **Fala:** "O terceiro alimenta o ventilador e a válvula solenoide, que também esperam a ordem do Arduino."

### Cena partida_06: as fontes (cerca de 6 s)
- **Câmera:** QF4 e, ao lado, as fontes PS1 e PS2.
- **Porta:** aberta.
- **Acende:** QF4, depois PS1 (o LED da fonte acende) e depois PS2.
- **Animação:** a energia de 220 V corre até as fontes. Na saída de cada uma aparece uma etiqueta com a tensão: `24 V` e `5 V`.
- **Legenda:** `QF4 → PS1 (24 V) · PS2 (5 V)`
- **Fala:** "O quarto liga as duas fontes: uma de 24 volts, para o comando, e outra de 5 volts, para a eletrônica."

### Cena partida_07: o comando na porta (cerca de 11 s)
- **Câmera:** a porta fecha. Vista de frente, com zoom médio que pega os botões, a emergência, o limitador e os sinaleiros.
- **Porta:** fecha.
- **Acende:** emergência SE, S2 (desliga), S1 (liga, meio aceso porque está aberto), o limitador N1040 (o visor mostra a temperatura) e o sinaleiro **H1, que acende branco**.
- **Animação:** um pulso de luz em cada peça, na ordem da fala. O H1 fica brilhando.
- **Legenda:** `SE · S2 · S1 · LIM (N1040) · H1: painel energizado`
- **Fala:** "Na porta, a fonte de 24 volts alimenta o comando: a emergência e os botões liga e desliga. O limitador de temperatura liga e passa a vigiar a resistência por conta própria. E o sinaleiro de painel energizado acende."

### Cena partida_08: os sensores da câmara (cerca de 8 s)
- **Câmera:** sai do painel, vai até a câmara em corte e passeia rápido da casa de máquinas até a cavidade.
- **Porta da câmara:** em corte.
- **Acende:** pressostatos PAP e PBP, chave da porta SQ-PORTA, sensores TT-AR, TT-RET, TT-EVAP, TT-LIM e TT-P1 a TT-P5.
- **Animação:** os sensores acendem em cascata, de baixo para cima. Um brilho fino corre pelos fios de 24 V.
- **Legenda:** `PAP · PBP · SQ-PORTA · TT (4–20 mA)`
- **Fala:** "Ela também alimenta os sensores da câmara: os pressostatos, a chave da porta e os sensores de temperatura."

### Cena partida_09: a eletrônica (cerca de 8 s)
- **Câmera:** volta ao painel de controle, a porta abre e a câmera faz zoom no Arduino e no ESP32. No fim, a porta fecha e a câmera mostra a IHM.
- **Porta:** abre e, no fim, fecha.
- **Acende:** Arduino (LED), ESP32 (LED), DI-1, DI-2, módulo de relés e, por último, a **tela da IHM**, que acende com o logotipo de partida.
- **Animação:** a energia de 5 V corre de PS2 até as placas.
- **Legenda:** `PS2 → Arduino Mega · ESP32 · IHM`
- **Fala:** "A fonte de 5 volts liga a eletrônica: o Arduino, que comanda, o ESP32, que conecta, e a tela do operador."

### Cena partida_10: o quadro de medição (cerca de 10 s)
- **Câmera:** volta ao QF5, na placa do painel de controle, e acompanha o cabo até o **quadro de medição**. A porta do quadro de medição abre e a câmera mostra o DR-P1 e o DR-P2.
- **Porta (QM):** abre.
- **Acende:** QF5, depois DR-P1 e depois DR-P2.
- **Animação:** a energia corre pelo cabo entre os quadros.
- **Legenda:** `QF5 → quadro de medição · DR-P1 · DR-P2`
- **Fala:** "O quinto disjuntor leva a energia ao quadro de medição, que tem os seus próprios DRs. É daqui que sai a energia dos 50 produtos em ensaio."

### Cena partida_11: as cinco prateleiras (cerca de 6 s)
- **Câmera:** plano da fileira FQ-1 a FQ-5.
- **Porta (QM):** aberta.
- **Acende:** FQ-1, FQ-2, FQ-3, FQ-4 e FQ-5, um após o outro, com cerca de 0,6 s entre cada um.
- **Animação:** a energia corre pelos pentes de cada linha, mas só até a entrada dos disjuntores individuais, que continuam apagados.
- **Legenda:** `FQ-1 … FQ-5: uma prateleira cada (10 produtos)`
- **Fala:** "Cinco disjuntores, um para cada prateleira, levam a energia às linhas de dez produtos."

### Cena partida_12: um produto como exemplo (cerca de 13 s)
- **Câmera:** zoom **bem próximo** no DP-01 e no P-01, que aparecem grandes e com etiqueta. Depois a câmera vai até a câmara, no produto 1, na prateleira 1.
- **Porta (QM):** aberta.
- **Acende:** DP-01 (a alavanca sobe), P-01 (o visor mostra os valores) e o produto 1 na câmara.
- **Animação:** a energia corre de DP-01 para P-01 e depois para a tomada do produto 1. No visor do medidor aparecem `220 V · 0,4 A · 85 W`.
- **Legenda:** `DP-01: disjuntor individual · P-01: medidor PZEM-016`
- **Fala:** "Cada produto tem o seu disjuntor individual e o seu medidor. Ao ligar o disjuntor, o produto recebe energia, e o medidor passa a registrar a tensão, a corrente e a potência que ele consome."

### Cena partida_13: os 50 produtos ligando (cerca de 6 s)
- **Câmera:** abre o plano para ver o quadro de medição e a câmara lado a lado.
- **Porta (QM):** aberta.
- **Acende:** **onda** dos DP-02 a DP-50, P-02 a P-50 e produtos 2 a 50. Cada disjuntor, o medidor dele e o produto acendem juntos, em sequência rápida, prateleira por prateleira, em cerca de 4 s no total. No fim, o **H5 acende** na porta do quadro de medição.
- **Animação:** a energia corre por todos os fios de uma vez, em onda.
- **Legenda:** `50 posições energizadas · H5: produtos energizados`
- **Fala:** "Isso se repete nas 50 posições: cada produto ligado, protegido e medido separadamente."

### Cena partida_14: painel pronto (cerca de 8 s)
- **Câmera:** volta à porta do painel de controle, de frente, e faz zoom na IHM.
- **Porta:** fechada.
- **Acende:** a IHM mostra a tela principal. O botão S1 pisca devagar, como convite.
- **Animação:** um pequeno pulso no fio do RS-485 (o ESP32 lendo os medidores).
- **Legenda:** `Pronto: aguardando LIGA`
- **Fala:** "A tela mostra o painel pronto, e o ESP32 já lê os 50 medidores. Falta só habilitar o comando, no botão liga."

---

# 2. LIGA: o selo do KM0

*Começa com o painel pronto e termina com o comando habilitado. 4 cenas, cerca de 35 s.*

### Cena liga_01: apertando o LIGA (cerca de 10 s)
- **Câmera:** zoom próximo no botão S1, na porta, de frente.
- **Porta:** fechada.
- **Acende:** S1 afunda (pressionado). A emergência SE e o S2 dão um pulso de luz, mostrando que a energia passou por eles.
- **Animação:** a energia de 24 V corre de SE para S2, de S2 para S1 e de S1 em direção à placa. A câmera acompanha o fio entrando no painel.
- **Legenda:** `S1 (NA) apertado · SE e S2 (NF) fechados`
- **Fala:** "O operador aperta o botão liga. Os 24 volts passam pela emergência e pelo botão desliga, que estão fechados, e chegam à bobina do contator de comando."

### Cena liga_02: o KM0 fecha (cerca de 6 s)
- **Câmera:** a porta abre e a câmera faz zoom próximo no KM0.
- **Porta:** abre.
- **Acende:** KM0. A armadura desce e o contato auxiliar 13-14 fica destacado.
- **Animação:** a energia chega na bobina A1. Depois um segundo caminho, o do selo, acende do 13 ao 14, em paralelo com o S1.
- **Legenda:** `KM0: contator de comando · 13-14: selo`
- **Fala:** "O contator fecha, e um contato auxiliar dele fica em paralelo com o botão. Esse é o selo."

### Cena liga_03: soltando o botão (cerca de 8 s)
- **Câmera:** tela dividida, ou corte rápido entre a porta (S1 voltando) e a placa (KM0).
- **Porta:** fechada na metade da porta e aberta na metade da placa.
- **Acende:** S1 volta para cima e fica meio aceso. **O KM0 continua aceso.**
- **Animação:** o caminho pelo S1 se apaga e o caminho pelo selo continua brilhando.
- **Legenda:** `S1 solto · KM0 segue ligado pelo selo`
- **Fala:** "O operador solta o botão e o contator continua ligado sozinho, pelo selo. Só o botão desliga ou a emergência desfazem isso."

### Cena liga_04: comando habilitado (cerca de 10 s)
- **Câmera:** zoom próximo nos relés K1 e K2 do módulo. Depois a porta fecha e a câmera mostra a IHM.
- **Porta:** aberta e, no fim, fechada.
- **Acende:** K1 e K2 ficam meio acesos (24 V disponíveis). O limitador pisca. A IHM habilita o botão INICIAR.
- **Animação:** a energia de 24 V corre do KM0 até os contatos de K1, K2 e do limitador.
- **Legenda:** `24 V disponível para KM1 e KM2`
- **Fala:** "Com o comando habilitado, os 24 volts ficam disponíveis para os contatores do compressor e da resistência. A tela agora aceita iniciar o ensaio."

---

# 3. Início do ciclo

*Começa com o comando ligado e termina com o ensaio rodando. 10 cenas, cerca de 1 min 20 s.*

### Cena ciclo_01: INICIAR (cerca de 6 s)
- **Câmera:** zoom na IHM, na porta.
- **Porta:** fechada.
- **Na tela:** o dedo toca INICIAR e aparece o nome da receita.
- **Animação:** o fio serial da IHM ao Arduino brilha.
- **Legenda:** `Receita: ciclo frio-quente (−20 / +60 °C)`
- **Fala:** "O operador escolhe a receita e toca em iniciar. A tela envia o comando ao Arduino."

### Cena ciclo_02: conferindo a segurança (cerca de 9 s)
- **Câmera:** a porta abre e a câmera mostra o Arduino e os módulos DI-1 e DI-2.
- **Porta:** abre.
- **Acende:** as entradas E3, E4, E5, E6 e E9 acendem uma a uma, cada uma com um ✓ verde na tela.
- **Animação:** um brilho em cada fio de entrada, do módulo até o Arduino.
- **Legenda:** `✓ porta (2 canais) · ✓ emergência · ✓ comando · ✓ limitador`
- **Fala:** "Antes de ligar qualquer coisa, o Arduino confere a segurança: porta fechada, emergência solta, comando ligado e limitador normal."

### Cena ciclo_03: ventilador e solenoide (cerca de 9 s)
- **Câmera:** zoom próximo em K4 e K3, no módulo de relés. Depois a câmera vai à câmara: o ventilador, no plenum, e a solenoide, na casa de máquinas.
- **Porta:** aberta. A câmara aparece em corte.
- **Acende:** K4, que acende o ventilador VT-01 (as pás começam a girar). Depois K3, que acende a solenoide SV-01.
- **Animação:** a energia corre de K4 até o ventilador e de K3 até a solenoide. Setas de fluxo de ar aparecem na câmara.
- **Legenda:** `K4 → VT-01 ventilador · K3 → SV-01 solenoide`
- **Fala:** "Tudo certo. Ele liga primeiro o ventilador, para o ar circular, e abre a válvula solenoide, que libera o refrigerante."

### Cena ciclo_04: o compressor parte (cerca de 9 s)
- **Câmera:** K1, depois o pressostato de alta, na casa de máquinas, depois o KM1, na placa, e por último o compressor.
- **Porta:** aberta.
- **Acende:** K1, depois PAP (pulso), depois KM1 (fecha) e depois o compressor UC-01 (vibra levemente).
- **Animação:** a energia de 24 V passa por K1 e pelo PAP até a bobina do KM1. Depois a energia de 220 V passa pelo KM1 até o compressor. A cor da câmara começa a ficar azulada.
- **Legenda:** `K1 → PAP → KM1 → UC-01 compressor`
- **Fala:** "Em seguida pede frio: o contator do compressor fecha, passando antes pelo pressostato de alta, e o compressor parte."

### Cena ciclo_05: a resistência liberada (cerca de 8 s)
- **Câmera:** K2. Depois corte rápido para o limitador, **na porta, visto de fora**. Depois volta ao KM2, na placa.
- **Porta:** fecha rápido para mostrar o limitador e abre de novo.
- **Acende:** K2, depois o limitador (pulso, com o relé dele fechado) e depois o KM2.
- **Animação:** a energia de 24 V passa por K2 e pelo relé do limitador até a bobina do KM2.
- **Legenda:** `K2 → LIM (N1040) → KM2`
- **Fala:** "O contator da resistência também fecha, mas só porque o limitador permite. Essa segurança não depende do Arduino."

### Cena ciclo_06: o SSR (cerca de 10 s)
- **Câmera:** zoom próximo no SSR e no dissipador. Depois a câmera vai à resistência, no plenum.
- **Porta:** aberta.
- **Acende:** o SSR fica meio aceso e mostra `0 %`. A resistência RA-01 continua apagada.
- **Animação:** nenhum pulso no fio do D9. Um medidor de "calor" aparece em 0 %.
- **Legenda:** `SSR-01: dosa o calor (0 % na descida)`
- **Fala:** "Quem dosa o calor é o relé de estado sólido. Na descida para o frio ele fica parado; a resistência só entra para ajustar a temperatura com precisão."

### Cena ciclo_07: o controle lendo a temperatura (cerca de 7 s)
- **Câmera:** o sensor TT-AR, na câmara. Depois a câmera segue o fio até o resistor, na placa, e a entrada A0 do Arduino.
- **Porta:** aberta.
- **Acende:** TT-AR (pulso), depois R-01 e depois o Arduino (a entrada A0 pisca a cada segundo).
- **Animação:** o laço de 4 a 20 mA brilha. Na tela aparece `Ar: 25 °C → alvo −20 °C`.
- **Legenda:** `TT-AR → R-01 (250 Ω) → A0`
- **Fala:** "A cada segundo, o Arduino lê a temperatura do ar e corrige o compressor e a resistência."

### Cena ciclo_08: os 50 medidores (cerca de 9 s)
- **Câmera:** o quadro de medição, com o hub RS-485 e a fileira de medidores.
- **Porta (QM):** aberta.
- **Acende:** os medidores piscam em onda (P-01 a P-50), como se cada um respondesse na sua vez.
- **Animação:** um pulso percorre o barramento RS-485 até o ESP32. Um produto de exemplo fica vermelho na tela com "reprovado", só como ilustração.
- **Legenda:** `ESP32 ↔ 50 medidores (RS-485, a cada 2 s)`
- **Fala:** "Enquanto isso, o ESP32 consulta os 50 medidores. Se o consumo de um produto sair da faixa, no frio ou no calor, ele é reprovado."

### Cena ciclo_09: registro (cerca de 6 s)
- **Câmera:** zoom no ESP32, no cartão SD e no relógio, no painel de controle.
- **Porta:** aberta.
- **Acende:** o cartão SD (LED) e o relógio DS3231.
- **Animação:** um ícone de arquivo é criado com data e hora. Ao lado aparece uma miniatura do dashboard.
- **Legenda:** `Registro: cartão SD + dashboard ao vivo`
- **Fala:** "Tudo fica gravado com data e hora e aparece ao vivo no painel de acompanhamento."

### Cena ciclo_10: ensaio rodando (cerca de 4 s)
- **Câmera:** a porta fecha. Zoom no sinaleiro H2 e depois um plano aberto da câmara funcionando.
- **Porta:** fecha.
- **Acende:** **H2 verde**.
- **Animação:** a cena volta para o simulador em tempo real.
- **Legenda:** `H2: ensaio em andamento`
- **Fala:** "O sinaleiro verde acende: ensaio em andamento."

---

# 4. Emergência

*Começa com o ensaio rodando e termina com tudo parado com segurança. 6 cenas, cerca de 45 s.*

### Cena emergencia_01: o botão (cerca de 6 s)
- **Câmera:** zoom próximo no botão de emergência, na porta.
- **Porta:** fechada.
- **Na tela:** o cogumelo afunda e trava, com um tremor leve.
- **Animação:** os dois contatos NF abrem e ficam destacados em vermelho.
- **Legenda:** `SE: emergência (2 contatos NF)`
- **Fala:** "O operador aperta o botão de emergência. Ele trava apertado e abre os seus dois contatos."

### Cena emergencia_02: o KM0 cai (cerca de 6 s)
- **Câmera:** a porta abre e a câmera faz zoom no KM0.
- **Porta:** abre.
- **Apaga:** o KM0 volta para o estado apagado e a armadura sobe.
- **Animação:** o brilho do caminho de 24 V **se apaga** do SE até o KM0, no sentido contrário ao da energia.
- **Legenda:** `KM0 abre · selo desfeito`
- **Fala:** "O primeiro contato corta a bobina do contator de comando. Ele abre e o selo se desfaz."

### Cena emergencia_03: tudo para (cerca de 10 s)
- **Câmera:** o KM1 e o KM2 na placa. Depois a câmara: o compressor e a resistência.
- **Porta:** aberta.
- **Apaga:** KM1 e KM2, depois o compressor (para de vibrar) e a resistência.
- **Animação:** os fios de força se apagam em cascata. A cor da câmara para de mudar.
- **Legenda:** `KM1 e KM2 abrem: corte por hardware`
- **Fala:** "Sem ele, os contatores do compressor e da resistência perdem a alimentação e abrem na hora. Tudo isso acontece pelos fios, sem depender do Arduino."

### Cena emergencia_04: o Arduino é avisado (cerca de 6 s)
- **Câmera:** o módulo DI-1, com a entrada E5, e o Arduino.
- **Porta:** aberta.
- **Na tela:** a entrada E5 apaga e o Arduino pisca em vermelho.
- **Animação:** o fio do segundo contato apaga.
- **Legenda:** `E5: aviso ao Arduino · ciclo encerrado`
- **Fala:** "O segundo contato apenas avisa o Arduino, que encerra o ciclo e registra o motivo."

### Cena emergencia_05: o alarme (cerca de 4 s)
- **Câmera:** a porta fecha. Plano com o H4 e a IHM.
- **Porta:** fecha.
- **Acende:** **H4 vermelho**. O H2 apaga. A IHM mostra a tela de alarme.
- **Legenda:** `H4: falha / emergência`
- **Fala:** "O sinaleiro vermelho acende e a tela mostra o alarme."

### Cena emergencia_06: como voltar (cerca de 8 s)
- **Câmera:** zoom no botão de emergência.
- **Porta:** fechada.
- **Na tela:** uma seta circular mostra o giro para destravar. Depois o S1 pisca.
- **Legenda:** `Destravar SE → apertar LIGA`
- **Fala:** "Para voltar, é preciso resolver o problema, destravar o botão e apertar liga outra vez. O ensaio nunca volta sozinho."

---

# 5. A energia até um produto

*Roteiro curto, aberto ao clicar num produto. A voz é genérica e o número do produto aparece na legenda. 5 cenas, cerca de 30 s.*

### Cena produto_01: o produto escolhido (cerca de 5 s)
- **Câmera:** zoom no produto clicado, na prateleira dele, com a câmara em corte.
- **Na tela:** o resto da cena fica apagado. Só o produto escolhido fica aceso, com contorno.
- **Legenda:** `DUT-27 · prateleira 3` (exemplo)
- **Fala:** "Vamos seguir a energia até este produto. O caminho é igual para as 50 posições."

### Cena produto_02: a entrada (cerca de 6 s)
- **Câmera:** a placa do painel de controle, do Q0 ao DR.
- **Porta:** aberta.
- **Acende:** Q0, depois QG e depois DR.
- **Animação:** a energia corre pelo caminho.
- **Legenda:** `Q0 → QG → DR`
- **Fala:** "Ela entra pela chave geral, pelo disjuntor geral e pelo DR, como todo o painel."

### Cena produto_03: até a prateleira (cerca de 5 s)
- **Câmera:** QF5 e depois o quadro de medição: o DR-P e o FQ da prateleira.
- **Porta (QM):** aberta.
- **Acende:** QF5, depois DR-P2 e depois FQ-3 (no exemplo).
- **Legenda:** `QF5 → DR-P2 → FQ-3`
- **Fala:** "Segue para o quadro de medição e para o disjuntor da prateleira dele."

### Cena produto_04: disjuntor individual e medidor (cerca de 7 s)
- **Câmera:** zoom **bem próximo** no DP e no P do produto. Depois a câmera vai até a tomada, na câmara.
- **Acende:** DP-27, depois P-27 (o visor mostra os valores) e depois o produto.
- **Legenda:** `DP-27 → P-27 → tomada do DUT-27`
- **Fala:** "Passa pelo disjuntor individual, atravessa o medidor e chega à tomada do produto, dentro da câmara."

### Cena produto_05: o medidor na rede (cerca de 7 s)
- **Câmera:** o medidor, depois o hub RS-485 e depois o ESP32.
- **Animação:** um pulso vai e volta no barramento.
- **Legenda:** `P-27: endereço 27 no RS-485`
- **Fala:** "O medidor tem um endereço próprio na rede. É por ele que o ESP32 sabe quanto este produto consome."

---

## Resumo

| Roteiro | Cenas | Duração aproximada |
|---|---|---|
| 1. Partida | 14 | 2 min |
| 2. LIGA | 4 | 35 s |
| 3. Início do ciclo | 10 | 1 min 20 s |
| 4. Emergência | 6 | 45 s |
| 5. Até um produto | 5 | 30 s |
| **Total** | **39 falas** | **cerca de 5 min** |

## Pontos em aberto para revisar juntos

1. **Cena ciclo_08:** mostrar um produto "reprovado" só como ilustração, ou não mostrar reprovação?
2. **Cena liga_03:** tela dividida (porta e placa ao mesmo tempo) ou dois cortes rápidos?
3. **Cena partida_08:** o passeio pelos sensores da câmara pode ficar longo. Mostrar só 3 ou 4 sensores?
4. **Valores no visor do medidor** (`220 V · 0,4 A · 85 W`): usar os valores reais do simulador para cada tipo de produto?
5. **Texto das falas:** algum trecho soa estranho falado em voz alta?
