import { Transform } from "../components/Transform.js";
import { Hitbox } from "../components/Hitbox.js";
import { Animator } from "../components/Animator.js";
import { AnimationSystem } from "../systems/AnimationSystem.js";
import { playerConfig } from "../config/playerConfig.js";

/** One physical entity; car and rider share the complete destination rectangle. */
export class PlayerCar {
  constructor(assets, bounds, config = playerConfig) {
    this.config = config;
    this.bounds = bounds;
    this.transform = new Transform(config.initialPosition);
    this.visual = config.visual;
    this.hitbox = new Hitbox(this.transform, config.hitbox);
    this.width = this.hitbox.width;
    this.height = this.hitbox.height;
    this.speedX = config.speedX;
    this.speedY = config.speedY;
    this.velocity = { x: 0, y: 0 };
    const loadFrames = (entries) => [...entries].sort((a, b) => a.number - b.number).map(({ id }) => {
      const image = assets.getImage(id);
      if (image.naturalWidth !== config.sourceSize.width || image.naturalHeight !== config.sourceSize.height) {
        throw new Error(`Unexpected player sprite dimensions: ${id}; expected ${config.sourceSize.width}x${config.sourceSize.height}.`);
      }
      return image;
    });
    this.layers = { car: loadFrames(config.carFrames), jester: loadFrames(config.jesterFrames) };
    this.animator = new Animator(this.layers.car, config.animation);
    this.animationSystem = new AnimationSystem();
    this.jesterState = config.jesterStates.idle;
    this.hitbox.constrain(bounds);
  }
  get x() { return this.transform.x; }
  get y() { return this.transform.y; }
  localToScreen(offsetX, offsetY) {
    return { x: this.x + offsetX * this.visual.width, y: this.y + offsetY * this.visual.height };
  }
  update(deltaTime, input) {
    this.animationSystem.update(this.animator, deltaTime * (this.config.animation.speedMultiplier ?? 1));
    const dx = Number(input.isDown("moveRight")) - Number(input.isDown("moveLeft"));
    const dy = Number(input.isDown("moveDown")) - Number(input.isDown("moveUp"));
    const length = Math.hypot(dx, dy) || 1;
    const oldX = this.x, oldY = this.y;
    this.transform.x += dx / length * this.speedX * deltaTime;
    this.transform.y += dy / length * this.speedY * deltaTime;
    this.hitbox.constrain(this.bounds);
    this.velocity.x = deltaTime > 0 ? (this.x - oldX) / deltaTime : 0;
    this.velocity.y = deltaTime > 0 ? (this.y - oldY) / deltaTime : 0;
  }
  render(renderer) {
    const { x, y } = this.transform;
    const { width, height } = this.visual;
    renderer.drawImage(this.animator.currentFrame, x, y, width, height);
    renderer.drawImage(this.layers.jester[this.jesterState], x, y, width, height);
  }
}
