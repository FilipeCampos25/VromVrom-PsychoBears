# Projeto de jogo 2D

Base de um jogo de sobrevivência Endless Runner/Shooter, com HTML5, CSS3, JavaScript Vanilla, ES Modules e Canvas 2D. A etapa 02 implementa o núcleo funcional: ciclo de vida, loop, renderização, teclado, cenas, cache de imagens e debug. Nenhuma mecânica de gameplay está implementada; o título é descritivo e provisório.

## Executar localmente

Na raiz do repositório, use um servidor HTTP estático já disponível. Exemplo com Python 3:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Abra http://127.0.0.1:8000/ em um navegador moderno. Se a porta estiver ocupada, escolha outra. Encerre o servidor com Ctrl+C. Não abra via file://: ES Modules precisam de HTTP. Python é apenas uma opção de servidor de desenvolvimento.

Não há dependências a instalar, build, backend, CDN ou bibliotecas externas.

## GitHub Pages

A raiz contém index.html pronto para hospedagem estática. Ao configurar o GitHub Pages, selecione a branch desejada e a pasta raiz. Os caminhos relativos suportam publicação em subdiretórios, como /nome-do-repositorio/. Nenhuma publicação foi realizada nesta etapa.

## Configuração e execução

- [gameConfig.js](src/config/gameConfig.js): Canvas lógico de 960 × 540, fundo branco, imageSmoothingEnabled desativado, delta máximo de 0,1 segundo e debug desativado.
- Para ver FPS, delta, resolução, cena, ações pressionadas e imagens carregadas, altere `debug: false` para `debug: true` e recarregue.
- [keybindings.js](src/config/keybindings.js): WASD/setas, Espaço e Escape por KeyboardEvent.code. São apenas estados de entrada; não movimentam objetos nem abrem menus.
- Valores de estrada, vidas e combustível permanecem reservados. [defaultSettings.js](src/config/defaultSettings.js) ainda não é aplicado nem persistido.

O Canvas centralizado mantém sua proporção na janela. Game.initialize() passa por BootScene, aguarda uma lista vazia de recursos e ativa ValidationScene. Game.start()/stop()/resume() controlam o loop; destroy() remove listeners e encerra a cena. Os métodos pertencem à instância de Game, sem globais de depuração.

## Testes e validação

Testes determinísticos, sem dependências, com Node.js 22.7 ou superior (detecção nativa de ES Modules):

```sh
node --test tests/core.test.mjs
```

Em ambientes que bloqueiam subprocessos, use Node.js 24 com `node --test --test-isolation=none tests/core.test.mjs`.

Para integração com APIs reais do navegador, abra http://127.0.0.1:8000/tests/browser.html com a aba visível. O resultado aparece abaixo do Canvas. Essa página usa somente módulos nativos e exibe 16 verificações; não requer Node nem Playwright.

Roteiro visual da aplicação:

1. Abra a página e confirme o Canvas centralizado e ausência de erros no Console/Network.
2. Ative debug e confirme FPS, delta, resolução 960 × 540, cena validation e zero imagens.
3. Pressione W/seta para cima, Espaço e múltiplas teclas; confira as ações. Soltar uma tecla alternativa não deve liberar a ação enquanto a outra estiver pressionada.
4. Troque de janela/aba e retorne: nenhuma tecla deve permanecer presa.
5. Redimensione a janela para formatos largo, estreito e baixo; confira a proporção.
6. Desative debug e confirme que resta apenas o fundo simples.
7. Confira também a aplicação hospedada sob um subdiretório.

### Resultados da etapa 02

- **12 testes determinísticos passaram** no Node 24.19, com isolamento desativado devido à restrição de subprocessos do ambiente.
- **16 verificações de integração passaram em cada uma de três janelas** no Chrome headless: 1280 × 800, 390 × 844 e 900 × 320.
- Bootstrap validado pela raiz e pelo prefixo /VromVrom-PsychoBears/, sem erros de console, JavaScript ou respostas HTTP de erro.
- Capturas inspecionadas confirmaram Canvas centralizado/proporcional, FPS e ação moveUp no debug.
- Verificação de whitespace com git diff --check passou.

A automação visual usou Python/Playwright e Chrome já instalados no ambiente; nenhuma dependência foi adicionada ao repositório. A primeira tentativa usou uma porta ocupada; a validação final utilizou servidor temporário em porta livre.

Limites: os testes de assets simulam Image para verificar cache, concorrência e falhas; não foram adicionados sprites nem validada uma coleção real de PNG/WebP. BootScene carrega uma lista vazia. O leitor de manifests e as animações ficam para etapas futuras. A verificação visual automatizada cobre Chrome; outros navegadores e publicação real no GitHub Pages não foram executados. O debug reduz junto com o Canvas em telas estreitas.

Consulte [arquitetura](docs/architecture.md) e [roadmap](docs/roadmap.md).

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
|   |   |-- BackgroundScroller.js
|   |   |-- Camera.js
|   |   `-- Road.js
|   `-- main.js
|-- tests/
|   |-- .gitkeep
|   |-- browser.html
|   |-- browser.js
|   `-- core.test.mjs
|-- .gitignore
|-- README.md
`-- index.html
```
