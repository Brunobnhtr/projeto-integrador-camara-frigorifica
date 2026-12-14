# Take final: Bruno sozinho no laboratório (prompt para o Gemini)

Gerado em 2026-12-08. Este arquivo substitui os prompts anteriores do take final.

## Índice

1. O que vai ser feito
2. Como gerar no Gemini
3. O prompt (copiar inteiro)
4. Se sair errado: correções rápidas
5. Gravação do seu áudio
6. Onde salvar

## 1. O que vai ser feito

- No take atual, os cinco aparecem colados, e a fala "Somos a equipe..." ficou ruim.
- Agora cada um entra recortado separado:
  - Gilberson, Leo, Tauan e Pedro saem do take atual, já recortados.
  - O Bruno, no meio, vem de um vídeo novo do Gemini, gerado sozinho.
- Depois, os cinco são colocados no fundo LAB_REFERENCIA, mais afastados uns dos outros e sem se sobrepor.
- O Bruno fica no centro e um pouco à frente.
- O áudio do vídeo do Gemini é jogado fora: entra a sua gravação, e a boca é sincronizada com ela.

## 2. Como gerar no Gemini

1. Abra o Gemini e escolha **Vídeo** (Veo).
2. Anexe a imagem `bruno_inicio_gemini.png`, que está nesta pasta. Ela vai ser o primeiro quadro: o laboratório vazio com você no centro.
3. Formato **16:9** (paisagem).
4. Cole o prompt da seção 3 inteiro.
5. Gere 2 ou 3 versões e escolha a que tiver:
   - os pés parados no mesmo lugar (ele não pode andar para a frente);
   - as mãos perto do corpo (não podem abrir para os lados, porque aí invadem o espaço dos colegas);
   - a câmera parada;
   - ninguém mais aparecendo;
   - a boca bem visível falando a frase e depois o "Obrigado!".

## 3. O prompt (copiar inteiro)

```
Animate this image. Static locked-off camera on a tripod, the exact same framing as the image for the whole video: no zoom, no pan, no camera movement, no cut.

The man in the center is the only person in the video. He stays standing on the same spot for the whole video: his feet do not move, he does not walk, he does not step forward. Keep his face, bald head, skin tone, navy blue work coat with the three white stripes, black t-shirt, dark trousers and black shoes exactly as in the image.

He looks straight at the camera, confident and friendly, and speaks in Brazilian Portuguese, with a clear, natural male voice and well-articulated lip movements:

0 to 1 s: he smiles, looking at the camera, arms relaxed.
1 to 4 s: he says "Somos a equipe de Eletrotécnica da Firjan SENAI." While speaking he makes one small open-hand gesture in front of his chest, with his elbows close to his body. His hands never go wider than his shoulders.
4 to 5 s: short pause, warm smile, hands come back down.
5 to 6 s: he says "Obrigado!" with a small nod and a big smile, mouth clearly open.
6 to 8 s: he keeps smiling at the camera, standing still, arms relaxed by his sides.

The laboratory stays exactly as in the image: the blue sign "LABORATÓRIO DE ENSAIOS TÉRMICOS / Ensaios & Controle Tech", the small signs, the clock, the TV screen with the dashboard, the white climatic chamber, the control panel, the green "SAÍDA" sign, the door, the windows, the yellow floor lines and the glossy floor. Bright, even, neutral lab lighting. No background music.

Negative: no other people, no extra hands, no walking, no stepping, no camera motion, no zoom, no change of clothes, no hair on his head, no glasses, no wide arm gestures, no morphing objects, no new text, no subtitles, no captions.
```

## 4. Se sair errado: correções rápidas

Gere de novo com o mesmo prompt, acrescentando no fim a frase da situação:

| O que deu errado | Acrescente no fim do prompt |
|---|---|
| Ele anda para a frente | `His feet stay planted on the floor for the entire video.` |
| Abre os braços demais | `His hands stay in front of his body, never to the sides.` |
| A câmera se aproxima | `The camera does not move at all; his full body stays visible from head to shoes.` |
| Aparece outra pessoa | `There is nobody else in the room.` |
| A boca fala pouco | `His mouth opens clearly on every syllable.` |

## 5. Gravação do seu áudio

- O jeito mais fácil de a boca bater: **grave depois de gerar o vídeo, assistindo a ele e falando junto**, no mesmo ritmo (como uma dublagem).
- Fale as duas falas na mesma gravação, como no vídeo:
  - "Somos a equipe de Eletrotécnica da Firjan SENAI."
  - pausa curta;
  - "Obrigado!"
- Se mudar a frase (por exemplo, para "Firjan SENAI SESI"), me avise, para eu trocar a legenda.
- O "Obrigado!" dos outros quatro continua o das gravações deles, junto com o seu, em coro.
  - Se quiser um coro novo também, grave e mande.
- Pode ser MP3, M4A ou WAV. Eu ajusto o volume para ficar igual às outras falas.

## 6. Onde salvar

Na pasta `entrega_senai/04_pitch/edicao/final_equipe/separado/`:

- o vídeo escolhido do Gemini: `bruno_gemini.mp4`;
- o seu áudio: `bruno_fala_nova.mp3` (ou `.m4a` / `.wav`).
