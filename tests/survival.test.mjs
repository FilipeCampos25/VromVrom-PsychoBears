import assert from "node:assert/strict";
import test from "node:test";
import { combatConfig } from "../src/config/combatConfig.js";
import { environmentConfig } from "../src/config/environmentConfig.js";
import { gameConfig } from "../src/config/gameConfig.js";
import { playerConfig } from "../src/config/playerConfig.js";
import { rampageConfig } from "../src/config/rampageConfig.js";
import { PlayScene } from "../src/scenes/PlayScene.js";

function setup(options) {
  const held = new Set();
  const pressed = new Set();
  const input = {
    isDown: (action) => held.has(action),
    wasPressed: (action) => pressed.delete(action),
    clear() { held.clear(); pressed.clear(); },
  };
  const assets = { getImage: () => ({ naturalWidth: 353, naturalHeight: 165 }) };
  const scene = new PlayScene(assets, environmentConfig, input, undefined, null, options);
  scene.enter();
  return { scene, held, pressed };
}

function contact(scene, roll) {
  scene.enemies.random = () => roll;
  const enemy = scene.enemies.create();
  enemy.speed = 0;
  enemy.transform.x = scene.player.hitbox.x - enemy.config.hitbox.offsetX;
  enemy.transform.y = scene.player.hitbox.y - enemy.config.hitbox.offsetY;
  return enemy;
}

function kill(scene, enemy = scene.enemies.create()) {
  enemy.takeDamage(enemy.hp);
  scene.waves.recordKill(enemy);
  scene.enemies.cleanup();
}

test("simultaneous contacts from three tiers cost one life and one Rampage penalty", () => {
  const { scene } = setup();
  assert.equal(scene.lives, 3);
  scene.waves.announce(4);
  scene.update(2);
  const enemies = [contact(scene, .1), contact(scene, .5), contact(scene, .9)];
  assert.deepEqual(enemies.map(({ tier }) => tier), [1, 2, 3]);
  scene.rampage.points = 200;
  scene.update(0);
  assert.equal(scene.collisions.contacts.size, 3);
  assert.deepEqual([scene.lives, scene.rampage.points, scene.invulnerabilityRemaining], [2, 125, 1.5]);
  scene.update(1.49);
  scene.takeDamage();
  assert.deepEqual([scene.lives, scene.rampage.points], [2, 125]);
  scene.update(.01);
  assert.equal(scene.invulnerabilityRemaining, 0);
  assert.equal(scene.lives, 2);
  enemies[2].transform.x += 600;
  scene.update(0);
  enemies[2].transform.x -= 600;
  scene.update(0);
  assert.deepEqual([scene.lives, scene.rampage.points], [1, 50]);
  scene.update(1.5);
  enemies[2].transform.x += 600;
  scene.update(0);
  enemies[2].transform.x -= 600;
  scene.update(0);
  assert.deepEqual([scene.lives, scene.rampage.points, scene.invulnerabilityRemaining], [0, 0, 0]);
  assert.equal(scene.result.wave, 4);
});

test("invulnerability uses gameplay time, allows movement and shots, and freezes with pause", () => {
  const { scene, held, pressed } = setup();
  scene.update(2);
  scene.takeDamage();
  held.add("moveRight");
  pressed.add("shoot");
  const startX = scene.player.x;
  scene.update(.125);
  assert.equal(scene.player.x, startX + playerConfig.speedX * .125);
  assert.equal(scene.combat.bullets.length, 1);
  assert.ok(Math.abs(scene.playerOpacity - gameConfig.player.blinkMinOpacity) < 1e-10);
  const remaining = scene.invulnerabilityRemaining;
  const opacity = scene.playerOpacity;
  pressed.add("pause");
  scene.update(.1);
  scene.update(10);
  scene.takeDamage();
  assert.deepEqual([scene.lives, scene.invulnerabilityRemaining, scene.playerOpacity], [2, remaining, opacity]);
  pressed.add("pause");
  scene.update(.1);
  scene.update(remaining);
  assert.equal(scene.invulnerabilityRemaining, 0);
  assert.equal(scene.playerOpacity, 1);
});

test("wave transitions preserve lives and aggregate kills while advancing invulnerability", () => {
  const { scene, pressed } = setup();
  scene.update(2);
  scene.takeDamage();
  const required = scene.waves.definition.requiredKills;
  for (let i = 0; i < required; i++) kill(scene);
  scene.update(0);
  assert.equal(scene.waves.banner, "WAVE 02");
  scene.update(.75);
  assert.equal(scene.invulnerabilityRemaining, .75);
  const transition = scene.waves.transitionRemaining;
  pressed.add("pause");
  scene.update(0);
  scene.update(10);
  assert.equal(scene.waves.transitionRemaining, transition);
  assert.equal(scene.invulnerabilityRemaining, .75);
  pressed.add("pause");
  scene.update(0);
  scene.update(transition);
  kill(scene);
  assert.deepEqual([scene.waves.currentWave, scene.lives, scene.invulnerabilityRemaining,
    scene.waves.kills, scene.waves.totalKills], [2, 2, 0, 1, required + 1]);
});

test("survival settings apply at different frame rates and Game Over can stop a wave announcement", () => {
  for (const fps of [30, 60, 144]) {
    const { scene } = setup({
      survival: { ...gameConfig.player, initialLives: 2, maxLives: 2, invulnerabilityDuration: .5 },
    });
    assert.equal(scene.lives, 2);
    scene.takeDamage();
    for (let i = 0; i < fps / 2 - 1; i++) scene.update(1 / fps);
    scene.takeDamage();
    assert.equal(scene.lives, 1);
    scene.update(1 / fps);
    scene.takeDamage();
    const remaining = scene.waves.transitionRemaining;
    scene.update(2);
    assert.equal(scene.lives, 0);
    assert.equal(scene.result.wave, 1);
    assert.equal(scene.waves.transitionRemaining, remaining);
    assert.equal(scene.waves.canSpawn, false);
  }
});

