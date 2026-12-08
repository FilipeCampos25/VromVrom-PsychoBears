const frames = [1, 2, 3].map((tier) => Object.freeze([1, 2].map((frame) =>
  Object.freeze({ id: `enemy-${tier}-${frame}`, src: `./assets/sprites/enemies/wave${tier}/${frame}.png` }))));

export const enemyTiers = Object.freeze({
  1: Object.freeze({ maxHP: 250, speedMultiplier: 1, baseScore: 100, rampagePoints: 25,
    visual: Object.freeze({ frames: frames[0], filter: "none" }) }),
  2: Object.freeze({ maxHP: 350, speedMultiplier: 1.15, baseScore: 200, rampagePoints: 35,
    visual: Object.freeze({ frames: frames[1], filter: "none" }) }),
  3: Object.freeze({ maxHP: 500, speedMultiplier: 1.30, baseScore: 300, rampagePoints: 50,
    visual: Object.freeze({ frames: frames[2], filter: "none" }) }),
});

export const enemyConfig = Object.freeze({
  movementSpeed: 900, // Tier 1, em px/s para a esquerda.
  visual: Object.freeze({ width: 165, height: 165 }),
  hitbox: Object.freeze({ offsetX: 40, offsetY: 12, width: 90, height: 148 }),
  spawnMargin: 50,
  verticalMargin: 24,
  maxActiveEnemies: 15,
  spawnGroupWeights: Object.freeze([75, 20, 5]), // Pesos para 1, 2 ou 3 Bears por tentativa.
  spawnGroupDelay: Object.freeze({ min: 0.15, max: 0.35 }), // s entre chegadas na mesma rajada.
  animationFPS: 4,
  assets: Object.freeze(Object.values(enemyTiers).flatMap(({ visual }) => visual.frames)),
});
