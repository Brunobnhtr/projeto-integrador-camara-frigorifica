/* GERADO por scripts/narracao/extrai_falas.mjs a partir de
   narracao_elevenlabs/FALAS.md (versão 4.2). Não edite à mão:
   mude o FALAS.md e rode `npm run narracao:cenas`. */
export default {
 "versao": "4.2",
 "cenas": [
  {
   "id": "desafio_01",
   "titulo": "a escala",
   "fala": "Imagine ensaiar cinquenta dispositivos eletrônicos ao mesmo tempo. Todos ligados, funcionando... enquanto uma receita de exemplo leva a temperatura de vinte graus negativos a sessenta positivos.",
   "silencio": 0,
   "legendas": [
    "receita de exemplo: −20 °C a +60 °C"
   ],
   "estimativa": 11
  },
  {
   "id": "desafio_02",
   "titulo": "a pergunta",
   "fala": "Cada um reage do seu jeito. Mas se o consumo de um deles sair do padrão... como descobrir qual foi, e quando?",
   "silencio": 0,
   "legendas": [],
   "estimativa": 9.4
  },
  {
   "id": "desafio_03",
   "titulo": "o que está em jogo",
   "fala": "Controlar a temperatura não basta. É preciso acompanhar cada dispositivo, e guardar um histórico confiável de cada ensaio.",
   "silencio": 0,
   "legendas": [],
   "estimativa": 7.2
  },
  {
   "id": "base_01",
   "titulo": "a base que funciona",
   "fala": "A cabine já faz o principal. Um Arduino comanda o ciclo: liga o frio, o calor, e lê as temperaturas. E uma tela permite escolher o ensaio.",
   "silencio": 0,
   "legendas": [
    "Arduino Mega: controle do ciclo · IHM: operação local"
   ],
   "estimativa": 10.8
  },
  {
   "id": "base_02",
   "titulo": "o próximo passo",
   "fala": "Cada dispositivo recebe a sua energia. O desafio agora é ir além: reunir as medições de cada unidade... e acompanhar como cada uma se comporta no ensaio.",
   "silencio": 0,
   "legendas": [
    "alimentação individual de cada dispositivo"
   ],
   "estimativa": 11.4
  },
  {
   "id": "base_03",
   "titulo": "o que a demanda aponta",
   "fala": "A própria demanda aponta onde evoluir: não há monitoramento remoto, a conectividade é limitada... e a capacidade de registro de dados é baixa.",
   "silencio": 0,
   "legendas": [
    "fonte: demanda Ensaios & Controle Tech"
   ],
   "estimativa": 9.8
  },
  {
   "id": "base_04",
   "titulo": "a oportunidade",
   "fala": "O sistema cumpre a sua função. A oportunidade é ir além... sem parar o que já funciona.",
   "silencio": 0,
   "legendas": [],
   "estimativa": 7.4
  },
  {
   "id": "esp_01",
   "titulo": "a entrada",
   "fala": "É aqui que entra o ESP32. Ele não substitui o Arduino... ele chega ao lado dele.",
   "silencio": 0,
   "legendas": [
    "ESP32: novo"
   ],
   "estimativa": 7
  },
  {
   "id": "esp_02",
   "titulo": "cada um no seu papel",
   "fala": "A divisão é clara. O Arduino continua responsável pelo controle térmico. O ESP32 amplia a capacidade de acompanhar, registrar e conectar.",
   "silencio": 0,
   "legendas": [],
   "estimativa": 8.4
  },
  {
   "id": "esp_03",
   "titulo": "a conversa",
   "fala": "O Arduino continua informando o andamento do ensaio: a etapa, as temperaturas, o que está ligado. O ESP32 recebe tudo a cada segundo... e associa à data e à hora.",
   "silencio": 0,
   "legendas": [
    "Serial a cada 1 s · conversor de nível 5 V ↔ 3,3 V"
   ],
   "estimativa": 12.6
  },
  {
   "id": "esp_04",
   "titulo": "para que serve cada recurso",
   "fala": "O ESP32 consulta os medidores, marca cada leitura com a hora de um relógio dedicado e guarda tudo num cartão de memória. E o Wi-Fi abre caminho para o ambiente digital.",
   "silencio": 0,
   "legendas": [
    "medidores (RS-485) · relógio DS3231 · cartão microSD · Wi-Fi"
   ],
   "estimativa": 12.4
  },
  {
   "id": "esp_05",
   "titulo": "modernizar sem interromper",
   "fala": "A arquitetura foi pensada para manter o controle independente. Se o ESP32 parar, o Arduino continua conduzindo o ensaio. O monitoramento pausa... mas o controle térmico permanece.",
   "silencio": 0,
   "legendas": [
    "ESP32 parado → controle continua · monitoramento pausado"
   ],
   "estimativa": 11.4
  },
  {
   "id": "medicao_01",
   "titulo": "um medidor por posição",
   "fala": "Agora, cada posição tem o seu próprio medidor. Ele fica no caminho da energia do produto e mede tensão, corrente, potência e fator de potência.",
   "silencio": 0,
   "legendas": [
    "PZEM-016: um por posição"
   ],
   "estimativa": 10
  },
  {
   "id": "medicao_02",
   "titulo": "a chamada",
   "fala": "Cada medidor tem um endereço, de um a cinquenta, em três trechos da rede. O ESP32 chama um por um... e cada um responde com a sua leitura.",
   "silencio": 0,
   "legendas": [
    "Modbus RTU · 9600 bit/s · 3 trechos: 20 + 20 + 10 medidores"
   ],
   "estimativa": 11.8
  },
  {
   "id": "medicao_03",
   "titulo": "sem parar",
   "fala": "E isso não para: os cinquenta são consultados em sequência, continuamente, durante todo o ensaio.",
   "silencio": 0,
   "legendas": [
    "volta completa ≈ 2 s (estimativa de cálculo · a medir em bancada)"
   ],
   "estimativa": 6
  },
  {
   "id": "medicao_04",
   "titulo": "a investigação, parte 1: o normal",
   "fala": "No gêmeo digital, cada tipo de produto tem uma faixa de consumo esperada para cada temperatura. Dentro dela... está tudo normal.",
   "silencio": 0,
   "legendas": [
    "faixa de referência no gêmeo: estimada · valores reais a definir com a empresa"
   ],
   "estimativa": 9
  },
  {
   "id": "medicao_05",
   "titulo": "a investigação, parte 2: algo muda",
   "fala": "Observe esta placa. Nesta simulação, uma falha ligada a uma solda fria faz o consumo subir trinta e cinco por cento abaixo de cinco graus negativos.",
   "silencio": 2,
   "legendas": [
    "falha simulada: solda fria · +35 % de consumo abaixo de −5 °C"
   ],
   "estimativa": 10.4
  },
  {
   "id": "medicao_06",
   "titulo": "a investigação, parte 3: a informação revela",
   "fala": "Na simulação, a leitura sai da faixa... e o sistema identifica a posição, a temperatura e o horário do desvio.",
   "silencio": 0,
   "legendas": [
    "desvio identificado e registrado"
   ],
   "estimativa": 8.6
  },
  {
   "id": "medicao_07",
   "titulo": "a investigação, parte 4: o resultado",
   "fala": "Em vez de procurar o problema entre cinquenta unidades, a equipe já sabe por onde começar a investigar.",
   "silencio": 0,
   "legendas": [],
   "estimativa": 7.2
  },
  {
   "id": "seguranca_01",
   "titulo": "a infraestrutura prevista",
   "fala": "Mais conexão não pode significar mais risco. Por isso o projeto também prevê reorganizar a infraestrutura: proteção contra choque, um quadro só para a medição... e proteção para cada produto.",
   "silencio": 0,
   "legendas": [
    "proposta: DR 30 mA · quadro de medição · proteção individual"
   ],
   "estimativa": 12.6
  },
  {
   "id": "seguranca_02",
   "titulo": "a emergência",
   "fala": "E a segurança não passa por nenhum programa. Um golpe na emergência... e o contator de comando cai. Compressor e resistência desligam pelos próprios fios.",
   "silencio": 1,
   "legendas": [
    "SE → KM0 → KM1 · KM2 (conforme o esquema)"
   ],
   "estimativa": 10.6
  },
  {
   "id": "seguranca_03",
   "titulo": "o limitador",
   "fala": "O mesmo vale para o calor: um limitador independente corta a resistência se ela passar do limite ajustado, mesmo que o Arduino falhe.",
   "silencio": 0,
   "legendas": [
    "limitador N1040 · ajuste de projeto: 95 °C"
   ],
   "estimativa": 9.2
  },
  {
   "id": "seguranca_04",
   "titulo": "físico e digital",
   "fala": "O Arduino e o ESP32 só são avisados. O ESP32 grava o evento, com data e hora. A proteção é física... a informação é digital.",
   "silencio": 0,
   "legendas": [],
   "estimativa": 10.6
  },
  {
   "id": "futuro_01",
   "titulo": "o histórico",
   "fala": "O histórico reúne as temperaturas registradas, as leituras dos medidores... e os desvios identificados, com a posição e o horário.",
   "silencio": 0,
   "legendas": [
    "exemplo de histórico no gêmeo digital"
   ],
   "estimativa": 8.6
  },
  {
   "id": "futuro_02",
   "titulo": "a próxima etapa",
   "fala": "E pelo Wi-Fi, esse histórico pode chegar a um painel no navegador. É a próxima etapa: o monitoramento remoto.",
   "silencio": 0,
   "legendas": [
    "dashboard · próxima etapa"
   ],
   "estimativa": 7.6
  },
  {
   "id": "futuro_03",
   "titulo": "o gêmeo digital",
   "fala": "Antes da montagem, tudo isso ganha vida neste gêmeo digital: as conexões, os sinais e diferentes condições de funcionamento, simulados.",
   "silencio": 0,
   "legendas": [
    "gêmeo digital: visualização e simulação · validação física: etapa de bancada"
   ],
   "estimativa": 8
  },
  {
   "id": "futuro_04",
   "titulo": "o fecho",
   "fala": "O Arduino comanda. O ESP32 conecta. E cinquenta ensaios deixam de ser só ensaios... para virar informação.",
   "silencio": 0,
   "legendas": [],
   "estimativa": 7.4
  }
 ],
 "corte": [
  "desafio_01",
  "desafio_02",
  "esp_01",
  "esp_02",
  "medicao_05",
  "medicao_06",
  "seguranca_02",
  "futuro_04"
 ]
};
