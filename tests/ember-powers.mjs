import assert from 'node:assert/strict';
import {seededRandom} from '../app/src/main/assets/random.js';
import {applySkill,arsenal,availableFusions,fusionDelay,offer,passives,recipes,skills,unfused,weapons} from '../app/src/main/assets/games/ember/powers.js';
import {names} from '../app/src/main/assets/games/ember/markup.js';
import {skillKey} from '../app/src/main/assets/games/ember/sprites.js';
import {resources} from '../app/src/main/assets/games/ember/catalog.js';
import * as game from '../app/src/main/assets/games/ember/model.js';

const roll=seededRandom(404);
const random=()=>roll(0x100000000)/0x100000000;
const hero=game.create(3,42,1);
game.start(hero);
hero.level=2;
assert.equal(skills.length,31);
assert.ok(passives.includes('sniper'));
assert.equal(hero.skills.sniper,0);
for(const id of skills){
  if(id==='sniper') assert.equal(skillKey(id),'sniper');
  else assert.match(skillKey(id),/^(skill|rune|arsenal|wild)\d+$/);
  assert.match(resources[names[id]],/[A-Za-z]/);
}
const seen=new Set();
let starter=0;
for(let i=0;i<256;i++){
  offer(hero,'level',random);
  if(hero.offer.includes('bolt')) starter++;
  assert.equal(new Set(hero.offer).size,3);
  assert.ok(!hero.offer.some(id=>recipes.has(id)));
  for(const id of hero.offer) seen.add(id);
}
assert.ok(starter>0 && starter<256,'starter can appear or be absent');
assert.deepEqual(seen,new Set(skills));

hero.level=5;
assert.ok(applySkill(hero,'meteor'));
assert.ok(applySkill(hero,'meteor'));
assert.equal(hero.skills.meteor,2);
const counts=Object.fromEntries(skills.map(id=>[id,0]));
assert.ok(applySkill(hero,'armor'));
for(let i=0;i<10000;i++){
  offer(hero,'chest',random);
  assert.equal(hero.reward,'chest');
  assert.equal(new Set(hero.offer).size,3);
  for(const id of hero.offer) counts[id]++;
}
const unseen=(30000-counts.bolt-counts.meteor-counts.armor)/(skills.length-3);
for(const id of ['bolt','meteor','armor']) assert.ok(counts[id]>unseen*2,'known skills get more upgrades');
assert.ok(counts.meteor>counts.bolt && counts.meteor>counts.armor,'more invested ranks give more upgrade chances');
for(let rank=3;rank<=5;rank++){
  assert.ok(applySkill(hero,'meteor'));
  assert.equal(hero.skills.meteor,rank);
}
assert.equal(applySkill(hero,'meteor'),false);
assert.equal(hero.skills.meteor,5);
for(const id of skills){
  for(let rank=hero.skills[id]+1;rank<=5;rank++){
    assert.ok(applySkill(hero,id));
    assert.equal(hero.skills[id],rank);
  }
  assert.equal(applySkill(hero,id),false);
}
assert.equal(hero.maxHp,225);
assert.equal(hero.hp,225);
offer(hero,'level',random);
assert.ok(game.canResume(hero));
assert.ok(!game.canResume({...hero,skills:{...hero.skills,boots:6}}));
assert.ok(!game.canResume({...hero,maxHp:226}));

// A legacy run that exhausted the old pool keeps its pending consumables.
// Sniper becomes available on the next draft, then leaves the pool at V.
const scout=structuredClone(hero);
delete scout.skills.sniper;
game.migrate({boards:{1:scout}});
assert.deepEqual(scout,{...hero,skills:{...hero.skills,sniper:0}});
assert.ok(game.choose(scout,scout.offer[0]));
for(let rank=1;rank<=game.maxRank;rank++){
  offer(scout,'level',()=>.5);
  assert.ok(game.canResume(scout));
  assert.ok(game.choose(scout,'sniper'));
  assert.equal(scout.skills.sniper,rank);
  assert.equal(availableFusions(scout).includes('haste+sniper'),rank===game.maxRank);
}
offer(scout,'level',()=>.5);
assert.ok(!scout.offer.includes('sniper'));
const restoredScout=JSON.parse(JSON.stringify(scout));
game.migrate({boards:{1:restoredScout}});
assert.deepEqual(restoredScout,scout);
assert.ok(game.canResume(restoredScout));

