import { Turbo } from "../systems/Turbo.js";
import { Pickup } from "../entities/Pickup.js";
import { RoadEffects } from "../ui/RoadEffects.js";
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
      { survival = gameConfig.player, gameOver = null, audio, waveDebug = false, onWavesComplete, onPlayerDeath } = {}) {
    this.assets = assets; this.config = config; this.input = input;
    this.viewport = viewport; this.hud = hud;
    this.survival = survival;
    this.audio = audio;
    this.gameOver = gameOver;
    this.log = waveDebug ? (event, details) => console.debug(`[waves] ${event}`, details) : undefined;
    this.onWavesComplete = onWavesComplete;
    this.onPlayerDeath = onPlayerDeath;
  }

  get capturesInput() { return !this.result; }

  enter() {
    this.audio?.setTrack("road");
    this.audio?.play("start");
    this.turbo = new Turbo();
    this.pickup = null;
    this.fx = new RoadEffects();
    this.paused = false;
    this.result = null;
    this.lives = Math.min(this.survival.initialLives, this.survival.maxLives);
    this.invulnerabilityRemaining = 0;
    this.environment = new Environment(this.assets, this.config);
    this.player = new PlayerCar(this.assets, this.environment.road.getPlayableBounds());
    this.rampage = new RampageSystem(undefined, this.log);
    this.combat = new CombatSystem(this.player, undefined, this.rampage);
    this.combat.onShot = () => this.audio?.play("shot");
    this.combat.onImpact = (target, killed, y) => {
      if (!killed) this.fx.burst(target.hitbox.x, y, 4, "#ffab29");
    };
    const player = this.player;
    this.collisions = new CollisionSystem((enemy) => {
      if (this.player !== player) return;
      if (this.turbo.active) {
        if (enemy.takeDamage(enemy.hp)) this.waves.recordKill(enemy);
      } else this.takeDamage();
    });
    this.waves = new WaveSystem(undefined, this.rampage, this.log);
    this.waves.onReward = (enemy, points) => {
      this.fx.burst(enemy.x + 82, enemy.y + 80, 19, "#ff712c");
      this.fx.label(enemy.x + 82, enemy.y, "+" + points);
    };
    this.enemies = new EnemySystem(this.assets, this.player.bounds, this.player,
      this.combat.config, this.waves, this.viewport);
    this.gameOver?.hide();
    this.hud?.show(this.rampage, this.waves.score, this.lives, this.survival.maxLives);
  }
  restart() { this.input.clear(); this.enter(); }
  exit() {
    this.audio?.setTrack("menu");
    this.gameOver?.hide();
    this.hud?.hide();
    this.environment = null; this.player = null; this.combat = null; this.collisions = null;
    this.enemies = null; this.waves = null; this.rampage = null;
  }

  takeDamage() {
    if (!this.player || this.result || this.turbo.active || this.paused || this.lives <= 0 || this.invulnerabilityRemaining > 0) return;
    this.lives--;
    this.fx.hurt = .3;
    this.fx.burst(this.player.hitbox.right, this.player.hitbox.y, 20, "#ff3354");
    this.audio?.play("damage");
    this.rampage.applyDamagePenalty();
    this.hud?.updateLives(this.lives);
    this.hud?.update(this.rampage, this.waves.score, false, this.lives === 0);
    if (this.lives > 0) {
      this.invulnerabilityRemaining = this.survival.invulnerabilityDuration;
    } else {
      this.#finishMatch();
    }
  }

  #finishMatch() {
    this.result = Object.freeze({
      score: this.waves.score,
      wave: this.waves.currentWave,
      totalKills: this.waves.totalKills,
      highestMultiplier: this.rampage.highestMultiplier,
    });
    this.audio?.setTrack(null);
    this.audio?.play("defeat");
    this.combat.stop();
    this.waves.stop();
    this.rampage.stop();
    this.input.clear();
    this.gameOver?.show(this.result);
    // Start a future death presentation here, after the final result is locked.
    this.onPlayerDeath?.(this.result);
  }

  setPaused(value) {
    if (this.result || this.paused === value) return;
    this.paused = value;
    this.input.clear();
    this.player.jesterState = 0;
    this.onPause?.(value);
  }

  update(deltaTime) {
    if (this.result) return;
    if (this.input.wasPressed("pause")) {
      this.setPaused(!this.paused);
      return;
    }
    if (this.paused) return;
    this.fx.update(deltaTime);
    if (this.turbo.update(deltaTime, this.input.wasPressed("turbo"))) this.audio?.play("turbo");
    this.invulnerabilityRemaining = Math.max(0, this.invulnerabilityRemaining - deltaTime);
    if (this.invulnerabilityRemaining < 1e-10) this.invulnerabilityRemaining = 0;
    if (this.waves.phase !== "transition") this.rampage.update(deltaTime);
    this.environment.update(deltaTime, this.waves.paceMultiplier);
    this.player.update(deltaTime, this.input, this.rampage.level.speedMultiplier * (this.turbo.active ? 1.8 : 1));
    this.updatePickup(deltaTime);
    const level = this.rampage.level;
    const kills = this.waves.totalKills;
    this.enemies.update(deltaTime);
    this.combat.update(deltaTime, this.input, this.viewport.width, this.viewport.height, this.enemies.enemies, this.waves);
    this.collisions.update(this.player.hitbox, this.enemies.enemies);
    if (this.waves.totalKills > kills) {
      this.audio?.play(this.rampage.level !== level ? "level" : "kill");
    }
    if (this.result) return;
    this.enemies.cleanup();
    const previousBanner = this.waves.banner;
    const result = this.waves.updateTransition(deltaTime, this.enemies.enemies.length);
    if (!previousBanner && this.waves.banner) {
      this.audio?.play("wave");
      if (this.waves.currentWave % 2 === 0) {
        this.pickup = new Pickup(this.viewport.width, this.waves.currentWave % 4 ? 645 : 898);
      }
    }
    if (result) this.onWavesComplete?.(result);
  }

  updatePickup(dt) {
    if (!this.pickup) return;
    if (this.pickup.update(dt, this.player.hitbox)) {
      const heal = this.lives < this.survival.maxLives;
      if (heal) {
        this.lives++;
        this.hud?.updateLives(this.lives);
      } else this.waves.score += 750;
      this.audio?.play("heal");
      this.fx.label(this.player.x + 160, this.player.y, heal ? "+1 VIDA" : "+750", "#ff91a3");
      this.pickup = null;
    } else if (this.pickup.x < -40) this.pickup = null;
  }

  get playerOpacity() {
    if (!this.invulnerabilityRemaining) return 1;
    const { invulnerabilityDuration, blinkFrequency, blinkMinOpacity } = this.survival;
    const elapsed = invulnerabilityDuration - this.invulnerabilityRemaining;
    const pulse = (1 - Math.cos(elapsed * blinkFrequency * 2 * Math.PI)) / 2;
    return 1 - (1 - blinkMinOpacity) * pulse;
  }

  render(renderer) {
    this.environment.renderBehindEntities(renderer);
    const entities = [this.player, ...this.enemies.enemies];
    entities.sort((a, b) => (a.y + a.visual.height) - (b.y + b.visual.height));
    for (const entity of entities) {
      if (entity === this.player) this.player.render(renderer, this.playerOpacity);
      else entity.render(renderer);
    }
    this.pickup?.render(renderer);
    this.combat.render(renderer);
    this.fx.render(renderer, this.player, this.turbo.active);
    this.environment.renderInFrontOfEntities(renderer);
    const banner = this.waves.banner;
    if (banner) {
      const center = this.viewport.width / 2;
      const top = this.viewport.height * 0.23;
      renderer.drawText(banner, center, top, {
        align: "center", color: "#ffda40", font: "700 84px Pixelify, monospace", outline: "#1d141b",
      });
    }
    this.hud?.updateRoute(this.waves, this.turbo);
    this.hud?.update(this.rampage, this.waves.score, this.paused, Boolean(this.result));
  }
}
