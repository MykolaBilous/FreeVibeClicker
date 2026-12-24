import assert from 'node:assert/strict';
import {campaignBoard,lastOpenLevel} from '../app/src/main/assets/shared/campaign.js';
import * as model from '../app/src/main/assets/games/skyfleet/model.js';

const snapshot=s=>JSON.parse(JSON.stringify(s));
const finished=s=>!s.ships || s.passed===s.size;
function fly(s,ticks){
  const effects=[];
  for(let i=0;i<ticks;i++) model.step(s,effects);
  return effects;
}
function pilot(s){
  const effects=[];
  do{
    if(s.tick%30===0) model.steer(s,model.hint(s));
    model.step(s,effects);
    assert.ok(s.volleys.length<=3 && s.ships<=model.maxFleet);
    assert.ok(s.tick<18000,'Unfinished flight '+s.level);
  }while(!finished(s));
  return model.score(s);
}

const first=campaignBoard(model,1);
const ready=snapshot(first);
fly(first,180);
assert.deepEqual(first,ready);
assert.equal(model.hint(first),0);
model.steer(first,0);
fly(first,first.until);
assert.equal(model.lane(first),0);
assert.equal(first.ships,4);
assert.deepEqual(model.progress(first),[1,8]);
assert.ok(model.canResume(first));
assert.ok(!model.canResume({...first,ships:16}));
assert.ok(!model.canResume({...first,rows:[]}));
assert.ok(!model.canResume({...first,boss:{}}));
assert.ok(!model.canResume({...first,volleys:[{lane:-1}]}));

// A volley hits the nearest target, never a hidden row or two in one shot.
const test=model.create(8,0);
test.rows[0][1]={kind:'pirates',hp:2,max:2};
test.rows[1][1]={kind:'charge',value:-2};
test.rows[2][1]={kind:'pirates',hp:3,max:3};
model.steer(test,1);
fly(test,14);
assert.equal(test.rows[0][1].hp,1);
assert.equal(test.rows[1][1].value,-2);
fly(test,37);
assert.equal(test.rows[0][1].hp,0);
assert.equal(test.rows[1][1].value,-1);
assert.equal(test.rows[2][1].hp,3);
fly(test,91);
assert.equal(test.rows[1][1].value,5);
assert.equal(test.rows[2][1].hp,3);

function collect(s,gate){
  s.rows[s.passed][1]=gate;
  s.until=1;
  model.steer(s,1);
  return fly(s,1);
}
const route=model.create(12,19);
collect(route,{kind:'add',value:3});
collect(route,{kind:'double'});
assert.equal(route.ships,8);
collect(route,{kind:'double'});
assert.equal(route.ships,15);
collect(route,{kind:'shield'});
collect(route,{kind:'shield'});
collect(route,{kind:'add',value:-2});
assert.deepEqual([route.shield,route.ships,route.hits],[false,15,0]);
collect(route,{kind:'charge',value:-2});
assert.equal(route.ships,13);
assert.equal(model.cost(route),2);
collect(route,{kind:'pirates',hp:5,max:5});
assert.equal(model.cost(route),1);
collect(route,{kind:'boost'});
assert.equal(route.boost,480);
fly(route,480);
assert.equal(route.boost,0);

const boss=campaignBoard(model,lastOpenLevel);
boss.passed=boss.size-1;
boss.ships=6;
boss.boss.hp=140;
model.steer(boss,1);
fly(boss,66);
assert.ok(boss.boss.attack>0);
assert.equal(boss.boss.mask,6);
const evade=snapshot(boss);
assert.ok(model.canResume(evade));
model.steer(evade,model.hint(evade));
fly(evade,evade.boss.attack);
assert.equal(evade.ships,6);
const replay=snapshot(boss);
const impact=fly(boss,boss.boss.attack);
assert.deepEqual(fly(replay,replay.boss.attack),impact);
assert.deepEqual(replay,boss);
assert.equal(boss.ships,2);
assert.ok(impact.some(e=>e.kind==='beam'));

const routes=new Set();
for(let level=1;level<=lastOpenLevel;level++){
  const board=campaignBoard(model,level);
  const idle=snapshot(board);
  routes.add(JSON.stringify(board.rows));
  assert.ok(model.canResume(board));
  assert.equal(pilot(board),3,'Perfect run '+level);
  model.steer(idle,1);
  fly(idle,7200);
  assert.ok(model.lost(idle),'No stationary victory '+level);
  assert.equal(model.score(idle),0);
  const ended=snapshot(board);
  fly(board,60);
  assert.deepEqual(board,ended);
}
assert.equal(routes.size,lastOpenLevel);
for(const size of model.range.open){
  const free=model.create(size,0);
  assert.deepEqual(free,model.create(size,0));
  assert.notDeepEqual(free.rows,model.create(size,1).rows);
  assert.equal(pilot(free),3);
  const record=model.recordBoard({size,seed:0xffffffff,streak:10});
  assert.ok(model.canResume(record));
  assert.equal(pilot(record),3);
}
console.log('Skyfleet routes, boss, gate math, saves and scoring passed');
