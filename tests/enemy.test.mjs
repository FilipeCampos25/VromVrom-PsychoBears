import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { enemyConfig as config } from '../src/config/enemyConfig.js';
import { combatConfig } from '../src/config/combatConfig.js';
import { playerConfig } from '../src/config/playerConfig.js';
import { environmentConfig } from '../src/config/environmentConfig.js';
import { Enemy } from '../src/entities/Enemy.js';
import { Bullet } from '../src/entities/Bullet.js';
import { PlayerCar } from '../src/entities/PlayerCar.js';
import { EnemySystem } from '../src/systems/EnemySystem.js';
import { WaveSystem } from '../src/systems/WaveSystem.js';
import { CombatSystem } from '../src/systems/CombatSystem.js';
import { PlayScene } from '../src/scenes/PlayScene.js';

const assets = { getImage: () => ({ width: 353, height: 165, naturalWidth: 353, naturalHeight: 165 }) };
const input = { clearVersion: 0, clear() { this.clearVersion++; }, isDown: () => false, wasPressed: () => false };
const bounds = environmentConfig.roadBounds;
const viewport = { width: 1920, height: 1080 };
function setup(random = () => .5, settings = config) {
  const player = new PlayerCar(assets, bounds), waves = new WaveSystem();
  waves.updateTransition(2, 0);
  const enemies = new EnemySystem(assets, bounds, player, combatConfig, waves, viewport, settings, random);
  return { player, waves, enemies, combat: new CombatSystem(player) };
}
function target(x = 600, y = 600) { return new Enemy(1, x, y, 1, [{}, {}], config); }
function sweep(combat, enemy, dt = .1, x = 400, y = 650) {
  const bullet = new Bullet(x, y, combatConfig.bullet);
  enemy.update(dt); enemy.stepDuration = dt; bullet.update(dt);
  combat.bullets = [bullet]; return bullet;
}

