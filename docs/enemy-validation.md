# Etapa 06 ? entrega e valida??o

Implementa??o restrita a inimigos, impactos, pontua??o e ondas. Altera??es locais anteriores da estrada, ambiente e respectivos testes foram preservadas. Nenhum sprite original foi editado; sem bibliotecas, commits ou pushes.

## Funcionamento

EnemySystem pr?-resolve os seis frames do AssetManager. SpawnSystem sorteia um intervalo uniforme entre 1 e 2,5 segundos, inclusive antes do primeiro inimigo, e uma posi??o Y cont?nua. O X inicial ? largura do viewport + 50 (1970 na resolu??o atual). A regi?o Y considera o ret?ngulo visual completo, margem de 24 px dentro dos limites reais da estrada e interse??o da hitbox com o alcance vertical do cano em neutral. Atualmente a origem visual varia de 510 a 891 px. N?o h? faixas discretas. No limite de 15 ativos, a tentativa ? descartada e um novo intervalo ? sorteado; n?o h? fila acumulada.

Cada inimigo mant?m Y, move-se para a esquerda a 900 px/s e alterna os dois frames a 4 FPS com fase inicial aleat?ria. Esse valor de movimento ? uma refer?ncia independente da estrada atual de 750 px/s. Fugas s?o removidas depois da resolu??o de impactos, sem recompensa ou penalidade.

O proj?til ? varrido contra a hitbox em coordenadas relativas, considerando o deslocamento de ambos, comprimento/espessura da bala, vida ?til e apenas o per?odo em que ambos existiram. O primeiro alvo recebe 50 HP de dano e consome o proj?til. A resolu??o precede a remo??o dos proj?teis que cruzaram a borda. Cinco impactos eliminam 250 HP; a transi??o ativo ? inativo concede 100 pontos uma ?nica vez. N?o existem colis?o f?sica ou vida/dano do jogador.

WaveSystem come?a com zero pontos/abates e onda 1. Aos 2500 pontos passa ? onda 2 e aos 5000 ? onda 3, mantida indefinidamente. Apenas novos inimigos recebem o novo par de sprites; HP, fase, velocidade e imagens dos existentes permanecem. PlayScene.restart() limpa entrada e recria ambiente, jogador, inimigos, proj?teis, rel?gios e progress?o. N?o foi criado menu ou atalho de rein?cio.

Renderiza??o: ambiente traseiro ? jogador/inimigos por base Y ? proj?teis ? neve pr?xima ? HUD provis?rio ? debug. Debug inclui contagem, HP, hitbox, velocidade, frame, origem, onda atual, pontos, abates e tempo at? o spawn. HUD continua vis?vel sem debug.

## Arquivos desta etapa

Criados: `src/config/enemyConfig.js`, `src/systems/EnemySystem.js`, `src/systems/WaveSystem.js`, `tests/enemy.test.mjs` e este relat?rio.

Modificados: `src/config/combatConfig.js`, `src/core/Game.js`, `src/entities/Bullet.js`, `src/entities/Enemy.js`, `src/scenes/PlayScene.js`, `src/systems/CombatSystem.js`, `src/systems/SpawnSystem.js`, `src/utils/debug.js`, `tests/browser.js`, `tests/run-browser.mjs`, `README.md`, `docs/architecture.md` e `docs/roadmap.md`.

## Assets pr?-carregados

- `assets/sprites/enemies/wave1/1.png`
- `assets/sprites/enemies/wave1/2.png`
- `assets/sprites/enemies/wave2/1.png`
- `assets/sprites/enemies/wave2/2.png`
- `assets/sprites/enemies/wave3/1.png`
- `assets/sprites/enemies/wave3/2.png`

Todos s?o 165 ? 165 px. A capitaliza??o real ? `enemies/wave1`, n?o `Inimigos/Wave1`. O Boot carrega agora 29 imagens (5 ambiente + 18 jogador + 6 inimigos). Nenhum Image ? criado no loop.

