import assert from 'node:assert/strict';
import {campaignBoard,lastOpenLevel} from '../app/src/main/assets/shared/campaign.js';
import * as game from '../app/src/main/assets/games/ember/model.js';
import {availableHero,heroes} from '../app/src/main/assets/games/ember/heroes.js';
import {maps,terrain} from '../app/src/main/assets/games/ember/terrain.js';

const copy=s=>JSON.parse(JSON.stringify(s));
const first=new Map(),locations=new Set();
const watch=[];
let onDuty;
for(let stage=1;stage<=lastOpenLevel;stage++){
  const s=campaignBoard(game,stage);
  const recruit=heroes.find(h=>h.level===stage);
  if(recruit){
    if(watch.length===2) watch.shift();
    watch.push(recruit.id);
    onDuty=recruit.id;
  }
  assert.equal(s.hero,onDuty,`watch on stage ${stage}`);
  if(!first.has(s.hero)) first.set(s.hero,stage);
  onDuty=watch.find(id=>id!==onDuty) ?? onDuty;
  assert.ok(availableHero(s.hero,stage-1));
  assert.ok(maps.includes(s.map));
  locations.add(s.map);
}
assert.deepEqual([...first.values()],[1,4,9,16,26,40]);
assert.deepEqual(locations,new Set(maps));
assert.equal(new Set(heroes.map(h=>h.weapon)).size,heroes.length);
assert.ok(heroes.every(h=>game.weapons.includes(h.weapon)));

for(const {id,level,weapon} of heroes){
  assert.equal(first.get(id),level);
  assert.equal(game.createFree(99,{hero:id},lastOpenLevel).hero,id);
  const completed=level-1,options={hero:id,map:'crypt'};
  if(level>1){
    assert.equal(availableHero(id,completed-1),false);
    assert.equal(game.createFree(99,options,completed-1).hero,'hunter');
    const invalid={boards:{},completed:completed-1,free:game.createFree(99,options,completed)};
    game.migrate(invalid);
    assert.ok(!invalid.free);
  }
  const s=game.createFree(99,options,completed);
  assert.equal(s.hero,id);
  assert.equal(s.map,'crypt');
  assert.deepEqual(game.skills.filter(k=>s.skills[k]>0),[weapon]);
  assert.equal(s.skills[weapon],1);
  assert.ok(!game.canResume({...s,skills:{...s.skills,[weapon]:0}}));
  assert.ok(!game.canResume({...s,hero:'unknown'}));
  assert.ok(!game.canResume({...s,map:'unknown'}));
  game.start(s);
  const events=[];
  while(!s.offer.length && s.tick<600 && !game.lost(s)) game.step(s,0,0,events);
  assert.ok(s.level===2 && s.kills>=12 && s.offer.length===3,id);
  assert.equal(events.some(e=>e.kind==='shot'),id==='hunter');
  const save=copy({boards:{},completed,free:s});
  game.migrate(save);
  assert.ok(game.canResume(save.free));
  assert.deepEqual(save.free,s);
  // Other starters can learn the crossbow during the run.
  if(id!=='hunter'){
    s.offer=['bolt','ruby','magnet'];
    assert.ok(game.choose(s,'bolt'));
    s.enemies=[{...s.enemies[0],x:60,y:0,hp:100,max:100}];
    game.step(s,0,0,events);
    assert.ok(events.some(e=>e.kind==='shot'));
  }
}

const legacy=game.createFree(111);
game.start(legacy);
legacy.x=288;legacy.y=96;
delete legacy.hero;
delete legacy.map;
const old={completed:39,boards:{40:copy(legacy)},free:copy(legacy),recordRun:{board:copy(legacy)}};
game.migrate(old);
for(const saved of [old.boards[40],old.free,old.recordRun.board]){
  assert.equal(saved.hero,'hunter');
  assert.equal(saved.map,'open');
  assert.ok(game.canResume(saved));
  assert.ok(!terrain(saved).blocked(saved.x,saved.y));
}
assert.equal(campaignBoard(game,40).hero,'queen');
assert.equal(game.recordBoard({seed:12}).hero,'hunter');
console.log('Ember Watch campaign introductions, free run gates, six starting weapons and old saves passed');
