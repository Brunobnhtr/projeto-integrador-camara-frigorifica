# Gêmeo digital — Cabine de ensaio térmico

Projeto Integrador SENAI 2026/01 · demanda 6.01 03, *Implementação de Sistema
de Controle Inteligente com ESP32 para Cabine Climatizada* (empresa Ensaios &
Controle Tech). O texto da demanda está em
[entrega_senai/06_entrega/demanda_projeto_inicial.md](entrega_senai/06_entrega/demanda_projeto_inicial.md).

O projeto é um **gêmeo digital 3D**: a cabine de ensaio (220 V, −20 a +85 °C,
50 produtos energizados), o painel de controle com **Arduino no comando** e
**ESP32 na conectividade** (dashboard em tempo real e registro dos ensaios),
e um simulador que roda o ciclo térmico de verdade.

## Rodar

```bash
cd painel_interativo
npm install
npm run dev        # abre em http://localhost:5173
npm run valida     # catálogo, câmara, 50 produtos e ciclo simulado
npm run build
```

## Onde está cada coisa

| Pasta | O quê |
|---|---|
| `painel_interativo/src/gemeo3d/dados/` | catálogo das peças, câmara, régua de interface, produtos sob ensaio, preços e fontes |
| `painel_interativo/src/gemeo3d/sim/` | simulador: térmico, refrigeração, controle, segurança, produtos |
| `painel_interativo/src/gemeo3d/cena/`, `pecas/` | cena 3D (React Three Fiber) e modelos procedurais |
| `painel_interativo/src/gemeo3d/ui/` | fichas, barra de ferramentas e status |
| `painel_interativo/scripts/valida_gemeo3d.mjs` | validador |
| `entrega_senai/` | documentos da entrega ao SENAI |

O projeto físico anterior (maquete Peltier, CAD, lista de compras) saiu do
repositório em 2026-11-11 e continua no histórico do git.
