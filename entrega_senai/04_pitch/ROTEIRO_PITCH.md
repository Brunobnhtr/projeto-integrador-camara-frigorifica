# Vídeo Pitch: produção no Higgsfield

> **Regra do SENAI:** de 2 a 3 min · YouTube **não listado** · narração **e legendas** ·
> ao menos 1 integrante aparecendo · dados reais · "venda a ideia".
> **Duração alvo deste roteiro: 2 min 40 s** (folga de 20 s para respiros e trilha).
> Legendas prontas: [`PITCH_LEGENDAS.srt`](PITCH_LEGENDAS.srt).

---

## 1 · Conceito

**"O ensaio deixa de ser cego."** Cinco técnicos dentro de um laboratório de ensaios de
uma indústria de eletrônicos, ao lado da cabine climática. Começa no escuro, às 3 da manhã,
com uma placa falhando sem ninguém ver. Termina com a mesma cabine, agora com o dashboard aceso
e a falha apontada na hora.

**Estética:** cinema industrial, luz fria azulada com acentos âmbar, lente anamórfica 35 mm,
profundidade de campo rasa, 24 fps, contraste moderado. Paleta: azul-petróleo, cinza-aço e o
verde/vermelho dos indicadores.

**A "maquete":** o gêmeo digital 3D aparece numa **TV grande de 75" na parede do laboratório** e
num **tablet** na mão de quem apresenta. Para os planos de detalhe, usem gravações de tela
reais do site (modo Simulação real), compostas na TV na edição. Assim a imagem do protótipo é
a verdadeira, e não uma invenção da IA.

---

## 2 · Personagens: criar 1 identidade por aluno

No Higgsfield, crie uma **identidade de personagem para cada aluno** a partir de **10 a 20
fotos** dele: rosto de frente, de perfil e de 3/4, com luz boa, sem óculos escuros e com
expressões variadas. Use **o mesmo figurino em todos os planos**, para manter a continuidade.

| Personagem | Papel no pitch | Figurino (igual em todos os planos) |
|---|---|---|
| **Bruno Garro Alves** | abre e fecha; fala do valor | camisa polo azul-marinho, crachá, calça cinza |
| **Gilberson do Valle** | apresenta o problema | jaleco branco sobre camiseta cinza |
| **Leonardo Efísio da Silva** | apresenta a solução | camisa social azul-clara, mangas dobradas |
| **Pedro Henrique Barbosa Inacio da Silva** | explica como funciona | colete de segurança cinza sobre camiseta preta |
| **Tauan Canuto Ribeiro** | mostra os resultados | camisa polo cinza-chumbo, tablet na mão |

> ⚠️ **Regra do SENAI:** pelo menos um integrante precisa aparecer. Com avatares criados a partir
> das fotos de vocês, a regra é atendida pela imagem. Mesmo assim, **gravem o plano 7 (fechamento)
> de verdade, com o celular**: é a garantia diante da banca de que a equipe é real.

**Voz:** gravem **cada fala com a própria voz** (celular perto da boca, num quarto silencioso) e
usem o recurso de sincronia labial do Higgsfield. A voz real convence mais a banca que a voz
sintética e resolve a questão da autenticidade.

---

## 3 · Cenários

| Código | Cenário | Prompt base (em inglês, que o modelo entende melhor) |
|---|---|---|
| **C1** | Fachada da fábrica à noite | `exterior of a modern electronics factory at night, light rain, wet asphalt reflecting blue and amber lights, cinematic, anamorphic 35mm` |
| **C2** | Laboratório de ensaios, escuro | `industrial thermal test laboratory at 3 a.m., dim cold blue light, a stainless steel climatic test chamber with a glass window showing racks of green circuit boards, a grey electrical control panel beside it, cinematic, shallow depth of field` |
| **C3** | Laboratório de ensaios, aceso | `same industrial thermal test laboratory, bright clean daylight from high windows, a 75-inch wall TV showing a 3D digital twin of the test chamber, grey electrical panels, polished epoxy floor, cinematic` |
| **C4** | Painel aberto (detalhe) | `close-up of an open industrial electrical panel, DIN rail circuit breakers, contactors, an Arduino Mega and an ESP32 board, neat wiring ducts, white wire labels, cinematic macro` |

---

## 4 · Plano a plano

> Cada plano do Higgsfield dura de 5 a 10 s. Gere **a imagem-chave** de cada plano (personagem +
> cenário + enquadramento) e depois **anime-a** com o movimento de câmera indicado. A fala
> entra por sincronia labial com o áudio gravado. Tempo total: **2 min 40 s**.

### Plano 1 · Abertura (0:00–0:14)
- **Cenário:** C1, depois C2 · **Câmera:** *Crane down* da fachada, corte para *Dolly in* lento na janela da câmara
- **Imagem:** pela janela da câmara, uma placa entre muitas apaga o LED verde. Ninguém no laboratório.
- **Prompt de ação:** `a single green status LED on one circuit board inside the chamber flickers and goes dark, no people, ominous silence, slow push-in`
- **Fala (BRUNO, em off):**
  > Imagine cinquenta produtos eletrônicos ligados dentro de uma câmara, indo de vinte graus negativos a sessenta positivos. Um deles falha às três da manhã. Ninguém vê.

