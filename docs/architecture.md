# Arquitetura — etapa 04

## Inicialização e ciclo de vida

HTML → main.js → Game.initialize() → BootScene.load() → AssetManager.loadAll(manifests do ambiente e jogador) → PlayScene.enter() → Environment + PlayerCar. Game.start() ocorre após carregar as 11 imagens. Inicializações concorrentes compartilham a promessa; falhas identificam recurso/caminho no alerta do bootstrap.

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

playerConfig contém o manifest explícito; PlayerCar ordena number numericamente e valida canvas comum 353 × 165. Cinco quadros do carro animam a 10 Hz. frameDurations permite tempos individuais em segundos, com precedência sobre fps. AnimationSystem usa fase modular e aceita quadro único; não altera geometria.

Três quadros da personagem são pré-carregados, mas apenas o índice 0 (jester/1.png) é renderizado. Índices 1/2 reservados sem transições ou ligação a disparo. Nenhum Image, requisição ou listagem de diretório ocorre no loop. data/animations.json permanece reservado para evitar duplicação do manifest.

Game aceita ambiente opcional no terceiro argumento. PlayScene recebe InputManager no terceiro argumento. exit libera Environment/PlayerCar; imagens ficam no cache de Game. Components e AnimationSystem são reutilizáveis sem dependência de combate.

## Debug e escopo

gameConfig.debug habilita FPS, delta, cena, ações, carregamento, camadas, offsets, posição, velocidade efetiva, tamanho visual, hitbox, limites, quadro do carro e estado da personagem. Limites em ciano, hitbox em amarelo. Desativado, nenhum overlay de debug é desenhado.

Sem combate, colisões com entidades, vidas, combustível, áudio, menus ou dependências externas. Campos legados de sobrevivência em gameConfig não são utilizados pelo jogador. Relatório histórico: [ambiente](environment-validation.md); entrega atual: [jogador](player-validation.md).
