# Etapa 05.2 — Frequência dinâmica das rodas

Implementação em `src/entities/PlayerCar.js`: o deslocamento horizontal depois da restrição pela hitbox define o alvo. Movimento positivo acelera, negativo desacelera, e deslocamento zero recupera o cruzeiro, inclusive com tecla pressionada contra os limites. Entradas opostas se cancelam. A perspectiva continua dependendo somente do deslocamento vertical.

`currentWheelFPS` e `targetWheelFPS` são independentes. A frequência segue uma curva exponencial em segundos. O avanço dos quadros integra exatamente essa curva no intervalo, evitando diferenças de fase por discretização entre 30, 60 e 144 FPS para os mesmos intervalos de movimento. Eventos de entrada e chegada aos limites continuam sujeitos ao instante de atualização do jogo.

O único relógio continua sendo `animator.elapsed`: multiplicado por `baseFPS`, representa a fase fracionária das rodas. `AnimationSystem` mantém o módulo pela duração do ciclo. A sequência permanece 1.png → 2.png → 3.png, sem inversão ou reinício ao mudar velocidade, perspectiva ou disparos. Não foram alterados Animator, AnimationSystem, controles, física, cenário, sprites ou combate.

## Inspeção dos módulos

- Movimento, restrição aos limites e seleção de perspectiva: `src/entities/PlayerCar.js`, com `src/components/Hitbox.js`.
- Controles: `src/core/InputManager.js` e `src/config/keybindings.js`.
- Relógio e seleção de quadros: `src/components/Animator.js` e `src/systems/AnimationSystem.js`.
- Configuração: `src/config/playerConfig.js`.
- Debug: `src/utils/debug.js`; mantém as informações anteriores e acrescenta frequência atual/alvo, multiplicador atual, índice base zero, estado e deslocamento horizontal por atualização.

## Parâmetros

Todos em `src/config/playerConfig.js`, dentro de `wheelAnimation`, substituindo a antiga configuração fixa `animation`.

| Linha | Parâmetro | Valor | Finalidade |
| --- | --- | --- | --- |
| 39 | baseFPS | 30 FPS | Frequência de cruzeiro |
| 40 | frameCount | 3, via frameNumbers.length | Quantidade de quadros, validada contra os sprites |
| 41 | accelerationMultiplier | 1.5 | Alvo ao avançar: 45 FPS |
| 42 | decelerationMultiplier | 0.5 | Alvo ao recuar: 15 FPS |
| 43 | accelerationResponse | 4.5 s⁻¹ | Suavidade durante movimento positivo |
| 44 | decelerationResponse | 4.5 s⁻¹ | Suavidade durante movimento negativo |
| 45 | recoveryResponse | 4.5 s⁻¹ | Retorno suave ao cruzeiro |
| 46 | minFPS | 15 FPS | Limite inferior |
| 47 | maxFPS | 45 FPS | Limite superior |

Respostas maiores aproximam a frequência do alvo mais rapidamente. Use frequências positivas, minFPS ≤ baseFPS ≤ maxFPS e respostas não negativas (zero mantém a frequência atual). Os alvos calculados pelos multiplicadores são limitados a minFPS/maxFPS. A quantidade de quadros deve corresponder ao manifest.

## Resultados reais

Validação em 5 de dezembro de 2026:

- `node --test tests/core.test.mjs tests/environment.test.mjs tests/player.test.mjs tests/combat.test.mjs`: 39 testes passaram, zero falhas.
- Cobertura específica: aceleração/desaceleração gradual e convergência, recuperação nos dois sentidos, inversões rápidas, diagonais, ambos os limites horizontais, cancelamento de entradas, fase e frequência equivalentes em 30/60/144 FPS, sequência sem inversão, continuidade em mudanças de perspectiva e disparos, limites e respostas configuráveis, delta zero.
- `node tests/run-browser.mjs`: 69 verificações passaram em cada janela Chrome headless (1280 × 800, 390 × 844, 900 × 320), sem erros de console/HTTP e com 21 imagens por inicialização. Inclui A/D e setas, recuperação no limite e campos do debug.
- Bootstrap validado em `/` e `/VromVrom-PsychoBears`, incluindo animação, redimensionamento, centralização e ausência de novas requisições de imagens. Cenário de estrada ausente exibiu o erro esperado.
- A primeira execução do navegador encontrou a contagem antiga de 22 linhas do debug. O teste foi atualizado para 23 e verifica também os novos campos; a execução completa seguinte passou.
- `git diff --check`: sem erros de whitespace.

Validação automatizada; a percepção subjetiva da suavidade não foi avaliada em sessão manual de jogo. Nenhuma dependência adicionada, commit ou push realizado.
