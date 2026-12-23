import { Transform } from "../components/Transform.js";
import { Hitbox } from "../components/Hitbox.js";
import { Animator } from "../components/Animator.js";
import { AnimationSystem } from "../systems/AnimationSystem.js";
import { enemyTiers } from "../config/enemyConfig.js";

/** Owns enemy movement and HP. Contact effects are handled by the collision system. */
export class Enemy {
  constructor(id, x, y, wave, frames, config, phase = 0) {
    const tier = config.tier ?? 1;
    const maxHP = config.maxHP ?? enemyTiers[tier].maxHP;
    Object.assign(this, { id, wave, config, tier, active: true, maxHP,
      hp: maxHP, speed: config.movementSpeed, visual: config.visual,
      baseScore: config.baseScore ?? config.scoreReward ?? enemyTiers[tier].baseScore });
    this.transform = new Transform({ x, y });
    this.previousX = x;
    this.hitbox = new Hitbox(this.transform, config.hitbox);
    this.animator = new Animator(frames, { fps: config.animationFPS });
    this.animationSystem = new AnimationSystem();
    this.animationSystem.update(this.animator, phase * this.animator.cycleDuration);
  }
  get x() { return this.transform.x; }
  get y() { return this.transform.y; }
  update(dt) {
    this.previousX = this.x;
    this.transform.x -= this.speed * dt;
    this.animationSystem.update(this.animator, dt);
  }
  takeDamage(damage) {
    if (!this.active) return false;
    this.hp = Math.max(0, this.hp - damage);
    if (this.hp > 0) return false;
    this.active = false;
    return true;
  }
  render(renderer) {
    if (!this.active) return;
    if (this.hp < this.maxHP) {
      renderer.fillRect(this.x + 32, this.y - 15, 100, 13, "#190f1d");
      renderer.fillRect(this.x + 35, this.y - 12, 94 * this.hp / this.maxHP, 7, "#ffce4e");
    }
    renderer.drawImage(this.animator.currentFrame, this.x, this.y,
      this.visual.width, this.visual.height, this.config.filter);
  }
}
