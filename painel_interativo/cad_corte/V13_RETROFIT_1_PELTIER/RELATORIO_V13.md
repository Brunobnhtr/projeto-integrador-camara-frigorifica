# V13 — Retrofit para UMA pastilha Peltier

**07/11/2026 · NÃO LIBERADO PARA CORTE**

Base: V12 (suportes do PTC, bandeja e ventoinhas internas). Motivo da revisão:
o **retrofit de custo** de 07/11/2026 cortou a lista de compras de R$ 1.227,77
para R$ 383,34, e duas das trocas mudam a física da câmara:

- **CAM-01:** kit Peltier duplo (2× TEC1-12706 em série) → **uma** pastilha TEC1-12706.
- **CAM-03:** aquecedor PTC de 50 W → **15 W**.

A câmara de 15,0 L com 1 mm de isolante foi dimensionada para o par de pastilhas.
Trocar a peça sem redesenhar a câmara deixaria o ensaio de refrigeração sem
margem. Esta revisão redimensiona a câmara para a nova fonte de frio.

---

## 1. Geometria

| Item | V12 | **V13** |
|---|---|---|
| Cavidade interna bruta | 300 × 200 × 250 | **260 × 180 × 190** |
| Volume bruto | 15,00 L | **8,89 L** |
| Volume livre (menos PTC e dissipador) | — | **8,35 L** |
| Corpo externo (acrílico) | 310 × 210 × 260 | **270 × 190 × 200** |
| Largura com dutos | 390 | **350** |
| Largura máx. com alojamentos | 422 | **382** |
| Área interna (6 faces) | 0,3700 m² | **0,2608 m²** |
| Isolante | 1 mm, face **interna** | **20 mm, face EXTERNA** |
| Envelope com isolante | — | **310 × 230 × 240** |
| Tampa técnica | 130 | **125** (traseira fixa 65) |

### Por que o isolante foi para fora

20 mm por dentro consumiriam 40 mm de cada eixo da cavidade e quebrariam dutos,
bocas e alojamentos de ventoinha, todos desenhados para 1 mm. Por fora, a
resistência térmica em série é a mesma — `e/k` não sabe de que lado está — e a
cavidade fica intacta. Na prática também é mais fácil: isopor de embalagem de
20–30 mm, colado nas faces externas, custa zero.

A única exceção é a **porta (ISO-05)**, onde o isolante continua do lado de
dentro, no vão do batente: por fora impediria a porta de fechar rente. Com 20 mm
é preciso conferir se o vão do batente ainda deixa o EPDM comprimir; se não,
reduzir a espessura **só na porta**.

---

## 2. Desempenho térmico calculado

Modelo: `termica_v13.py` (cópia de `termica.py` com `N_TEC = 1` e lendo
`parametros_v13`). Ambiente 25 °C, ventoinhas ligadas, 8 posições de ensaio
dissipando 0,12 W cada.

| Grandeza | V12 (15 L, 1 mm, **2** pastilhas) | **V13 (8,9 L, 20 mm, 1 pastilha)** |
|---|---|---|
| UA das paredes + pontes | 1,46 W/K | **0,441 W/K** |
| Equilíbrio frio | −5,0 °C | **−10,8 °C** (ΔT 35,8 K) |
| Carga térmica no equilíbrio | — | 18,8 W |
| PTC para manter +50 °C | 33,4 W | **8,1 W** |
| PTC para manter +60 °C | 48,0 W | **12,5 W** |

**A câmara nova com UMA pastilha é mais fria que a antiga com DUAS.** O ganho não
vem da pastilha: vem de cortar a área de troca em 30 % e multiplicar o isolante
por 20.

A 30 °C de ambiente o equilíbrio frio é −6,7 °C. Sem as ventoinhas, −9,8 °C
(o modelo já penaliza o lado frio em 6× quando a ventoinha para).

---

## 3. O aquecedor: 50 W → 15 W, e por que não 30 W

A primeira escolha foi 30 W, por analogia com a folga de 2,3× que os 80 W do
projeto original davam na câmara de 15 L. **O cálculo reprovou.**

| PTC | Pior caso sem controle (amb. 25 °C) | Pior caso (amb. 30 °C) |
|---|---|---|
| 30 W | **100 °C** | 105 °C |
| 15 W | **66 °C** | 71 °C |

Com UA de 0,441 W/K, 30 W sem controle levam o ar a 100 °C — **pior que os 80 W
na câmara grande**, que paravam em 81 °C, e no limite de amolecimento do
acrílico. Menos volume e mais isolante cortam a potência necessária junto: a
margem de potência virou risco em vez de segurança.

Com 15 W, manter +60 °C exige 12,5 W (sobra controlável por PWM) e o pior caso
sem controle para em 66 °C. Bônus: a corrente cai de 4,17 A para **1,25 A** em
12 V, o que alivia o módulo MOSFET (POT-04, que substituiu a ponte-H BTS7960) e
o fusível F3.

`PTC_POT_W = 15.0` e `PTC_V = 12.0` em `parametros_v13.py`.

---

## 4. Peças que mudaram de cota

