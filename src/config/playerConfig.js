import { gameConfig } from "./gameConfig.js";

const scale = gameConfig.canvas.width * 0.18 / 353;
// Explicit local manifest: no directory discovery; filenames start at 1.
const directions = ["neutral", "up", "down"];
const frameNumbers = [1, 2, 3]; // Three frames per direction, in playback order.
// Source-pixel placement of the supplied cropped UP rider frames in the shared canvas.
const jesterUpPlacement = Object.freeze([
  Object.freeze({ width: 150, height: 111, x: 144, y: 0 }),
  Object.freeze({ width: 184, height: 153, x: 144, y: 0 }),
  Object.freeze({ width: 184, height: 153, x: 144, y: 0 }),
]);
const framesFor = (layer) => Object.freeze(Object.fromEntries(directions.map((direction) => [
  direction, Object.freeze(frameNumbers.map((number) => Object.freeze({
    ...(layer === "jester" && direction === "up" ? {
      canvas: { ...jesterUpPlacement[number - 1],
        sourceWidth: jesterUpPlacement[number - 1].width,
        sourceHeight: jesterUpPlacement[number - 1].height, width: 353, height: 165 },
    } : {}),
    number, id: `player-${layer}-${direction}-${number}`,
    src: `./assets/sprites/player/${layer}/${direction}/${number}.png`,
  }))),
])));
const carFrames = framesFor("car");
const jesterFrames = framesFor("jester");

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
  // Wheel playback only; independent of road speed and physical movement.
  wheelAnimation: Object.freeze({
    baseFPS: 30, // Cruise frequency, in frames per second.
    frameCount: frameNumbers.length, // Shared numeric sequence: 1 -> 2 -> 3.
    accelerationMultiplier: 1.5, // Forward movement: baseFPS times this value.
    decelerationMultiplier: 0.5, // Backward movement; playback stays forward.
    accelerationResponse: 4.5, // Exponential response in s^-1; higher is faster.
    decelerationResponse: 4.5, // Response while moving backward, in s^-1.
    recoveryResponse: 4.5, // Response toward cruise without horizontal motion.
    minFPS: 15, // Lower playback limit, in frames per second.
    maxFPS: 45, // Upper playback limit, in frames per second.
  }),
  directional: Object.freeze({
    enabled: true, // Boolean: false forces neutral without changing gameplay.
    neutralDelay: 0.08, // Seconds without effective vertical displacement (80 ms).
    // Shared car/rider translation in logical pixels; never changes the hitbox.
    offsets: Object.freeze({
      neutral: Object.freeze({ x: 0, y: 0 }),
      up: Object.freeze({ x: 0, y: 0 }),
      down: Object.freeze({ x: 0, y: 0 }),
    }),
  }),
  framesPerDirection: frameNumbers.length, // Frame count per layer/direction.
  carFrames,
  jesterFrames: Object.freeze(jesterFrames),
  jesterStates: Object.freeze({ idle: 0, actionFirst: 1, actionAlternate: 2 }),
  assets: Object.freeze([...Object.values(carFrames).flat(), ...Object.values(jesterFrames).flat()]),
});
