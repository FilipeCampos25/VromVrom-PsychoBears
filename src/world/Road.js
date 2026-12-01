/** Visual road and configurable physical play area. No lane constraints. */
export class Road {
  constructor(layer, bounds) {
    this.layer = layer;
    this.bounds = Object.freeze({ ...bounds });
  }
  getPlayableBounds() { return this.bounds; }
}
