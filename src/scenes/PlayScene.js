import { Environment } from "../world/Environment.js";

/** Temporary direct entry into the environment preview; no gameplay entities. */
export class PlayScene {
  constructor(assets, config) { this.assets = assets; this.config = config; }
  enter() { this.environment = new Environment(this.assets, this.config); }
  exit() { this.environment = null; }
  update(deltaTime) { this.environment.update(deltaTime); }
  render(renderer) {
    this.environment.renderBehindEntities(renderer);
    // Future entities belong here, between the road and the near snow.
    this.environment.renderInFrontOfEntities(renderer);
  }
}
