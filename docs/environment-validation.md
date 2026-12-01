# Entrega e validação — etapa 03

## Escopo e arquivos

Implementado somente ambiente visual: resolução lógica 1920 × 1080, pré-carga, scrolling infinito, parallax, neve diagonal, debug e erro de carregamento visível. Nenhum gameplay, menu, áudio, commit, push ou mudança de branch.

Criados:
- src/config/environmentConfig.js
- src/components/ScrollingLayer.js
- src/world/Environment.js
- tests/environment.test.mjs
- tests/run-browser.mjs
- docs/environment-validation.md

Modificados:
- src/config/gameConfig.js
- src/core/Game.js
- src/scenes/BootScene.js e PlayScene.js
- src/world/BackgroundScroller.js e Road.js
- src/utils/debug.js e src/main.js
- css/main.css
- tests/browser.html e browser.js
- README.md, docs/architecture.md e docs/roadmap.md

Assets adicionados previamente pelo usuário permanecem sem alterações. Carro e personagem não são carregados. Os demais módulos reservados não receberam funcionalidades.

## Assets e configurações

Todos em assets/sprites/environment/:

| Asset | Dimensões | Formato | Alpha |
| --- | --- | --- | --- |
| buildings.png | 1920 × 1080 | PNG RGB | Opaco |
| road.png | 1920 × 1080 | PNG RGBA | 0–255 |
| snow.png | 1672 × 941 | PNG RGBA | 0–231 |

Dimensões, canais e extremos de alpha foram lidos com Pillow. As três imagens originais e uma captura da composição foram inspecionadas visualmente.

| Camada | X/Y (px/s) | Escala | Opacidade | Offset inicial X/Y | Ordem |
| --- | --- | --- | --- | --- | --- |
| Prédios | -45 / 0 | 1 | 1 | 0 / 0 | 10 |
| Neve distante | -90 / 45 | 0,5 | 0,35 | 173 / 97 | 20 |
| Estrada | -300 / 0 | 1 | 1 | 0 / 0 | 30 |
| Neve próxima | -360 / 90 | 1 | 0,65 | 619 / 311 | 50 |

Multiplicador 1; neve habilitada; repetição X em todas e Y somente na neve. Fundo #160a09; debug desativado. Reserva de entidades na ordem 40. Limites provisórios da estrada: x=0…1920, y=510…1080.

## Comunicação e decisões

Game aguarda BootScene/AssetManager antes de ativar PlayScene. PlayScene coordena Environment; Environment cria ScrollingLayer, usa BackgroundScroller para update/render e expõe Road. O Renderer continua genérico. O cache possui três imagens para quatro camadas.

Offsets usam delta em segundos e módulo positivo. Bordas rasterizadas compartilhadas evitam frestas e alpha duplicado. Não se espelha ou recorta a origem. A resolução lógica fixa preserva o movimento durante resize. Escalas fracionárias exigem arredondamento raster de até um pixel, documentado na arquitetura.

Neve desativada mantém sua fase atualizando; multiplicador zero congela o ambiente. Limites de Road são dados para uso futuro, sem colisões. A entrada direta Boot → Play é provisória. Não foi necessário reparar algoritmos do núcleo; somente integrar carga/cena e apresentar falhas visivelmente.

## Verificações executadas

Ambiente: Windows, Node.js v24.8.0 e Chrome headless instalado localmente. Automação via HTTP e Chrome DevTools, sem bibliotecas adicionais.

- `node --test tests/core.test.mjs tests/environment.test.mjs`: **18/18 passaram** (12 do núcleo e 6 do ambiente).
- Simulação de 200 segundos em 30, 60 e 144 FPS produziu offsets equivalentes.
- Verificados módulo após tempo extenso, 100 ciclos completos, cobertura horizontal/vertical, escalas fracionárias, bordas adjacentes, velocidades independentes, referência compartilhada, multiplicador 2/0, validação de entrada, visibilidade, opção de neve e ordem de composição.
- `node tests/run-browser.mjs`: **23/23 verificações em cada uma de três janelas** (1280 × 800, 390 × 844 e 900 × 320).
- Imagens reais carregadas, alpha transparente/parcial preservado, requestAnimationFrame/FPS, movimento, debug ativado/desativado, ciclo de vida e infraestrutura de teclado passaram.
- Bootstrap real testado em / e /VromVrom-PsychoBears/. Redimensionamento da mesma página entre três tamanhos manteve centralização, 16:9 e buffer 1920 × 1080.
- Somente três requisições PNG por inicialização; nenhuma imagem adicional durante animação ou resize.
- Sem erros inesperados de console, JavaScript ou HTTP nas execuções normais.
- Falha simulada de road.png produziu alerta visível com id/caminho; erro HTTP e log de erro foram esperados exclusivamente nesse teste.
- Captura .tmp/environment.png inspecionada: prédios atrás da estrada, transparência preservada, neve visível, postes e reflexos alinhados.
- `git diff --check`: sem erros de whitespace.

A primeira execução headless falhou no teste de foco do teclado, porque a aba automatizada não estava focada. O runner passou a ativar emulação de foco via DevTools; os testes foram reexecutados com sucesso. Nenhuma mudança na lógica de InputManager foi necessária.

## Problemas e limites

A arte de road.png contém padrões diagonais triangulares no asfalto e bordas de transparência/iluminação visíveis na imagem original. Estes detalhes permanecem intactos. Prédios podem apresentar mudança de silhueta/tonalidade ao juntar as bordas; a cobertura geométrica não garante que a arte seja perfeitamente periódica. Não foram gerados assets nem usados espelhamentos para disfarçar transições.

Os testes garantem cobertura e continuidade dos offsets; a inspeção de capturas não substitui avaliação artística contínua em todos os monitores/FPS. Não foi realizado benchmark prolongado em dispositivos físicos, teste em Firefox/Safari ou publicação real no GitHub Pages. O prefixo foi validado com servidor local. Debug reduz junto com o Canvas em telas pequenas.

## Pendências futuras

Aguardar autorização da próxima etapa. Revisar limites jogáveis junto às dimensões físicas do jogador, integrar entidades no intervalo reservado, conectar multiplicador à dificuldade e neve às preferências quando essas etapas forem autorizadas. Eventuais ajustes nas emendas da arte exigem decisão artística separada. Validar outros navegadores e dispositivos antes da publicação.