test("death locks the result exactly once and restart replaces all gameplay state", () => {
  const deaths = [];
  const { scene, pressed, held } = setup({ onPlayerDeath: (result) => deaths.push(result) });
  scene.update(2);
  scene.enemies.random = () => 0;
  const required = scene.waves.definition.requiredKills;
  for (let i = 0; i < required; i++) kill(scene);
  scene.update(0);
  scene.update(2);
  for (let i = 0; i < 8; i++) {
    scene.enemies.random = () => .99;
    kill(scene);
  }
  const { player, waves, rampage, enemies, combat, collisions } = scene;
  rampage.config = { ...rampageConfig, decayEnabled: true };
  const survivor = enemies.create();
  survivor.speed = 0;
  // Isolate the scripted damage sequence from time-based random contacts.
  enemies.update(0); // Synchronize the new wave before overriding its timer.
  enemies.spawn.remaining = 10;
  scene.takeDamage();
  scene.update(1.5);
  scene.takeDamage();
  scene.update(1.5);
  combat.spawn();
  const bullet = combat.bullets[0];
  scene.takeDamage();

  const final = { score: waves.score, wave: 2, totalKills: required + 8, highestMultiplier: 5 };
  assert.deepEqual(scene.result, final);
  assert.ok(Object.isFrozen(scene.result));
  assert.equal(scene.capturesInput, false);
  assert.equal(scene.invulnerabilityRemaining, 0);
  assert.ok(rampage.level.multiplier < final.highestMultiplier);
  const frozen = [player.x, bullet.age, enemies.spawn.remaining, rampage.points, rampage.timeUntilDecay];
  held.add("moveRight");
  pressed.add("shoot");
  scene.update(10);
  scene.takeDamage();
  assert.equal(enemies.create(), undefined);
  survivor.takeDamage(survivor.hp);
  waves.recordKill(survivor);
  waves.updateTransition(10, 0);
  rampage.recordKill(3);
  rampage.update(10);
  combat.spawn();
  assert.equal(combat.bullets.length, 1);
  assert.deepEqual(deaths, [final]);
  assert.deepEqual([waves.score, waves.currentWave, waves.totalKills, scene.lives], [final.score, 2, final.totalKills, 0]);
  assert.deepEqual([player.x, bullet.age, enemies.spawn.remaining, rampage.points, rampage.timeUntilDecay], frozen);

  scene.restart();
  collisions.onPlayerHit();
  assert.deepEqual([scene.lives, scene.waves.score, scene.waves.currentWave, scene.waves.kills,
    scene.waves.totalKills, scene.rampage.points, scene.rampage.highestMultiplier,
    scene.rampage.level.multiplier, scene.invulnerabilityRemaining], [3, 0, 1, 0, 0, 0, 1, 1, 0]);
  assert.equal(scene.result, null);
  assert.equal(scene.paused, false);
  assert.equal(scene.capturesInput, true);
  assert.equal(scene.enemies.enemies.length, 0);
  assert.equal(scene.combat.bullets.length, 0);
  assert.equal(scene.combat.untilNext, 0);
  assert.equal(scene.waves.transitionRemaining, scene.waves.config.transitionDuration);
  assert.equal(scene.enemies.spawn.remaining, scene.waves.definition.spawnInterval);
  assert.equal(scene.rampage.timeUntilDecay, rampageConfig.decayDelay);
  assert.equal(scene.player.speedX * scene.rampage.level.speedMultiplier, playerConfig.speedX);
  assert.equal(scene.player.speedY * scene.rampage.level.speedMultiplier, playerConfig.speedY);
  assert.equal(scene.combat.config.bulletDamage + scene.rampage.level.bonusDamage, combatConfig.bulletDamage);
  assert.equal(held.size + pressed.size, 0);
});

test("turbo converts simultaneous contacts to kills, observes cooldown and resets", () => {
  const { scene, pressed } = setup();
  scene.update(2);
  contact(scene, .1);
  contact(scene, .3);
  pressed.add("turbo");
  scene.update(0);
  assert.deepEqual([scene.lives, scene.waves.kills, scene.waves.score], [3, 2, 200]);
  scene.setPaused(true);
  scene.update(10);
  assert.equal(scene.turbo.cooldown, 4.5);
  scene.setPaused(false);
  scene.update(.6);
  pressed.add("turbo");
  contact(scene, .1);
  scene.update(0);
  assert.equal(scene.lives, 2);
  scene.restart();
  assert.equal(scene.turbo.cooldown, 0);
  assert.equal(scene.fx.sparks.length, 0);
});

test("even wave heart restores one life or scores once at full health", () => {
  for (const lives of [2, 3]) {
    const { scene } = setup();
    scene.waves.announce(2);
    scene.update(2);
    scene.lives = lives;
    while (scene.waves.canSpawn) kill(scene);
    scene.update(0);
    const score = scene.waves.score;
    scene.player.transform.y = 530;
    scene.update(1.95);
    scene.update(.05);
    assert.equal(scene.lives, 3);
    assert.equal(scene.waves.score, score + (lives === 3 ? 750 : 0));
    assert.equal(scene.pickup, null);
  }
});
