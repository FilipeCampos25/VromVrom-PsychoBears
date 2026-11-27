import test from "node:test";
import assert from "node:assert/strict";
import { GameLoop } from "../src/core/GameLoop.js";
import { InputManager } from "../src/core/InputManager.js";
import { SceneManager } from "../src/core/SceneManager.js";
import { AssetManager } from "../src/core/AssetManager.js";

function scheduler() {
  let id = 0;
  const pending = new Map();
  return {
    pending,
    requestFrame(callback) { pending.set(++id, callback); return id; },
    cancelFrame(key) { pending.delete(key); },
    tick(time) {
      const callbacks = [...pending.values()];
      pending.clear();
      callbacks.forEach((callback) => callback(time));
    },
  };
}

test("loop: seconds, clamp, FPS, single scheduling and restart without stale time", () => {
  const clock = scheduler();
  const updates = [];
  let renders = 0;
  const loop = new GameLoop({ ...clock, update: (dt) => updates.push(dt), render: () => renders++ });
  loop.start(); loop.start();
  assert.equal(clock.pending.size, 1);
  for (let i = 0; i <= 60; i++) clock.tick(i * 1000 / 60);
  assert.equal(updates[0], 0);
  assert.ok(Math.abs(updates[1] - 1 / 60) < 1e-10);
  assert.ok(Math.abs(loop.fps - 60) < 0.01);
  clock.tick(10000);
  assert.equal(updates.at(-1), 0.1);
  assert.equal(renders, updates.length);
  loop.stop();
  assert.equal(clock.pending.size, 0);
  loop.start(); clock.tick(50000);
  assert.equal(updates.at(-1), 0);
  loop.stop();
});

test("loop: equal elapsed time at 60 and 144 Hz", () => {
  const elapsed = (hz) => {
    const clock = scheduler(); let total = 0;
    const loop = new GameLoop({ ...clock, update: (dt) => total += dt, render() {} });
    loop.start();
    for (let i = 0; i <= hz; i++) clock.tick(i * 1000 / hz);
    loop.stop();
    return total;
  };
  assert.ok(Math.abs(elapsed(60) - elapsed(144)) < 1e-10);
});

test("loop: stop/restart inside update never creates a second chain", () => {
  const clock = scheduler(); let updates = 0; let renders = 0;
  const loop = new GameLoop({ ...clock, update() {
    if (++updates === 1) { loop.stop(); loop.start(); }
  }, render() { renders++; } });
  loop.start(); clock.tick(0);
  assert.equal(clock.pending.size, 1);
  assert.equal(renders, 0);
  clock.tick(20);
  assert.equal(updates, 2);
  assert.equal(renders, 1);
  loop.stop();
});

test("loop: failures stop execution and are reported", () => {
  const clock = scheduler(); let reported;
  const error = new Error("update failed");
  const loop = new GameLoop({ ...clock, update() { throw error; }, render() {}, onError(e) { reported = e; } });
  loop.start(); clock.tick(0);
  assert.equal(reported, error);
  assert.equal(loop.running, false);
  assert.equal(clock.pending.size, 0);
  assert.throws(() => new GameLoop({ maxDeltaTime: 0 }), /positive/);
});

function keyboard() {
  const target = new EventTarget();
  const input = new InputManager({ target });
  input.attach(); input.attach(); input.setEnabled(true);
  const key = (type, code, options = {}) => {
    const event = new Event(type, { cancelable: true });
    Object.assign(event, { code, ...options });
    target.dispatchEvent(event);
    return event;
  };
  return { target, input, key };
}

test("input: simultaneous actions, alternate bindings and repeated keydown", () => {
  const { input, key } = keyboard();
  assert.equal(key("keydown", "KeyW").defaultPrevented, true);
  assert.equal(input.wasPressed("moveUp"), true);
  input.endFrame();
  key("keydown", "KeyW", { repeat: true });
  key("keydown", "ArrowUp"); key("keydown", "Space");
  assert.equal(input.wasPressed("moveUp"), false);
  assert.deepEqual(input.getPressedActions(), ["moveUp", "shoot"]);
  key("keyup", "KeyW");
  assert.equal(input.wasReleased("moveUp"), false);
  key("keyup", "ArrowUp");
  assert.equal(input.wasReleased("moveUp"), true);
  assert.equal(input.isDown("moveUp"), false);
  input.endFrame();
  assert.equal(input.wasReleased("moveUp"), false);
  input.destroy();
});

test("input: quick tap keeps both edges until endFrame; blur and destroy clear state", () => {
  const { input, target, key } = keyboard();
  key("keydown", "Space"); key("keyup", "Space");
  assert.ok(input.wasPressed("shoot") && input.wasReleased("shoot"));
  key("keydown", "KeyA"); target.dispatchEvent(new Event("blur"));
  assert.deepEqual(input.getPressedActions(), []);
  assert.equal(input.wasPressed("shoot"), false);
  input.destroy(); input.setEnabled(true);
  assert.equal(key("keydown", "Space").defaultPrevented, false);
  assert.equal(input.isDown("shoot"), false);
});

