import { Bullet } from "../entities/Bullet.js";
import { combatConfig } from "../config/combatConfig.js";

/** Owns firing and impacts; character animation uses an independent clock. */
export class CombatSystem {
  constructor(player, config = combatConfig, rampage = null) {
    if (!(config.shooting.interval > 0) || !(config.animation.alternateFrameDuration > 0)) {
      throw new Error("Combat intervals must be positive seconds.");
    }
    this.player = player; this.config = config; this.bullets = [];
    this.rampage = rampage;
    this.elapsed = Infinity; this.untilNext = 0; this.held = false;
    this.stopped = false;
    player.jesterState = config.animation.idleFrame; player.shootingState = "idle";
  }
  getSpawnPoint() {
    const offset = this.config.spawn.directionalOffsets?.[this.player.visualDirection];
    return this.player.localToScreen(this.config.spawn.offsetX + (offset?.x ?? 0),
      this.config.spawn.offsetY + (offset?.y ?? 0));
  }
  spawn(age = 0) {
    if (this.stopped) return;
    const { x, y } = this.getSpawnPoint();
    const damage = this.config.bulletDamage + (this.rampage?.level.bonusDamage ?? 0);
    const bullet = new Bullet(x, y, this.config.bullet, damage);
    bullet.update(age);
    this.bullets.push(bullet);
    this.onShot?.();
  }
  update(deltaTime, input, width, height, enemies = [], waves = null) {
    if (this.stopped) return;
    for (const bullet of this.bullets) bullet.update(deltaTime);
    if (this.clearVersion !== input.clearVersion) {
      this.elapsed = Infinity; this.held = false;
      this.clearVersion = input.clearVersion;
    }
    const held = input.isDown("shoot");
    const { interval, rampageInterval } = this.config.shooting;
    const cadence = this.rampage?.level.multiplier === 5 && rampageInterval > 0 ? rampageInterval : interval;
    if (input.wasPressed("shoot")) {
      // Do not consume this frame's delta: even a down/up between frames is visible.
      this.elapsed = 0; this.untilNext = cadence;
      this.spawn();
    } else {
      this.elapsed += deltaTime;
      if (held && this.held) {
        this.untilNext -= deltaTime;
        while (this.untilNext <= 1e-10) {
          this.spawn(Math.max(0, -this.untilNext));
          this.untilNext += cadence;
        }
      }
    }
    this.held = held;
    this.player.animationSystem.updateShooting(this.player, this.elapsed, held, this.config.animation);
    this.resolveHits(enemies, waves, width);
    // Compact in place, keeping collections bounded without a new array each frame.
    let count = 0;
    for (const bullet of this.bullets) if (bullet.isActive(width, height)) this.bullets[count++] = bullet;
    this.bullets.length = count;
  }
  resolveHits(enemies, waves, width) {
    if (this.stopped) return;
    for (const bullet of this.bullets) {
      if (!bullet.active) continue;
      let first = null, firstTime = Infinity;
      for (const enemy of enemies) {
        if (!enemy.active) continue;
        const box = enemy.hitbox, half = bullet.config.thickness / 2;
        if (bullet.y + half < box.y || bullet.y - half > box.bottom) continue;
        // Sweep in relative space over only the time both entities existed.
        const duration = Math.min(bullet.stepDuration, enemy.stepDuration);
        const bulletStart = bullet.x - bullet.config.speed * duration;
        const enemyStart = box.x + enemy.speed * duration;
        const relative = bulletStart - enemyStart;
        const speed = bullet.config.speed + enemy.speed;
        const entry = Math.max(0, (-bullet.config.length - relative) / speed);
        const leave = (box.width - relative) / speed;
        const ageAtStart = bullet.age - duration;
        if (entry > leave || entry > duration + 1e-10 ||
            ageAtStart + entry >= bullet.config.maxLifetime ||
            bulletStart + bullet.config.speed * entry >= width) continue;
        const time = entry - duration;
        if (time < firstTime) { first = enemy; firstTime = time; }
      }
      if (first) {
        bullet.active = false;
        const killed = first.takeDamage(bullet.damage ?? this.config.bulletDamage);
        if (killed) waves?.recordKill(first);
        this.onImpact?.(first, killed, bullet.y);
      }
    }
  }
  stop() {
    this.stopped = true;
    this.held = false;
  }

  render(renderer) { for (const bullet of this.bullets) bullet.render(renderer); }
}
