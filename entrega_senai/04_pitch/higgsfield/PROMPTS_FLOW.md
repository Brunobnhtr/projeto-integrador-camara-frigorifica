# Prompts para o Google Flow (Veo 3.1): falas com a pessoa no laboratório

**Atualizado em 03/12/2026 às 14:07** · se esta data estiver velha, feche a aba e abra o arquivo de novo.
Arquivo único: `entrega_senai/04_pitch/higgsfield/PROMPTS_FLOW.md` (não existe outra cópia).

## Índice

| Pessoa | Pedaço | Fala | Status |
|---|---|---|---|
| Bruno | B1 | Como o painel e a câmara já existem, a modernização custa cerca de cinco mil reais, | ✅ gerado |
| Bruno | B2 ⭐ | uns cem reais por posição, e cada ensaio salvo economiza horas de máquina e de mão de obra. | ✅ gerado |
| Bruno | B3 | Além disso, o gêmeo digital é uma ferramenta de treinamento, sem risco nenhum. | ✅ gerado |
| Bruno | B4 ⭐ | Somos a equipe de Eletrotécnica da Firjan SENAI. | ⬜ falta |
| Gilberson | G1 ⭐ | Foi esse desafio que a Ensaios e Controle Tech nos trouxe: cabine comandada por Arduino, | ✅ gerado (versão de 3 partes; pausas cortadas na edição) |
| Gilberson | G2 | mas sem monitoramento remoto e sem registro. A falha só aparece no fim do ciclo e o ensaio inteiro é refeito. | ✅ gerado (idem; este bloco novo só se quiserem refazer) |
| Pedro | P1 ⭐ | Cada um dos dispositivos tem seu próprio disjuntor e um medidor de energia. | ⚠️ refazer em Quadros para vídeo com `PEDRO_INICIO_P1.png` (com ingredientes o Veo errou o cenário 2 vezes) |
| Pedro | P2 | O ESP trinta e dois, ele capta os dados enviados no medidor de energia utilizando a rede RS quatrocentos e oitenta e cinco | ⬜ falta |
| Pedro | P3 | e passa esses dados para um dashboard ao vivo. | ⬜ falta |
| Pedro | P4 | No painel de controle, o botão de emergência e o limitador de tensão ficam diretamente ligados a eles para risco de travamento no software. | ⬜ falta |
| Tauan | T1 ⭐ | Na simulação, o controle segurou o desvio de menos meio grau. Dos cinquenta produtos testados, | ⬜ falta |
| Tauan | T2 | exatamente dois foram encontrados com defeito, com hora, motivo e data. | ⬜ falta |
| Leonardo (em off) | V1 | A nossa proposta: manter o Arduino no controle | ⚠️ refazer com o último quadro `LEO_FIM_V1_MONTADO.png` |
| Leonardo (em off) | V2 | e acrescentar um ESP trinta e dois para a conectividade. | ⬜ falta · ingredientes = `painel interno.png` + fotos das placas |
| Leonardo (em off) | V3 | E, como a cabine real não pode parar, construímos primeiro um gêmeo digital, | ⬜ falta |
| Leonardo (em off) | V4 | uma réplica 3D completa, com peças comerciais reais. | ⬜ falta |

⭐ = pedaço com a pessoa na tela no `PLANO_CINEMA.md`. Os outros também valem, se quiserem a pessoa na tela por mais tempo.

## Como usar
1. No Flow: **Ingredientes para vídeo** (*Ingredients to Video*), modelo **Veo 3.1 – Fast** (o Quality não aceita ingredientes), formato **16:9**.
2. Ingredientes (até 3 imagens):
   - **Foto 1, rosto de frente:** do peito para cima, olhando para a câmera, luz de dia, sem filtro, sem boné, sem óculos escuros.
   - **Foto 2:** outra do rosto (de 3/4 ou de frente com outra luz).
   - **Foto 3, o laboratório vazio:** a do título de cada pessoa. Bruno e Tauan: `referencias/LAB_REFERENCIA.png`;
     Gilberson: `referencias/lab_antes_ref.png`. **Pedro: não usa ingredientes**; veja a seção dele (Quadros para vídeo).
     **Leonardo: não aparece**; a proposta é em off, com planos de imagem (veja a seção dele).
   **Regra do cenário:** o prompt só cita o que aparece na foto 3. Se o texto pede algo que não está na foto
   (foi o caso do armário aberto no 1º Pedro), o Veo descarta a foto e inventa outro laboratório.
3. Cole o bloco inteiro do pedaço, de `SHOT:` até `watermarks.`. Gere 2 variações e baixe a melhor.
4. Emende os pedaços da mesma pessoa no Flow com **Estender** (*Extend*), como no B1+B2+B3: cada pedaço começa onde o anterior terminou.
   **Regra dos pedaços:** cada vídeo do Flow tem ~8 s fixos, então cada pedaço tem ~16–20 palavras (o Veo fala ~2,6 palavras/s).
   Pedaço com pouca fala faz o Veo inventar caminhada e pausa (foi o que aconteceu no 1º Gilberson: 4,7 s de silêncio).
   Quando um pedaço é curto de propósito, o fim já vem roteirizado como "Silent: …" para o Veo não improvisar.
5. Salve em `04_pitch/video gemini/` com o nome da pessoa (ex.: `pedro.mp4`). Depois a voz do Veo é trocada pela voz real
   (`videos/audio_tratado/`) e o tempo é acertado pela forma de onda.

Os números estão por extenso para o Veo pronunciar certo; a legenda continua com os números.
Cada prompt já trava: pessoa começando parada e ereta, câmera estável sem girar, gesto em cada palavra-chave, roupa fixa,
sem relógio, sem logotipo, árvores na janela (não prédios), sem legenda.

---

## Bruno (ingrediente 3 = `referencias/LAB_REFERENCIA.png`)

Fala do valor em 3 pedaços emendados (B1 → B2 → B3) e o fechamento (B4), que é outra cena.

### B1 · 1º trecho da fala do valor
"Como o painel e a câmara já existem, a modernização custa cerca de cinco mil reais,"

```
SHOT: one continuous 8-second shot, cinematic and steady, photorealistic, natural colors, filmed inside the laboratory shown in the reference image.

SET: the laboratory from the reference photo, exactly as it is. From the camera's point of view: on the left, large windows with green trees outside and a big TV on a black stand showing a blue monitoring dashboard with a grid of 50 small squares; on the back wall, the navy blue sign "LABORATÓRIO DE ENSAIOS TÉRMICOS"; in the center, the white climatic test chamber with a glass door and small devices with green LEDs inside; on the right, two light grey electrical cabinets: the left one is the control panel with a red emergency button and colored pilot lights, the right one is the measurement cabinet. Glossy light grey epoxy floor with yellow safety lines.

LIGHTING: bright, soft daylight from the windows plus cool white ceiling LED panels; clean, even exposure, gentle shadows, no flicker.

LAYOUT LOCK: the laboratory reference image IS the set. Recreate it faithfully, pixel for pixel in spirit: same room, same walls, same windows, same sign, same equipment, same colors, same positions, same sizes. The first frame shows the same view as the reference image, with the man added on the open floor; the camera stands where that photo was taken and looks in the same direction, toward the back wall. Anything that is not visible in the reference image does not exist: do not invent another room, benches, desks, shelves, cabinets or machines, and do not add, duplicate, move, resize or bring anything closer to the camera. The man moves only on the open floor in front of the equipment and points at things where they already are.

SUBJECT: an ordinary technician, the same man shown in the person reference images (same face shape, skin tone, bald head, eyebrows, nose and mouth. He is about 35 years old, medium build). He stands tall with a straight back, shoulders relaxed and level, chin up, head upright. He never hunches, never leans forward, never looks down at the floor.

WARDROBE: plain navy blue short-sleeve polo shirt with no logo and no text on it, dark lanyard with a white ID badge on his chest, grey work trousers, black shoes, bare wrists (no watch, no bracelet, no rings).

CAMERA: 35 mm lens, eye level (about 1.6 m), horizon perfectly level. Smooth, slow camera dolly (no rails, tracks or camera equipment visible anywhere), no handheld shake, no rotation, no orbit, no sudden zoom. Framing: medium-wide, the man visible from the knees up, with the equipment behind him.

ACTION, BEAT BY BEAT:
[0–1 s] The shot opens with the man ALREADY STANDING STILL, upright and relaxed, in front of the grey control cabinet on the right side of the frame, facing the camera. He looks into the lens, gives a slight friendly smile and starts speaking. On the word "painel" he turns his head and lifts his right hand, palm open, toward the control cabinet beside him, then looks back at the lens.
[2–4 s] On "e a câmara já existem" he walks calmly to the left of the frame, three natural steps with upright posture and relaxed arms, toward the white climatic chamber; while walking he keeps his shoulders and face turned toward the camera. He gestures with an open hand at the chamber's glass door. The camera trucks left at the same speed, keeping him the same size in the frame.
[4–7 s] He stops in front of the climatic chamber, slightly right of the center of the frame, turns his body square to the camera, feet apart at shoulder width, hands relaxed in front of his waist. Looking straight into the lens, he says "a modernização custa cerca de cinco mil reais," with a small confident nod on "cinco mil reais". The camera stops and settles.
[7–8 s] He holds the position and a calm, confident look into the lens, mouth closed. The camera stays still.

DIALOGUE (Brazilian Portuguese, Rio de Janeiro accent, calm and confident, natural pace, natural relaxed lip movement, not exaggerated; he starts speaking right away and speaks continuously, without long pauses): He says this line exactly once, word for word, without repeating any word and without adding words: "Como o painel e a câmara já existem, a modernização custa cerca de cinco mil reais,"

AUDIO: only his voice, soft footsteps on the epoxy floor and a quiet laboratory hum. No music.

AVOID: a different or redesigned laboratory, lab benches, workbenches, hunched or bent posture, tilted head, looking down, crooked walk, entering the frame mid-step, camera rotation or orbit, handheld shake, duplicated or extra furniture, extra desks, extra cabinets, new equipment in the foreground, rails or tracks on the floor, visible camera equipment, logos or text on his clothes, wristwatch, city buildings outside the windows, extra people, subtitles, captions, on-screen text, watermarks.
```

