import assert from 'node:assert/strict';
import {campaignBoard,campaignLength,campaignStage,lastOpenLevel} from '../app/src/main/assets/shared/campaign.js';
import * as ember from '../app/src/main/assets/games/ember/model.js';

const saved=s=>JSON.parse(JSON.stringify(s));
for(let level=1;level<=campaignLength;level++){
  const s=campaignBoard(ember,level);
  assert.equal(ember.range.allows(campaignStage(level,ember.range)),level<=lastOpenLevel);
  assert.deepEqual(ember.create(s.size,s.seed),s);
  assert.deepEqual(saved(s),s);
  assert.deepEqual(ember.progress(s),[0,s.size+1]);
  assert.equal(ember.canResume(s),level<=lastOpenLevel);
  assert.ok(s.enemies.length>=10 && s.items.some(i=>i.kind==='shrine') && s.items.some(i=>i.kind==='chest'));
  const idle=saved(s);
  ember.step(s,1,0);
  assert.deepEqual(s,idle);
  ember.start(s);
  while(!s.offer.length && s.tick<300) ember.step(s,0,0);
  assert.ok(s.level>1 && s.kills>0 && s.hp>0,'early auto-fire must earn the first draft');
  assert.equal(new Set(s.offer).size,3);
  const draft=saved(s);
  ember.step(s,1,1);
  assert.equal(ember.choose(s,'unknown'),false);
  assert.deepEqual(s,draft,'the world waits for a choice');
  const id=s.offer[0];
  assert.ok(ember.choose(s,id));
  assert.equal(s.skills[id],draft.skills[id]+1);
  assert.ok(ember.choose(draft,id));
  for(let tick=0;tick<15;tick++){
    ember.step(s,.5,-.5);
    ember.step(draft,.5,-.5);
  }
  assert.deepEqual(s,draft,'saving must preserve movement, timers and random draws');
}

function arena(){
  const s=ember.create(3,0);
  ember.start(s);
  Object.assign(s,{items:[],enemies:[],next:600});
  return s;
}
const walk=arena(),diagonal=arena();
ember.step(walk,1,0);
ember.step(diagonal,1,-1);
assert.ok(Math.abs(walk.x-Math.hypot(diagonal.x,diagonal.y))<1e-6);
walk.x=ember.edge;
ember.step(walk,1,0);
assert.equal(walk.x,ember.edge);

// A flank stays clustered and leaves room to retreat on the opposite side.
const flank=arena();
flank.tick=479;
ember.step(flank,0,0);
assert.equal(flank.enemies.length,16);
const leader=flank.enemies[0];
assert.ok(flank.enemies.every(e=>e.kind==='bone' && e.x*leader.x+e.y*leader.y>0));

const shrine=arena();
shrine.hp=48;
shrine.gems=[{x:610,y:0,value:2,pull:false}];
shrine.items=[{x:0,y:0,kind:'shrine'}];
ember.step(shrine,0,0);
assert.equal(shrine.hp,83);
assert.equal(shrine.items.length,0);
assert.ok(shrine.gems[0].pull);
for(let i=0;i<60;i++) ember.step(shrine,0,0);
assert.equal(shrine.xp,2);
assert.equal(shrine.hp,83);

const chest=arena();
chest.items=[{x:0,y:0,kind:'chest'}];
ember.step(chest,0,0);
assert.equal(chest.level,1);
assert.equal(chest.reward,'chest');
assert.equal(new Set(chest.offer).size,3);
assert.ok(ember.choose(chest,chest.offer[1]));
assert.equal(chest.items.length,0);

const kit=arena();
for(const id of ember.weapons){
  const rune=ember.partner(id);
  kit.skills[id]=3;
  assert.equal(ember.evolved(kit,id),false);
  kit.skills[rune]=1;
  assert.ok(ember.evolved(kit,id));
}
let blades=0;
ember.blades(kit,()=>blades++);
assert.equal(blades,8);
const actors=ember.create(3,0).enemies;
kit.enemies=actors;
const events=[];
ember.step(kit,0,0,events);
assert.equal(kit.bolts.length,5);
assert.ok(kit.bolts.every(b=>b.fire));
assert.ok(kit.second>0 && events.some(e=>e.kind==='nova') && events.some(e=>e.kind==='chain'));

const damage=arena();
damage.hazards=[{kind:'mark',x:0,y:0,r:50,life:2}];
ember.step(damage,0,0);
assert.equal(damage.hits,0,'telegraphs cannot deal early damage');
const dodged=saved(damage),protectedHero=saved(damage);
dodged.x=55;
protectedHero.shield=1;
for(const s of [dodged,protectedHero,damage]) ember.step(s,0,0);
assert.equal(dodged.hp,100);
assert.equal(protectedHero.hp,100);
assert.equal(protectedHero.shield,0);
assert.equal(damage.hits,1);
damage.hazards=[{kind:'orb',x:0,y:0,dx:1,dy:0,life:99}];
ember.step(damage,0,0);
assert.equal(damage.hits,1,'contact protection lasts across frames');
damage.guard=0;
damage.hp=1;
damage.hazards=[{kind:'orb',x:0,y:0,dx:1,dy:0,life:99}];
ember.step(damage,0,0);
assert.ok(ember.lost(damage));
assert.equal(ember.canResume(damage),false);
assert.equal(ember.start(damage),false);
const restart=ember.create(damage.size,damage.seed);
assert.equal(restart.level,1);
assert.equal(restart.kills,0);
assert.equal(restart.hp,100);
assert.equal(ember.score(restart),3);
restart.hints=ember.limit(restart)+1;
assert.equal(ember.score(restart),2);
restart.hits=8;
assert.equal(ember.score(restart),1);
for(const invalid of [{generator:1},{enemies:null},{hazards:[null]},{items:[null]},{offer:['bolt']},{skills:{}},{x:Infinity}]){
  assert.equal(ember.canResume({...restart,...invalid}),false);
}

// Complete short and long runs using only joystick movement and legal
// drafts. These also exercise the actor caps and the entire boss cycle.
for(const size of [3,8]){
  const s=ember.create(size,0);
  ember.start(s);
  const attacks=new Set(),types=new Set();
  while(!s.won && !ember.lost(s) && s.tick<11000){
    const angle=s.tick/77;
    ember.step(s,Math.cos(angle),Math.sin(angle));
    if(s.tick===size*ember.waveTime){
      assert.ok(s.boss);
      assert.deepEqual(ember.progress(s),[size,size+1]);
    }
    if(s.boss) for(const h of s.hazards) attacks.add(h.kind);
    for(const e of s.enemies) types.add(e.kind);
    assert.ok(s.enemies.length<=ember.enemyLimit && s.gems.length<=ember.gemLimit);
    if(!s.won && s.tick%60===0) assert.ok(ember.canResume(saved(s)));
    while(s.offer.length){
      assert.equal(new Set(s.offer).size,3);
      assert.ok(ember.choose(s,s.offer[0]));
    }
  }
  assert.equal(s.won,true);
  assert.equal(ember.canResume(s),false);
  assert.deepEqual(ember.progress(s),[size+1,size+1]);
  assert.deepEqual(attacks,new Set(['mark','orb']));
  assert.deepEqual(types,new Set(['bone','bat','wolf','iron','witch','boss']));
  assert.ok(ember.weapons.some(id=>ember.evolved(s,id)));
}
console.log('Ember Watch hordes, controls, drafts, evolutions, saves and bosses passed');
