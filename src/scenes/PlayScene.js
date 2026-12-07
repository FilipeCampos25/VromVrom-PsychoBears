import { Environment } from "../world/Environment.js";
import { PlayerCar } from "../entities/PlayerCar.js";
import { CombatSystem } from "../systems/CombatSystem.js";
import { gameConfig } from "../config/gameConfig.js";
import { EnemySystem } from "../systems/EnemySystem.js";
import { WaveSystem } from "../systems/WaveSystem.js";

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
    this.waves = new WaveSystem();
    this.enemies = new EnemySystem(this.assets, this.player.bounds, this.player,
      this.combat.config, this.waves, this.viewport);
  }
  restart() { this.input.clear(); this.enter(); }
  exit() { this.environment = null; this.player = null; this.combat = null; this.enemies = null; this.waves = null; }
  update(deltaTime) {
    this.environment.update(deltaTime);
    this.player.update(deltaTime, this.input);
    this.enemies.update(deltaTime);
    this.combat.update(deltaTime, this.input, this.viewport.width, this.viewport.height, this.enemies.enemies, this.waves);
    this.enemies.cleanup();
  }
  render(renderer) {
    this.environment.renderBehindEntities(renderer);
    const entities = [this.player, ...this.enemies.enemies];
    entities.sort((a, b) => (a.y + a.visual.height) - (b.y + b.visual.height));
    for (const entity of entities) entity.render(renderer);
    this.combat.render(renderer);
    this.environment.renderInFrontOfEntities(renderer);
    renderer.fillRect(12, 12, 310, 34, "rgba(255,255,255,0.8)");
    renderer.drawText(`Pontos: ${this.waves.score} | Onda: ${this.waves.currentWave}`, 22, 21);
  }
}
