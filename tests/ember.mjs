import assert from 'node:assert/strict';
import {campaignBoard,campaignLength,campaignStage,lastOpenLevel} from '../app/src/main/assets/shared/campaign.js';
import {layout} from '../app/src/main/assets/games/ember/art.js';
import {relicInfo} from '../app/src/main/assets/games/ember/markup.js';
import * as ember from '../app/src/main/assets/games/ember/model.js';

const saved=s=>JSON.parse(JSON.stringify(s));
assert.deepEqual(Object.keys(relicInfo).sort(),[...ember.relics].sort());
const seen=new Set();
for(let level=1;level<=campaignLength;level++){
  const s=campaignBoard(ember,level);
  assert.equal(ember.range.allows(campaignStage(level,ember.range)),level<=lastOpenLevel);
  assert.deepEqual(ember.create(s.size,s.seed),s);
  assert.deepEqual(saved(s),s);
  assert.deepEqual(ember.progress(s),[0,s.size]);
  assert.equal(ember.stepTo(s,s.chest),s.pos-ember.width);
  if(level>lastOpenLevel) continue;
  // Play the full campaign with one consistent strategy. Revalidate every
  // checkpoint, especially before a relic selection and during boss attacks.
  while(!s.won && s.moves<300){
    assert.ok(ember.canResume(s),'invalid save in level '+level);
    if(s.offer.length){
      assert.equal(new Set([...s.relics,...s.offer]).size,s.relics.length+3);
      assert.deepEqual(saved(s),s);
      const copy=saved(s);
      assert.equal(ember.choose(s,'unknown'),false);
      assert.equal(ember.play(s,'wait'),undefined);
      assert.deepEqual(s,copy);
      assert.ok(ember.choose(s,s.offer[0]));
    }
    for(const e of s.enemies) seen.add(e.kind);
    const before=s.moves;
    assert.ok(ember.play(s,ember.hint(s)));
    assert.equal(s.moves,before+1);
  }
  assert.deepEqual(ember.progress(s),[s.size,s.size]);
  assert.equal(ember.lost(s),false);
  assert.equal(ember.canResume(s),false);
  assert.equal(ember.play(s,'wait'),undefined);
}
assert.deepEqual(seen,new Set(['bat','knight','witch','brute','king']));

const enemy=(kind,pos,hp=3)=>({kind,pos,hp,max:hp,aim:[],attacks:0});
function arena(...enemies){
  return {...ember.create(3,0),pos:24,walls:[],enemies,gate:3,key:2,chest:0,potion:5};
}
const duel=arena(enemy('knight',23));
assert.equal(ember.play(duel,'flare'),undefined);
assert.equal(ember.play(duel,0),undefined);
assert.equal(duel.moves,0);
ember.play(duel,'wait');
assert.equal(duel.hp,7);
assert.ok(ember.danger(duel,24));
const dodged=saved(duel);
ember.play(dodged,25);
assert.equal(dodged.hp,7);
ember.play(duel,23);
assert.equal(duel.pos,24);
assert.equal(duel.enemies[0].hp,1);
assert.equal(duel.hp,6);
ember.play(duel,23);
assert.equal(duel.kills,1);
assert.equal(duel.hp,6);

const shot=arena(enemy('witch',21));
ember.play(shot,'wait');
assert.deepEqual(shot.enemies[0].aim,[22,23,24,25,26,27]);
ember.play(shot,17);
assert.equal(shot.hp,7);
const blocked=arena(enemy('witch',21));
blocked.walls=[23];
ember.play(blocked,'wait');
assert.equal(ember.danger(blocked,24),false);
assert.equal(ember.play({...blocked,pos:27},28),undefined,'no horizontal wrap');

const wave=arena(enemy('brute',23,5));
ember.play(wave,'wait');
assert.equal(wave.enemies[0].aim.length,8);
wave.charge=4;
assert.equal(ember.play(wave,'flare'),'match');
assert.equal(wave.hp,7);
assert.equal(wave.enemies[0].hp,2);
assert.equal(wave.charge,0);
assert.deepEqual(wave.enemies[0].aim,[]);
const shield=arena(enemy('brute',23,5));
shield.shield=2;
ember.play(shield,'wait');
ember.play(shield,'wait');
assert.equal(shield.shield,0);
assert.equal(shield.wounds,0);

const combo=arena(enemy('bat',23,2),enemy('bat',22,2),enemy('bat',21,2));
Object.assign(combo,{relics:['leech','chain','crown'],hp:3,charge:0});
ember.play(combo,23);
assert.equal(combo.kills,3);
assert.equal(combo.hp,6);
assert.equal(combo.charge,4);

const sun=arena(enemy('brute',48,5));
Object.assign(sun,{charge:3,relics:['wick','sun','torch']});
ember.play(sun,'flare');
assert.equal(sun.charge,0);
assert.equal(sun.kills,1);

const door=arena();
Object.assign(door,{pos:10,key:9,relics:['plate','feather'],hp:2});
assert.equal(ember.play(door,3),undefined);
ember.play(door,9);
assert.equal(door.key,-1);
ember.play(door,10);
ember.play(door,3);
assert.equal(door.floor,2);
assert.equal(door.shield,2);
assert.equal(door.hp,4);
assert.deepEqual(door.relics,['plate','feather']);

const boss=arena(enemy('king',23,10));
Object.assign(boss,{floor:3,gate:-1,key:-1,charge:4,relics:['torch']});
ember.play(boss,'flare');
assert.ok(boss.enemies[0].rage);
assert.equal(boss.enemies.length,2);
assert.equal(ember.damage(boss.enemies[0]),3);
assert.ok(ember.canResume(saved(boss)));
boss.charge=4;
ember.play(boss,'flare');
assert.ok(boss.won);
assert.deepEqual(ember.progress(boss),[3,3]);

const death=ember.create(3,0xffffffff);
ember.play(death,38);
ember.play(death,31);
assert.ok(ember.choose(death,death.offer[0]));
for(let i=0;i<60 && !ember.lost(death);i++) ember.play(death,'wait');
assert.ok(ember.lost(death));
assert.equal(ember.play(death,38),undefined);
assert.equal(ember.canResume(death),false);
const restart=ember.create(death.size,death.seed);
assert.equal(restart.hp,7);
assert.deepEqual(restart.relics,[]);
assert.equal(restart.floor,1);
assert.equal(ember.score(restart),3);
restart.hints=ember.limit(restart)+1;
assert.equal(ember.score(restart),2);
restart.wounds=8;
assert.equal(ember.score(restart),1);
for(const invalid of [{walls:null},{enemies:[null]},{charge:5},{offer:['wick']},{relics:['unknown']},{pos:49}]){
  assert.equal(ember.canResume({...restart,...invalid}),false);
}
for(const [w,h] of [[316,376],[283,312],[356,548],[455,352]]){
  const l=layout(w,h);
  assert.equal(l.cell(w/2,h/2),24);
  assert.equal(l.cell(w/2,1),undefined);
  for(let i=0;i<49;i++) assert.equal(l.cell(l.left+(ember.x(i)+.5)*l.step,l.top+(ember.y(i)+.5)*l.step),i);
}
console.log('Ember Watch campaign, saves, combat, relics, boss and touch layout passed');
