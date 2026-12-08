/** Logical resolution is independent of the browser window. Gameplay values remain reserved. */
export const gameConfig = Object.freeze({
  canvas: Object.freeze({ width: 1920, height: 1080, backgroundColor: "#160a09", imageSmoothingEnabled: false }),
  loop: Object.freeze({ maxDeltaTime: 0.1 }),
  road: Object.freeze({ laneCount: 3 }),
  player: Object.freeze({ initialLives: 3, initialFuel: 100 }),
  debug: false,
  waveDebug: false,
});
