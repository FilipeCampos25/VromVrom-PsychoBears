import { Bullet } from "../entities/Bullet.js";
import { combatConfig } from "../config/combatConfig.js";

/** Firing cadence only; character animation uses an independent clock. */
export class CombatSystem {
  constructor(player, config = combatConfig) {
    if (!(config.shooting.interval > 0) || !(config.animation.alternateFrameDuration > 0)) {
      throw new Error("Combat intervals must be positive seconds.");
    }
    this.player = player; this.config = config; this.bullets = [];
    this.elapsed = Infinity; this.untilNext = 0; this.held = false;
    player.jesterState = config.animation.idleFrame; player.shootingState = "idle";
  }
  getSpawnPoint() {
    const offset = this.config.spawn.directionalOffsets?.[this.player.visualDirection];
    return this.player.localToScreen(this.config.spawn.offsetX + (offset?.x ?? 0),
      this.config.spawn.offsetY + (offset?.y ?? 0));
  }
  spawn(age = 0) {
    const { x, y } = this.getSpawnPoint();
    const bullet = new Bullet(x, y, this.config.bullet);
    bullet.update(age);
    this.bullets.push(bullet);
  }
  update(deltaTime, input, width, height) {
    for (const bullet of this.bullets) bullet.update(deltaTime);
    if (this.clearVersion !== input.clearVersion) {
      this.elapsed = Infinity; this.held = false;
      this.clearVersion = input.clearVersion;
    }
    const held = input.isDown("shoot");
    if (input.wasPressed("shoot")) {
      // Do not consume this frame's delta: even a down/up between frames is visible.
      this.elapsed = 0; this.untilNext = this.config.shooting.interval;
      this.spawn();
    } else {
      this.elapsed += deltaTime;
      if (held && this.held) {
        this.untilNext -= deltaTime;
        while (this.untilNext <= 1e-10) {
          this.spawn(Math.max(0, -this.untilNext));
          this.untilNext += this.config.shooting.interval;
        }
      }
    }
    this.held = held;
    this.player.animationSystem.updateShooting(this.player, this.elapsed, held, this.config.animation);
    // Compact in place, keeping collections bounded without a new array each frame.
    let count = 0;
    for (const bullet of this.bullets) if (bullet.isActive(width, height)) this.bullets[count++] = bullet;
    this.bullets.length = count;
  }
  render(renderer) { for (const bullet of this.bullets) bullet.render(renderer); }
}
