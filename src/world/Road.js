/** Visual road and configurable physical play area. No lane constraints. */
export class Road {
  constructor(layer, bounds, assets, variants, random = Math.random) {
    this.layer = layer;
    this.bounds = Object.freeze({ ...bounds });
    this.variants = variants;
    this.random = random;
    this.distance = 0;
    this.segmentNumber = 0;
    this.segments = [];
    if (!variants?.enabled) return;
    this.options = Object.entries(variants.weights).map(([id, weight]) => {
      if (!Number.isFinite(weight) || weight < 0) throw new Error(`Invalid road weight: ${id}`);
      const assetId = variants.assetIds[id];
      const image = assets.getImage(assetId);
      if (!(image.naturalWidth > 0) || image.naturalHeight !== layer.image.naturalHeight) {
        throw new Error(`Incompatible road image: ${assetId}`);
      }
      return { id, assetId, weight, image, width: image.naturalWidth * layer.scale };
    });
    const positive = this.options.filter(({ weight }) => weight > 0);
    if (positive.length < (variants.preventImmediateRepeat ? 2 : 1) ||
        !this.options.some(({ id }) => id === "standard")) {
      throw new Error("Road variants require a standard segment and enough positive weights.");
    }
    this.totalWeight = positive.reduce((sum, { weight }) => sum + weight, 0);
    if (!Number.isFinite(this.totalWeight)) throw new Error("Invalid road total weight.");
    this.segments.push(this.options.find(({ id }) => id === "standard"));
    this.appendSegment();
  }
  getPlayableBounds() { return this.bounds; }

  appendSegment() {
    const previous = this.segments.at(-1);
    let selected;
    do {
      let value = this.random() * this.totalWeight;
      selected = this.options.find(({ weight }) => { value -= weight; return value < 0; });
      if (!selected) throw new Error("Road random source must return a value in [0, 1).");
    } while (this.variants.preventImmediateRepeat && selected.id === previous?.id);
    this.segments.push(selected);
  }

  update(deltaTime, multiplier) {
    if (!this.variants?.enabled) return;
    this.distance -= this.layer.speedX * deltaTime * multiplier;
    // Consume every crossed segment, even when a frame crosses multiple widths.
    while (this.distance >= this.segments[0].width) {
      this.distance -= this.segments.shift().width;
      this.segmentNumber++;
      if (this.segments.length < 2) this.appendSegment();
    }
  }

  render(renderer, scroller) {
    if (!this.variants?.enabled) { scroller.render(this.layer, renderer); return; }
    if (!this.layer.visible || this.layer.opacity === 0) return;
    let left = this.layer.x - this.distance;
    for (let index = 0; left < renderer.canvas.width; index++) {
      if (index === this.segments.length) this.appendSegment();
      const segment = this.segments[index];
      // Reuse whole-image rendering and shared rounded edges. No edits to the art.
      scroller.render({ ...this.layer, image: segment.image, width: segment.width,
        x: left, offsetX: 0, repeatX: false }, renderer);
      left += segment.width;
    }
  }

  getDebugSegments() {
    let x = this.layer.x - this.distance;
    return this.segments.map((segment, index) => {
      const result = { number: this.segmentNumber + index, id: segment.id, assetId: segment.assetId, x, width: segment.width };
      x += segment.width;
      return result;
    });
  }
}
