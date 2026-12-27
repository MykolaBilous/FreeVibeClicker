import assert from 'node:assert/strict';
import * as game from '../app/src/main/assets/games/ember/model.js';

function arena(stage=2,kind){
  const s=game.create(3,57,stage);
  game.start(s);
  const enemy={...s.enemies[0],x:0,y:-158,kind,id:3,cast:1};
  Object.assign(s,{map:'open',items:[],enemies:kind?[enemy]:[],next:600,bolt:600});
  return s;
}
function run(s,ticks,x=0,y=0){
  for(let i=0;i<ticks;i++) game.step(s,x,y);
}

// The flock starts offscreen and stays in the ordinary enemy list even
// during the distance cleanup performed on the next pack spawn.
const intro=arena(1),s=arena(),late=arena(6);
late.size=4;
for(const board of [intro,s,late]){
  board.tick=game.period(board)*(board===late?3:1)+149;
  board.next=1;
  game.step(board,0,0);
  assert.ok(!board.hazards.some(h=>h.kind==='flight'));
  board.enemies=board.enemies.filter(e=>e.flight);
  board.next=600;
}
assert.equal(intro.enemies.length,0);
assert.equal(s.enemies.length,7);
assert.equal(late.enemies.length,9);
assert.equal(new Set(s.enemies.map(e=>e.id)).size,7);
assert.ok(s.enemies.every(e=>e.kind==='bat' && e.x>800 && e.dx<0 && Math.hypot(e.dx,e.dy)<5 && e.hp>0));
const original=structuredClone(s.enemies);
s.offer=['bolt','haste','sniper'];s.reward='level';
run(s,60);
assert.deepEqual(s.enemies,original);
assert.ok(game.choose(s,'sniper'));
run(s,125);
assert.equal(s.hits,0);
const saved=JSON.parse(JSON.stringify({boards:{2:s}}));
game.migrate(saved);
const resumed=saved.boards[2];
assert.ok(game.canResume(resumed));
const gap=structuredClone(s),shield=structuredClone(s),dash=structuredClone(s);
const armed=structuredClone(s);
shield.shield=1;
run(s,80);
run(resumed,80);
assert.deepEqual(resumed,s);
assert.equal(s.hits,1);
assert.ok(s.hp<100);
assert.ok(s.enemies.every(e=>e.x<original.find(b=>b.id===e.id).x-900));
run(gap,16,0,1);
run(gap,64);
assert.equal(gap.hits,0,'walking into a gap must be enough');
run(shield,80);
assert.equal(shield.hp,100);
assert.equal(shield.stats.blocks,1);
run(dash,52);
assert.ok(game.dash(dash,1,0));
const events=[];
for(let i=0;i<game.dashTime;i++) game.step(dash,1,0,events);
assert.ok(events.some(e=>e.kind==='counter'));
assert.equal(dash.hits,0);

// With the starting crossbow active the nearest bat dies on approach,
// leaving a safe gap and granting ordinary kill credit and experience.
armed.bolt=1;
const lead=armed.enemies[0],hit=[];
for(let i=0;i<80;i++) game.step(armed,0,0,hit);
assert.ok(hit.some(e=>e.kind==='hit' && e.fatal));
assert.ok(!armed.enemies.some(e=>e.id===lead.id));
assert.ok(armed.kills>0 && armed.points===armed.kills*10);
assert.equal(armed.gems.length+armed.xp,armed.kills);
assert.equal(armed.hits,0);

// Flying above solid obstacles does not reroute a bat or push ground
// enemies. Leaving the far edge removes it without granting a kill.
const crossing=arena();
crossing.map='fen';
crossing.enemies=[structuredClone(original[0])];
const bat=crossing.enemies[0];
run(crossing,320);
assert.ok(Math.abs(bat.x-original[0].x-320*bat.dx)<1e-6);
assert.ok(bat.x< -600 && crossing.enemies.includes(bat));
run(crossing,90);
assert.equal(crossing.enemies.length,0);
assert.equal(crossing.kills,0);
assert.equal(crossing.gems.length,0);

// Legacy invulnerable lanes and orphaned warnings cannot invisibly hit
// a player resuming an older game. Already released orbs stay in flight.
const old=arena();
const launched={kind:'orb',x:240,y:0,dx:-2,dy:0,life:130,delay:0};
old.hazards=[{kind:'flight',x:80,y:0,dx:-13,dy:0,windup:42,delay:2,life:86},
  {...launched,delay:8},{kind:'mark',x:0,y:0,r:50,life:10,duration:61},launched];
game.migrate({boards:{2:old}});
assert.ok(game.canResume(old));
assert.deepEqual(old.hazards,[launched]);

// A trap or a ranged volley punishes a predictable straight line. Both
// stay on their announced course when the player changes direction.
for(const kind of ['spider','witch','archer']){
  const runner=arena(3,kind);
  game.step(runner,1,0);
  const turn=structuredClone(runner);
  if(kind==='spider'){
    const mark=runner.hazards[0];
    assert.ok(mark.kind==='mark' && mark.x>100 && mark.life>50);
  }else{
    assert.equal(runner.hazards.length,kind==='archer'?3:1);
    assert.ok(runner.hazards.every(h=>h.kind==='orb' && h.dx>0 && h.delay>=24));
  }
  // Keep the caster alive, but isolate the aimed attack from melee.
  for(const board of [runner,turn]) board.enemies[0].rooted=board.tick+120;
  run(runner,120,1,0);
  run(turn,120,0,1);
  assert.equal(runner.hits,1,kind+' must intercept');
  assert.equal(turn.hits,0,kind+' must be dodgeable');
}

for(const kind of ['bat','bone','slug','spider']){
  const early=arena(2,kind),late=arena(2,kind);
  for(const board of [early,late]) board.enemies[0].cast=100;
  late.tick=game.period(late);
  game.step(early,1,0);
  game.step(late,1,0);
  assert.ok(late.enemies[0].y>early.enemies[0].y,kind+' accelerates');
  assert.ok(late.enemies[0].x>.1,kind+' should cut across a running target');
}
console.log('Ember Watch killable flocks, dodges, counterattacks, traps, leading shots and pursuit passed');
