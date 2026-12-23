import assert from "node:assert/strict";
import test from "node:test";
import { waveConfig } from "../src/config/waveConfig.js";
import { environmentConfig } from "../src/config/environmentConfig.js";
import { PlayScene } from "../src/scenes/PlayScene.js";
import { EnemySystem } from "../src/systems/EnemySystem.js";
import { RampageSystem } from "../src/systems/RampageSystem.js";
import { WaveSystem } from "../src/systems/WaveSystem.js";

const expectedWaves = [
  [7, 1.80, [100, 0, 0]], [9, 1.70, [75, 25, 0]], [9, 1.60, [50, 50, 0]],
  [10, 1.50, [40, 40, 20]], [10, 1.42, [30, 50, 20]], [10, 1.35, [15, 50, 35]],
  [11, 1.25, [15, 35, 50]], [11, 1.15, [15, 15, 70]], [12, 1.08, [10, 10, 80]],
  [13, 1.00, [0, 0, 100]],
];
const expectedPaces = [1, 1, 1.03, 1.03, 1.03, 1.06, 1.06, 1.06, 1.09, 1.09];
const assets = { getImage: (id) => ({ id, naturalWidth: 353, naturalHeight: 165 }) };

function setup(onWavesComplete) {
  const input = { clear() {}, isDown: () => false, wasPressed: () => false };
  const scene = new PlayScene(assets, environmentConfig, input, undefined, null, { onWavesComplete });
  scene.enter();
  return scene;
}

function kill(scene, enemy = scene.enemies.create()) {
  assert.equal(enemy.takeDamage(enemy.hp), true);
  scene.waves.recordKill(enemy);
  scene.enemies.cleanup();
  return enemy;
}

test("all ten spawn distributions and effective tier stats match the balance table", () => {
  const { player, combat, viewport } = setup();
  assert.equal(waveConfig.waves.length, expectedWaves.length);
  for (const [index, [, , distribution]] of expectedWaves.entries()) {
    const rampage = new RampageSystem();
    const waves = new WaveSystem(waveConfig, rampage);
    waves.announce(index + 1);
    waves.updateTransition(2, 0);
    let roll = 0;
    const enemies = new EnemySystem(assets, player.bounds, player, combat.config, waves, viewport,
      undefined, () => roll);
    const counts = [0, 0, 0];
    const rewarded = new Set();
    for (let sample = 0; sample < 100; sample++) {
      roll = (sample + 0.5) / 100;
      const enemy = enemies.create();
      const tier = enemy.tier - 1;
      counts[tier]++;
      const boosted = index >= 8;
      assert.equal(enemy.hp, [250, 350, 500][tier] * (boosted ? 1.08 : 1));
      const expectedSpeed = [1, 1.15, 1.3][tier] * expectedPaces[index];
      assert.ok(Math.abs(enemy.speed / 900 - expectedSpeed) < 1e-10);
      assert.equal(enemy.baseScore, [100, 200, 300][tier]);
      assert.equal(enemy.animator.frames[0].id, `enemy-${enemy.tier}-1`);
      if (!rewarded.has(tier)) {
        const score = waves.score;
        const points = rampage.points;
        const multiplier = rampage.level.multiplier;
        enemy.takeDamage(enemy.hp);
        waves.recordKill(enemy);
        assert.equal(waves.score - score, enemy.baseScore * multiplier);
        assert.equal(rampage.points - points, [25, 35, 50][tier]);
        rewarded.add(tier);
      }
      enemy.transform.x = -enemy.visual.width - 1;
      enemies.cleanup();
    }
    assert.deepEqual(counts, distribution, `wave ${index + 1}`);
  }
});

