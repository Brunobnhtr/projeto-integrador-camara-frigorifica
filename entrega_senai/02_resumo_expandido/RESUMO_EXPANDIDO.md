# GÊMEO DIGITAL DE CABINE CLIMATIZADA PARA ENSAIOS TÉRMICOS COM CONTROLE POR ARDUINO E CONECTIVIDADE ESP32

> Fonte do `.docx`: `python gera_resumo_docx.py` troca só o texto do modelo oficial
> (Times New Roman 12, justificado, 1,5). Regra do SENAI: 600 a 700 palavras no corpo,
> sem tabela, figura, negrito ou itálico. Cada parágrafo abaixo vira um parágrafo do Word.

## INTRODUÇÃO

Antes de chegar ao mercado, um dispositivo eletrônico embarcado precisa comprovar que funciona sob calor e sob frio. Para isso, a empresa Ensaios & Controle Tech submete até cinquenta unidades energizadas, ao mesmo tempo, a ciclos de temperatura em uma cabine climatizada, conforme a série de normas IEC 60068-2. O sistema atual é comandado por Arduino com acionamento manual e não oferece monitoramento remoto, registro de dados nem diagnóstico individual: quando um dispositivo falha no meio do ciclo, a falha só é percebida ao final, sem que se saiba quando nem por que ocorreu.

O projeto propõe a modernização dessa cabine com a inclusão de um ESP32 para conectividade, mantendo o Arduino no controle dos ciclos térmicos. A relevância está em tornar o ensaio confiável e rastreável: o operador acompanha a temperatura e o consumo de cada produto em tempo real, cada evento passa a ter data e hora registradas e o produto que falha é identificado no momento da falha. A solução está alinhada ao Objetivo de Desenvolvimento Sustentável 9, ao promover infraestrutura industrial resiliente por meio de inovação acessível.

## METODOLOGIA

O objetivo geral foi projetar e validar, em ambiente virtual, um sistema de controle inteligente para a cabine climatizada, com Arduino no comando, ESP32 na conectividade e medição individual de energia dos produtos ensaiados. Os objetivos específicos foram dimensionar a infraestrutura elétrica segundo a NBR 5410, garantir que as funções de segurança atuem em hardware, independentemente do software, medir tensão, corrente e potência de cada produto e disponibilizar os dados em painel remoto.

Como a cabine da empresa não pode parar durante o desenvolvimento, restrição da própria demanda, a equipe construiu um gêmeo digital, isto é, uma réplica virtual e funcional de um sistema físico (GRIEVES; VICKERS, 2017): a cabine, o painel de controle e o quadro de medição foram modelados em três dimensões e executados no navegador. Cada peça corresponde a um componente comercial, com especificação, preço e fonte. O painel recebeu disjuntores dimensionados por circuito, contatores, relés de interface, botoeiras com contato de selo, botão de emergência e um limitador de sobretemperatura independente do microcontrolador. No quadro de medição, cada uma das cinquenta posições tem minidisjuntor próprio e um medidor PZEM-016, lido pelo ESP32 em rede Modbus RS-485. Um simulador reproduz a física da câmara, a refrigeração por compressor, a resistência de aquecimento e o comportamento dos produtos.

## RESULTADOS

O gêmeo digital reúne sessenta e três modelos de peças, cento e cinco bornes de interface entre câmara e painel e setecentos e vinte e cinco condutores, todos com origem e destino conferidos por um validador automático, que também verifica o dimensionamento dos disjuntores, a carga das fontes e a corrente de fuga nos dispositivos diferenciais residuais. Na simulação de um ciclo de menos vinte a mais sessenta graus Celsius, o controle manteve desvio máximo de 0,46 kelvin nos patamares, e o sistema identificou exatamente os dois produtos com defeito inseridos propositalmente entre os cinquenta, registrando o instante e o motivo de cada reprovação.

A interface permite operar a cabine como na realidade: ligar disjuntores, acionar botoeiras, configurar setpoint e número de ciclos na tela de toque e acompanhar, no dashboard, a temperatura, o consumo de cada posição e o registro do ESP32. Falhas como ventilador travado, relé de estado sólido em curto e acionamento da emergência podem ser simuladas sem risco ao equipamento ou ao operador. Como a câmara e o painel já existem na fábrica, a modernização acrescenta apenas o ESP32, os cinquenta medidores e a rede RS-485, com custo estimado de cinco mil reais, cerca de cem reais por posição monitorada.

## CONCLUSÃO

O projeto atende à demanda ao transformar um ensaio sem supervisão em um processo observável, registrado e diagnosticável a distância, preservando o Arduino no controle e acrescentando a conectividade do ESP32. O gêmeo digital permitiu validar o projeto elétrico, a lógica de comando e as respostas a falhas antes de qualquer intervenção na cabine real, reduzindo custos e riscos, e serve ainda como ferramenta de treinamento de operadores. Como trabalhos futuros, preveem-se a montagem física do painel, a comparação entre os dados simulados e os medidos e a integração com sistemas supervisórios industriais.

Palavras-chave: Gêmeo digital; Ensaio térmico; ESP32; Automação industrial; Rastreabilidade.