### B2 ⭐ · 2º trecho
"uns cem reais por posição, e cada ensaio salvo economiza horas de máquina e de mão de obra."

```
SHOT: one continuous 8-second shot, cinematic and steady, photorealistic, natural colors, filmed inside the laboratory shown in the reference image.

SET: the laboratory from the reference photo, exactly as it is. From the camera's point of view: on the left, large windows with green trees outside and a big TV on a black stand showing a blue monitoring dashboard with a grid of 50 small squares; on the back wall, the navy blue sign "LABORATÓRIO DE ENSAIOS TÉRMICOS"; in the center, the white climatic test chamber with a glass door and small devices with green LEDs inside; on the right, two light grey electrical cabinets: the left one is the control panel with a red emergency button and colored pilot lights, the right one is the measurement cabinet. Glossy light grey epoxy floor with yellow safety lines.

LIGHTING: bright, soft daylight from the windows plus cool white ceiling LED panels; clean, even exposure, gentle shadows, no flicker.

LAYOUT LOCK: the laboratory reference image IS the set. Recreate it faithfully, pixel for pixel in spirit: same room, same walls, same windows, same sign, same equipment, same colors, same positions, same sizes. The first frame shows the same view as the reference image, with the man added on the open floor; the camera stands where that photo was taken and looks in the same direction, toward the back wall. Anything that is not visible in the reference image does not exist: do not invent another room, benches, desks, shelves, cabinets or machines, and do not add, duplicate, move, resize or bring anything closer to the camera. The man moves only on the open floor in front of the equipment and points at things where they already are.

SUBJECT: an ordinary technician, the same man shown in the person reference images (same face shape, skin tone, bald head, eyebrows, nose and mouth. He is about 35 years old, medium build). He stands tall with a straight back, shoulders relaxed and level, chin up, head upright. He never hunches, never leans forward, never looks down at the floor.

WARDROBE: plain navy blue short-sleeve polo shirt with no logo and no text on it, dark lanyard with a white ID badge on his chest, grey work trousers, black shoes, bare wrists (no watch, no bracelet, no rings).

CAMERA: 35 mm lens, eye level (about 1.6 m), horizon perfectly level. Smooth, slow camera dolly (no rails, tracks or camera equipment visible anywhere), no handheld shake, no rotation, no orbit, no sudden zoom. Framing: medium-wide, the man visible from the knees up, with the equipment behind him.

ACTION, BEAT BY BEAT:
[0–1 s] The shot opens with the man ALREADY STANDING STILL, upright, in front of the white climatic chamber, facing the camera, hands relaxed at his waist.
[1–3 s] On "uns cem reais por posição" he walks calmly to the left of the frame, two natural upright steps, to stand beside the TV, his face still turned toward the camera. The camera trucks left with him.
[3–5 s] He stops beside the TV, half-turns toward it and points at the dashboard on the screen with his right hand, palm open, fingers together, while saying "e cada ensaio salvo".
[5–8 s] He turns back square to the camera, lowers his hand, and says "economiza horas de máquina e de mão de obra" looking into the lens, with a small confident nod. The camera slowly pushes in a little and settles.

DIALOGUE (Brazilian Portuguese, Rio de Janeiro accent, calm and confident, natural pace, natural relaxed lip movement, not exaggerated; he starts speaking right away and speaks continuously, without long pauses): He says this line exactly once, word for word, without repeating any word and without adding words: "uns cem reais por posição, e cada ensaio salvo economiza horas de máquina e de mão de obra."

AUDIO: only his voice, soft footsteps on the epoxy floor and a quiet laboratory hum. No music.

AVOID: a different or redesigned laboratory, lab benches, workbenches, hunched or bent posture, tilted head, looking down, crooked walk, entering the frame mid-step, camera rotation or orbit, handheld shake, duplicated or extra furniture, extra desks, extra cabinets, new equipment in the foreground, rails or tracks on the floor, visible camera equipment, logos or text on his clothes, wristwatch, city buildings outside the windows, extra people, subtitles, captions, on-screen text, watermarks.
```

### B3 · 3º trecho
"Além disso, o gêmeo digital é uma ferramenta de treinamento, sem risco nenhum."

```
SHOT: one continuous 8-second shot, cinematic and steady, photorealistic, natural colors, filmed inside the laboratory shown in the reference image.

SET: the laboratory from the reference photo, exactly as it is. From the camera's point of view: on the left, large windows with green trees outside and a big TV on a black stand showing a blue monitoring dashboard with a grid of 50 small squares; on the back wall, the navy blue sign "LABORATÓRIO DE ENSAIOS TÉRMICOS"; in the center, the white climatic test chamber with a glass door and small devices with green LEDs inside; on the right, two light grey electrical cabinets: the left one is the control panel with a red emergency button and colored pilot lights, the right one is the measurement cabinet. Glossy light grey epoxy floor with yellow safety lines.

LIGHTING: bright, soft daylight from the windows plus cool white ceiling LED panels; clean, even exposure, gentle shadows, no flicker.

LAYOUT LOCK: the laboratory reference image IS the set. Recreate it faithfully, pixel for pixel in spirit: same room, same walls, same windows, same sign, same equipment, same colors, same positions, same sizes. The first frame shows the same view as the reference image, with the man added on the open floor; the camera stands where that photo was taken and looks in the same direction, toward the back wall. Anything that is not visible in the reference image does not exist: do not invent another room, benches, desks, shelves, cabinets or machines, and do not add, duplicate, move, resize or bring anything closer to the camera. The man moves only on the open floor in front of the equipment and points at things where they already are.

SUBJECT: an ordinary technician, the same man shown in the person reference images (same face shape, skin tone, bald head, eyebrows, nose and mouth. He is about 35 years old, medium build). He stands tall with a straight back, shoulders relaxed and level, chin up, head upright. He never hunches, never leans forward, never looks down at the floor.

WARDROBE: plain navy blue short-sleeve polo shirt with no logo and no text on it, dark lanyard with a white ID badge on his chest, grey work trousers, black shoes, bare wrists (no watch, no bracelet, no rings).

CAMERA: 35 mm lens, eye level (about 1.6 m), horizon perfectly level. Smooth, slow camera dolly (no rails, tracks or camera equipment visible anywhere), no handheld shake, no rotation, no orbit, no sudden zoom. Framing: medium-wide, the man visible from the knees up, with the equipment behind him.

ACTION, BEAT BY BEAT:
[0–1 s] The shot opens with the man ALREADY STANDING STILL, upright, beside the big TV on the left side of the frame, facing the camera.
[1–4 s] On "Além disso, o gêmeo digital" he walks calmly toward the center of the laboratory and toward the camera, three upright steps, looking into the lens. The camera dollies slowly backwards, keeping him the same size, the whole room visible behind him.
[4–7 s] He stops in the center of the room, square to the camera, and says "é uma ferramenta de treinamento, sem risco nenhum." with open hands, palms up, then a small confident nod on "sem risco nenhum". The camera settles.
[7–8 s] He holds a calm, confident look into the lens, mouth closed, hands relaxed.

DIALOGUE (Brazilian Portuguese, Rio de Janeiro accent, calm and sure, natural pace, natural relaxed lip movement, not exaggerated; he starts speaking right away and speaks continuously, without long pauses): He says this line exactly once, word for word, without repeating any word and without adding words: "Além disso, o gêmeo digital é uma ferramenta de treinamento, sem risco nenhum."

AUDIO: only his voice, soft footsteps on the epoxy floor and a quiet laboratory hum. No music.

AVOID: a different or redesigned laboratory, lab benches, workbenches, hunched or bent posture, tilted head, looking down, crooked walk, entering the frame mid-step, camera rotation or orbit, handheld shake, duplicated or extra furniture, extra desks, extra cabinets, new equipment in the foreground, rails or tracks on the floor, visible camera equipment, logos or text on his clothes, wristwatch, city buildings outside the windows, extra people, subtitles, captions, on-screen text, watermarks.
```