test('six case-sensitive PNG paths exist, original 165x165, ordered independent pairs', async () => {
  assert.equal(config.assets.length, 6);
  for (const asset of config.assets) {
    const data = await readFile(new URL('../' + asset.src, import.meta.url));
    assert.equal(data.readUInt32BE(16), 165); assert.equal(data.readUInt32BE(20), 165);
  }
  assert.equal(new Set(config.assets.map(a => a.id)).size, 6);
});
test('spawn starts beyond viewport; continuous random Y fits road and reachable muzzle range', () => {
  let value = 0;
  const { enemies } = setup(() => value);
  const positions = [];
  for (let i = 0; i < 15; i++) {
    value = i / 15;
    const e = enemies.create(); positions.push(e.y);
    assert.equal(e.x, 1970);
    assert.ok(e.y >= bounds.top + config.verticalMargin);
    assert.ok(e.y + e.visual.height <= bounds.bottom - config.verticalMargin);
    const maxShot = bounds.bottom - playerConfig.hitbox.height - playerConfig.hitbox.offsetY + combatConfig.spawn.offsetY * playerConfig.visual.height;
    assert.ok(e.hitbox.y <= maxShot);
  }
  assert.equal(new Set(positions).size, 15);
  assert.equal(enemies.create(), undefined);
  assert.equal(new Set(enemies.enemies.map(e => e.id)).size, 15);
});
test('movement, spawn residuals and two-frame animation agree at 30/60/144 FPS', () => {
  const states = [30, 60, 144].map(fps => {
    const { enemies } = setup(() => .99);
    for (let i = 0; i < fps * 3; i++) { enemies.update(1/fps); enemies.cleanup(); }
    return enemies.enemies.map(e => [e.x, e.y, e.animator.frameIndex, e.animator.elapsed]);
  });
  for (const state of states.slice(1)) for (let i=0;i<state.length;i++) for(let j=0;j<4;j++)
    assert.ok(Math.abs(state[i][j] - states[0][i][j]) < 1e-8);
  const e = target(); e.update(.25); assert.equal(e.animator.frameIndex, 1);
  e.update(.25); assert.equal(e.animator.frameIndex, 0); assert.equal(e.y,600); assert.equal(e.x,150);
  const phased = new Enemy(2,0,0,1,[{},{}],config,.75); assert.equal(phased.animator.frameIndex,1);
});
test('a scheduled spawn rolls one to three enemies with short staggered arrivals', () => {
  for (const [roll, count] of [[.749, 1], [.75, 2], [.95, 3]]) {
    const { enemies, waves } = setup(() => roll);
    enemies.update(2.49);
    assert.equal(enemies.enemies.length, 0);
    enemies.update(.06);
    assert.equal(enemies.enemies.length, 1);
    assert.ok(Math.abs(enemies.enemies[0].stepDuration - .05) < 1e-8);
    enemies.update(.04);
    assert.equal(enemies.enemies.length, 1);
    enemies.update(.61);
    assert.equal(enemies.enemies.length, count);
    for (const [index, enemy] of enemies.enemies.entries()) {
      assert.equal(enemy.wave, waves.currentWave);
      assert.ok(enemy.y >= enemies.spawn.minY && enemy.y <= enemies.spawn.maxY);
      assert.equal(enemy.y, enemies.enemies[0].y);
      if (index) {
        const gap = (enemy.x - enemies.enemies[index - 1].x) / enemy.speed;
        assert.ok(gap >= .15 && gap <= .35);
      }
    }
  }
});
test('a burst rolls each tier independently and respects the active enemy limit', () => {
  const rolls = [.99, .1, .5, .5, .5, .5, .6, .5, .5, .95, .5, .5];
  const { enemies, waves } = setup(() => rolls.shift() ?? .99);
  waves.announce(4);
  waves.updateTransition(2, 0);
  enemies.update(1.9);
  assert.equal(enemies.enemies.length, 1);
  enemies.update(.5);
  assert.deepEqual(enemies.enemies.map(({ tier }) => tier), [1, 2, 3]);
  while (enemies.enemies.length < config.maxActiveEnemies - 1) enemies.create();
  enemies.update(1.4);
  assert.equal(enemies.enemies.length, config.maxActiveEnemies);
  enemies.update(1.9);
  assert.equal(enemies.enemies.length, config.maxActiveEnemies);
});
test('pending arrivals are discarded when a wave reaches its kill limit', () => {
  const { enemies, waves } = setup(() => .99);
  enemies.update(2.5);
  for (let i = 0; i < waves.definition.requiredKills; i++) {
    const enemy = enemies.enemies[0] ?? enemies.create();
    enemy.takeDamage(enemy.hp);
    waves.recordKill(enemy);
    enemies.cleanup();
  }
  enemies.update(.7);
  assert.equal(enemies.enemies.length, 0);
  waves.updateTransition(0, 0);
  waves.updateTransition(2, 0);
  assert.equal(waves.currentWave, 2);
  enemies.update(.7);
  assert.equal(enemies.enemies.length, 0);
});
test('five hits at 50 HP kill once, consume each projectile, no points for individual hits', () => {
  const { combat, waves } = setup(); const e = target();
  for(let i=1;i<=5;i++) {
    e.transform.x = 600;
    const b = sweep(combat,e);
    combat.resolveHits([e],waves,1920);
    assert.equal(e.hp,250-50*i); assert.equal(b.active,false);
    assert.equal(waves.score,i===5?100:0);
    combat.resolveHits([e],waves,1920); assert.equal(e.hp,250-50*i);
  }
  assert.equal(e.active,false); assert.equal(waves.kills,1);
  assert.equal(e.takeDamage(50),false); assert.equal(waves.score,100);
});
test('relative sweep hits nearest target, respects Y, lifetime and collision before viewport culling', () => {
  const { combat, waves } = setup(); const near=target(600), far=target(800);
  sweep(combat,near,.3); far.update(.3); far.stepDuration=.3;
  combat.resolveHits([far,near],waves,1920); assert.equal(near.hp,200); assert.equal(far.hp,250);
  sweep(combat,near,.1,400,200); combat.resolveHits([near],waves,1920); assert.equal(near.hp,200);
  const edge = target(1800);
  combat.bullets = [new Bullet(1700,650,combatConfig.bullet)]; edge.update(.1); edge.stepDuration=.1;
  combat.update(.1,input,1920,1080,[edge],waves);
  assert.equal(edge.hp,200); assert.equal(combat.bullets.length,0);
  const expired = target(600); const b=sweep(combat,expired); b.age=2;
  combat.resolveHits([expired],waves,1920); assert.equal(expired.hp,250);
});
test('newly born bullets do not sweep against enemy positions before their birth', () => {
  const { combat, waves } = setup(); const e=target(600);
  e.update(1); e.stepDuration=1;
  const b=new Bullet(500,650,combatConfig.bullet); b.update(0); combat.bullets=[b];
  combat.resolveHits([e],waves,1920); assert.equal(e.hp,250);
});
test('escape removes entity without reward; overlap never changes player or other enemy', () => {
  const { player,enemies,waves }=setup(); const a=enemies.create(), b=enemies.create();
  const before=JSON.stringify(player.transform);
  a.transform.x=player.x; a.transform.y=player.y; b.transform.x=a.x; b.transform.y=a.y;
  enemies.update(.01); assert.equal(a.x,b.x); assert.equal(JSON.stringify(player.transform),before);
  assert.equal('hp' in player,false);
  a.transform.x=-a.visual.width-1; enemies.cleanup();
  assert.equal(enemies.enemies.length,1); assert.equal(waves.score,0); assert.equal(waves.kills,0);
});
test('restart clears score, wave, kills, bullets, enemies and input; scene render keeps layer order', () => {
  const scene=new PlayScene(assets,environmentConfig,input); scene.enter();
  scene.update(2);
  const killed = scene.enemies.create();
  killed.takeDamage(killed.maxHP);
  scene.waves.recordKill(killed);
  scene.enemies.create(); scene.combat.spawn();
  scene.restart(); assert.equal(scene.waves.score,0); assert.equal(scene.waves.currentWave,1);
  assert.equal(scene.waves.kills,0); assert.equal(scene.enemies.enemies.length,0); assert.equal(scene.combat.bullets.length,0);
  assert.equal(scene.waves.banner, 'WAVE 01');
  assert.equal(scene.enemies.spawn.remaining, 2.5);
  assert.equal(scene.enemies.nextId, 1);
  const calls=[];
  scene.environment.renderBehindEntities=()=>calls.push('back');
  scene.environment.renderInFrontOfEntities=()=>calls.push('snow');
  scene.player.render=()=>calls.push('player');
  scene.combat.render=()=>calls.push('bullets');
  const renderer = {
    fillRect() { assert.fail('Unexpected wave background'); },
    drawText(label, x, y, { align }) {
      assert.equal(label, 'WAVE 01');
      assert.equal(x, viewport.width / 2);
      assert.equal(align, 'center');
      calls.push('wave');
    },
  };
  scene.render(renderer);
  assert.deepEqual(calls, ['back','player','bullets','snow','wave']);
  calls.length = 0;
  scene.update(2);
  const e=scene.enemies.create(); e.transform.y=500; e.render=()=>calls.push('enemy');
  scene.render(renderer);
  assert.deepEqual(calls,['back','enemy','player','bullets','snow']);
});
