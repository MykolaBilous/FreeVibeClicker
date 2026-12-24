import assert from 'node:assert/strict';
import {campaignBoard,lastOpenLevel} from '../app/src/main/assets/shared/campaign.js';
import * as game from '../app/src/main/assets/games/skyfleet/model.js';

const snapshot=s=>JSON.parse(JSON.stringify(s));
const finished=s=>!s.archers || s.passed===s.size;
function advance(s,ticks){
  const effects=[];
  for(let i=0;i<ticks;i++) game.step(s,effects);
  return effects;
}
function pilot(s){
  const effects=[];
  do{
    if(s.tick%30===0) game.steer(s,game.hint(s));
    effects.length=0;
    game.step(s,effects);
    assert.ok(s.arrows.length<=160 && s.archers<=game.maxArchers);
    assert.ok(s.tick<18000,'Unfinished battle '+s.level);
  }while(!finished(s));
  return game.score(s);
}

const first=campaignBoard(game,1);
const ready=snapshot(first);
advance(first,180);
assert.deepEqual(first,ready);
assert.equal(game.hint(first),.18);
assert.equal(first.archers,16);
assert.ok(first.rows[0].units.length>=40);
game.steer(first,.14);
advance(first,first.until);
assert.equal(first.archers,28);
assert.ok(first.kills>0);
assert.deepEqual(game.progress(first),[1,8]);
assert.ok(game.canResume(first));
assert.ok(!game.canResume({...first,archers:49}));
assert.ok(!game.canResume({...first,rows:[]}));
assert.ok(!game.canResume({...first,boss:{}}));
assert.ok(!game.canResume({...first,arrows:[{x:-1}]}));

// Break the barrel, then cross the bridge in time to pass through the portal.
const combo=snapshot(ready);
game.steer(combo,.82);
const rewards=advance(combo,114);
assert.ok(rewards.some(e=>e.kind==='fire'));
assert.ok(combo.fire>440);
game.steer(combo,.18);
advance(combo,combo.until);
assert.equal(combo.archers,28);
assert.ok(combo.fire>400);
assert.ok(combo.kills>first.kills);
const replay=snapshot(combo);
assert.ok(game.canResume(replay));
assert.deepEqual(advance(combo,170),advance(replay,170));
assert.deepEqual(combo,replay);

// Clearing only the nearest skeleton must not hit another one behind it.
const mark=game.create(8,0);
mark.rows[0].units=[{kind:1,hp:3,x:.5,z:-.08},{kind:0,hp:1,x:.5,z:-.2}];
mark.arrows=[{origin:.5,x:.5,d:.192,fire:true}];
game.steer(mark,.54);
game.step(mark,[]);
assert.equal(mark.kills,1);
assert.equal(mark.rows[0].units[0].hp,3);
assert.equal(mark.arrows.length,0);
game.step(mark,[]);
assert.equal(mark.x,.54,'Steering does not snap to a lane');
mark.double=480;
mark.fire=480;
mark.cooldown=1;
// Keep this timer check independent of subsequent barrel pickups.
for(const row of mark.rows) row.gifts=[];
game.step(mark,[]);
assert.equal(mark.cooldown,12);
assert.ok(mark.arrows.every(a=>a.fire));
advance(mark,479);
assert.equal(mark.double,0);
assert.equal(mark.fire,0);

function cross(s,kind,value=0){
  s.rows[0]={units:[],gifts:[{kind,value,x:.5}],breach:false};
  s.until=1;
  game.steer(s,.5);
  return advance(s,1);
}
const route=game.create(12,19);
cross(route,'multiply');
assert.equal(route.archers,32);
cross(route,'multiply');
assert.equal(route.archers,48);
route.shield=true;
cross(route,'loss',-9);
assert.deepEqual([route.shield,route.archers,route.hits],[false,48,0]);
cross(route,'loss',-9);
assert.equal(route.archers,39);
assert.equal(game.cost(route),2);
cross(route,'loss',-6);
assert.equal(game.cost(route),1);
cross(route,'charge',12);
assert.equal(route.archers,45);
assert.equal(game.cost(route),1);

// A single wave can cost the formation at most one hit.
const breach=game.create(8,1);
game.steer(breach,.5);
breach.rows[0].units=Array.from({length:8},()=>({kind:0,hp:1,x:.5,z:-.2}));
breach.until=3;
advance(breach,3);
assert.equal(breach.hits,1);
assert.equal(breach.archers,12);

const boss=campaignBoard(game,lastOpenLevel);
boss.passed=boss.size-1;
boss.rows=[];
boss.archers=24;
boss.boss.hp=Math.floor(boss.boss.max/2)+1;
game.steer(boss,.5);
advance(boss,56);
assert.equal(boss.boss.stage,2);
assert.ok(boss.boss.guards.length);
assert.ok(game.threatened(boss,boss.x));
const evade=snapshot(boss);
assert.ok(game.canResume(evade));
game.steer(evade,game.hint(evade));
advance(evade,evade.boss.attack);
assert.equal(evade.archers,24);
const impact=advance(boss,boss.boss.attack);
assert.equal(boss.archers,11);
assert.ok(impact.some(e=>e.kind==='strike'));

const legacy={generator:1,seed:15,size:8,level:4,ships:9,passed:1};
const old={completed:3,stars:{3:2},boards:{4:legacy},free:legacy,recordRun:{board:legacy,streak:4}};
game.migrate(old);
assert.equal(old.recordRun.streak,4);
assert.equal(old.stars[3],2);
for(const restored of [old.free,old.boards[4],old.recordRun.board]){
  assert.deepEqual(restored,game.create(8,15,4));
}

const routes=new Set();
for(let level=1;level<=lastOpenLevel;level++){
  const board=campaignBoard(game,level);
  const idle=snapshot(board);
  routes.add(JSON.stringify(board.rows));
  assert.ok(game.canResume(board));
  assert.equal(pilot(board),3,'Perfect run '+level);
  game.steer(idle,.5);
  advance(idle,7200);
  assert.ok(game.lost(idle),'No stationary victory '+level);
  assert.equal(game.score(idle),0);
  const ended=snapshot(board);
  advance(board,60);
  assert.deepEqual(board,ended);
}
assert.equal(routes.size,lastOpenLevel);
for(const size of game.range.open){
  const free=game.create(size,0);
  assert.deepEqual(free,game.create(size,0));
  assert.notDeepEqual(free.rows,game.create(size,1).rows);
  assert.equal(pilot(free),3);
  const record=game.recordBoard({size,seed:0xffffffff,streak:10});
  assert.ok(game.canResume(record));
  assert.equal(pilot(record),3);
}
console.log('Last Legion routes, arrows, portals, boss, migration and scoring passed');
