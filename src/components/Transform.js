/** Shared top-left visual origin in logical pixels. Both layers use this transform. */
export class Transform {
  constructor({ x = 0, y = 0 } = {}) { this.x = x; this.y = y; }
}
