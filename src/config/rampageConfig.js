import { enemyTiers } from "./enemyConfig.js";

const directory = "./assets/sprites/Rampage";

export const rampageAssets = Object.freeze({
  frame: Object.freeze({ id: "rampage-frame", src: `${directory}/Rampagem_bar/rampagem.png` }),
  portraits: Object.freeze([1, 2, 3, 4].map((number) => Object.freeze({
    id: `rampage-face-${number}`, src: `${directory}/Rampagem_face/${number}.png`,
  }))),
});

export const rampageConfig = Object.freeze({
  maxPoints: 550,
  damagePenalty: 75,
  killPoints: Object.freeze(Object.fromEntries(
    Object.entries(enemyTiers).map(([tier, { rampagePoints }]) => [tier, rampagePoints]))),
  defaultTier: 1,
  decayEnabled: false,
  decayDelay: 4, // s since the last kill.
  decayRate: 10, // Points per second of active play.
  // Portrait thresholds use the filled fraction of the bar. The last image requires a full bar.
  portraitThresholds: Object.freeze([0, 0.4, 0.7, 1]),
  // Damage is additive to combatConfig.bulletDamage.
  levels: Object.freeze([
    Object.freeze({ minPoints: 0, multiplier: 1, bonusDamage: 0, speedMultiplier: 1 }),
    Object.freeze({ minPoints: 110, multiplier: 2, bonusDamage: 5, speedMultiplier: 1.1 }),
    Object.freeze({ minPoints: 220, multiplier: 3, bonusDamage: 10, speedMultiplier: 1.2 }),
    Object.freeze({ minPoints: 330, multiplier: 4, bonusDamage: 20, speedMultiplier: 1.3 }),
    Object.freeze({ minPoints: 440, multiplier: 5, bonusDamage: 30, speedMultiplier: 1.4 }),
  ]),
});

