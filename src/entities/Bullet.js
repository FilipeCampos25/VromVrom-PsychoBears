/** Small virtual trace; position is screen space, unaffected by road scrolling. */
export class Bullet {
  constructor(x, y, config) {
    this.x = x; this.y = y; this.config = config; this.age = 0;
  }
  update(deltaTime) {
    this.x += this.config.speed * deltaTime;
    this.age += deltaTime;
  }
  isActive(width, height) {
    return this.age < this.config.maxLifetime && this.x < width &&
      this.x + this.config.length > 0 && this.y + this.config.thickness / 2 > 0 &&
      this.y - this.config.thickness / 2 < height;
  }
  render(renderer) { renderer.drawBullet(this.x, this.y, this.config); }
}
