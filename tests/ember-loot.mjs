import assert from 'node:assert/strict';
import * as game from '../app/src/main/assets/games/ember/model.js';
import {availableFusions,isRelic,offer,recipes} from '../app/src/main/assets/games/ember/powers.js';
import {random} from '../app/src/main/assets/games/ember/terrain.js';

// Every ingredient must independently reach rank III and remain unused.
const s=game.create(3,87,1);
game.start(s);
Object.assign(s.skills,{bolt:3,nova:3,comet:2,magnet:3});
const triple='bolt+nova+comet';
assert.deepEqual(new Set(availableFusions(s)),new Set(['evo:bolt','evo:nova','bolt+nova']));
s.offer=[triple,'comet','armor'];
s.reward='level';
assert.ok(!game.canResume(s));
assert.equal(game.choose(s,triple),false);
assert.ok(game.choose(s,'comet'));
assert.ok(!s.fusions.length && !game.evolved(s,'comet'));
assert.ok(availableFusions(s).includes(triple));

// Eligibility alone never forces the card or applies its effects. Each
// source can roll singles, pairs, triples and ordinary choices independently.
for(const source of ['level','chest']){
  const seen=new Set();
  for(let i=0;i<500;i++){
    offer(s,source,random);
    assert.equal(new Set(s.offer).size,3);
    const special=s.offer.filter(id=>recipes.has(id));
    assert.ok(special.length<=1);
    seen.add(special[0]??null);
    assert.ok(!s.fusions.length);
  }
  assert.deepEqual(seen,new Set([null,...availableFusions(s)]));
}
s.offer=[triple,'armor','regen'];
assert.ok(game.choose(s,triple));
assert.ok(!availableFusions(s).length);
assert.ok(game.canResume(s));
assert.ok(!game.canResume({...s,fusions:[...s.fusions,{id:'evo:comet',cooldown:0}]}));

// All three chest tiers are drawn in live play. Restore at every individual
// decision, checking that no ticks, levels or pending XP are lost or rerolled.
const sizes=new Set(),found=new Set();
const collection={progress:{...game.relicGoals},equipped:['moon','totem']};
for(let seed=0;seed<400;seed++){
  const board=game.createFree(seed);
  game.start(board,collection);
  assert.deepEqual(board.relics,[]);
  board.items=[{kind:'chest',x:0,y:0}];
  board.banked=2;
  board.xp=game.experience(1);
  board.enemies=[];
  board.next=600;
  board.bolt=600;
  game.step(board,0,0);
  assert.equal(board.level,1);
  assert.equal(board.bolts.length,0);
  assert.equal(board.banked,2);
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
  assert.ok(!board.offer.length && !board.chestLeft && !board.chestSize);
  assert.equal(board.xp,game.experience(1));
  assert.ok(game.canResume(board));
}
assert.deepEqual(sizes,new Set([1,2,3]));
assert.deepEqual(found,new Set(game.relicIds));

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
