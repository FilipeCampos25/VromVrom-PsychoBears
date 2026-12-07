# VromVrom-PsychoBears

Jogo 2D em JavaScript Vanilla, ES Modules, HTML5 Canvas 2D e CSS. A etapa 06 adiciona inimigos, impactos cont?nuos, pontua??o e tr?s ondas. [Entrega, configura??es e testes](docs/enemy-validation.md). A etapa 05.1 integra perspectivas neutral/up/down; a etapa 05 adiciona disparos fictícios com Espaço, projéteis procedurais e animação da personagem, preservando jogador, cenário infinito, parallax e neve.

## Executar

Na raiz, use um servidor HTTP estático disponível:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Abra http://127.0.0.1:8000/. ES Modules exigem HTTP; não abra via file://. Sem dependências externas, build, backend ou CDN. Caminhos relativos compatíveis com GitHub Pages em /VromVrom-PsychoBears/. Nenhuma publicação foi realizada.

## Controles e configuração

Etapa 05.3: a estrada usa uma fila de segmentos com seleção ponderada e sem repetição imediata. Em `environmentConfig.roadVariants`, `enabled` ativa as variações, `preventImmediateRepeat` controla a repetição e `weights` define os pesos `standard: 0.70`, `trees: 0.15`, `lampOff: 0.15`. O primeiro segmento é o padrão; os próximos são sorteados, repetindo o sorteio quando coincide com o anterior. Configurações sem opções suficientes com peso positivo são rejeitadas.

Os pesos não são percentuais finais: com a regra antirrepetição, a distribuição de longo prazo fica aproximadamente em 45,16% / 27,42% / 27,42%. A padrão continua sendo a mais frequente. Desativar `enabled` restaura o looping de uma única imagem.

Ative `debug` em `src/config/gameConfig.js` para ver a fila da esquerda para a direita, com número, variante, identificador do asset e posição X. `Road.getDebugSegments()` também fornece esses dados para inspeção. A fila reaproveita `BackgroundScroller` para desenhar imagens inteiras e compartilhar bordas arredondadas; nenhum elemento da arte é recalculado.

Etapa 05.2: rodas com cruzeiro em 30 FPS, aceleração até 45 FPS e desaceleração até 15 FPS, conforme deslocamento horizontal efetivo, com transições suaves e fase compartilhada. [Parâmetros e testes da animação dinâmica](docs/wheel-animation-validation.md).

WASD ou setas movimentam livremente pela estrada, inclusive diagonal normalizada. Espaço dispara: toque rápido exibe o quadro 2 e retorna ao repouso; segurar alterna os quadros 2 e 3. Os três quadros do carro animam independentemente. O cenário se desloca independentemente da entrada.

- [combatConfig.js](src/config/combatConfig.js): velocidade, tamanho, cores, origem, cadência, animação e redução de clarões. [Tabela de parâmetros e validação da etapa 05](docs/combat-validation.md).
- [playerConfig.js](src/config/playerConfig.js): manifest explícito, origem (360,650), tamanho visual 345,6 × 161,54, velocidades 480 px/s por eixo, animação 30 FPS e hitbox configurável.
- [environmentConfig.js](src/config/environmentConfig.js): camadas, assets, velocidades, escalas, neve e limites físicos X=0…1920, Y=510…1080.
- [gameConfig.js](src/config/gameConfig.js): resolução lógica 1920 × 1080, suavização desativada, delta máximo 0,1 s. Ative debug para FPS, ações, estado do ambiente/jogador, limites em ciano e hitbox em amarelo.
- Game → BootScene pré-carrega 23 imagens → PlayScene coordena Environment e PlayerCar. Carro/personagem compartilham origem, escala e retângulo de destino, preservando transparência.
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

Em assets/sprites/environment/: buildings.png 1920 × 1080, snow.png 1672 × 941 e road/{1,2,3}.png. Os segmentos são, respectivamente, padrão (1672 × 941), árvores internas variadas (1671 × 941) e poste central desligado (1671 × 941). Todos mantêm a escala uniforme 1920/1672, com largura individual na fila; a diferença original de um pixel não exige esticar, recortar ou modificar os assets. Velocidade da estrada, parallax, neve e gameplay permanecem inalterados nesta etapa.

## Testes

Node.js 22.7+:

```sh
node --test tests/core.test.mjs tests/environment.test.mjs tests/player.test.mjs tests/combat.test.mjs tests/enemy.test.mjs
node tests/run-browser.mjs
```

O runner usa HTTP/DevTools nativos e Chrome headless, sem bibliotecas adicionais. CHROME_PATH permite selecionar outro Chromium; capturas em .tmp/, ignorado pelo Git. Também é possível abrir /tests/browser.html com a aba visível.

Validação 05.3: 44 testes Node; 172 verificações por janela no Chrome. Cobertura de seleção ponderada, antirrepetição, configuração inválida, modo desativado, múltiplas travessias no mesmo update, congelamento, equivalência em 30/60/144 FPS, larguras distintas, resize e preservação das texturas durante o wrap. A galeria `.tmp/road-variants.png` reúne as seis transições possíveis para inspeção visual. O navegador verifica 23 imagens na carga, sem requisições adicionais durante as transições, caminhos na raiz e sob prefixo, e mensagem de erro para asset ausente.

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

## Inimigos ? etapa 06

Seis sprites originais em `assets/sprites/enemies/wave{1,2,3}/{1,2}.png`, pr?-carregados. Inimigos aparecem a cada 1?2,5 s ? direita, com Y cont?nuo na estrada; movem-se a 900 px/s, animam a 4 FPS e t?m 250 HP. Cinco impactos de 50 HP eliminam e concedem 100 pontos. Onda 2 aos 2500 pontos; onda 3 aos 5000, sem limite de dura??o. Fugas n?o pontuam.

`src/config/enemyConfig.js` centraliza atributos, geometria, surgimento, sprites e ondas; `combatConfig.bulletDamage` define dano. `PlayScene.restart()` reinicia a partida e limpa a entrada, sem introduzir menus ou atalhos. Debug mostra HP/hitbox e estado dos inimigos; pontua??o e onda permanecem vis?veis sem debug. Valida??o atual: 53 testes Node e 188 verifica??es por janela no Chrome, 29 imagens carregadas.
