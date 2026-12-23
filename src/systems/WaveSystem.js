import { waveConfig } from "../config/waveConfig.js";

export class WaveSystem {
  constructor(config = waveConfig, rampage = null, log) {
    Object.assign(this, { config, rampage, log, score: 0, kills: 0, totalKills: 0, currentWave: 1 });
    this.rewardedEnemies = new WeakSet();
    this.announce(1);
  }

  get definition() { return this.config.waves[this.currentWave - 1]; }
  get paceMultiplier() {
    const { wavesPerStep, increasePerStep } = this.config.speedProgression;
    return 1 + Math.floor(this.currentWave / wavesPerStep) * increasePerStep;
  }
  get canSpawn() { return this.phase === "active"; }
  stop() { this.phase = "game-over"; }
  get banner() {
    if (this.phase !== "transition") return "";
    if (this.announcedWave > this.config.waves.length) return "BOSS FIGHT";
    return `WAVE ${String(this.announcedWave).padStart(2, "0")}`;
  }

  announce(wave) {
    this.phase = "transition";
    this.announcedWave = wave;
    this.transitionRemaining = this.config.transitionDuration;
    this.log?.("transition", { label: this.banner, duration: this.transitionRemaining });
  }

  recordKill(enemy) {
    if ((this.phase !== "active" && this.phase !== "draining") ||
        enemy.wave !== this.currentWave || enemy.active || enemy.hp !== 0 ||
        this.rewardedEnemies.has(enemy)) return;

    this.rewardedEnemies.add(enemy);
    const multiplier = this.rampage?.level.multiplier ?? 1;
    const points = enemy.baseScore * multiplier;
    this.score += points;
    this.onReward?.(enemy, points);
    this.rampage?.recordKill(enemy.tier);
    this.kills++;
    this.totalKills++;
    this.log?.("elimination", {
      wave: this.currentWave, enemy: enemy.id, tier: enemy.tier, kills: this.kills,
      multiplier, points, score: this.score, rampage: this.rampage?.points,
    });

    if (this.canSpawn && this.kills >= this.definition.requiredKills) {
      this.phase = "draining";
      this.log?.("wave-completed", { wave: this.currentWave, kills: this.kills, score: this.score });
    }
  }

  /** Called after cleanup so the next wave never shares enemies with the previous one. */
  updateTransition(dt, remainingEnemies) {
    if (this.phase === "draining" && remainingEnemies === 0) {
      this.announce(this.currentWave + 1);
    } else if (this.phase === "transition") {
      this.transitionRemaining -= dt;
      if (this.transitionRemaining > 1e-10) return;

      if (this.announcedWave > this.config.waves.length) {
        this.phase = "complete";
        const result = { wave: this.currentWave, kills: this.kills, score: this.score,
          rampagePoints: this.rampage?.points ?? 0 };
        this.log?.("waves-complete", result);
        return result;
      }

      this.currentWave = this.announcedWave;
      this.kills = 0;
      this.phase = "active";
      this.log?.("wave-started", { wave: this.currentWave, ...this.definition, paceMultiplier: this.paceMultiplier });
    }
  }
}
