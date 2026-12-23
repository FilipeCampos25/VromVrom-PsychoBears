# Arquitetura — etapa 05.1

## Inicialização e ciclo de vida

HTML → main.js → Game.initialize() → BootScene.load() → AssetManager.loadAll(manifests do ambiente, jogador e inimigos) → PlayScene.enter() → Environment + PlayerCar. Game.start() ocorre após carregar as 29 imagens. Inicializações concorrentes compartilham a promessa; falhas identificam recurso/caminho no alerta do bootstrap.

Game mantém Renderer, InputManager, AssetManager, SceneManager e GameLoop. O loop usa requestAnimationFrame, delta em segundos limitado a 0,1 s e delta zero no primeiro frame/retomada. Visibilidade limpa relógio e entrada; exceções interrompem o loop. Cada update entrega entrada à cena e limpa bordas em finally. PlayScene captura teclado enquanto o jogo roda; stop/destroy desabilitam captura. ValidationScene permanece legado, sem registro normal.

## Responsabilidades

| Módulo | Responsabilidade |
| --- | --- |
| gameConfig | Resolução, fundo, suavização, delta máximo e debug |
| environmentConfig | Manifest, camadas, velocidades, escala, neve e roadBounds |
| playerConfig | Manifest explícito, dimensões, origem, hitbox, velocidades e tempos |
| AssetManager / BootScene | Pré-carga/cache por URL, referências compartilhadas, erros identificáveis |
| PlayScene | Coordenação de Environment/PlayerCar, atualização e ordem de desenho |
| PlayerCar | Entidade única, movimento normalizado, composição de duas camadas |
| Transform | Origem visual superior esquerda compartilhada |
| Hitbox | Geometria física independente da arte, vinculada ao Transform; limites |
| Animator / AnimationSystem | Referências/durações/estado de quadros / avanço em segundos com loop |
| ScrollingLayer | Imagem, dimensões, velocidade, escala, alpha, offsets e repetição |
| BackgroundScroller | Scrolling modular e cópias contíguas com bordas compartilhadas |
| Environment / Road | Camadas, neve e multiplicador / estrada e limites configuráveis |
| Renderer / utils/debug | Canvas 2D e primitivas / indicadores e retângulos de depuração |

## Coordenadas e composição

Canvas fixo em 1920 × 1080; CSS centraliza e escala a apresentação em 16:9. Buffer independente de resize/devicePixelRatio. Suavização desativada. Assets nunca são alterados.

Prédios usam escala 1; estrada atual (1672 × 941) usa 1920/1672, preservando proporção. Neve distante usa 0,5 e próxima 1. Prédios/estrada repetem em X; neve em X/Y. Offsets acumulam velocidade × delta × multiplicador, normalizados pela dimensão. Bordas de tiles compartilham arredondamento, sem espelhamento ou corte de origem. Multiplicador zero congela; ocultar neve não reinicia a fase.

Ordem: prédios (10) → neve distante (20) → estrada/árvores/postes/reflexos (30) → carro e personagem (40) → neve próxima (50) → debug. Environment fornece renderBehindEntities/renderInFrontOfEntities. PlayerCar desenha carro antes da personagem usando exatamente o mesmo retângulo. Alpha source-over preservado.

PlayerCar começa em (360,650), com visual 345,6 × 161,54 e escala uniforme 0,97904. Hitbox tem offset (10,83) e tamanho 330 × 80 em pixels do asset, multiplicados pela escala em playerConfig. Não deriva automaticamente do alpha nem inclui personagem. Hitbox referencia o mesmo Transform; dimensões físicas e visuais são independentes.

Road expõe limites X=0…1920 e Y=510…1080, abaixo da calçada. Movimento usa WASD/setas, normaliza diagonais, aplica 480 px/s por eixo e limita posição considerando geometria física e offsets. Faixas são referências visuais. O ambiente se desloca independentemente do jogador.

## Animação e recursos

playerConfig declara 18 sprites em car/jester e neutral/up/down. AssetManager prepara os recortes jester/up em canvas 353 x 165 antes de PlayScene; PlayerCar valida todas as camadas. O manifest usa caminhos relativos e nenhuma listagem de pastas.

PlayerCar seleciona visualDirection pelo deslocamento Y efetivo depois de Hitbox.constrain. O retorno a neutral ocorre depois de 0,08 s sem deslocamento. directional.enabled=false usa somente neutral. Ambas as camadas consultam esse estado e compartilham o destino.

Um Animator de rodas usa cruzeiro de 30 FPS e frequência dinâmica de 15 a 45 FPS, independente do ambiente. PlayerCar usa deslocamento horizontal efetivo para definir o alvo e integra a transição exponencial no relógio existente. Trocar imagens preserva fase e tempo residual. Parâmetros e testes estão em [validação 05.2](wheel-animation-validation.md). CombatSystem e AnimationSystem preservam os tempos de disparo e os quadros 1/2 da rajada (base zero). Bullet permanece horizontal; apenas a origem visual recebe offsets por perspectiva.

Detalhes da composicao autorizada, parametros e testes: [etapa 05.1](directional-validation.md).

Game aceita ambiente opcional no terceiro argumento. PlayScene recebe InputManager no terceiro argumento. exit libera Environment/PlayerCar; imagens ficam no cache de Game. Components e AnimationSystem são reutilizáveis sem dependência de combate.

## Debug e escopo

gameConfig.debug habilita FPS, delta, cena, ações, carregamento, camadas, offsets, posição, velocidade efetiva, tamanho visual, hitbox, limites, quadro do carro e estado da personagem. Limites em ciano, hitbox em amarelo. Desativado, nenhum overlay de debug é desenhado.

O combustível e o áudio permanecem fora do fluxo de partida. Consulte os relatórios históricos de [ambiente](environment-validation.md) e [jogador](player-validation.md).

## Inimigos, impactos e progress?o

Enemy reutiliza Transform, Hitbox (exclusivamente impactos), Animator e AnimationSystem. EnemySystem armazena pares de imagens em cache, entidades e IDs; SpawnSystem sorteia intervalos e Y cont?nuo dentro da interse??o estrada/alcance do cano. A margem superior de 24 px mant?m o visual abaixo de Y=510 sem alterar roadBounds ou jogador. Inst?ncias guardam onda e imagens de origem.

PlayScene atualiza ambiente, jogador, inimigos e combate, depois remove alvos inativos/fora da tela. CombatSystem faz varredura relativa horizontal contra ret?ngulos, incluindo o movimento do inimigo, comprimento/espessura do proj?til e o tempo de coexist?ncia quando uma entidade nasce durante o frame. Resolve o primeiro alvo antes de descartar proj?teis fora do viewport; cada proj?til ? consumido uma vez. A geometria n?o restringe nenhum movimento.

WaveSystem guarda pontuação e eliminações por wave e por partida. Ele concede a recompensa após uma nova eliminação confirmada por CombatSystem e controla a progressão entre as dez waves.

CollisionSystem detecta o início de cada sobreposição e PlayScene valida dano, vidas e invulnerabilidade. A perda da última vida encerra os sistemas de combate, ondas e Rampage e captura o resultado para o overlay Game Over. O reinício limpa a entrada e recria os sistemas. Ao retornar ao menu, a cena libera as referências da partida.
