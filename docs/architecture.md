# Arquitetura inicial

## Fluxo implementado

O HTML carrega `css/main.css` e `src/main.js` como ES Module. Após o parsing do documento, `main.js` encontra o Canvas, instancia `Game` e chama `initialize()`. `Game` aplica a configuração por meio de `Renderer`, que define a resolução e obtém o contexto 2D. Nenhum quadro é desenhado e nenhum loop é iniciado.

## Responsabilidades

| Diretório/módulo | Responsabilidade |
| --- | --- |
| core/Game | Coordenar inicialização e, futuramente, serviços do jogo. |
| core/Renderer | Possuir o Canvas e o contexto 2D; não conter regras de negócio. |
| core/GameLoop | Futuro agendamento de update/render e controle de tempo. |
| core/InputManager | Futuro estado de entrada e mapeamento de ações. |
| core/AssetManager | Futuro pré-carregamento e cache de recursos. |
| core/SceneManager | Futuro ciclo de vida e transições de cenas. |
| core/SettingsManager | Futuras preferências da aplicação. |
| core/StorageManager | Futuro acesso isolado à persistência. |
| core/AudioManager | Futura reprodução de música e efeitos. |
| scenes | Boot, Menu, Settings, Controls, Play, Pause e GameOver; apenas estruturas. |
| entities | Estado e comportamento lógico das entidades. |
| components | Dados de transformação, hitbox e estado visual de animação. |
| systems | Processamento de colisões, animação, spawn, combate, combustível e dificuldade. |
| world | Estrada, câmera e rolagem de fundo. |
| ui | HUD e overlays em HTML/CSS, sem regras de gameplay. |
| config | Valores e mapeamentos centralizados, sem acesso ao DOM. |
| utils | Espaço para funções reutilizáveis quando houver necessidade concreta. |
| data | Objetos JSON vazios, sem esquema especulativo. |
| assets | Diretórios de recursos, preservados com .gitkeep. |

Somente Game e Renderer possuem comportamento. Não há registro de cenas, listeners de entrada, persistência, áudio, desenho, entidades ativas ou atualização periódica. As classes vazias expressam os limites de responsabilidade solicitados; interfaces, herança e composição serão definidos quando houver requisitos concretos.

## Separação lógica e visual

As entidades terão coordenadas X/Y, dimensões físicas e estado lógico. Transform representará posição/dimensões; Hitbox manterá geometria e deslocamentos independentes da imagem. A movimentação futura será livre na área jogável, sem encaixe obrigatório nas três faixas.

Animator guardará o estado visual; AnimationSystem avançará quadros. Renderer acompanhará a posição lógica ao desenhar a imagem, sem derivar dimensões físicas ou colisões do sprite.

As animações futuras usarão imagens individuais PNG/WebP com transparência, organizadas por entidade e estado, por exemplo `assets/sprites/player/drive/01.webp`. AssetManager deverá pré-carregar todos os quadros necessários; a troca de quadros usará o cache em memória. Nenhum carregador, esquema de animação ou sprite foi implementado.

## Apresentação e implantação

Canvas 2D será usado para gameplay. Menus, configurações, controles e HUD serão HTML/CSS. Nesta etapa há apenas o Canvas centralizado, com cores neutras provisórias e redimensionamento visual proporcional.

Os arquivos são servidos diretamente, sem build. Todos os imports e recursos usam caminhos relativos para permitir GitHub Pages em subdiretórios. Não há serviços externos nem dependências em produção.
