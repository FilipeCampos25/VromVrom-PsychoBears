import { Environment } from "../world/Environment.js";
import { PlayerCar } from "../entities/PlayerCar.js";
import { CombatSystem } from "../systems/CombatSystem.js";
import { gameConfig } from "../config/gameConfig.js";

/** Coordinates environment and player; movement and animation belong to the entity. */
export class PlayScene {
  constructor(assets, config, input, viewport = gameConfig.canvas) {
    this.assets = assets; this.config = config; this.input = input; this.capturesInput = true;
    this.viewport = viewport;
  }
  enter() {
    this.environment = new Environment(this.assets, this.config);
    this.player = new PlayerCar(this.assets, this.environment.road.getPlayableBounds());
    this.combat = new CombatSystem(this.player);
  }
  exit() { this.environment = null; this.player = null; this.combat = null; }
  update(deltaTime) {
    this.environment.update(deltaTime);
    this.player.update(deltaTime, this.input);
    this.combat.update(deltaTime, this.input, this.viewport.width, this.viewport.height);
  }
  render(renderer) {
    this.environment.renderBehindEntities(renderer);
    this.player.render(renderer);
    this.combat.render(renderer);
    this.environment.renderInFrontOfEntities(renderer);
  }
}