hero.skills.regen=4;
offer(hero,'level',random);
assert.ok(hero.offer.includes('regen'));
assert.equal(new Set(hero.offer).size,3);
assert.ok(applySkill(hero,'regen'));
const n=skills.length;
assert.equal(recipes.size,n*(n-1)/2);
assert.deepEqual(new Set(availableFusions(hero)),new Set(recipes.keys()));
const used=new Set();
while(n-used.size>=2){
  hero.chestLeft=hero.chestSize=1;
  offer(hero,'chest',()=>.22);
  assert.equal(new Set(hero.offer).size,3);
  const cards=hero.offer.filter(id=>recipes.has(id));
  assert.equal(cards.length,1);
  for(const id of recipes.get(cards[0])){
    assert.ok(!used.has(id));
    used.add(id);
  }
  assert.ok(game.choose(hero,cards[0]));
  assert.ok(game.canResume(hero));
}
assert.equal(hero.fusions.length,Math.floor(n/2));
assert.equal(unfused(hero).length,n%2);
assert.deepEqual(new Set([...used,...unfused(hero)]),new Set(skills));
assert.deepEqual(availableFusions(hero),[]);
const late=new Set();
for(let i=0;i<40;i++){
  offer(hero,'level',random);
  assert.equal(new Set(hero.offer).size,3);
  for(const id of hero.offer) late.add(id);
}
assert.deepEqual(late,new Set(['heal','storm','vacuum','frost','blaze']));
assert.ok(applySkill(hero,'frost') && applySkill(hero,'blaze'));
assert.equal(hero.frost,300);
assert.equal(hero.blaze,game.blazeTime);

const pickup={hp:56,maxHp:100,skills:{life:0,shield:0},shield:0,offer:[]};
assert.ok(applySkill(pickup,'life'));
assert.ok(applySkill(pickup,'shield'));
assert.equal(pickup.maxHp,125);
assert.equal(pickup.hp,101);
assert.equal(pickup.shield,1);
assert.deepEqual(pickup.offer,[]);

function field(upgrades,positions=[]){
  const s=game.create(3,42,1);
  game.start(s);
  Object.assign(s.skills,upgrades);
  s.enemies=positions.map(([x,y],i)=>({...s.enemies[i],x,y,hp:200,max:200}));
  Object.assign(s,{items:[],next:600,bolt:600});
  return s;
}

for(const id of arsenal){
  let damage=0,delay=Infinity;
  for(let rank=1;rank<=5;rank++){
    const s=field({[id]:rank},[[125,0],[250,0]]);
    const events=[];
    game.step(s,0,0,events);
    const casts=events.filter(event=>event.kind===id);
    assert.ok(casts.length>0 && casts.every(e=>!e.fusion && e.weapon===id));
    const dealt=200-s.enemies[0].hp;
    assert.ok(dealt>damage && s[id]<delay,id+' rank '+rank);
    damage=dealt;
    delay=s[id];
    if(id==='fan') assert.equal(casts.length,rank*2+1);
    if(id==='quake') assert.ok(s.enemies[0].x>150);
    if(id==='vine') assert.ok(s.enemies[0].rooted>s.tick);
    if(id==='sun') assert.ok(s.enemies[0].burning>s.tick && !s.enemies[1].burning);
    if(id==='spirit') assert.equal(casts.length,2);
    const copy=structuredClone(s);
    assert.ok(game.canResume(copy));
    const after=[];
    game.step(copy,0,0,after);
    assert.ok(!after.some(e=>e.kind===id),'cooldowns survive resume');
    assert.equal(copy[id],delay-1);
  }
}
const gravity=field({void:1},[[100,0],[170,0],[195,0]]);
game.step(gravity,0,0);
assert.ok(gravity.enemies[1].x<140 && gravity.enemies[2].x>190);
const halo=field({sun:1},[[30,0],[120,0],[200,0]]);
game.step(halo,0,0);
assert.deepEqual(halo.enemies.map(e=>!!e.burning),[false,true,false]);
const familiar=field({spirit:1},[[80,0],[90,0],[100,0]]);
familiar.hp=50;
for(const e of familiar.enemies) e.hp=10;
game.step(familiar,0,0);
assert.equal(familiar.hp,51);
assert.equal(familiar.kills,2);

const pair=field({bolt:5,ruby:2});
assert.deepEqual(availableFusions(pair),[]);
pair.offer=['ruby','shield','regen'];
pair.reward='level';
delete pair.fusions;
const legacy=JSON.parse(JSON.stringify(pair));
game.migrate({boards:{1:pair}});
assert.deepEqual(pair,{...legacy,fusions:[]});
assert.ok(game.canResume(pair));
assert.ok(game.choose(pair,'ruby'));
assert.ok(!game.evolved(pair,'bolt'));
offer(pair,'level',()=>.6);
assert.ok(!pair.offer.includes('bolt+ruby'));
assert.equal(game.choose(pair,'bolt+ruby'),false);
pair.skills.nova=4;
pair.chestSize=pair.chestLeft=2;
pair.reward='chest';
pair.offer=['bolt+nova','shield','haste'];
assert.ok(!game.canResume(pair));
assert.ok(!game.choose(pair,'bolt+nova'));
assert.ok(applySkill(pair,'nova'));
assert.ok(!game.evolved(pair,'bolt') && !game.evolved(pair,'nova'));
offer(pair,'chest',()=>.12);
assert.ok(pair.offer.includes('bolt+nova'));
assert.ok(!pair.offer.includes('bolt') && !pair.offer.includes('nova'));
const restored=JSON.parse(JSON.stringify(pair));
assert.ok(game.canResume(restored));
assert.equal(game.canResume({...pair,skills:{...pair.skills,nova:4}}),false);
for(const s of [pair,restored]){
  assert.ok(game.choose(s,'bolt+nova'));
  assert.deepEqual(s.fusions,[{id:'bolt+nova',cooldown:0}]);
  assert.ok(game.evolved(s,'bolt') && game.evolved(s,'nova'));
  assert.equal(s.offer.length,3);
  assert.ok(!s.offer.some(id=>recipes.has(id)));
  assert.ok(game.canResume(s));
}
assert.deepEqual(pair,restored);
assert.ok(game.choose(pair,pair.offer[0]));
pair.skills.sickle=5;
assert.ok(game.canResume(pair));
for(const f of [null,{id:'unknown',cooldown:0},{id:'bolt+ruby',cooldown:0},{id:'bolt+sickle',cooldown:fusionDelay+1},
  {id:'bolt+chain',cooldown:0}]) assert.equal(game.canResume({...pair,fusions:[f]}),false);
