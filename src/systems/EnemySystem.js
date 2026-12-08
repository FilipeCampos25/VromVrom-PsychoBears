import { Enemy } from "../entities/Enemy.js";
import { SpawnSystem } from "./SpawnSystem.js";
import { enemyConfig, enemyTiers } from "../config/enemyConfig.js";

export class EnemySystem {
  constructor(assets, bounds, player, combatConfig, waves, viewport, config = enemyConfig, random = Math.random) {
    Object.assign(this, { config, waves, viewport, random });
    this.frames = Object.fromEntries(Object.entries(enemyTiers).map(([tier, { visual }]) =>
      [tier, visual.frames.map(({ id }) => assets.getImage(id))]));
    this.spawn = new SpawnSystem(config, bounds, player, combatConfig, random);
    this.spawn.reset(waves.definition.spawnInterval);
    this.spawnWave = waves.currentWave;
    this.enemies = []; this.nextId = 1;
  }
  pickWeighted(weights) {
    let roll = this.random() * weights.reduce((sum, weight) => sum + weight, 0);
    for (const [index, weight] of weights.entries()) {
      if (roll < weight) return index + 1;
      roll -= weight;
    }
    return weights.findLastIndex((weight) => weight > 0) + 1;
  }
  create(age = 0) {
    if (!this.waves.canSpawn || this.enemies.length >= this.config.maxActiveEnemies) return;
    const { currentWave: wave, definition, log, paceMultiplier } = this.waves;
    const tier = this.pickWeighted(definition.tierWeights);
    const stats = enemyTiers[tier];
    const speedMultiplier = stats.speedMultiplier * definition.speedMultiplier * paceMultiplier;
    const enemy = new Enemy(this.nextId++, this.viewport.width + this.config.spawnMargin,
      this.spawn.positionY(), wave, this.frames[tier], {
        ...this.config, tier, baseScore: stats.baseScore, filter: stats.visual.filter,
        maxHP: stats.maxHP * definition.hpMultiplier,
        movementSpeed: this.config.movementSpeed * speedMultiplier,
      }, this.random());
    enemy.update(age);
    enemy.stepDuration = age;
    this.enemies.push(enemy);
    log?.("enemy-spawned", {
      wave, enemy: enemy.id, tier, hp: enemy.maxHP, baseHP: stats.maxHP, speed: enemy.speed,
      hpMultiplier: definition.hpMultiplier, speedMultiplier, waveSpeedMultiplier: definition.speedMultiplier, paceMultiplier,
    });
    return enemy;
  }
  groupSize(pending) {
    const capacity = this.config.maxActiveEnemies - this.enemies.length - pending;
    return capacity > 0 ? Math.min(this.pickWeighted(this.config.spawnGroupWeights), capacity) : 0;
  }
  update(dt) {
    for (const enemy of this.enemies) { enemy.update(dt); enemy.stepDuration = dt; }
    if (!this.waves.canSpawn) {
      this.spawn.cancelFollowUps();
      return;
    }
    if (this.spawnWave !== this.waves.currentWave) {
      this.spawnWave = this.waves.currentWave;
      this.spawn.reset(this.waves.definition.spawnInterval);
    }
    this.spawn.update(dt, (age) => this.create(age), (pending) => this.groupSize(pending));
  }
  cleanup() {
    this.enemies = this.enemies.filter((enemy) => {
      if (enemy.x + enemy.visual.width < 0) enemy.active = false;
      return enemy.active;
    });
  }
}
