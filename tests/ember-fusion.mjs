import assert from 'node:assert/strict';
import * as game from '../app/src/main/assets/games/ember/model.js';
import {recipes,fusionDelay} from '../app/src/main/assets/games/ember/powers.js';
import {fusionText} from '../app/src/main/assets/games/ember/markup.js';
import {resources} from '../app/src/main/assets/games/ember/catalog.js';

// Keep the basic weapon timers out of the way to measure the extra cast.
function equip(id,positions=[[150,0]]){
  const s=game.create(3,123,1);
  game.start(s);
  Object.assign(s,{level:8,items:[],next:600,bolt:600,nova:600,chain:600,meteor:600,frostRay:600});
  for(const id of game.weapons.slice(6)) s[id]=600;
  s.enemies=positions.map(([x,y],i)=>({...s.enemies[i],x,y,hp:800,max:800}));
  for(const skill of recipes.get(id)) s.skills[skill]=game.maxRank;
  Object.assign(s,{offer:[id,'heal','storm'],reward:'chest',chestLeft:1,chestSize:1});
  assert.ok(game.canResume(s),id);
  assert.ok(game.choose(s,id));
  return s;
}
const save=s=>JSON.parse(JSON.stringify(s));
const names=new Set(),english=new Set();
for(const id of recipes.keys()){
  const uk=fusionText(id,key=>key),en=fusionText(id,key=>resources[key]);
  names.add(uk.name);
  english.add(en.name);
  for(const card of [uk,en]) assert.match(card.ingredients,/\sV \+ .+\sV$/,id);
  assert.doesNotMatch(en.name+en.effect+en.ingredients,/undefined|null|[а-яіїєґ]/i,id);
  const s=equip(id);
  const events=[];
  game.step(s,0,0,events);
  assert.ok(s.enemies[0].hp<800,id);
  assert.deepEqual(new Set(events.filter(e=>e.fusion).map(e=>e.weapon)),new Set(recipes.get(id)),id);
  assert.equal(s.fusions[0].cooldown,fusionDelay);
  const copy=save(s);
  assert.ok(game.canResume(copy),id);
  for(let i=0;i<fusionDelay;i++){
    game.step(s,0,0);
    game.step(copy,0,0);
  }
  assert.deepEqual(copy,s,id);
  assert.ok(game.canResume(s),id);
}
assert.equal(recipes.size,465);
assert.equal(names.size,recipes.size);
assert.equal(english.size,recipes.size);

const spear=equip('bolt+sun',[[150,0],[275,0],[160,65]]);
game.step(spear,0,0);
assert.deepEqual(spear.enemies.map(e=>800-e.hp),[118,65,53]);
for(let i=0;i<60;i++) game.step(spear,0,0);
assert.deepEqual(spear.enemies.map(e=>800-e.hp),[138,85,73]);

const thunder=equip('bolt+chain',[[150,0],[175,50],[-190,0],[0,210],[0,-220],[0,250]]);
game.step(thunder,0,0);
assert.deepEqual(thunder.enemies.map(e=>800-e.hp),[123,58,58,58,58,0]);

const wave=equip('sickle+nova',[[150,0],[165,140],[-180,0],[310,0]]);
game.step(wave,0,0);
assert.deepEqual(wave.enemies.map(e=>800-e.hp),[104,104,56,0]);

const ice=equip('meteor+frostRay',[[150,0],[200,65],[0,250],[180,180]]);
game.step(ice,0,0);
assert.deepEqual(ice.enemies.map(e=>800-e.hp),[155,90,65,0]);
assert.ok(ice.enemies[0].chilled>ice.tick);

const trap=equip('vine+void',[[100,0],[170,0],[234,0],[270,0]]);
game.step(trap,0,0);
assert.deepEqual(trap.enemies.map(e=>800-e.hp),[140,140,72,0]);
assert.ok(trap.enemies.slice(0,3).every(e=>e.rooted>trap.tick && e.x<135));
assert.ok(!trap.enemies[3].rooted);
const progress={};
assert.ok(game.achievements(trap,{progress}).includes('crown'));
assert.equal(progress.moon,1,'a pair counts as one evolution');

const rift=equip('fan+quake',[[60,0],[150,0],[-110,190]]);
const cuts=[];
game.step(rift,0,0,cuts);
assert.equal(cuts.filter(e=>e.kind==='fan').length,13);
assert.deepEqual(rift.enemies.map(e=>800-e.hp),[145,145,0]);
assert.ok(rift.enemies[0].x>130 && rift.enemies[1].x>220);

const fox=equip('quake+spirit',[[140,0],[90,80],[90,-70]]);
fox.hp=64;
fox.enemies[1].hp=fox.enemies[2].hp=8;
const path=[];
game.step(fox,0,0,path);
assert.equal(path.find(e=>e.kind==='spirit').ty,-70,'spirit prioritizes a weak target');
assert.equal(fox.hp,66,'healing is limited to once per cast');

const fire=equip('bolt+ruby',[[120,0],[150,60],[270,0]]);
game.step(fire,0,0);
assert.deepEqual(fire.enemies.map(e=>800-e.hp),[243,103,140]);
assert.ok(fire.enemies.every(e=>e.burning===fire.tick+60),'the entire lance inherits the ruby burn');

const hourglass=equip('magnet+sand',[[80,0],[170,0]]);
game.step(hourglass,0,0);
assert.ok(hourglass.enemies.every(e=>e.chilled===hourglass.tick+60 && e.x<100));

const wind=equip('boots+hunter');
game.step(wind,0,0);
assert.ok(wind.enemies[0].x>190 && wind.enemies[0].exposed===wind.tick+120);

const barrier=equip('armor+shield',[[160,0],[-140,0]]);
barrier.hazards=[80,400].map(x=>({kind:'orb',x,y:0,dx:0,dy:0,life:100}));
game.step(barrier,0,0);
assert.deepEqual(barrier.enemies.map(e=>800-e.hp),[84,84]);
assert.deepEqual(barrier.hazards.map(h=>h.x),[400]);

const healing=equip('life+regen',[[80,0],[130,0]]);
healing.hp=64;
for(const e of healing.enemies) e.hp=1;
game.step(healing,0,0);
assert.equal(healing.kills,2);
assert.equal(healing.hp,68,'both healing bonuses apply once for the whole attack');
const haste=equip('regen+haste');
haste.hp=70;
haste.dashCooldown=100;
game.step(haste,0,0);
assert.equal(haste.hp,71);
assert.equal(haste.dashCooldown,69);

// The secondary shot ignores closer enemies, wards and out-of-range foes.
const sniper=equip('haste+sniper',[[120,0],[-325,0],[0,335],[350,0]]);
sniper.enemies[2].ward=30;
const shots=[];
game.step(sniper,0,0,shots);
const aim=shots.find(e=>e.weapon==='sniper');
assert.equal(aim.kind,'lance');
assert.deepEqual([aim.tx,aim.ty],[-325,0]);
assert.deepEqual(sniper.enemies.slice(1).map(e=>800-e.hp),[64,0,0]);

const boss=equip('bolt+sun');
boss.boss=true;
Object.assign(boss.enemies[0],{kind:'boss',hp:550,cast:45});
game.step(boss,0,0);
assert.equal(boss.enemies[0].hp,Math.floor(800*2/3));
assert.ok(boss.enemies[0].ward>0 && !boss.enemies[0].burning);
assert.ok(game.canResume(boss));
console.log('Ember Watch '+recipes.size+' bilingual skill pairs, combat effects, boss protection and saved cooldowns passed');
