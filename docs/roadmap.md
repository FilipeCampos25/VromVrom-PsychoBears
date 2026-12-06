# Roadmap

As etapas 01 a 05.1 estão concluídas no escopo implementado e testado. Cada avanço posterior depende de autorização.

1. **Estrutura — concluída:** módulos, Canvas, configurações e documentação.
2. **Núcleo — concluído:** ciclo de vida, loop com delta/FPS, teclado, cenas, cache e debug.
3. **Ambiente visual — concluído:** 1920 × 1080, três PNGs, Boot → Play, quatro camadas, scrolling modular, parallax, neve diagonal, multiplicador, reserva para entidades e testes. Resultados e limites em [environment-validation.md](environment-validation.md).
4. **Jogador — concluído:** entidade única, movimento livre normalizado, limites físicos, hitbox, composição carro/personagem, manifest, animação por deltaTime e debug. 24 testes Node e 36 verificações por janela no Chrome. Ver [entrega e limites](player-validation.md).
5. **Disparos e sprites direcionais - concluido:** etapa 05 preservada; etapa 05.1 integra 18 sprites, direcao efetiva compartilhada, neutral em 80 ms e rodas a 30 FPS. [Validacao](directional-validation.md).
6. **Inimigos e combate:** spawn, disparos, colisões, dano e vidas.
7. **Sobrevivência:** combustível, coletas e power-ups.
8. **Progressão:** dificuldade, pontuação, distância e chefes; integrar o multiplicador do ambiente quando autorizado.
9. **Interfaces e preferências:** substituir a entrada direta por menus; HUD, settings, controles, pausa, game over, áudio e persistência. Conectar a opção de neve à futura interface.
10. **Validação e publicação:** dispositivos reais, outros navegadores, acessibilidade e GitHub Pages.

A ordem foi ajustada ao pedido: ambiente antes do jogador. A etapa 04 se limita ao jogador, movimento e composição, sem combate. Assets locais preservados; revisões artísticas dependem de decisão separada. Nenhum commit, push, mudança de branch ou publicação integra esta entrega.
