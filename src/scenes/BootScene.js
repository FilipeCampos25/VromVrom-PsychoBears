/** Loads all required images before PlayScene can enter. */
export class BootScene {
  constructor(assets, entries = []) { this.assets = assets; this.entries = entries; this.status = "pending"; }
  enter() {}
  async load() {
    this.status = "loading";
    try { await this.assets.loadAll(this.entries); this.status = "ready"; }
    catch (error) { this.status = "error"; throw error; }
  }
  exit() {}
  update(deltaTime) {}
  render(renderer) {
    renderer.drawText("CARREGANDO...", 960, 510, { align: "center", font: "bold 52px Pixelify, monospace", color: "#ffda40" });
  }
}