### Plano 2 · O problema (0:14–0:34)
- **Cenário:** C2 · **Câmera:** *Handheld* sutil, plano médio · **Personagem:** GILBERSON, de pé ao lado da câmara
- **Prompt de ação:** `young technician in a white lab coat stands beside the climatic chamber, looks at the camera, serious, explaining, cold blue light`
- **Fala (GILBERSON):**
  > Foi esse o desafio que a Ensaios & Controle Tech nos trouxe. A cabine é comandada por Arduino, mas não tem monitoramento remoto nem registro. A falha só aparece no fim do ciclo, e o ensaio inteiro é refeito.

### Plano 3 · A solução (0:34–0:56)
- **Cenário:** transição C2 → C3 (as luzes do laboratório acendem) · **Câmera:** *Orbit* lento ao redor de LEONARDO
- **Prompt de ação:** `overhead lights switch on row by row, the lab turns bright, a young engineer in a light blue shirt turns to the camera and smiles confidently, the wall TV lights up with a 3D model of the test chamber`
- **Fala (LEONARDO):**
  > Nossa proposta: manter o Arduino no controle e acrescentar um ESP32 para a conectividade. E, como a cabine real não pode parar, construímos primeiro um gêmeo digital: uma réplica 3D completa, com peças comerciais reais.
- **Edição:** na TV, a gravação de tela da **visão geral do 3D girando**.

### Plano 4 · Como funciona (0:56–1:26)
- **Cenário:** C4 e depois C3 · **Câmera:** *Macro dolly* pelo painel, corte para *Medium shot* de PEDRO apontando a TV
- **Prompt de ação:** `slow macro dolly along DIN rail breakers and an ESP32 board with a blinking blue LED; cut to a technician in a grey safety vest pointing at the wall TV showing a live dashboard`
- **Fala (PEDRO):**
  > Cada uma das cinquenta posições tem o próprio disjuntor e um medidor de energia. O ESP32 lê todos pela rede RS-485 e mostra tensão, corrente e potência num dashboard, ao vivo. E a emergência e o limitador de temperatura agem direto no hardware, mesmo se o software travar.
- **Edição:** na TV, a gravação de tela do **dashboard** e do **monitor serial do ESP32**.

### Plano 5 · Os resultados (1:26–1:56)
- **Cenário:** C3 · **Câmera:** *Over-the-shoulder* sobre o tablet de TAUAN, depois *Push-in* no rosto dele
- **Prompt de ação:** `young technician in a charcoal polo holds a tablet showing a grid of 50 green squares with two red ones, he looks up at the camera with a proud subtle smile`
- **Fala (TAUAN):**
  > Na simulação, o controle segurou a temperatura com desvio de menos de meio grau. E, dos cinquenta produtos, o sistema achou exatamente os dois com defeito, com hora e motivo. Um validador ainda confere, sozinho, os setecentos e vinte e cinco fios do projeto.
- **Edição:** no tablet, a gravação de tela da **grade de 50 posições com os 2 reprovados em vermelho**.

### Plano 6 · O valor (1:56–2:20)
- **Cenário:** C3 · **Câmera:** *Dolly out* lento revelando os cinco juntos ao fundo · **Personagem:** BRUNO em primeiro plano
- **Prompt de ação:** `young man in a navy polo with a badge speaks to camera, camera slowly pulls back revealing four teammates standing behind him near the test chamber`
- **Fala (BRUNO):**
  > A implantação real foi orçada em cerca de cinquenta e um mil reais, e cada ensaio salvo economiza horas de máquina e de mão de obra. Além disso, o gêmeo digital vira uma ferramenta de treinamento, sem risco nenhum.

### Plano 7 · Fechamento (2:20–2:40) — **gravar de verdade, com o celular**
- **Cenário:** sala da escola ou laboratório do SENAI · **Câmera:** celular na horizontal, no tripé, plano americano com os cinco
- **Falas (uma frase por aluno, olhando para a câmera):**
  > **GILBERSON:** O ensaio deixa de ser cego.
  > **LEONARDO:** Passa a ser observável,
  > **PEDRO:** registrado
  > **TAUAN:** e diagnosticado a distância.
  > **BRUNO:** Somos a equipe de Eletrotécnica da Firjan SENAI. Obrigado!
- **Cartela final (5 s):** título do projeto, os 5 nomes, o orientador Edgar Ferreira Barbosa, o logo da Firjan SENAI e o link do site.

---

## 5 · Montagem

1. **Trilha:** instrumental eletrônica e tensa até 0:34 e inspiradora a partir do Plano 3, com o volume baixo sob as falas.
2. **Áudio:** as falas gravadas por vocês, normalizadas em −14 LUFS.
3. **Legendas:** importem o [`PITCH_LEGENDAS.srt`](PITCH_LEGENDAS.srt) no editor (CapCut, DaVinci) e confiram a sincronia.
4. **Gravações de tela do 3D:** no site, modo **Simulação real**, com a opção **Gravar tela** em 1080p.
5. **Conferência final:** duração entre **2:00 e 3:00**. Publicar no YouTube como **não listado** e colar o link no Anexo 1 do resumo.

## 6 · Números citados (todos do validador e do simulador do projeto)

| Número | Origem |
|---|---|
| 50 produtos, −20 a +60 °C | demanda da empresa e receita do ciclo |
| desvio de 0,46 K ("menos de meio grau") | `npm run valida`, simulação do ciclo |
| 2 de 2 defeitos encontrados | `npm run valida`, DUT-03 e DUT-09 |
| 725 fios | `npm run valida`, rede elétrica |
| ≈ R$ 51 mil | `npm run valida`, custos (câmara + painel + quadro) |
