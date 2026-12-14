# Modelos 3D reais das peças

O gêmeo desenha cada peça em código (procedural). Para ficar com a aparência real, cada
peça pode ganhar um **modelo 3D (GLB)**, vindo de duas fontes:

| Fonte | Quando usar | Vantagem |
|---|---|---|
| **CAD do fabricante (STEP)** | elétrica de catálogo: WEG, Schneider, Mean Well, Arduino, Danfoss… | medidas exatas, bornes e detalhes certos |
| **Imagem → 3D (IA)** | peças sem CAD: PZEM, módulos genéricos, compressor, ventilador | rápido; basta uma boa foto |

## Como colocar um modelo no gêmeo

```bash
cd painel_interativo
npm run modelo:otimiza -- caminho/do/arquivo.glb <id>
```

O `<id>` é o da coluna **id** da tabela abaixo. Depois é só recarregar o site. O script:
- reduz o arquivo (de ~30 MB para algumas centenas de kB);
- confere se o id existe;
- grava o resultado em `src/gemeo3d/modelos/glb/`.

O que acontece sozinho no site:
- **O modelo é encaixado nas medidas do catálogo:** a escala, o centro e o encosto na placa (ou
  na porta) são ajustados automaticamente, em qualquer unidade e posição de origem.
- **As partes vivas continuam funcionando:** a alavanca do disjuntor, os LEDs do PZEM, o display
  do N1040, o indicador do contator e a etiqueta com o nome da peça. Só o corpo é trocado.
- **No raio-X a peça volta a ser a procedural**, para mostrar o mecanismo por dentro.
- **Se o arquivo falhar, aparece a peça procedural.** Nada quebra.

Se o modelo ficar virado ou deslocado, acerte no catálogo (`src/gemeo3d/dados/catalogo/*.js`),
no campo `modelo` da peça:

```js
modelo: { ..., rotGlb: [90, 0, 0], ajusteGlb: { escala: 0.95, deslocar: [0, 2, 0], frente: 6 } },
```

- `rotGlb` gira o modelo, em graus, antes do encaixe.
- `escala` corrige o tamanho.
- `deslocar` move o modelo, em mm.
- `frente` define em que z fica a face de uma peça de porta.

## De STEP para GLB (CAD do fabricante)

1. Baixe o **STEP** na página do produto. Procurem pelo **código** da tabela; normalmente está em
   "Downloads", "CAD" ou "Desenhos 3D". Se o fabricante não oferecer, tentem os agregadores
   **TraceParts**, **3D ContentCentral** e **GrabCAD**, buscando pelo mesmo código.
2. Abra no **Mayo** ou no **CAD Assistant** (os dois são gratuitos) e use *Exportar → glTF
   binário (.glb)*.
3. `npm run modelo:otimiza -- peca.glb <id>`

## De imagem para 3D (IA)

1. **A foto:** a peça sozinha, fundo branco ou liso, boa luz, em **3/4** (frente e lateral
   aparecendo), sem reflexo forte. Se a ferramenta aceitar várias imagens, mandem frente, lado e trás.
2. **A ferramenta:** Meshy, Tripo, Rodin ou Hunyuan3D (esta é aberta e gratuita). Exportem em
   **GLB com textura**.
3. **Conferência:** as proporções precisam bater com a coluna **medidas**. Se o modelo vier
   "derretido" ou com a parte de trás inventada, gerem de novo com outra foto.
4. `npm run modelo:otimiza -- peca.glb <id>`

## A lista, por ordem de impacto visual

**Prioridade A** (aparecem muitas vezes ou ficam em primeiro plano):

