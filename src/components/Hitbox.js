/** Physical rectangle relative to a shared transform, independent of image alpha. */
export class Hitbox {
  constructor(transform, { width, height, offsetX = 0, offsetY = 0 }) {
    this.transform = transform;
    Object.assign(this, { width, height, offsetX, offsetY });
  }
  get x() { return this.transform.x + this.offsetX; }
  get y() { return this.transform.y + this.offsetY; }
  get right() { return this.x + this.width; }
  get bottom() { return this.y + this.height; }
  constrain(bounds) {
    this.transform.x = Math.max(bounds.left - this.offsetX,
      Math.min(bounds.right - this.width - this.offsetX, this.transform.x));
    this.transform.y = Math.max(bounds.top - this.offsetY,
      Math.min(bounds.bottom - this.height - this.offsetY, this.transform.y));
  }
}
