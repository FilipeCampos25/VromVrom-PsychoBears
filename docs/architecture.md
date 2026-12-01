# Arquitetura — ambiente visual (etapa 03)

## Inicialização e ciclo de vida

HTML → main.js → Game.initialize() → BootScene.load() → AssetManager.loadAll(environmentConfig.assets) → PlayScene.enter() → Environment. Game.start() acontece após a carga. Inicializações concorrentes compartilham a promessa. Boot expõe pending/loading/ready/error; falhas identificam id e caminho e aparecem em um alerta HTML do bootstrap. Não há imagens substitutas.

Game mantém Renderer, InputManager, AssetManager, SceneManager e GameLoop. O loop usa requestAnimationFrame, delta em segundos limitado a 0,1 s, primeiro frame e retomadas com delta zero. Tempo excedente após suspensão é descartado. Mudança de visibilidade limpa relógio e entrada. Exceções interrompem o loop. stop/resume/destroy e os contratos de SceneManager foram preservados.

Cada update atualiza a cena e limpa bordas do teclado em finally. Cada render preenche o fundo, desenha a cena e o debug opcional. PlayScene não captura ações de gameplay nesta prévia. ValidationScene permanece como módulo legado, sem registro na inicialização normal. Boot → Play é provisório até os menus.

## Responsabilidades

| Módulo | Responsabilidade |
| --- | --- |
| gameConfig | Resolução, fundo, suavização, limite do delta e debug. Gameplay reservado. |
| environmentConfig | Caminhos, velocidades, escalas, alpha, offsets, ordem, neve, multiplicador e limites provisórios. |
| AssetManager | Cache por URL normalizada, promessas/imagens compartilhadas, aliases e erros identificáveis. |
| BootScene | Pré-carrega os três assets. |
| PlayScene | Ciclo de vida do ambiente e intervalo para futuras entidades. |
| ScrollingLayer | Asset, identificador, posição, dimensões, escala, velocidades, opacidade, visibilidade, ordem, offsets e repetição. |
| BackgroundScroller | Deslocamento modular e renderização genérica de cópias contíguas. |
| Environment | Ordenação, multiplicador, neve e desenho atrás/à frente das entidades. |
| Road | Camada inteira e getPlayableBounds(); sem colisões. |
| Renderer | Canvas 2D, resolução lógica e primitivas de desenho. |
| utils/debug | Indicadores do núcleo, carregamento e ambiente. |

Game aceita configuração de ambiente opcional no terceiro argumento. Velocidades não pertencem ao Renderer. Environment cria e ordena as camadas uma vez por entrada da cena. exit libera sua referência; as imagens permanecem no cache do Game. Não há criação de Image, requests ou camadas no loop.

## Coordenadas e repetição

Canvas lógico fixo em 1920 × 1080. CSS adapta a apresentação à janela, centraliza e preserva 16:9. imageSmoothingEnabled=false e image-rendering:pixelated. Não há ajuste do buffer por devicePixelRatio ou resize; offsets continuam intactos.

Dimensões = dimensões naturais × escala uniforme. Prédios/estrada usam 1:1. Neve distante usa 0,5 (836 × 470,5) e próxima 1 (1672 × 941). x/y define a âncora; offset acumula velocidade × delta × multiplicador. Eixos repetidos normalizam por módulo positivo da dimensão, evitando crescimento indefinido. Eixos sem repetição mantêm deslocamento livre e uma única cópia nesse eixo.

BackgroundScroller calcula o primeiro tile antes da origem e a quantidade que cobre o viewport. Bordas adjacentes compartilham o mesmo arredondamento inteiro, evitando gaps ou sobreposição que duplicaria alpha. Na escala fracionária, a altura rasterizada pode alternar em um pixel; a proporção lógica é preservada. Não há espelhamento, recorte da origem ou alteração dos assets.

setSpeedMultiplier aceita valores finitos não negativos; zero congela, demais valores preservam a relação das velocidades. setSnowEnabled oculta a neve; os offsets continuam atualizando para retomada na fase corrente. A visibilidade individual permanece independente da opção de neve.

## Composição

Cor de fundo → prédios (10) → neve distante (20) → estrada inteira (30) → reserva de entidades (40) → neve próxima (50) → debug → futuras interfaces HTML/CSS.

renderBehindEntities desenha ordens menores que entityOrder; renderInFrontOfEntities desenha ordens maiores ou iguais. PlayScene chama ambos e reserva o intervalo para entidades, ainda inexistentes.

Postes, árvores, calçada e reflexos pertencem a road.png e não são deslocados separadamente. Road disponibiliza limites provisórios x=0…1920, y=510…1080, abaixo da calçada. Revisar quando existirem dimensões físicas do jogador; não são hitboxes ou restrições ativas.

## Recursos e limites

AssetManager resolve ./assets/... contra document.baseURI, preservando prefixos do GitHub Pages. São quatro camadas e três imagens: ambas as neves usam a mesma referência. Canvas source-over preserva alpha. A página de testes usa base relativo à raiz da aplicação para verificar o mesmo manifest sob prefixos.

Nenhuma correção no algoritmo do GameLoop, Renderer, AssetManager ou SceneManager foi necessária. Game/Boot foram integrados à carga real e PlayScene. O bootstrap agora apresenta falhas de carga além do console. A infraestrutura de teclado permanece validada, sem captura na prévia.

Entities, animações, combate, colisões, combustível, áudio, menus, settings, HUD e persistência continuam reservados. Sem build ou dependências de produção. Consulte [validação](environment-validation.md).
