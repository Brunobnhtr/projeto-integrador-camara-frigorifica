# Narração do vídeo do protótipo (08/12/2026, versão 1)

Este é o segundo vídeo da entrega, que vai para o YouTube junto com o pitch. É o "O protótipo em 1 min 30 s" do
site: o gêmeo 3D funcionando sozinho, com a narração de um de nós e legendas. O texto tem 7 falas, cerca de
1 min 16 s ao todo.

1. Como gravar
2. O texto (7 falas)
3. Depois de gravar

---

## 1. Como gravar

- **Uma pessoa só**, do começo ao fim, numa gravação única no celular (como as falas do pitch).
- Lugar silencioso, celular a um palmo da boca, sem vento e sem ventilador ligado.
- **Entre uma fala e outra, conte 2 segundos em silêncio.** É por essas pausas que o áudio é cortado em cenas.
- As reticências (`...`) são pausas curtas, de meio segundo. As palavras em **negrito** pedem ênfase.
- Ritmo de conversa, sem pressa. Se errar, pare, respire e repita a fala inteira desde o começo. Os erros
  são cortados depois.

## 2. O texto (7 falas)

**Fala 1 · o problema** (cerca de 12 s)
> Nesta cabine, cinquenta produtos são ensaiados ao mesmo tempo, no frio e no calor. O Arduino controla o ciclo...
> mas ninguém vê o que acontece lá dentro. Uma falha só aparece no fim.

*(2 segundos em silêncio)*

**Fala 2 · o ESP32** (cerca de 11 s)
> A nossa implementação acrescenta um ESP32 ao painel, sem mexer no controle do Arduino. Ele conecta no Wi-Fi,
> acerta o relógio e grava tudo num cartão de memória.

*(2 segundos em silêncio)*

**Fala 3 · a medição** (cerca de 8 s)
> Em cada posição, um medidor de energia mede a tensão, a corrente e a potência do produto.

*(2 segundos em silêncio)*

**Fala 4 · a rede** (cerca de 8 s)
> O ESP32 pergunta aos cinquenta medidores, um por vez, por uma rede RS-485... e recebe cada leitura.

*(diga "érre-ésse quatro-oito-cinco")*

*(2 segundos em silêncio)*

**Fala 5 · o dashboard** (cerca de 10 s)
> Tudo vira um dashboard no navegador: a temperatura, a etapa do ensaio e o consumo das cinquenta posições,
> **ao vivo**, no computador ou no celular.

*(2 segundos em silêncio)*

**Fala 6 · a falha detectada** (cerca de 11 s)
> E quando um produto sai da faixa, o sistema aponta **na hora** qual posição falhou, quando e por quê... e grava
> o desvio.

*(2 segundos em silêncio)*

**Fala 7 · o resultado** (cerca de 10 s)
> A câmara e o painel continuam os mesmos. Com cerca de cinco mil reais em ESP32, medidores e rede... o ensaio
> **deixa de ser cego**.

## 3. Depois de gravar

Salve o arquivo do jeito que sair do celular (m4a, mp3 ou wav) na pasta
`entrega_senai/04_pitch/audio video prototipo/`. Se preferir, deixe no celular e avise: o áudio pode ser puxado
de lá pela rede, como o da fala final do pitch.

Com o áudio pronto, ele é limpo e cortado nas 7 falas. O site passa a tocar a voz gravada no lugar da voz do
navegador, e o vídeo é gravado em 1080p, com legendas, pronto para o YouTube.
