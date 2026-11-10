# Projeto Integrador — V12: suportes físicos e duas fans internas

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

**Data:** 07/11/2026 (revisão V13) · **Status:** geometria validada nos dois validadores, NÃO liberada para fabricação definitiva.

## Dimensões — REVISTAS NA V13 (retrofit para uma pastilha Peltier)

| Item | V12 | **V13** |
|---|---|---|
| Corpo em acrílico (estrutura de 5 mm) | 310 × 210 × 260 mm | **270 × 190 × 200 mm** |
| Cavidade bruta | 300 × 200 × 250 mm · 15,000 L | **260 × 180 × 190 mm · 8,892 L** |
| Volume livre (menos PTC e dissipador) | 14,01 L | **8,35 L** |
| Isolante | EPS 1 mm na face **interna** | **20 mm na face EXTERNA** |
| Envelope com o isolante | — | **310 × 230 × 240 mm** |
| Largura com dutos | 390 mm | **350 mm** |
| Largura máx. com plenums | 422 mm | **382 mm** |
| Área interna (6 faces) | 0,3700 m² | **0,2608 m²** |
| Tampa técnica / traseira fixa | 130 / 120 mm | **125 / 65 mm** |

> 🔄 **Por que encolheu:** o retrofit de custo trocou o kit Peltier duplo por **uma**
> pastilha TEC1-12706. A câmara de 15 L com 1 mm de isolante tinha sido dimensionada
> para o par. Com 8,89 L e 20 mm de isolante, o modelo calcula **−10,8 °C com uma
> pastilha** — a câmara anterior fazia −5,0 °C com duas. O ganho vem de cortar 30 % da
> área de troca e multiplicar o isolante por 20, não da pastilha.
>
> 📌 **O isolante foi para FORA do acrílico.** Por dentro, 20 mm comeriam 40 mm de cada
> eixo da cavidade e quebrariam dutos, bocas e alojamentos — desenhados para 1 mm. Por
> fora, a resistência térmica em série é a mesma (`e/k` não sabe de que lado está) e a
> cavidade fica intacta. Isopor de embalagem serve e custa zero. **Exceção: a porta
> (ISO-05)**, onde o isolante continua por dentro, no vão do batente — por fora
> impediria a porta de fechar rente. Com 20 mm, conferir se o batente ainda deixa o
> EPDM comprimir; se não, reduzir a espessura só na porta.
>
> Detalhes, listas de corte e prévias:
> [`V13_RETROFIT_1_PELTIER/RELATORIO_V13.md`](../painel_interativo/cad_corte/V13_RETROFIT_1_PELTIER/RELATORIO_V13.md).

## 1. Duas ventoinhas de circulação dentro da câmara

**EXATAMENTE DUAS 40 × 40 × 10 mm para os dutos**, além das duas ventoinhas frias do Peltier. Cada uma é presa **na face INTERNA da parede lateral CAM-03**, junto da base, com rotor apontando lateralmente para o respectivo plenum externo. O ar sai pelos dutos de baixo para cima. As duas ventoinhas não ficam dentro dos plenums externos.

- Centro funcional de cada ventilador na lateral: **Y = 90 mm, Z = 29 mm** no sistema interno (Y recentrado na profundidade de 180 mm; o Z não mudou, porque a boca inferior continua em Z 12..46).
- Boca de entrada do duto: **circular Ø34 mm em CORTE na CAM-03**, com 4 furos Ø3,5 mm ao redor, passo entre centros 32 mm, sujeitos a gaxeta e ferragens reais.
- Corpo da fan de 40 mm ocupa aproximadamente Z = 9..49 mm e X próximo à face interna de cada lateral; evitar contato com o revestimento e o piso.
- A conexão fan-lateral exige vedação e acesso para retirar e limpar. Os **alojamentos externos de 56 × 56 mm são plenums de transição sem ventoinha**.
- Boca superior do duto permanece 40 × 40 mm, devolvendo o ar à câmara. Não existe troca intencional com o ar ambiente nesse circuito.

## 2. Base superior do PTC — CAM-12 + CAM-23

A orientação original **PTC soprando PARA BAIXO** foi preservada. Por segurança, a base fica suspensa na zona alta, em vez de apoiar um aquecedor sobre o piso com isopor.

