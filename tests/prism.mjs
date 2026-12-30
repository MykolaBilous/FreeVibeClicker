import assert from 'node:assert/strict';
import {campaignBoard,lastOpenLevel} from '../app/src/main/assets/shared/campaign.js';
import * as game from '../app/src/main/assets/games/prism/model.js';

const campaign=level=>campaignBoard(game,level);

// A 60 Hz pilot uses only hold/release. Aim half a frame ahead and correct
// any rounding at each bend, including when a speed gate changes the pace.
function fly(s,track,until=s.finish){
  const events=[];
  const emit=type=>events.push(type);
  let i=1;
  while(s.x<until){
    const x=Math.min(s.x+track.speed/120,s.finish);
    while(track.nodes[i].x<x) i++;
    const a=track.nodes[i-1],b=track.nodes[i];
    const y=a.y+(b.y-a.y)*(x-a.x)/(b.x-a.x);
    const from=s.x;
    game.advance(s,track,1/60,y<s.y,emit);
    assert.ok(!s.lost && s.x>from,`Route blocked at ${from} on level ${s.level}, seed ${s.seed}`);
  }
  return events;
}

function checkRoute(s){
  const track=game.course(s);
  assert.equal(track.finish,s.finish);
  assert.equal(track.beacons.length,s.record ? 0 : s.size-1);
  for(let i=1;i<track.nodes.length;i++){
    const a=track.nodes[i-1],b=track.nodes[i];
    assert.equal(b.x-a.x,Math.abs(b.y-a.y),'Each bend is reachable at 45 degrees');
  }
  const events=fly(s,track);
  assert.equal(s.crashes,0);
  assert.equal(events.at(-1),'finish');
  for(const [name,items] of [['coin',track.coins],['boost',track.gates],['beacon',track.beacons]]){
    assert.equal(events.filter(type=>type===name).length,items.length,name);
  }
  assert.deepEqual(s.taken,track.coins.map((_,i)=>i));
  assert.equal(s.coins,track.coins.length);
  assert.equal(game.limit(s),Math.ceil(track.coins.length/2));
  assert.equal(game.score(s),3);
  assert.deepEqual(game.progress(s),[100,100]);
  assert.equal(game.hint(s),false);
}

for(let level=1;level<=lastOpenLevel;level++){
  const s=campaign(level);
  assert.deepEqual(s,campaign(level));
  checkRoute(s);
}
for(const size of game.range.open){
  for(let seed=0;seed<32;seed++){
    checkRoute(game.create(size,seed));
    checkRoute(game.recordBoard({size,seed}));
  }
}
assert.throws(()=>game.create(1,0),RangeError);

// A long frame would end safely beyond this blade without substepping.
const run=game.recordBoard({size:3,seed:17});
const arena=game.course(run);
const turn=arena.nodes[1];
arena.saws.unshift({x:turn.x/2,y:(turn.y+game.middle)/2,radius:18});
const hits=[];
game.advance(run,arena,turn.x/arena.speed,true,type=>hits.push(type));
assert.deepEqual(hits,['crash']);
assert.ok(game.lost(run) && run.x<turn.x);
assert.equal(run.crashes,1);
const ended=structuredClone(run);
assert.equal(game.hint(run),false);
game.advance(run,arena,1,false);
assert.deepEqual(run,ended);

// A rewind must discard the new section's pickups and keep the banked ones.
const retry=campaign(1),track=game.course(retry);
assert.equal(game.score({...retry,coins:retry.target-1}),2);
assert.equal(game.score({...retry,coins:retry.target}),3);
const [checkpoint]=track.beacons;
fly(retry,track,checkpoint);
const bank=retry.taken.slice();
assert.ok(bank.length);
fly(retry,track,track.coins[bank.length].x);
assert.ok(retry.coins>bank.length);
assert.ok(game.hint(retry));
game.advance(retry,track,10,true);
assert.equal(retry.crashes,1);
assert.equal(retry.x,checkpoint);
assert.equal(retry.y,game.middle);
assert.ok(retry.up && !retry.slow && !retry.boost && !game.lost(retry));
assert.deepEqual(retry.taken,bank);
assert.equal(retry.coins,bank.length);
fly(retry,track);
assert.deepEqual(retry.taken,track.coins.map((_,i)=>i));
assert.equal(game.score(retry),2);

// Hints last for 420 units of travel. The penalty survives a pause or reload.
const assisted=campaign(1);
assert.ok(game.hint(assisted));
assert.equal(game.hint(assisted),false);
game.advance(assisted,track,30/track.speed,true);
assert.equal(assisted.x,15);
assert.equal(assisted.slow,405);
assert.equal(game.score(assisted),1);
fly(assisted,track,415);
assert.ok(assisted.slow>0);
fly(assisted,track,422);
assert.equal(assisted.slow,0);
assert.ok(game.hint(assisted));
assert.equal(assisted.hints,2);
const resumed=JSON.parse(JSON.stringify(assisted));
const restored=game.course(resumed);
assert.deepEqual(restored,track);
assert.deepEqual(fly(assisted,track),fly(resumed,restored));
assert.deepEqual(resumed,assisted);
assert.equal(game.score(resumed),2);
console.log('Prism campaign, seeded flights, collisions, checkpoints, hints and saves passed');
