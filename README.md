# VromVrom-PsychoBears

Jogo 2D em JavaScript Vanilla, ES Modules, HTML5 Canvas 2D e CSS. A etapa 05.1 integra perspectivas neutral/up/down; a etapa 05 adiciona disparos fictícios com Espaço, projéteis procedurais e animação da personagem, preservando jogador, cenário infinito, parallax e neve.

## Executar

Na raiz, use um servidor HTTP estático disponível:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Abra http://127.0.0.1:8000/. ES Modules exigem HTTP; não abra via file://. Sem dependências externas, build, backend ou CDN. Caminhos relativos compatíveis com GitHub Pages em /VromVrom-PsychoBears/. Nenhuma publicação foi realizada.

## Controles e configuração

Etapa 05.2: rodas com cruzeiro em 30 FPS, aceleração até 45 FPS e desaceleração até 15 FPS, conforme deslocamento horizontal efetivo, com transições suaves e fase compartilhada. [Parâmetros e testes da animação dinâmica](docs/wheel-animation-validation.md).

WASD ou setas movimentam livremente pela estrada, inclusive diagonal normalizada. Espaço dispara: toque rápido exibe o quadro 2 e retorna ao repouso; segurar alterna os quadros 2 e 3. Os três quadros do carro animam independentemente. O cenário se desloca independentemente da entrada.

- [combatConfig.js](src/config/combatConfig.js): velocidade, tamanho, cores, origem, cadência, animação e redução de clarões. [Tabela de parâmetros e validação da etapa 05](docs/combat-validation.md).
- [playerConfig.js](src/config/playerConfig.js): manifest explícito, origem (360,650), tamanho visual 345,6 × 161,54, velocidades 480 px/s por eixo, animação 30 FPS e hitbox configurável.
- [environmentConfig.js](src/config/environmentConfig.js): camadas, assets, velocidades, escalas, neve e limites físicos X=0…1920, Y=510…1080.
- [gameConfig.js](src/config/gameConfig.js): resolução lógica 1920 × 1080, suavização desativada, delta máximo 0,1 s. Ative debug para FPS, ações, estado do ambiente/jogador, limites em ciano e hitbox em amarelo.
- Game → BootScene pré-carrega 21 imagens → PlayScene coordena Environment e PlayerCar. Carro/personagem compartilham origem, escala e retângulo de destino, preservando transparência.
- Environment.setSpeedMultiplier(0) congela o cenário; setSnowEnabled(false) oculta neve sem reiniciar offsets. Canvas centralizado em 16:9, com buffer fixo independente da janela.

| Camada | Velocidade X/Y (px/s) | Escala | Alpha | Ordem |
| --- | --- | --- | --- | --- |
| Prédios | -45 / 0 | 1 | 1 | 10 |
| Neve distante | -90 / 45 | 0,5 | 0,35 | 20 |
| Estrada | -300 / 0 | 1920/1672 | 1 | 30 |
| Carro e personagem | entrada do jogador | 345,6/353 | 1 | 40 |
| Neve próxima | -360 / 90 | 1 | 0,65 | 50 |

## Assets

18 PNGs em `assets/sprites/player/{car,jester}/{neutral,up,down}/{1,2,3}.png`. As duas camadas usam a mesma direção, definida pelo deslocamento vertical efetivo. Retorno a neutral após 80 ms sem deslocamento; a física responde imediatamente. Rodas entre 15 e 45 FPS mantêm fase entre direções; disparos mantêm seus temporizadores.

Os três arquivos jester/up vieram recortados. Conforme autorizado, AssetManager os acomoda em canvas 353 × 165 durante a carga, em (144,0), sem alterar PNGs ou escala. [Configurações e validação 05.1](docs/directional-validation.md).

Em assets/sprites/environment/: buildings.png 1920 × 1080, road.png 1672 × 941 e snow.png 1672 × 941. A estrada atual difere da versão registrada na etapa 03; apenas sua escala de renderização foi ajustada uniformemente para preencher a tela. Alterações preexistentes nos assets foram preservadas.

## Testes

Node.js 22.7+:

```sh
node --test tests/core.test.mjs tests/environment.test.mjs tests/player.test.mjs tests/combat.test.mjs
node tests/run-browser.mjs
```

O runner usa HTTP/DevTools nativos e Chrome headless, sem bibliotecas adicionais. CHROME_PATH permite selecionar outro Chromium; capturas em .tmp/, ignorado pelo Git. Também é possível abrir /tests/browser.html com a aba visível.

Resultados da etapa 05.1: 34 testes Node e 63 verificações por janela no Chrome (1280 × 800, 390 × 844 e 900 × 320). 21 imagens por inicialização (18 jogador + 3 ambiente), sem novas requisições durante gameplay. Ver relatório 05.1 para composição e limites.

Detalhes, arquivos alterados, parâmetros e limitações: [entrega do jogador](docs/player-validation.md). Veja também [arquitetura](docs/architecture.md), [roadmap](docs/roadmap.md) e [relatório histórico da etapa 03](docs/environment-validation.md).

## Estrutura

- src/core/: loop, entrada, cache, renderer e gerenciamento de cenas.
- src/config/: configurações do núcleo, ambiente e jogador.
- src/components/: Transform, Hitbox, Animator e ScrollingLayer.
- src/entities/PlayerCar.js: entidade física e composição visual.
- src/systems/AnimationSystem.js: avanço reutilizável de animações.
- src/world/: Environment, Road e scrolling.
- src/scenes/: BootScene e PlayScene; demais cenas continuam reservadas.
- assets/, css/, data/, tests/ e docs/: recursos, apresentação, dados reservados, testes e documentação.

Tamanhos, velocidades e hitbox são provisórios. Outros navegadores, dispositivos físicos e controles de toque não foram validados. Colisões, dano, sobrevivência, interfaces e demais etapas permanecem fora do escopo.
