import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PlayerCar } from "../src/entities/PlayerCar.js";
import { CombatSystem } from "../src/systems/CombatSystem.js";
import { combatConfig } from "../src/config/combatConfig.js";
import { Animator } from "../src/components/Animator.js";
import { AnimationSystem } from "../src/systems/AnimationSystem.js";
import { playerConfig } from "../src/config/playerConfig.js";
import { environmentConfig } from "../src/config/environmentConfig.js";

const images = new Map(playerConfig.assets.map(({ id }) => [id, { id, naturalWidth: 353, naturalHeight: 165 }]));
const assets = { getImage: (id) => images.get(id) };
const input = (...actions) => ({ isDown: (action) => actions.includes(action) });
const make = (config = playerConfig) => new PlayerCar(assets, environmentConfig.roadBounds, config);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, `${a} != ${b}`);

test("wheels: smooth acceleration, deceleration, recovery and rapid reversals", () => {
  const p = make();
  for (const [action, target, state] of [
    ["moveRight", 45, "acceleration"], ["moveLeft", 15, "deceleration"],
    ["moveRight", 45, "acceleration"], [null, 30, "cruise"],
    ["moveLeft", 15, "deceleration"], [null, 30, "cruise"],
  ]) {
    const before = p.currentWheelFPS;
    p.update(.1, input(action));
    assert.equal(p.targetWheelFPS, target);
    assert.equal(p.wheelState, state);
    near(p.currentWheelFPS, target + (before - target) * Math.exp(-4.5 * .1));
    assert.ok(p.currentWheelFPS > Math.min(before, target) && p.currentWheelFPS < Math.max(before, target));
  }
  for (const [action, target] of [["moveLeft", 15], ["moveRight", 45]]) {
    const car = new PlayerCar(assets, { left: -1e6, right: 1e6, top: 0, bottom: 1080 });
    for (let i = 0; i < 600; i++) car.update(1 / 60, input(action));
    near(car.currentWheelFPS, target);
  }
});

test("wheels: diagonal direction is independent; blocked and opposing inputs recover", () => {
  for (const horizontal of ["moveLeft", "moveRight"]) {
    const p = make();
    p.update(.1, input(horizontal, "moveUp"));
    assert.equal(p.visualDirection, "up");
    assert.equal(p.targetWheelFPS, horizontal === "moveLeft" ? 15 : 45);
    p.update(10, input(horizontal));
    const before = p.currentWheelFPS;
    p.update(.1, input(horizontal, "moveDown"));
    assert.equal(p.horizontalDisplacement, 0);
    assert.equal(p.targetWheelFPS, 30);
    assert.equal(p.visualDirection, "down");
    assert.ok(Math.abs(p.currentWheelFPS - 30) < Math.abs(before - 30));
    p.update(.1, input("moveLeft", "moveRight"));
    assert.equal(p.targetWheelFPS, 30);
    assert.equal(p.horizontalDisplacement, 0);
  }
});

test("wheels: frequency and fractional phase agree at 30/60/144 FPS through transitions", () => {
  const states = [30, 60, 144].map((hz) => {
    const p = make();
    return ["moveRight", "moveLeft", null, "moveRight", null].map((action) => {
      for (let i = 0; i < hz; i++) p.update(1 / hz, input(action));
      return [p.currentWheelFPS, p.animator.elapsed, p.animator.frameIndex, p.x];
    });
  });
  for (const state of states.slice(1)) state.forEach((stage, i) => {
    stage.forEach((value, j) => near(value, states[0][i][j]));
  });
});

