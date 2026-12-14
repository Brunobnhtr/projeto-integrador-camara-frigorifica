/* GERADO por scripts/narracao/extrai_falas.mjs a partir de
   narracao_elevenlabs/FALAS_PROTOTIPO.md (versão 2.0). Não edite à mão:
   mude o FALAS_PROTOTIPO.md e rode `npm run narracao:cenas`. */
export default {
 "versao": "2.0",
 "cenas": [
  {
   "id": "proto_01",
   "titulo": "o problema",
   "fala": "Nesta cabine, cinquenta produtos são ensaiados ao mesmo tempo, no frio e no calor. O Arduino controla o ciclo... mas ninguém vê o que acontece lá dentro. Uma falha só aparece no fim.",
   "silencio": 0,
   "legendas": [
    "50 produtos em ensaio ao mesmo tempo",
    "antes: sem monitoramento e sem registro"
   ],
   "estimativa": 13.8
  },
  {
   "id": "proto_02",
   "titulo": "o ESP32",
   "fala": "A nossa implementação acrescenta um ESP32 ao painel, sem mexer no controle do Arduino. Ele conecta no Wi-Fi, acerta o relógio e grava tudo num cartão de memória.",
   "silencio": 0,
   "legendas": [
    "novo: ESP32 ao lado do Arduino",
    "Wi-Fi · relógio · cartão de memória"
   ],
   "estimativa": 11.2
  },
  {
   "id": "proto_03",
   "titulo": "a medição",
   "fala": "Em cada posição, um medidor de energia mede a tensão, a corrente e a potência do produto.",
   "silencio": 0,
   "legendas": [
    "novo: um medidor PZEM-016 por posição",
    "tensão · corrente · potência"
   ],
   "estimativa": 6.8
  },
  {
   "id": "proto_04",
   "titulo": "a rede",
   "fala": "O ESP32 pergunta aos cinquenta medidores, um por vez, por uma rede RS-485... e recebe cada leitura.",
   "silencio": 0,
   "legendas": [
    "novo: rede RS-485 · Modbus",
    "50 medidores, um por vez"
   ],
   "estimativa": 7.4
  },
  {
   "id": "proto_05",
   "titulo": "o dashboard",
   "fala": "Tudo vira um dashboard no navegador: a temperatura, a etapa do ensaio e o consumo das cinquenta posições, ao vivo, no computador ou no celular.",
   "silencio": 0,
   "legendas": [
    "dashboard no navegador, pelo Wi-Fi",
    "computador ou celular"
   ],
   "estimativa": 10
  },
  {
   "id": "proto_06",
   "titulo": "a falha detectada",
   "fala": "E quando um produto sai da faixa, o sistema aponta na hora qual posição falhou, quando e por quê... e grava o desvio.",
   "silencio": 0,
   "legendas": [
    "posição 09: fora da faixa",
    "alerta na hora, com data e hora"
   ],
   "estimativa": 9.8
  },
  {
   "id": "proto_07",
   "titulo": "o resultado",
   "fala": "A câmara e o painel continuam os mesmos. Com cerca de cinco mil reais em ESP32, medidores e rede... o ensaio deixa de ser cego.",
   "silencio": 0,
   "legendas": [
    "câmara e painel: os mesmos de antes",
    "modernização: ≈ R$ 5 mil"
   ],
   "estimativa": 10.6
  }
 ],
 "corte": []
};
