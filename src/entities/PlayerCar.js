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
      if (!image || (image.naturalWidth ?? image.width) !== config.sourceSize.width || (image.naturalHeight ?? image.height) !== config.sourceSize.height) {
        throw new Error(`Unexpected player sprite dimensions: ${id}; expected ${config.sourceSize.width}x${config.sourceSize.height}.`);
      }
      return image;
    });
    const loadDirections = (sets) => Object.fromEntries(["neutral", "up", "down"].map((direction) => {
      if (sets[direction]?.length !== config.framesPerDirection) {
        throw new Error(`Unexpected player frame count: ${direction}`);
      }
      return [direction, loadFrames(sets[direction])];
    }));
    this.layers = { car: loadDirections(config.carFrames), jester: loadDirections(config.jesterFrames) };
    this.visualDirection = "neutral";
    this.verticalDisplacement = 0;
    this.neutralElapsed = 0;
    if (config.wheelAnimation.frameCount !== this.layers.car.neutral.length) {
      throw new Error("Wheel frame count must match directional sprites.");
    }
    this.animator = new Animator(this.layers.car.neutral, { fps: config.wheelAnimation.baseFPS });
    this.currentWheelFPS = Math.min(config.wheelAnimation.maxFPS,
      Math.max(config.wheelAnimation.minFPS, config.wheelAnimation.baseFPS));
    this.targetWheelFPS = this.currentWheelFPS;
    this.wheelState = "cruise";
    this.horizontalDisplacement = 0;
    this.animationSystem = new AnimationSystem();
    this.jesterState = config.jesterStates.idle;
    this.hitbox.constrain(bounds);
  }
  get x() { return this.transform.x; }
  get y() { return this.transform.y; }
  localToScreen(offsetX, offsetY) {
    const offset = this.config.directional.offsets[this.visualDirection];
    return { x: this.x + offset.x + offsetX * this.visual.width,
      y: this.y + offset.y + offsetY * this.visual.height };
  }
  update(deltaTime, input, speedMultiplier = 1) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) throw new Error("Player deltaTime must be finite seconds >= 0.");
    const dx = Number(input.isDown("moveRight")) - Number(input.isDown("moveLeft"));
    const dy = Number(input.isDown("moveDown")) - Number(input.isDown("moveUp"));
    const length = Math.hypot(dx, dy) || 1;
    const oldX = this.x, oldY = this.y;
    const p = input.pointer;
    if (p) {
      // Relative drag avoids covering the car. Keep the same speed limit as keys.
      const distance = Math.hypot(p.dx, p.dy);
      const fraction = Math.min(1, this.speedX * speedMultiplier * deltaTime / (distance || 1));
      this.transform.x += p.dx * fraction;
      this.transform.y += p.dy * fraction;
      p.dx *= 1 - fraction;
      p.dy *= 1 - fraction;
    } else {
      this.transform.x += dx / length * this.speedX * speedMultiplier * deltaTime;
      this.transform.y += dy / length * this.speedY * speedMultiplier * deltaTime;
    }
    const requestedX = this.x, requestedY = this.y;
    this.hitbox.constrain(this.bounds);
    // Discard overscroll so reversing at a road edge takes effect immediately.
    if (p && requestedX !== this.x) p.dx = 0;
    if (p && requestedY !== this.y) p.dy = 0;
    this.horizontalDisplacement = this.x - oldX;
    this.updateWheels(deltaTime);
    this.verticalDisplacement = this.y - oldY;
    if (!this.config.directional.enabled) {
      this.visualDirection = "neutral";
      this.neutralElapsed = 0;
    } else if (this.verticalDisplacement !== 0) {
      this.visualDirection = this.verticalDisplacement < 0 ? "up" : "down";
      this.neutralElapsed = 0;
    } else {
      this.neutralElapsed += deltaTime;
      if (this.neutralElapsed + 1e-10 >= this.config.directional.neutralDelay) this.visualDirection = "neutral";
    }
    // Swap cached references only; the single wheel clock and residual phase survive.
    this.animator.frames = this.layers.car[this.visualDirection];
    this.velocity.x = deltaTime > 0 ? (this.x - oldX) / deltaTime : 0;
    this.velocity.y = deltaTime > 0 ? (this.y - oldY) / deltaTime : 0;
  }
  updateWheels(deltaTime) {
    const config = this.config.wheelAnimation;
    const dx = this.horizontalDisplacement;
    this.wheelState = dx > 0 ? "acceleration" : dx < 0 ? "deceleration" : "cruise";
    const multiplier = dx > 0 ? config.accelerationMultiplier : dx < 0 ? config.decelerationMultiplier : 1;
    const response = dx > 0 ? config.accelerationResponse : dx < 0 ? config.decelerationResponse : config.recoveryResponse;
    this.targetWheelFPS = Math.min(config.maxFPS, Math.max(config.minFPS, config.baseFPS * multiplier));
    const difference = this.currentWheelFPS - this.targetWheelFPS;
    const smoothing = -Math.expm1(-response * deltaTime);
    // Exact integral of the exponential FPS curve: phase is refresh-rate independent.
    const framesAdvanced = response > 0
      ? this.targetWheelFPS * deltaTime + difference * smoothing / response
      : this.currentWheelFPS * deltaTime;
    this.currentWheelFPS += (this.targetWheelFPS - this.currentWheelFPS) * smoothing;
    // elapsed * baseFPS is our single fractional wheel phase; AnimationSystem wraps it.
    this.animationSystem.update(this.animator, framesAdvanced / config.baseFPS);
  }
  render(renderer, opacity = 1) {
    const { x, y } = this.localToScreen(0, 0);
    const { width, height } = this.visual;
    renderer.drawImage(this.animator.currentFrame, x, y, width, height, "none", opacity);
    renderer.drawImage(this.layers.jester[this.visualDirection][this.jesterState], x, y, width, height, "none", opacity);
  }
}