test("wheels: forward sequence and residual phase survive perspective and shooting transitions", () => {
  const p = make(), control = make();
  const combat = new CombatSystem(p);
  const seen = new Set();
  for (let i = 0; i < 600; i++) {
    const horizontal = i % 120 < 60 ? "moveRight" : "moveLeft";
    const vertical = i % 3 === 0 ? "moveUp" : i % 3 === 1 ? "moveDown" : null;
    const held = i % 100 < 50;
    const controls = { ...input(horizontal, vertical, held ? "shoot" : null),
      wasPressed: () => i % 100 === 0, clearVersion: 0 };
    const previous = p.animator.frameIndex;
    p.update(1 / 240, controls);
    control.update(1 / 240, input(horizontal));
    combat.update(1 / 240, controls, 1920, 1080);
    near(p.animator.elapsed, control.animator.elapsed);
    near(p.currentWheelFPS, control.currentWheelFPS);
    assert.ok(p.animator.frameIndex === previous || p.animator.frameIndex === (previous + 1) % 3);
    assert.ok(p.animator.elapsed >= 0 && p.animator.elapsed < p.animator.cycleDuration);
    assert.equal(p.animator.currentFrame.id, `player-car-${p.visualDirection}-${p.animator.frameIndex + 1}`);
    seen.add(p.jesterState);
  }
  assert.deepEqual([...seen].sort(), [0, 1, 2]);
});

test("wheels: configured limits and separate response parameters apply", () => {
  const p = make({ ...playerConfig, wheelAnimation: { ...playerConfig.wheelAnimation,
    accelerationMultiplier: 10, decelerationMultiplier: .01,
    minFPS: 20, maxFPS: 40, accelerationResponse: 2, decelerationResponse: 3, recoveryResponse: 6 } });
  for (const [action, target, response] of [["moveRight", 40, 2], ["moveLeft", 20, 3], [null, 30, 6]]) {
    const previous = p.currentWheelFPS;
    p.update(.1, input(action));
    near(p.currentWheelFPS, target + (previous - target) * Math.exp(-response * .1));
    assert.equal(p.targetWheelFPS, target);
    assert.ok(p.currentWheelFPS >= 20 && p.currentWheelFPS <= 40);
  }
  const before = p.animator.elapsed;
  p.update(0, input("moveRight"));
  near(p.animator.elapsed, before);
});

test("manifest: all eighteen actual PNGs have declared dimensions and RGBA", async () => {
  assert.equal(playerConfig.assets.length, 18);
  for (const entry of playerConfig.assets) {
    const data = await readFile(new URL(`../${entry.src}`, import.meta.url));
    assert.equal(data.toString("ascii", 1, 4), "PNG");
    assert.equal(data.readUInt32BE(16), entry.canvas?.sourceWidth ?? 353);
    assert.equal(data.readUInt32BE(20), entry.canvas?.sourceHeight ?? 165);
    assert.equal(data[25], 6);
  }
});