test("input: menus, forms, disabled capture, modifiers and unknown keys remain untouched", () => {
  const { input, key } = keyboard();
  for (const target of [{ tagName: "INPUT" }, { role: "menu" }, { isContentEditable: true }]) {
    input.handleKey({ target, code: "Space", preventDefault() { assert.fail("UI event canceled"); } }, true);
  }
  assert.deepEqual(input.getPressedActions(), []);
  assert.equal(key("keydown", "KeyW", { ctrlKey: true }).defaultPrevented, false);
  assert.equal(key("keydown", "KeyX").defaultPrevented, false);
  input.setEnabled(false);
  assert.equal(key("keydown", "Space").defaultPrevented, false);
  input.destroy();
});

function scene(name, calls) {
  return {
    enter() { calls.push(`${name}:enter`); }, exit() { calls.push(`${name}:exit`); },
    update(dt) { calls.push(`${name}:update:${dt}`); }, render() { calls.push(`${name}:render`); },
  };
}

test("scenes: lifecycle order, inactive scenes, repeated transitions and unknown names", () => {
  const calls = []; const manager = new SceneManager();
  manager.register("a", scene("a", calls)); manager.register("b", scene("b", calls));
  manager.change("a"); manager.change("a"); manager.update(0.02); manager.render({});
  assert.throws(() => manager.change("missing"), /Unknown scene/);
  assert.equal(manager.currentName, "a");
  manager.change("b"); manager.update(0.03); manager.clear(); manager.update(1);
  assert.deepEqual(calls, ["a:enter", "a:update:0.02", "a:render", "a:exit", "b:enter", "b:update:0.03", "b:exit"]);
  assert.throws(() => manager.register("a", scene("a", calls)), /already registered/);
  assert.throws(() => manager.register("bad", {}), /Invalid scene/);
});

test("scenes: enter failure cleans resources and leaves no active scene", () => {
  const manager = new SceneManager(); let cleaned = false;
  manager.register("bad", { enter() { throw new Error("bad enter"); }, exit() { cleaned = true; }, update() {}, render() {} });
  assert.throws(() => manager.change("bad"), /bad enter/);
  assert.equal(cleaned, true);
  assert.equal(manager.current, null);
  assert.equal(manager.transitioning, false);
});

function assets() {
  const created = [];
  return { created, manager: new AssetManager({ baseURL: "https://example.test/repository/", createImage() {
    const image = {}; created.push(image); return image;
  } }) };
}

test("assets: simultaneous requests and aliases share one relative URL and cached image", async () => {
  const { manager, created } = assets();
  const first = manager.loadImage("first", "./assets/example.png");
  const again = manager.loadImage("first", "assets/example.png");
  const alias = manager.loadImage("alias", "assets/example.png");
  assert.equal(first, again); assert.equal(first, alias);
  assert.equal(created.length, 1);
  assert.equal(created[0].src, "https://example.test/repository/assets/example.png");
  created[0].onload();
  assert.equal(await first, manager.getImage("alias"));
  assert.equal(await manager.loadImage("first", "assets/example.png"), created[0]);
  assert.equal(manager.count, 1);
  await assert.rejects(manager.loadImage("first", "other.webp"), /already assigned/);
});

test("assets: identifiable failures, concurrent rejection and retry", async () => {
  const { manager, created } = assets();
  const first = manager.loadImage("broken", "broken.webp");
  const second = manager.loadImage("alias", "broken.webp");
  const result = assert.rejects(first, /broken.*broken.webp/);
  const aliasResult = assert.rejects(second, /Failed to load/);
  created[0].onerror(); await Promise.all([result, aliasResult]);
  assert.equal(manager.count, 0);
  assert.throws(() => manager.getImage("broken"), /not loaded/);
  const retry = manager.loadImage("broken", "broken.webp");
  created[1].onload(); await retry;
  assert.equal(manager.count, 1);
});

test("assets: batch PNG/WebP loading and unsupported formats", async () => {
  const { manager, created } = assets();
  const batch = manager.loadAll([{ id: "png", src: "a.png" }, { id: "webp", src: "b.webp" }]);
  created.forEach((image) => image.onload());
  assert.equal((await batch).length, 2);
  assert.equal(manager.count, 2);
  await assert.rejects(manager.loadImage("bad", "file.svg"), /Unsupported/);
  await assert.rejects(manager.loadImage("", "a.png"), /nonempty/);
  assert.deepEqual(await manager.loadAll([]), []);
});