### B4 ⭐ · fechamento (take separado)
"Somos a equipe de Eletrotécnica da Firjan SENAI."

```
SHOT: one continuous 8-second shot, cinematic and steady, photorealistic, natural colors, filmed inside the laboratory shown in the reference image.

SET: the laboratory from the reference photo, exactly as it is. From the camera's point of view: on the left, large windows with green trees outside and a big TV on a black stand showing a blue monitoring dashboard with a grid of 50 small squares; on the back wall, the navy blue sign "LABORATÓRIO DE ENSAIOS TÉRMICOS"; in the center, the white climatic test chamber with a glass door and small devices with green LEDs inside; on the right, two light grey electrical cabinets: the left one is the control panel with a red emergency button and colored pilot lights, the right one is the measurement cabinet. Glossy light grey epoxy floor with yellow safety lines.

LIGHTING: bright, soft daylight from the windows plus cool white ceiling LED panels; clean, even exposure, gentle shadows, no flicker.

LAYOUT LOCK: the laboratory reference image IS the set. Recreate it faithfully, pixel for pixel in spirit: same room, same walls, same windows, same sign, same equipment, same colors, same positions, same sizes. The first frame shows the same view as the reference image, with the man added on the open floor; the camera stands where that photo was taken and looks in the same direction, toward the back wall. Anything that is not visible in the reference image does not exist: do not invent another room, benches, desks, shelves, cabinets or machines, and do not add, duplicate, move, resize or bring anything closer to the camera. The man moves only on the open floor in front of the equipment and points at things where they already are.

SUBJECT: an ordinary technician, the same man shown in the person reference images (same face shape, skin tone, bald head, eyebrows, nose and mouth. He is about 35 years old, medium build). He stands tall with a straight back, shoulders relaxed and level, chin up, head upright. He never hunches, never leans forward, never looks down at the floor.

WARDROBE: plain navy blue short-sleeve polo shirt with no logo and no text on it, dark lanyard with a white ID badge on his chest, grey work trousers, black shoes, bare wrists (no watch, no bracelet, no rings).

CAMERA: 28 mm lens, eye level (about 1.6 m), horizon perfectly level. Smooth, slow camera dolly (no rails, tracks or camera equipment visible anywhere), no handheld shake, no rotation, no orbit, no sudden zoom. Framing: wide shot, full body, the whole laboratory visible behind him.

ACTION, BEAT BY BEAT:
[0–1 s] The shot opens with the man ALREADY STANDING STILL, upright, in the center of the laboratory, full body visible, facing the camera, hands relaxed at his sides.
[1–4 s] Looking into the lens with a proud smile he says "Somos a equipe de Eletrotécnica da Firjan SENAI."
[4–6 s] On the last words he opens both arms in a welcoming gesture. The camera slowly pulls back to reveal the whole laboratory.
[6–8 s] He lowers his arms and holds the proud smile into the lens, mouth closed. The camera settles.

DIALOGUE (Brazilian Portuguese, Rio de Janeiro accent, warm and proud, natural pace, natural relaxed lip movement, not exaggerated; he starts speaking right away and speaks continuously, without long pauses): He says this line exactly once, word for word, without repeating any word and without adding words: "Somos a equipe de Eletrotécnica da Firjan SENAI."

AUDIO: only his voice, soft footsteps on the epoxy floor and a quiet laboratory hum. No music.

AVOID: a different or redesigned laboratory, lab benches, workbenches, hunched or bent posture, tilted head, looking down, crooked walk, entering the frame mid-step, camera rotation or orbit, handheld shake, duplicated or extra furniture, extra desks, extra cabinets, new equipment in the foreground, rails or tracks on the floor, visible camera equipment, logos or text on his clothes, wristwatch, city buildings outside the windows, extra people, subtitles, captions, on-screen text, watermarks.
```

---

## Gilberson: laboratório ANTES (ingrediente 3 = `referencias/lab_antes_ref.png`)

Fala completa em 2 pedaços, cada um enchendo um vídeo de ~8 s.

### G1 ⭐ · 1ª parte · ~14 palavras
"Foi esse desafio que a Ensaios e Controle Tech nos trouxe: cabine comandada por Arduino,"

```
SHOT: one continuous 8-second shot, cinematic and steady, photorealistic, natural colors, filmed inside the laboratory shown in the reference image.

SET: the laboratory from the reference photo, exactly as it is, BEFORE the modernization. From the camera's point of view: on the left, large windows with trees outside and an old office desk with a beige CRT computer and a blue binder; on the back wall, the navy blue sign "LABORATÓRIO DE ENSAIOS TÉRMICOS", safety signs, a wall clock and a metal shelf with cardboard boxes; in the center, the white climatic test chamber with a glass door, warm light inside and small devices with green LEDs; on the right, a single light grey control cabinet with a small screen, pilot lights and a red emergency button. There is NO TV and NO dashboard. Glossy grey epoxy floor with yellow safety lines.

LIGHTING: dim, cold early-morning light, bluish daylight from the windows, ceiling lights off; soft shadows, a slightly gloomy mood.

LAYOUT LOCK: the laboratory reference image IS the set. Recreate it faithfully, pixel for pixel in spirit: same room, same walls, same windows, same sign, same equipment, same colors, same positions, same sizes. The first frame shows the same view as the reference image, with the man added on the open floor; the camera stands where that photo was taken and looks in the same direction, toward the back wall. Anything that is not visible in the reference image does not exist: do not invent another room, benches, desks, shelves, cabinets or machines, and do not add, duplicate, move, resize or bring anything closer to the camera. The man moves only on the open floor in front of the equipment and points at things where they already are.

SUBJECT: an ordinary technician, the same man shown in the person reference images (same face shape, skin tone, glasses, short hair, eyebrows, nose and mouth). He stands tall with a straight back, shoulders relaxed and level, chin up, head upright. He never hunches, never leans forward, never looks down at the floor.

WARDROBE: white lab coat, open, over a plain grey t-shirt, dark trousers, black shoes, glasses, white ID badge on a lanyard, bare wrists (no watch, no bracelet).

CAMERA: 35 mm lens, eye level (about 1.6 m), horizon perfectly level. Smooth, slow camera dolly (no rails, tracks or camera equipment visible anywhere), no handheld shake, no rotation, no orbit, no sudden zoom. Framing: medium-wide, the man visible from the knees up, with the equipment behind him.

ACTION, BEAT BY BEAT:
[0–1 s] The shot opens with the man ALREADY STANDING STILL, upright, on the open floor in the left half of the frame, about three meters in front of the back wall, facing the camera, serious and a little worried. Behind him, in the background where they already are, the old desk with the CRT computer and the metal shelf.
[1–4 s] Looking into the lens he says "Foi esse desafio que a Ensaios e Controle Tech nos trouxe:" with a small open-hand gesture toward the room behind him.
[4–7 s] On "cabine comandada por Arduino," he takes two calm, upright steps to the right on the open floor, stopping in front of the climatic chamber, and points back over his shoulder with an open hand at the grey control cabinet that stands, as in the photo, to the right of the chamber in the background. The camera trucks gently right with him.
[7–8 s] He looks back into the lens, mouth closed, concerned. The camera settles.

DIALOGUE (Brazilian Portuguese, Rio de Janeiro accent, serious and a little worried, natural pace, natural relaxed lip movement, not exaggerated; he starts speaking right away and speaks continuously, without long pauses): He says this line exactly once, word for word, without repeating any word and without adding words: "Foi esse desafio que a Ensaios e Controle Tech nos trouxe: cabine comandada por Arduino,"

AUDIO: only his voice, soft footsteps on the epoxy floor and a quiet laboratory hum. No music.

AVOID: a different or redesigned laboratory, lab benches, workbenches, hunched or bent posture, tilted head, looking down, crooked walk, entering the frame mid-step, camera rotation or orbit, handheld shake, duplicated or extra furniture, extra desks, extra cabinets, new equipment in the foreground, rails or tracks on the floor, visible camera equipment, logos or text on his clothes, wristwatch, city buildings outside the windows, extra people, subtitles, captions, on-screen text, watermarks.
```

