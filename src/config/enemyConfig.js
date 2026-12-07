const frames = Object.freeze([1, 2, 3].map((wave) => Object.freeze([1, 2].map((frame) =>
  Object.freeze({ id: `enemy-${wave}-${frame}`, src: `./assets/sprites/enemies/wave${wave}/${frame}.png` })))));

/** Etapa 06: pixels lógicos, segundos e HP; atributos iguais nas três ondas. */
export const enemyConfig = Object.freeze({
  maxHP: 250, // HP iniciais e máximos.
  scoreReward: 100, // Pontos por eliminação, nunca por fuga ou impacto.
  movementSpeed: 900, // px/s para a esquerda; referência: estrada a 750 px/s.
  visual: Object.freeze({ width: 165, height: 165 }), // px; proporção original.
  hitbox: Object.freeze({ offsetX: 40, offsetY: 12, width: 90, height: 148 }), // px; somente impactos.
  spawnMargin: 50, // px além da borda direita do viewport.
  verticalMargin: 24, // px internos aos limites da estrada (evita a calçada superior).
  spawnIntervalMin: 1.0, // s; menor intervalo sorteado.
  spawnIntervalMax: 2.5, // s; maior intervalo sorteado.
  maxActiveEnemies: 15, // Entidades simultâneas; tentativa cheia é descartada.
  animationFPS: 4, // Quadros/s; fase inicial aleatória por entidade.
  frames, // Dois identificadores/caminhos por onda, na ordem 1 -> 2.
  assets: Object.freeze(frames.flat()), // Manifest pré-carregado pelo AssetManager.
});

export const waveConfig = Object.freeze({
  scorePerWave: 2500, // Pontos por avanço: 2500 e 5000.
  maxWave: 3, // Última onda, mantida indefinidamente.
});
