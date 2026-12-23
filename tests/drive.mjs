// Reproducible controller for campaign balance checks. Uses only steering, fire and turbo.
import { PlayScene } from "../src/scenes/PlayScene.js";
import { environmentConfig } from "../src/config/environmentConfig.js";

export function drive(seed, reaction = .15, fps = 60, { assets, sample } = {}) {
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
  const held = new Set(["shoot", "moveLeft"]);
  const presses = new Set(["shoot"]);
  const input = {
    isDown: action => held.has(action),
    wasPressed: action => presses.delete(action),
    clear() { held.clear(); presses.clear(); },
  };
  assets ??= { getImage: () => ({ naturalWidth: 353, naturalHeight: 165 }) };
  const scene = new PlayScene(assets, environmentConfig, input);
  scene.enter();
  scene.enemies.random = scene.enemies.spawn.random = random;
  let next = 0, goal = 720, time = 0, hits = 0;
  let most = 0, frame = 0;
  for (; time < 600 && !scene.result; time += 1 / fps) {
    const { player, boss, pickup, enemies, turbo } = scene;
    const shotY = scene.combat.getSpawnPoint().y;
    if (time >= next) {
      next += reaction;
      const nearest = enemies.enemies.filter(e => e.hitbox.x > player.hitbox.right)
        .sort((a, b) => a.x - b.x)[0];
      if (pickup) goal = pickup.y - 40;
      else if (boss) {
        goal = boss.y + 150;
        if (boss.state === "warn" || boss.state === "charge" || boss.buttons.length) {
          if (turbo.cooldown < .01 && boss.state === "charge" && boss.x < 980) presses.add("turbo");
          else if (boss.cast && boss.furious) goal = boss.lock > 770 ? 490 : 985;
          else goal = boss.lock > 770 ? 510 : 980;
        }
      } else if (nearest) {
        const remaining = (nearest.hitbox.x - player.hitbox.right) / nearest.speed;
        goal = nearest.hitbox.y + 70;
        if (remaining < reaction + .13 && Math.abs(goal - shotY) < 120) presses.add("turbo");
      }
    }
    held.delete("moveUp");
    held.delete("moveDown");
    if (Math.abs(goal - shotY) > 18) held.add(goal < shotY ? "moveUp" : "moveDown");
    const lives = scene.lives;
    scene.update(1 / fps);
    sample?.(scene, frame++);
    if (scene.lives < lives) hits++;
    most = Math.max(most, enemies.enemies.length);
  }
  return { won: Boolean(scene.result?.won), wave: scene.waves.currentWave,
    boss: scene.boss?.hp, seconds: Math.round(time), hits, most, kills: scene.waves.totalKills };
}
