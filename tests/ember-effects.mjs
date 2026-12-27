import assert from 'node:assert/strict';
import * as game from '../app/src/main/assets/games/ember/model.js';
import {effectLife,limitEffects} from '../app/src/main/assets/games/ember/effects.js';

// Keep quick spells readable and give the slower ones at least 1.5 seconds.
for(const kind of ['chain','frostRay','lance','nova','fan','prism']){
  assert.ok(effectLife({kind})>=36,kind);
}
for(const kind of ['lotus','void','treasure','fusion']){
  assert.ok(effectLife({kind})>=90,kind);
}
const hit={kind:'hit',fatal:false},kill={...hit,fatal:true};
assert.ok(effectLife(kill)>=60 && effectLife(kill)>effectLife(hit));

// A single nova can kill a whole pack before all the gems are collected.
const s=game.create(3,321,1);
game.start(s);
s.skills.nova=5;
s.bolt=s.next=600;
s.enemies=Array.from({length:game.enemyLimit},(_,id)=>({...s.enemies[0],id,x:id-66,y:40}));
const events=[{kind:'treasure'}];
game.step(s,0,0,events);
const deaths=events.filter(e=>e.fatal);
assert.equal(deaths.length,game.enemyLimit);
assert.equal(s.kills,deaths.length);
events.push(...Array.from({length:game.gemLimit},()=>({kind:'xp'})));
limitEffects(events);
assert.ok(events.length<=100);
assert.deepEqual(events.slice(0,2).map(e=>e.kind),['treasure','nova']);
const retained=events.filter(e=>e.fatal);
assert.ok(retained.length>0);
assert.deepEqual(retained,deaths.slice(-retained.length));
assert.equal(events.at(-1).kind,'xp');
console.log('Ember Watch effect duration and crowded kill feedback passed');
