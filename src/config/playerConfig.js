import { gameConfig } from "./gameConfig.js";

const scale = gameConfig.canvas.width * 0.18 / 353;
// Explicit manifest: file numbers are one-based; visual state indices are zero-based.
const carFrames = [1, 2, 3, 4, 5].map((number) => Object.freeze({
  number, id: `player-car-${number}`, src: `./assets/sprites/player/car/${number}.png`,
}));
const jesterFrames = [1, 2, 3].map((number) => Object.freeze({
  number, id: `player-jester-${number}`, src: `./assets/sprites/player/jester/${number}.png`,
}));

/** Provisional logical pixels and seconds; no survival or combat state. */
export const playerConfig = Object.freeze({
  initialPosition: Object.freeze({ x: 360, y: 650 }),
  sourceSize: Object.freeze({ width: 353, height: 165 }),
  visual: Object.freeze({ width: 353 * scale, height: 165 * scale }),
  // Body/wheels, excluding upper artwork, rider and transparent margins.
  hitbox: Object.freeze({ offsetX: 10 * scale, offsetY: 83 * scale,
    width: 330 * scale, height: 80 * scale }),
  speedX: 480,
  speedY: 480,
  // Five frames x six cycles = one visual wheel revolution per second at 30 FPS.
  // Independent of road speed for now; scale only the car's animation clock.
  animation: Object.freeze({ fps: 30, speedMultiplier: 1, frameDurations: null }),
  carFrames: Object.freeze(carFrames),
  jesterFrames: Object.freeze(jesterFrames),
  jesterStates: Object.freeze({ idle: 0, actionFirst: 1, actionAlternate: 2 }),
  assets: Object.freeze([...carFrames, ...jesterFrames]),
});
