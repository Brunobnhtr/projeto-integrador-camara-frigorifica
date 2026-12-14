/* GERADO por scripts/narracao/extrai_falas.mjs a partir de
   narracao_elevenlabs/FALAS_ENERGIZACAO.md (versão 2.0). Não edite à mão:
   mude o FALAS_ENERGIZACAO.md e rode `npm run narracao:cenas`. */
export default {
 "versao": "2.0",
 "cenas": [
  {
   "id": "entrada_01",
   "titulo": "tudo apagado",
   "fala": "Esta é a nossa cabine de ensaios térmicos... e, por enquanto, ela está completamente desligada. Tudo o que aparece em cinza está sem energia. E toda a energia que vai acordar a cabine chega por um único cabo, de duzentos e vinte volts.",
   "silencio": 0,
   "legendas": [
    "cinza = sem energia",
    "entrada: um cabo de 220 V"
   ],
   "estimativa": 17.8
  },
  {
   "id": "entrada_02",
   "titulo": "por etapas",
   "fala": "Na primeira partida, todos os disjuntores começam desligados. Assim, a energia entra aos poucos, uma etapa de cada vez... e, se alguma coisa estiver errada, a gente descobre exatamente onde.",
   "silencio": 0,
   "legendas": [
    "primeira partida: tudo desligado",
    "NR-10: profissional habilitado"
   ],
   "estimativa": 12.6
  },
  {
   "id": "entrada_03",
   "titulo": "o disjuntor geral, sem tensão",
   "fala": "Este é o disjuntor geral. Ele protege o cabo de entrada: se passar corrente demais, ele desarma antes que o cabo esquente. Como a chave geral ainda está aberta, posso ligá-lo com segurança... ainda não existe tensão aqui dentro.",
   "silencio": 0,
   "legendas": [
    "QG: disjuntor geral 25 A"
   ],
   "estimativa": 16.2
  },
  {
   "id": "entrada_04",
   "titulo": "a chave geral",
   "fala": "Porta fechada. Agora sim, giramos a chave geral. A energia passa pelo disjuntor geral e se divide em dois caminhos: um vai para o quadro de medição, e o outro passa pelo DR... o dispositivo que desliga tudo se perceber uma fuga de corrente, como a de alguém tomando choque. O brilho amarelo mostra onde a energia chegou e parou.",
   "silencio": 0,
   "legendas": [
    "Q0 → QG → dois ramos",
    "DR 30 mA: câmara e painel · QF5: quadro de medição"
   ],
   "estimativa": 24.6
  },
  {
   "id": "painel_01",
   "titulo": "os cinco circuitos, de uma vez",
   "fala": "Agora ligamos os cinco disjuntores dos circuitos, todos juntos. Cada um cuida de uma parte da cabine: o compressor, a resistência, o ventilador, as fontes do comando... e o quadro de medição. Se um deles tiver problema, só aquela parte desliga.",
   "silencio": 0,
   "legendas": [
    "QF1 compressor · QF2 resistência · QF3 ventilador",
    "QF4 fontes e limitador · QF5 quadro de medição"
   ],
   "estimativa": 17
  },
  {
   "id": "painel_02",
   "titulo": "a força espera",
   "fala": "Repare que nada começou a funcionar. A energia chegou até os contatores, essas chaves grandes que fecham quando a bobina delas é energizada... e parou ali. O compressor e a resistência só ligam quando o contator fechar.",
   "silencio": 0,
   "legendas": [
    "contator: chave de força acionada por bobina"
   ],
   "estimativa": 15.4
  },
  {
   "id": "painel_03",
   "titulo": "as fontes e a porta",
   "fala": "As fontes acendem na hora. Uma transforma os duzentos e vinte volts em vinte e quatro, para o comando e os sensores. A outra, em cinco volts, para a eletrônica. Na porta, a luz branca avisa: painel energizado... e o limitador de temperatura já começa a vigiar a resistência, por conta própria.",
   "silencio": 0,
   "legendas": [
    "PS1: 24 V do comando · PS2: 5 V da eletrônica",
    "H1: painel energizado"
   ],
   "estimativa": 21.4
  },
  {
   "id": "painel_04",
   "titulo": "o Arduino e a tela",
   "fala": "Com os cinco volts, acorda o cérebro da cabine: o Arduino. É ele quem controla o ensaio, lendo os sensores e ligando cada carga na hora certa. A tela de toque acende junto, mostra que está carregando... e, em poucos segundos, aparece a tela principal.",
   "silencio": 0,
   "legendas": [
    "Arduino Mega: controla o ensaio",
    "IHM: tela de toque 7\""
   ],
   "estimativa": 18.6
  },
  {
   "id": "painel_05",
   "titulo": "o ESP32, o dashboard e o monitor serial",
   "fala": "Ao lado do Arduino, acorda o ESP32. Ele cuida da medição e do registro: conecta no Wi-Fi, acerta o relógio pela internet e prepara o cartão de memória onde o ensaio vai ser gravado. Conectado, ele coloca no ar o dashboard: qualquer computador ou celular da rede abre e acompanha o ensaio ao vivo. Nesta janela, você acompanha tudo o que ele está fazendo... é o monitor serial dele.",
   "silencio": 0,
   "legendas": [
    "ESP32: medição, registro e Wi-Fi",
    "relógio DS3231 · cartão microSD",
    "dashboard no ar pelo Wi-Fi"
   ],
   "estimativa": 28.2
  },
  {
   "id": "produtos_01",
   "titulo": "o quadro de medição, de uma vez",
   "fala": "Agora o quadro de medição, onde ficam os cinquenta produtos. Ele tem dois DRs próprios, um para as prateleiras de baixo e outro para as de cima. Ligamos tudo de uma vez: os disjuntores das cinco prateleiras... e os cinquenta disjuntores individuais, um para cada produto.",
   "silencio": 0,
   "legendas": [
    "DR-P1: prateleiras 1 e 2 · DR-P2: 3 a 5",
    "FQ-1 … FQ-5 · DP-01 … DP-50"
   ],
   "estimativa": 19
  },
  {
   "id": "produtos_02",
   "titulo": "cada posição tem o seu",
   "fala": "Cada produto tem o seu próprio disjuntor e o seu próprio medidor. Assim, se um produto der curto, só ele desliga... e o ensaio dos outros continua. E veja os pacotes correndo pelo cabo: o ESP32 já está chamando os cinquenta medidores.",
   "silencio": 0,
   "legendas": [
    "cada posição: disjuntor + medidor PZEM-016"
   ],
   "estimativa": 17.4
  },
  {
   "id": "comando_01",
   "titulo": "tudo ligado, nada gira",
   "fala": "Tudo energizado... e, mesmo assim, nada gira. Isso é de propósito: ter energia não é o mesmo que ter permissão para ligar. Falta o operador dar a partida no comando.",
   "silencio": 0,
   "legendas": [
    "energizado ≠ liberado"
   ],
   "estimativa": 12.6
  },
  {
   "id": "comando_02",
   "titulo": "o LIGA e o selo",
   "fala": "Um toque no botão verde, o LIGA. Os vinte e quatro volts passam pelo botão de emergência, pelo botão desliga... e fecham o contator de comando. Quando o dedo sai, ele continua fechado, porque passa a alimentar a própria bobina. É o que se chama de selo.",
   "silencio": 0,
   "legendas": [
    "S1 → KM0 · selo 13-14"
   ],
   "estimativa": 19.4
  },
  {
   "id": "comando_03",
   "titulo": "as bobinas liberadas",
   "fala": "A partir de agora, os contatores das cargas podem ser acionados. E repare: basta apertar a emergência para desfazer esse selo... e tudo para na hora.",
   "silencio": 0,
   "legendas": [
    "KM0 selado: 24 V para as bobinas"
   ],
   "estimativa": 11
  },
  {
   "id": "ensaio_01",
   "titulo": "a receita",
   "fala": "Na tela, o operador escolhe o tipo de ensaio: só frio, só calor... ou o ciclo completo, que vai de vinte graus negativos até sessenta positivos.",
   "silencio": 0,
   "legendas": [
    "receita de exemplo: ciclo −20 °C / +60 °C"
   ],
   "estimativa": 11
  },
  {
   "id": "ensaio_02",
   "titulo": "INICIAR",
   "fala": "Ao tocar em iniciar, o Arduino faz uma checagem antes de ligar qualquer coisa. A porta da câmara está fechada? A emergência está solta? O comando está ligado? O limitador está normal? Tudo certo...",
   "silencio": 0,
   "legendas": [
    "intertravamentos conferidos pelo Arduino (conforme o projeto)"
   ],
   "estimativa": 14.2
  },
  {
   "id": "ensaio_03",
   "titulo": "primeiro o ar, depois o frio",
   "fala": "Primeiro, ele liga o ventilador, para o ar circular por toda a câmara. Depois vem o frio: o pressostato confere a pressão do gás, o contator fecha... e o compressor parte.",
   "silencio": 0,
   "legendas": [
    "K4 → ventilador · K3 → solenoide · K1 → KM1 → compressor"
   ],
   "estimativa": 13
  },
  {
   "id": "ensaio_04",
   "titulo": "o calor, sob vigilância",
   "fala": "A resistência também fica liberada, mas sempre com a autorização do limitador. Agora, na descida da temperatura, ela fica em zero: só entra para acertar a temperatura com precisão... sem passar do ponto.",
   "silencio": 0,
   "legendas": [
    "limitador → KM2 · SSR: 0 % na descida"
   ],
   "estimativa": 13.8
  },
  {
   "id": "ensaio_05",
   "titulo": "luz verde",
   "fala": "Luz verde: o ensaio está em andamento. Do cabo de entrada até o último produto, cada peça só ligou quando chegou a sua vez.",
   "silencio": 1,
   "legendas": [
    "H2: ensaio em andamento"
   ],
   "estimativa": 9.6
  },
  {
   "id": "leitura_01",
   "titulo": "o medidor por dentro",
   "fala": "Vamos olhar de perto um desses medidores. A fase do produto passa por dentro dele. Enquanto o produto funciona, ele mede a tensão, a corrente que o produto puxa e, multiplicando as duas, a potência... várias vezes por segundo.",
   "silencio": 0,
   "legendas": [
    "PZEM-016: a fase do produto passa por dentro dele",
    "mede V · A · W · FP · kWh"
   ],
   "estimativa": 16.2
  },
  {
   "id": "leitura_02",
   "titulo": "pergunta e resposta",
   "fala": "Só que o medidor não tem visor. Quem lê os valores é o ESP32, pelo cabo de comunicação. Ele pergunta para um medidor de cada vez: posição um, quanto você está medindo? E o medidor responde. Depois a posição dois, a três... até a cinquenta. E começa tudo de novo.",
   "silencio": 0,
   "legendas": [
    "Modbus RTU · 9600 bit/s",
    "endereços 1 a 50, um por vez"
   ],
   "estimativa": 20.6
  },
  {
   "id": "leitura_03",
   "titulo": "tudo vira registro",
   "fala": "Cada resposta vira uma linha no cartão de memória, com a data e a hora do relógio. No fim, cada produto tem a sua história completa: quanto consumiu, em que temperatura... e em que momento.",
   "silencio": 0,
   "legendas": [
    "cartão: um arquivo por ensaio",
    "data e hora do relógio DS3231"
   ],
   "estimativa": 14.6
  },
  {
   "id": "falha_01",
   "titulo": "o tempo acelera",
   "fala": "Agora vamos acelerar o tempo. Mais de uma hora de ensaio passa em poucos segundos: a câmara esfria, chegando perto dos vinte graus negativos... e o ESP32 continua lendo os cinquenta produtos, o tempo todo.",
   "silencio": 0,
   "legendas": [
    "tempo acelerado no gêmeo",
    "ciclo: descida até −20 °C"
   ],
   "estimativa": 14.6
  },
  {
   "id": "falha_02",
   "titulo": "um produto sai da faixa",
   "fala": "E aqui está o motivo de tudo isso. A placa da posição nove começou a consumir mais do que deveria, quando passou de cinco graus negativos. É uma solda fria... um defeito que, em temperatura ambiente, ninguém perceberia. O ESP32 registra o desvio, e a tela conta um produto reprovado.",
   "silencio": 0,
   "legendas": [
    "posição 09: placa de controle",
    "falha simulada: solda fria abaixo de −5 °C"
   ],
   "estimativa": 20.6
  },
  {
   "id": "falha_03",
   "titulo": "curto num produto",
   "fala": "E se um produto entrar em curto? O disjuntor dele desarma na hora. Só aquela posição apaga, o medidor para de responder, e o ESP32 anota o horário exato... enquanto os outros quarenta e nove seguem no ensaio.",
   "silencio": 0,
   "legendas": [
    "DP-23 desarmou · posição 23 isolada",
    "as outras 49 seguem no ensaio"
   ],
   "estimativa": 15.8
  },
  {
   "id": "falha_04",
   "titulo": "o ventilador parado",
   "fala": "Agora, uma falha da própria cabine: o ventilador recebeu a ordem de girar, mas está parado. O sistema percebe, acende a luz vermelha na porta e mostra o alarme na tela. Resolvido o problema, o alarme se apaga... mas continua registrado no cartão.",
   "silencio": 0,
   "legendas": [
    "alarme: ventilador comandado e parado",
    "H4: luz vermelha de falha"
   ],
   "estimativa": 17.8
  },
  {
   "id": "falha_05",
   "titulo": "a emergência",
   "fala": "E se alguém precisar parar tudo de uma vez? Um golpe no botão de emergência. O selo do contator de comando se desfaz, e todas as cargas desligam no mesmo instante. Repare na energia sumindo dos fios do comando.",
   "silencio": 0,
   "legendas": [
    "emergência: o selo do KM0 se desfaz",
    "todas as cargas desligam"
   ],
   "estimativa": 15.6
  },
  {
   "id": "falha_06",
   "titulo": "nada volta sozinho",
   "fala": "Mesmo depois de destravar a emergência, nada volta a ligar sozinho: o operador precisa conferir a cabine, apertar o LIGA... e iniciar de novo. É assim que o gêmeo digital mostra, peça por peça, como a cabine funciona... e como ela se protege.",
   "silencio": 0,
   "legendas": [
    "destravar não religa nada",
    "o operador confere, aperta LIGA e inicia"
   ],
   "estimativa": 18.4
  }
 ],
 "corte": [
  "entrada_04",
  "painel_01",
  "painel_05",
  "produtos_01",
  "comando_02",
  "ensaio_02",
  "leitura_02",
  "falha_02",
  "falha_05"
 ]
};
