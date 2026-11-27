/** Initial loading point. No graphics are required for the core validation. */
export class BootScene {
  constructor(assets) { this.assets = assets; }
  enter() {}
  load() { return this.assets.loadAll([]); }
  exit() {}
  update(deltaTime) {}
  render(renderer) {}
}
