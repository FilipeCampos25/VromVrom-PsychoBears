import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PlayerCar } from "../src/entities/PlayerCar.js";
import { Animator } from "../src/components/Animator.js";
import { AnimationSystem } from "../src/systems/AnimationSystem.js";
import { playerConfig } from "../src/config/playerConfig.js";
import { environmentConfig } from "../src/config/environmentConfig.js";

const images = new Map(playerConfig.assets.map(({ id }) => [id, { id, naturalWidth: 353, naturalHeight: 165 }]));
const assets = { getImage: (id) => images.get(id) };
const input = (...actions) => ({ isDown: (action) => actions.includes(action) });
const make = (config = playerConfig) => new PlayerCar(assets, environmentConfig.roadBounds, config);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, `${a} != ${b}`);

test("manifest: all eight actual PNGs have shared dimensions and RGBA", async () => {
  for (const entry of playerConfig.assets) {
    const data = await readFile(new URL(`../${entry.src}`, import.meta.url));
    assert.equal(data.toString("ascii", 1, 4), "PNG");
    assert.equal(data.readUInt32BE(16), 353);
    assert.equal(data.readUInt32BE(20), 165);
    assert.equal(data[25], 6);
  }
});

test("player: numeric ordering (including 10), shared destination, idle only, physical geometry", () => {
  const player = make({ ...playerConfig, carFrames: [
    { number: 10, id: "player-car-5" }, { number: 2, id: "player-car-2" }, { number: 1, id: "player-car-1" },
  ] });
  assert.deepEqual(player.layers.car.map((i) => i.id), ["player-car-1", "player-car-2", "player-car-5"]);
  const calls = [];
  player.render({ drawImage: (...args) => calls.push(args) });
  assert.equal(calls[0][0], player.animator.currentFrame);
  assert.equal(calls[1][0], images.get("player-jester-1"));
  assert.deepEqual(calls[0].slice(1), calls[1].slice(1));
  near(player.visual.width / player.visual.height, 353 / 165);
  near(player.visual.width, 1920 * 0.18);
  assert.equal(player.hitbox.transform, player.transform);
  assert.ok(player.hitbox.height < player.visual.height);
  player.update(1, input("shoot"));
  assert.equal(player.jesterState, 0);
  assert.throws(() => new PlayerCar({ getImage: () => ({ naturalWidth: 1 }) }, environmentConfig.roadBounds), /dimensions/);
});

test("movement: four directions, held keys, cancellation and normalized diagonal", () => {
  for (const [action, dx, dy] of [["moveRight", 48, 0], ["moveLeft", -48, 0], ["moveUp", 0, -48], ["moveDown", 0, 48]]) {
    const p = make(); p.update(0.1, input(action));
    near(p.x, 360 + dx); near(p.y, 650 + dy);
    p.update(0.1, input(action)); near(p.x, 360 + dx * 2); near(p.y, 650 + dy * 2);
  }
  const p = make(); p.update(0.1, input("moveRight", "moveUp"));
  near(Math.hypot(p.x - 360, p.y - 650), 48);
  const x = p.x, y = p.y;
  p.update(0.1, input("moveRight", "moveLeft", "moveUp", "moveDown"));
  near(p.x, x); near(p.y, y); near(Math.hypot(p.velocity.x, p.velocity.y), 0);
});

test("bounds: all four edges constrain the physical box and velocity stops at boundary", () => {
  for (const horizontal of ["moveLeft", "moveRight"]) for (const vertical of ["moveUp", "moveDown"]) {
    const p = make(); p.update(100, input(horizontal, vertical));
    const b = p.bounds, h = p.hitbox;
    near(horizontal === "moveLeft" ? h.x : h.right, horizontal === "moveLeft" ? b.left : b.right);
    near(vertical === "moveUp" ? h.y : h.bottom, vertical === "moveUp" ? b.top : b.bottom);
    p.update(1, input(horizontal, vertical)); near(Math.hypot(p.velocity.x, p.velocity.y), 0);
  }
});

test("movement and looping animation: equal time at 30/60/144 FPS", () => {
  const states = [30, 60, 144].map((fps) => {
    const p = make();
    for (let n = 0; n < fps; n++) p.update(1 / fps, input("moveRight"));
    near(p.x, 840); near(p.y, 650);
    for (let n = 0; n < fps * 19; n++) p.update(1 / fps, input());
    return p.animator.frameIndex;
  });
  assert.deepEqual(states, [0, 0, 0]);
});

test("animator: custom durations, FPS, wrap, static frame and invalid parameters", () => {
  const system = new AnimationSystem();
  const a = new Animator([1, 2, 3], { frameDurations: [0.1, 0.2, 0.4] });
  system.update(a, 0.1); assert.equal(a.currentFrame, 2);
  system.update(a, 0.2); assert.equal(a.currentFrame, 3);
  system.update(a, 70.4); assert.equal(a.currentFrame, 1);
  const fast = new Animator([1, 2], { fps: 20 });
  system.update(fast, 0.05); assert.equal(fast.currentFrame, 2);
  const single = new Animator([1]); system.update(single, 100); assert.equal(single.currentFrame, 1);
  assert.throws(() => new Animator([]));
  assert.throws(() => new Animator([1], { fps: 0 }));
  assert.throws(() => new Animator([1, 2], { frameDurations: [0.1] }));
  assert.throws(() => system.update(a, NaN));
});
