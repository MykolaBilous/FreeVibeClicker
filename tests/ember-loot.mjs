import assert from 'node:assert/strict';
import * as game from '../app/src/main/assets/games/ember/model.js';
import {availableFusions,offer,recipes} from '../app/src/main/assets/games/ember/powers.js';
import {heroRadius,maps,random,terrain} from '../app/src/main/assets/games/ember/terrain.js';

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

const onGround=item=>item.kind==='relic';
const collection={progress:{...game.relicGoals},equipped:['moon','totem']};
// The first unlock becomes a find in the same run. Neither saving nor
// checking the achievement again grants it without walking over it.
const fresh={boards:{},free:game.createFree(42),collection:{progress:{}}};
const first=fresh.free;
game.start(first,fresh.collection);
assert.ok(!first.items.some(onGround));
first.kills=6;
assert.deepEqual(game.achievements(first,fresh.collection),['fang']);
const fang=first.items.find(onGround);
assert.equal(fang.id,'fang');
assert.deepEqual(first.relics,[]);
assert.deepEqual(game.achievements(first,fresh.collection),[]);
assert.equal(first.items.filter(onGround).length,1);
const resumed=structuredClone(fresh);
game.migrate(resumed);
assert.deepEqual(resumed.free,first);
assert.ok(!game.canResume({...first,items:[...first.items,fang]}));
// When the only unlocked relic is on the ground a super chest can
// still award it, removing the stale pickup and keeping all 3 choices.
const single=structuredClone(first);
single.random=2000; // Next roll is below 8%.
single.items.push({kind:'chest',x:0,y:0});
game.step(single,0,0);
assert.equal(single.chestLeft,3);
assert.equal(single.chestRelic,'fang');
assert.deepEqual(single.relics,['fang']);
assert.ok(!single.items.some(onGround));
for(const run of [first,resumed.free]){
  Object.assign(run,{x:fang.x,y:fang.y});
  game.step(run,0,0);
  assert.deepEqual(run.relics,['fang']);
  assert.ok(!run.offer.length && !run.items.some(onGround));
  assert.ok(game.canResume(run));
}
assert.deepEqual(resumed.free,first);

// Wardens leave two separate pickups. The timed ember stays available
// after collecting both relics. A super chest cannot grant a third.
for(const [wave,form] of [[2,'maul'],[4,'reaper'],[6,'oracle']]){
  const run=game.createFree(wave);
  game.start(run,collection);
  const field=run.items.find(onGround);
  Object.assign(run,{enemies:[],next:600,tick:(wave-1)*game.period(run)+359});
  game.step(run,0,0);
  const warden=run.enemies.find(e=>e.elite);
  assert.equal(warden.form,form);
  warden.cast=1;
  game.step(run,0,0);
  assert.ok(run.hazards.some(h=>h.kind==='mark'));
  assert.equal(warden.rush>0,form==='reaper');
  assert.equal(run.hazards.filter(h=>h.kind==='orb').length,form==='oracle'?3:0);
  warden.hp=0;
  game.step(run,0,0);
  const ember=run.items.find(item=>item.kind==='ember');
  const loot=run.items.find(item=>onGround(item) && item!==field);
  assert.notEqual(loot.id,field.id);
  assert.ok(Math.hypot(loot.x-ember.x,loot.y-ember.y)>32);
  assert.ok(game.canResume(run));
  for(const item of [loot,field]){
    Object.assign(run,{x:item.x,y:item.y});
    game.step(run,0,0);
  }
  assert.deepEqual(run.relics,[loot.id,field.id]);
  assert.ok(run.items.includes(ember) && !run.items.some(onGround));
  run.random=2000; // Next roll is below 8%.
  run.items.push({kind:'chest',x:run.x,y:run.y});
  game.step(run,0,0);
  assert.equal(run.chestSize,3);
  assert.equal(run.chestRelic,undefined);
  assert.deepEqual(run.relics,[loot.id,field.id]);
}

// All three chest tiers are drawn in live play. Restore at every individual
// decision, checking that no ticks, levels or pending XP are lost or rerolled.
const sizes=new Set(),found=new Set();
for(let seed=0;seed<400;seed++){
  const board=game.createFree(seed,{map:maps[seed%maps.length]});
  const before=board.random;
  game.start(board,collection);
  assert.equal(board.random,before);
  assert.deepEqual(board.relics,[]);
  const field=board.items.find(onGround);
  assert.ok(!terrain(board).blocked(field.x,field.y,heroRadius));
  found.add(field.id);
  board.items.push({kind:'chest',x:0,y:0},{kind:'chest',x:0,y:0});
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
    assert.ok(board.offer.every(id=>!id.startsWith('relic:')));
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
  const bonus=board.chestRelic;
  assert.equal(!!bonus,total===3);
  assert.notEqual(bonus,field.id);
  for(let left=total;left>0;left--){
    assert.equal(board.chestLeft,left);
    assert.equal(board.tick,1);
    assert.equal(board.reward,'chest');
    assert.equal(board.offer.length,3);
    assert.ok(board.offer.every(id=>!id.startsWith('relic:')));
    assert.equal(board.chestRelic,bonus);
    assert.deepEqual(board.relics,bonus?[bonus]:[]);
    assert.ok(game.canResume(board));
    const save=JSON.parse(JSON.stringify({boards:{},free:board,collection}));
    game.migrate(save);
    assert.deepEqual(save.free,board);
    const card=board.offer[0];
    for(const run of [board,save.free]) assert.ok(game.choose(run,card));
    assert.deepEqual(save.free,board);
  }
  assert.equal(board.reward,'chest');
  assert.equal(board.banked,0);
  assert.equal(board.chestLeft,board.chestSize);
  assert.equal(board.relics.length,Number(total===3)+Number(board.chestSize===3));
  assert.equal(new Set(board.relics).size,board.relics.length);
  for(let i=board.chestSize;i>0;i--) assert.ok(game.choose(board,board.offer[0]));
  assert.ok(!board.offer.length && !board.chestLeft && !board.chestSize);
  assert.equal(board.chestRelic,undefined);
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
Object.assign(old,{reward:'chest',offer:['bolt','relic:fang','shield'],bonusDraft:true,relics:['shoe']});
assert.equal(game.choose(old,'relic:fang'),false);
for(const key of ['chestLeft','chestSize','relicPool']) delete old[key];
const profile={boards:{1:old},collection};
game.migrate(profile);
assert.ok(game.canResume(old));
assert.deepEqual(old.relics,['shoe']);
assert.ok(game.skills.includes(old.offer[1]));
assert.deepEqual([old.offer[0],old.offer[2]],['bolt','shield']);
assert.equal(old.chestLeft,2);
assert.ok(game.choose(old,'bolt'));
assert.equal(old.chestLeft,1);
game.migrate(profile);
assert.equal(old.chestLeft,1);
assert.ok(game.choose(old,old.offer[0]));
assert.equal(old.chestLeft,0);
assert.ok(!old.offer.length);
console.log('Ember Watch evolution gates, super chests, warden drops, relic pickups and reloads passed');
