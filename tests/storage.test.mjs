import test from "node:test";
import assert from "node:assert/strict";
import { StorageManager } from "../src/core/StorageManager.js";

test("personal best survives reload, lower scores and sound changes", () => {
  const saved = new Map();
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: key => saved.get(key),
    setItem: (key, value) => saved.set(key, value),
  } });
  const first = new StorageManager();
  assert.equal(first.record(23450), true);
  assert.equal(first.record(12340), false);
  first.muted = true;
  first.save();
  const second = new StorageManager();
  assert.equal(second.best, 23450);
  assert.equal(second.muted, true);
  saved.set(first.key, "{");
  assert.equal(new StorageManager().best, 0);
  delete globalThis.localStorage;
});

test("storage denied by the browser leaves session records available", () => {
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    get() { throw new Error("Unavailable"); },
  });
  const session = new StorageManager();
  assert.equal(session.record(900), true);
  assert.equal(session.best, 900);
  delete globalThis.localStorage;
});
