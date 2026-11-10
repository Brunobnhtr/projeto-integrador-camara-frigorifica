# CAMADA 3 · Doc 30 — Força e Distribuição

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

> Toda a fiação de energia: do plugue de 127 V até os blocos de distribuição de **24 V, 12 V, 5 V e 0 V** dentro do painel. Feito **por trechos**, energizando e medindo cada um antes de seguir.
>
> 🔄 **SUPERADO PELO RETROFIT DE 07/11/2026.** A arquitetura "Potência em 24 V"
> valia enquanto a carga térmica era 24 V (duas pastilhas em série e PTC de 24 V).
> Com **uma** pastilha, a carga térmica é de **12 V** e fica **atrás do T3**: o
> poste P1 volta a terminar em conversor e o F4 volta a existir, agora como fusível
> do ramal de 12 V (10 A). As pontes-H BTS7960 saíram do projeto, substituídas por
> **módulos MOSFET** (MOS1 e MOS2). Ver [Doc 02](../camada_0_fundamentos/02_arquitetura_de_energia.md)
> e o [adendo de retrofit](../ADENDO_RETROFIT_2026-11-07.md).

> ⛔ **A nova alimentação do PTC ainda não está liberada para montagem.** Este documento
> contém trechos de cabeamento e cálculos da arquitetura anterior (PTC 24 V/80 W,
> LM2596 e F3 2 A); eles não são instruções vigentes. **A especificação vigente é
> T2 24→5,0 V/5 A, T3 24→12 V/10 A e PTC 12 V/15 W**, com a pastilha Peltier no
> mesmo ramal de 12 V.
> Nenhum modelo ou ficha técnica foi aprovado. Não aplicar as bitolas, fusíveis,
> proteções ou ajuste de tensão legados. Confirmar a entrada máxima/transientes do
> T2 e dimensionar o corte DC, F3, condutores e conectores antes de emitir uma
> instrução de ligação.
>
> ✅ **Pré-requisito:** Camadas 1 e 2 concluídas (maquete pronta, painel montado mecanicamente).
> 🖼️ **Desenho:** [Diagrama unifilar](../desenhos/05_diagrama_unifilar.svg)

---

## 🔴 Orçamento de potência da V8 — os números que mudaram

> Refeito a partir de `analise_termica_tec.py` e `cad_corte/parametros_v8.py`.
> Substitui todos os números de potência das seções abaixo. **Não some correntes
> de tensões diferentes**: o orçamento é por barramento.

### Peltier — o número que mudou outra vez, agora com UMA pastilha

> 🔄 **Reescrito no retrofit de 07/11/2026.** Este bloco já tinha sido corrigido
> uma vez (quando as pastilhas saíram do ramal de 12 V para a série em 24 V). O
> retrofit inverteu a conclusão: com **uma** pastilha, a carga térmica **volta para
> o ramal de 12 V** — não porque o orçamento estava errado, mas porque uma
> TEC1-12706 é um componente de 12 V. Duas em série somavam 24 V; uma, não.
>
> Todos os números abaixo saem de `dimensionamento_eletrico_retrofit.py`, que
> resolve a corrente da pastilha no modelo térmico (`termica_v13.py`) em vez de
> estimá-la.

A pastilha única, a 12 V, na câmara V13 (260 × 180 × 190 mm, isolante de 20 mm):

| Condição | Corrente | Potência elétrica | Tc | Th |
|---|---|---|---|---|
| **Arranque** (câmara ainda a 25 °C) | **5,74 A** | 68,9 W | — | — |
| Regime (equilíbrio a −10,8 °C) | 4,84 A | 58,1 W | −12,7 °C | 32,7 °C |
| Regime a 30 °C de ambiente | 4,82 A | 57,8 W | −8,7 °C | 37,7 °C |

> ⚠️ **Dimensione pelo ARRANQUE, não pelo regime.** Com a câmara na temperatura
> ambiente o lado frio não tem carga, o ΔT da pastilha é zero e a corrente é a
> máxima do ciclo: **5,74 A**. Quem dimensionar fusível e cabo pelos 4,84 A de
> regime vai ter o fusível abrindo justamente no momento em que o ensaio começa.

Calor a rejeitar no lado quente: **76 W a 33 °C** — contra 184 W a 43 °C do
conjunto duplo. É essa queda que permite usar **dissipador e ventoinha de cooler
de PC reaproveitado** em vez de radiador duplo de catálogo.

### Orçamento por barramento — retrofit

**Ramal de 12 V, modo FRIO (pior caso):**

| Carga | Contínua | Pico |
|---|---|---|
| Pastilha Peltier TEC1-12706 (MOS1) | 4,84 A | **5,74 A** |
| Ventoinha do dissipador quente | 0,20 A | 0,30 A |
| 2× ventoinha dos dutos 40 mm | 0,30 A | 0,45 A |
| 8 posições de ensaio (LED + 1 kΩ) | 0,08 A | 0,08 A |
| **Total do ramal de 12 V** | **5,42 A** | **6,57 A** |

**Ramal de 12 V, modo QUENTE:** o PTC de 12 V / 15 W (**1,25 A**) substitui a
pastilha — o controle é bivalente, refrigera **ou** aquece, nunca os dois. O total
cai para 1,83 A. **O dimensionamento segue o modo frio**, que é o maior.

**Ramal de 5 V:** 0,83 A contínuos, 1,22 A de pico (Mega, ESP32, OLED 0,96",
módulo de 8 relés, MAX485 + RTC + conversor de nível).

**Barramento de 24 V, na saída da fonte:**

| Carga | Corrente |
|---|---|
| T3 (24→12 V) refletido, no pico do ramal de 12 V | 3,73 A |
| T2 (24→5 V) refletido, no pico do ramal de 5 V | 0,29 A |
| N4AIC24 (alimentação permanente) | 0,05 A |
| Bobina do KM1 | 0,03 A |
| 4 sinaleiros LED 22 mm 24 V | 0,08 A |
| **Total** | **4,18 A** |

A fonte de 24 V / 10 A atende com **58 % de folga**. Rendimento de conversor
adotado: 0,88 (hipótese de catálogo, a confirmar).

**Consequências diretas:**

1. **O T3 é de 10 A**, não de 3 A nem de 20 A. A primeira versão do retrofit o
   baixou para um LM2596 de 3 A por ter suposto que o ramal de 12 V só teria
   ventoinhas e LEDs — erro corrigido. **Não servem** LM2596 de 3 A nem XL4016 de
   8 A nominais (o XL4016 entrega ~5 A contínuos sem dissipador grande, e a carga
   aqui é 6,3 A).
2. **F4, o fusível do ramal de 12 V, sobe de 5 A para 10 A** — o ramal passou a
   carregar a pastilha.
3. **F3, o fusível do PTC, cai de 5 A para 3 A.** O PTC de 15 W puxa 1,25 A
   contínuos; quem fixa o valor em 3 A (e não em 2 A) é a corrente de partida do
   PTC frio, estimada em 1,6× — hipótese a confirmar com o componente real.
4. **F1, o geral de 24 V, cai de 10 A para 7,5 A**, porque o barramento de 24 V
   ficou com 4,18 A depois que a potência térmica foi para trás do T3.
5. **O trecho crítico de cabo é BD-12V → MOS1 → pastilha**: 5,74 A em ~1,8 m
   pedem **1,5 mm²** pelo critério de queda de tensão (0,310 V = 2,58 %). Em 12 V
   cada 0,36 V já é 3 % — é a queda que manda, não a ampacidade.
6. **O KM1 passa a cortar a entrada do T3**, não mais a entrada das pontes-H.
   Ver o aviso em [Doc 02 §2.2](../camada_0_fundamentos/02_arquitetura_de_energia.md).
7. **O que o KM1 chaveia mudou de novo:** antes eram 12 V / 6,3 A, depois 24 V /
   6,0 A, e agora é **24 V / ~4,2 A** (a entrada do T3 mais os serviços comutados).
   A exigência de contato declarado para DC continua valendo integralmente.

