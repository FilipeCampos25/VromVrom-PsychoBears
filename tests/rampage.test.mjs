import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { rampageAssets, rampageConfig } from "../src/config/rampageConfig.js";
import { combatConfig } from "../src/config/combatConfig.js";
import { environmentConfig } from "../src/config/environmentConfig.js";
import { playerConfig } from "../src/config/playerConfig.js";
import { SceneManager } from "../src/core/SceneManager.js";
import { PlayScene } from "../src/scenes/PlayScene.js";
import { RampageSystem } from "../src/systems/RampageSystem.js";
import { WaveSystem } from "../src/systems/WaveSystem.js";

const decayConfig = { ...rampageConfig, decayEnabled: true };

function setup() {
  const keys = new Set();
  const input = {
    isDown: action => keys.has(action),
    wasPressed: () => false,
    clear: () => keys.clear(),
  };
  const assets = { getImage: () => ({ naturalWidth: 353, naturalHeight: 165 }) };
  const scene = new PlayScene(assets, environmentConfig, input);
  scene.enter();
  scene.update(2);
  return { scene, keys };
}

test("Rampage image manifest uses the exact supplied path names and dimensions", async () => {
  const sprites = new URL("../assets/sprites/", import.meta.url);
  assert.ok((await readdir(sprites)).includes("Rampage"));
  assert.deepEqual((await readdir(new URL("Rampage/", sprites))).sort(), ["Rampagem_bar", "Rampagem_face"]);
  assert.deepEqual(await readdir(new URL("Rampage/Rampagem_bar/", sprites)), ["rampagem.png"]);
  assert.deepEqual((await readdir(new URL("Rampage/Rampagem_face/", sprites))).sort(), ["1.png", "2.png", "3.png", "4.png"]);
  for (const [index, { src }] of [rampageAssets.frame, ...rampageAssets.portraits].entries()) {
    const png = await readFile(new URL("../" + src, import.meta.url));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], index === 0 ? [2172, 724] : [165, 165]);
  }
});

test("all Rampage thresholds, including the cap, select the specified level", () => {
  const rampage = new RampageSystem();
  for (const [points, multiplier, damage, speed, portrait] of [
    [0, 1, 50, 1, 1], [109, 1, 50, 1, 1],
    [110, 2, 55, 1.1, 1], [219, 2, 55, 1.1, 1],
    [220, 3, 60, 1.2, 2], [329, 3, 60, 1.2, 2],
    [330, 4, 70, 1.3, 2], [384, 4, 70, 1.3, 2], [385, 4, 70, 1.3, 3],
    [439, 4, 70, 1.3, 3], [440, 5, 80, 1.4, 3], [549.99, 5, 80, 1.4, 3], [550, 5, 80, 1.4, 4],
  ]) {
    rampage.points = points;
    const level = rampage.level;
    assert.deepEqual([level.multiplier, combatConfig.bulletDamage + level.bonusDamage, level.speedMultiplier, rampage.portrait],
      [multiplier, damage, speed, portrait]);
  }
  rampage.recordKill(3);
  assert.equal(rampage.points, 550);
});

test("kills apply the previous multiplier to score and credit the unmultiplied tier reward", () => {
  const rampage = new RampageSystem();
  const waves = new WaveSystem(undefined, rampage);
  waves.updateTransition(2, 0);
  let id = 0;
  const recordKill = (baseScore, tier) => waves.recordKill({
    id: ++id, baseScore, tier, wave: 1, hp: 0, active: false,
  });
  // Reach level 2 with a mix of the three tiers, including a legacy enemy without a tier.
  recordKill(100);
  assert.equal(rampage.points, 25);
  recordKill(100, 2);
  assert.equal(rampage.points, 60);
  recordKill(100, 3);
  assert.equal(rampage.points, 110);
  assert.equal(waves.score, 300);
  recordKill(80, 1);
  assert.equal(rampage.points, 135);
  assert.equal(waves.score, 460);
  assert.equal(waves.kills, 4);

  for (const [points, previousMultiplier] of [[85, 1], [195, 2], [305, 3], [415, 4], [525, 5]]) {
    rampage.points = points;
    const score = waves.score;
    recordKill(80, 999);
    assert.equal(rampage.points, points + 25);
    assert.equal(waves.score - score, 80 * previousMultiplier);
  }
});

test("decay waits four seconds, uses frame overshoot, resets on a kill and clamps at zero", () => {
  for (const fps of [30, 60, 144]) {
    const rampage = new RampageSystem(decayConfig);
    rampage.points = 450;
    for (let i = 0; i < fps * 4; i++) rampage.update(1 / fps);
    assert.ok(Math.abs(rampage.points - 450) < 1e-8);
    for (let i = 0; i < fps; i++) rampage.update(1 / fps);
    assert.ok(Math.abs(rampage.points - 440) < 1e-8);
    assert.equal(rampage.level.multiplier, 5);
    rampage.update(1 / fps);
    assert.equal(rampage.level.multiplier, 4);
  }
  const rampage = new RampageSystem(decayConfig);
  rampage.recordKill(3);
  rampage.recordKill(3);
  rampage.update(4.25);
  assert.equal(rampage.points, 97.5);
  rampage.recordKill(2);
  rampage.update(3.5);
  rampage.update(1);
  assert.equal(rampage.points, 127.5);
  rampage.update(30);
  assert.equal(rampage.points, 0);
});

