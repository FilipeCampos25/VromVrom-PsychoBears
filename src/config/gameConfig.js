/** Resolution and fuel are provisional; three lanes and lives follow the brief. */
export const gameConfig = Object.freeze({
  canvas: Object.freeze({ width: 960, height: 540 }),
  road: Object.freeze({ laneCount: 3 }),
  player: Object.freeze({ initialLives: 3, initialFuel: 100 }),
  debug: false,
});
