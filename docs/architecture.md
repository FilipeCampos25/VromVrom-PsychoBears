# Arquitetura do Vrom Vrom

## Ciclo de vida

`index.html` carrega `src/main.js`. A instância de `Game` mantém um único `GameLoop`, um `SceneManager` e os serviços de entrada, renderização, imagens, áudio e persistência. O primeiro quadro e a retomada do loop usam delta zero. O limite por quadro é 0,1 s.

`BootScene` pré-carrega 35 imagens. São cinco do ambiente, 18 do carro e da personagem, seis dos ursos, cinco da Rampage e uma do título. `AssetManager` deduplica URLs e prepara os três recortes de `jester/up` em superfícies de 353 × 165, na posição (144, 0). Uma falha de carga identifica o recurso no alerta da página.

`MenuScene` usa o próprio PNG do título como botão. Jogar chama `PlayScene.enter()`, que cria os sistemas de uma partida. `PauseScene` e `GameOverScene` são interfaces sobre a partida. A pausa preserva tempos, entidades e efeitos. A troca de aba limpa a entrada, pausa o jogo e silencia o áudio. Reiniciar substitui os sistemas sem registrar outro loop. Voltar ao menu mantém os recursos em cache.

## Fluxo de uma partida

1. `InputManager` agrega as teclas e os deslocamentos relativos do ponteiro. `PlayerCar` usa o mesmo limite de velocidade para teclado e arraste. A hitbox do carro ocupa a carroceria e as rodas. A personagem pode ultrapassar visualmente o meio-fio.
2. `WaveSystem` alterna aviso, geração e limpeza. `EnemySystem` escolhe o tipo por peso. `SpawnSystem` só posiciona ursos em alturas alcançáveis e cancela chegadas pendentes ao atingir a meta. O primeiro grupo espera o intervalo da onda.
3. `CombatSystem` resolve o primeiro impacto por varredura horizontal relativa e considera o tempo de coexistência das entidades. `CollisionSystem` detecta o início de contatos. Disparos e atropelamentos passam pela mesma recompensa de onda, com proteção contra duplicatas.
4. Ao final de cada onda par surge um `Pickup`. O estágio seguinte só libera novos ursos após o aviso. Depois da décima onda, `Boss` assume os ataques. O retorno do rei pela borda direita zera a duração da varredura para impedir colisões durante o reposicionamento.
5. A derrota congela o resultado de imediato. A vitória inclui 1,65 s de fuga antes do placar. O bônus entra uma vez. `StorageManager` só substitui o melhor resultado por um valor maior.

O Canvas emite os seguintes eventos com dados em `event.detail`.

| Evento | Quando | Dados |
| --- | --- | --- |
| `wavescomplete` | Início da luta final | `wave`, `kills` da última onda, `score`, `rampagePoints` |
| `playerdeath` | Fim da última vida | `score`, `wave`, `totalKills`, `highestMultiplier` |
| `victory` | Fim da fuga | Mesmo resumo, mais `won` e `bonus`, já incluído no placar |

## Renderização e som

O Canvas de jogo tem 1920 × 1080 pixels lógicos. Em `css/television.css`, a tela de 16:9 usa o menor limite entre o espaço horizontal disponível, o espaço vertical convertido em largura e 1536 px. O Canvas e a interface compartilham esse retângulo. A moldura e os alto-falantes ficam fora dele.

No menu, a janela de 1536 × 864 começa 44 pixels abaixo do topo da imagem de título. Uma camada transparente de 768 × 432 em `TitleEffects` desenha as animações a 24 quadros por segundo no loop existente. A camada para nas instruções e sai de cena durante o jogo. A nitidez adicional se aplica à ilustração acima de 640 px de largura.

A área de movimento vai de X 0 a 1920 e Y 486 a 1080. O cenário combina prédios, neve distante, estrada e iluminação de `NightRide`. Os avisos do chefe aparecem no asfalto. A profundidade dos atores segue a base dos sprites. Projéteis, efeitos, neve próxima e avisos de onda completam o quadro.

`HUD` mantém a moldura e os retratos originais no DOM. A barra de objetivo passa de eliminações para vida do chefe. A interface continua ativa enquanto o Canvas conserva o quadro pausado. `AudioManager` usa o relógio de um AudioContext e agenda notas com 120 ms de antecedência. O arranjo muda entre título, estrada e chefe. O jogo pode rodar sem Web Audio.

## Onde ajustar

| Arquivo em `src/` | Parâmetros |
| --- | --- |
| `config/gameConfig.js` | Resolução, vidas, proteção, piscar, `debug` e `waveDebug` |
| `config/environmentConfig.js` | Limites, parallax, neve, pesos e antirrepetição da estrada |
| `config/playerConfig.js` | Camadas, direções, velocidade e animação das rodas |
| `config/combatConfig.js` | Cadência, dano, animação e trajetória |
| `config/enemyConfig.js` | Atributos, imagens e grupos de um a três ursos |
| `config/waveConfig.js` | Metas, intervalos, pesos e progressão da pista |
| `config/rampageConfig.js` | Retratos, limiares, bônus e penalidades |
| `systems/Turbo.js` | Duração e recarga |
| `entities/Boss.js` | Padrões, duração, vida e arte do Rei Retalho |
| `core/AudioManager.js` | Melodia, timbres, ritmo e efeitos |

Os JSONs em `data/` são reservas históricas. O jogo usa os módulos acima diretamente.
