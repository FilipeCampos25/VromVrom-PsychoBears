# Vrom Vrom • Psycho Bears

A Boba da Corte tem três vidas, um carro e uma avenida tomada por ursos de pelúcia. Atravesse dez ondas, derrube o Rei Retalho e escape antes do amanhecer.

A campanha é um arcade de pontuação. Uma corrida bem-sucedida leva cerca de três minutos nas simulações de teste. O tempo real depende da sua mira, das esquivas e das rajadas de inimigos.

## Jogar localmente

Na raiz do projeto, inicie um servidor HTTP estático.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Abra [o jogo local](http://127.0.0.1:8000/) e pressione **Enter** ou toque na imagem. Use **Como jogar** para consultar o guia. Os módulos JavaScript precisam de HTTP. Abrir o HTML diretamente pelo gerenciador de arquivos pode bloquear o carregamento.

| Ação | Teclado | Mouse ou tela sensível ao toque |
| --- | --- | --- |
| Dirigir | WASD ou setas | Arraste em qualquer ponto da pista |
| Atirar | Segure Espaço | Mantenha o toque ou o botão esquerdo |
| Turbo | Shift | Botão azul, inclusive com um segundo dedo |
| Pausar e continuar | Esc | Botão de pausa e Continuar |
| Ligar ou desligar o som | M | Botão de som no título ou na pausa |

No celular, prefira a tela horizontal. Ao perder o foco, a corrida pausa. Você decide quando voltar. A música começa após uma interação com a página, conforme a política de áudio do navegador.

## Como sobreviver à avenida

- **Ganhe espaço.** Recuar para a esquerda dá mais tempo para alinhar a janela do carro com os ursos. O contador superior mostra quantas eliminações faltam para terminar a onda, no formato obtidas/meta. Ursos que escapam não pontuam.
- **Use o turbo no último instante.** Durante 0,58 s, o carro ganha velocidade, atravessa perigos e derruba os ursos que atingir. O turbo volta em 4,5 s. Contra o rei, uma colisão turbinada tira parte da vida dele.
- **Proteja a Rampage.** Cada urso vale 100, 200 ou 300 pontos e rende 25, 35 ou 50 de Rampage. A pontuação usa o multiplicador vigente antes da eliminação. A cada 110 de Rampage, o multiplicador sobe até 5×. O carro ganha velocidade e dano, e no nível máximo também dispara mais rápido.
- **Olhe a pista entre as ondas pares.** O coração restaura uma vida ou vale 750 pontos se as três estiverem cheias. Cada colisão vulnerável custa uma vida e 75 de Rampage. Após o dano você tem 1,5 s de proteção.
- **Leia as faixas vermelhas.** O rei alterna investidas e botões de costura. Quando ele perde metade da vida, o aviso encurta e vêm dois botões. A fuga vale 5.000 pontos mais 1.000 por vida restante.

O recorde e a opção de som ficam no navegador, na chave `vromvrom.psychoBears.v1`. Se o armazenamento for bloqueado, esses dados duram até recarregar a página.

## Distribuição estática

GitHub Pages pode servir a raiz do projeto ou uma subpasta. Para distribuir apenas o jogo, mantenha `index.html`, `src/`, `css/` e `assets/` juntos, com a capitalização original. O jogo funciona com caminhos relativos, sem instalação, build, CDN ou servidor de aplicação.

O menu anima a roda, a neve, as faíscas e os reflexos sobre o [PNG original](assets/sprites/environment/menu_start/Menu.png). A opção de reduzir movimento do sistema desativa esses efeitos. A moldura de TV ocupa o espaço restante em volta da tela 16:9. O limite de exibição é 1536 × 864 pixels CSS, correspondente à largura da arte de título. O Canvas do jogo continua em 1920 × 1080.

A coroa e a capa do chefe, a luz da cidade, os corações e os efeitos são desenhados em tempo de execução. Os PNGs fornecidos permanecem intactos. Para uma futura edição de imagem, preserve primeiro uma cópia em `originais/<caminho original>` sem sobrescrever backups existentes.

A trilha e os efeitos originais usam [Web Audio](src/core/AudioManager.js). A fonte local Pixelify Sans inclui a [licença SIL Open Font License 1.1](assets/fonts/OFL.txt).

## Validação

Use Node.js 22.7 ou superior e Chrome ou Chromium. O teste de navegador usa o caminho padrão do Chrome para Windows. Em outros ambientes, configure `CHROME_PATH` com o caminho do executável.

```sh
node --test tests/*.test.mjs
node tests/run-browser.mjs
```

O segundo comando cria um servidor temporário e um perfil isolado do Chrome. Ele testa a raiz e o prefixo `/VromVrom-PsychoBears/`, mede o sinal de áudio, simula teclado e multitoque e salva capturas em `.tmp/`. O teste de imagem ausente provoca um erro HTTP intencional. O piloto de [tests/drive.mjs](tests/drive.mjs) usa os mesmos comandos do jogador e uma sequência de inimigos reproduzível.

Veja [a arquitetura](docs/architecture.md) para localizar os parâmetros e os eventos. Os [relatórios das primeiras etapas](docs/roadmap.md) registram versões anteriores.
