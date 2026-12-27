import assert from 'node:assert/strict';
import {canResume,create,nearest,start,step} from '../app/src/main/assets/games/ember/model.js';
import {arsenal,maxRank,recipes} from '../app/src/main/assets/games/ember/powers.js';
import {fireFusions} from '../app/src/main/assets/games/ember/fusion.js';

function field(skill,positions){
  const s=create(3,42,1);
  start(s);
  s.bolt=s.next=600;
  if(skill) s.skills[skill]=1;
  s.enemies=positions.map(([x,y,hp=800],i)=>({...s.enemies[i],x,y,hp,max:800}));
  return s;
}
function play(s){
  const events=[];
  step(s,0,0,events);
  assert.ok(canResume(s));
  return events;
}
const tide=field('tide',[[60,0],[130,60],[0,80],[-150,0]]);
play(tide);
assert.deepEqual(tide.enemies.map(e=>e.chilled>tide.tick),[true,true,false,false]);
const prism=field('prism',[[70,0],[140,65],[140,-65],[155,0],[0,-100]]);
assert.equal(play(prism).filter(e=>e.kind==='prism').length,4);
assert.deepEqual(prism.enemies.map(e=>e.hp<800),[true,true,true,true,false]);
const bell=field('bell',[]);
bell.hazards=[{kind:'mark',x:20,y:0,r:52,life:44},
  ...[40,270].map(x=>({kind:'orb',x,y:0,dx:-1,dy:0,life:99}))];
play(bell);
assert.deepEqual(bell.hazards.map(h=>h.x),[20,269]);
const raven=field('raven',[[50,0,140],[110,0,800],[160,0,610]]);
play(raven);
assert.deepEqual(raven.enemies.map(e=>e.exposed>raven.tick),[false,true,true]);
const flower=field('lotus',[[50,0],[120,0],[170,0]]);
play(flower);
assert.deepEqual(flower.enemies.map(e=>800-e.hp),[36,18,0]);
const stars=field('comet',[[180,0],[130,0],[110,0]]);
assert.equal(play(stars).filter(e=>e.kind==='comet').length,2);
assert.deepEqual(stars.enemies.map(e=>e.hp<800),[false,true,true]);
const reaper=field('scythe',[[70,0,200],[120,0,200],[145,0,200],[-120,0,200]]);
reaper.enemies[1].elite=true;
Object.assign(reaper.enemies[2],{kind:'boss',form:'demon'});
reaper.boss=true;
play(reaper);
assert.deepEqual(reaper.enemies.map(e=>e.hp),[180,180,200]);
const bees=field('swarm',[[120,0],[150,0]]);
assert.equal(play(bees).filter(e=>e.kind==='hit').length,1);
assert.deepEqual(bees.enemies.map(e=>800-e.hp),[27,0]);

for(const id of ['lotus+scythe','sun+magnet']){
  const s=field(null,[[320,0]]);
  for(const part of recipes.get(id)) s.skills[part]=maxRank;
  s.fusions=[{id,cooldown:0}];
  assert.equal(play(s).length,0,'wait for a target in range');
  s.enemies[0].x=140;
  const copy=JSON.parse(JSON.stringify(s));
  for(let i=0;i<6;i++) assert.deepEqual(play(s),play(copy));
  assert.ok(s.enemies[0].hp<800);
}

// The upgraded regular attack must beat rank V even between extra casts.
for(const id of arsenal){
  const plain=field(null,[[150,0]]);
  plain.skills[id]=maxRank;
  const upgraded=structuredClone(plain);
  upgraded.skills.bolt=maxRank;
  upgraded.fusions=[{id:'bolt+'+id,cooldown:60}];
  play(plain);
  play(upgraded);
  assert.ok(upgraded.enemies[0].hp<plain.enemies[0].hp,id);
}
const sun=field('sun',[[25,0]]);
sun.skills.sun=sun.skills.bolt=maxRank;
sun.fusions=[{id:'bolt+sun',cooldown:60}];
assert.equal(play(sun).length,0,'sun waits for a foe inside its ring');

// One isolated target lies in every pattern. Exercise every legal cast
// and verify that the combined effects issue only one damage event.
const s=field(null,[[150,0]]);
const [enemy]=s.enemies;
for(const [id,parts] of recipes){
  const events=[],hits=[];
  enemy.x=150;
  for(const part of parts) s.skills[part]=maxRank;
  s.fusions=[{id,cooldown:0}];
  fireFusions(s,events,nearest,(_,target,damage)=>hits.push(damage));
  assert.equal(hits.length,1,id);
  assert.ok(hits[0]>0,id);
  assert.equal(parts.length,2,id);
  assert.deepEqual(new Set(events.map(e=>e.weapon)),new Set(parts),id);
}
console.log('Ember Watch weapon targeting, saved attacks and '+recipes.size+' combined impacts passed');
