/** Continuous Y placement and periodic attempts, with injectable randomness for tests. */
export class SpawnSystem {
  constructor(config, bounds, player, combatConfig, random = Math.random) {
    this.random = random;
    this.groupDelay = config.spawnGroupDelay;
    this.followUps = [];
    const { hitbox, visual } = player;
    // Neutral muzzle positions reachable by the existing player movement.
    const muzzleY = combatConfig.spawn.offsetY * visual.height;
    const minShot = bounds.top - hitbox.offsetY + muzzleY;
    const maxShot = bounds.bottom - hitbox.height - hitbox.offsetY + muzzleY;
    const target = config.hitbox;
    this.minY = Math.max(bounds.top + config.verticalMargin, minShot - target.offsetY - target.height);
    this.maxY = Math.min(bounds.bottom - config.verticalMargin - config.visual.height, maxShot - target.offsetY);
    if (this.minY > this.maxY) throw new Error("No reachable enemy spawn region inside road bounds.");
  }
  reset(interval) {
    if (!(interval > 0)) throw new Error("Enemy spawn interval must be positive.");
    this.interval = interval;
    this.remaining = interval;
    this.cancelFollowUps();
  }
  cancelFollowUps() { this.followUps.length = 0; }
  positionY() { return this.minY + this.random() * (this.maxY - this.minY); }
  update(dt, spawnEnemy, getGroupSize) {
    this.remaining -= dt;
    for (let i = 0; i < this.followUps.length; i++) this.followUps[i] -= dt;
    while (true) {
      const nextFollowUp = this.followUps[0] ?? Infinity;
      if (Math.min(this.remaining, nextFollowUp) > 1e-10) return;
      // Keep scheduled arrivals in chronological order even when a frame crosses several times.
      if (nextFollowUp <= this.remaining) {
        this.followUps.shift();
        spawnEnemy(Math.max(0, -nextFollowUp));
        continue;
      }
      const start = this.remaining;
      this.remaining += this.interval;
      const size = getGroupSize(this.followUps.length);
      if (size === 0) continue;

      spawnEnemy(Math.max(0, -start));
      const { min, max } = this.groupDelay;
      let arrival = start;
      for (let i = 1; i < size; i++) {
        arrival += min + this.random() * (max - min);
        this.followUps.push(arrival);
      }
      if (size > 1) this.followUps.sort((a, b) => a - b);
    }
  }
}
