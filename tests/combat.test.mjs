import test from 'node:test';
import assert from 'node:assert/strict';
import { CombatSystem } from '../src/systems/CombatSystem.js';
import { AnimationSystem } from '../src/systems/AnimationSystem.js';
import { Bullet } from '../src/entities/Bullet.js';
import { combatConfig as config } from '../src/config/combatConfig.js';
import { Renderer } from '../src/core/Renderer.js';
import { InputManager } from '../src/core/InputManager.js';
const near = (a,b) => assert.ok(Math.abs(a-b)<1e-7, `${a} != ${b}`);
function setup(c = config) {
  const player = { x: 100, y: 200, visual: {width: 353, height:165}, animationSystem: new AnimationSystem(),
    localToScreen(x,y) {return {x:this.x+x*this.visual.width,y:this.y+y*this.visual.height};} };
  const input = new InputManager({target:{}}); input.setEnabled(true);
  const combat = new CombatSystem(player,c);
  const step = (dt) => {combat.update(dt,input,1920,1080); input.endFrame();};
  const press = () => {input.down.add('Space'); input.pressed.add('shoot');};
  const release = () => input.down.delete('Space');
  return {player,input,combat,step,press,release};
}
test('quick tap between updates: one bullet and 1 -> 2 -> 1, restart on new tap',()=>{
  const s=setup(); s.press(); s.release(); s.step(.1);
  assert.equal(s.combat.bullets.length,1); assert.equal(s.player.jesterState,1);
  s.step(.06); assert.equal(s.player.jesterState,1);
  s.step(.06); assert.equal(s.player.jesterState,0);
  s.press(); s.release(); s.step(.1); assert.equal(s.player.jesterState,1);
});
test('held: 2/3 only, independent cadence, immediate idle after sustained release',()=>{
  const s=setup(); s.press(); s.step(0);
  const frames=[s.player.jesterState];
  for(let n=0;n<4;n++){s.step(.08); frames.push(s.player.jesterState);}
  assert.deepEqual(frames,[1,2,1,2,1]); assert.equal(s.combat.bullets.length,3);
  s.release(); s.step(.001); assert.equal(s.player.jesterState,0);
});
test('equal cadence and positions at 30/60/144 FPS; bounded long session',()=>{
  const results=[30,60,144].map(fps=>{
    const s=setup(); s.press(); s.step(0);
    for(let i=0;i<fps;i++)s.step(1/fps);
    return s.combat.bullets.map(b=>b.x);
  });
  for(const r of results){assert.equal(r.length,results[0].length); r.forEach((x,i)=>near(x,results[0][i]));}
  const s=setup(); s.press(); s.step(0);
  for(let i=0;i<36000;i++){s.step(1/60); assert.ok(s.combat.bullets.length<=5);}
});
test('spawn follows both axes and scale; config controls speed, lifetime, frames and comfort',()=>{
  const custom={...config,bullet:{...config.bullet,speed:100,maxLifetime:.05},
    spawn:{offsetX:.5,offsetY:.25},animation:{...config.animation,reduceFlashes:true}};
  const s=setup(custom); s.player.x=300; s.player.y=400; s.player.visual={width:706,height:330};
  assert.deepEqual(s.combat.getSpawnPoint(),{x:653,y:482.5});
  s.press(); s.step(0); s.step(.04); near(s.combat.bullets[0].x,657);
  s.step(.04); assert.equal(s.combat.bullets.length,0); assert.equal(s.player.jesterState,1);
  s.input.clear(); s.step(0); assert.equal(s.player.jesterState,0); assert.equal(s.combat.held,false);
});
test('bullet horizontal speed, viewport culling, lifetime and integer procedural palette',()=>{
  const b=new Bullet(20,10,config.bullet); b.update(.1); near(b.x,380); near(b.y,10);
  assert.equal(b.isActive(300,200),false);
  b.update(.9); assert.equal(b.isActive(10000,200),false);
  const calls=[]; Renderer.prototype.drawBullet.call({fillRect:(...args)=>calls.push(args)},10.3,20.2,config.bullet);
  assert.deepEqual(calls,[[10,19,4,3,'#EBA528'],[14,19,4,3,'#FFDA43'],[18,19,4,3,'#FFF4A1']]);
});
