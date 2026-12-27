import assert from 'node:assert/strict';
import * as game from '../app/src/main/assets/games/ember/model.js';

function encounter(kind,properties={},s=game.createFree(53)){
  game.start(s);
  const enemy={...s.enemies[0],kind,id:3,x:88,y:0,hp:10,max:90,cast:1,...properties};
  Object.assign(s,{map:'open',enemies:[enemy],boss:kind==='boss',items:[],next:600,bolt:600});
  return s;
}
function run(s,ticks){
  const events=[];
  for(let i=0;i<ticks;i++) game.step(s,0,0,events);
  return events;
}
function shoot(s){
  const enemy=s.enemies[0];
  // Use the real weapon and death sequence, including kills on the tick
  // when a countdown is about to expire.
  s.bolts.push({x:enemy.x-7,y:enemy.y,dx:7,dy:0,life:1,hit:[]});
  return run(s,1);
}
function kill(s){
  const enemy=s.enemies[0],events=shoot(s);
  assert.ok(events.some(e=>e.kind==='hit' && e.fatal));
  assert.ok(!s.enemies.includes(enemy));
  assert.ok(!events.some(e=>e.kind==='blast'));
}
function restore(s){
  const save=JSON.parse(JSON.stringify({boards:{},free:s}));
  game.migrate(save);
  assert.ok(game.canResume(save.free));
  return save.free;
}

// Every ordinary wind-up, including attacks with both a projectile and a
// delayed blast. Spider id 3 lays a trap. The warden gains orbs on wave 4.
for(const kind of ['archer','witch','idol','wisp','imp','shade','spider','boar',
  'iron','sprig','toad','scarab','crab','warden']){
  const s=kind==='warden'?encounter('iron',{elite:true}):encounter(kind);
  if(kind==='warden') s.tick=3*game.period(s)+5;
  run(s,1);
  assert.ok(s.hazards.length && s.hazards.every(h=>h.kind==='mark' || h.delay>0),kind);
  if(kind==='warden' || kind==='imp') assert.deepEqual(new Set(s.hazards.map(h=>h.kind)),new Set(['orb','mark']));
  kill(s);
  assert.deepEqual(s.hazards,[],kind);
  assert.ok(!run(s,100).some(e=>e.kind==='blast' || e.kind==='hurt'),kind);
}

// Some volleys start away from the caster. Some bosses summon other
// creatures. Defeating the caster must remove its own pending attacks even
// when campaign victory ends the simulation before the hazard update.
for(const form of ['demon','roots','lich','axe','queen','king','scorpion','kraken']){
  for(const attack of [0,1,2]){
    const s=encounter('boss',{form,attack});
    run(s,1);
    assert.ok(s.hazards.length,form+' pattern '+attack);
    const others=s.enemies.slice(1);
    kill(s);
    assert.deepEqual(s.hazards,[],form+' pattern '+attack);
    assert.deepEqual(s.enemies,others,form);
  }
}
const final=encounter('boss',{form:'lich'},game.create(3,53,3));
run(final,1);
assert.ok(final.hazards.length);
kill(final);
assert.ok(final.won);
assert.deepEqual(final.hazards,[]);

// The warning for a pure charge lives on the attacker itself. It must
// disappear on the same tick as the wolf, without a later contact hit.
const wolf=encounter('wolf');
run(wolf,1);
assert.ok(wolf.enemies[0].rush>22);
kill(wolf);
run(wolf,60);
assert.equal(wolf.hits,0);

// The first wisp orb launches while the second is still winding up. Death
// one tick earlier cancels both. At release and in flight the first survives.
const pair=encounter('wisp');
run(pair,1);
assert.equal(pair.hazards.length,2);
run(pair,Math.min(...pair.hazards.map(h=>h.delay))-1);
const interrupted=restore(pair);
kill(interrupted);
assert.deepEqual(interrupted.hazards,[]);
for(const extra of [0,3]){
  const s=restore(pair);
  run(s,1+extra);
  const launched=s.hazards.find(h=>h.delay===0);
  assert.ok(launched && s.hazards.some(h=>h.delay>0));
  const resumed=restore(s);
  kill(resumed);
  assert.equal(resumed.hazards.length,1);
  assert.equal(resumed.hazards[0].x,launched.x+launched.dx);
  run(resumed,40);
  assert.equal(resumed.hits,1);
}

// A phase shield interrupts the second lich volley but leaves the first
// volley in flight. The caster survives the phase change.
const lich=encounter('boss',{form:'lich',hp:61,max:90});
run(lich,1);
run(lich,Math.min(...lich.hazards.map(h=>h.delay)));
const fired=lich.hazards.filter(h=>!h.delay);
assert.ok(fired.length && fired.length<lich.hazards.length);
assert.ok(shoot(lich).some(e=>e.kind==='phase'));
assert.ok(lich.enemies[0].ward>0);
assert.deepEqual(lich.hazards,fired);

// Distance culling and making room in a full crowd also remove casters.
const far=structuredClone(pair);
run(far,1);
far.enemies[0].x=610;
far.next=1;
run(far,1);
assert.ok(!far.enemies.some(e=>e.kind==='wisp'));
assert.equal(far.hazards.length,1);
assert.equal(far.hazards[0].delay,0);

const crowd=encounter('archer',{x:170});
crowd.tick=Math.floor(.8*game.period(crowd))-2;
run(crowd,1);
assert.equal(crowd.hazards.length,3);
while(crowd.enemies.length<game.enemyLimit){
  crowd.enemies.push({...crowd.enemies[0],kind:'slug',x:-100,id:++crowd.serial});
}
run(crowd,1);
assert.ok(crowd.enemies.some(e=>e.loot));
assert.ok(!crowd.enemies.some(e=>e.kind==='archer'));
assert.deepEqual(crowd.hazards,[]);

// Overlapping casters of the same type, an independent orb, and a scheduled
// ground attack must retain their separate lifetimes across a reload.
const group=encounter('witch');
group.enemies.push({...group.enemies[0],id:4,x:-88});
group.hazards.push({kind:'orb',x:320,y:0,dx:1,dy:0,life:100,delay:0});
group.tick=4*game.period(group)-205;
run(group,1);
assert.equal(group.hazards.length,4);
const live=restore(group);
kill(live);
assert.equal(live.hazards.length,3);
assert.ok(live.hazards.some(h=>h.kind==='orb' && h.x===322));
assert.ok(live.hazards.some(h=>h.kind==='orb' && h.x<0 && h.delay>0));
assert.ok(run(live,65).some(e=>e.kind==='blast'));

// A trap interrupted on its very last tick has no explosion or damage.
const trap=encounter('spider');
run(trap,1);
run(trap,trap.hazards[0].life-1);
assert.equal(trap.hazards[0].life,1);
const alive=restore(trap);
kill(trap);
assert.equal(trap.hits,0);
assert.ok(run(alive,1).some(e=>e.kind==='blast'));
assert.equal(alive.hits,1);
console.log('Ember Watch interrupted wind-ups, boss volleys, living casters and released projectiles passed');
