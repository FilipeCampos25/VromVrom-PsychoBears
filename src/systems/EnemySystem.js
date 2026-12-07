import { Enemy } from "../entities/Enemy.js";
import { SpawnSystem } from "./SpawnSystem.js";
import { enemyConfig } from "../config/enemyConfig.js";

export class EnemySystem {
  constructor(assets, bounds, player, combatConfig, waves, viewport, config = enemyConfig, random = Math.random) {
    Object.assign(this, { config, waves, viewport, random });
    this.frames = config.frames.map((entries) => entries.map(({ id }) => assets.getImage(id)));
    this.spawn = new SpawnSystem(config, bounds, player, combatConfig, random);
    this.enemies = []; this.nextId = 1;
  }
  create(age = 0) {
    if (this.enemies.length >= this.config.maxActiveEnemies) return;
    const wave = this.waves.currentWave;
    const enemy = new Enemy(this.nextId++, this.viewport.width + this.config.spawnMargin,
      this.spawn.positionY(), wave, this.frames[wave - 1], this.config, this.random());
    enemy.update(age);
    enemy.stepDuration = age;
    this.enemies.push(enemy);
    return enemy;
  }
  update(dt) {
    for (const enemy of this.enemies) { enemy.update(dt); enemy.stepDuration = dt; }
    this.spawn.update(dt, (age) => this.create(age));
  }
  cleanup() {
    this.enemies = this.enemies.filter((enemy) => {
      if (enemy.x + enemy.visual.width < 0) enemy.active = false;
      return enemy.active;
    });
  }
}
