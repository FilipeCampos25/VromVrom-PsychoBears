# Arquitetura — núcleo funcional (etapa 02)

## Fluxo implementado

O HTML carrega CSS e main.js como ES Module. O bootstrap cria Game, aguarda initialize() e chama start(), reportando falhas no console. Game cria Renderer, InputManager, AssetManager, SceneManager e GameLoop, registra BootScene e ValidationScene e aguarda boot.load() antes de ativar a validação. A lista inicial de imagens é vazia. Chamadas concorrentes de initialize compartilham a mesma promessa.

Cada frame executa Game.update(deltaTime), que atualiza somente a cena ativa e limpa as bordas do teclado em finally. Depois, Game.render() limpa/preenche o Canvas, renderiza a cena e desenha o debug quando habilitado.

## Responsabilidades e contratos

| Módulo | API e responsabilidade |
| --- | --- |
| Game | initialize() assíncrono, start(), stop(), resume(), destroy(); acesso público a renderer, input, assets, scenes e loop. |
| GameLoop | requestAnimationFrame, delta em segundos, FPS, start/stop idempotentes, cancelamento de quadros e proteção contra callbacks antigos. |
| Renderer | Contexto 2D; beginFrame(), fillRect(), drawText(), drawImage(); resolução, fundo e suavização configuráveis. |
| InputManager | attach(), setEnabled(), isDown(action), wasPressed(action), wasReleased(action), getPressedActions(), endFrame(), clear(), destroy(). |
| SceneManager | register(name, scene), change(name), update(dt), render(renderer), clear(); current/currentName identificam a cena ativa. |
| AssetManager | loadImage(id, src), loadAll([{ id, src }]), getImage(id), count (imagens únicas carregadas). |
| utils/debug | Indicadores de execução independentes de gameplay. |

As cenas implementam enter(), exit(), update(deltaTime) e render(renderer) síncronos. A carga assíncrona inicial é isolada em BootScene.load(), aguardada por Game. O destino é validado antes de sair da cena atual; repetir a cena ativa não repete enter. Registros duplicados, cenas desconhecidas e transições aninhadas geram erros. Uma falha em enter chama exit para limpar recursos e deixa o gerenciador sem cena ativa.

Listeners específicos de futuras cenas pertencem a enter/exit. Os listeners centrais são instalados uma vez e removidos em destroy. A propriedade capturesInput: true habilita teclado apenas na cena apropriada enquanto o loop roda; menus não precisam dessa propriedade. Toda transição limpa o teclado. Os módulos Menu, Play, Pause, Controls, Settings e GameOver permanecem reservados.

## Tempo e entrada

O primeiro frame após start/resume recebe delta zero. Os seguintes usam a diferença entre timestamps do requestAnimationFrame, limitada por gameConfig.loop.maxDeltaTime (0,1 s). FPS usa pelo menos meio segundo de tempo real, sem limitar o intervalo. Mudanças de visibilidade limpam relógio e entradas. Erros de update/render param a execução e são reportados no console.

O passo é variável: comportamentos futuros em unidades por segundo devem multiplicar suas taxas por deltaTime. Não há física ou simulação de passo fixo. Tempo excedente após suspensão é descartado deliberadamente.

O teclado usa KeyboardEvent.code e keybindings.js. Uma ação só é liberada quando sua última tecla associada é solta. Repetição não cria novas bordas. Um toque completo entre updates conserva as duas bordas até endFrame. Perda de foco ou foco em interfaces limpa as teclas sem sintetizar comandos.

Captura aceita eventos da janela, documento, body ou Canvas associado e bloqueia o padrão somente de códigos mapeados. Campos, elementos editáveis, botões e menus mantêm seus eventos; Ctrl/Alt/Meta e composição de texto são preservados. Escape é apenas consultável, sem menu ou pausa automática.

## Imagens e apresentação

AssetManager aceita PNG/WebP e resolve URLs contra document.baseURI. Use caminhos como ./assets/... sem barra inicial para manter o prefixo do GitHub Pages. Requisições em andamento e imagens concluídas são compartilhadas pela URL normalizada, inclusive entre identificadores diferentes. Reassociar um identificador a outra URL gera erro. Falhas incluem identificador/caminho, liberam o cache para novas tentativas e rejeitam a promessa. getImage lança erro quando a imagem não está carregada.

loadAll aceita entradas compatíveis com JSON, preparando um leitor futuro de manifests, ainda não implementado. Não há sprites fictícios ou recursos externos.

O buffer do Canvas mantém 960 × 540 pixels lógicos; o CSS existente adapta a apresentação proporcionalmente à janela. Não há ajuste do buffer por devicePixelRatio. drawImage mantém o canal alpha PNG/WebP; imageSmoothingEnabled é configurado na inicialização. O debug é desenhado em coordenadas lógicas e reduz junto com o Canvas em janelas pequenas.

## Limites preservados

Entities, components, systems e world continuam reservados. Futuramente Transform/Hitbox representarão dados lógicos/físicos independentes da imagem, Animator/AnimationSystem cuidarão dos quadros e Renderer desenhará os sprites. Menus e HUD continuam destinados a HTML/CSS. SettingsManager, StorageManager e AudioManager não possuem implementação; defaultSettings não é aplicado nem persistido. Road/player em gameConfig continuam reservados.

Sem build ou dependências de produção. Os testes determinísticos usam o runner nativo do Node; tests/browser.html verifica integração no navegador sem bibliotecas. Consulte README para comandos e resultados.
