# CAMADA 3 · Doc 33 — Componentes Discretos e Módulos de Interface

<!-- RETROFIT-2026-11-07 -->
> ⚠️ **ARQUITETURA SUPERADA EM 07/11/2026.** Um retrofit de custo trocou 8 itens e
> dispensou 4, cortando a lista de R$ 1.227,77 para R$ 398,94. Três mudanças afetam
> a engenharia descrita abaixo: o Peltier passou de **2 pastilhas em 24 V** para
> **1 pastilha em 12 V** (e mudou de barramento), as pontes-H BTS7960 viraram
> **módulos MOSFET**, e a câmara foi redesenhada de **15,0 L** para **8,89 L** com
> isolante de **20 mm por fora** (revisão V13 do CAD). O aquecedor PTC caiu para
> **12 V / 15 W**.
>
> **Onde este documento conflitar, vale o [adendo de retrofit](../ADENDO_RETROFIT_2026-11-07.md).**

> **Este documento responde a uma pergunta específica:** *"se os módulos já vêm com proteção, por que ainda preciso pendurar resistor e capacitor neles?"*
>
> ⚠️ **E ele mudou de nome em 19/08/2026.** Chamava-se "Placa de Interface e Componentes
> Discretos" — mas **não há mais placa**: ela foi eliminada em três etapas, cada uma porque o
> problema que ela resolvia deixou de existir ([§33.4](#334--a-pi-1-deixou-de-existir--e-o-que-ficou-no-lugar-dela)).
> Hoje todo componente discreto do projeto está **em borne ou dentro de módulo**, e nada é soldado
> dentro do painel.
>
> A resposta curta é: **você não está adicionando proteções que faltaram. Você está construindo a interface entre dois equipamentos** — e a interface nunca vem pronta, porque o fabricante não sabe a que você vai ligar o produto dele.
>
> A resposta longa é a §33.1. Depois dela, cada componente aparece com **função, justificativa, ligação perna por perna e ensaio de verificação**.

---

## 33.1 Por que um módulo pronto ainda precisa de componentes externos

### A sua intuição está certa — só está respondendo a outra pergunta

O BTS7960 realmente vem protegido. Ele traz, dentro do silício:

| O módulo **já** protege contra | Como |
|---|---|
| Sobrecorrente na carga | Limitação interna de corrente |
| Curto-circuito na saída | Desligamento por corrente excessiva |
| Superaquecimento | *Shutdown* térmico com histerese |
| Subtensão de alimentação | Bloqueia o acionamento abaixo do mínimo |

Tudo isso é verdade, e é por isso que o módulo é bom. **Mas repare no que essas quatro linhas têm em comum: todas são coisas que acontecem DENTRO do módulo.** O chip consegue se proteger porque consegue medir a si mesmo.

Agora observe o que ele **não tem como saber**:

| O módulo **não pode** saber | Por quê |
|---|---|
| Se o pino `R_EN` está solto ou está sendo comandado em nível baixo | Eletricamente, "solto" e "0 V" chegam parecidos. Ele não tem como distinguir "o controlador mandou desligar" de "o controlador não existe" |
| Quanto ruído o **seu** cabo vai captar entre ele e o **seu** Arduino | O cabo não é dele. O comprimento, o trajeto e a vizinhança são decisões suas |
| Qual tensão o **seu** microcontrolador aceita na entrada analógica | Ele entrega um sinal; quem o lê é problema do projeto |

**Essa é a divisão.** O fabricante entrega um equipamento que se protege. **A ligação entre equipamentos é projeto seu** — e ela tem componentes próprios, que não pertencem a nenhum dos dois lados.

### Os 5 papéis que esses componentes cumprem — nenhum deles é "proteção"

Este é o quadro para gravar. Cada componente discreto do projeto se encaixa em uma destas cinco categorias:

| # | Papel | Componente aqui | O que ele realmente faz |
|---|---|---|---|
| 1 | **Definir estado seguro** | 10 kΩ pull-down no **gatilho** do módulo MOSFET (era no `R_EN`) | Responde à pergunta *"o que vale quando ninguém está comandando?"*. Sem ele, a resposta é "depende" — e "depende" não é resposta aceitável em segurança. **No retrofit virou a única camada de desligamento independente do duty** |
| 2 | ~~**Condicionar sinal**~~ | ~~100 nF nos pinos `IS`~~ ❌ **retirado** | O módulo MOSFET não tem pino `IS`. A medição passou para o **INA219 por I2C**, que não usa entrada analógica |
| 3 | **Fazer parte do protocolo** | 4,7 kΩ do 1-Wire | O barramento 1-Wire é dreno aberto por definição: **o resistor É o barramento**. Sem ele não existe comunicação, nem com fio perfeito |
| 4 | **Adaptar escala de medição** | Divisor 22 kΩ / 4,7 kΩ | Transforma 24 V em 4,2 V para o Arduino conseguir ler. É um **instrumento de medida**, não uma proteção |
| 5 | **Definir ponto de operação** | 220 Ω dos LEDs da maquete | Um LED é um diodo: não tem resistência que limite a própria corrente. Quem escolhe o brilho escolhe o resistor |
| ~~1+5~~ | ~~**Adaptar nível de acionamento**~~ | ~~ULN2803A dos sinaleiros~~ | 🗑️ **Saiu do projeto.** Ele adaptava 5 V do pino a 24 V do sinaleiro — até alguém perguntar por que o sinaleiro não podia ser de 5 V. **Categoria que some quando os dois lados falam a mesma língua** ([§33.8](#338--decisão-revisada--sinaleiros-de-5-v-no-painel-leds-de-5-v-na-maquete)) |

### O paralelo industrial — isso é normal, não é gambiarra

A sensação de "estou sempre tendo que adicionar coisa" some quando você percebe que **um painel industrial de verdade faz exatamente o mesmo**, com equipamentos muito mais caros:

| No painel industrial | Papel | Categoria acima |
|---|---|---|
| **TP / TC** (transformador de potencial e de corrente) | O relé de proteção não lê 13,8 kV direto — o TP reduz para 115 V | 4 — adaptar escala |
| **Resistor de terminação** em rede Profibus / RS-485 | Sem ele o barramento reflete e a comunicação falha | 3 — parte do protocolo |
| **Relé de interposição** entre CLP e contator | A saída do CLP não aciona a bobina direto | 1 e 5 |
| **Snubber RC** no contator | Absorve o transitório do desligamento | 2 — condicionar |
| **Resistor de pré-carga** em barramento CC | Define o comportamento na energização | 1 — estado seguro |

Nenhum desses é "proteção que faltou no equipamento". Todos são **componentes da ligação**. Um CLP Siemens é um equipamento completo e mesmo assim exige TP, TC, terminação e relés de interposição.

> 🎓 **A frase para a defesa:** *"Os componentes discretos do painel não corrigem deficiência dos módulos. Eles definem a interface entre subsistemas — estado seguro, condicionamento de sinal, protocolo de barramento, escala de medição e ponto de operação. É a mesma função que TP, TC, resistor de terminação e relé de interposição cumprem em um painel de média tensão."*

### Por que não deixar nenhum deles solto no fio

Os componentes são necessários. Soldá-los no meio do cabo com fita isolante, não:

| Problema | Consequência |
|---|---|
| A solda no meio do fio é o ponto mecânico mais frágil do chicote | A maquete vai ser transportada. Emenda no ar quebra por fadiga, e o defeito é **intermitente** — o pior tipo de defeito para achar |
| Não dá para medir | No comissionamento você precisa medir cada um. Enterrado em fita isolante, não tem onde encostar a ponta de prova |
| Não dá para trocar | Errar o valor de um resistor é normal. Trocar um componente soldado no meio de um chicote já montado é remontar o chicote |
| Não dá para documentar | Ninguém consegue conferir o que não consegue ver |

**Solução adotada: cada componente vai para um dos dois lugares abaixo — nenhum fica no ar.**

| Onde | Quais | Motivo |
|---|---|---|
| **Placa de Interface (PI-1)** em caixa DIN, ao lado do Arduino | 6 componentes + 1 CI | Todos precisam estar eletricamente junto ao Arduino |
| **Soldado no próprio módulo MOSFET** | 2 resistores de 10 kΩ | Precisam estar no terminal de gatilho do módulo, e a razão é de segurança (§33.4) |
| **Na base de cada poste de iluminação da maquete** | 4 resistores de 220 Ω | Ficam junto do LED que limitam, longe do painel (§33.2) |

---

## 33.2 Componente por componente — função, motivo e ligação perna a perna

> 📌 **Sobre polaridade:** **resistores e capacitores cerâmicos não têm polaridade** — podem ser montados em qualquer sentido. A distinção "perna A / perna B" abaixo serve para dizer **onde cada ponta vai**, não para indicar lado certo. Os únicos componentes com polaridade neste documento são os **LEDs** (perna longa = ânodo = positivo).

---

### C1 e C2 — Capacitor cerâmico 100 nF · filtro dos pinos IS — ❌ **RETIRADOS NO RETROFIT**

> 🔴 **Estes dois capacitores saíram da placa PI-1 em 07/11/2026.** O módulo MOSFET
> que substituiu o BTS7960 **não tem pino `IS`**, então não há sinal analógico de
> corrente para filtrar. A medição de corrente passou para um **INA219 em série no
> ramal de 12 V, lido por I2C** — um barramento digital, que não se filtra com
> capacitor para o A/D.
>
> **Não montar C1 e C2.** Os pinos A0 e A1 do Mega ficaram livres.
>
> ⭐ **O problema que eles resolviam desapareceu junto, e isso é um ganho real:** o
> texto abaixo explica que o sinal do `IS` saía limpo do driver e chegava sujo ao
> Arduino depois de ~30 cm de cabo num painel com drivers chaveando. O INA219
> converte **no ponto de medição** e manda o número por I2C: não existe mais sinal
> analógico de baixo nível atravessando o painel.
>
> ⚠️ **O que entrou no lugar, como cuidado:** o I2C é que agora atravessa o painel,
> e ele também sofre com ruído — só que de outro jeito (falha de comunicação em vez
> de leitura errada). Por isso o firmware trata **INA219 mudo como trip**, em
> `verificarDriverColado()`. Ver [Doc 40 §40.8](../camada_4_programacao/40_firmware_arduino.md).
> Manter o cabo I2C curto, trançado com o 0 V e longe do cabo do Peltier.

📜 **Texto original, mantido como registro do raciocínio:**

| | |
|---|---|
| **Categoria** | 2 — condicionar sinal |
| **Quantidade** | 2 (1 por BTS7960) |
| **Onde fica** | Placa PI-1 |

**O que o pino IS é:** o BTS7960 tem uma saída chamada `R_IS` que entrega uma corrente proporcional à corrente da carga. O Arduino lê isso no conversor A/D e usa para diagnosticar atuador desconectado ou queimado.

**Por que precisa do capacitor:** o sinal sai limpo do BTS. Ele percorre ~30 cm de cabo dentro de um painel onde dois drivers chaveiam corrente, e chega sujo no Arduino. O capacitor forma um filtro passa-baixas com a resistência do próprio cabo e devolve uma tensão estável ao A/D. **Sem ele, a leitura oscila e o firmware dispara alarme de falha com o sistema funcionando perfeitamente.**

**Por que o fabricante não colocou:** ele não sabe se o seu cabo tem 5 cm ou 3 m, nem o que passa do lado. O filtro depende do **seu** cabo.

```
   📜 CIRCUITO RETIRADO — não montar (ver aviso acima)
   BTS #1 R_IS ──────────┬─────────────► Arduino A0
                         │
                       ══╪══  C1 · 100 nF
                         │
                         └─────────────► 0 V (BD-0V)

   ⚠️ O capacitor fica JUNTO AO ARDUINO, não junto ao BTS.
      Se ficar do lado do BTS, ele filtra o ruído do driver
      mas não o que o cabo captou no caminho — que é a maior parte.
```

| Componente | Perna | Vai para |
|---|---|---|
| **C1** (100 nF) | 1 | Nó **A0** — onde o fio vindo do `R_IS` do BTS #1 encontra o fio que vai ao pino A0 |
| | 2 | **0 V** (barramento BD-0V) |
| **C2** (100 nF) | 1 | Nó **A1** — `R_IS` do BTS #2 / pino A1 |
| | 2 | **0 V** (barramento BD-0V) |

**Ensaio:** com o sistema energizado e em repouso, ler A0 e A1 pelo monitor serial. O valor deve ficar estável dentro de ±2 contagens de A/D. Se pular dezenas de contagens, o capacitor está ausente, mal soldado ou do lado errado.

---

### R1 + R2 + C3 — Divisor de tensão 22 kΩ / 4,7 kΩ · realimentação do pino D25

| | |
|---|---|
| **Categoria** | 4 — adaptar escala de medição |
| **Quantidade** | 1 conjunto (2 resistores + 1 capacitor) |
| **Onde fica** | Placa PI-1 |

**O que faz:** informa ao Arduino se a potência de 24 V está realmente presente no BD-POT — ou seja, se o relé KM1 fechou e a emergência está liberada. É como o firmware sabe a diferença entre "eu mandei ligar" e "ligou de verdade".

**Por que precisa:** o pino D25 do Arduino suporta no máximo 5 V. O barramento a medir tem 24 V. **Ligar direto destrói a entrada.** O divisor reduz proporcionalmente:

```
V_D25 = 24 V × 4,7 kΩ / (22 kΩ + 4,7 kΩ) = 24 × 0,176 = 4,22 V   ✅ dentro dos 5 V
```

**A analogia que vale ponto na defesa:** isto é exatamente um **TP — transformador de potencial**. Numa subestação você não liga o voltímetro nos 13,8 kV; liga num TP que reduz para 115 V e mede lá. O divisor resistivo é o TP do Arduino. Mesma função, mesma razão, escala diferente.

> ⚠️ **Este divisor mudou com a adoção do Plano B.** Ele antes lia 12 V com 10 kΩ / 4,7 kΩ. Se você mantiver os valores antigos lendo 24 V, chegam **7,67 V** no pino D25 e a entrada do Arduino é danificada. **Confira os valores antes de soldar.**

```
   BD-POT (+24 V, depois do KM1)
        │
      ┌─┴─┐
      │R1 │  22 kΩ
      └─┬─┘
        ├──────────────────────────► Arduino D25   (4,22 V)
      ┌─┴─┐              │
      │R2 │  4,7 kΩ    ══╪══  C3 · 100 nF
      └─┬─┘              │
        └────────────────┴────────► 0 V
```

| Componente | Perna | Vai para |
|---|---|---|
| **R1** (22 kΩ) | 1 | **+24 V** do bloco **BD-POT** (o barramento comutado pelo KM1) |
| | 2 | Nó **D25** |
| **R2** (4,7 kΩ) | 1 | Nó **D25** |
| | 2 | **0 V** (BD-0V) |
| **C3** (100 nF) | 1 | Nó **D25** |
| | 2 | **0 V** (BD-0V) |
| — | — | Do nó **D25** sai **um** fio para o pino **D25** do Arduino |

**Por que o C3 (novo):** o nó D25 é um ponto de alta impedância (~3,9 kΩ equivalente) dentro de um painel com chaveamento. Sem o capacitor, ruído captado pode fazer o pino oscilar entre HIGH e LOW e o firmware enxergar a potência "piscando". Custa centavos e elimina a classe inteira de problema.

**Ensaio:** com o KM1 fechado, medir o nó D25 contra 0 V. Deve dar **4,2 V ± 0,3 V**. Com a emergência acionada, deve cair para **0 V**.

---

### R3 — Resistor 4,7 kΩ · pull-up do barramento 1-Wire

| | |
|---|---|
| **Categoria** | 3 — parte do protocolo |
| **Quantidade** | 1 |
| **Onde fica** | Placa PI-1 |

**Este é o caso mais claro de todos, e o melhor para entender a lógica inteira.**

O DS18B20 comunica pelo protocolo **1-Wire**, que é **dreno aberto**: o sensor só sabe fazer uma coisa — puxar a linha para 0 V. Ele **não tem** como levar a linha para nível alto. Quem faz isso é o resistor de pull-up.

**Ou seja: sem o resistor, não existe barramento.** Não é que a comunicação fique instável — ela simplesmente não acontece, mesmo com sensor perfeito, cabo perfeito e código perfeito. O resistor não é acessório do sensor: **ele é parte do meio de transmissão**, como o par trançado de uma rede.

**Por que a Maxim não colocou dentro do sensor:** porque o valor correto depende do **comprimento do cabo** e do **número de sensores** no barramento. Cabo curto e um sensor: 4,7 kΩ. Cabo longo ou vários sensores: valor menor. É uma decisão de projeto de rede, e o fabricante deixa nas suas mãos de propósito.

```
                    +5 V (BD-5V)
                       │
                     ┌─┴─┐
                     │R3 │  4,7 kΩ
                     └─┬─┘
   Arduino D2 ─────────┼──────────────► DATA do DS18B20 (na câmara)
                       │
              (o sensor só consegue PUXAR este nó para 0 V;
               quem o traz de volta para 5 V é o R3)
```

| Componente | Perna | Vai para |
|---|---|---|
| **R3** (4,7 kΩ) | 1 | **+5 V** (bloco BD-5V) |
| | 2 | Nó **D2** — onde se encontram o fio do pino D2 do Arduino e o fio **DATA** (amarelo) que vai ao DS18B20 |

**Ensaio:** com o Arduino **desligado** e o sensor conectado, medir a resistência entre D2 e +5 V — deve dar ~4,7 kΩ. Com o sistema ligado e em repouso, medir a tensão em D2: deve estar em ~5 V (linha em repouso alta).

---

### ~~CI1 — ULN2803A~~ · o driver que deixou de ser necessário

> 🗑️ **Ele saiu do projeto em 18/08/2026, e a razão é a melhor possível: o problema que ele
> resolvia deixou de existir.**

O CI estava aqui por **uma** diferença: o pino do Arduino entrega 5 V e o sinaleiro era de 24 V.
Alguém tinha que estar no meio — e o ULN2803A era a escolha certa entre as três possíveis
(transistor discreto, relé ou CI driver).

**A pergunta que mudou o projeto foi de um dos alunos:** *"e se o sinaleiro fosse de 5 V?"*

Aí não há o que adaptar. O pino aciona o sinaleiro direto, e com o CI saem também o soquete
DIP-18, **9 vias de borne** da PI-1, **10 dos 20 jumpers** e **5 fios** do painel. A placa
encolheu de 34 × 29 para 22 × 22 furos e a caixa DIN de 6 módulos virou uma de 4.

| | Antes (sinaleiro 24 V) | Agora (sinaleiro 5 V) |
|---|---|---|
| Peças entre o pino e a lâmpada | ULN2803A + soquete + 2 fios + positivo comum de 24 V | **nada** |
| Vias de borne na PI-1 | 19 | **10** |
| Jumpers na PI-1 | 20 | **10** |
| Caixa DIN | 6 módulos | **4 módulos** |
| Limite a respeitar | 500 mA por canal do CI | ⚠️ **20 mA por pino do Arduino** |

> ⚠️ **O limite mudou de lugar, não sumiu.** Quem sustenta a lâmpada agora é o pino, e o pino do
> Mega entrega 20 mA com folga e 40 mA no limite absoluto. Meça o sinaleiro com fonte de bancada
> antes de ligá-lo (passo A-02): se puxar mais que 20 mA, ele **não** pode ir direto no pino, e o
> ULN2803A volta.

> 🎓 **A lição que vale na defesa:** antes de projetar o adaptador entre dois lados, pergunte se
> os dois lados não podem falar a mesma língua. Metade desta placa existia por uma diferença de
> tensão que era escolha nossa, não imposição de ninguém.

---


### R4 a R7 — Resistor 220 Ω · limitador dos LEDs da maquete

| | |
|---|---|
| **Categoria** | 5 — definir ponto de operação |
| **Quantidade** | 4 (+ 2 reservas) |
| **Onde fica** | ⚠️ **NÃO vai na PI-1** — vão na maquete, dentro da base de cada poste de iluminação |

Os 220 Ω não sumiram do projeto: **mudaram de função**. Eles saíram dos sinaleiros do painel (que agora são de 24 V com driver) e foram para a **iluminação pública da maquete** — os 4 LEDs brancos de 3 mm das luminárias da rua e da guarita, que passaram a ser alimentados em **5 V**.

**Por que precisa:** um LED é um diodo. Acima da tensão de condução ele conduz praticamente sem limite e se destrói. **O LED não tem resistência interna que o limite** — isso não é falha do componente, é a física dele. O resistor define a corrente e, portanto, o brilho:

```
LED branco: Vf ≈ 3,1 V
I = (5 V − 3,1 V) / 220 Ω = 8,6 mA   ✅ brilho adequado para cenografia
```

> 💡 **8,6 mA é de propósito.** Para iluminação de maquete, LED em corrente baixa fica mais realista — um LED em 20 mA "estoura" na foto e ofusca a cena. E consome menos do ramal de comando.

| Componente | Perna | Vai para |
|---|---|---|
| **R4–R7** (220 Ω) | 1 | **+5 V** (vindo do BD-5V, por baixo da base) |
| | 2 | **Ânodo** do LED branco — **perna LONGA** |
| — | — | **Cátodo** (perna curta) → **0 V** |

⚠️ **Único componente polarizado do conjunto.** LED invertido não queima, simplesmente não acende — se um não acender no teste, inverta antes de suspeitar do resistor.

⚠️ **Estes resistores também não podem ficar no ar.** Monte cada um **dentro da base do poste de iluminação**, com termorretrátil, ou em uma mini placa ilhada escondida sob a base da maquete, junto com os outros três.

---

### R8 e R9 — Resistor 10 kΩ · pull-down — ✅ **CONTINUAM, agora no pino de GATILHO**

> 🔄 **Retrofit de 07/11/2026:** o módulo MOSFET não tem `R_EN`. Mas tem um **pino de
> gatilho**, e o raciocínio abaixo se aplica a ele **sem uma única alteração de
> lógica**: um pino de controle flutuante é indeterminado, e indeterminado não é
> estado seguro. Onde o texto diz `R_EN`, leia **gatilho**; onde diz BTS #1 e BTS #2,
> leia **MOS1 e MOS2**.
>
> ⚠️ **Mas agora este resistor é MAIS importante do que era, não menos.** Antes havia
> duas camadas de software independentes para desligar: zerar o duty **e** baixar o
> `R_EN`. O módulo MOSFET tem só o duty. O pull-down passou a ser a **única** garantia
> de "Arduino resetado ou cabo solto = carga desligada".
>
> 🔧 **Verificação que passou a ser obrigatória, não recomendada:** medir com
> ohmímetro, entre o pino de gatilho e o 0 V do módulo, **antes de ligar a carga**.
> Alguns módulos de gatilho vêm com pull-down interno (bom), outros com **pull-up**
> (inaceitável: o reset do Arduino **ligaria** a carga). Se houver pull-up, o módulo
> não serve como está.

📜 **Texto original, válido palavra por palavra trocando `R_EN` por gatilho:**

| | |
|---|---|
| **Categoria** | 1 — definir estado seguro |
| **Quantidade** | 2 (1 por módulo MOSFET) |
| **Onde fica** | ⚠️ **NÃO vai na placa** — vai soldado no próprio módulo MOSFET, no pino de gatilho (§33.4) |

**É o componente mais importante deste documento.** Vale entender bem, porque é o que responde à sua pergunta original com mais precisão.

**O problema que ele resolve:** o pino `R_EN` do BTS7960 é a habilitação do driver. Nível alto = driver ligado. Nível baixo = desligado. Agora considere os momentos em que **o Arduino não está comandando esse pino**:

| Momento | Estado do pino D4 do Arduino | O que o `R_EN` "vê" |
|---|---|---|
| Fonte ligada, Arduino ainda dando boot (~2 s) | Entrada de alta impedância | **Indefinido** |
| Arduino travou e o watchdog resetou | Entrada de alta impedância | **Indefinido** |
| Fio Arduino → BTS rompeu ou soltou do borne | Desconectado | **Indefinido** |
| Alguém está com o Arduino fora do painel para gravar | Desconectado | **Indefinido** |

"Indefinido" significa que o pino flutua e assume o nível que o ruído ambiente determinar. **Em um painel com dois drivers chaveando, esse ruído existe.** O resistor de 10 kΩ elimina a dúvida: sem ninguém comandando, o pino é firmemente puxado para 0 V e **o driver fica desligado**.

**Por que o módulo não resolve isso sozinho:** porque, do ponto de vista do BTS7960, **não há falha nenhuma acontecendo**. As proteções dele disparam com sobrecorrente, curto ou calor. Um pino de habilitação flutuando não é nenhuma dessas coisas — o chip só vê um nível lógico e obedece. **Nenhuma proteção interna cobre "o meu controlador sumiu", porque o chip não tem como saber que sumiu.**

> 🔑 **É esta a diferença que responde à sua pergunta:** proteção interna cuida do que acontece **dentro** do equipamento. Estado seguro na ausência de comando é uma decisão de **sistema** — e sistema é você.

> 📌 **E se o chip tiver um pull-down interno fraco?** Mesmo que tenha, **não se baseia uma função de segurança em um pull-down interno fraco e não especificado no anúncio do módulo.** O resistor externo de 10 kΩ é determinístico, custa centavos e — o mais importante — **é mensurável com multímetro no comissionamento**. Segurança que não se consegue medir não é segurança, é esperança.

```
   Arduino D5 ──────────────┬──────────► MOS1  GATILHO   (era D4 -> R_EN)
                            │
                          ┌─┴─┐
                          │R8 │  10 kΩ
                          └─┬─┘
                            │
                            └──────────► 0 V do MOS1

   ⚠️ O resistor fica NO MÓDULO MOSFET, não na placa nem no meio do cabo.
      Assim, um rompimento em QUALQUER ponto do cabo ainda deixa
      o R_EN preso em 0 V — o driver desliga.
      Se o resistor ficasse na placa e o trecho placa→BTS rompesse,
      o R_EN voltaria a flutuar. O componente perderia a função
      exatamente na falha que ele existe para cobrir.
```

| Componente | Perna | Vai para |
|---|---|---|
| **R8** (10 kΩ) | 1 | Pino **`R_EN`** do **BTS #1** — que está ligado ao **`L_EN`** do mesmo módulo, então um resistor cobre os dois ([Doc 32 §32.3](32_sinais_e_sensores.md)) |
| | 2 | Pino **`GND`** do **mesmo** módulo BTS #1 |
| **R9** (10 kΩ) | 1 | Pino **`R_EN`** do **BTS #2** |
| | 2 | Pino **`GND`** do **mesmo** módulo BTS #2 |

**Ensaio (obrigatório, e antes de instalar as Peltier):**
1. Desligue o Arduino ou desconecte o fio D4.
2. Meça a resistência entre `R_EN` e `GND` do módulo: deve dar **~10 kΩ**.
3. Energize o painel com a saída dos BTS **desconectada** e meça a tensão em `R_EN`: deve ser **~0 V** em todo o boot.

---

### 🔧 O veto da potência NÃO mora nesta placa — e a história vale a leitura

Chegou a ser projetado aqui: um **MOSFET 2N7000** com resistor e diodo, dando ao firmware o poder de cortar os 24 V. Fazia sentido — é a placa que existe justamente para que nenhum componente fique pendurado no fio (§33.1).

**O `npm run valida` reprovou:**

```
  X C10 chega em PI1.J2-9 (borda baixo) usando a CH-topo — esse borne alcança CH-3x2
```

A PI-1 está no trilho 3 e o KM1 no trilho 1. Com o MOSFET na placa, o **circuito da bobina** teria de subir três trilhos e voltar — dois fios de bobina atravessando o painel, um deles pela canaleta de **sinal**, colado ao `IS` analógico e ao 1-Wire. É o contrário da regra de [§31.4](31_comando_e_protecoes.md), que foi quem decidiu em que trilho os relés moram.

✅ **A função virou o `KA1`**, um **módulo de relé de 1 canal, 5 V**, pronto, numa caixa DIN de 6 módulos no **trilho 2** (ela abriga também o KA2 e o KA3) — onde a canaleta de baixo (CH-2x1) já é de potência e serve o trilho 1 diretamente. Circuito completo em [Doc 31 §31.13](31_comando_e_protecoes.md).

> 🎓 **Duas lições que valem a defesa.** A primeira: **componente de ancoragem é de proximidade** — é a mesma razão pela qual os pull-downs de 10 kΩ do `R_EN` são soldados nos próprios BTS7960, logo acima. A segunda: um script de validação escrito por você mesmo reprovando uma decisão sua é o argumento mais forte que existe a favor de ter escrito o script.

---

## 33.3 ~~Uma placa de 9 × 15 cm vira as duas placas~~ — não vira mais nenhuma

> 🗑️ **Esta seção ensinava a cortar a placa ilhada em duas.** Não há mais placa: o divisor e o
> pull-up viraram módulos comprados com borne, e os dois capacitores que sobraram entram
> parafusados ([§33.4](#334--a-pi-1-deixou-de-existir--e-o-que-ficou-no-lugar-dela)).

**O que sobrou de útil daqui:** uma placa ilhada pequena ainda serve para o corpo da **placa
simuladora de DUT** (~30 × 40 mm), e o jeito de cortar continua o mesmo:

1. Risque com **estilete apoiado numa régua de metal**, na linha **entre** furos, nunca em cima deles
2. Risque dos **dois lados**, 3 ou 4 passadas em cada
3. Quebre apoiando na **quina da bancada**, com a linha do risco na borda
4. Passe uma lixa fina na aresta

⚠️ **E o passo do borne continua valendo para os módulos:** o que se parafusa nos bornes de trilho
é fio de 0,25 a 0,5 mm² e perna de componente — use bornes de **2,5 mm²**, porque em dois deles
entram três condutores de uma vez.

## 33.4 ⭐ A PI-1 deixou de existir — e o que ficou no lugar dela

> 📌 **Decisão de 19/08/2026.** A placa que este documento ensinava a montar **não existe mais**.
> Ela chegou ao fim de um caminho de três passos, e cada passo tirou uma peça pela mesma razão:
> **o problema que a peça resolvia deixou de existir.**

| Quando | O que saiu | Por quê |
|---|---|---|
| 18/08 | ULN2803A + soquete + 9 vias de borne | o sinaleiro virou de 5 V, e o pino aciona direto |
| 19/08 | (a PI-2 inteira) | a detecção de falha virou um bit, sem medição |
| 19/08 | R1 + R2 + C3, e o R3 | viraram **módulos comprados com borne de parafuso** |

**Sobraram dois capacitores.** E dois capacitores não justificam uma placa: eles entram
**parafusados num borne**, exatamente como o D1 entra na bobina do KM1.

### O que existe hoje no lugar

| Era | Virou | O que muda na montagem |
|---|---|---|
| `R1` 22 kΩ + `R2` 4,7 kΩ + `C3` | **SV-1** — módulo sensor de tensão 0–25 V | borne de parafuso na entrada; **divide por 5**, e não por 5,68 |
| `R3` 4,7 kΩ | **AD-1** — adaptador do DS18B20 | o pull-up vem dentro; a sonda vira três bornes |
| `C1`, `C2` 100 nF | ⭐ **os bornes `A0`, `A1` e `GND2` do próprio Mega** | a perna entra no parafuso; `A0` e `GND2` são **vizinhos** ([§33.10](#3310--o-bs-1-também-deixou-de-existir--o-filtro-foi-morar-no-arduino)) |

> 🗑️ **O BS-1 também saiu.** Os capacitores chegaram a morar num bloco de bornes só deles, mas
> ali as duas pernas caíam em bornes diferentes, a 30 mm um do outro — pendurado no ar. Hoje
> eles estão nos bornes do adaptador do Mega. A história inteira, com os números, está em
> [§33.10](#3310--o-bs-1-também-deixou-de-existir--o-filtro-foi-morar-no-arduino).

⚠️ **Os dois números que mudaram, e que o guia manda medir antes de ligar:**

- **A saída do SV-1 dá ~4,8 V com 24 V na entrada** (o divisor soldado dava 4,22 V). Para o `D25`,
  que é entrada **digital**, sobra folga. Para uma entrada analógica, e com a fonte acima de 25 V,
  não sobraria — daí o passo **B-01** mandar medir.
- **O pull-up do AD-1 tem que existir de verdade.** Há adaptadores anunciados "com pull-up" que
  vêm sem o resistor. Ohmímetro entre `DAT` e `VCC`: **~4,7 kΩ**. Sem ele o DS18B20 fica mudo, com
  sonda boa, fio bom e código bom — passo **B-02**.

### O que a troca custou, e por que valeu

**Custou três fios.** Ligações que eram trilha de cobre dentro da placa viraram fio no painel: a
referência do divisor, o 0 V da saída dele e o 0 V do adaptador. E custou espaço na barra de 0 V —
cada módulo trouxe o seu retorno, a barra passou de 28 pontos e teve de virar **dois blocos
ligados por ponte de 4 mm²** ([Doc 20 §20.3](../camada_2_painel/20_painel_projeto_e_layout.md)).

**Valeu porque acabou a solda no painel.** Todo componente discreto do projeto agora está em
borne ou dentro de módulo: dá para medir, trocar e conferir sem ferro de solda — que era o pedido
de quem vai montar, e que este documento inteiro passou a atender.

> 🎓 **A frase para a defesa:** *"A placa de interface foi eliminada em três etapas, e nenhuma
> delas foi por otimização: em cada uma, a razão de existir do componente desapareceu. Primeiro o
> sinaleiro passou a 5 V e o driver perdeu função; depois a detecção de falha virou digital e a
> medição inteira saiu; por fim o divisor e o pull-up viraram módulos com borne. O que sobrou —
> dois capacitores — não justifica uma placa."*


## 33.5 ~~A Placa de Interface PI-2~~ — a placa que deixou de existir

> 🗑️ **A PI-2 saiu do projeto em 19/08/2026**, e pelo mesmo motivo do ULN2803A: o problema que ela
> resolvia deixou de existir.

Ela abrigava três peças — dois shunts de 47 Ω, um multiplexador CD74HC4067 e um INA219 de
referência — e todas as três serviam para **medir** a corrente de cada posição de ensaio, para o
firmware depois comparar com zero.

A pergunta do ensaio, porém, sempre foi de um bit: *a posição ainda funciona?* Com um sensor de
corrente de **saída digital**, a resposta vem pronta num fio, e o pino do Arduino a lê direto
([Doc 13 §13.4](../camada_1_maquete/13_posicoes_de_ensaio.md)).

| | Com a PI-2 | Com o sensor digital |
|---|---|---|
| Peças | 2 shunts 1 % · mux 16 canais · INA219 · placa · caixa DIN | **1 módulo** |
| Pinos do Mega | 4 de seleção + 1 analógico + I²C | **1 digital** |
| Fios no painel | 6 | **1** |
| O que o firmware faz | escolhe canal, lê A/D, converte, compara | `digitalRead()` |

> 🎓 **É a segunda vez neste documento que um circuito inteiro desaparece por causa de uma
> pergunta.** No caso do ULN2803A foi *"e se o sinaleiro fosse de 5 V?"*; aqui foi *"para que medir,
> se a resposta é sim ou não?"*. Nos dois casos, a peça não foi otimizada — ela perdeu a função.


## 33.6 Os 10 kΩ integrados ao BTS7960

Os dois pull-downs **não vão na placa PI-1**, pelo motivo explicado na §33.2: precisam estar no terminal do driver para cobrir também o rompimento do cabo.

**Procedimento:**

1. Com o módulo BTS7960 **fora do painel** e desenergizado, identifique no barra de pinos os terminais `R_EN` e `GND`.
2. Corte as pernas de um resistor de 10 kΩ deixando ~8 mm de cada lado.
3. Solde-o **pelo lado de baixo da placa do módulo**, ligando o pad de `R_EN` ao pad de `GND`. Pernas curtas e rentes.
4. Cubra com termorretrátil de Ø 2 mm ou uma gota de verniz.
5. **Meça:** entre `R_EN` e `GND` deve dar ~10 kΩ.
6. Repita no segundo módulo.
7. **Anote no diagrama e fotografe.** Um resistor invisível por baixo do módulo é uma armadilha para quem for dar manutenção depois — a foto no relatório resolve.

> 🔧 **Se você não quiser soldar no módulo:** monte o resistor dentro de um alojamento Dupont de 2 vias e encaixe-o direto no barra de pinos do BTS, entre `R_EN` e um `GND` adjacente. Funciona igual e é reversível. É um pouco menos robusto contra vibração — se optar por essa via, dê um ponto de cola quente no conector.

---

## 33.7 Componentes que NÃO precisam existir no painel

| Componente | Quantidade na BOM | Destino |
|---|---:|---|
| ~~Diodo 1N4007~~ | ~~4~~ | ⚠️ **CORRIGIDO — os diodos FICAM no projeto.** Esta linha supunha que o relé da cadeia já trouxesse o roda-livre embutido. Quem traz são os **módulos de 5 V do KA1/KA2**; o KM1 é um relé de 8 pinos em base PTF08A, e a base não tem componente nenhum. Monte o **`D1`** na bobina do KM1 e o **`D2`** nas ventoinhas do radiador — ver [Doc 31 §31.9](31_comando_e_protecoes.md) e o cadastro `painel_interativo/src/data/discretos.js`. Sobram 2 diodos de reserva |
| ~~Diodo Zener 5V6 / 13 V / 15 V~~ | ~~6~~ | Remoção decidida na revisão intermediária com LM2596; T2/T3 atuais ainda não têm modelos aprovados. Confirmar as proteções exigidas após consultar as fichas escolhidas. Ver [Doc 02 §2.6](../camada_0_fundamentos/02_arquitetura_de_energia.md) |

> 💡 **Nota de revisão:** a retirada dos Zener foi baseada em uma proposta anterior
> de conversores. Não presumir que os T2/T3 atualmente propostos tenham as mesmas
> proteções; verificar corrente-limite, curto-circuito, temperatura e sobretensão
> nas fichas técnicas antes de concluir o projeto.

**Componentes discretos da maquete (fora do painel):** os 6 resistores de 2,2 kΩ dos LEDs da iluminação pública ([Doc 03 · M.4](../camada_0_fundamentos/03_lista_materiais.md)) seguem a mesma regra — **não podem ficar no ar**. Monte cada um dentro da base do poste de iluminação, com termorretrátil, ou numa mini placa ilhada escondida sob a base da maquete.

---

## 33.8 ✅ Decisão revisada — sinaleiros de 5 V no painel, LEDs de 5 V na maquete

**A versão anterior desta seção defendia sinaleiro de 24 V no painel**, com o argumento de que o
sinaleiro industrial de 22 mm é o que a banca reconhece, e que um LED de 5 mm espetado na porta
entrega a mensagem de "protótipo escolar".

**O argumento continua certo — e a solução ficou melhor:** existe sinaleiro 22 mm de 5 V. O corpo
metálico, o anel de 22 mm e o difusor são os mesmos; muda a tensão. Então dá para ter o
componente industrial **e** eliminar todo o circuito de adaptação.

| | Painel — sinaleiros 22 mm | Maquete — iluminação pública |
|---|---|---|
| Tensão | ⭐ **5 V** | 5 V |
| Quantidade | 4 (RUN, COOL, HEAT, FALHA) | 4 (3 da rua + 1 na guarita) |
| Acionamento | ⭐ **pino do Arduino, direto** (D9 a D12) | direto do BD-5V, sempre aceso |
| Limitação de corrente | interna ao sinaleiro | resistor de 220 Ω por LED |
| Alimentação | **BD-5V**, pelo próprio pino | **BD-5V** (ramal RM2) |
| Componentes no meio | ⭐ **nenhum** | R4–R7, na base de cada poste |

**O que essa decisão levou junto:**

- o **ULN2803A** e o soquete DIP-18 (§33.2);
- **9 vias de borne** da PI-1 — as 4 de comando, o 24 V permanente e as 4 de retorno;
- **10 jumpers** e o quarto circuito inteiro da placa;
- **5 fios** do painel: o positivo comum de 24 V, as três pontes entre sinaleiros e o COM do CI;
- **duas saídas do BD-24V**, que ficaram livres.

### ⚠️ O que passou a ser responsabilidade do pino

| Antes | Agora |
|---|---|
| O pino comandava; quem sustentava a lâmpada era o CI | **O pino sustenta a lâmpada** |
| Limite: 500 mA por canal do ULN | **Limite: 20 mA por pino** (40 mA absoluto) |
| Um curto no sinaleiro queimava o CI (R$ 3) | **Um curto no sinaleiro queima o pino do Mega** |

Por isso o passo **A-02** do guia manda medir a corrente do sinaleiro com fonte de bancada antes
de qualquer ligação, e por isso o retorno dos quatro vai para o **GND do próprio Mega**, e não
para o barramento: a corrente que sai do pino tem que voltar pela referência dele, ou ela desloca
a referência das medições analógicas do A0 e do A1 a cada lâmpada que acende.

### E o vermelho de FALHA na emergência?

Continua aceso — e agora por um motivo mais direto do que antes. Ele não depende de um barramento
permanente: depende do **Arduino estar vivo**, e o Arduino é alimentado pelo BD-5V, que não cai
com o cogumelo. Quem segura o pino em nível alto é o firmware, que continua rodando.

| Situação | Vermelho |
|---|---|
| Operando normal | apagado |
| Emergência socada | **aceso**, e apaga sozinho quando o cogumelo é destravado |
| Falha (sensor, potência, dissipador) | **aceso e fica** |
| Defeito corrigido, sem reconhecer | continua aceso |
| STOP segurado por 2 s | apaga — é o reconhecimento do alarme |


## 33.9 Checklist de aceitação do Doc 33

### Placa PI-1
- [ ] Placa de **22 × 22 furos** montada com os **6 componentes discretos** e os 2 bornes — **não há CI**
- [ ] Bornes identificados com etiqueta e anilhas nos cabos
- [ ] Continuidade conferida via por via, com o multímetro, antes de encaixar a placa
- [ ] Verniz de proteção aplicado no lado da solda
- [ ] Caixa DIN de **4 módulos** encaixada no trilho 3, ao lado do Arduino

### Sinaleiros do painel
- [ ] 4 sinaleiros **22 mm de 5 V** montados na porta
- [ ] ⚠️ **Corrente de cada um medida com fonte de bancada: ≤ 20 mA.** Acima disso não pode ir direto no pino
- [ ] Terminal **+** de cada um ligado ao seu pino: H1→D9, H2→D10, H3→D11, H4→D12
- [ ] Terminais **−** em ponte entre os quatro, com **um** retorno até o **GND2 do Mega** (não ao BD-0V)
- [ ] Teste: forçar cada saída em HIGH → sinaleiro acende
- [ ] ⭐ **Teste da emergência:** com o cogumelo acionado, **o sinaleiro vermelho continua aceso** — quem o segura é o Arduino, que vive no BD-5V permanente

### Nos BTS7960
- [ ] **10 kΩ soldado nos dois**, medindo ~10 kΩ entre `R_EN` e `GND`
- [ ] Com o Arduino desligado e o painel energizado, `R_EN` dos dois medindo **~0 V**
- [ ] Foto dos resistores soldados anexada ao relatório

### Demais verificações
- [ ] Divisor lendo **4,2 V ± 0,3 V** em D25 com o KM1 fechado, e **0 V** com a emergência acionada
- [ ] Pull-up do 1-Wire medindo ~4,7 kΩ entre D2 e +5 V
- [ ] **4× 220 Ω montados na base dos postes de iluminação da maquete**, com termorretrátil
- [ ] **Nenhum componente solto ou soldado no meio de cabo em todo o projeto**
- [ ] **`D1` montado nos bornes `A1`/`A2` do KM1** — ou o teste de diodo provando que o relé já tem o interno — e **`D2` montado junto às ventoinhas do radiador**, catodo no `+12 V`. Os outros 2 diodos ficam de reserva


---

## 33.10 ⭐ O BS-1 também deixou de existir — o filtro foi morar no Arduino

> 🎯 **A pergunta que derrubou o BS-1 foi de montagem, não de eletricidade:** *"se é um borne de entrada e saída no trilho DIN, o capacitor fica pendurado embaixo, e a outra ponta não chega no outro borne."*
>
> Está certíssimo. E o número prova.

### O que estava errado

O `C1` liga o nó `A0` ao `0 V`. No BS-1 esses eram **bornes diferentes**, e o modelo do painel os punha em **bordas opostas** de um bloco de 30 mm:

| | Distância que a perna teria de vencer |
|---|---|
| `A0` → `0V` no BS-1 | **~30 mm**, contornando o corpo do borne |
| Perna de um cerâmico 100 nF | passo de **2,54 ou 5,08 mm** |

O capacitor ficaria **esticado no ar entre dois bornes**, apoiado só pelo aperto de duas pernas rígidas de 0,5 mm. Vibração, transporte, um esbarrão — e ele solta ou encosta onde não deve. **Componente pendurado no ar é defeito esperando data.**

### O que ficou no lugar

Nada. O filtro foi para os **bornes do próprio Arduino**, e a razão é a ordem dos pinos do Mega:

```
   ADAPTADOR DIN — borda de BAIXO

   ... A2   A1   A0   GND2   IOREF   AREF ...
             │    │    │
             │    └─C1─┘     ⭐ VIZINHOS · ~3,9 mm
             └────C2─────┘      dois bornes  · ~7,8 mm
```

⭐ **`A0` e `GND2` são bornes vizinhos.** O passo do adaptador (~3,9 mm) é praticamente o passo de perna de um capacitor cerâmico: ele entra **sem dobrar e sem esticar**. O `C2` alcança o mesmo `GND2` de dois bornes de distância.

### E isso é eletricamente MELHOR, não só mais firme

| | Com o BS-1 | **Nos bornes do Mega** |
|---|---|---|
| Onde o capacitor referencia o 0 V | num borne no trilho, ligado ao BD-0V por ~30 cm de fio | ⭐ no **`GND2` do próprio Arduino** |
| O que o A/D usa como referência | o `GND` do Arduino | **o mesmo `GND2`** |
| Entre os dois | fio, com a indutância dele | **nada** |

**Um filtro de entrada analógica tem de referenciar o mesmo terra que o conversor usa para medir.** Com o capacitor lá no trilho, entre ele e o A/D havia um fio — e fio, em alta frequência, é indutor. O ruído que o capacitor desviava voltava em parte pela malha que sobrava.

### O que sumiu da lista e do painel

| Sai | Quanto |
|---|---|
| O **BS-1** | 3 bornes de passagem (dos 6 comprados, sobram reservas) |
| Fios **S5** e **S6** | os saltos BS-1 → Mega |
| Fio **D20** | o 0 V do BS-1 até o BD-0V · `Z6`, que ficou livre |
| Espaço no trilho 3 | **24 mm** |

E os fios `S9`/`S10` (o `IS` bruto de cada BTS) **encurtaram**: iam até a canaleta de topo para alcançar o bloco de bornes; agora morrem no `A0`, que fica na borda de baixo do adaptador — a mesma canaleta `CH-3x2` por onde eles já saíam do BTS. **Um trecho a menos no fio mais sensível do painel.**

### ⚠️ E isto tornou o adaptador DIN do Mega OBRIGATÓRIO

Era listado como opcional — *"conforto de montagem, não requisito"* — embora o modelo do painel já o assumisse (82 bornes de parafuso, 134 × 96 mm). **A contradição acabou:** sem o adaptador, os pinos do Mega são headers fêmea, não há parafuso onde prender a perna do capacitor, e o BS-1 (ou uma placa) voltaria a ser necessário.

> 🎓 **Na defesa, esta é a decisão inteira em três frases:** *o capacitor de filtro tem de ficar junto do conversor A/D e referenciado no terra dele. No adaptador do Mega, o `A0` é vizinho do `GND2` — então o componente entra nos dois bornes sem esticar perna, e o retorno não atravessa fio nenhum. O bloco de bornes que existia só para segurá-lo deixou de ter função.*

> 📐 **O desenho está no aplicativo:** clique no **MEGA** → *Ver como é o borne e o que entra em cada parafuso*. Ele mostra a régua de bornes, o corte de um borne por dentro (a barra de latão), quem entra em cada parafuso e o que medir — com a tabela de condutores **gerada da fiação**.

---

📄 **Anterior:** [Doc 32 — Sinais e Sensores](32_sinais_e_sensores.md) · **Próximo:** [Doc 40 — Firmware Arduino](../camada_4_programacao/40_firmware_arduino.md)
🖼️ **Desenhos relacionados:** [Layout do painel](../desenhos/04_painel_layout.svg) · [Diagrama de comando](../desenhos/06_diagrama_comando.svg)