### Condutores — bitola por ampacidade E queda de tensão

Critério: queda máxima de **3 % por ramal**, cobre a 70 °C
(ρ = 0,0225 Ω·mm²/m), ida e volta.

| Trecho | V | I | L | Bitola | Queda |
|---|---|---|---|---|---|
| PS1 → F1 → BD-24V | 24 V | 4,18 A | 0,8 m | 0,50 mm² | 1,25 % |
| BD-24V → T3 | 24 V | 3,73 A | 0,5 m | 0,50 mm² | 0,70 % |
| BD-24V → T2 | 24 V | 0,29 A | 0,5 m | 0,50 mm² | 0,05 % |
| T3 → F4 → BD-12V | 12 V | 6,57 A | 0,5 m | 0,50 mm² | 2,46 % |
| **BD-12V → MOS1 → pastilha** | 12 V | **5,74 A** | 1,8 m | **1,50 mm²** | **2,58 %** |
| BD-12V → MOS2 → PTC | 12 V | 2,00 A | 1,8 m | 0,50 mm² | 2,70 % |
| BD-12V → ventoinhas da câmara | 12 V | 0,75 A | 1,8 m | 0,50 mm² | 1,01 % |
| BD-12V → uma posição de ensaio | 12 V | 0,01 A | 2,2 m | 0,50 mm² | 0,08 % |
| T2 → BD-5V → lógica | 5 V | 1,22 A | 0,6 m | 0,50 mm² | 1,32 % |

> 📌 **Mínimo de projeto, acima do que o cálculo exige:** 0,50 mm² em sinal e
> **0,75 mm² em potência**, mesmo nos trechos em que o cálculo permitiria menos.
> Bancada didática é desmontada e remontada muitas vezes; a bitola mínima aqui é
> critério mecânico, não elétrico.

> ⚠️ **A contradição das lâmpadas, resolvida — e depois resolvida de novo.** A
> versão anterior deste documento dizia "+24 V" para as lâmpadas e, no mesmo
> arquivo, "duas de 12 V em série". Depois a decisão foi **12 V em paralelo, no
> ramal de 12 V, com fusível próprio de 2 A**.
>
> 🔴 **Hoje nem isso:** as 2 lâmpadas W5W **saíram do projeto**. O DUT são
> **8 posições de LED em 12 V** (~10 mA cada, ~80 mA no total), cada uma com a
> sua chave e o seu fusível de **1 A** no bloco de 8 posições. O fusível de 1 A
> não protege o LED — protege o cabo de 0,5 mm², que é o que pode pegar fogo.
> O caminho completo está em
> [`../placa_leds/PLACA_LEDS.md`](../placa_leds/PLACA_LEDS.md) §9.

---

## 🟢 Em palavras simples — agora os fios entram

Até aqui você construiu a maquete e montou o painel **sem um único fio ligado**. Nesta etapa a coisa é ligada.

E aqui está a regra que evita 90 % dos acidentes e das horas perdidas:

> ⚠️ **A maquete fica DESLIGADA DA TOMADA durante toda a montagem.** Só se energiza no fim de cada trecho, com o multímetro na mão, seguindo o roteiro da §30.8.

### Por que a lista de cabos é numerada

Este documento tem uma tabela com **mais de 60 cabos numerados**. Parece exagero. Não é — é o que separa um painel profissional de um emaranhado.

| Sem numeração | Com numeração |
|---|---|
| "aquele fio vermelho ali" | "cabo 34" |
| Achar um defeito = seguir fio com o dedo | Achar um defeito = olhar a tabela |
| Só quem montou entende | Qualquer pessoa entende |

Cada cabo ganha uma **anilha** (etiquetinha numerada) nas duas pontas. É exigência de norma em painel industrial, e é o que permite dar manutenção meses depois sem lembrar de nada.

### Como montar sem se perder: trecho por trecho

O documento divide a montagem em **5 trechos**, e a ordem não é aleatória — vai da fonte para a carga:

```
TRECHO 1   Fiação de 127 V dentro da subestação        ⚡ o único perigoso
    ▼
TRECHO 2   Saída de 24 V e a linha sobre os postes
    ▼
TRECHO 3   Derivações e conversores no topo dos postes
    ▼
TRECHO 4   Entrada no painel e distribuição
    ▼
TRECHO 5   Saídas do painel para a câmara
```

**Termine e teste um trecho antes de começar o próximo.** Se você ligar tudo e só então energizar, um erro em qualquer ponto se manifesta como "não funciona" — e você tem 60 cabos para investigar. Testando por trecho, o erro está sempre nos últimos cabos que você ligou.

### O que é um diagrama unifilar

É o "mapa do metrô" da instalação elétrica: mostra **por onde a energia passa e o que a protege**, sem desenhar cada fio individualmente. Um traço representa o caminho inteiro.

Serve para responder de relance: *"se eu desligar isto aqui, o que apaga?"*

### As duas regras de ouro da montagem

**1. Terminal tubular em toda ponta que entra em borne parafuso.**
Fio flexível é feito de muitos fiozinhos. Apertado direto no parafuso, alguns escapam, outros amassam — e daí a semanas você tem mau contato intermitente, o defeito mais difícil de achar que existe. O terminal (ilhós) prende todos juntos.

**2. Potência de um lado, sinal do outro, com 5 cm de separação.**
Quando precisarem se cruzar, cruze a **90°**. Cabos paralelos "conversam" por indução; perpendiculares, quase não.

### Dicionário rápido

| Termo | O que quer dizer |
|---|---|
| **Unifilar** | Diagrama que mostra o caminho da energia com um traço só |
| **Trecho** | Um pedaço da instalação que se monta e testa antes de seguir |
| **Anilha** | Etiqueta numerada no fio |
| **Terminal tubular / ilhós** | Ponteira crimpada na ponta do fio flexível |
| **Crimpar** | Amassar o terminal no fio com alicate próprio (não é apertar com alicate comum) |
| **Derivação em janela** | Abrir uma "janelinha" na capa do fio e soldar outro ali, **sem cortar** o original |
| **PE** | Fio terra (verde-amarelo) |
| **Star ground** | Todos os retornos indo a um único ponto, em estrela |
| **Prensa-cabo** | Passagem rosqueada do cabo pela parede do painel |
| **BD-alguma-coisa** | Bloco de Distribuição daquela tensão (BD-5V, BD-POT...) |

---

## ⚠️ Antes de começar

> **A maquete permanece DESLIGADA DA TOMADA durante 100 % desta etapa.**
> Só se energiza no fim de cada trecho, seguindo o roteiro da §30.8, sempre com o multímetro na mão.
>
> Ferramentas: multímetro, alicate de crimpar terminal tubular, alicate desencapador, estilete, ferro de solda, chave Philips 3 mm e uma **carga resistiva de teste** (§30.8).

---

## 30.1 Diagrama unifilar