### G2 · 2ª parte · ~20 palavras (extensão do G1)
"mas sem monitoramento remoto e sem registro. A falha só aparece no fim do ciclo e o ensaio inteiro é refeito."

```
SHOT: one continuous 8-second shot, cinematic and steady, photorealistic, natural colors, filmed inside the laboratory shown in the reference image.

SET: the laboratory from the reference photo, exactly as it is, BEFORE the modernization. From the camera's point of view: on the left, large windows with trees outside and an old office desk with a beige CRT computer and a blue binder; on the back wall, the navy blue sign "LABORATÓRIO DE ENSAIOS TÉRMICOS", safety signs, a wall clock and a metal shelf with cardboard boxes; in the center, the white climatic test chamber with a glass door, warm light inside and small devices with green LEDs; on the right, a single light grey control cabinet with a small screen, pilot lights and a red emergency button. There is NO TV and NO dashboard. Glossy grey epoxy floor with yellow safety lines.

LIGHTING: dim, cold early-morning light, bluish daylight from the windows, ceiling lights off; soft shadows, a slightly gloomy mood.

LAYOUT LOCK: the laboratory reference image IS the set. Recreate it faithfully, pixel for pixel in spirit: same room, same walls, same windows, same sign, same equipment, same colors, same positions, same sizes. The first frame shows the same view as the reference image, with the man added on the open floor; the camera stands where that photo was taken and looks in the same direction, toward the back wall. Anything that is not visible in the reference image does not exist: do not invent another room, benches, desks, shelves, cabinets or machines, and do not add, duplicate, move, resize or bring anything closer to the camera. The man moves only on the open floor in front of the equipment and points at things where they already are.

SUBJECT: an ordinary technician, the same man shown in the person reference images (same face shape, skin tone, glasses, short hair, eyebrows, nose and mouth). He stands tall with a straight back, shoulders relaxed and level, chin up, head upright. He never hunches, never leans forward, never looks down at the floor.

WARDROBE: white lab coat, open, over a plain grey t-shirt, dark trousers, black shoes, glasses, white ID badge on a lanyard, bare wrists (no watch, no bracelet).

CAMERA: 35 mm lens, eye level (about 1.6 m), horizon perfectly level. Smooth, slow camera dolly (no rails, tracks or camera equipment visible anywhere), no handheld shake, no rotation, no orbit, no sudden zoom. Framing: medium-wide, the man visible from the knees up, with the equipment behind him.

ACTION, BEAT BY BEAT:
CONTINUITY: this clip is an extension of the previous one and continues exactly from its last frame, same place, same pose. He starts speaking within the first half second and keeps talking; he does not wander around in silence.
[0–3 s] Standing in front of the climatic chamber, he says "mas sem monitoramento remoto e sem registro." shaking his head slightly and opening both hands, palms up, in a gesture of "nothing there".
[3–6 s] Without moving his feet, he half-turns and points with an open hand at the products behind the chamber's glass door while saying "A falha só aparece no fim do ciclo".
[6–8 s] He turns back to the lens and says "e o ensaio inteiro é refeito." with a small frustrated exhale; the camera slowly pushes in a little and settles.

DIALOGUE (Brazilian Portuguese, Rio de Janeiro accent, serious and frustrated, natural pace, natural relaxed lip movement, not exaggerated; he starts speaking right away and speaks continuously, without long pauses): He says this line exactly once, word for word, without repeating any word and without adding words: "mas sem monitoramento remoto e sem registro. A falha só aparece no fim do ciclo e o ensaio inteiro é refeito."

AUDIO: only his voice, soft footsteps on the epoxy floor and a quiet laboratory hum. No music.

AVOID: a different or redesigned laboratory, lab benches, workbenches, hunched or bent posture, tilted head, looking down, crooked walk, entering the frame mid-step, camera rotation or orbit, handheld shake, duplicated or extra furniture, extra desks, extra cabinets, new equipment in the foreground, rails or tracks on the floor, visible camera equipment, logos or text on his clothes, wristwatch, city buildings outside the windows, extra people, subtitles, captions, on-screen text, watermarks.
```

---

## Leonardo: a proposta EM OFF (voz do Pedro, sem ninguém falando na tela)

A proposta fica só com o áudio que o Pedro já gravou: `videos/audio_tratado/03_pedro_proposta.wav` (18,75 s, é a fala do Leonardo). O vídeo são imagens que acompanham a fala; o som do Veo é descartado. Os tempos de cada pedaço já estão casados com a fala, palavra por palavra:

✅ **Painel interno sem CLP:** `referencias/painel interno.png` (a equipe já tirou o CLP; a fileira 2 agora é "POTÊNCIA E FONTES").

**Último quadro do V1 já pronto:** `referencias/LEO_FIM_V1_MONTADO.png`, montado direto do `LEO_INICIO_V1.png` com o `painel interno.png` dentro (só o painel de controle aberto, porta para a esquerda, armário da medição fechado). O Gemini não acertava (abria os dois armários como um só e mudava o tamanho do painel), então não precisa mais dele aqui.

| Tempo no áudio | Fala | O que aparece | Pedaço |
|---|---|---|---|
| 0,0 → 3,9 s | "A nossa proposta: manter o Arduino no controle" | o painel de verdade; só o painel de controle abre (porta para a esquerda), a medição fica fechada, e a câmera chega no Arduino Mega | V1 |
| 3,9 → 8,2 s | "e acrescentar um ESP32 para a conectividade." | close na fileira 3: a mão encaixa o ESP32 no "espaço reservado" ao lado do Arduino Mega e o LED azul pisca | V2 |
| 8,2 → 13,4 s | "E, como a cabine real não pode parar, construímos primeiro um gêmeo digital," | câmara climática funcionando, que vira um modelo 3D de luz | V3 |
| 13,4 → 18,75 s | "uma réplica 3D completa, com peças comerciais reais." | **gravação de tela do gêmeo 3D de verdade** (plano 3c); V4 é o plano B | 3c / V4 |

Cada pedaço gera 8 s; na edição usa-se só o trecho da tabela (o resto sobra). Todos são vídeos novos (não use Estender): o V2 precisa das fotos das placas, e o modo Estender não aceita foto.

### V1 · áudio 0,0 → 3,9 s
"A nossa proposta: manter o Arduino no controle"

**Modo no Flow:** Quadros para vídeo · **1º quadro = `referencias/LEO_INICIO_V1.png`** · **último quadro = `referencias/LEO_FIM_V1_MONTADO.png`** (já pronto, não precisa do Gemini). Usa os primeiros ~4 s

