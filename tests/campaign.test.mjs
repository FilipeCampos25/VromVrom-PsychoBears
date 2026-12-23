import test from "node:test";
import assert from "node:assert/strict";
import { drive } from "./drive.mjs";

test("a full run using only player actions can win at 30, 60 and 144 FPS", () => {
  for (const fps of [30, 60, 144]) {
    const result = drive(2, .15, fps);
    assert.ok(result.won, JSON.stringify({ fps, result }));
    assert.ok(result.seconds > 120 && result.seconds < 230);
    assert.ok(result.kills >= 103 && result.most <= 15);
    assert.equal(result.boss, 0);
  }
});

test("late reactions expose the driver to a real defeat before the boss", () => {
  const result = drive(1, .7, 30);
  assert.ok(!result.won && result.hits >= 3 && result.wave < 10);
});