test("scene applies the current speed from base values and snapshots damage for each shot", () => {
  const { scene, keys } = setup();
  keys.add("moveRight");
  keys.add("moveDown");
  for (const [points, speed, damage] of [[0, 1, 50], [110, 1.1, 55], [220, 1.2, 60],
    [330, 1.3, 70], [440, 1.4, 80], [50, 1, 50]]) {
    scene.rampage.points = points;
    const { x, y } = scene.player;
    scene.update(.01);
    assert.ok(Math.abs(scene.player.x - x - playerConfig.speedX * speed * .01 / Math.SQRT2) < 1e-8);
    assert.ok(Math.abs(scene.player.y - y - playerConfig.speedY * speed * .01 / Math.SQRT2) < 1e-8);
    scene.combat.spawn();
    assert.equal(scene.combat.bullets.at(-1).damage, damage);
  }
  scene.rampage.points = 440;
  scene.combat.spawn();
  const bullet = scene.combat.bullets.at(-1);
  scene.combat.bullets = [bullet];
  scene.rampage.points = 0;
  const enemy = scene.enemies.create();
  enemy.transform.x = bullet.x + 50 - enemy.config.hitbox.offsetX;
  enemy.transform.y = bullet.y - enemy.config.hitbox.offsetY - 10;
  bullet.update(.1);
  enemy.update(.1);
  enemy.stepDuration = .1;
  scene.combat.resolveHits([enemy], scene.waves, scene.viewport.width);
  assert.equal(enemy.hp, enemy.maxHP - 80);
  assert.equal(scene.combat.config.bulletDamage, 50);
  assert.equal(scene.player.speedX, playerConfig.speedX);
  assert.equal(scene.player.speedY, playerConfig.speedY);
});

test("only new vulnerable contacts penalize Rampage, with score and kills untouched", () => {
  const { scene } = setup();
  const enemy = scene.enemies.create();
  enemy.speed = 0;
  const contactX = scene.player.hitbox.x - enemy.config.hitbox.offsetX;
  enemy.transform.x = contactX;
  enemy.transform.y = scene.player.hitbox.y - enemy.config.hitbox.offsetY;
  scene.rampage.points = 250;
  scene.update(.01);
  assert.equal(scene.collisions.contacts.has(enemy), true);
  assert.equal(scene.rampage.points, 175);
  scene.update(.01);
  assert.equal(scene.rampage.points, 175);
  enemy.transform.x += 600;
  scene.update(.01);
  enemy.transform.x = contactX;
  scene.update(.01);
  scene.update(1.5);
  assert.equal(scene.lives, 2);
  assert.equal(scene.rampage.points, 175);
  enemy.transform.x += 600;
  scene.update(0);
  enemy.transform.x = contactX;
  scene.update(0);
  assert.equal(scene.lives, 1);
  assert.equal(scene.rampage.points, 100);
  assert.equal(scene.waves.score, 0);
  assert.equal(scene.waves.kills, 0);
  assert.equal(enemy.hp, enemy.maxHP);
});

test("wave changes keep Rampage and the decay clock, while a new match resets both", () => {
  const { scene } = setup();
  scene.rampage.config = decayConfig;
  for (let i = 0; i < scene.waves.definition.requiredKills; i++) {
    const enemy = scene.enemies.create();
    enemy.takeDamage(enemy.maxHP);
    scene.waves.recordKill(enemy);
    scene.enemies.cleanup();
  }
  const score = scene.waves.score;
  const points = scene.rampage.points;
  scene.update(0);
  scene.rampage.update(3);
  scene.update(1);
  assert.equal(scene.waves.banner, "WAVE 02");
  assert.equal(scene.waves.currentWave, 1);
  assert.equal(scene.rampage.timeUntilDecay, 1);
  scene.update(1);
  assert.equal(scene.waves.currentWave, 2);
  assert.equal(scene.enemies.create().wave, 2);
  assert.equal(scene.waves.score, score);
  assert.equal(scene.rampage.points, points);
  scene.rampage.update(1.5);
  assert.equal(scene.rampage.points, points - 5);
  scene.restart();
  assert.equal(scene.rampage.points, 0);
  assert.equal(scene.rampage.timeUntilDecay, 4);
  assert.equal(scene.waves.currentWave, 1);
  assert.equal(scene.waves.score, 0);
  assert.equal(scene.waves.kills, 0);
});

test("scene transitions do not advance Rampage until the scene becomes active", () => {
  const { scene } = setup();
  const enter = scene.enter.bind(scene);
  scene.enter = () => {
    enter();
    scene.rampage.config = decayConfig;
    scene.waves.updateTransition(2, 0);
    scene.rampage.recordKill(1);
    scene.rampage.update(4);
  };
  const scenes = new SceneManager(() => scenes.update(1));
  scenes.register("play", scene);
  scenes.change("play");
  assert.equal(scene.rampage.points, 25);
  scenes.update(1);
  assert.equal(scene.rampage.points, 15);
});