test("player: numeric ordering, shared destination, idle only, physical geometry", () => {
  const player = make({ ...playerConfig, carFrames: {
    ...playerConfig.carFrames, neutral: [...playerConfig.carFrames.neutral].reverse(),
  } });
  assert.deepEqual(player.layers.car.neutral.map((i) => i.id), [1, 2, 3].map(n => `player-car-neutral-${n}`));
  const calls = [];
  player.render({ drawImage: (...args) => calls.push(args) });
  assert.equal(calls[0][0], player.animator.currentFrame);
  assert.equal(calls[1][0], images.get("player-jester-neutral-1"));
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

test("upper lane: tires stay below the curb while upper artwork can overlap it", () => {
  const p = make(); p.update(2, input("moveUp"));
  const scale = p.visual.height / p.config.sourceSize.height;
  near(p.y, 486 - p.hitbox.offsetY);
  near(p.y, 510 - p.hitbox.offsetY - 24);
  assert.ok(p.y < 510);
  assert.ok(p.y + 108 * scale >= 510, "Top of tires remains on asphalt");
  assert.ok(p.y + 163 * scale < 590 * 1920 / 1672, "Wheel base reaches upper lane");
});

test("car animation: cruise FPS with three frames, fractional time and configurable base", () => {
  const p = make();
  for (let frame = 1; frame <= 30; frame++) {
    p.update(1 / 30, input());
    assert.equal(p.animator.frameIndex, frame % 3);
    assert.equal(p.jesterState, 0);
  }
  const states = [30, 60, 144].map((hz) => {
    const car = make();
    for (let n = 0; n < hz; n++) car.update(1 / hz, input());
    car.update(0.047, input());
    assert.equal(car.animator.frameIndex, 1);
    near(car.animator.elapsed, 0.047);
    return car.animator.frameIndex;
  });
  assert.deepEqual(states, [1, 1, 1]);
  const fast = make({ ...playerConfig, wheelAnimation: { ...playerConfig.wheelAnimation, baseFPS: 60, maxFPS: 90 } });
  fast.update(0.02, input());
  assert.equal(fast.animator.frameIndex, 1);
  near(fast.animator.elapsed, 0.02);
  near(fast.currentWheelFPS, 60);
  near(fast.x, 360);
  assert.equal(fast.jesterState, 0);
  fast.update(0.01, input());
  near(fast.animator.elapsed, 0.03);
  fast.update(0.01, input());
  assert.equal(fast.animator.frameIndex, 2);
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


test("direction: actual displacement, diagonal, delayed neutral, bounds and disabled mode", () => {
  const p = make();
  p.update(.01, input("moveRight")); assert.equal(p.visualDirection, "neutral");
  p.update(.01, input("moveUp", "moveRight")); assert.equal(p.visualDirection, "up");
  assert.ok(p.verticalDisplacement < 0);
  p.update(.04, input()); assert.equal(p.visualDirection, "up");
  p.update(.04, input()); assert.equal(p.visualDirection, "neutral");
  p.update(.01, input("moveDown")); assert.equal(p.visualDirection, "down");
  for (const action of ["moveDown", "moveUp"]) {
    p.update(10, input(action)); p.update(.08, input(action));
    assert.equal(p.verticalDisplacement, 0); assert.equal(p.visualDirection, "neutral");
  }
  const disabled = make({ ...playerConfig, directional: { ...playerConfig.directional, enabled: false } });
  disabled.update(.1, input("moveUp")); assert.equal(disabled.visualDirection, "neutral");
  near(disabled.y, 602);
});

test("direction swaps preserve wheel phase, shooting frame and identical layer destinations", () => {
  const p = make(); p.jesterState = 2;
  for (const [action, direction] of [[null, "neutral"], ["moveUp", "up"], ["moveDown", "down"]]) {
    const before = p.animator.elapsed;
    p.update(.017, input(action));
    near(p.animator.elapsed, before + .017);
    const calls = []; p.render({ drawImage: (...args) => calls.push(args) });
    assert.equal(calls[0][0].id, `player-car-${direction}-${p.animator.frameIndex + 1}`);
    assert.equal(calls[1][0].id, `player-jester-${direction}-3`);
    assert.deepEqual(calls[0].slice(1), calls[1].slice(1));
  }
});


test("directional muzzle origins preserve horizontal bullet physics and player geometry", () => {
  const p = make(); const combat = new CombatSystem(p);
  const geometry = [p.width, p.height, p.hitbox.offsetX, p.hitbox.offsetY];
  for (const direction of ["neutral", "up", "down"]) {
    p.visualDirection = direction;
    const offset = combatConfig.spawn.directionalOffsets[direction];
    const point = combat.getSpawnPoint();
    near(point.x, p.x + (combatConfig.spawn.offsetX + offset.x) * p.visual.width);
    near(point.y, p.y + (combatConfig.spawn.offsetY + offset.y) * p.visual.height);
    combat.spawn(); const bullet = combat.bullets.at(-1); bullet.update(.01);
    near(bullet.x, point.x + 36); near(bullet.y, point.y);
    assert.deepEqual([p.width, p.height, p.hitbox.offsetX, p.hitbox.offsetY], geometry);
  }
});
