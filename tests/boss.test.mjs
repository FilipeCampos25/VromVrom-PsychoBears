import test from "node:test";
import assert from "node:assert/strict";
import { Boss } from "../src/entities/Boss.js";
import { PlayScene } from "../src/scenes/PlayScene.js";
import { environmentConfig } from "../src/config/environmentConfig.js";

const assets = { getImage: () => ({ naturalWidth: 353, naturalHeight: 165 }) };
const player = { x: 100, right: 420, y: 700, height: 80, bottom: 780 };

test("the king telegraphs before charging, locks the lane and resets offscreen without sweeping", () => {
  for (const fps of [30, 60, 144]) {
    let alarms = 0;
    const boss = new Boss(assets, () => alarms++);
    const seen = new Set();
    let warnings = 0;
    for (let i = 0; i < fps * 10; i++) {
      const previous = boss.state;
      boss.update(1 / fps, previous === "warn" ? { ...player, y: 900 } : player);
      seen.add(boss.state);
      if (boss.state === "warn" && !boss.cast) {
        warnings++;
        assert.equal(boss.lock, 740);
      }
      if (previous === "return" && boss.state === "enter") {
        assert.equal(boss.stepDuration, 0);
        assert.equal(boss.speed, 0);
      }
    }
    assert.ok(warnings >= fps);
    assert.equal(alarms, 2);
    assert.equal(seen.size, 5);
  }
});

test("last phase sends two buttons along the announced lanes, each hits once", () => {
  const boss = new Boss(assets);
  boss.takeDamage(boss.maxHP / 2);
  let hits = 0;
  for (let i = 0; i < 600; i++) {
    boss.update(1 / 60, player);
    if (boss.buttons.length === 2) assert.deepEqual(boss.buttons.map(b => b.y + 44), boss.lanes);
    boss.checkButtons(player, () => hits++);
  }
  assert.equal(hits, 1);
});

test("turbo chips the boss, final hit starts a pausable getaway and victory locks the run", () => {
  const victories = [];
  const pressed = new Set();
  const input = { clear: () => pressed.clear(), wasPressed: key => pressed.delete(key), isDown: () => false };
  const scene = new PlayScene(assets, environmentConfig, input, undefined, null, {
    onVictory: detail => victories.push(detail),
    onPlayerDeath: () => assert.fail("defeat on victory"),
  });
  scene.enter();
  scene.waves.currentWave = 10;
  scene.waves.announce(11);
  scene.update(2);
  const boss = scene.boss;
  scene.update(.8);
  scene.player.transform.x = 1360;
  pressed.add("turbo");
  scene.update(0);
  assert.equal(boss.hp, boss.maxHP - 720);
  assert.equal(scene.lives, 3);
  boss.hp = 50;
  scene.player.transform.x = 1200;
  pressed.add("shoot");
  scene.update(0);
  scene.update(.09);
  assert.ok(scene.finale > 0);
  scene.setPaused(true);
  scene.update(5);
  assert.equal(victories.length, 0);
  scene.setPaused(false);
  scene.update(2);
  scene.update(2);
  scene.takeDamage();
  assert.equal(scene.lives, 3);
  assert.deepEqual(victories, [{ won: true, score: 8000, bonus: 8000, totalKills: 1, highestMultiplier: 1, wave: 10 }]);
  scene.restart();
  assert.equal(scene.boss, null);
  assert.equal(scene.finale, 0);
  assert.equal(scene.waves.score, 0);
});
