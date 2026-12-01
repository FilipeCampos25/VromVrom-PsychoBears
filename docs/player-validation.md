# Etapa 04 — entrega e validação

## Implementação

PlayerCar é uma única entidade física. Transform armazena a origem visual superior esquerda; Hitbox acompanha essa referência e restringe o corpo à estrada. InputManager fornece WASD/setas; movimento normaliza o vetor antes de aplicar velocidades e deltaTime em segundos. Faixas não restringem posições. A velocidade no debug representa deslocamento efetivo após aplicar limites.

Animator guarda referências pré-carregadas e durações. AnimationSystem calcula a fase em loop, aceita um único quadro e não faz carregamentos. `animation.fps` define a duração padrão; `frameDurations`, quando informado, contém uma duração positiva em segundos por quadro e tem precedência. Os quadros são ordenados pelo campo numérico `number`.

Ordem: prédios → neve distante → estrada inteira → carro → personagem → neve próxima → debug. Ambas as camadas do jogador recebem exatamente X, Y, largura e altura iguais, sem recorte ou offsets individuais. O índice visual 0 corresponde a `jester/1.png`. Os índices 1 e 2 estão configurados e carregados, sem transições ou ligação a disparo.

## Assets inspecionados

| Caminho relativo a assets/sprites | Quantidade | Dimensões naturais |
| --- | --- | --- |
| player/car/1.png … 5.png | 5, todos no loop | 353 × 165, PNG RGBA |
| player/jester/1.png … 3.png | 3 carregados; apenas 1.png renderizado | 353 × 165, PNG RGBA |
| environment/buildings.png | 1 | 1920 × 1080 |
| environment/road.png | 1 | 1672 × 941, PNG com alpha |
| environment/snow.png | 1, compartilhado | 1672 × 941 |

Manifest explícito em playerConfig.js, sem listagem de diretório em runtime. Boot carrega 11 imagens antes de PlayScene. Nenhum asset foi modificado nesta implementação; renomeações do jogador e alteração de road.png já existiam no início.

A estrada atual diverge do relatório da etapa 03 (1920 × 1080). Antes da adaptação confirmou-se 1672 × 941. Sua escala de desenho passou a 1920/1672, uniforme, resultando em 1920 × 1080,57. O PNG permanece intacto. O fim da calçada está aproximadamente em Y=444 na origem, equivalente a Y=510 na tela lógica. A amostra do asfalto em (300,900) tem alpha 253, e não 255 como no teste antigo. Alpha, marcas triangulares do asfalto e demais características da arte foram preservados.

## Configuração provisória

| Parâmetro | Valor |
| --- | --- |
| Tela lógica | 1920 × 1080 |
| Origem inicial | (360, 650) |
| Escala do jogador | 345,6 / 353 ≈ 0,97904 |
| Tamanho visual | 345,6 × 161,54 (18% da largura lógica) |
| Velocidade horizontal / vertical | 480 / 480 px/s |
| Animação do carro | 10 quadros/s; 0,1 s por quadro; ciclo 0,5 s |
| Hitbox em coordenadas do asset | offset (10,83), tamanho 330 × 80 |
| Hitbox lógica | offset ≈ (9,79;81,26), tamanho ≈ 323,08 × 78,32 |
| Limites físicos | X=0…1920; Y=510…1080 |

A hitbox cobre corpo inferior/rodas e exclui personagem e arte superior. O retângulo visual pode ultrapassar limites físicos por suas margens; a hitbox permanece inteiramente na estrada. Parâmetros ajustáveis em playerConfig.js e environmentConfig.js, sem alterar movimento. Não são balanceamento definitivo.

## Testes executados

- `node --test tests/core.test.mjs tests/environment.test.mjs tests/player.test.mjs`: 24/24 passaram. Manifests reais, PNG RGBA/dimensões, ordenação 1/2/10, composição, quatro direções, continuidade, cancelamento, diagonal, quatro limites, hitbox, repouso, durações, quadro único, erros e independência a 30/60/144 Hz.
- `node tests/run-browser.mjs`: 36/36 verificações por janela no Chrome headless, em 1280 × 800, 390 × 844 e 900 × 320. Oito teclas de movimento, diagonal, limite físico, alpha real, cinco quadros, InputManager, debug, parallax, neve e ciclo de vida.
- Bootstrap real na raiz e em `/VromVrom-PsychoBears/`: animação, resize, resolução lógica, proporção, centralização e caminhos relativos passaram. Exatamente 11 requisições PNG por inicialização; nenhuma adicional no gameplay/resize; nenhum erro inesperado de JavaScript/console/HTTP.
- Falha intencional de road.png: alerta identifica recurso; erro HTTP/console esperado nesse caso.
- Captura `.tmp/environment.png` inspecionada: carro/personagem alinhados, escala proporcional e cenário preservado. Capturas ignoradas pelo Git.

## Arquivos

Criados: `src/config/playerConfig.js`, `tests/player.test.mjs`, `docs/player-validation.md`.

Modificados: `src/components/Transform.js`, `Hitbox.js`, `Animator.js`; `src/systems/AnimationSystem.js`; `src/entities/PlayerCar.js`; `src/scenes/PlayScene.js`; `src/core/Game.js`; `src/config/environmentConfig.js`; `src/world/Road.js`; `src/utils/debug.js`; `tests/browser.js`, `tests/environment.test.mjs`, `tests/run-browser.mjs`; `README.md`, `docs/architecture.md`, `docs/roadmap.md`.

`data/animations.json` continua reservado: manifest e tempos ficam juntos no módulo de configuração, evitando duplicação e carga JSON desnecessária.

## Limitações

Não foram testados outros navegadores nem dispositivos físicos. Layout móvel não implica controles de toque (fora do escopo). Limites e hitbox são aproximações físicas configuráveis, sem colisões com entidades. Marcas da arte original não foram corrigidas. Nenhum combate, sobrevivência, áudio, menu, commit, push ou alteração de branch foi implementado/executado.