- **CAM-12**: plataforma removível em acrílico **190 × 100 × 5 mm**, X = 35..225, Y = 30..130, Z = 165..170 mm. *(V12: 230 × 120, Z 225..230.)*
- **CAM-23**: **16 placas 25 × 25 × 5 mm** que compõem **4 blocos de 25 × 25 × 20 mm**. Centro de cada pilha coincide com um tirante M4 de ROD_X/ROD_Y.
- Cada bloco deve ser mecanicamente atravessado por tirante, com arruelas e folga isolante apropriadas. **Não confiar somente em colagem ou EPS como suporte estrutural.**
- **CAM-13**: chapa metálica **140 × 80 × 2 mm**; **CAM-14**: escudo **160 × 80 × 1 mm**; grampos CAM-16 (12 mm de largura, profundidade igual à do CAM-13). *(V12: 160 × 90 e 180 × 90.)*
- Os furos dos tirantes no CAM-13 passaram a **derivar de ROD_X/ROD_Y** em vez de cotas escritas à mão (17/143/73 na V12, dimensionadas para a câmara de 300 mm de largura).
- **O PTC encolheu com a câmara:** nominal **70 × 30 × 20 mm**, de **12 V / 15 W** (V12: 110 × 30 × 20, 80 W / 24 V). Continua dimensão de estudo até medir a peça comprada.
- ⭐ **A proteção térmica mudou de natureza.** O modelo calcula o pior caso com o controle em falha, PWM travado em 100 %: **66 °C a 25 °C de ambiente** (71 °C a 30 °C), contra os 213 °C que um PTC de 80 W produziria nesta câmara. Com 15 W a proteção passou a estar **no dimensionamento**, abaixo do limite prático do PMMA — e não num termostato. Ver [Doc 31 §0](../camada_3_eletrica/31_comando_e_protecoes.md). O jato quente ainda não pode atingir isopor ou acrílico sem proteção, e 66 °C ainda queima a mão.

## 3. Base das lâmpadas — CAM-24 e CAM-25 — e o berço que tomou o lugar delas

> 🔴 **REVISÃO DE 31/10/2026 — as lâmpadas saíram do projeto.** O dispositivo
> sob ensaio não é mais 2 × W5W: são **8 posições de LED em 12 V**, em duas
> placas de 95 × 75 mm. Toda a parte de soquete e de lâmpada desta seção está
> **retirada**; o que fica é a cantoneira CAM-24, reaproveitada como apoio do
> berço das placas. O caminho completo está em
> [`../placa_leds/PLACA_LEDS.md`](../placa_leds/PLACA_LEDS.md) §9.

- **CAM-24 (mantida, recotada na V13):** quatro cantoneiras de alumínio, chapa plana **80 × 25 × 2 mm**, dobra 90° em X25 (aba vertical 25, horizontal 55); duas peças por lateral e **dois pontos M4 na parede por cantoneira**. Fixação lateral: centros em Y = **30 e 90 mm** e Z = **55 mm**, dois furos de parede por suporte com afastamento de 12 mm no eixo de profundidade. *(V12: 90 × 25, Y 35/105, Z 110.)* Ver CAM-03 e ISO-03 no DXF.
- **CAM-26 (otimizada — tiras aerodinâmicas, recotada na V13):** suporte das duas placas de ensaio em **duas tiras/barras chatas de alumínio (190 × 20 mm)**, substituindo a antiga chapa maciça dobrada. As tiras são parafusadas nas **quatro cantoneiras CAM-24** (furos Ø4,5 mm para M4 a 10 e 180 mm de X), e as duas placas são fixadas com **espaçadores roscados M3 de 8 a 10 mm**.
  ⚠️ **Dois pontos a conferir na V13:** (a) as tiras caíram de 210 para **190 mm** — o item ELE-07 da lista tem de ser recortado nessa medida; (b) as placas de ensaio são as **ELE-04 de 90 × 70 mm** (duas lado a lado = 180 mm, com 5 mm de folga de cada lado na tira de 190). O texto anterior falava de placas de 95 × 75 mm, medida que não corresponde à placa ilhada de 7 × 9 cm efetivamente comprada.
  ⭐ **Passagem de ar 100% desobstruída:** A antiga chapa dobrada atuava como uma barreira física que bloqueava o fluxo de ar vertical descendo em direção às bocas dos dutos. Com as duas tiras finas e espaçadores M3:
  1. O ar de convecção forçada circula livremente pela frente, pelas laterais e por trás das placas, refrigerando os resistores e eliminando qualquer risco de zonas mortas de temperatura.
  2. Os espaçadores mantêm o verso das PCBs isolado das barras condutoras (zero risco de curto nas soldas).
  3. Elimina a necessidade de corte a laser especial e dobra em prensa: duas barras chatas cortadas com serra e furadas em bancada na própria oficina do SENAI.
