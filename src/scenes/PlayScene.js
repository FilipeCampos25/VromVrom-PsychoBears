import { Environment } from "../world/Environment.js";
import { PlayerCar } from "../entities/PlayerCar.js";
import { CombatSystem } from "../systems/CombatSystem.js";
import { gameConfig } from "../config/gameConfig.js";
import { EnemySystem } from "../systems/EnemySystem.js";
import { WaveSystem } from "../systems/WaveSystem.js";
import { RampageSystem } from "../systems/RampageSystem.js";
import { CollisionSystem } from "../systems/CollisionSystem.js";

/** Coordinates the systems and presentation of a single match. */
export class PlayScene {
  constructor(assets, config, input, viewport = gameConfig.canvas, hud = null,
      { waveDebug = false, onWavesComplete } = {}) {
    this.assets = assets; this.config = config; this.input = input; this.capturesInput = true;
    this.viewport = viewport; this.hud = hud;
    this.log = waveDebug ? (event, details) => console.debug(`[waves] ${event}`, details) : undefined;
    this.onWavesComplete = onWavesComplete;
  }
  enter() {
    this.paused = false;
    this.environment = new Environment(this.assets, this.config);
    this.player = new PlayerCar(this.assets, this.environment.road.getPlayableBounds());
    this.rampage = new RampageSystem(undefined, this.log);
    this.combat = new CombatSystem(this.player, undefined, this.rampage);
    this.collisions = new CollisionSystem();
    this.waves = new WaveSystem(undefined, this.rampage, this.log);
    this.enemies = new EnemySystem(this.assets, this.player.bounds, this.player,
      this.combat.config, this.waves, this.viewport);
    this.hud?.show(this.rampage, this.waves.score);
  }
  restart() { this.input.clear(); this.enter(); }
  exit() {
    this.hud?.hide();
    this.environment = null; this.player = null; this.combat = null; this.collisions = null;
    this.enemies = null; this.waves = null; this.rampage = null;
  }
  update(deltaTime) {
    if (this.input.wasPressed("pause")) {
      this.paused = !this.paused;
      return;
    }
    if (this.paused) return;
    if (this.waves.phase !== "transition") this.rampage.update(deltaTime);
    this.environment.update(deltaTime, this.waves.paceMultiplier);
    this.player.update(deltaTime, this.input, this.rampage.level.speedMultiplier);
    this.enemies.update(deltaTime);
    this.combat.update(deltaTime, this.input, this.viewport.width, this.viewport.height, this.enemies.enemies, this.waves);
    this.collisions.update(this.player.hitbox, this.enemies.enemies);
    this.enemies.cleanup();
    const result = this.waves.updateTransition(deltaTime, this.enemies.enemies.length);
    if (result) this.onWavesComplete?.(result);
  }
  render(renderer) {
    this.environment.renderBehindEntities(renderer);
    const entities = [this.player, ...this.enemies.enemies];
    entities.sort((a, b) => (a.y + a.visual.height) - (b.y + b.visual.height));
    for (const entity of entities) entity.render(renderer);
    this.combat.render(renderer);
    this.environment.renderInFrontOfEntities(renderer);
    const banner = this.waves.banner;
    if (banner) {
      const center = this.viewport.width / 2;
      const top = this.viewport.height * 0.4;
      renderer.drawText(banner, center, top, {
        align: "center", color: "#ffe6c3", font: "700 48px monospace", outline: "#1d141b",
      });
    }
    this.hud?.update(this.rampage, this.waves.score, this.paused);
  }
}
