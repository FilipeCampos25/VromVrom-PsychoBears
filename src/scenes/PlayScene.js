import { Environment } from "../world/Environment.js";
import { PlayerCar } from "../entities/PlayerCar.js";

/** Coordinates environment and player; movement and animation belong to the entity. */
export class PlayScene {
  constructor(assets, config, input) {
    this.assets = assets; this.config = config; this.input = input; this.capturesInput = true;
  }
  enter() {
    this.environment = new Environment(this.assets, this.config);
    this.player = new PlayerCar(this.assets, this.environment.road.getPlayableBounds());
  }
  exit() { this.environment = null; this.player = null; }
  update(deltaTime) {
    this.environment.update(deltaTime);
    this.player.update(deltaTime, this.input);
  }
  render(renderer) {
    this.environment.renderBehindEntities(renderer);
    this.player.render(renderer);
    this.environment.renderInFrontOfEntities(renderer);
  }
}