```
                        TOMADA 127 V CA (2P+T)
                               │ cabo PP 3 × 1,5 mm²
   ╔═══════════════════════════╪══════════════════════════════════════════╗
   ║  SUBESTAÇÃO — única parte com 127 V CA (caixa fechada)                ║
   ║                           │                                           ║
   ║   PE ─────────────────────┼───────► BARRA DE TERRA ──► carcaça da fonte
   ║                           │                                           ║
   ║              ┌────────────┴────────────┐                              ║
   ║              │  Q0 · DISJUNTOR 2P 6A C │                              ║
   ║              └────────────┬────────────┘                              ║
   ║                      L ───┴─── N                                      ║
   ║              ┌────────────┴───┐                                       ║
   ║              │ S3 · CHAVE 0-1 │ (só a fase)                           ║
   ║              └────────────┬───┘                                       ║
   ║              ┌────────────┴────────────┐                              ║
   ║              │ G1 · FONTE 127VCA→24VCC │                              ║
   ║              │      10 A · 240 W       │                              ║
   ║              └──┬───────────────────┬──┘                              ║
   ║             +24 V                  0 V                                ║
   ║        ┌────────┼────────┐          │                                 ║
   ║     [F1 7,5A] [F2 1A]  [F5 1A]      │                                 ║
   ╚════════╪════════╪════════╪══════════╪═════════════════════════════════╝
            │ RM1     │ RM2     │ RM3       │ 0 V
   ═════════╪════════╪════════╪══════════╪══════ LINHA COMPACTA PROTEGIDA
    vermelho│  marrom│   cinza│      azul│       sobre os postes P1, P2, P3
     1,0 mm²│ 0,5 mm²│ 0,5 mm²│   1,5 mm²│
            │        │        │          │
      ┌─────┴────────┼────────┼──────────┤   derivação em cada poste
      │              │        │          │   (positivo do ramal + 0 V)
      ▼              ▼        ▼          │
 ┌─────────┐   ┌─────────┐  ┌─────────┐  │
 │   P1    │   │ P2 · T2 │  │ P3 · T3 │  │
 │DERIVAÇÃO│   │ LM2596  │  │ LM2596  │  │
 │  bornes │   │24V→5,10V│  │24V→12,0V│  │
 │SEM conv.│   │ display │  │ display │  │
 └────┬────┘   └────┬────┘  └────┬────┘  │
      │ desce por dentro do poste e segue por baixo da base
      │ 24 V        │ 5,10 V     │ 12,0 V│
   ═══╪═════════════╪════════════╪═══════╪════ ENTRA NO PAINEL
      │             │            │       │      (3 prensa-cabos separados)
  ┌───┴────┐        │            │       │
  │  KM1   │        │            │       │   ⚡ relé de interface 24 V, contato 10 A
  │ 11→14  │        │            │       │      bobina: EMERG → STOP → KM1
  └───┬────┘        │            │       │
      ▼             ▼            ▼       ▼
 ┌─────────┐  ┌─────────┐  ┌─────────┐ ┌──────────┐
 │ BD-POT  │  │  BD-5V  │  │ BD-AUX  │ │  BD-0V   │  ⭐ star ground
 │  24 V   │  │ 5,10 V  │  │  12 V   │ │   0 V    │
 │comutado │  │ 6 saídas│  │ 4 saídas│ │ 8 saídas │
 │ 4 saídas│  │         │  │         │ │          │
 └────┬────┘  └────┬────┘  └────┬────┘ └────┬─────┘
  T3 →          Arduino      (ver nota)      │
  2× PELTIER    tela        externos        │
  (12 V)        OLED/RTC     2 fans internas │
  MOS1/MOS2     lógica MOS   cooler do diss. │
                placa PI-1                   │
                LEDs da rua                  │
                                             ▼
                             todos os retornos convergem aqui

   ┌──────────────────────────────────────────────────────┐
   │ BD-24V (24 V PERMANENTE, não passa pelo KM1)         │
   │  ← ramal RM3, derivação no poste P3                   │
   │  → DNLCB30/ESP32 · cadeia de comando (KM1) ·         │
   │    (os sinaleiros saíram daqui: viraram de 5 V)      │
   │    NÃO cai com a emergência — de propósito: o        │
   │    sinaleiro de FALHA precisa continuar aceso        │
   └──────────────────────────────────────────────────────┘
```

> ⚠️ **Os dois barramentos de 24 V não são a mesma coisa.** O **BD-POT** vem do ramal RM1, passa pelo KM1 e **cai com a emergência**. O **BD-24V** vem do ramal RM3, é **permanente**, e é o que mantém o ESP32 vivo para publicar o evento. Anilhas de cores diferentes nos dois.

> 🔄 **Onde fica o corte de emergência:** entre o prensa-cabo de entrada e o bloco BD-POT.
>
> Quem corta é o **KM1**, um **relé de interface** de 24 V com contato de 10 A. A bobina dele é alimentada pelo BD-24V através dos **dois blocos NF em série** — o do cogumelo e o do STOP — e se segura por um **selo** (o contato 21-24 do próprio relé). Assim, **STOP e EMERGÊNCIA cortam em hardware, os dois retêm**, e só o botão verde religa. Ver [Doc 31 §31.0](31_comando_e_protecoes.md).

> ⚠️ **Mudou o que o KM1 chaveia.** Antes eram 12 V / 6,3 A; agora são **24 V / 6,0 A**. A corrente é praticamente a mesma, mas **a tensão dobrou** — e corrente contínua em 24 V é mais difícil de interromper que em 12 V, porque o arco custa mais a extinguir. **Confirme que o contato do relé é declarado para 10 A em DC**, não só "10 A / 250 VAC": muitos modelos caem para 5 A ou menos em corrente contínua.

---

## 30.2 TRECHO 1 — Fiação AC dentro da subestação

> ⚠️ **Plugue fora da tomada. Sem exceção.**

| # | Cabo | Cor | Seção | De → Para |
|---|---|---|---|---|
| 1 | Terra (PE) | Verde/amarelo | 1,5 mm² | Plugue (pino central) → **barra de terra** |
| 2 | Terra (PE) | Verde/amarelo | 1,5 mm² | Barra de terra → **parafuso de aterramento da carcaça** da fonte |
| 3 | Fase (L) | Preto | 1,5 mm² | Plugue → **Q0, polo 1 entrada** |
| 4 | Neutro (N) | Azul | 1,5 mm² | Plugue → **Q0, polo 2 entrada** |
| 5 | Fase (L) | Preto | 1,5 mm² | Q0 polo 1 saída → **S3 chave rotativa, terminal 1** |
| 6 | Fase (L) | Preto | 1,5 mm² | S3 terminal 2 → **fonte, borne "L"** |
| 7 | Neutro (N) | Azul | 1,5 mm² | Q0 polo 2 saída → **fonte, borne "N"** |

| Regra | Motivo |
|---|---|
| **Terminal tubular (ilhós) em toda ponta** que entra em borne parafuso | Fio multifilar solto se desfia e faz mau contato |
| Deixar o **PE 20 mm mais longo** que L e N | Se o cabo for arrancado, o terra é o último a soltar |
| **Nenhum condutor AC exposto** com a tampa fechada | Use as tampas plásticas que vêm com a fonte |
| **Nunca inverter L e N na fonte** | A chave passaria a seccionar o neutro, deixando a fonte energizada pela fase |

> 🔎 **Identificar a fase:** chave de teste, ou multímetro em CA entre cada pino e o terra — a fase mostra ~127 V, o neutro ~0–5 V.

---

## 30.3 TRECHO 2 — Saída de 24 V e a linha sobre os postes

| # | Cabo | Cor | Seção | De → Para |
|---|---|---|---|---|
| 8 | +24 V | Vermelho | 1,5 mm² | Fonte `+V` → **borne +24V** da subestação |
| 9 | 0 V | Preto | 1,5 mm² | Fonte `−V` → **borne 0V** da subestação |
| 10 | +24 V | Vermelho | **1,00 mm²** | Borne +24V → **F1 (10 A)** entrada |
| 11 | +24 V | Vermelho | 0,5 mm² | Borne +24V → **F2 (2 A)** entrada |
| 12 | +24 V | Vermelho | 0,5 mm² | Borne +24V → **F3 (2 A)** entrada |
| 13 | **Ramal R1** | **Vermelho rígido** | **1,00 mm²** ⬆ | F1 saída → prensa-cabo → sobe no P1 → **cruzeta, posição ESQ** |
| 14 | **Ramal R2** | **Marrom rígido** | 0,50 mm² | F2 saída → sobe no P1 → **cruzeta, posição CENTRO** |
| 15 | **Ramal R3** | **Cinza rígido** | 0,50 mm² | F3 saída → sobe no P1 → **cruzeta, posição DIR** |
| 16 | **Retorno 0 V** | **Azul claro rígido** | **1,50 mm²** ⬆ | Borne 0V → sobe no P1 → **suporte a 220 mm** (40 mm abaixo da cruzeta) |

