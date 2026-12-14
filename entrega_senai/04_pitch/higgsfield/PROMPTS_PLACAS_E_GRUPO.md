# Prompts: Leo sozinho, foto e vídeo do "Obrigado!", no Gemini/Flow (07/12/2026, versão 9)

Arquivo regerado inteiro. As versões anteriores não valem mais: o Pedro já foi refeito e colado no vídeo do grupo.
Agora é o Leo, pelo mesmo método: primeiro a foto (imagem inicial) com o rosto certo, depois o vídeo dele sozinho,
que eu colo por cima do Leo no fechamento.

1. Foto: refazer a imagem inicial do Leo (Gemini, imagem)
2. Vídeo: o Leo dizendo "Obrigado!" (Flow, Quadros para vídeo)
3. Se o vídeo der "falha ao gerar áudio"
4. Depois de gerar

---

## 1. Foto: refazer a imagem inicial do Leo (Gemini, imagem)

Anexe as duas imagens, nesta ordem:

- **Imagem 1** (a cena): `edicao/final_equipe/leo_gemini_inicio.png`. É o Leo do nosso vídeo, já com a cabeça real
  colada; serve de base para pose, roupa, tamanho, posição e fundo.
- **Imagem 2** (o rosto): `edicao/final_equipe/refs/2_leo.jpg`.

```
Edit image 1. Replace only the head and face of the man with the real person from image 2: the same face shape, eyes, eyebrows, nose, mouth, ears, skin tone, light stubble and his messy medium-length dark hair. He has a calm, friendly closed-mouth smile and looks straight into the camera. Match the soft indoor laboratory lighting, colors and sharpness of image 1, so the head blends naturally into the neck and collar.

Keep everything else exactly as in image 1: the same pose, body size and position in the frame, the "hang loose" hand sign at chest height, the navy blue work coat, black t-shirt, black cargo pants and black boots, the vertical 9:16 framing with the whole body visible from head to shoes, and the whole laboratory background with every sign and object in the same place. Do not change the camera angle, do not crop or zoom, do not add people, text or logos.
```

Confira: o rosto é o do Leo, ele continua do mesmo tamanho e no mesmo lugar da imagem 1, e os pés aparecem.
Salve em `edicao/final_equipe/leo_gemini_inicio_v2.png` (se o Gemini devolver em outro tamanho, tudo bem: eu alinho).

---

## 2. Vídeo: o Leo dizendo "Obrigado!" (Flow, Quadros para vídeo)

Quadro inicial: a foto do passo 1 (`leo_gemini_inicio_v2.png`). Se preferir não refazer a foto, use
`leo_gemini_inicio.png`. Formato **9:16 (retrato)**, 8 s (o mesmo que deu certo com o Pedro).

```
Static locked-off camera on a tripod, no zoom, no pan, no camera shake, no cuts, one continuous 8-second shot with exactly the same framing as the image: the man fully visible from head to shoes, at the same size and in the same position in every frame. Natural realistic look, same lighting and colors as the image.

Keep the man exactly as in the image: identical face, messy dark hair, light stubble, skin, body and clothes (navy blue work coat, black t-shirt, black cargo pants, black boots). Do not redraw, sharpen or beautify the face, and do not change his hair. He stays in place: feet planted, his right hand keeps the "hang loose" sign at chest height the whole time, his left arm relaxed at his side, body facing the camera, head straight. No walking, no turning, no new gestures, no new people.

0 to 4.5 s: he stands still, looking into the camera with a calm, friendly smile; only natural breathing, blinking and one very small nod.
4.5 to 5.5 s: looking into the camera, he says warmly in Brazilian Portuguese: "Obrigado!" Only his mouth and face move; his body and hand stay still.
5.5 to 8 s: he keeps a friendly smile at the camera, standing still, breathing naturally.

The laboratory behind him stays exactly as in the image and does not move. Clear voice, quiet room ambience, no music, no subtitles, no text added on screen.
```

---

## 3. Se o vídeo der "falha ao gerar áudio"

A voz do Gemini não vai para o pitch (o "Obrigado!" do fechamento é das vozes reais); só preciso da boca mexendo.

1. Nas configurações, "retornar vídeos sem áudio", com o mesmo prompt.
2. Se ainda falhar, troque a linha do meio por:
   `4.5 to 5.5 s: looking into the camera, he clearly mouths the word "Obrigado" with a warm smile; his body and hand stay still.`

---

## 4. Depois de gerar

O que conferir antes de mandar (se algum falhar, vale gerar de novo):

- o rosto e o cabelo continuam os do Leo do começo ao fim
- ele não anda, não gira, e a mão continua no "hang loose"
- a câmera não aproxima nem anda
- o "Obrigado!" sai uma vez só, perto da metade do vídeo

Salve em `videos finais/leo_novo_obrigado.mp4` e me avise. Eu:

- recorto o Leo do vídeo novo e colo por cima do Leo do grupo, no mesmo lugar e tamanho
- encaixo o "Obrigado!" dele no "Obrigado!" do grupo
- recoloco as placas e troco o fechamento no pitch