pair.fusions.push({id:'bolt+sickle',cooldown:0});
assert.equal(game.canResume(pair),false);
pair.fusions.pop();
pair.chestSize=pair.chestLeft=1;
pair.reward='chest';
pair.offer=['bolt+sickle','shield','regen'];
assert.equal(game.canResume(pair),false);
assert.equal(game.choose(pair,'bolt+sickle'),false);
assert.equal(pair.offer.length,3);

const outdated=field({bolt:3,ruby:3,armor:3,boots:3,nova:3,frostRay:3,sickle:3,chain:3});
outdated.offer=['bolt+ruby','life','magnet'];
outdated.reward='level';
outdated.fusions=[{id:'boots+armor',cooldown:45},{id:'evo:sickle',cooldown:128},{id:'nova+chain+frostRay',cooldown:1}];
delete outdated.siteCount;
for(const id of weapons.slice(6)){delete outdated.skills[id];delete outdated[id];}
const previous={boards:{1:outdated}};
game.migrate(previous);
assert.ok(game.canResume(outdated));
assert.deepEqual(outdated.fusions,[]);
assert.deepEqual(outdated.offer,['bolt','life','magnet']);
assert.equal(outdated.skills.sickle,3);
assert.equal(outdated.banked,3);
const saved=structuredClone(outdated);
game.migrate(previous);
assert.deepEqual(outdated,saved,'legacy fusions refunded once');
for(const id of ['evo:bolt','bolt+nova','bolt+nova+chain']){
  const pending=field({bolt:3,nova:3,chain:3,fan:3,swarm:3});
  Object.assign(pending,{offer:['shield',id,'life'],reward:'chest',chestSize:3,chestLeft:2,
    fusions:[{id:'fan+swarm',cooldown:128}]});
  game.migrate({boards:{1:pending}});
  assert.ok(game.canResume(pending));
  assert.equal(pending.banked,1);
  assert.equal(pending.chestLeft,2);
  assert.deepEqual(pending.offer,['shield','bolt','life']);
  assert.deepEqual(pending.fusions,[]);
  assert.ok(game.choose(pending,'bolt'));
  assert.equal(pending.skills.bolt,4);
}

for(const fused of [false,true]){
  const rune=1;
  const meteor=field({meteor:5,hunter:rune},[[60,0],[120,0],[175,0],[210,0]]);
  const ray=field({frostRay:5,armor:rune},[[60,0],[205,0],[-100,0],[100,60],[400,0]]);
  if(fused){
    for(const [s,weapon] of [[meteor,'meteor'],[ray,'frostRay']]){
      s.skills.bolt=5;
      s.fusions.push({id:'bolt+'+weapon,cooldown:50});
    }
  }
  game.step(meteor,0,0);
  assert.deepEqual(meteor.enemies.map(e=>200-e.hp),fused?[160,160,80,0]:[80,80,0,0]);
  const events=[];
  game.step(ray,0,0,events);
  assert.equal(events.filter(e=>e.kind==='frostRay').length,fused?2:1);
  assert.deepEqual(ray.enemies.map(e=>200-e.hp),[49,49,fused?49:0,0,0]);
  for(const s of [meteor,ray]){
    assert.ok(game.canResume(s));
    const saved=JSON.parse(JSON.stringify(s));
    for(const state of [s,saved]) game.step(state,0,0);
    assert.deepEqual(s,saved);
  }
}
const wardens=field({meteor:1,hunter:2},[[60,0],[60,45]]);
wardens.enemies[0].elite=true;
game.step(wardens,0,0);
assert.deepEqual(wardens.enemies.map(e=>200-e.hp),[40,32]);
const support=field({regen:3,haste:2,armor:3});
support.hp=81;
support.tick=299;
support.hazards.push({kind:'orb',x:0,y:0,dx:0,dy:0,life:2});
game.step(support,0,0);
assert.equal(support.hp,81+3-(14-3));
assert.ok(game.dash(support,1,0));
assert.equal(support.dashCooldown,game.dashRecharge-60);
console.log('Ember Watch weighted drafts, fusions, pickups, extra weapons, runes and support skills passed');
