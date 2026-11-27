# Projeto de jogo 2D

Base de um jogo de sobrevivência Endless Runner/Shooter, com HTML5, CSS3 e JavaScript Vanilla. A etapa 01 contém somente estrutura e inicialização de um Canvas 2D vazio. Nenhuma mecânica de gameplay está implementada; o título é descritivo e provisório.

## Executar localmente

Na raiz do repositório, use um servidor HTTP estático já disponível. Exemplo com Python 3 instalado:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Abra http://127.0.0.1:8000/ em um navegador moderno. Encerre o servidor com Ctrl+C. Não abra o HTML via `file://`: ES Modules precisam ser servidos por HTTP. Python é apenas uma opção de servidor de desenvolvimento; não faz parte do jogo.

Não há dependências a instalar, build, backend, CDN ou bibliotecas externas.

## GitHub Pages

A raiz contém o `index.html` pronto para hospedagem estática. Ao configurar o GitHub Pages, selecione a branch desejada e a pasta raiz. Os caminhos relativos suportam publicação em subdiretórios, como `/nome-do-repositorio/`. Nenhuma publicação foi realizada nesta etapa.

## Configuração

- `src/config/gameConfig.js`: Canvas lógico de 960 × 540, três faixas, três vidas, combustível inicial 100 e depuração desativada.
- `src/config/defaultSettings.js`: volumes de 0 a 1, partículas, tremor, FPS, hitboxes e idioma.
- `src/config/keybindings.js`: WASD/setas, Espaço e Escape, usando `KeyboardEvent.code`.

Resolução, combustível e preferências são provisórios. Apenas a resolução é aplicada nesta etapa. O Canvas se ajusta visualmente ao espaço disponível, preservando sua proporção e resolução lógica.

## Verificação básica

1. Sirva o projeto por HTTP e abra a página.
2. Confirme um Canvas vazio e centralizado em janelas largas e estreitas.
3. No DevTools, confirme ausência de erros no Console e de falhas na aba Network.
4. Confirme que o Canvas possui dimensões lógicas 960 × 540.
5. Verifique também a página hospedada sob um subdiretório.

Os módulos estruturais exportam classes vazias ou módulos vazios documentados. `tests/` está reservado; nenhum framework de testes foi instalado.

Consulte [arquitetura](docs/architecture.md) e [roadmap](docs/roadmap.md).

## Resultado das verificações

Os 72 arquivos foram servidos com HTTP 200 sob um subdiretório de repositório. As referências relativas foram resolvidas, os quatro JSONs foram validados e a verificação direta de whitespace passou.

A inicialização no navegador e a inspeção visual permanecem pendentes: Chrome e Edge em modo headless encerraram com código 1, sem diagnóstico ou DOM de saída neste ambiente. Isso impede confirmar ausência de erros no console. Use o roteiro manual acima.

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
|   |   |   `-- .gitkeep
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
|   `-- roadmap.md
|-- src/
|   |-- components/
|   |   |-- Animator.js
|   |   |-- Hitbox.js
|   |   `-- Transform.js
|   |-- config/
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
|   |   `-- SettingsScene.js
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
|   |   |-- BackgroundScroller.js
|   |   |-- Camera.js
|   |   `-- Road.js
|   `-- main.js
|-- tests/
|   `-- .gitkeep
|-- .gitignore
|-- README.md
`-- index.html
```
