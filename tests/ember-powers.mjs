import assert from 'node:assert/strict';
import {seededRandom} from '../app/src/main/assets/random.js';
import {applySkill,availableFusions,fusionDelay,offer,recipes,skills,weapons} from '../app/src/main/assets/games/ember/powers.js';
import {names} from '../app/src/main/assets/games/ember/markup.js';
import {skillKey} from '../app/src/main/assets/games/ember/sprites.js';
import {resources} from '../app/src/main/assets/games/ember/catalog.js';
import * as game from '../app/src/main/assets/games/ember/model.js';

const roll=seededRandom(404);
const random=()=>roll(0x100000000)/0x100000000;
const hero=game.create(3,42,1);
game.start(hero);
hero.level=2;
for(const id of skills){
  assert.match(skillKey(id),/^(skill|rune)\d+$/);
  assert.match(resources[names[id]],/[A-Za-z]/);
}
const seen=new Set();
for(let i=0;i<256;i++){
  offer(hero,'level',random);
  assert.ok(hero.offer.some(id=>weapons.includes(id) && !hero.skills[id]));
  for(const id of hero.offer) seen.add(id);
}
assert.deepEqual(seen,new Set(skills));

hero.level=5;
assert.ok(applySkill(hero,'meteor'));
assert.ok(applySkill(hero,'meteor'));
assert.equal(hero.skills.meteor,2);
const counts=Object.fromEntries(skills.map(id=>[id,0]));
let allNew=0;
for(let i=0;i<10000;i++){
  offer(hero,'chest',random);
  assert.equal(hero.reward,'chest');
  assert.equal(new Set(hero.offer).size,3);
  if(hero.offer.every(id=>!hero.skills[id])) allNew++;
  for(const id of hero.offer) counts[id]++;
}
const unseen=(30000-counts.bolt-counts.meteor)/(skills.length-2);
for(const id of ['bolt','meteor']){
  assert.ok(counts[id]>unseen*1.25 && counts[id]<unseen*1.65,'Owned skills get a modest boost');
}
assert.ok(allNew>3000,'Drafts must also offer entirely new builds');
assert.ok(applySkill(hero,'meteor'));
assert.equal(applySkill(hero,'meteor'),false);
assert.equal(hero.skills.meteor,3);
for(const id of skills) hero.skills[id]=3;
hero.skills.regen=2;
offer(hero,'level',random);
assert.ok(hero.offer.includes('regen'));
assert.equal(new Set(hero.offer).size,3);
assert.ok(applySkill(hero,'regen'));
assert.equal(recipes.size,skills.length*(skills.length-1)/2);
assert.deepEqual(new Set(availableFusions(hero)),new Set(recipes.keys()));
const used=new Set();
for(let i=0;i<skills.length/2;i++){
  offer(hero,'level',()=>.59);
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
assert.deepEqual(used,new Set(skills));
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

const pair=field({bolt:3,ruby:2});
assert.deepEqual(availableFusions(pair),[]);
pair.offer=['ruby','shield','regen'];
pair.reward='level';
delete pair.fusions;
const legacy=JSON.parse(JSON.stringify(pair));
game.migrate({boards:{1:pair}});
assert.deepEqual(pair,{...legacy,fusions:[]});
assert.ok(game.canResume(pair));
assert.ok(game.choose(pair,'ruby'));
assert.ok(game.evolved(pair,'bolt'));
offer(pair,'level',()=>.6);
assert.ok(!pair.offer.includes('bolt+ruby'));
assert.equal(game.choose(pair,'bolt+ruby'),false);
pair.bonusDraft=true;
offer(pair,'chest',()=>.59);
assert.ok(pair.offer.includes('bolt+ruby'));
assert.ok(pair.offer.some(id=>weapons.includes(id) && !pair.skills[id]));
const restored=JSON.parse(JSON.stringify(pair));
assert.ok(game.canResume(restored));
assert.equal(game.canResume({...pair,skills:{...pair.skills,ruby:2}}),false);
for(const s of [pair,restored]){
  assert.ok(game.choose(s,'bolt+ruby'));
  assert.deepEqual(s.fusions,[{id:'bolt+ruby',cooldown:0}]);
  assert.ok(game.evolved(s,'bolt'));
  assert.equal(s.offer.length,3);
  assert.ok(!s.offer.some(id=>recipes.has(id)));
  assert.ok(game.canResume(s));
}
assert.deepEqual(pair,restored);
assert.ok(game.choose(pair,pair.offer[0]));
pair.skills.sickle=3;
assert.ok(game.canResume(pair));
for(const f of [null,{id:'unknown',cooldown:0},{id:'bolt+ruby',cooldown:fusionDelay+1},
  {id:'bolt+nova',cooldown:0}]) assert.equal(game.canResume({...pair,fusions:[f]}),false);
pair.fusions.push({id:'bolt+sickle',cooldown:0});
assert.equal(game.canResume(pair),false);
pair.fusions.pop();
pair.offer=['bolt+sickle','shield','regen'];
assert.equal(game.canResume(pair),false);
assert.equal(game.choose(pair,'bolt+sickle'),false);
assert.equal(pair.offer.length,3);

for(const rune of [0,1]){
  const meteor=field({meteor:3,hunter:rune},[[60,0],[120,0],[155,0],[210,0]]);
  game.step(meteor,0,0);
  assert.deepEqual(meteor.enemies.map(e=>200-e.hp),rune?[112,56,56,0]:[56,56,0,0]);
  const ray=field({frostRay:3,armor:rune},[[60,0],[205,0],[-100,0],[100,60],[400,0]]);
  const events=[];
  game.step(ray,0,0,events);
  assert.equal(events.filter(e=>e.kind==='frostRay').length,rune+1);
  assert.deepEqual(ray.enemies.map(e=>200-e.hp),[35,35,rune?35:0,0,0]);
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
