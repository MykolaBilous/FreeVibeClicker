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
  const duration=[];
  let last=0,upgradedOn=-1;
  for(let i=0;i<16000 && !finished(s);i++){
    if(s.tick%24===0) game.steer(s,idle ? .5 : game.hint(s));
    effects.length=0;
    const wave=s.passed;
    game.step(s,effects);
    assert.equal(s.tick,i+1,'Combat continues without a reward screen');
    assert.ok(s.arrows.length<=440 && s.archers<=game.maxArchers);
    for(const event of effects){
      if(!game.perks.includes(event.kind)) continue;
      assert.notEqual(upgradedOn,wave,'Only one weapon from each pair');
      assert.equal(s.weapon[event.kind],event.rank);
      assert.ok(event.rank<=game.maxRank);
      upgradedOn=wave;
    }
    if(wave!==s.passed){
      duration.push(s.tick-last);
      last=s.tick;
    }
    if((s.tick%500===0 || wave!==s.passed) && !finished(s)) assert.ok(game.canResume(s));
  }
  assert.ok(finished(s),'Unfinished battle '+s.level);
  if(!idle){
    assert.ok(s.boss.turn>=1 && s.boss.stage===2,'No instant boss kill');
    assert.equal(duration.length,s.size);
    assert.ok(duration.slice(0,-1).every(n=>n>=42));
    assert.ok(upgradedOn>=1);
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
charge.archers=game.maxArchers;
assert.ok(hold(charge,'recruit',9).some(e=>e.kind==='double'));
assert.equal(charge.double,180);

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

// The next wave begins automatically and brings two rolling barrels.
const choice=snapshot(ready);
while(!choice.passed && choice.tick<850){
  if(choice.tick%24===0) game.steer(choice,game.hint(choice));
  game.step(choice,[]);
}
assert.ok(game.canResume(choice));
assert.equal(choice.waveAge,0);
assert.equal(choice.passed,1);
assert.deepEqual(choice.gifts.map(g=>g.kind),['power','speed']);
assert.ok(choice.gifts.every(g=>game.weaponBarrel(g) && game.barrel(g) && g.life===240));
assert.equal(choice.units.length,game.waveStats(choice).count);
for(const target of choice.gifts){
  const field=snapshot(choice);
  const position=target.x<.5 ? .025 : .975;
  assert.ok(game.weaponAim(target,position));
  assert.ok(!game.weaponAim(target,.5));
  game.steer(field,position);
  advance(field,34);
  assert.ok(field.gifts.every(g=>g.d<target.d && g.ttl===206));
  assert.ok(field.arrows.some(a=>a.weapon===target.kind));
  const saved=snapshot(field);
  assert.ok(game.canResume(saved));
  const effects=advance(field,70);
  assert.deepEqual(effects,advance(saved,70));
  assert.deepEqual(saved,field);
  assert.equal(field.weapon[target.kind],1);
  assert.equal(effects.filter(e=>game.perks.includes(e.kind)).length,1);
  assert.ok(field.gifts.every(g=>g.taken));
  assert.ok(game.canResume(field));
}

const missed=snapshot(choice);
missed.x=.5;
game.steer(missed,.5);
missed.units=[{id:1,x:.02,d:.95,kind:0,hp:500,max:500,wind:0}];
advance(missed,239);
assert.ok(missed.gifts.every(g=>g.ttl===1 && !g.taken && g.hp===g.max));
assert.ok(advance(missed,1).some(e=>e.kind==='miss'));
assert.ok(missed.gifts.every(g=>g.taken));
assert.deepEqual(missed.weapon,ready.weapon);
assert.ok(game.canResume(missed));

// A crossing arrow counts only if it was aimed at this barrel on release.
// Fire and power do not bypass its displayed number of required hits.
const target=snapshot(choice);
target.cooldown=20;
const crate=target.gifts[0];
crate.lock=0;
const arrow={x:crate.x,d:crate.d-.02,dx:0,dd:.038,delay:0,power:9,fire:true,pierce:2,seen:[],ttl:20};
target.arrows=[{...arrow},{...arrow,weapon:'speed'},{...arrow,weapon:'power'}];
advance(target,1);
assert.equal(crate.hp,crate.max-1);
assert.ok(!game.canResume({...choice,gifts:[{...crate,ttl:0}]}));
assert.ok(!game.canResume({...choice,weapon:{...choice.weapon,power:game.maxRank}}));

// Both barrels are visible immediately, but arrows from the previous aim
// cannot select one before the player has had time to move.
const deliberate=snapshot(choice);
deliberate.double=200;
deliberate.x=.82;
game.steer(deliberate,.82);
advance(deliberate,17);
assert.ok(deliberate.arrows.every(a=>!a.weapon));
assert.ok(deliberate.gifts.every(g=>g.lock===game.weaponDelay-17));
game.steer(deliberate,.18);
advance(deliberate,85);
assert.deepEqual(deliberate.weapon,{power:1,speed:0,pierce:0});

const quiet=snapshot(ready);
quiet.units=[];
quiet.gifts=[];
game.steer(quiet,.5);
advance(quiet,20);
assert.equal(quiet.arrows.length,0,'No firing during an empty intermission');
assert.ok(game.canResume(quiet));

// A caster can be interrupted. If ignored it calls one squad and stops.
const caster=isolated(.18,.56,1,2);
caster.units[0].cast=0;
game.steer(caster,.9);
advance(caster,1);
assert.equal(caster.units[0].cast,game.castTime);
const interrupted=snapshot(caster);
assert.ok(game.canResume(interrupted));
interrupted.units.unshift({id:2,x:.95,d:.93,hp:10,max:10,kind:0,wind:0});
game.steer(interrupted,.18);
assert.ok(!advance(interrupted,game.castTime).some(e=>e.kind==='summon'));
assert.equal(interrupted.kills,1);
const calls=advance(caster,2*game.castTime);
assert.equal(calls.filter(e=>e.kind==='summon').length,1);
assert.equal(caster.units.length,4);
assert.ok(game.canResume(caster));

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
assert.equal(evade.double,0);
const late=snapshot(boss);
advance(late,late.boss.attack-game.dodgeTime);
game.steer(late,.94);
advance(late,5);
const afterPause=snapshot(late);
assert.ok(game.canResume(afterPause));
const dodgeEvents=advance(late,late.boss.attack);
assert.deepEqual(dodgeEvents,advance(afterPause,afterPause.boss.attack));
assert.ok(dodgeEvents.some(e=>e.kind==='dodge'));
assert.equal(late.double,120);
assert.equal(late.archers,24);
assert.deepEqual(afterPause,late);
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

const armor=game.create(8,16);
armor.passed=7;
armor.units=[];
armor.gifts=[];
armor.cooldown=20;
armor.arrows=[{...arrow,x:.5,d:.8,power:2,fire:false,pierce:3}];
game.steer(armor,.5);
advance(armor,1);
assert.equal(armor.boss.max-armor.boss.hp,5);

const legacy={generator:1,seed:15,size:8,level:4,ships:9,passed:1};
const lastVersion={generator:2,seed:15,size:8,level:4,archers:15,passed:3};
const old={completed:3,stars:{3:2},boards:{4:legacy},free:lastVersion,recordRun:{board:legacy,streak:4}};
game.migrate(old);
assert.equal(old.recordRun.streak,4);
assert.equal(old.stars[3],2);
for(const restored of [old.free,old.boards[4],old.recordRun.board]){
  assert.deepEqual(restored,game.create(8,15,4));
}

// A v3 save could be in combat, frozen on the old choice screen, or one
// choice away from the boss. Resume the same run in all three modes.
const running={...snapshot(first),generator:3,upgrade:false};
const pending={...snapshot(running),passed:1,upgrade:true,units:[],clear:52,archers:19,hits:1};
const finalChoice={...snapshot(pending),passed:7,weapon:{power:1,speed:1,pierce:1}};
const previous={completed:6,stars:{6:3},boards:{1:pending},free:running,recordRun:{board:finalChoice,streak:5}};
game.migrate(previous);
assert.deepEqual(previous.free,first);
assert.equal(previous.completed,6);
assert.equal(previous.stars[6],3);
assert.equal(previous.recordRun.streak,5);
for(const active of [previous.boards[1],previous.recordRun.board]){
  assert.equal(active.generator,game.generator);
  assert.ok(!('upgrade' in active));
  assert.ok(game.canResume(active));
  assert.ok(active.units.length && active.gifts.some(game.weaponBarrel));
  assert.equal(active.archers,19);
  assert.equal(active.hits,1);
  assert.equal(active.waveAge,0);
  assert.equal(active.tick,first.tick);
  advance(active,1);
  assert.equal(active.tick,first.tick+1);
}
assert.equal(previous.boards[1].passed,1);
assert.ok(game.fighting(previous.recordRun.board));
assert.deepEqual(previous.recordRun.board.weapon,{power:1,speed:1,pierce:1});
const migrated=snapshot(previous);
game.migrate(previous);
assert.deepEqual(previous,migrated);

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
