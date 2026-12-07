/** Continuous Y placement and periodic attempts, with injectable randomness for tests. */
export class SpawnSystem {
  constructor(config, bounds, player, combatConfig, random = Math.random) {
    this.config = config; this.random = random;
    const { hitbox, visual } = player;
    // Neutral muzzle positions reachable by the existing player movement.
    const muzzleY = combatConfig.spawn.offsetY * visual.height;
    const minShot = bounds.top - hitbox.offsetY + muzzleY;
    const maxShot = bounds.bottom - hitbox.height - hitbox.offsetY + muzzleY;
    const target = config.hitbox;
    this.minY = Math.max(bounds.top + config.verticalMargin, minShot - target.offsetY - target.height);
    this.maxY = Math.min(bounds.bottom - config.verticalMargin - config.visual.height, maxShot - target.offsetY);
    if (this.minY > this.maxY) throw new Error("No reachable enemy spawn region inside road bounds.");
    if (!(config.spawnIntervalMin > 0) || config.spawnIntervalMax < config.spawnIntervalMin) throw new Error("Invalid enemy spawn intervals.");
    this.remaining = this.interval();
  }
  interval() { return this.config.spawnIntervalMin + this.random() * (this.config.spawnIntervalMax - this.config.spawnIntervalMin); }
  positionY() { return this.minY + this.random() * (this.maxY - this.minY); }
  update(dt, spawn) {
    this.remaining -= dt;
    while (this.remaining <= 1e-10) {
      spawn(Math.max(0, -this.remaining));
      this.remaining += this.interval();
    }
  }
}
