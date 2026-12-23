function wave(tierWeights, requiredKills, spawnInterval, hpMultiplier = 1, speedMultiplier = 1) {
  return Object.freeze({
    tierWeights: Object.freeze(tierWeights), requiredKills, spawnInterval, hpMultiplier, speedMultiplier,
  });
}

export const waveConfig = Object.freeze({
  transitionDuration: 2, // s
  speedProgression: Object.freeze({ wavesPerStep: 3, increasePerStep: 0.03 }),
  waves: Object.freeze([
    wave([100, 0, 0], 7, 1.80),
    wave([75, 25, 0], 9, 1.70),
    wave([50, 50, 0], 9, 1.60),
    wave([40, 40, 20], 10, 1.50),
    wave([30, 50, 20], 10, 1.42),
    wave([15, 50, 35], 10, 1.35),
    wave([15, 35, 50], 11, 1.25),
    wave([15, 15, 70], 11, 1.15),
    wave([10, 10, 80], 12, 1.08, 1.08, 1.00),
    wave([0, 0, 100], 13, 1.00, 1.08, 1.00),
  ]),
});
