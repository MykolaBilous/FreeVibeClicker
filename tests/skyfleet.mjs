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
function isolated(x,d=.52,hp=1,kind=0){
  const s=game.create(8,31);
  s.gifts=[];
  s.units=[{id:1,x,d,hp,max:hp,kind,wind:0}];
  return s;
}
function pilot(s,idle=false){
  const effects=[];
  const turns=()=>Math.floor(s.passed/2);
  const duration=[];
  let last=0;
  for(let i=0;i<16000 && !finished(s);i++){
    if(s.upgrade) assert.ok(game.choose(s,game.perks[turns()%3]));
    if(s.tick%24===0) game.steer(s,idle ? .5 : game.hint(s));
    effects.length=0;
    const wave=s.passed;
    game.step(s,effects);
    assert.ok(s.arrows.length<=440 && s.archers<=game.maxArchers);
    if(wave!==s.passed){
      duration.push(s.tick-last);
      last=s.tick;
    }
    if((s.tick%500===0 || s.upgrade) && !finished(s)) assert.ok(game.canResume(s));
  }
  assert.ok(finished(s),'Unfinished battle '+s.level);
  if(!idle){
    assert.ok(s.boss.turn>=1 && s.boss.stage===2,'No instant boss kill');
    assert.equal(duration.length,s.size);
    assert.ok(duration.slice(0,-1).every(n=>n>=275));
  }
  return game.score(s);
}

const first=campaignBoard(game,1);
const ready=snapshot(first);
advance(first,180);
assert.deepEqual(first,ready);
assert.equal(game.hint(first),.18);
assert.equal(first.archers,16);
assert.equal(first.units.length,30);
game.steer(first,.025);
advance(first,128);
assert.equal(first.archers,28,'Aiming at the parapet also captures the blue banner');
assert.ok(first.kills>0);
assert.ok(first.units[0].d<ready.units[0].d,'The enemy advances on the archers');
assert.deepEqual(game.progress(first),[0,8]);
assert.ok(game.canResume(first));
assert.ok(!game.canResume({...first,archers:49}));
assert.ok(!game.canResume({...first,units:[{}]}));
assert.ok(!game.canResume({...first,boss:{}}));
assert.ok(!game.canResume({...first,weapon:{speed:8}}));
assert.ok(!game.canResume({...first,arrows:[{x:-1}]}));

const combo=snapshot(ready);
game.steer(combo,.82);
assert.ok(advance(combo,76).some(e=>e.kind==='fire'));
game.steer(combo,.18);
advance(combo,140);
assert.equal(combo.archers,28);
assert.ok(combo.fire>240);
const replay=snapshot(combo);
assert.ok(game.canResume(replay));
assert.deepEqual(advance(combo,100),advance(replay,100));
assert.deepEqual(combo,replay);

// A small automatic correction reaches either wall. Pointing at the
// middle cannot clear the parapets, even with a full legion.
for(const x of [.023,.977]){
  for(const aim of [x,x<.5 ? .18 : .82,.5]){
    const s=isolated(x);
    s.archers=48;
    s.x=aim;
    game.steer(s,aim);
    advance(s,58);
    assert.equal(s.kills,aim===.5 ? 0 : 1,'Edge '+x+' from '+aim);
    const {center,half}=game.ranks(s);
    assert.ok(center-half>0 && center+half<1);
  }
}

// A diagonal shot crosses the whole hitbox between samples. A piercing
// arrow may strike each enemy along the path only once.
const mark=isolated(.26,.205,4);
mark.cooldown=20;
mark.arrows=[{x:.2,d:.19,dx:.12,dd:.023,delay:0,power:1,fire:false,pierce:1,seen:[],ttl:42}];
game.steer(mark,.54);
game.step(mark,[]);
assert.equal(mark.units[0].hp,3);
assert.deepEqual(mark.arrows[0].seen,[1]);
mark.arrows[0].x=.26;
mark.arrows[0].d=.20;
mark.arrows[0].dx=0;
mark.units.unshift({...mark.units[0],d:.253,id:2});
advance(mark,3);
assert.deepEqual(mark.units.map(u=>u.hp),[2,3]);
assert.equal(mark.arrows.length,0);
assert.equal(mark.x,.54,'Steering does not snap to a lane');

function hold(s,kind,value=0){
  s.gifts=[{kind,value,x:.5,d:.26,hold:0}];
  game.steer(s,.5);
  return advance(s,game.holdTime);
}
const route=isolated(.05,.8,100);
hold(route,'multiply');
assert.equal(route.archers,32);
hold(route,'multiply');
assert.equal(route.archers,48);
route.shield=true;
hold(route,'loss',-9);
assert.deepEqual([route.shield,route.archers,route.hits],[false,48,0]);
hold(route,'loss',-9);
assert.equal(route.archers,39);
assert.equal(game.cost(route),2);
const charge=isolated(.05,.8,100);
hold(charge,'charge',2);
assert.equal(charge.archers,34);

const enhanced=isolated(.5,.8,10000);
enhanced.weapon={power:2,speed:1,pierce:1};
enhanced.fire=enhanced.double=480;
game.steer(enhanced,.5);
game.step(enhanced,[]);
assert.equal(enhanced.cooldown,12);
assert.ok(enhanced.arrows.every(a=>a.fire && a.power===9 && a.pierce===1));
advance(enhanced,479);
assert.deepEqual([enhanced.fire,enhanced.double,game.interval(enhanced)],[0,0,24]);