| id | Peça | Qtd. na cena | Medidas (mm) | Fonte sugerida |
|---|---|---|---|---|
| `pzem-016` | Medidor PZEM-016 em suporte DIN | 50 | 48 × 75 × 35 | imagem → 3D |
| `mdw-1p` | Minidisjuntor WEG MDW 1P (todos os 1P usam este) | 50 | 18 × 88 × 72 | CAD WEG (MDW-C2) |
| `mdw-2p` | Minidisjuntor WEG MDW 2P (todos os 2P usam este) | 11 | 36 × 88 × 72 | CAD WEG (MDW-C16-2) |
| `idr-2p-25-30` | DR WEG RDW 2P 30 mA | 3 | 36 × 88 × 72 | CAD WEG (RDW30-25-2) |
| `cont-cwc07-24vcc` | Contator WEG CWC07, bobina 24 Vcc | 3 | 45 × 58 × 58 | CAD WEG (CWC07-10-30C03) |
| `emb-uc-075` | Unidade condensadora Embraco ¾ HP | 1 | 600 × 380 × 400 | imagem → 3D (ou CAD Nidec) |
| `ard-mega-din` | Arduino Mega 2560 + shield de bornes | 1 | 120 × 90 × 45 | CAD Arduino (A000067) + imagem do shield |
| `esp32-32u-din` | ESP32 DevKitC 32UE em base de bornes | 1 | 70 × 62 × 35 | GrabCAD ou KiCad (DevKitC) / imagem → 3D |

**Prioridade B** (peças únicas e visíveis):

| id | Peça | Medidas (mm) | Fonte sugerida |
|---|---|---|---|
| `mw-hdr-100-24` | Fonte Mean Well HDR-100-24N | 70 × 90 × 55 | CAD Mean Well |
| `mw-hdr-60-5` | Fonte Mean Well HDR-60-5 | 53 × 90 × 55 | CAD Mean Well |
| `secc-2p-32` | Seccionadora rotativa 2P 32 A | 54 × 88 × 72 | CAD Margirius / imagem → 3D |
| `ssr-25-diss` | SSR 25 A com dissipador | 52 × 100 × 110 | imagem → 3D |
| `nov-n1040-lim` | Novus N1040 (porta) | 48 × 48 × 80 | CAD Novus / imagem → 3D |
| `hub-rs485-4p` | Hub RS-485 4 portas DIN | 72 × 88 × 60 | imagem → 3D |
| `ebm-w3g200` | Ventilador EC ebm-papst W3G200 | 240 × 240 × 90 | CAD ebm-papst |
| `evap-1k5` | Evaporador aletado | 800 × 300 × 100 | imagem → 3D |
| `dan-kp5`, `dan-kp1` | Pressostatos Danfoss KP | 69 × 120 × 70 | CAD Danfoss |
| `dan-evr3` | Solenoide Danfoss EVR 3 | 50 × 95 × 80 | CAD Danfoss |
| `dan-t2`, `dan-dml032`, `dan-sgn` | Válvula, filtro e visor Danfoss | ver catálogo | CAD Danfoss |
| `sch-az16` | Chave de porta Schmersal AZ 16 | 31 × 90 × 30 | CAD Schmersal |
| `pt100-txblock` | Sensor PT100 com cabeçote | 50 × 180 × 50 | imagem → 3D |

**Melhor deixar procedural, pelo menos por enquanto:**

| Peças | Por quê |
|---|---|
| `nextion-7` (IHM) | a tela é desenhada ao vivo; o GLB nunca a substitui |
| `rele-16ch-5v`, botões, sinaleiros e emergência | os LEDs, o botão afundando e o cogumelo travando são as partes que mexem, e um GLB as esconderia. Se quiserem trocar, me avisem: eu separo o corpo das partes vivas, como já está feito no disjuntor |
| `borne-2-5`, `borne-pe` | 115 peças pequenas; o ganho visual é baixo e o custo de desempenho é alto |
| gabinetes, porta, rack e bandeja | feitos sob medida; não existe CAD de catálogo |

> ⚖️ **Licença:** o CAD de fabricante normalmente pode ser usado para projeto e apresentação,
> mas nem sempre para redistribuição. Antes de publicar o site com o modelo, confiram os termos
> da página de download.
