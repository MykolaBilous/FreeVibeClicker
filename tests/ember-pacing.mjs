import assert from 'node:assert/strict';
import {campaignBoard,lastOpenLevel} from '../app/src/main/assets/shared/campaign.js';
import * as game from '../app/src/main/assets/games/ember/model.js';

function resume(s,stage){
  const save=JSON.parse(JSON.stringify({completed:stage-1,boards:{[stage]:s}}));
  game.migrate(save);
  const loaded=save.boards[stage];
  assert.ok(game.canResume(loaded));
  assert.equal(loaded.tick,s.tick);
  assert.deepEqual(game.progress(loaded),game.progress(s));
  return loaded;
}

// Check the last tick of every stage, including waves that cannot evenly
// divide the full countdown into whole simulation ticks.
let seconds=0;
const waves=new Set([4,9,16,31,52]);
let size=3;
for(let stage=1;stage<=lastOpenLevel;stage++){
  if(waves.has(stage)) size++;
  seconds+=stage<=2?30:stage<=8?5:stage<=15?3:1;
  const s=campaignBoard(game,stage),deadline=seconds*60;
  assert.equal(s.stage,stage);
  assert.equal(s.size,size,'wave count on stage '+stage);
  assert.equal(game.bossTime(s),deadline,'stage '+stage);
  const period=game.period(s);
  assert.equal(period,Math.floor(deadline/s.size));
  game.start(s);
  for(let i=1;i<s.size;i++){
    s.tick=i*period-1;
    assert.equal(game.wave(s),i);
    s.tick++;
    assert.equal(game.wave(s),i+1);
    assert.deepEqual(game.progress(s),[i,s.size+1]);
  }
  Object.assign(s,{tick:deadline-2,enemies:[],items:[],next:120});
  game.step(s,0,0);
  assert.equal(s.tick,deadline-1);
  assert.equal(s.boss,false,'early boss on stage '+stage);
  assert.equal(game.wave(s),s.size);
  assert.deepEqual(game.progress(s),[s.size-1,s.size+1]);
  const loaded=resume(s,stage),events=[];
  assert.equal(game.bossTime(loaded),deadline);
  game.step(loaded,0,0,events);
  assert.ok(loaded.boss,'missing boss on stage '+stage);
  assert.equal(loaded.tick,deadline);
  assert.deepEqual(game.progress(loaded),[s.size,s.size+1]);
  const battle=resume(loaded,stage);
  game.step(battle,0,0,events);
  assert.equal(events.filter(e=>e.kind==='arrival').length,1);
  assert.equal(battle.enemies.filter(e=>e.kind==='boss').length,1);
}

// An active save keeps its original 15-second waves. Test both a level
// that became shorter and one that became longer in the new campaign.
for(const stage of [1,2]){
  const old=game.create(3,91,stage);
  delete old.stage;
  assert.equal(game.bossTime(resume(old,stage)),stage*30*60,'an unstarted map adopts the new clock');
  game.start(old);
  Object.assign(old,{tick:45*60-2,enemies:[],next:120});
  const loaded=resume(old,stage);
  assert.equal(game.period(loaded),15*60);
  assert.equal(game.bossTime(loaded),45*60);
  game.step(loaded,0,0);
  assert.ok(!loaded.boss);
  game.step(loaded,0,0);
  assert.ok(loaded.boss);
  assert.equal(game.bossTime(campaignBoard(game,stage)),stage*30*60);
}

for(const s of [game.createFree(12),game.recordBoard({seed:12})]){
  game.start(s);
  assert.equal(game.period(s),30*60);
  Object.assign(s,{tick:10*60*60-2,enemies:[],next:120});
  game.step(s,0,0);
  assert.ok(!s.boss);
  game.step(s,0,0);
  assert.ok(s.boss);
  assert.deepEqual(game.progress(s),[0,1]);
}
console.log('Ember Watch campaign countdowns, boss arrivals, save continuity and endless clocks passed');
