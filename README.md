# VromVrom-PsychoBears

Jogue online em [**https://filipecampos25.github.io/VromVrom-PsychoBears/**](https://filipecampos25.github.io/VromVrom-PsychoBears/).

Jogo 2D em JavaScript Vanilla, ES Modules, HTML5 Canvas 2D e CSS, com três tiers de Bears, dez waves e pontuação integrada à Rampage. Os disparos usam Espaço, projéteis procedurais e animação da personagem.

## Executar localmente

Na raiz, use um servidor HTTP estático disponível:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Abra http://127.0.0.1:8000/. ES Modules exigem HTTP; não abra via file://. Sem dependências externas, build, backend ou CDN. Caminhos relativos compatíveis com GitHub Pages em /VromVrom-PsychoBears/.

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
node --test tests/*.test.mjs
node tests/run-browser.mjs
```

O runner usa HTTP/DevTools nativos e Chrome headless, sem bibliotecas adicionais. CHROME_PATH permite selecionar outro Chromium; capturas em .tmp/, ignorado pelo Git. Também é possível abrir /tests/browser.html com a aba visível.

Validação dos tiers e waves com 66 testes Node e 220 verificações por resolução no Chrome headless (1280 × 800, 390 × 844 e 900 × 320). A cobertura inclui chegadas em rajadas, velocidade da pista, Rampage, reinício, isolamento do filtro no Canvas e o evento de conclusão. O bootstrap passou na raiz e sob prefixo.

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

Tamanhos, velocidades e hitbox são parâmetros de balanceamento. A validação de navegador cobriu Chrome headless.

## Bears e Rampage

Edite `enemyTiers` em `src/config/enemyConfig.js` para ajustar os atributos base. A velocidade de referência é `enemyConfig.movementSpeed` (900 px/s).

| Tier | HP | Velocidade relativa | Pontos base | Rampage |
| --- | ---: | ---: | ---: | ---: |
| 1 | 250 | 1,00× | 100 | 25 |
| 2 | 350 | 1,15× | 200 | 35 |
| 3 | 500 | 1,30× | 300 | 50 |

Cada Tier reutiliza um dos pares de sprites existentes. `visual.frames` lista os quadros e alimenta o manifesto de pré-carregamento. `visual.filter` aceita expressões de filtro CSS como `grayscale(1)` e tem valor inicial `none`. O Canvas aplica o filtro somente durante o desenho do Bear. O suporte à propriedade `CanvasRenderingContext2D.filter` depende do navegador.

Uma eliminação aplica o multiplicador de Rampage vigente à pontuação base e, em seguida, adiciona à barra a recompensa fixa do tier. A barra enche aos 550 pontos e os multiplicadores sobem aos 110, 220, 330 e 440. Cada dano válido desconta `damagePenalty` (75 pontos), com piso em zero. O decaimento por tempo fica desativado em `src/config/rampageConfig.js`.

Os retratos de `Rampagem_face` seguem a porcentagem da barra. O retrato 1 aparece abaixo de 40%, o 2 começa em 40%, o 3 começa em 70% e o 4 aparece somente em 100%.

## Vidas e Game Over

Cada partida começa com três vidas. O início de um contato com um Bear custa uma vida quando o jogador está vulnerável. Após um dano não letal, carro e personagem piscam durante 1,5 s de jogo. O aviso de wave mantém as vidas restantes e o relógio de invulnerabilidade em andamento. A pausa suspende esse relógio.

`src/config/gameConfig.js` define `initialLives`, `maxLives`, `invulnerabilityDuration`, `blinkFrequency` e `blinkMinOpacity` em `player`. Os corações do HUD aceitam sprites PNG através das variáveis `--heart-filled-background`, `--heart-empty-background` e `--heart-clip` em `css/hud.css`.

Ao perder a última vida, a partida congela e o Game Over mostra pontuação, wave, eliminações acumuladas e maior multiplicador de Rampage. O Canvas emite `playerdeath` uma vez por partida, com o resultado imutável em `event.detail`. O evento serve de ponto de integração para a futura animação de morte. A página abre diretamente na partida, e o menu principal fica acessível pelo Game Over.

## Waves

`src/config/waveConfig.js` define pesos por tier, eliminações necessárias, intervalo entre tentativas de spawn e multiplicadores de HP e velocidade. O primeiro spawn de cada wave espera o intervalo completo. Em cada tentativa, `enemyConfig.spawnGroupWeights` determina a chance de sair um Bear (75%), dois (20%) ou três (5%). Em uma rajada, o primeiro Bear entra na hora e os demais chegam com intervalos sorteados entre 0,15 e 0,35 s (`spawnGroupDelay`). O tier e a altura de entrada são sorteados para cada Bear. O limite de inimigos ativos vale durante toda a rajada, e as chegadas pendentes são descartadas no fim da wave.

| Wave | Tier 1 | Tier 2 | Tier 3 | Eliminações | Intervalo |
| --- | ---: | ---: | ---: | ---: | ---: |
| 01 | 100% | 0% | 0% | 10 | 2,50 s |
| 02 | 75% | 25% | 0% | 12 | 2,30 s |
| 03 | 50% | 50% | 0% | 14 | 2,10 s |
| 04 | 40% | 40% | 20% | 16 | 1,90 s |
| 05 | 30% | 50% | 20% | 18 | 1,70 s |
| 06 | 15% | 50% | 35% | 20 | 1,50 s |
| 07 | 15% | 35% | 50% | 22 | 1,30 s |
| 08 | 15% | 15% | 70% | 24 | 1,15 s |
| 09 | 10% | 10% | 80% | 26 | 1,00 s |
| 10 | 0% | 0% | 100% | 30 | 0,90 s |

As waves 03, 06 e 09 elevam a velocidade da pista e dos Bears em 3%, 6% e 9%, respectivamente, em relação ao ritmo inicial. Os degraus são configuráveis em `waveConfig.speedProgression`. As waves 09 e 10 também aplicam 1,20× ao HP base e 1,15× à velocidade do tier de cada novo Bear. Com os dois ajustes de velocidade combinados, o Tier 3 da wave 10 tem 600 HP e cerca de 1,63× a velocidade base do Tier 1.

Ao atingir a meta de eliminações, os spawns cessam. As eliminações dos remanescentes ainda rendem pontuação e Rampage e pertencem à wave em que nasceram. Fugas rendem zero. Quando a área fica livre, a cena mostra o próximo aviso por `transitionDuration` (2 s). Caso o decaimento por tempo seja reativado, seu relógio fica suspenso durante o aviso. A contagem de eliminações zera quando a próxima wave começa. `PlayScene.restart()` restaura a partida para o aviso `WAVE 01`.

Após o aviso `BOSS FIGHT`, o Canvas emite uma vez por partida o evento `wavescomplete`. O objeto `event.detail` contém `wave`, `kills` (eliminações da última wave), `score` e `rampagePoints`. A classe `Boss` ainda é um esqueleto. A cena continua ativa, com os spawns encerrados, até que o evento seja conectado à luta.

`gameConfig.waveDebug` habilita mensagens `[waves]` no nível Debug do console. Os eventos registram início e conclusão de waves, avisos, parâmetros de dificuldade, spawns, recompensas e mudanças de multiplicador. A opção é independente de `gameConfig.debug`, que controla o painel visual.