## Configura??es

Linhas referentes ? entrega; dist?ncias em pixels l?gicos, n?o pixels CSS.

| Caminho exato | Linha | Valor | Unidade | Finalidade |
| --- | ---: | --- | --- | --- |
| src/config/enemyConfig.js | 6 | 250 | HP | Vida inicial e m?xima |
| src/config/combatConfig.js | 3 | 50 | HP/impacto | Dano do proj?til |
| src/config/enemyConfig.js | 7 | 100 | pontos | Recompensa por elimina??o |
| src/config/enemyConfig.js | 8 | 900 | px/s | Velocidade para a esquerda |
| src/config/enemyConfig.js | 9 | 165 ? 165 | px | Dimens?es visuais |
| src/config/enemyConfig.js | 10 | 90 ? 148; offsets 40,12 | px | Ret?ngulo exclusivo de impactos |
| src/config/enemyConfig.js | 13?14 | 1?2,5 | s | Intervalo aleat?rio de surgimento |
| src/config/enemyConfig.js | 11 | 50 | px | Margem al?m da borda direita |
| src/config/enemyConfig.js | 12 | 24 | px | Margens verticais dentro da estrada |
| src/config/environmentConfig.js | 22 | top=486, bottom=1080 | px | Limites reais usados pelo spawn |
| src/config/enemyConfig.js | 16 | 4 | quadros/s | Frequ?ncia de anima??o |
| src/config/enemyConfig.js | 15 | 15 | inimigos | M?ximo simult?neo |
| src/config/enemyConfig.js | 22 | 2500 | pontos/onda | Avan?os em 2500 e 5000 |
| src/config/enemyConfig.js | 23 | 3 | ondas | Limite permanente de progress?o |
| src/config/enemyConfig.js | 1?2 | wave1/2/3, frames 1/2 | caminhos | Sprites por onda |

## Resultados reais

Em 06/12/2026:

- `node --test tests/*.test.mjs`: **53 passaram, zero falhas** (44 anteriores + 9 novos).
- `node tests/run-browser.mjs`: **188 verifica??es por janela** em 1280 ? 800, 390 ? 844 e 900 ? 320; todas passaram.
- Bootstrap na raiz e em `/VromVrom-PsychoBears/`: anima??o, resize, centragem, resolu??o, caminhos e rede passaram. Exatamente 29 imagens por carga, nenhuma requisi??o nova durante gameplay.
- Nenhum erro de console/HTTP nos cen?rios normais. O cen?rio deliberado de estrada ausente gerou o erro esperado e exibiu o recurso no alerta.
- `git diff --check`: passou; somente avisos Git de normaliza??o futura LF/CRLF em arquivos j? alterados antes desta etapa.
- Inspe??o visual de `.tmp/enemies.png` (seis sprites) e `.tmp/environment.png` (partida com inimigo e HUD).

Cobertura nova: assets, posi??o inicial, distribui??o cont?nua/alcance, m?ximo de ativos, IDs, movimento e spawn/animador equivalentes a 30/60/144 FPS, fases diferentes, cinco impactos, consumo ?nico, alvo mais pr?ximo, Y incorreto, vida ?til, varredura antes da remo??o, nascimento durante frame, fuga, sobreposi??o sem f?sica, limiares 2500/5000/7500+, preserva??o dos existentes, rein?cio e ordem visual. No navegador, frames reais, impactos, recompensa, troca de arte, rein?cio e cache tamb?m s?o exercitados.

## Limita??es

Geometria e velocidades s?o provis?rias; hitbox retangular n?o acompanha o alpha. N?o h? valida??o em Firefox, Safari ou dispositivos f?sicos. A disponibilidade de rein?cio ? program?tica na PlayScene, conforme escopo sem menus. O limite de 15 descarta tentativas enquanto lotado. N?o foram introduzidos IA, ataques, dano ao jogador, efeitos de morte, ?udio, combust?vel ou HUD definitivo.