```
SHOT: one continuous 8-second shot, cinematic and steady, photorealistic, natural colors. It starts exactly on the first frame (the two closed grey cabinets beside the climatic chamber) and ends exactly on the last frame (a closer view of the LEFT cabinet, "PAINEL DE CONTROLE", with its door open and its interior visible). Nobody in the room.

TWO SEPARATE CABINETS: the left cabinet "PAINEL DE CONTROLE / Arduino – ESP32 – 220 V" and the right cabinet "MEDIÇÃO DOS PRODUTOS" are two different cabinets standing side by side. ONLY the left one opens. The right one stays CLOSED the whole time, exactly as in both frames.

THE DOOR: the left cabinet has ONE front door (with the screen, the pilot lights and the red emergency button on its front). It swings open toward the camera and to the LEFT, hinged on the cabinet's left edge, until it is wide open at the left side of the frame, showing its plain grey back, exactly as in the last frame. As it opens, the door passes in front of the climatic chamber and hides it. No other door, cover or panel moves or appears.

INTERIOR: exactly the interior shown in the last frame, row by row: "1 - PROTEÇÃO E DISTRIBUIÇÃO DE ENERGIA" (yellow-red main switch, breakers, contactors, power supply), "2 - POTÊNCIA E FONTES" (two power supplies and a row of breakers), "3 - INTERFACE E PLACAS AUXILIARES" (power supply, relays, the teal-green Arduino Mega and the plate "ESPAÇO RESERVADO ESP32"), "4 - RELÉS, SINAIS E COMUNICAÇÃO". Nothing in the interior is redesigned.

CAMERA: same lens as the first frame, horizon perfectly level, one smooth straight push-in toward the left cabinet that ends exactly on the framing of the last frame; no rotation, no orbit, no sudden zoom.

ACTION, BEAT BY BEAT (matches the voice-over):
[0–1 s] ("A nossa proposta,") The camera starts the push-in toward the closed left cabinet; its colored pilot lights glow steadily.
[1–3 s] ("manter o") The left cabinet's door unlatches with a small click and swings open to the left, smoothly, revealing the neat interior, while the camera keeps moving in.
[3–8 s] ("Arduino no controle") The camera arrives on the last frame: the interior fills the frame, the small LEDs of the modules glow, and on the teal-green Arduino Mega in row 3 the green ON LED is lit and small yellow TX/RX LEDs blink. The shot holds.

AUDIO: no speech, no voice, no narration, no music. Only quiet laboratory ambience: a soft electrical hum, a faint cooling fan and, where described, small mechanical clicks.

AVOID: people, faces, a person speaking, visible bodies (only gloved hands when described), subtitles, captions, on-screen text, titles, logos, watermarks, camera rotation or orbit, handheld shake, sudden zoom, rails or camera equipment, flicker, sparks, smoke, fire, a different or redesigned laboratory.
```

### V2 · áudio 3,9 → 8,2 s
"e acrescentar um ESP trinta e dois para a conectividade."

**Modo no Flow:** Ingredientes para vídeo · **imagem 1 = `referencias/painel interno.png`** (a imagem da equipe, já sem CLP), **imagem 2 = `referencias/arduino mega.jpg`**, **imagem 3 = `referencias/esp32.jpg`**. Vídeo novo, não é Estender

```
SHOT: one continuous 8-second close-up, cinematic, photorealistic, shallow depth of field, bright clean light, inside the open electrical cabinet shown in the first reference image: its middle row "3 - INTERFACE E PLACAS AUXILIARES", with the same power supply, relays, wiring ducts, DIN rail and wiring.

THE BOARDS (they must look exactly like the reference images):
- The Arduino Mega 2560 (second reference image, also visible in the first): a teal-green board with white printing, the large square black ATMEGA2560 chip, the white "ARDUINO" and "MEGA" logo, rows of black female headers, a silver USB-B connector, a small green "ON" LED and small yellow TX/RX LEDs. It stays exactly where it is in the first reference image.
- To the right of the Arduino, the metal plate "ESPAÇO RESERVADO ESP32" (reserved space) from the first reference image.
- The ESP32 board from the third reference image: a small black board with white pin labels, a silver metal-shielded "ESP-32" module at one end, a USB-C connector and two tiny push buttons at the other end, two rows of pins along its long sides.

CAMERA: macro lens, steady, very slow push-in on the Arduino and the reserved plate beside it; no rotation, no orbit, no handheld shake, no sudden zoom.

ACTION, BEAT BY BEAT (matches the voice-over):
[0–2 s] ("e acrescentar um ESP32") A hand in a black nitrile glove (only the hand and forearm) enters from the right holding the black ESP32 board, fixed on a small black DIN-rail carrier, and clicks it onto the DIN rail in the reserved space, right next to the Arduino Mega, covering the "ESPAÇO RESERVADO ESP32" plate, with a firm small click.
[2–4 s] ("para a conectividade.") The hand leaves the frame. On the ESP32 a small red power LED turns on and a tiny blue LED starts blinking steadily, next to the Arduino's blinking yellow LEDs.
[4–8 s] The Arduino Mega and the ESP32 stay sharp, side by side in the middle row, LEDs blinking; the camera settles.

AUDIO: no speech, no voice, no narration, no music. Only quiet laboratory ambience: a soft electrical hum, a faint cooling fan and, where described, small mechanical clicks.

AVOID: people, faces, a person speaking, visible bodies (only gloved hands when described), subtitles, captions, on-screen text, titles, logos, watermarks, camera rotation or orbit, handheld shake, sudden zoom, rails or camera equipment, flicker, sparks, smoke, fire, a different or redesigned laboratory.
```

### V3 · áudio 8,2 → 13,4 s
"E, como a cabine real não pode parar, construímos primeiro um gêmeo digital,"

**Modo no Flow:** Ingredientes para vídeo · 1 imagem: `referencias/LAB_REFERENCIA.png` (só o laboratório; sem foto de pessoa)

```
SHOT: one continuous 8-second shot, cinematic and steady, photorealistic at first, inside the laboratory shown in the reference image, nobody in the room.

SET: the white climatic test chamber from the reference image, in the center of the laboratory, with its glass door; inside, on metal shelves, rows of small electrical devices under test with green LEDs, lit by a warm light; the light grey control panel stands to its right, exactly as in the reference image.

CAMERA: 35 mm lens, eye level, horizon perfectly level, slow lateral dolly from left to right along the front of the chamber, then a slow pull-back; no rotation, no orbit, no sudden zoom.

ACTION, BEAT BY BEAT (matches the voice-over):
[0–3 s] ("E, como a cabine real não pode parar,") Close view through the chamber's glass door, the camera gliding slowly to the right: the devices on the shelves are running, their green LEDs on, a faint mist of cold air near the top of the chamber. Busy, continuous, it cannot stop.
[3–5 s] ("construímos primeiro") The camera pulls back slowly to show the whole chamber and the control panel beside it. A thin line of cyan light sweeps across them from left to right.
[5–8 s] ("um gêmeo digital,") Behind the sweeping line, the chamber and the panel turn into a glowing cyan digital wireframe 3D model of themselves, same shape and same position, edges and grid lines drawn in light, on a dark background, slowly rotating a few degrees. Clean, technical, elegant.

AUDIO: no speech, no voice, no narration, no music. Only quiet laboratory ambience: a soft electrical hum, a faint cooling fan and, where described, small mechanical clicks.

AVOID: people, faces, a person speaking, visible bodies (only gloved hands when described), subtitles, captions, on-screen text, titles, logos, watermarks, camera rotation or orbit, handheld shake, sudden zoom, rails or camera equipment, flicker, sparks, smoke, fire, a different or redesigned laboratory.
```

### V4 · áudio 13,4 → 18,75 s (opcional)
"uma réplica 3D completa, com peças comerciais reais."

**Modo no Flow:** Texto para vídeo (sem imagem). **Melhor ainda: use aqui a gravação de tela do gêmeo 3D de verdade (plano 3c)**; este é o plano B

```
SHOT: one continuous 8-second shot, cinematic, clean, a high-end 3D product visualization rendered in real time.

SET: a complete, detailed 3D model of an electrical test cabinet on a dark grey studio background: a light grey cabinet with its door open; inside, white circuit breakers on DIN rails, a row of small blue energy meters with lit displays, relay modules, a blue Arduino board, a small black ESP32 module, grey wiring ducts and terminal blocks, all modeled like real commercial parts.

CAMERA: smooth, slow orbit of about 30 degrees around the cabinet, then a slow push-in toward the parts; no shake, no sudden zoom.

ACTION, BEAT BY BEAT (matches the voice-over):
[0–2.5 s] ("uma réplica 3D completa,") The full 3D cabinet is seen whole, softly lit, turning slowly; thin cyan outlines fade into realistic materials.
[2.5–5 s] ("com peças comerciais reais.") The camera glides in toward the inside of the cabinet; the breakers, the blue energy meters with lit displays and the relay modules come into sharp focus, one after another.
[5–8 s] The camera settles on the row of energy meters and breakers, sharp and detailed. Everything stays still and clean.

AUDIO: no speech, no voice, no narration, no music. Only quiet laboratory ambience: a soft electrical hum, a faint cooling fan and, where described, small mechanical clicks.

AVOID: people, faces, a person speaking, visible bodies (only gloved hands when described), subtitles, captions, on-screen text, titles, logos, watermarks, camera rotation or orbit, handheld shake, sudden zoom, rails or camera equipment, flicker, sparks, smoke, fire, a different or redesigned laboratory.
```

