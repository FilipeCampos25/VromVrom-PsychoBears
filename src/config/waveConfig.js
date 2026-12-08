function wave(tierWeights, requiredKills, spawnInterval, hpMultiplier = 1, speedMultiplier = 1) {
  return Object.freeze({
    tierWeights: Object.freeze(tierWeights), requiredKills, spawnInterval, hpMultiplier, speedMultiplier,
  });
}

export const waveConfig = Object.freeze({
  transitionDuration: 2, // s
  speedProgression: Object.freeze({ wavesPerStep: 3, increasePerStep: 0.03 }),
  waves: Object.freeze([
    wave([100, 0, 0], 10, 2.50),
    wave([75, 25, 0], 12, 2.30),
    wave([50, 50, 0], 14, 2.10),
    wave([40, 40, 20], 16, 1.90),
    wave([30, 50, 20], 18, 1.70),
    wave([15, 50, 35], 20, 1.50),
    wave([15, 35, 50], 22, 1.30),
    wave([15, 15, 70], 24, 1.15),
    wave([10, 10, 80], 26, 1.00, 1.20, 1.15),
    wave([0, 0, 100], 30, 0.90, 1.20, 1.15),
  ]),
});
