import assert from 'node:assert/strict';
import * as game from '../app/src/main/assets/games/ember/model.js';
import {availableFusions,isRelic,offer,recipes} from '../app/src/main/assets/games/ember/powers.js';
import {random} from '../app/src/main/assets/games/ember/terrain.js';

// The best possible chest roll still cannot evolve one maxed skill.
const s=game.create(3,87,1);
game.start(s);
Object.assign(s.skills,{bolt:5,nova:4,magnet:4});
s.chestLeft=s.chestSize=1;
offer(s,'chest',()=>0);
assert.deepEqual(availableFusions(s),[]);
assert.ok(s.offer.every(id=>!recipes.has(id)));
for(const id of ['evo:bolt','bolt+bolt','bolt+nova','bolt+magnet']){
  s.offer=[id,'magnet','armor'];
  assert.ok(!game.canResume(s));
  assert.equal(game.choose(s,id),false);
}
assert.ok(game.choose(s,'magnet'));
assert.deepEqual(availableFusions(s),['bolt+magnet']);
assert.ok(!s.fusions.length && !game.evolved(s,'bolt'));

// Revalidate the source even if a pending level-up contains a valid pair.
s.offer=['bolt+magnet','nova','armor'];
s.reward='level';
assert.ok(!game.canResume(s));
assert.equal(game.choose(s,'bolt+magnet'),false);
assert.ok(game.choose(s,'nova'));
assert.deepEqual(availableFusions(s),['bolt+nova','bolt+magnet','nova+magnet']);
for(const source of ['level','chest']){
  s.chestLeft=s.chestSize=Number(source==='chest');
  const seen=new Set();
  for(let i=0;i<500;i++){
    offer(s,source,random);
    assert.equal(new Set(s.offer).size,3);
    const special=s.offer.filter(id=>recipes.has(id));
    assert.ok(special.length<=1);
    seen.add(special[0]??null);
    assert.ok(!s.fusions.length);
    assert.ok(game.canResume(s));
  }
  assert.deepEqual(seen,new Set(source==='chest' ? [null,...availableFusions(s)] : [null]));
}
for(const id of ['evo:bolt','bolt+nova+magnet','bolt+bolt','magnet+bolt']){
  s.offer=[id,'armor','regen'];
  assert.ok(!game.canResume(s));
  assert.equal(game.choose(s,id),false);
}
offer(s,'chest',()=>.55);
assert.ok(!s.offer.some(id=>recipes.has(id)));
offer(s,'chest',()=>.54);
assert.ok(s.offer.includes('bolt+magnet'));
assert.ok(game.choose(s,s.offer.find(id=>!recipes.has(id))));
assert.equal(s.fusions.length,0,'skipping the card leaves both skills available');
s.chestLeft=s.chestSize=1;
offer(s,'chest',()=>.54);
assert.ok(game.choose(s,'bolt+magnet'));
assert.ok(!availableFusions(s).length);
assert.ok(game.canResume(s));
assert.ok(game.evolved(s,'magnet') && game.evolved(s,'bolt') && !game.evolved(s,'nova'));
for(const id of ['evo:nova','nova+magnet','bolt+nova+magnet']){
  assert.ok(!game.canResume({...s,fusions:[...s.fusions,{id,cooldown:0}]}));
}