---

## Pedro: como funciona (modo QUADROS PARA VÍDEO, 1º quadro = `referencias/PEDRO_INICIO_P1.png`)

**O Pedro é diferente dos outros:** no Flow use **Quadros para vídeo** (*Frames to Video*), não Ingredientes. Coloque `referencias/PEDRO_INICIO_P1.png` como **primeiro quadro** (não precisa de foto do rosto: o rosto vem do quadro) e cole o P1. Depois emende P2, P3 e P4 com **Estender**. Fala completa em 4 pedaços (P1 e P4 são curtos e terminam com ação sem fala já roteirizada), **exatamente como ele falou** (pedido da equipe).

### P1 ⭐ · 1ª parte · ~13 palavras (curta: o fim é ação sem fala, já roteirizada)
"Cada um dos dispositivos tem seu próprio disjuntor e um medidor de energia."

```
SHOT: one continuous 8-second shot, cinematic and steady, photorealistic, natural colors, continuing from the provided first frame.

SET (as in the first frame, from left to right): on the far left, the white climatic test chamber with a glass door; then the light grey control panel with the blue sign "PAINEL DE CONTROLE", a small blue screen, colored pilot lights and a red emergency button; then the measurement cabinet with its door WIDE OPEN: inside, white circuit breakers on DIN rails at the top, a row of four small blue energy meters with lit displays in the middle, more breakers and terminals at the bottom; the open door swings toward the camera and on its inside there is a small black module with wires (the ESP32). The man stands on the right, just beyond the open door, in front of a grey exit door. Glossy light grey epoxy floor with yellow safety lines.

LIGHTING: bright, soft daylight plus cool white ceiling LED panels; clean, even exposure, gentle shadows, no flicker.

FIRST FRAME LOCK: the video starts exactly on the provided first frame and stays in that same laboratory. Every object keeps its place, size and look from the first frame; nothing is added, removed, duplicated or redesigned. The camera stays at the same position and height as in the first frame; it may only push in slowly or truck gently sideways.

SUBJECT: the man in the first frame; keep his face, beard, hair and clothes exactly as they are in the first frame. He stands tall with a straight back, shoulders relaxed and level, chin up, head upright. He never hunches, never leans forward, never looks down at the floor.

WARDROBE: plain black t-shirt under a grey high-visibility safety vest with yellow reflective stripes, black trousers, black safety shoes, blue lanyard with a white ID badge, bare wrists (no watch, no bracelet).

CAMERA: same lens, height and angle as the first frame, horizon perfectly level, steady, no handheld shake, no rotation, no orbit, no sudden zoom, no rails or camera equipment visible. Framing stays medium: the man from the knees up with the equipment beside him.

ACTION, BEAT BY BEAT:
[0–1 s] The shot opens exactly on the first frame: the man ALREADY STANDING STILL, upright, on the right of the frame, facing the camera, the open measurement cabinet right beside him on his right (to the left in the frame).
[1–3 s] On "Cada um dos dispositivos tem seu próprio disjuntor" he turns a little to his right, toward the open measurement cabinet, and points with his right hand, open, at the rows of white circuit breakers at the top of that open cabinet.
[3–5 s] On "e um medidor de energia." he moves his hand down to the row of four small blue energy meters in the middle of the same open cabinet.
[5–8 s] Silent: he lowers his hand and looks back into the lens, mouth closed, calm and confident. The camera slowly pushes in a little and settles. He does not walk. He never points at, looks at or walks toward the climatic chamber on the far left.

DIALOGUE (Brazilian Portuguese, Rio de Janeiro accent, clear and technical, natural pace, natural relaxed lip movement, not exaggerated; he starts speaking right away and speaks continuously, without long pauses): He says this line exactly once, word for word, without repeating any word and without adding words: "Cada um dos dispositivos tem seu próprio disjuntor e um medidor de energia."

AUDIO: only his voice, soft footsteps on the epoxy floor and a quiet laboratory hum. No music.

AVOID: a different or redesigned laboratory, lab benches, workbenches, hunched or bent posture, tilted head, looking down, crooked walk, entering the frame mid-step, camera rotation or orbit, handheld shake, duplicated or extra furniture, extra desks, extra cabinets, new equipment in the foreground, rails or tracks on the floor, visible camera equipment, logos or text on his clothes, wristwatch, city buildings outside the windows, extra people, subtitles, captions, on-screen text, watermarks.
```

### P2 · 2ª parte · ~22 palavras (extensão do P1)
"O ESP trinta e dois, ele capta os dados enviados no medidor de energia utilizando a rede RS quatrocentos e oitenta e cinco"

```
SHOT: one continuous 8-second shot, cinematic and steady, photorealistic, natural colors, continuing from the provided first frame.

SET (as in the first frame, from left to right): on the far left, the white climatic test chamber with a glass door; then the light grey control panel with the blue sign "PAINEL DE CONTROLE", a small blue screen, colored pilot lights and a red emergency button; then the measurement cabinet with its door WIDE OPEN: inside, white circuit breakers on DIN rails at the top, a row of four small blue energy meters with lit displays in the middle, more breakers and terminals at the bottom; the open door swings toward the camera and on its inside there is a small black module with wires (the ESP32). The man stands on the right, just beyond the open door, in front of a grey exit door. Glossy light grey epoxy floor with yellow safety lines.

LIGHTING: bright, soft daylight plus cool white ceiling LED panels; clean, even exposure, gentle shadows, no flicker.

FIRST FRAME LOCK: the video starts exactly on the provided first frame and stays in that same laboratory. Every object keeps its place, size and look from the first frame; nothing is added, removed, duplicated or redesigned. The camera stays at the same position and height as in the first frame; it may only push in slowly or truck gently sideways.

SUBJECT: the man in the first frame; keep his face, beard, hair and clothes exactly as they are in the first frame. He stands tall with a straight back, shoulders relaxed and level, chin up, head upright. He never hunches, never leans forward, never looks down at the floor.

WARDROBE: plain black t-shirt under a grey high-visibility safety vest with yellow reflective stripes, black trousers, black safety shoes, blue lanyard with a white ID badge, bare wrists (no watch, no bracelet).

CAMERA: same lens, height and angle as the first frame, horizon perfectly level, steady, no handheld shake, no rotation, no orbit, no sudden zoom, no rails or camera equipment visible. Framing stays medium: the man from the knees up with the equipment beside him.

ACTION, BEAT BY BEAT:
CONTINUITY: this clip is an extension of the previous one and continues exactly from its last frame, same place, same pose. He starts speaking within the first half second and keeps talking; he does not wander around in silence.
[0–2 s] Standing on the right, beside the open door of the measurement cabinet, on "O ESP trinta e dois," he points at the small black ESP32 module mounted on the inside of that open door, right next to him.
[2–5 s] On "ele capta os dados enviados no medidor de energia" he moves his hand to the row of four blue energy meters in the middle of the open cabinet.
[5–8 s] On "utilizando a rede RS quatrocentos e oitenta e cinco" he moves his finger slowly from the meters back to the ESP32 module on the door, as if following the wires, then looks back into the lens. The camera stays still. He never points at, looks at or walks toward the climatic chamber on the far left.

DIALOGUE (Brazilian Portuguese, Rio de Janeiro accent, clear, technical, brisk and steady, natural pace, natural relaxed lip movement, not exaggerated; he starts speaking right away and speaks continuously, without long pauses): He says this line exactly once, word for word, without repeating any word and without adding words: "O ESP trinta e dois, ele capta os dados enviados no medidor de energia utilizando a rede RS quatrocentos e oitenta e cinco"

AUDIO: only his voice, soft footsteps on the epoxy floor and a quiet laboratory hum. No music.

AVOID: a different or redesigned laboratory, lab benches, workbenches, hunched or bent posture, tilted head, looking down, crooked walk, entering the frame mid-step, camera rotation or orbit, handheld shake, duplicated or extra furniture, extra desks, extra cabinets, new equipment in the foreground, rails or tracks on the floor, visible camera equipment, logos or text on his clothes, wristwatch, city buildings outside the windows, extra people, subtitles, captions, on-screen text, watermarks.
```

