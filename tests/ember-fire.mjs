import assert from 'node:assert/strict';
import * as game from '../app/src/main/assets/games/ember/model.js';

function field(){
  const s=game.create(3,42,1);
  game.start(s);
  // Strike on a damage pulse tick. Only the direct hit should apply.
  Object.assign(s,{tick:29,next:600,bolt:600,items:[],map:'open'});
  s.skills.meteor=1;
  s.enemies=[{...s.enemies[0],x:100,y:0,hp:500,max:500,rooted:600}];
  return s;
}
function advance(s,ticks,events=[]){
  for(let i=0;i<ticks;i++) game.step(s,0,0,events);
  return events;
}
const s=field();
advance(s,1);
assert.equal(s.enemies[0].hp,468);
assert.equal(s.meteor,152);
assert.deepEqual(s.fires,[{x:100,y:0,r:36,age:0}]);
s.offer=['bolt','meteor','ruby'];
advance(s,60);
assert.equal(s.fires[0].age,0,'draft freezes fire and damage');
s.offer=[];
advance(s,29);
assert.equal(s.enemies[0].hp,468);
const copy=JSON.parse(JSON.stringify(s));
game.migrate({boards:{1:copy}});
assert.ok(game.canResume(copy));
for(const patch of [{age:120},{age:-1},{r:0},{r:999},{x:null}]){
  assert.ok(!game.canResume({...s,fires:[{...s.fires[0],...patch}]}));
}
const hits=advance(s,91).filter(e=>e.kind==='hit');
assert.deepEqual(hits.map(e=>e.value),[2,2,2,2]);
assert.deepEqual(s.fires,[]);
advance(copy,91);
assert.deepEqual(copy,s);
advance(s,30);
assert.equal(s.enemies[0].hp,460,'expired fire stops damaging');

// A late entrant is vulnerable even after the original target has left.
const crossing=field();
advance(crossing,1);
const original=crossing.enemies[0];
const entrant={...original,id:++crossing.serial,x:100,hp:2};
crossing.enemies.push(entrant);
original.x=137;
const death=advance(crossing,30).find(e=>e.fatal);
assert.equal(death.x,100);
assert.equal(crossing.kills,1);
assert.equal(original.hp,468);
assert.equal(crossing.gems.length,1);

// A separate fusion cast ignites the ground while ordinary weapons cool down.
const pair=field();
Object.assign(pair.skills,{meteor:5,frostRay:5});
Object.assign(pair,{frostRay:600,meteor:600,fusions:[{id:'meteor+frostRay',cooldown:0}]});
advance(pair,1);
assert.equal(pair.fires.length,1);
assert.equal(pair.enemies[0].hp,345);
pair.enemies[0].x=130;
pair.meteor=0;
advance(pair,1);
assert.equal(pair.fires.length,2);
assert.deepEqual(advance(pair,29).filter(e=>e.kind==='hit').map(e=>e.value),[6],'overlap never stacks');
pair.enemies[0].ward=31;
assert.ok(!advance(pair,30).some(e=>e.kind==='hit'),'ward blocks the pulse');

// The fastest possible build can sustain five basic impacts plus a fusion.
const fast=field();
Object.assign(fast.skills,{meteor:5,sand:5});
Object.assign(fast,{hero:'smith',fusions:[{id:'meteor+sand',cooldown:12}]});
fast.enemies[0].max=fast.enemies[0].hp=10000;
advance(fast,12);
fast.enemies[0].x=160; // Subsequent impacts must not engulf the fusion.
advance(fast,107);
assert.equal(fast.fires.length,6);
assert.ok(game.canResume(fast));
assert.ok(!game.canResume({...fast,fires:[...fast.fires,fast.fires[0]]}));
advance(fast,2);
assert.equal(fast.fires.length,6);
assert.ok(fast.fires.every(f=>f.age<game.fireTime));

const old=field();
delete old.fires;
game.migrate({boards:{1:old}});
assert.ok(game.canResume(old));
assert.deepEqual(old.fires,[]);
console.log('Ember Watch ground fire, overlapping casts, late entrants, pause and saves passed');
