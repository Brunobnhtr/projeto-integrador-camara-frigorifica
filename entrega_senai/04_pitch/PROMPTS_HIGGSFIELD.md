# Pitch: prompts de edição do Higgsfield

> Para quem edita os vídeos. Vocês gravam as cenas de verdade, com objetos improvisados (veja o [`ROTEIRO_PITCH.md`](ROTEIRO_PITCH.md)); aqui está o que pedir ao Higgsfield para trocar em cada plano.

## 1 · Como editar

1. Abram a gravação escolhida do plano na ferramenta de **edição de vídeo** do Higgsfield (vídeo para vídeo).
2. Colem **a frase de manter** (abaixo), **o prompt do plano** e **o prompt de estilo**, nessa ordem.
3. Confiram o resultado: os rostos e a boca precisam continuar iguais aos da gravação. Se mudaram, reforcem a frase de manter ou diminuam a intensidade da edição.
4. **TV e tablet:** a tela fica verde de propósito; a gravação de tela do site entra depois, no CapCut (*Chroma key*).
5. O **plano 1** é o único **gerado do zero** (não tem gravação).

**Frase de manter** (vai em todos os planos com gente):

```
Keep the real people exactly as filmed: faces, identity, lip movement, gestures, body positions, walking path and timing. Do not change who is speaking or when.
```

**Prompt de estilo** (vai no fim de todos):

```
cinematic industrial look, cold blue light with amber accents, anamorphic 35mm lens, shallow depth of field, 24 fps, moderate contrast, steel grey and petrol blue palette
```

## 2 · Figurino de cada personagem

| Personagem | Papel | Figurino que o Higgsfield aplica | Postura em cena |
|---|---|---|---|
| **Bruno Garro Alves** | abre e fecha; o valor | polo azul-marinho, crachá, calça cinza | líder: fala para a câmera, gestos abertos |
| **Gilberson do Valle** | o problema | jaleco branco sobre camiseta cinza | sério, preocupado, ritmo mais lento |
| **Leonardo Efísio da Silva** | a solução | camisa azul-clara, mangas dobradas | o "aha": energia, sorriso na virada |
| **Pedro H. B. Inacio da Silva** | como funciona | colete de segurança cinza, camiseta preta | técnico: aponta, mostra peças, fala com as mãos |
| **Tauan Canuto Ribeiro** | os resultados | polo cinza-chumbo, crachá | confiante, mostra a tela para a câmera |


## 3 · Estética

**Estética:** cinema industrial, luz fria azulada com acentos âmbar, lente de 35 mm,
profundidade de campo rasa, 24 fps. Paleta: azul-petróleo, cinza-aço e o verde e o vermelho
dos indicadores.

## 4 · Prompt de cada plano

### Plano 1 · Abertura: a falha que ninguém vê (0:00–0:14)

- **Tipo:** gerar do zero (sem gravação)
- **Câmera:** *Crane down* na fachada (3 s), corte, *Dolly in* lento até o visor da câmara (8 s), corte seco para o LED.

```
empty industrial thermal test laboratory at night, wall clock shows 3:00, slow push-in to the glass window of a stainless steel climatic test chamber with 50 green-lit circuit boards on racks, one LED flickers and goes dark, no people, silence, cold blue light
```

### Plano 2 · Gilberson: o problema (0:14–0:34)

- **Tipo:** editar a gravação
- **Câmera:** *Handheld* sutil, começa em plano médio e fecha em plano americano.

```
Replace the room with an industrial thermal test laboratory at early morning, dim cold blue light. Replace the cabinet he opens with a stainless steel climatic test chamber with a glass window and racks of green circuit boards inside. Replace the object he takes out with a green circuit board with a small LED. Replace the notebook with a clipboard holding a test report stamped "DESCARTADO" in red. Dress him in a white lab coat over a grey t-shirt with an ID badge.
```

### Plano 3 · Leonardo: a virada (0:34–0:56)

- **Tipo:** editar a gravação
- **Câmera:** *Orbit* lento (meia volta) ao redor de Leonardo, terminando com a TV atrás dele.

```
Replace the room with a bright clean industrial test laboratory; the overhead lights switch on row by row when he snaps his fingers. Replace the green area on the wall with a 75-inch TV (screen left green for compositing). Replace the small object he takes from his pocket with a small ESP32 microcontroller board. Dress him in a light blue shirt with rolled sleeves and an ID badge. Add a slow orbit camera movement.
```

### Plano 4 · Pedro: como funciona (0:56–1:26)

- **Tipo:** editar a gravação
- **Câmera:** *Macro dolly* pelos disjuntores (4 s), depois plano médio de Pedro no painel, depois *pan* acompanhando-o até a TV.

```
Replace the cabinet with an open grey industrial electrical panel full of DIN rail circuit breakers, contactors and neat wiring. Replace the object he holds up with a small grey energy meter module. Replace the green area on the wall with a 75-inch TV (screen left green for compositing). Dress him in a grey safety vest over a black t-shirt, with safety gloves. Industrial lighting.
```

### Plano 5 · Tauan: os resultados (1:26–1:56)

- **Tipo:** editar a gravação
- **Câmera:** *Over-the-shoulder* sobre o tablet (o espectador vê a tela), depois *push-in* lento no rosto de Tauan.

```
Replace the room with an industrial test laboratory workbench. Replace the green rectangle he holds with a modern tablet (screen left green for compositing). Dress him in a charcoal polo shirt with an ID badge. Add a slow push-in on his face at the end.
```

### Plano 6 · Bruno: o valor (1:56–2:20)

- **Tipo:** editar a gravação
- **Câmera:** começa em plano próximo de Bruno e faz um *dolly out* lento, revelando os outros quatro atrás dele, em semicírculo.

```
Replace the room with a bright industrial thermal test laboratory, a climatic chamber and a large wall TV behind them. Dress the man in front in a navy polo with an ID badge and grey trousers; dress the four people behind him in the same outfits as the other scenes (white lab coat, light blue shirt, grey safety vest, charcoal polo). Add a slow camera pull-back.
```

### Plano 7 · Fechamento (2:20–2:40)

- **Tipo:** editar a gravação
- **Câmera:** celular **na horizontal, no tripé**, na altura dos olhos, a 3 m. Enquadramento: os cinco da cabeça ao joelho.

```
Replace the room with the same bright industrial thermal test laboratory. Keep the five people in the same positions; dress them as in the other scenes (from left: white lab coat, light blue shirt, navy polo, grey safety vest, charcoal polo), all with ID badges.
```
