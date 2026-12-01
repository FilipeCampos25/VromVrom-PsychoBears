# VromVrom-PsychoBears

Jogo 2D Endless Survival Shooter em HTML5, CSS3, JavaScript Vanilla, ES Modules e Canvas 2D. A etapa 03 implementa somente o ambiente visual: prédios, estrada e neve com scrolling infinito e parallax. Sem entidades ou mecânicas de gameplay.

## Executar

Na raiz, use um servidor HTTP estático disponível:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Abra http://127.0.0.1:8000/. Encerre com Ctrl+C. ES Modules precisam de HTTP; não abra via file://. Sem dependências de produção, build, backend ou CDN.

## GitHub Pages

O index.html usa caminhos relativos compatíveis com /VromVrom-PsychoBears/. Configure a branch e a pasta raiz no GitHub Pages quando for publicar. Nenhum commit, push ou publicação foi realizado.

## Configuração e funcionamento

- [gameConfig.js](src/config/gameConfig.js): 1920 × 1080, fundo #160a09, suavização desativada, delta máximo 0,1 s e debug desativado.
- [environmentConfig.js](src/config/environmentConfig.js): caminhos, camadas, velocidades, escalas, opacidades, offsets, ordem, limites provisórios, `snowEnabled` e `speedMultiplier`.
- Game → BootScene → AssetManager pré-carrega três imagens antes de PlayScene → Environment.
- Environment → ScrollingLayer / BackgroundScroller / Road organiza, atualiza e renderiza as camadas. As duas neves compartilham a mesma imagem; a estrada permanece inteira.
- `Environment.setSpeedMultiplier(value)` altera as velocidades proporcionalmente; zero congela. `setSnowEnabled(false)` oculta a neve sem reiniciar offsets ou recriar imagens.
- PlayScene reserva um intervalo entre estrada e neve próxima para entidades futuras. A prévia não captura ações de gameplay; a infraestrutura de teclado permanece disponível.

Canvas centralizado, proporcional a 16:9 e com buffer fixo independente da janela/devicePixelRatio. CSS e Canvas preservam pixel art. Ative `debug: true` em gameConfig para FPS, delta, resolução, cena, imagens, carregamento, camadas, velocidades efetivas, offsets e multiplicador. Desativado, aparece somente o cenário.

| Camada | X/Y (px/s) | Escala | Opacidade | Ordem |
| --- | --- | --- | --- | --- |
| Prédios | -45 / 0 | 1 | 1 | 10 |
| Neve distante | -90 / 45 | 0,5 | 0,35 | 20 |
| Estrada | -300 / 0 | 1 | 1 | 30 |
| Reserva de entidades | — | — | — | 40 |
| Neve próxima | -360 / 90 | 1 | 0,65 | 50 |

Prédios e estrada repetem horizontalmente; neve nos dois eixos. Escala uniforme, sem espelhamento ou corte da origem. Multiplicador inicial 1 e neve habilitada.

## Assets utilizados

Todos em `assets/sprites/environment/`, preservados:

| Arquivo | Dimensões | Formato / alpha |
| --- | --- | --- |
| buildings.png | 1920 × 1080 | PNG RGB, opaco |
| road.png | 1920 × 1080 | PNG RGBA, alpha 0–255 |
| snow.png | 1672 × 941 | PNG RGBA, alpha 0–231 |

Os sprites de carro/personagem existentes no repositório não são utilizados nesta etapa.

## Testes

Node.js 22.7+ para testes determinísticos:

```sh
node --test tests/core.test.mjs tests/environment.test.mjs
```

Integração sem bibliotecas: abra http://127.0.0.1:8000/tests/browser.html com a aba visível (23 verificações).

Automação opcional com Node.js 22.7+ e Chrome instalado:

```sh
node tests/run-browser.mjs
```

O executável padrão é o Chrome do Windows; defina `CHROME_PATH` para outro Chromium. O runner usa HTTP/DevTools nativos, servidor em porta livre, navegador oculto e perfil temporário. Capturas ficam em `.tmp/`, ignorado pelo Git. Nenhuma biblioteca adicional é necessária.

