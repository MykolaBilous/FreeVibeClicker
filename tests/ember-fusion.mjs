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
  s.enemies=positions.map(([x,y],i)=>({...s.enemies[i],x,y,hp:800,max:800}));
  for(const skill of recipes.get(id)) s.skills[skill]=3;
  s.offer=[id,'heal','storm'];
  assert.ok(game.choose(s,id));
  return s;
}
const save=s=>JSON.parse(JSON.stringify(s));
const names=new Set(),english=new Set();
for(const id of recipes.keys()){
  const uk=fusionText(id,key=>key),en=fusionText(id,key=>resources[key]);
  names.add(uk.name);
  english.add(en.name);
  assert.doesNotMatch(en.name+en.effect+en.ingredients,/undefined|null|[а-яіїєґ]/i,id);
  const s=equip(id);
  const events=[];
  game.step(s,0,0,events);
  assert.ok(s.enemies[0].hp<800,id);
  assert.ok(events.some(e=>['lance','sweep','radiance'].includes(e.kind)),id);
  assert.equal(s.fusions[0].cooldown,id.includes('sand')?fusionDelay/2:fusionDelay);
  const copy=save(s);
  assert.ok(game.canResume(copy),id);
  for(let i=0;i<fusionDelay;i++){
    game.step(s,0,0);
    game.step(copy,0,0);
  }
  assert.deepEqual(copy,s,id);
  assert.ok(game.canResume(s),id);
}
assert.equal(names.size,120);
assert.equal(english.size,120);

const spear=equip('bolt+ruby',[[150,0],[245,0],[160,65]]);
game.step(spear,0,0);
assert.deepEqual(spear.enemies.map(e=>800-e.hp),[110,110,0]);
for(let i=0;i<120;i++) game.step(spear,0,0);
assert.deepEqual(spear.enemies.map(e=>800-e.hp),[178,178,0]);

const thunder=equip('bolt+chain',[[150,0],[175,50],[-190,0],[0,210],[0,-220],[0,250]]);
game.step(thunder,0,0);
assert.deepEqual(thunder.enemies.map(e=>800-e.hp),[123,58,58,58,58,0]);

const wave=equip('sickle+nova',[[150,0],[165,140],[-180,0],[310,0]]);
game.step(wave,0,0);
assert.deepEqual(wave.enemies.map(e=>800-e.hp),[84,84,36,0]);

const ice=equip('meteor+frostRay',[[150,0],[200,65],[0,250],[180,180]]);
game.step(ice,0,0);
assert.deepEqual(ice.enemies.map(e=>800-e.hp),[135,70,65,0]);
assert.ok(ice.enemies[0].chilled>ice.tick);

const trap=equip('boots+magnet');
trap.gems=[{x:370,y:0,value:2,pull:false},{x:500,y:0,value:4,pull:false}];
game.step(trap,0,0);
assert.deepEqual(trap.gems.map(g=>g.pull),[true,false]);
assert.equal(trap.enemies[0].hp,748);
assert.ok(trap.enemies[0].x>220);

const ward=equip('armor+regen');
ward.hp=51;
ward.hazards=[{kind:'orb',x:5,y:0,life:30,dx:0,dy:0},{kind:'mark',x:5,y:0,life:30,r:80}];
game.step(ward,0,0);
assert.equal(ward.hp,56);
assert.deepEqual(ward.hazards.map(h=>h.kind),['mark']);
assert.ok(game.achievements(ward,{progress:{}}).includes('crown'));

const protection=equip('shield+haste');
protection.dashCooldown=100;
protection.hazards=[{kind:'mark',x:0,y:0,life:1,r:40}];
game.step(protection,0,0);
assert.equal(protection.hp,100);
assert.equal(protection.dashCooldown,39);
assert.equal(protection.aegis,37);

const marked=equip('hunter+life');
marked.maxHp=175;
game.step(marked,0,0);
assert.equal(marked.enemies[0].hp,708);
marked.bolts.push({x:147,y:0,dx:7,dy:0,life:5,hit:[],fire:false});
game.step(marked,0,0);
assert.equal(marked.enemies[0].hp,688);

const boss=equip('bolt+ruby');
boss.boss=true;
Object.assign(boss.enemies[0],{kind:'boss',hp:550,cast:45});
game.step(boss,0,0);
assert.equal(boss.enemies[0].hp,Math.floor(800*2/3));
assert.ok(boss.enemies[0].ward>0 && !boss.enemies[0].burning);
assert.ok(game.canResume(boss));
console.log('Ember Watch 120 bilingual fusions, combat effects, boss protection and saved cooldowns passed');