### P3 · 3ª parte · ~9 palavras, extensão do P2 (curta de propósito: o fim é a caminhada até o painel, já roteirizada)
"e passa esses dados para um dashboard ao vivo."

```
SHOT: one continuous 8-second shot, cinematic and steady, photorealistic, natural colors, continuing from the provided first frame.

SET (as in the first frame, from left to right): on the far left, the white climatic test chamber with a glass door; then the light grey control panel with the blue sign "PAINEL DE CONTROLE", a small blue screen, colored pilot lights and a red emergency button; then the measurement cabinet with its door WIDE OPEN: inside, white circuit breakers on DIN rails at the top, a row of four small blue energy meters with lit displays in the middle, more breakers and terminals at the bottom; the open door swings toward the camera and on its inside there is a small black module with wires (the ESP32). The man stands on the right, just beyond the open door, in front of a grey exit door. Glossy light grey epoxy floor with yellow safety lines.

LIGHTING: bright, soft daylight plus cool white ceiling LED panels; clean, even exposure, gentle shadows, no flicker.

FIRST FRAME LOCK: the video starts exactly on the provided first frame and stays in that same laboratory. Every object keeps its place, size and look from the first frame; nothing is added, removed, duplicated or redesigned. The camera stays at the same position and height as in the first frame; it may only push in slowly or truck gently sideways.

SUBJECT: the man in the first frame; keep his face, beard, hair and clothes exactly as they are in the first frame. He stands tall with a straight back, shoulders relaxed and level, chin up, head upright. He never hunches, never leans forward, never looks down at the floor.

WARDROBE: plain black t-shirt under a grey high-visibility safety vest with yellow reflective stripes, black trousers, black safety shoes, blue lanyard with a white ID badge, bare wrists (no watch, no bracelet).

CAMERA: same lens, height and angle as the first frame, horizon perfectly level, steady, no handheld shake, no rotation, no orbit, no sudden zoom, no rails or camera equipment visible. Framing stays medium: the man from the knees up with the equipment beside him.

ACTION, BEAT BY BEAT:
CONTINUITY: this clip is an extension of the previous one and continues exactly from its last frame, same place, same pose. He starts speaking within the first half second and keeps talking; he does not wander around in silence.
[0–3 s] On "e passa esses dados para um dashboard ao vivo." he gestures with an open hand toward the left, beyond the edge of the frame, where the TV with the live dashboard is (it stays off screen; the camera does not pan to it).
[3–6 s] Silent: he walks three calm, upright steps to the left on the open floor, passing in front of the open measurement cabinet, and stops in front of the control panel with the blue sign "PAINEL DE CONTROLE". The camera trucks gently left with him.
[6–8 s] Silent: he turns square to the camera, beside the control panel, hands relaxed, mouth closed, ready to speak. The camera settles. He never points at, looks at or walks toward the climatic chamber on the far left.

DIALOGUE (Brazilian Portuguese, Rio de Janeiro accent, clear and technical, natural pace, natural relaxed lip movement, not exaggerated; he starts speaking right away and speaks continuously, without long pauses): He says this line exactly once, word for word, without repeating any word and without adding words: "e passa esses dados para um dashboard ao vivo."

AUDIO: only his voice, soft footsteps on the epoxy floor and a quiet laboratory hum. No music.

AVOID: a different or redesigned laboratory, lab benches, workbenches, hunched or bent posture, tilted head, looking down, crooked walk, entering the frame mid-step, camera rotation or orbit, handheld shake, duplicated or extra furniture, extra desks, extra cabinets, new equipment in the foreground, rails or tracks on the floor, visible camera equipment, logos or text on his clothes, wristwatch, city buildings outside the windows, extra people, subtitles, captions, on-screen text, watermarks.
```

### P4 · 4ª parte · ~23 palavras, extensão do P3 (a frase do painel inteira, sem cortar; fala num ritmo firme para caber nos 8 s)
"No painel de controle, o botão de emergência e o limitador de tensão ficam diretamente ligados a eles para risco de travamento no software."

```
SHOT: one continuous 8-second shot, cinematic and steady, photorealistic, natural colors, continuing from the provided first frame.

SET (as in the first frame, from left to right): on the far left, the white climatic test chamber with a glass door; then the light grey control panel with the blue sign "PAINEL DE CONTROLE", a small blue screen, colored pilot lights and a red emergency button; then the measurement cabinet with its door WIDE OPEN: inside, white circuit breakers on DIN rails at the top, a row of four small blue energy meters with lit displays in the middle, more breakers and terminals at the bottom; the open door swings toward the camera and on its inside there is a small black module with wires (the ESP32). The man stands on the right, just beyond the open door, in front of a grey exit door. Glossy light grey epoxy floor with yellow safety lines.

LIGHTING: bright, soft daylight plus cool white ceiling LED panels; clean, even exposure, gentle shadows, no flicker.

FIRST FRAME LOCK: the video starts exactly on the provided first frame and stays in that same laboratory. Every object keeps its place, size and look from the first frame; nothing is added, removed, duplicated or redesigned. The camera stays at the same position and height as in the first frame; it may only push in slowly or truck gently sideways.

SUBJECT: the man in the first frame; keep his face, beard, hair and clothes exactly as they are in the first frame. He stands tall with a straight back, shoulders relaxed and level, chin up, head upright. He never hunches, never leans forward, never looks down at the floor.

WARDROBE: plain black t-shirt under a grey high-visibility safety vest with yellow reflective stripes, black trousers, black safety shoes, blue lanyard with a white ID badge, bare wrists (no watch, no bracelet).

CAMERA: same lens, height and angle as the first frame, horizon perfectly level, steady, no handheld shake, no rotation, no orbit, no sudden zoom, no rails or camera equipment visible. Framing stays medium: the man from the knees up with the equipment beside him.

ACTION, BEAT BY BEAT:
CONTINUITY: this clip is an extension of the previous one and continues exactly from its last frame, same place, same pose. He starts speaking within the first half second and keeps talking; he does not wander around in silence. He speaks the whole sentence in one breath, at a brisk, steady pace, without stopping.
[0–3 s] Standing beside the control panel with the blue sign "PAINEL DE CONTROLE", on "No painel de controle, o botão de emergência" he points at the red mushroom emergency button, without touching it.
[3–5 s] On "e o limitador de tensão" he moves his hand to the small blue screen above the pilot lights.
[5–8 s] On "ficam diretamente ligados a eles para risco de travamento no software." he turns back to the lens and joins the fingertips of both hands in front of his chest to show "directly connected", then opens them slightly and ends with a small confident nod. The camera stays still. He does not walk. He never points at, looks at or walks toward the climatic chamber on the far left.

DIALOGUE (Brazilian Portuguese, Rio de Janeiro accent, clear, technical, brisk and steady, natural pace, natural relaxed lip movement, not exaggerated; he starts speaking right away and speaks continuously, without long pauses): He says this line exactly once, word for word, without repeating any word and without adding words: "No painel de controle, o botão de emergência e o limitador de tensão ficam diretamente ligados a eles para risco de travamento no software."

AUDIO: only his voice, soft footsteps on the epoxy floor and a quiet laboratory hum. No music.

AVOID: a different or redesigned laboratory, lab benches, workbenches, hunched or bent posture, tilted head, looking down, crooked walk, entering the frame mid-step, camera rotation or orbit, handheld shake, duplicated or extra furniture, extra desks, extra cabinets, new equipment in the foreground, rails or tracks on the floor, visible camera equipment, logos or text on his clothes, wristwatch, city buildings outside the windows, extra people, subtitles, captions, on-screen text, watermarks.
```

---

## Tauan: resultados (ingrediente 3 = `referencias/LAB_REFERENCIA.png`)

Fala completa (11,6 s) em 2 pedaços.

### T1 ⭐ · 1ª parte · ~16 palavras
"Na simulação, o controle segurou o desvio de menos meio grau. Dos cinquenta produtos testados,"