- **CAM-25 (retirada deste documento, mas AINDA PRESENTE NO CAD):** antiga bandeja de lâmpadas. O suporte por tiras CAM-26 ocupa o vão, agora em **Z 55 mm**, com fixação direta nas cantoneiras CAM-24.
  🔴 **DIVERGÊNCIA ABERTA, anterior ao retrofit:** este documento declarou a CAM-25 retirada em 31/10/2026 e substituída pela CAM-26, mas **o gerador de CAD continua desenhando a CAM-25** (ela está na tabela POSES e na lista de corte, inclusive na V13) e **a CAM-26 não existe no CAD**. A V13 recotou a CAM-25 para 190 × 80 em vez de apagá-la, para não remover peça sem decisão explícita. **Decidir antes do corte:** apagar a CAM-25 do gerador e criar a CAM-26, ou voltar a usar a bandeja. Enquanto isso, não cortar nenhuma das duas.
- **CAM-15 (retirada na V12):** suporte de lâmpada no teto, da V11. **Não reutilizar o código.** CAM-07 continua sendo a porta; CAM-18/19 continuam sendo as peças das comportas.
- Passagens **P1 PTC**, **P2 fans** e **P4 sensores** na parte traseira fixa CAM-04: apenas GRAVACAO, sem furos definitivos. ⚠️ A gravação **P3 LÂMPADAS** não vale mais — o que atravessa a parede agora são **8 positivos** (PG13,5) e **8 retornos** (PG11), e não dois pares de lâmpada.

## 4. Peltier, calha, cabos e sensores

- **Pastilha Peltier única** (V12: kit duplo), superior traseira, faixa X **75..185** e Z **100..175** mm *(V12: 95..205 e 160..235)*. Duas fans frias 40 × 40 mm (adicionais às fans dos dutos), distância centro-centro **50 mm só como referência**, não medição do kit.
- **CAM-05 e ISO-09 continuam BLANK**, somente perímetro em CORTE. Nunca furar o kit antes de medir.
- CAM-17 calha inox e CAM-22 apoios preservados, dreno traseiro pendente de adaptação medida.
- Passagens **P1 PTC**, **P2 fans** e **P4 sensores** na parte traseira fixa CAM-04: apenas GRAVACAO, sem furos definitivos.
- **Sensores recolocados na V13.** S1 foi para **X40, Y130, Z70** — fora da projeção do berço (que fica em Z 55) e fora da calha de condensado em X (a calha vai de X 60 a 210). S2 ficou no retorno, logo abaixo da boca superior do duto; S3 colado sob o PTC. *(Na V12 o S2 estava em Z 210, cota que já não existe na altura de 190 mm.)* Ver `V13_RETROFIT_1_PELTIER/parametros_v13.py`.
- **Calha de condensado e dreno desceram** com a pastilha: calha em **Z 88** (V12: 148), X 60..210, Y 105..175; dreno na parede em **Z 80** (V12: 140), entre a junta da traseira fixa (65) e a base da calha.
- Painel preservado **600 × 800 × 250 mm** com quatro trilhos; fontes, fusíveis, relés e **os módulos MOSFET (que substituíram as BTS7960)** externos ao volume térmico. O INA219 do ramal de 12 V também fica no painel, não na câmara.

## 5. Corte e segurança

**Ainda NÃO liberar para fabricação definitiva:** kit Peltier e sua tampa, passagem real do dreno, suporte real do PTC/grampos e temperaturas locais, alojamento dos soquetes, fixação real das fans, prensa-cabos, dobra das cantoneiras, dobra da calha e desempenho 5–50 °C. Abertura circular lateral e M3 das ventoinhas V12 são dimensões nominais típicas: conferir o fan adquirido, para evitar trincas/folgas no acrílico.

Validar a **ficha de reação ao fogo do isopor de 20 mm** (nenhum dos três — EPS, EPS-F, XPS — é incombustível) e não considerar fita de alumínio como isolamento térmico contra contato com o PTC. A temperatura do ar a 50 °C não limita o ponto mais quente do PTC.

> ⚠️ **Pendência nova criada pela V13:** com o isolante por fora, **o recorte do kit
> Peltier na tampa técnica atravessa 20 mm de isopor além dos 5 mm de acrílico**. O
> dissipador quente tem de vencer essa espessura toda. CAM-05 e ISO-09 continuam
> BLANK (só perímetro em CORTE, abertura apenas gravada) — e medir o kit antes de
> cortar passou a ser ainda mais crítico.