> ⬆ **Duas bitolas subiram** com a arquitetura de potência em 24 V: o **R1** passou a conduzir **6,0 A** (era 3,55 A) e o **retorno 0 V** conduz a soma dos três ramais, **7,11 A** (era 4,2 A). Usar os valores antigos reprova no critério de queda de tensão.

> ⚠️ **Todos os quatro condutores da linha são COM CAPA.** Em corrente contínua, dois condutores nus a 35 mm um do outro é um curto esperando acontecer — e o arco em CC não se extingue sozinho. Justificativa completa em [Doc 11 §11.2](../camada_1_maquete/11_subestacao_e_postes.md).
>
> Dentro do tubo do P1, a emenda entre o fio flexível (que vem da subestação) e o fio rígido (da linha) é feita com **solda + termorretrátil**.

### A linha continua de poste a poste

| Trecho | Condutores |
|---|---|
| P1 → P2 | R1, R2, R3 na cruzeta + 0 V abaixo |
| P2 → P3 | R1, R2, R3 na cruzeta + 0 V abaixo |

Cada condutor é **uma peça única e contínua** de P1 até P3 — as derivações são feitas em janela, sem cortar (§30.4).

---

## 30.4 TRECHO 3 — Derivações e transformadores

Em cada poste, tira-se **dois fios** da linha: o positivo daquele ramal e o retorno comum.

### P1 — DERIVAÇÃO · 24 V passante (potência) — **sem conversor**

| # | Cabo | Seção | De → Para |
|---|---|---|---|
| 17 | Derivação R1 | **1,00 mm² flex** | Janela no condutor **vermelho** → **borne de emenda** dentro do tubo do P1 |
| 18 | Derivação 0 V | **1,50 mm² flex** | Janela no condutor **azul** → **borne de emenda** dentro do tubo |
| 19 | Alimentação do leitor | 0,25 mm² | Derivação +24 V e 0 V → VCC/GND do **voltímetro-amperímetro** |
| 20 | **Saída 24 V POT** | **1,5 mm²** | Borne de emenda → desce por dentro do tubo → base → **PG9 do painel** |
| 21 | **Retorno POT** | **1,5 mm²** | Borne de emenda → desce pelo tubo → base → painel |

> ⭐ **O P1 não transforma nada — ele apenas deriva e distribui.** Os 24 V entram e saem com a mesma tensão, porque a carga (2× Peltier em série e PTC de 24 V) já opera nessa tensão. Dentro do tubo há apenas **bornes de emenda e o medidor**, não um conversor.
>
> 📌 **O shunt do amperímetro fica no P1**, e é o que faz o display mostrar a **corrente das Peltier ao vivo** durante a apresentação — o instrumento mais interessante da maquete. Passe o cabo #20 **através** do shunt do medidor, conforme o esquema que acompanha o instrumento.

### P2 — T2 · LM2596 · 24 V → 5,10 V (comando)

| # | Cabo | Seção | De → Para |
|---|---|---|---|
| 22 | Derivação R2 | 0,5 mm² flex | Janela no condutor **marrom** → **T2 IN+** |
| 23 | Derivação 0 V | 0,5 mm² flex | Janela no condutor **azul** → **T2 IN−** |
| ~~24~~ | ~~Alimentação do leitor~~ | — | **Não existe mais** — o display é integrado ao LM2596 e é alimentado pelo próprio módulo |
| 25 | **Saída 5 V** | 0,5 mm² | **T2 OUT+** → desce pelo tubo → base → **PG7 do painel** |
| 26 | **Retorno 5 V** | 0,5 mm² | **T2 OUT−** → desce pelo tubo → base → painel |

### P3 — T3 · LM2596 · 24 V → 12,0 V (auxiliar)

| # | Cabo | Seção | De → Para |
|---|---|---|---|
| 27 | Derivação R3 | 0,5 mm² flex | Janela no condutor **cinza** → **T3 IN+** |
| 28 | Derivação 0 V | 0,5 mm² flex | Janela no condutor **azul** → **T3 IN−** |
| ~~29~~ | ~~Alimentação do leitor~~ | — | **Não existe mais** — display integrado ao LM2596 |
| 30 | **Saída 12 V AUX** | **0,75 mm²** ⬆ | **T3 OUT+** → desce pelo tubo → base → **PG7 do painel** |
| 31 | **Retorno AUX** | **0,75 mm²** ⬆ | **T3 OUT−** → desce pelo tubo → base → painel |
| 32 | **+24 V serviços** | 0,5 mm² | Derivação R3 no P3 → desce pelo tubo → painel (**DNLCB30 e bobina do KM1**) |
| 33 | **Retorno do 24 V** | 0,5 mm² | Derivação 0 V no P3 → painel |

> ⬆ **A saída do T3 subiu para 0,75 mm²:** o ramal auxiliar passou de 0,59 A para **0,87 A**, porque herdou as 4 fans internas do antigo ramal de 12 V e ganhou o segundo cooler externo da Peltier.

> ⚠️ **O cabo #32 é fácil de esquecer.** A DNLCB30 (que alimenta o ESP32) e a bobina do relé **KM1** trabalham em **24 V**, não em 12 nem em 5. Esse par de fios desce junto com a saída do T3, pelo mesmo tubo do poste P3.