Resultados executados: **18/18 testes Node** e **23/23 verificações por janela**, em 1280 × 800, 390 × 844 e 900 × 320 no Chrome headless. Bootstrap na raiz e no prefixo, animação, resize, centralização e alpha real passaram. Apenas três requisições de imagens por inicialização. Sem erros inesperados de console/JavaScript/HTTP. A falha simulada de road.png apresentou mensagem identificável.

Veja [relatório de entrega e limites](docs/environment-validation.md), [arquitetura](docs/architecture.md) e [roadmap](docs/roadmap.md). O relatório diferencia continuidade geométrica das transições presentes na arte.

## Estrutura de arquivos

```text
/
|-- assets/
|   |-- audio/
|   |   |-- music/
|   |   |   `-- .gitkeep
|   |   `-- sfx/
|   |       `-- .gitkeep
|   |-- fonts/
|   |   `-- .gitkeep
|   |-- sprites/
|   |   |-- bosses/
|   |   |   `-- .gitkeep
|   |   |-- bullets/
|   |   |   `-- .gitkeep
|   |   |-- enemies/
|   |   |   `-- .gitkeep
|   |   |-- environment/
|   |   |   |-- buildings.png
|   |   |   |-- road.png
|   |   |   `-- snow.png
|   |   |-- pickups/
|   |   |   `-- .gitkeep
|   |   `-- player/
|   |       `-- .gitkeep
|   `-- ui/
|       `-- .gitkeep
|-- css/
|   |-- scenes/
|   |   |-- controls.css
|   |   |-- gameover.css
|   |   |-- menu.css
|   |   |-- pause.css
|   |   `-- settings.css
|   |-- components.css
|   |-- hud.css
|   |-- main.css
|   `-- variables.css
|-- data/
|   |-- animations.json
|   |-- bosses.json
|   |-- enemies.json
|   `-- pickups.json
|-- docs/
|   |-- architecture.md
|   |-- environment-validation.md
|   `-- roadmap.md
|-- src/
|   |-- components/
|   |   |-- ScrollingLayer.js
|   |   |-- Animator.js
|   |   |-- Hitbox.js
|   |   `-- Transform.js
|   |-- config/
|   |   |-- environmentConfig.js
|   |   |-- defaultSettings.js
|   |   |-- gameConfig.js
|   |   `-- keybindings.js
|   |-- core/
|   |   |-- AssetManager.js
|   |   |-- AudioManager.js
|   |   |-- Game.js
|   |   |-- GameLoop.js
|   |   |-- InputManager.js
|   |   |-- Renderer.js
|   |   |-- SceneManager.js
|   |   |-- SettingsManager.js
|   |   `-- StorageManager.js
|   |-- entities/
|   |   |-- Boss.js
|   |   |-- Bullet.js
|   |   |-- Enemy.js
|   |   |-- Entity.js
|   |   |-- Pickup.js
|   |   `-- PlayerCar.js
|   |-- scenes/
|   |   |-- BootScene.js
|   |   |-- ControlsScene.js
|   |   |-- GameOverScene.js
|   |   |-- MenuScene.js
|   |   |-- PauseScene.js
|   |   |-- PlayScene.js
|   |   |-- SettingsScene.js
|   |   `-- ValidationScene.js
|   |-- systems/
|   |   |-- AnimationSystem.js
|   |   |-- CollisionSystem.js
|   |   |-- CombatSystem.js
|   |   |-- DifficultySystem.js
|   |   |-- FuelSystem.js
|   |   `-- SpawnSystem.js
|   |-- ui/
|   |   |-- HUD.js
|   |   `-- Overlay.js
|   |-- utils/
|   |   |-- debug.js
|   |   |-- math.js
|   |   `-- random.js
|   |-- world/
|   |   |-- Environment.js
|   |   |-- BackgroundScroller.js
|   |   |-- Camera.js
|   |   `-- Road.js
|   `-- main.js
|-- tests/
|   |-- .gitkeep
|   |-- browser.html
|   |-- browser.js
|   |-- environment.test.mjs
|   |-- run-browser.mjs
|   `-- core.test.mjs
|-- .gitignore
|-- README.md
`-- index.html
```
