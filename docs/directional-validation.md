# Etapa 05.1 — sprites direcionais

Implementados 18 sprites: duas camadas × três direções × três quadros. O AssetManager carrega tudo antes de PlayScene. Nenhum PNG foi modificado.

PlayerCar usa o deslocamento vertical após aplicar os limites físicos: negativo = up, positivo = down. Após 80 ms sem deslocamento, retorna a neutral, inclusive contra limites e durante movimento horizontal. O atraso é exclusivamente visual. As camadas consultam visualDirection; uma única fase das rodas e os temporizadores independentes dos disparos sobrevivem às mudanças de direção. Hitbox, movimento, normalização diagonal, estrada, parallax e neve permanecem iguais.

## Divergência dos assets e adaptação autorizada

Quinze PNGs medem 353 × 165. jester/up/1.png mede 150 × 111; up/2.png e up/3.png medem 184 × 153. Após autorização do usuário, os recortes são posicionados em (144, 0), sem escala, em superfícies transparentes 353 × 165 preparadas pelo AssetManager. A composição foi inspecionada no Chrome: carro, portas e reflexos encaixam sem deslocamento adicional entre as camadas. Os arquivos originais permanecem intactos.

As pontas das armas mudam de posição: offsets de origem dos projéteis foram ajustados em up e down. A trajetória continua horizontal e os demais parâmetros não mudaram. Pequenos refinamentos artísticos podem ser feitos nos parâmetros abaixo.

## Validação executada

- `node --test tests/core.test.mjs tests/environment.test.mjs tests/player.test.mjs tests/combat.test.mjs`: 34/34 aprovados.
- `node tests/run-browser.mjs`: 63 verificações em cada janela (1280 × 800, 390 × 844, 900 × 320). Testa disparo único e contínuo nas três perspectivas, troca durante rajada, composição e cache.
- Bootstrap na raiz e no prefixo GitHub Pages, resize e teclado real via Chrome headless. 21 requisições por inicialização: 18 jogador + 3 ambiente; nenhuma extra no gameplay. Sem erros inesperados de console, JavaScript ou HTTP. Erro de asset ausente testado deliberadamente.
- Testes Node cobrem limites, diagonal, neutral com atraso, direção desativada, fase residual, geometria, trajetória e equivalência a 30/60/144 FPS.
- Inspeção visual da grade de nove composições em `.tmp/directions.png`. Capturas são locais e ignoradas pelo Git. Outros navegadores e dispositivos físicos não foram avaliados.

## Arquivos

Modificados: `src/config/playerConfig.js`, `src/config/combatConfig.js`, `src/core/AssetManager.js`, `src/entities/PlayerCar.js`, `src/systems/CombatSystem.js`, `src/utils/debug.js`, `tests/player.test.mjs`, `tests/browser.js`, `tests/run-browser.mjs`, `README.md`, `docs/architecture.md`, `docs/roadmap.md`. Criado: este relatório. Remoções/novos diretórios de PNGs já estavam no workspace antes do trabalho.

## Ajustes manuais

As linhas abaixo usam caminhos relativos à raiz do repositório.

| Caminho | Linha | Parâmetro | Valor | Unidade |
| --- | ---: | --- | --- | --- |
| src/config/playerConfig.js | 6 | frameNumbers | [1,2,3] | quadros por direção |
| src/config/playerConfig.js | 9–11 | jesterUpPlacement | x=144, y=0 | pixels do canvas fonte, por quadro |
| src/config/playerConfig.js | 21 | src | ./assets/sprites/player/${layer}/${direction}/${number}.png | caminho relativo |
| src/config/playerConfig.js | 39 | animation.fps | 30 | quadros/s |
| src/config/playerConfig.js | 39 | animation.speedMultiplier | 1 | multiplicador sem unidade |
| src/config/playerConfig.js | 41 | directional.enabled | true | booleano |
| src/config/playerConfig.js | 42 | directional.neutralDelay | 0.08 | segundos (80 ms) |
| src/config/playerConfig.js | 45–47 | directional.offsets.neutral/up/down | x=0, y=0 | pixels lógicos, duas camadas juntas |
| src/config/combatConfig.js | 18 | spawn.directionalOffsets.neutral | x=0, y=0 | normalizado |
| src/config/combatConfig.js | 19 | spawn.directionalOffsets.up | x=36/353, y=-2/165 | normalizado |
| src/config/combatConfig.js | 20 | spawn.directionalOffsets.down | x=-27/353, y=-2/165 | normalizado |

Os offsets de origem somam-se a spawn.offsetX/offsetY; localToScreen também aplica a translação visual compartilhada. As posições dos recortes são aplicadas apenas na carga. Alterações exigem recarregar a página.