> 🗑️ **Os cabos 24 e 29 foram eliminados.** Eles alimentavam os voltímetros avulsos que ficavam na frente de T2 e T3. Com o **LM2596 de display integrado**, o instrumento é o próprio conversor — e o que se vê pela janela de acrílico é o display dele. Sobrou **um** medidor comprado à parte, o do P1 (cabo #19), que mostra tensão **e corrente**.

### Como fazer a derivação sem cortar a linha

```
   condutor da linha (com capa)
   ═══════════════════╗═══════════════════
                      ║ 1. Janela de 5 mm feita com estilete, girando a lâmina.
                      ║    NÃO corte o condutor — ele continua até o próximo poste.
                      ╠═► 2. Enrolar o fio de derivação na janela e SOLDAR.
                     ▓▓▓  3. Cobrir com termorretrátil 6 mm.
                      ▼      (é a versão maquete do conector perfurante real)
                 [TRANSFORMADOR]
```

---

## 30.5 TRECHO 4 — Entrada no painel e distribuição

## 30.0 🎨 As cores dos fios — por FUNÇÃO, não por fio

Num painel de verdade **não existem 24 cores de fio**. A cor diz **que circuito é**; a **anilha** diz qual fio daquele circuito. Ter dois vermelhos parecidos para "24 V que cai" e "24 V que não cai" é pior do que não ter cor nenhuma.

| Cor | Função | Onde aparece |
|---|---|---|
| 🔴 **vermelho** | +24 V de **POTÊNCIA** | entra pelo PG9-1, passa pelo KM1, alimenta o BD-POT e os dois BTS. **Cai na emergência** |
| 🟠 **laranja** | +24 V de **SERVIÇOS** | cadeia de comando, DNLCB30, sinaleiros, posições de ensaio. **Permanece energizado** |
| 🟡 amarelo | +12 V auxiliar | do T3 até o BD-AUX e daí aos contatos do KA2 e do KA3 |
| 🟣 violeta | +5 V de lógica | Arduino, tela, RTC, PI-1, sensor de corrente, os três módulos de relé |
| 🔵 azul escuro | 0 V comum | todos os retornos |
| 🟢 verde | analógico e medição | IS dos BTS, SIG do mux, retornos das posições |
| ⚫ cinza | sinal digital | Arduino ↔ módulos |

> ⭐ **Por que laranja para o permanente, e não outro vermelho.** A **IEC 60204-1** reserva o laranja exatamente para os circuitos que **continuam energizados com o seccionamento aberto**. É o caso do BD-24V: ele não cai quando alguém soca o cogumelo. Usar a cor normativa avisa quem abrir o painel amanhã que aquele fio pode estar vivo mesmo com tudo "desligado".
>
> 🔥 **É a troca mais perigosa da montagem.** O vermelho e o laranja são os dois 24 V, entram por prensa-cabos diferentes e vão parar em barramentos de comportamento oposto. Trocados: a potência fica permanente e a supervisão morre na emergência.

📐 No aplicativo a cor de cada fio é **derivada da função** — nenhum fio escolhe a sua. Foi assim que se descobriu que havia dois vermelhos quase iguais no desenho.

---

### Entradas — 5 condutores em 3 prensa-cabos

📐 **Confira desenhado:** aba "🔧 Dentro do painel", botão **"🔌 Fiação · etapa 1"**. Cada fio aparece traçado pelas canaletas de verdade, com a anilha no meio do percurso. Clique num deles para isolá-lo.

| Prensa-cabo | X | O que passa |
|---|---:|---|
| **PG9-1** | 50 mm | 24 V de potência + 0 V (os dois de 1,5 mm²) |
| **PG7-1** | 110 mm | 5 V |
| **PG7-2** | 170 mm | 12 V auxiliar + 24 V de serviços |

### Saídas — 23 condutores em 3 prensa-cabos

| Prensa-cabo | Rosca | X | O que sai | Feixe |
|---|---|---:|---|---:|
| **PG13-2** | PG13,5 | 230 mm | 10 fios de potência para a câmara | 9,3 mm |
| **PG9-3** | **PG11** | 470 mm | 11 fios de sinal e medição — **2 deles são RETORNO**, entrando no painel | 7,2 mm |
| **PG7-3** | PG7 | 300 mm | 2 fios de 5 V para os LEDs da maquete | 2,9 mm |

> ⚠️ **O PG9-3 SUBIU PARA PG11.** Com as **8 posições** da placa de LED o feixe deste furo vai a **~8,3 mm** (8 retornos de 0,5 mm² + 3 do barramento 1-Wire + 2 dos tacômetros = **13 condutores**), e um PG9 aperta só até 8 mm.
>
> 🔄 **Recontado em 10/11/2026:** eram 17 condutores e 9,5 mm quando o AM2315C levava 4 fios próprios de I²C. Com **só DS18B20**, as três sondas de dentro da câmara compartilham um barramento 1-Wire — 3 fios para as três. O PG11 continua certo e agora com folga; o PG9 ficaria no limite, então **não trocar** por ele. O mesmo vale para o **PC-2** na parede da câmara: é o mesmo feixe, do outro lado do cabo.
>
> 📐 Os números da tabela são os do **desenho**, que modela **2 das 8 posições**. Para a montagem completa: **PG13-2 = 14 condutores / 10,6 mm** (cabe no PG13,5, com 1,4 mm de folga) e **PG9-3 = 17 condutores / 9,5 mm**.

> ⭐ **O PG9-3 é o único furo de mão dupla.** Três fios saem (5 V do sensor, SDA, SCL) e seis voltam (os dois retornos das posições, o GND do sensor, o DS18B20 do radiador e os dois RPM). É o que faz dele o furo mais sensível do painel: o retorno das posições carrega a corrente que está sendo medida.

⭐ **Todos entram pela BASE e sobem pela mesma rota:** `CH-base → CV-esq → CH-2x1`. As três são canaletas de **potência**, então não há mistura com sinal em nenhum trecho. O script `npm run valida:fiacao` confere isso — inclusive que as canaletas da rota realmente se tocam.


> 🔥 **CORREÇÃO — os "retornos" 36, 38 e 40 não existem.** Esta tabela vinha de antes da
> decisão do **0 V único**, e listava um retorno por tensão. Isso contradiz o que a maquete
> faz: *"do transformador sai SÓ O POSITIVO"*. Os LM2596 dos postes **não são isolados** —
> o negativo deles é fisicamente o mesmo cobre. Puxar quatro retornos não daria quatro
> circuitos: daria **quatro caminhos para a mesma corrente**, formando malhas de terra.
>
> **Entram 5 condutores no painel, não 8.** Os números 36, 38 e 40 ficam vagos, como já
> aconteceu com o 43 e o 44, para não invalidar anilhas.

| # | Cabo | Cor | Seção | De → Para |
|---|---|---|---|---|
| 34 | **24 V potência** | Vermelho | 1,5 mm² | PG9-1 (X=50) → **KM1 · contato 11** (comum) |
| 35 | **24 V potência comandado** | Vermelho | 1,5 mm² | **KM1 · contato 14** (NA) → **BD-POT** entrada |
| ⭐ **36** | **0 V comum — o único** | **Azul claro** | **1,5 mm²** | PG9-1 (X=50) → **BD-0V** entrada. Conduz a soma de tudo: **7,11 A** no pior caso |
| 37 | 5 V | Laranja | 0,5 mm² | PG7-1 (X=110) → **BD-5V** entrada (direto, sem fusível) |
| ~~38~~ | — | — | — | **vago** — era o "retorno 5 V" |
| 39 | 12 V auxiliar | Amarelo | **0,75 mm²** | PG7-2 (X=170) → **BD-AUX** entrada |
| ~~40~~ | — | — | — | **vago** — era o "retorno auxiliar" |
| 41 | **+24 V serviços** | Vermelho | 0,5 mm² | 🔄 **Agora vem do ramal RM2, pelo poste P4** (padrão de entrada) → **BD-24V** entrada |

> 🔄 **Mudou de ramal: o 24 V de serviços sai do R2, não do R3.** Os dois funcionariam, mas o R2 é bem mais folgado — ele alimenta só o transformador de 5 V, e toda a eletrônica consome cerca de **75 mA** vistos do lado de 24 V. O R3 alimenta as ventoinhas e puxa uns **265 mA**.
>
> ⚠️ **E há um motivo de segurança que pesa mais que a folga.** Ventoinha é a peça que mais trava mecanicamente, e uma travada puxa corrente de rotor bloqueado. Se o barramento de serviços dividisse fusível com elas, **uma ventoinha travada poderia queimar o F3 e levar junto o ESP32 e a lâmpada de FALHA** — exatamente quem deveria avisar do problema.
>
> 📌 **Consequência na maquete:** o R3 **termina** no transformador T3, no poste 3. Só o R1 e o R2 chegam ao poste 4, e descem lá junto com o 0 V — três entradas lado a lado no padrão de entrada.
| ~~42~~ | — | — | — | **vago** — era o "retorno 24 V" |
| ~~43, 44~~ | — | — | **Números vagos.** Eram a entrada e a saída dos fusíveis F4/F5, eliminados junto com o crowbar. Os números seguintes foram mantidos para não invalidar as anilhas já impressas |

> 🗑️ **F4 e F5 saíram do painel, e nada os substitui — de propósito.** Eles eram os fusíveis de **saída** do circuito crowbar. Hoje:
>
> | Barramento | Quem protege |
> |---|---|
> | **24 V de potência** (BD-POT) | **F1 (10 A)**, lá na subestação, na entrada do ramal RM1 — protege o caminho inteiro |
> | **5 V** (BD-5V) | **F2 (2 A)** na entrada do R2 + **limite de corrente e shutdown térmico internos do LM2596** |
> | **12 V auxiliar** (BD-AUX) | **F3 (2 A)** na entrada do R3 + proteções internas do LM2596 |
>
> Os fusíveis de **entrada dos ramais** (F1, F2, F3) continuam obrigatórios: são a seletividade da rede de distribuição, o equivalente à chave fusível do poste. Justificativa completa, incluindo o risco residual aceito, em [Doc 02 §2.6](../camada_0_fundamentos/02_arquitetura_de_energia.md).

### 🗑️ Proteção de sobretensão (crowbar) — **eliminada do projeto**

Esta seção descrevia uma placa com três diodos Zener (5V6 / 13 V / 15 V) que sacrificava um fusível para salvar a eletrônica caso o conversor falhasse em curto. **Ela não existe mais**, por três motivos:

1. O **LM2596 traz limite de corrente ciclo a ciclo e desligamento térmico no próprio CI**, cobrindo sobrecarga, curto e superaquecimento — que eram os casos prováveis.
2. O crowbar de 15 V protegia a saída do **T1**, que deixou de existir.
3. Eram **6 Zener de 5 W montados em fio volante** dentro de uma maquete que vai ser transportada. Cada emenda no ar é um defeito intermitente esperando acontecer.

**Nada precisa ser montado no lugar.** O trilho 1 ficou 91 mm mais livre.

### Saídas dos blocos de distribuição

| # | Cabo | Seção | De → Para |
|---|---|---|---|
| 45 | **24 V BTS #1** | 1,5 mm² | **BD-POT** saída 1 → BTS #1 `B+` |
| 46 | **24 V BTS #2** | 1,5 mm² | **BD-POT** saída 2 → BTS #2 `B+` |
| 47 | 0 V BTS #1 | 1,5 mm² | **BD-0V** → BTS #1 `B−` |
| 48 | 0 V BTS #2 | 1,5 mm² | **BD-0V** → BTS #2 `B−` |
| 49 | 5 V Arduino | 0,5 mm² | **BD-5V** saída 1 → Arduino pino `5V` (⚠️ **não** no VIN) |
| 50 | 5 V da tela | 0,5 mm² | **BD-5V** saída 2 → conector **UART** da ES3C28P (pino 5 V) |
| 51 | 5 V SD + RTC | 0,25 mm² | **BD-5V** saída 3 → VCC dos módulos |
| 52 | 5 V lógica BTS #1 | 0,25 mm² | **BD-5V** saída 4 → BTS #1 `VCC` |
| 53 | 5 V lógica BTS #2 | 0,25 mm² | **BD-5V** saída 5 → BTS #2 `VCC` |
| 54 | **5 V da placa PI-1** | 0,25 mm² | **BD-5V** saída 6 → borne `+5V` da **placa de interface PI-1** (pull-up do 1-Wire) — ver [Doc 33](33_placa_interface_componentes.md) |
| **54b** | **5 V da iluminação da maquete** | 0,25 mm² | **BD-5V** saída **7** → 4 LEDs brancos dos postes de iluminação, cada um com **220 Ω** em série na base do poste. ⚠️ Sempre acesos |
| 55 | 12 V cooler dos BTS | 0,25 mm² | **BD-AUX** saída 1 → cooler 40 mm |
| 56 | **24 V DNLCB30** | 0,5 mm² | **BD-24V** saída 1 → DNLCB30 `VIN` |
| 57 | 24 V para a emergência | 0,5 mm² | **BD-24V** saída 2 → **S0 bloco NF de 24 V** entrada |
| **57m** | **Força Posição de ensaio 1** | 0,5 mm² | **BD-24V** saída 4 → **F-P1** → Pino `IP+` do **ACS712 #1** → Pino `IP-` → `+24 V` da Lâmpada W5W |
| **57n** | **Força Posição de ensaio 2** | 0,5 mm² | **BD-24V** saída 5 → **F-P2** → Pino `IP+` do **ACS712 #2** → Pino `IP-` → `+24 V` da Lâmpada W5W |
| **57p** | **Alimentação Módulo Modbus** | 0,25 mm²| **BD-24V** saída 6 → Borne `+24V` (VCC) do **Módulo ADC Modbus RS-485** |
| **57g** | **24 V dos sinaleiros** | 0,5 mm² | **BD-24V** saída 3 → **positivo comum dos 4 sinaleiros** na porta ⚠️ permanente, não cai com a emergência |

> ⚠️ **Duas saídas estavam duplicadas e isso mudaria a compra.** O cabo 54b dividia a saída 6 do BD-5V com o cabo 54, e o 57h dividia a saída 3 do BD-24V com o 57g. Corrigido: cada carga tem a **sua** saída. Com isso o **BD-5V precisa de 8 saídas** (7 cargas + reserva) e o **BD-24V de 6** (ESP32, Emergência, Sinaleiros, FP1, FP2, Modbus ADC).
>
> 🔌 **A alimentação das posições de ensaio** sai do **BD-24V permanente**. Isso garante que, se a emergência for acionada (cortando o aquecimento), o ESP32 e o monitoramento continuam ligados e a falha fica registrada sem falso-alarme.
| ~~57i–57l~~ | ~~Negativo dos 4 sinaleiros~~ | — | 🗑️ **saíram:** o sinaleiro virou de 5 V e o pino do Arduino o acende direto. Sobrou um retorno só, do último sinaleiro ao `GND2` do Mega |
| 57b | As duas paradas em série | 0,5 mm² | **S0 saída (NF)** → **S2 bloco NF de 24 V** |
| 57e | Nó do selo | 0,5 mm² | **S2 saída** → **S1 · 13 (LIGAR, NA)** e **KM1 · 21** (comum do contato de selo) |
| 57f | Bobina do KM1 | 0,5 mm² | **S1 · 14 (NA)** e **KM1 · 24 (o selo)**, em paralelo → **KM1 · A1** |
| 57d | Retorno da bobina do KM1 | 0,5 mm² | **KM1 · A2** → **contato do KA1** → **BD-0V** |
| 57c | Realimentação D25 | 0,25 mm² | **BD-POT (24 V)** → borne `+24V` da **placa PI-1** (divisor **22 kΩ / 4,7 kΩ**) → borne `D25` → **Arduino D25**. ⚠️ Os resistores ficam **na PI-1**, não no meio do cabo — ver [Doc 33 §33.2](33_placa_interface_componentes.md) |
| 58 | 0 V (todos os módulos) | 0,25–0,5 mm² | **BD-0V** → GND de Arduino, tela ES3C28P, RTC, DNLCB30, cooler |

> ⚠️ **Item 49 — alimente o Arduino pelo pino `5V`, não pelo `VIN`.** O VIN passa pelo regulador linear de bordo, que precisa de 7–12 V. Injetando 5 V no VIN, o Arduino recebe ~3,5 V e não funciona direito.
>
> ⚠️ **Item 56 — a DNLCB30 recebe 24 V, não 5 V.** Ela aceita 7–35 V e gera os 3,3 V do ESP32 internamente. É por isso que o projeto **não precisa de um quarto conversor**.

---

## 30.6 TRECHO 5 — Saídas para a câmara

| # | Cabo | Cor | Seção | De → Para |
|---|---|---|---|---|
| 59 | BTS #1 M+ | Vermelho | 1,5 mm² | BTS #1 saída → borne da câmara `24V-FRIO` |
| 60 | BTS #1 M− | Preto | 1,5 mm² | BTS #1 saída → borne `0V-FRIO` |
| 61 | BTS #2 M+ | Laranja | 1,5 mm² | BTS #2 saída → borne `24V-QUENTE` |
| 62 | BTS #2 M− | Preto | 1,5 mm² | BTS #2 saída → borne `0V-QUENTE` |
| 63 (X5) | Coolers do radiador **+** | Amarelo | 0,5 mm² | **BD-AUX** saída 2 → **os DOIS positivos**, em paralelo |
| 64 (X6) | Coolers do radiador **−** | Azul escuro | 0,5 mm² | os dois negativos → **BD-0V · Z15** |
| **64d** (X20) | RPM cooler #1 | Cinza | 0,25 mm² | Tacômetro do cooler #1 → **Arduino D3** (INT1) |
| **64e** (X21) | RPM cooler #2 | Cinza | 0,25 mm² | Tacômetro do cooler #2 → **Arduino A8** (PCINT16) |
| **64f** (X22) | DS18B20 do radiador · **VCC** | Violeta | 0,25 mm² | **BD-5V** saída 11 → fio vermelho do sensor |
| **64g** (X23) | DS18B20 do radiador · **GND** | Azul escuro | 0,25 mm² | fio preto do sensor → **BD-0V · Z19** |
| **64h** (X19) | DS18B20 do radiador · **DATA** | Cinza | 0,25 mm² | fio amarelo → **PI-1 · J1-3** (pull-up de 4,7 kΩ na placa) |

> 🔧 **Correção — os itens 64b e 64c foram removidos.** A tabela dava um par de alimentação para cada cooler. Um par só, com os dois em paralelo, faz o mesmo serviço: **quem identifica qual dos dois parou é o RPM, que já é individual.** É a mesma lógica dos retornos das posições de ensaio — lá o retorno é a medição, então ele é individual; aqui a medição é o tacômetro, então é ele que precisa ser. Dois condutores a menos atravessando o prensa-cabo.

> 🔥 **Correção — o DS18B20 é de TRÊS fios, e a tabela listava um.** Faltavam o VCC e o GND (itens 64f e 64g). Sem o VCC o sensor não liga; sem o GND o barramento 1-Wire não tem referência e a leitura sai lixo — quando sai. A versão de dois fios existe (alimentação parasita) mas **não é a usada aqui**.

> 🔥 **Correção — os coolers do radiador NÃO passam pelo MV-1.** Este documento já dizia que eles ficam sempre ligados (ver a nota logo abaixo), mas o [Doc 32](32_sinais_e_sensores.md) os tinha posto no canal 1 do MV-1, e a fiação seguiu o Doc 32. O canal 1 chaveia o **negativo** — e o tacômetro da ventoinha tem o emissor referenciado nesse mesmo negativo. Com o canal desligado o preto sobe para perto de 12 V e empurra corrente pelo diodo de proteção do pino D3. **O canal 1 do MV-1 e o D27 do Mega ficaram livres.** 📌 E, mais tarde, o MV-1 inteiro saiu do painel: as 5 ventoinhas internas passaram para o **KA3**, terceiro módulo de relé na caixa DIN do trilho 2 ([Doc 31 §31.16](31_comando_e_protecoes.md)).

> ⚠️ **Duas Peltier significam dois coolers e dois sinais de RPM.** O pino D2 já é do 1-Wire, então o **segundo tacômetro precisa de outro pino de interrupção**. No Mega, as interrupções externas ficam em D2, D3, D18, D19, D20 e D21 — e D18–D21 já estão ocupados por Serial1 e I²C. **Use D3 (INT1) para o cooler #1 e uma interrupção por mudança de pino (PCINT) para o cooler #2**, ou realoque a Serial1. 📌 **Definir em [Doc 32](32_sinais_e_sensores.md) e [Doc 40](../camada_4_programacao/40_firmware_arduino.md) antes de fechar a fiação.**

> ⚠️ **Os coolers externos das Peltier NÃO passam pelos BTS.** Vêm do ramal auxiliar, então **sobrevivem ao STOP e à emergência** — se dependessem do BTS, ao desligar a Peltier os dissipadores parariam de ser ventilados justamente quando ainda estão cheios de calor.
>
> 🔧 **Mas eles já não ficam ligados o tempo todo.** A revisão de [Doc 31 §31.14](31_comando_e_protecoes.md) devolveu o comando: o **contato NF do KA2** (módulo de relé de 5 V) chaveia o **lado positivo** dos 12 V — nunca o negativo, que é a referência do tacômetro e foi o que quebrou antes. A regra é uma só: **ligados enquanto a Peltier resfria OU enquanto o DS18B20 disser que o dissipador está quente.** Eles param apenas depois de a pós-ventilação terminar, e o `!sensorOK` conta sensor com defeito como *quente*. Economiza ~5 W de marcha lenta e os ~2,5 W de fuga térmica que atrapalhavam o PTC.

### Distribuição dentro da câmara

| Borne | Alimenta | Modo |
|---|---|---|
| `24V-FRIO` / `0V-FRIO` | **2× Peltier EM SÉRIE** (24 V / 6,0 A) | Frio (BTS #1) |
| `12V-PTC` / `0V-PTC` | **Ramificação proposta** para PTC 12 V / 50 W (4,17 A estimados) | BLOQUEADO — corte CC e proteção por dimensionar |
| **`12V-FANS` / `0V-FANS`** | **As 4 fans internas** — vêm do **BD-AUX**, não do BTS | Comutadas por modo no firmware |
| Direto do painel | 2× cooler externo dos dissipadores (3 fios cada) | Sempre |

> ⚠️ **As fans internas mudaram de alimentação.** Elas são de **12 V** e antes vinham do mesmo barramento da carga térmica. Com a potência agora em 24 V, elas passaram para o **ramal auxiliar (BD-AUX)**. **Não ligue fan de 12 V no borne de 24 V** — some em segundos.

> ⚠️ **As duas Peltier ficam em SÉRIE.** Meça a resistência do conjunto antes de energizar: deve dar **o dobro** da resistência de uma pastilha isolada. Se der metade, estão em paralelo e cada uma receberá 24 V — o dobro do nominal.

> ⚠️ **Confira a seta de fluxo no corpo de cada fan antes de instalar.** Fan invertida quebra a circulação projetada e é quase impossível perceber sem teste de fumaça.

---

## 30.7 Bitolas do projeto

| Circuito | Tensão | Corrente | Bitola | Tipo |
|---|---:|---:|---|---|
| Entrada AC (L / N / PE) | 127 V CA | **2,4 A** | 1,5 mm² | PP 3 × 1,5 |
| **Ramal R1 na linha** | 24 V | **6,0 A** | **1,00 mm²** ⬆ | **Rígido vermelho** |
| Ramais R2 e R3 na linha | 24 V | ≤ 0,95 A | 0,50 mm² | **Rígido marrom / cinza** |
| **Retorno 0 V na linha** | — | **recalcular para T3 20 A proposto** | **A definir** | **Rígido azul claro** |
| **Saída do P1 → painel (24 V POT)** | 24 V | 6,0 A | **1,5 mm²** | Flexível vermelho/preto |
| Saída do T2 → painel | 5 V | **0,695 A** ⚠️ (limite declarado 0,70 A) | 0,50 mm² | Flexível laranja/preto |
| Saída T3 → BD-AUX (serviços) | 12 V | **1,325 A** estimados | **0,75 mm² legado; revisar** | Flexível amarelo/preto |
| **Ramal T3 → PTC** | 12 V | **4,17 A** estimados | **A definir por cálculo** | **Bloqueado — corte/proteção e retorno não definidos** |
| +24 V serviços do P3 → painel | 24 V | 0,20 A | 0,50 mm² | Flexível vermelho/preto |
| Entrada do BD-0V | — | **7,11 A** | **10 mm²** (borne) | Flexível preto 1,5 mm² |
| Sinais e sensores | 5 V | < 0,05 A | 0,25 mm² | Flexível colorido |

> ⛔ Os cabos do retorno e do novo ramal de 12 V precisam ser recalculados. Os números
> históricos desta tabela não liberam a compra de condutores; avaliar queda, aquecimento,
> agrupamento, terminais e proteção para o modelo exato de T3.

---

## 30.8 Roteiro de energização por trechos

> 🔌 **Energize um trecho por vez, medindo antes de seguir.** Nunca ligue tudo de uma vez na primeira vez.

### Carga de teste

| Ramal | Carga | Corrente esperada |
|---|---|---|
| **R1 (24 V direto)** | 2 lâmpadas automotivas 12 V 55 W **em série**, ou resistor 4,7 Ω 100 W | ~4,6 A |
| T2 (5 V) | Resistor 10 Ω 10 W | 0,5 A |
| T3 (12 V) | Lâmpada automotiva 12 V 21 W | ~1,0 A |

> 💡 **A carga de teste do R1 mudou junto com a arquitetura.** Como o ramal agora é de 24 V, **duas lâmpadas de 12 V em série** formam a carga de teste ideal — e de quebra reproduzem exatamente o arranjo das duas Peltier em série, servindo de ensaio da própria ligação.

### Teste 0 — Inspeção a frio

- [ ] Plugue **fora da tomada**
- [ ] Continuidade do **PE**: pino terra do plugue → carcaça da fonte (< 1 Ω)
- [ ] Isolação: resistência **L–PE** e **N–PE** → alta (MΩ)
- [ ] Resistência **+24 V ↔ 0 V** na subestação → **não pode ser ~0 Ω**
- [ ] **F1 (10 A)**, F2 (2 A), F3 (2 A) instalados — ⚠️ o F1 **não** é mais de 6 A
- [ ] Chave rotativa em "0", disjuntor desligado
- [ ] **Nenhum condutor da linha encostando em outro**; capas íntegras
- [ ] Derivações soldadas e cobertas com termorretrátil

### Teste 1 — Fonte de 24 V (sem carga)

- [ ] Plugue na tomada, **Q0 → ON**, chave rotativa → **1**
- [ ] Medir nos bornes da subestação: **24,0 V ± 0,5 V**
- [ ] Medir na ponta de cada ramal, **no poste P3**: 24,0 V nos três
- [ ] **Queda de tensão** subestação → P3 deve ser **< 0,3 V**
- [ ] Medir **entre cada par de condutores da linha** (R1-R2, R1-R3, R2-R3) → deve dar **0 V** (mesmo potencial). Se der 24 V, um ramal está invertido
- [ ] Chave → "0": tudo desliga. Repetir 3×
- [ ] 10 min ligada sem carga; a fonte não pode esquentar anormalmente

### Teste 2 — Conversores e derivação, com carga resistiva

⚠️ **Ajuste a tensão de saída de T2 e T3 com a saída NO AR, antes de conectar qualquer carga.** O LM2596 sai de fábrica com o potenciômetro em posição arbitrária e pode entregar 20 V. Procedimento em [Doc 02 §2.5](../camada_0_fundamentos/02_arquitetura_de_energia.md).

Um de cada vez, com o respectivo ramal energizado:

- [ ] **T2 (P2)**: com resistor de 10 Ω → **5,10 V ± 0,05 V** e 0,5 A
- [ ] **T3 (P3)**: com lâmpada de 21 W → **12,0 V ± 0,1 V** e ~1,0 A
- [ ] **T3 carregado por 30 minutos**; o corpo do LM2596 deve ficar **abaixo de 80 °C**. É o conversor mais carregado do projeto (65 % do limite) — se passar disso, o dissipador não foi colado ou faltam os furos de ventilação no tubo
- [ ] **P1 (derivação)**: com as 2 lâmpadas em série → **24,0 V ± 0,3 V** e ~4,6 A. ⚠️ Aqui **não há tensão para ajustar** — é passagem direta. Se a tensão cair muito, o problema é bitola ou mau contato na derivação
- [ ] Os **displays dos LM2596** marcando 5,10 V e 12,0 V, visíveis pelas janelas de acrílico
- [ ] O **medidor do P1** marcando 24,0 V e a corrente da carga de teste

### Teste 3 — ~~Crowbars~~ · **eliminado**

Não há mais crowbar no projeto. Em substituição, confirme as proteções que ficaram:

- [ ] **F1 (10 A)**, F2 (2 A) e F3 (2 A) presentes e com os valores corretos
- [ ] Ensaio de curto controlado na saída do **T2**, com a carga de teste: o LM2596 deve **limitar a corrente e/ou desligar por temperatura**, e voltar sozinho ao normal quando o curto for removido

### Teste 4 — Distribuição no painel (sem eletrônica)

> Retire fisicamente Arduino, ESP32, tela ES3C28P, RTC **e a placa PI-1** dos suportes antes deste teste.

- [ ] **BD-POT**: **24,0 V** (após apertar o LIGAR verde; o LED do KM1 acende)
- [ ] **BD-5V**: 5,10 V
- [ ] **BD-AUX**: 12,0 V
- [ ] **BD-24V**: 24,0 V
- [ ] ⚠️ **Confirmar que BD-POT e BD-24V são circuitos diferentes:** acione a emergência. O **BD-POT deve cair para 0 V** e o **BD-24V deve continuar em 24,0 V**. Se os dois caírem, você ligou os dois na mesma origem e o ESP32 vai morrer junto com a potência — perdendo justamente o registro do evento
- [ ] Medir **cada bloco contra o BD-0V** — nenhum pode estar invertido
- [ ] ⚠️ **Medir BD-5V contra BD-POT**: deve dar ~**19 V** (24 − 5). Se der 0 V, você trocou os cabos e vai queimar o Arduino
- [ ] Medir **todas as saídas de cada bloco** — todas devem ter a mesma tensão da entrada

### Teste 4b — Placa de interface PI-1 e pull-downs dos BTS

- [ ] Ensaios de continuidade da PI-1 aprovados **antes** de encaixá-la ([Doc 33 §33.3](33_placa_interface_componentes.md))
- [ ] Com o KM1 fechado, medir o borne `D25` da PI-1: **4,2 V ± 0,3 V**. Com a emergência acionada: **0 V**
- [ ] Com o Arduino fora, medir `R_EN` de cada BTS7960 contra o `GND` dele: **~0 V** com o painel energizado, e **~10 kΩ** de resistência

### Teste 5 — Eletrônica

Recoloque os módulos **um de cada vez**, medindo os 5 V antes de cada inserção.

- [ ] Arduino: LED de power acende, boota
- [ ] Tela ES3C28P acende
- [ ] DNLCB30 + ESP32: LED de power aceso, **3,3 V medidos**
- [ ] SD + RTC: reconhecidos no debug serial

---

## 30.9 ✅ Checklist de aceitação

- [ ] Todos os cabos com **terminal tubular** crimpado nas duas pontas
- [ ] Todos os cabos com **anilha de identificação** nas duas pontas
- [ ] PE contínuo do plugue até a carcaça da fonte
- [ ] Nenhum condutor de 127 V acessível com a subestação fechada
- [ ] **Linha inteiramente com condutores encapados**, nas 4 cores
- [ ] Derivações em janela, **sem cortar a linha**, soldadas e isoladas
- [ ] **F1 (10 A), F2 (2 A) e F3 (2 A)** instalados com os valores corretos — **F4 e F5 não existem mais**
- [ ] ~~3 crowbars Zener~~ — **eliminados do projeto**; nada foi montado no lugar
- [ ] **5 entradas separadas** no painel, uma por tensão
- [ ] **5 blocos de distribuição** ligados e conferidos saída por saída
- [ ] ⭐ **BD-POT e BD-24V confirmados como circuitos independentes** (teste da emergência, §30.8 Teste 4)
- [ ] **KM1** (2 contatos): o `11-14` cortando os **24 V** e o `21-24` fazendo o **selo**
- [ ] **Emergência e STOP em série** com a bobina do KM1, nessa ordem
- [ ] Contato do KM1 confirmado como **≥ 10 A em DC** (a carga é 6,0 A em 24 Vcc)
- [ ] Botão **verde** ligado em paralelo com o contato de selo (`24` → `A1`)
- [ ] ⭐ **Placa PI-1 montada e ensaiada**; **10 kΩ soldados nos 2 BTS7960** — [Doc 33](33_placa_interface_componentes.md)
- [ ] ⭐ **As 2 Peltier em SÉRIE** — resistência do conjunto = 2× a de uma pastilha isolada
- [ ] ⭐ **As 4 fans internas alimentadas pelo BD-AUX (12 V)**, nunca pelo borne de 24 V
- [ ] ⭐ **2 coolers externos** instalados, com os 2 sinais de RPM chegando ao Arduino
- [ ] Testes 0 a 5 aprovados, com **valores medidos anotados**
- [ ] Queda de tensão na linha < 0,3 V
- [ ] Temperatura do **T3** sob carga < 80 °C após 30 min (é o conversor mais carregado)
- [ ] Canaletas fechadas, potência e sinal separados
- [ ] Trimpots dos **2** conversores marcados com esmalte

> 📋 **Anote todos os valores medidos.** Um relatório com tabela de "valor projetado × valor medido" vale muito mais que um só com valores teóricos.

---

📄 **Anterior:** [Doc 20 — Painel](../camada_2_painel/20_painel_projeto_e_layout.md) · **Próximo:** [Doc 31 — Comando e Proteções](31_comando_e_protecoes.md)
