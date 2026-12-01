/** Visual road and provisional future play area. No collisions or lane constraints. */
export class Road {
  constructor(layer, bounds) {
    this.layer = layer;
    this.bounds = Object.freeze({ ...bounds });
  }
  getPlayableBounds() { return this.bounds; }
}