test("each wave gates spawning and progression by its own elapsed interval and kills", () => {
  const completion = [];
  const scene = setup((result) => completion.push(result));
  const { waves, enemies, rampage } = scene;
  enemies.random = () => .5;
  waves.score = 50_000;
  let previousEnemy;
  for (const [index, [required, interval]] of expectedWaves.entries()) {
    const wave = index + 1;
    const banner = `WAVE ${String(wave).padStart(2, "0")}`;
    assert.equal(waves.banner, banner);
    scene.update(1.99);
    assert.equal(waves.banner, banner);
    assert.equal(enemies.create(), undefined);
    scene.update(.01);
    assert.equal(waves.currentWave, wave);
    if (previousEnemy) waves.recordKill(previousEnemy);
    assert.equal(waves.kills, 0);
    assert.equal(waves.banner, "");
    scene.update(interval - .01);
    assert.equal(enemies.enemies.length, 0);
    const { road, layers } = scene.environment;
    const { distance, segmentNumber } = road;
    const firstWidth = road.segments[0].width;
    const buildings = layers.find(({ id }) => id === "buildings");
    const sceneryOffset = buildings.offsetX;
    scene.update(.01);
    const traveled = road.distance - distance + (road.segmentNumber - segmentNumber) * firstWidth;
    assert.ok(Math.abs(traveled - 7.5 * expectedPaces[index]) < 1e-8);
    const sceneryTravel = (sceneryOffset - buildings.offsetX + buildings.width) % buildings.width;
    assert.ok(Math.abs(sceneryTravel - .9) < 1e-8);
    assert.equal(enemies.enemies.length, 1);
    const escaped = enemies.enemies[0];
    escaped.transform.x = -escaped.visual.width - 1;
    scene.update(0);
    waves.recordKill(escaped);
    assert.equal(waves.kills, 0);

    for (let i = 1; i < required; i++) kill(scene);
    assert.equal(waves.kills, required - 1);
    assert.equal(waves.canSpawn, true);
    const extra = enemies.create();
    const escapeDuringDrain = enemies.create();
    const thresholdEnemy = kill(scene);
    assert.equal(waves.kills, required);
    const score = waves.score;
    const points = rampage.points;
    waves.recordKill(thresholdEnemy);
    assert.deepEqual([waves.kills, waves.score, rampage.points], [required, score, points]);
    scene.update(.25);
    assert.equal(waves.banner, "");
    assert.equal(enemies.create(), undefined);
    assert.equal(escapeDuringDrain.active, true);
    const multiplier = rampage.level.multiplier;
    kill(scene, extra);
    previousEnemy = extra;
    assert.equal(waves.kills, required + 1);
    assert.equal(waves.score, score + extra.baseScore * multiplier);
    escapeDuringDrain.transform.x = -escapeDuringDrain.visual.width - 1;
    scene.update(0);
    assert.deepEqual([waves.currentWave, enemies.enemies.length], [wave, 0]);
    assert.equal(completion.length, 0);
  }
  assert.equal(waves.banner, "BOSS FIGHT");
  const summary = { wave: 10, kills: 14, score: waves.score, rampagePoints: rampage.points };
  scene.update(1.99);
  assert.equal(waves.banner, "BOSS FIGHT");
  assert.equal(completion.length, 0);
  scene.update(.01);
  scene.update(4);
  assert.deepEqual(completion, [summary]);
  assert.equal(enemies.enemies.length, 0);
  scene.restart();
  assert.equal(scene.waves.paceMultiplier, 1);
  assert.deepEqual([scene.waves.banner, scene.waves.score, scene.waves.kills, scene.rampage.points],
    ["WAVE 01", 0, 0, 0]);
});

test("logging follows transitions and multiplier changes without emitting on quiet updates", () => {
  const logs = [];
  const log = (...event) => logs.push(event);
  const rampage = new RampageSystem(undefined, log);
  const waves = new WaveSystem(undefined, rampage, log);
  const { player, combat, viewport } = setup();
  const enemies = new EnemySystem(assets, player.bounds, player, combat.config, waves, viewport);
  waves.updateTransition(2, 0);
  for (let i = 0; i < waves.definition.requiredKills; i++) kill({ waves, enemies });
  waves.updateTransition(0, 0);
  const events = logs.map(([event]) => event);
  assert.equal(events.filter((event) => event === "enemy-spawned").length, 7);
  assert.equal(events.filter((event) => event === "elimination").length, 7);
  assert.equal(events.filter((event) => event === "rampage-multiplier").length, 1);
  assert.deepEqual(events.slice(-2), ["wave-completed", "transition"]);
  enemies.update(0.5);
  rampage.update(0.5);
  assert.equal(logs.length, events.length);
});