// A flanking enemy stops at the front, closes the gap, winds up and
// attacks repeatedly. A shield absorbs only the first hit.
const breach=isolated(.023,.05,1000,1);
game.steer(breach,.5);
breach.shield=true;
const blows=advance(breach,160);
assert.equal(breach.units.length,1);
assert.ok(breach.units[0].x>.24 && breach.units[0].d>0);
assert.equal(breach.melee,1);
assert.ok(blows.filter(e=>e.kind==='slash').length>=2);
assert.equal(breach.hits,1);
assert.equal(breach.archers,14);
advance(breach,90);
assert.equal(breach.archers,12);
assert.equal(game.cost(breach),1);
const dodge=isolated(.3,.05,120);
game.steer(dodge,.5);
advance(dodge,5);
assert.ok(dodge.units[0].wind);
game.steer(dodge,.94);
advance(dodge,20);
assert.equal(dodge.units[0].wind,0);
assert.equal(dodge.hits,0);

const choice=snapshot(ready);
while(!choice.upgrade && choice.tick<850){
  if(choice.tick%24===0) game.steer(choice,game.hint(choice));
  game.step(choice,[]);
}
assert.ok(choice.upgrade && game.canResume(choice));
assert.equal(choice.passed,1);
const frozen=snapshot(choice);
game.steer(choice,.9);
advance(choice,90);
assert.deepEqual(choice,frozen);
assert.ok(!game.choose(choice,'invalid'));
assert.ok(game.choose(choice,'power'));
assert.ok(!game.choose(choice,'speed'));
assert.equal(choice.weapon.power,1);
assert.equal(choice.units.length,game.waveStats(choice).count);
assert.ok(game.canResume(choice));
const capped=snapshot(frozen);
capped.weapon.power=game.maxRank;
assert.ok(!game.choose(capped,'power'));
assert.ok(game.choose(capped,'pierce'));

const boss=campaignBoard(game,lastOpenLevel);
boss.passed=boss.size-1;
boss.units=[];
boss.gifts=[];
boss.archers=24;
boss.boss.hp=Math.floor(boss.boss.max/2)+1;
game.steer(boss,.5);
advance(boss,75);
assert.ok(game.guarded(boss));
assert.ok(boss.units.length);
assert.ok(game.threatened(boss,boss.x));
const evade=snapshot(boss);
assert.ok(game.canResume(evade));
game.steer(evade,game.hint(evade));
advance(evade,evade.boss.attack);
assert.equal(evade.archers,24);
const impact=advance(boss,boss.boss.attack);
assert.equal(boss.archers,12);
assert.ok(!game.guarded(boss));
assert.ok(impact.some(e=>e.kind==='strike'));

// An arrow crosses half health on the very tick the first telegraph appears.
// Its radius and damage must use the original cast until the strike lands.
const transition=campaignBoard(game,12);
transition.passed=transition.size-1;
transition.units=[];
transition.gifts=[];
transition.boss.age=72;
transition.boss.hp=Math.floor(transition.boss.max/2)+1;
transition.arrows=[{x:.5,d:.5,dx:0,dd:.038,delay:0,power:1,fire:false,pierce:0,seen:[],ttl:10}];
game.steer(transition,.5);
advance(transition,1);
assert.equal(transition.boss.stage,2);
assert.equal(transition.boss.attackStage,1);
assert.equal(game.warningProgress(transition),0);
const midCast=snapshot(transition);
assert.ok(game.canResume(midCast));
const duration=midCast.boss.attack;
for(let k=1;k<duration;k++){
  advance(midCast,1);
  assert.ok(Math.abs(game.warningProgress(midCast)-k/duration)<1e-6);
}
advance(midCast,1);
assert.equal(midCast.archers,7);
assert.equal(game.warningProgress(midCast),0);

const legacy={generator:1,seed:15,size:8,level:4,ships:9,passed:1};
const lastVersion={generator:2,seed:15,size:8,level:4,archers:15,passed:3};
const old={completed:3,stars:{3:2},boards:{4:legacy},free:lastVersion,recordRun:{board:legacy,streak:4}};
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
  routes.add(JSON.stringify(board.units));
  assert.ok(game.canResume(board));
  let stats=game.waveStats(board);
  for(let passed=1;passed<board.size-1;passed++){
    const next=game.waveStats({...board,passed});
    assert.ok(next.count>stats.count && next.count<=stats.count+6);
    assert.ok(next.shields>=stats.shields && next.mages>=stats.mages);
    assert.ok(next.speed>stats.speed && next.speed<.0022);
    stats=next;
  }
  assert.equal(pilot(board),3,'Perfect run '+level);
  assert.equal(pilot(idle,true),0,'No stationary victory '+level);
  assert.ok(game.lost(idle));
  const ended=snapshot(board);
  advance(board,60);
  assert.deepEqual(board,ended);
}
assert.equal(routes.size,lastOpenLevel);
for(const size of game.range.open){
  const free=game.create(size,0);
  assert.deepEqual(free,game.create(size,0));
  assert.notDeepEqual(free.units,game.create(size,1).units);
  assert.equal(pilot(free),3);
  const record=game.recordBoard({size,seed:0xffffffff,streak:10});
  assert.ok(game.canResume(record));
  assert.equal(pilot(record),3);
}
console.log('Last Legion waves, aiming, melee, upgrades, loot, boss, saves and scoring passed');
