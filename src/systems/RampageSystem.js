import { rampageConfig } from "../config/rampageConfig.js";

export class RampageSystem {
  constructor(config = rampageConfig, log) {
    this.config = config;
    this.log = log;
    this.points = 0;
    this.timeUntilDecay = config.decayDelay;
  }

  get level() {
    // Keep a delta-time rounding error from crossing an exact threshold.
    return this.config.levels.findLast(({ minPoints }) => this.points + 1e-9 >= minPoints);
  }

  get fill() { return this.points / this.config.maxPoints; }

  get portrait() {
    const fill = this.fill;
    return this.config.portraitThresholds.findLastIndex((threshold) => fill >= threshold) + 1;
  }

  recordKill(tier) {
    const previous = this.log && this.level.multiplier;
    const { killPoints, defaultTier, maxPoints, decayDelay } = this.config;
    const gain = Object.hasOwn(killPoints, tier) ? killPoints[tier] : killPoints[defaultTier];
    this.points = Math.min(maxPoints, this.points + gain);
    this.timeUntilDecay = decayDelay;
    this.logMultiplierChange(previous, "elimination");
  }

  update(deltaTime) {
    if (!this.config.decayEnabled) return;
    const decayTime = Math.max(0, deltaTime - this.timeUntilDecay);
    this.timeUntilDecay = Math.max(0, this.timeUntilDecay - deltaTime);
    if (!decayTime || this.points === 0) return;
    const previous = this.log && this.level.multiplier;
    this.points = Math.max(0, this.points - decayTime * this.config.decayRate);
    this.logMultiplierChange(previous, "decay");
  }

  logMultiplierChange(previous, reason) {
    if (!this.log) return;
    const multiplier = this.level.multiplier;
    if (previous !== multiplier) {
      this.log("rampage-multiplier", { previous, multiplier, points: this.points, reason });
    }
  }
}
