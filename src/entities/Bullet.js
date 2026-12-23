/** Small virtual trace; position is screen space, unaffected by road scrolling. */
export class Bullet {
  constructor(x, y, config, damage) {
    this.x = x; this.y = y; this.config = config; this.age = 0;
    this.damage = damage;
    this.previousX = x; this.stepDuration = 0; this.active = true;
  }
  update(deltaTime) {
    this.previousX = this.x; this.stepDuration = deltaTime;
    this.x += this.config.speed * deltaTime;
    this.age += deltaTime;
  }
  isActive(width, height) {
    return this.active && this.age < this.config.maxLifetime && this.x < width &&
      this.x + this.config.length > 0 && this.y + this.config.thickness / 2 > 0 &&
      this.y - this.config.thickness / 2 < height;
  }
  render(renderer) {
    renderer.fillRect?.(Math.round(this.x - 23), Math.round(this.y - 2), 24, 4, "#ff9d36bf");
    renderer.drawBullet(this.x, this.y, this.config);
  }
}
