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

// The first level teaches normal enemies. The second introduces an entire
// flock on a fixed bearing, long before the bats enter the visible area.
const intro=arena(1),s=arena();
for(const board of [intro,s]){
  board.tick=game.period(board)+149;
  game.step(board,0,0);
}
assert.equal(intro.hazards.length,0);
const lanes=s.hazards;
assert.equal(lanes.length,3);
assert.ok(lanes.every(h=>h.kind==='flight' && h.delay>=40 && h.x>600 && h.dx<0));
const original=structuredClone(lanes);
s.offer=['bolt','haste','sniper'];s.reward='level';
run(s,60);
assert.deepEqual(s.hazards,original);
assert.ok(game.choose(s,'sniper'));
run(s,lanes[1].delay);
assert.equal(s.hits,0);
assert.equal(lanes[1].x,original[1].x);
const saved=JSON.parse(JSON.stringify({boards:{2:s}}));
game.migrate(saved);
const resumed=saved.boards[2];
assert.ok(game.canResume(resumed));
const gap=structuredClone(s),shield=structuredClone(s),dash=structuredClone(s);
shield.shield=1;
run(s,120);
run(resumed,120);
assert.deepEqual(resumed,s);
assert.equal(s.hits,1);
assert.ok(s.hp<100);
assert.equal(s.hazards.length,0);
run(gap,18,0,1);
run(gap,102);
assert.equal(gap.hits,0,'walking into a gap must be enough');
run(shield,120);
assert.equal(shield.hp,100);
assert.equal(shield.stats.blocks,1);
run(dash,56);
assert.ok(game.dash(dash,1,0));
const events=[];
for(let i=0;i<game.dashTime;i++) game.step(dash,1,0,events);
assert.ok(events.some(e=>e.kind==='counter'));
assert.equal(dash.hits,0);

// Crossing a stripe between samples must register exactly once, even
// if both endpoints of the movement are outside its hit circle.
const graze=arena();
graze.hazards=[{...original[1],delay:0,x:6.5,y:21.5,dx:-13,dy:0}];
game.step(graze,0,0);
assert.equal(graze.hits,1);
assert.ok(graze.hazards[0].passed);
graze.hazards[0].windup=0;
assert.ok(!game.canResume(graze));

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
  // Leave only the attack in flight to isolate evasion from melee.
  runner.enemies=[];turn.enemies=[];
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
console.log('Ember Watch bat lanes, dodges, counterattacks, traps, leading shots and pursuit passed');
