# Modelos GLB dos fabricantes

Cada arquivo `<pecaId>.glb` aqui substitui o modelo procedural da peça de
mesmo id no catálogo (`dados/catalogo/*.js`, campo `modelo.glb`). Sem o
arquivo, a peça aparece procedural: o gêmeo funciona sem nenhum GLB.

Caminho: STEP do portal do fabricante → Mayo / CAD Assistant (glTF binário,
mm) → `npm run cad:otimiza -- <pecaId>` → este diretório.

Só entra no build público o GLB cuja licença permita (`publicavel: true`).