```
SHOT: one continuous 8-second shot, cinematic and steady, photorealistic, natural colors, filmed inside the laboratory shown in the reference image.

SET: the laboratory from the reference photo, exactly as it is. From the camera's point of view: on the left, large windows with green trees outside and a big TV on a black stand showing a blue monitoring dashboard with a grid of 50 small squares; on the back wall, the navy blue sign "LABORATÓRIO DE ENSAIOS TÉRMICOS"; in the center, the white climatic test chamber with a glass door and small devices with green LEDs inside; on the right, two light grey electrical cabinets: the left one is the control panel with a red emergency button and colored pilot lights, the right one is the measurement cabinet. Glossy light grey epoxy floor with yellow safety lines.

LIGHTING: bright, soft daylight from the windows plus cool white ceiling LED panels; clean, even exposure, gentle shadows, no flicker.

LAYOUT LOCK: the laboratory reference image IS the set. Recreate it faithfully, pixel for pixel in spirit: same room, same walls, same windows, same sign, same equipment, same colors, same positions, same sizes. The first frame shows the same view as the reference image, with the man added on the open floor; the camera stands where that photo was taken and looks in the same direction, toward the back wall. Anything that is not visible in the reference image does not exist: do not invent another room, benches, desks, shelves, cabinets or machines, and do not add, duplicate, move, resize or bring anything closer to the camera. The man moves only on the open floor in front of the equipment and points at things where they already are.

SUBJECT: an ordinary technician, the same man shown in the person reference images (same face shape, skin tone, short dark hair, full beard, eyebrows, nose and mouth). He stands tall with a straight back, shoulders relaxed and level, chin up, head upright. He never hunches, never leans forward, never looks down at the floor.

WARDROBE: plain dark grey polo shirt with no logo, black cargo trousers, black safety shoes, dark lanyard with a white ID badge, bare wrists (no watch, no bracelet).

CAMERA: 35 mm lens, eye level (about 1.6 m), horizon perfectly level. Smooth, slow camera dolly (no rails, tracks or camera equipment visible anywhere), no handheld shake, no rotation, no orbit, no sudden zoom. Framing: medium-wide, the man visible from the knees up, with the equipment behind him.

ACTION, BEAT BY BEAT:
[0–1 s] The shot opens with the man ALREADY STANDING STILL, upright, beside the big TV on the left side of the frame, facing the camera.
[1–4 s] On "Na simulação, o controle segurou o desvio de menos meio grau." he turns slightly and points with an open hand at the blue dashboard on the TV screen.
[4–6 s] On "Dos cinquenta produtos testados," he moves his hand over the grid of 50 small squares on the right part of the screen, then looks back into the lens.
[6–8 s] He holds the eye contact, mouth closed. The camera stays still.

DIALOGUE (Brazilian Portuguese, Rio de Janeiro accent, confident, natural pace, natural relaxed lip movement, not exaggerated; he starts speaking right away and speaks continuously, without long pauses): He says this line exactly once, word for word, without repeating any word and without adding words: "Na simulação, o controle segurou o desvio de menos meio grau. Dos cinquenta produtos testados,"

AUDIO: only his voice, soft footsteps on the epoxy floor and a quiet laboratory hum. No music.

AVOID: a different or redesigned laboratory, lab benches, workbenches, hunched or bent posture, tilted head, looking down, crooked walk, entering the frame mid-step, camera rotation or orbit, handheld shake, duplicated or extra furniture, extra desks, extra cabinets, new equipment in the foreground, rails or tracks on the floor, visible camera equipment, logos or text on his clothes, wristwatch, city buildings outside the windows, extra people, subtitles, captions, on-screen text, watermarks.
```

### T2 · 2ª parte · ~12 palavras, extensão do T1 (curta: o fim é ação sem fala, já roteirizada)
"exatamente dois foram encontrados com defeito, com hora, motivo e data."

```
SHOT: one continuous 8-second shot, cinematic and steady, photorealistic, natural colors, filmed inside the laboratory shown in the reference image.

SET: the laboratory from the reference photo, exactly as it is. From the camera's point of view: on the left, large windows with green trees outside and a big TV on a black stand showing a blue monitoring dashboard with a grid of 50 small squares; on the back wall, the navy blue sign "LABORATÓRIO DE ENSAIOS TÉRMICOS"; in the center, the white climatic test chamber with a glass door and small devices with green LEDs inside; on the right, two light grey electrical cabinets: the left one is the control panel with a red emergency button and colored pilot lights, the right one is the measurement cabinet. Glossy light grey epoxy floor with yellow safety lines.

LIGHTING: bright, soft daylight from the windows plus cool white ceiling LED panels; clean, even exposure, gentle shadows, no flicker.

LAYOUT LOCK: the laboratory reference image IS the set. Recreate it faithfully, pixel for pixel in spirit: same room, same walls, same windows, same sign, same equipment, same colors, same positions, same sizes. The first frame shows the same view as the reference image, with the man added on the open floor; the camera stands where that photo was taken and looks in the same direction, toward the back wall. Anything that is not visible in the reference image does not exist: do not invent another room, benches, desks, shelves, cabinets or machines, and do not add, duplicate, move, resize or bring anything closer to the camera. The man moves only on the open floor in front of the equipment and points at things where they already are.

SUBJECT: an ordinary technician, the same man shown in the person reference images (same face shape, skin tone, short dark hair, full beard, eyebrows, nose and mouth). He stands tall with a straight back, shoulders relaxed and level, chin up, head upright. He never hunches, never leans forward, never looks down at the floor.

WARDROBE: plain dark grey polo shirt with no logo, black cargo trousers, black safety shoes, dark lanyard with a white ID badge, bare wrists (no watch, no bracelet).

CAMERA: 35 mm lens, eye level (about 1.6 m), horizon perfectly level. Smooth, slow camera dolly (no rails, tracks or camera equipment visible anywhere), no handheld shake, no rotation, no orbit, no sudden zoom. Framing: medium-wide, the man visible from the knees up, with the equipment behind him.

ACTION, BEAT BY BEAT:
CONTINUITY: this clip is an extension of the previous one and continues exactly from its last frame, same place, same pose. He starts speaking within the first half second and keeps talking; he does not wander around in silence.
[0–3 s] Standing beside the big TV, facing the camera, he starts right away: on "exatamente dois foram encontrados com defeito," he points with an open hand at the grid of small squares on the TV screen. He says the word "dois" only once.
[3–5 s] On "com hora, motivo e data." he turns back to the lens with a small, sure open-hand gesture at chest height (no counting on his fingers).
[5–8 s] Silent: he lowers his hand and holds a confident look into the lens, mouth closed. The camera slowly pushes in a little and settles. He does not walk and says nothing more.

DIALOGUE (Brazilian Portuguese, Rio de Janeiro accent, confident and precise, natural pace, natural relaxed lip movement, not exaggerated; he starts speaking right away and speaks continuously, without long pauses): He says this line exactly once, word for word, without repeating any word and without adding words: "exatamente dois foram encontrados com defeito, com hora, motivo e data."

AUDIO: only his voice, soft footsteps on the epoxy floor and a quiet laboratory hum. No music.

AVOID: a different or redesigned laboratory, lab benches, workbenches, hunched or bent posture, tilted head, looking down, crooked walk, entering the frame mid-step, camera rotation or orbit, handheld shake, duplicated or extra furniture, extra desks, extra cabinets, new equipment in the foreground, rails or tracks on the floor, visible camera equipment, logos or text on his clothes, wristwatch, city buildings outside the windows, extra people, subtitles, captions, on-screen text, watermarks.
```

---

## Se ainda não ficar bom
- **Rosto diferente:** troque a foto 2 por outra de frente com luz diferente; não use foto com filtro ou boné.
- **Laboratório diferente do nosso:** confira se a foto 3 é a certa e gere de novo.
  Se insistir, troque "medium-wide" por "wide shot" no bloco CAMERA.
- **Último recurso para o cenário:** no Gemini, peça para colocar a pessoa (foto do rosto) dentro da foto do laboratório, parada e
  de frente; depois, no Flow, use **Quadros para vídeo** (*Frames to Video*) com essa imagem como primeiro quadro e o mesmo bloco de
  prompt. Como o primeiro quadro já é o nosso laboratório, o Veo não tem como trocar o cenário.
- **Erro "pode violar nossas políticas contra pessoas famosas":** é alarme falso do filtro (a geração é reembolsada).
  Tente de novo uma vez com o mesmo prompt. Se repetir, troque a foto 2 do rosto por outra (de frente, luz de dia, sem óculos
  escuros nem boné) e, se ainda falhar, use só 1 foto do rosto + a foto do laboratório.
- **Andou demais / saiu do quadro:** troque "three natural steps" por "two slow steps".
- **Legenda ou letreiro na tela:** gere de novo; a legenda certa entra no CapCut.
- **Placas pequenas e tela da TV borradas:** nenhuma IA acerta; a tela real entra na edição (gravação de tela).
