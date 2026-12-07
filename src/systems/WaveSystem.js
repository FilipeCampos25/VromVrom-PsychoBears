import { waveConfig } from "../config/enemyConfig.js";

/** Score is awarded only after Enemy.takeDamage reports a new elimination. */
export class WaveSystem {
  constructor(config = waveConfig) { this.config = config; this.score = 0; this.kills = 0; }
  get currentWave() { return Math.min(this.config.maxWave, 1 + Math.floor(this.score / this.config.scorePerWave)); }
  recordKill(reward) { this.score += reward; this.kills++; }
}
