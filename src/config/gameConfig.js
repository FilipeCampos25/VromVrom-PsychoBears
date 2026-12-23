/** Logical resolution and settings shared by each match. */
export const gameConfig = Object.freeze({
  canvas: Object.freeze({ width: 1920, height: 1080, backgroundColor: "#160a09", imageSmoothingEnabled: false }),
  loop: Object.freeze({ maxDeltaTime: 0.1 }),
  road: Object.freeze({ laneCount: 3 }),
  player: Object.freeze({
    initialLives: 3,
    maxLives: 3,
    invulnerabilityDuration: 1.5, // Seconds of unpaused gameplay.
    blinkFrequency: 4, // Pulses per second.
    blinkMinOpacity: 0.45,
    initialFuel: 100,
  }),
  debug: false,
  waveDebug: false,
});