// All three chest tiers are drawn in live play. Restore at every individual
// decision, checking that no ticks, levels or pending XP are lost or rerolled.
const sizes=new Set(),found=new Set();
const collection={progress:{...game.relicGoals},equipped:['moon','totem']};
for(let seed=0;seed<400;seed++){
  const board=game.createFree(seed);
  game.start(board,collection);
  assert.deepEqual(board.relics,[]);
  board.items=Array.from({length:2},()=>({kind:'chest',x:0,y:0}));
  board.xp=game.experience(1)-1;
  board.gems=[{x:0,y:0,value:1},{x:0,y:0,value:game.experience(2)+7}];
  board.enemies=[];
  board.next=600;
  board.bolt=600;
  game.step(board,0,0);
  assert.equal(board.level,3);
  assert.equal(board.xp,7);
  assert.equal(board.bolts.length,0);
  assert.equal(board.banked,2);
  assert.equal(board.stats.chests,2);
  for(const remaining of [1,0]){
    assert.equal(board.reward,'level');
    assert.equal(board.pendingLevels,remaining);
    assert.equal(board.tick,1);
    const save=structuredClone({boards:{},free:board,collection});
    game.migrate(save);
    assert.deepEqual(save.free,board);
    const card=board.offer[0];
    for(const run of [board,save.free]) assert.ok(game.choose(run,card));
    assert.deepEqual(save.free,board);
  }
  assert.equal(board.banked,1);
  const total=board.chestSize;
  sizes.add(total);
  for(let left=total;left>0;left--){
    assert.equal(board.chestLeft,left);
    assert.equal(board.tick,1);
    assert.equal(board.reward,'chest');
    assert.equal(board.offer.length,3);
    assert.ok(game.canResume(board));
    const save=JSON.parse(JSON.stringify({boards:{},free:board,collection}));
    game.migrate(save);
    assert.deepEqual(save.free,board);
    const relic=board.offer.find(isRelic);
    if(relic) found.add(relic.slice(6));
    const card=relic??board.offer[0];
    for(const run of [board,save.free]) assert.ok(game.choose(run,card));
    assert.deepEqual(save.free,board);
    assert.ok(board.relics.length<=2);
    if(relic) assert.ok(board.relics.includes(relic.slice(6)));
  }
  assert.equal(board.reward,'chest');
  assert.equal(board.banked,0);
  assert.equal(board.chestLeft,board.chestSize);
  for(let i=board.chestSize;i>0;i--) assert.ok(game.choose(board,board.offer[0]));
  assert.ok(!board.offer.length && !board.chestLeft && !board.chestSize);
  assert.equal(board.xp,7);
  assert.equal(board.tick,1);
  assert.ok(game.canResume(board));
}
assert.deepEqual(sizes,new Set([1,2,3]));
assert.deepEqual(found,new Set(game.relicIds));

// Old saves may contain levels earned at the former 12/15 XP thresholds.
// Honor them immediately, once, even if a previous pick had started a timer.
const delayed=game.create(3,42,1);
game.start(delayed);
delete delayed.pendingLevels;
Object.assign(delayed,{draftDelay:119,banked:1,xp:27});
const campaign={boards:{1:delayed}};
game.migrate(campaign);
assert.equal(delayed.level,3);
assert.equal(delayed.xp,0);
assert.equal(delayed.reward,'level');
assert.equal(delayed.pendingLevels,1);
assert.equal(delayed.banked,1);
const restored=structuredClone(delayed);
game.migrate(campaign);
assert.deepEqual(delayed,restored);
assert.ok(!game.canResume({...delayed,pendingLevels:-1}));
assert.ok(!game.canResume({...delayed,pendingLevels:delayed.level}));

// Keep the remaining bonus from an older double chest and remove loadouts.
const old=game.create(3,4,1);
game.start(old);
Object.assign(old,{reward:'chest',offer:['bolt','chain','shield'],bonusDraft:true,relics:['shoe']});
for(const key of ['chestLeft','chestSize','relicPool']) delete old[key];
const profile={boards:{1:old},collection};
game.migrate(profile);
assert.ok(game.canResume(old));
assert.equal(old.chestLeft,2);
assert.ok(game.choose(old,'bolt'));
assert.equal(old.chestLeft,1);
game.migrate(profile);
assert.equal(old.chestLeft,1);
assert.ok(game.choose(old,old.offer[0]));
assert.equal(old.chestLeft,0);
assert.ok(!old.offer.length);
console.log('Ember Watch random evolution gates, chest tiers, relic picks and reloads passed');
