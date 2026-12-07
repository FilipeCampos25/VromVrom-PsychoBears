import { Transform } from "../components/Transform.js";
import { Hitbox } from "../components/Hitbox.js";
import { Animator } from "../components/Animator.js";
import { AnimationSystem } from "../systems/AnimationSystem.js";

/** Damage target only: never constrains or damages another entity. */
export class Enemy {
  constructor(id, x, y, wave, frames, config, phase = 0) {
    Object.assign(this, { id, wave, config, active: true, maxHP: config.maxHP,
      hp: config.maxHP, speed: config.movementSpeed, visual: config.visual });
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
    if (this.active) renderer.drawImage(this.animator.currentFrame, this.x, this.y, this.visual.width, this.visual.height);
  }
}