Tudo que estava centrado na largura de 300 foi recentrado em 260, e a cadeia
vertical foi recalculada para 190 mm de altura.

| Peça / parâmetro | V12 | **V13** | Motivo |
|---|---|---|---|
| Faixa do kit Peltier (X) | 95..205 | **75..185** | recentrada em 260 |
| Faixa do kit Peltier (Z) | 160..235 | **100..175** | cabe na altura nova |
| PTC (L × P × A) | 110 × 30 × 20 | **70 × 30 × 20** | aquecedor menor |
| PTC (Y) | 75 | **40** | abre espaço para a calha atrás |
| CAM-12 plataforma do PTC | 230 × 120 | **190 × 100** | cavidade menor |
| CAM-13 suporte do PTC | 160 × 90 | **140 × 80** | idem |
| CAM-14 escudo | 180 × 90 | **160 × 80** | idem |
| CAM-24 cantoneira | 90 × 25 | **80 × 25** | alcance 45 + borda 10 |
| CAM-25 bandeja | 210 × 90, Z 110 | **190 × 80, Z 55** | 2 placas de 90 × 70 (ELE-04) |
| Calha de condensado (Z) | 148 | **88** | segue o Peltier rebaixado |
| Dreno na parede (Z) | 140 | **80** | entre a junta (65) e a calha (88) |
| Comporta de renovação | 80 × 40 (quadro 110 × 70) | **60 × 25 (quadro 90 × 45)** | o quadro de 70 não cabia na traseira fixa de 65 |
| Tirantes M4 (X, Y) | 87/213, 72/128 | **75/185, 50/100** | recentrados |
| Passagens de cabo (Z) | 28 e 96 | **20 e 45** | Z 96 cairia na tampa REMOVÍVEL |
| Sensores S1/S2/S3 | cotas de 300×200×250 | recolocados | S2 estava em Z 210, fora da altura nova |

### Cotas que estavam fixas no código

Várias cotas da V12 estavam escritas à mão, dimensionadas para a câmara de
300 × 200 × 250: os furos dos tirantes no CAM-13 (`17, 143, 73`), os furos da
bandeja (`10, 200, 80`), os rasgos dos soquetes e os centros das posições.
Na V13 **todas derivam dos parâmetros**, então a próxima mudança de tamanho não
volta a deixar furo fora de peça.

---

## 5. Material de corte

| Material | V12 | **V13** | Diferença |
|---|---|---|---|
| Acrílico cristal | 1,142 m² | **0,877 m²** | −23 % |
| Acrílico branco | 0,075 m² | **0,049 m²** | −34 % |
| Alumínio | 0,1069 m² | **0,0926 m²** | −13 % |
| Inox | 0,0149 m² | **0,0143 m²** | −4 % |
| Isopor EPS | 0,843 m² a 1 mm | **0,654 m² a 20 mm** | menos área, 20× a espessura |

33 peças na câmara, 6 no painel, 27 prévias PNG.

---

## 6. Validação

| Validador | Resultado |
|---|---|
| `valida_cad_v13.py` | **0 erros, 0 avisos** em 2.171 verificações; 15 de 15 testes negativos detectados |
| `validar_integracao_v13.py` | **43 OK, 0 falhas** |

Saídas salvas em `valida_cad_saida_v13.txt` e `validacao_integracao_v13.txt`.

### Bug corrigido no `cad_lib.py`

O laço de gravação do `cad_lib.py` não tinha ramo para o tipo `"circ"`: as
tuplas `('circ', x, y, d)` eram aceitas pelos geradores e **descartadas em
silêncio**. Por isso CAM-04, CAM-05, ISO-04, ISO-09 e PNL-05 saíam sem nenhuma
marca de referência de passa-cabo, dreno ou soquete — e cinco verificações de
integração falhavam. O ramo foi adicionado. **A correção vale para a V11 e a V12
também**, que tinham o mesmo problema sem que as saídas salvas mostrassem.

---

## 7. O que continua pendente

1. **Medir o kit Peltier real antes de cortar a tampa técnica.** O recorte na
   CAM-05 e na ISO-09 segue apenas **gravado**, não cortado. Agora é mais
   crítico: o dissipador quente tem de atravessar 20 mm de isopor além dos 5 mm
   de acrílico.
2. **Conferir a variação do PTC comprado.** O anúncio escolhido (CAM-03) tem
   110 V e 220 V no mesmo produto; tem de ser a de 12 V, e de 10 a 20 W.
   As cotas `PTC_W, PTC_D, PTC_H = 70, 30, 20` são hipótese até a peça chegar.
3. **Vão do batente da porta com 20 mm de isolante** (seção 1).
4. **CAM-25 ainda se chama "bandeja de lâmpadas W5W"**, nome herdado da V8. A
   carga do ensaio são as 8 posições de LED em duas placas ilhadas de 90 × 70 mm
   (ELE-04). Inconsistência de nome anterior a esta revisão, registrada aqui;
   a geometria já foi dimensionada para as placas.
5. **Vazão de renovação caiu** com a comporta de 60 × 25. Ela só abre fora do
   ensaio em regime, mas o tempo de renovação não foi recalculado.
