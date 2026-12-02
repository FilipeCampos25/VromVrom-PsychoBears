# Entrega — Etapa 05

Implementado disparo fictício com Espaço, projéteis procedurais e animação independente da personagem. Assets, velocidade da estrada, limites físicos e animação das rodas foram preservados. Nenhuma dependência, commit, push ou mudança de branch.

## Ajustes manuais

Todos os valores ficam em `src/config/combatConfig.js`. Edite e recarregue a página. Distâncias são pixels lógicos do canvas, não pixels CSS. Os offsets normalizados acompanham a origem e as dimensões visuais compartilhadas pelo carro/personagem.

| Parâmetro | Valor | Unidade | Arquivo | Linha | Efeito da alteração |
| --- | --- | --- | --- | --- | --- |
| bullet.speed | 3600 | px/s | src/config/combatConfig.js | 4 | Aumentar acelera o trajeto horizontal. |
| bullet.length | 12 | px | src/config/combatConfig.js | 5 | Altera o comprimento do traço. |
| bullet.thickness | 3 | px | src/config/combatConfig.js | 6 | Use 3 ou 4 para alterar a espessura. |
| bullet.colors.tail | #EBA528 | hexadecimal RGB | src/config/combatConfig.js | 8 | Cor da traseira. |
| bullet.colors.center | #FFDA43 | hexadecimal RGB | src/config/combatConfig.js | 9 | Cor do centro. |
| bullet.colors.tip | #FFF4A1 | hexadecimal RGB | src/config/combatConfig.js | 10 | Cor da ponta direita. |
| bullet.maxLifetime | 1 | s | src/config/combatConfig.js | 12 | Limita a existência; saída da tela também remove. |
| spawn.offsetX | 245 / 353 ≈ 0,6941 | fração da largura | src/config/combatConfig.js | 15 | Aumentar desloca a origem para a direita. |
| spawn.offsetY | 76 / 165 ≈ 0,4606 | fração da altura | src/config/combatConfig.js | 16 | Aumentar desloca a origem para baixo. |
| shooting.interval | 0,12 | s | src/config/combatConfig.js | 19 | Diminuir gera projéteis com maior frequência. |
| animation.singleShotDuration | 0,12 | s | src/config/combatConfig.js | 22 | Tempo mínimo visível para toque rápido. |
| animation.alternateFrameDuration | 0,08 | s/quadro | src/config/combatConfig.js | 23 | Diminuir acelera a alternância visual, sem alterar a cadência. |
| animation.idleFrame | 0 | índice base zero | src/config/combatConfig.js | 24 | Seleciona repouso: jester/1.png. |
| animation.shotFrame | 1 | índice base zero | src/config/combatConfig.js | 25 | Seleciona disparo: jester/2.png. |
| animation.alternateFrame | 2 | índice base zero | src/config/combatConfig.js | 26 | Seleciona alternativo: jester/3.png. |
| animation.reduceFlashes | false | booleano | src/config/combatConfig.js | 27 | true mantém sprite 2 durante ação contínua, reduzindo alternância. |

## Comportamento e arquitetura

Um toque entre atualizações ainda gera um projétil e exibe o quadro 2 por 0,12 s. Segurar Espaço alterna os quadros 2/3 sem inserir repouso. Ao soltar depois do tempo mínimo, volta imediatamente ao repouso; um toque breve termina sua exibição mínima. Perda de foco cancela também essa exibição mínima. Não há dependência do key repeat.

`CombatSystem` controla a cadência e a coleção, `Bullet` controla deslocamento/expiração, `Renderer.drawBullet` compartilha o desenho de três retângulos inteiros e `AnimationSystem` seleciona o quadro da personagem sem tocar no relógio das rodas. A primeira emissão ocorre no ponto atual do jogador; emissões contínuas compensam o tempo restante do frame para manter cadência e deslocamento consistentes. Projéteis ficam depois do jogador e antes da neve próxima. Não são criados recursos gráficos durante o loop.

Ative `gameConfig.debug` para a cruz verde na origem, coordenadas locais/normalizadas/na tela, velocidade, quantidade ativa, estado da personagem, índice interno e estado de Espaço. O debug desligado não desenha esses elementos.

## Verificação executada

- `node --test tests/core.test.mjs tests/environment.test.mjs tests/player.test.mjs tests/combat.test.mjs`: 31 testes passaram.
- `node tests/run-browser.mjs`: 47 verificações passaram em cada janela 1280×800, 390×844 e 900×320, em Chrome headless.
- Cobertos: toque entre frames, sequência 1→2→1, sequência contínua 2→3→2→3, soltura, key repeat, perda de foco, movimento simultâneo, origem seguindo escala/eixos, velocidade e remoção por limites/vida útil, paleta Canvas, configurações alternativas e redução de clarões.
- Cadência e posições comparadas em 30/60/144 FPS; coleção limitada durante 10 minutos simulados. Rodas, estrada, parallax, neve, limites, resize e carregamento continuaram passando.
- Bootstrap na raiz e no prefixo /VromVrom-PsychoBears, sem erros inesperados de JavaScript/console/HTTP; 11 imagens por inicialização e nenhuma adicional durante movimento/disparos. O teste deliberado de estrada ausente gera o erro esperado.
- Inspeção dos três sprites originais e da captura `.tmp/shooting.png`: composição preservada, saída na frente do cano e traços pequenos. Capturas adicionais ficam em `.tmp/shooting-prefix.png`, ignoradas pelo Git.

## Arquivos

Criados: `src/config/combatConfig.js`, `tests/combat.test.mjs`, `docs/combat-validation.md`.

Modificados: `src/core/Game.js` (viewport da cena), `src/core/InputManager.js` (versão de limpeza), `src/core/Renderer.js` (desenho procedural), `src/entities/Bullet.js`, `src/entities/PlayerCar.js` (conversão local/tela), `src/scenes/PlayScene.js` (integração/ciclo de vida), `src/systems/AnimationSystem.js`, `src/systems/CombatSystem.js`, `src/utils/debug.js`, `tests/browser.js`, `tests/run-browser.mjs` e `README.md`.

## Limitações

Sem validação em outros navegadores ou aparelhos físicos. As transformações atuais são translação e escala pelo retângulo compartilhado; não existe rotação no jogador. Emissões usam a posição do jogador calculada no frame, sem interpolar trajetórias entre frames. O loop existente limita deltaTime a 0,1 s. A opção de conforto reduz a alternância, mas o clarão desenhado no próprio sprite 2 permanece, pois os assets não foram modificados. Nenhum inimigo, colisão, dano ou outro sistema fora da etapa foi implementado.
