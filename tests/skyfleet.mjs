import assert from 'node:assert/strict';
import {campaignBoard,lastOpenLevel} from '../app/src/main/assets/shared/campaign.js';
import * as game from '../app/src/main/assets/games/skyfleet/model.js';
import {camera} from '../app/src/main/assets/games/skyfleet/bridge.js';
import {survey} from './support/legion-balance.mjs';

const snapshot=s=>JSON.parse(JSON.stringify(s));
const finished=s=>!s.archers || s.passed===s.size;
function advance(s,ticks){
  const events=[];
  for(let i=0;i<ticks;i++) game.step(s,events);
  return events;
}
function isolated(x,d=.52,hp=1,kind=0){
  const s=game.create(8,31);
  s.archers=16;
  s.gifts=[];
  s.units=[{id:1,x,d,hp,max:hp,kind,wind:0}];
  return s;
}
function aim(s,x,ticks){
  game.steer(s,x);
  return advance(s,ticks);
}
const first=campaignBoard(game,1);
// A tap on a projected target must select its lane, including on the far
// side of the narrowing bridge and below the front row on short phones.
for(const [w,h] of [[320,568],[360,740],[568,320],[915,412],[768,1024]]){
  const view=camera(w,h,game.clamp(Math.min(w/360,h/452),.84,1.8));
  assert.ok(view.scale(1)<.55 && view.Y(1)<view.Y(.5) && view.Y(.5)<view.near);
  // Taps still hit either supply column during a pan. Dragging near the
  // archers always returns to the centre with the finger at mid-screen.
  for(const trail of [.025,.105,.5,.895,.975]){
    const offset=view.pan(trail);
    assert.ok(Math.abs(offset)<=view.pad);
    assert.equal(view.steerAt(w/2,view.near,offset),.5);
    for(const x of [.105,.895]) for(const d of [0,.08,.14,.22,.38,.62,1]){
      const aim=view.steerAt(view.X(x,d)+offset,view.Y(d),offset);
      assert.equal(game.lane(aim),game.lane(x));
    }
  }
  for(const x of [.105,.27,.5,.68,.895]){
    for(const d of [0,.14,.62,1]){
      const aim=view.aim(view.X(x,d),view.Y(d));
      assert.ok(Math.abs(x-aim)<1e-8);
      assert.equal(game.lane(aim),game.lane(x));
    }
    assert.equal(game.lane(view.aim(view.X(x),h)),game.lane(x));
  }
}
const ready=snapshot(first);
advance(first,180);
assert.deepEqual(first,ready);
assert.equal(game.hint(first),first.gifts[0].x);
assert.equal(first.archers,1);
assert.ok(first.units.every(u=>game.lane(u.x)===0));
assert.equal(first.units.length,game.waveStats(first).count);
assert.deepEqual(first.gifts.map(g=>game.lane(g.x)),[-1,1]);
assert.ok(game.standards(first.gifts[0]) && !game.barrel(first.gifts[0]));
assert.deepEqual(first.gifts[0].groups,Array(27).fill(1));
const opening=aim(first,.105,15);
assert.equal(first.archers,1);
for(let i=1;i<=27;i++){
  opening.push(...advance(first,1));
  assert.equal(first.archers,i+1);
  if(i<27) opening.push(...advance(first,5));
}
assert.equal(first.tick,172);
assert.equal(first.archers,28);
assert.ok(first.kills>0 && opening.some(e=>e.kind==='volley'));
assert.deepEqual(opening.filter(e=>e.kind==='join').map(e=>e.value),ready.gifts[0].groups);
assert.ok(first.arrows.length && first.arrows.every(a=>a.flank===-1 && !a.side));
assert.equal(first.points,100+27*20+opening.reduce((n,e)=>n+(e.kind==='fall' ? (e.unit ? 20 : 5) : 0),0));
assert.ok(first.guards.every(g=>g.hit>0 && g.hp<g.max && g.d<ready.guards[0].d));
assert.ok(first.units[0].d<ready.units[0].d);
assert.ok(game.canResume(first));
for(const bad of [{archers:game.maxArchers+1},{units:[{}]},{boss:{}},{weapon:{speed:8}},{arrows:[{x:-1}]},
  {guards:[{...first.guards[0],hp:7}]},{arrows:[{...first.arrows[0],side:1,flank:1}]},
  {armament:'unknown'},{volley:3},{trail:-.1}]){
  assert.ok(!game.canResume({...first,...bad}));
}
for(const bad of [{ttl:0},{groups:[]},{groups:[0]},{groups:[7]},{hold:game.standardTicks}]){
  assert.ok(!game.canResume({...ready,gifts:[{...ready.gifts[0],...bad}]}));
}

// Pause recruiting part-way through a standard, resume from a save and
// finish the remaining groups. No previous groups or rewards are repeated.
const partial=snapshot(ready);
aim(partial,.105,35);
aim(partial,.5,25);
const waiting=snapshot(partial.gifts[0]);
assert.ok(partial.archers>1 && partial.archers<28 && waiting.hold>0);
advance(partial,30);
assert.equal(partial.gifts[0].hold,waiting.hold);
assert.deepEqual(partial.gifts[0].groups,waiting.groups);
const restart=snapshot(partial);
assert.ok(game.canResume(restart));
const remaining=aim(restart,.105,150);
assert.deepEqual(remaining.filter(e=>e.kind==='join').map(e=>e.value),waiting.groups);
assert.deepEqual(remaining,aim(partial,.105,150));
assert.deepEqual(partial,restart);
assert.equal(partial.archers,28);
const expiring=snapshot(ready);
expiring.gifts[0].ttl=game.standardTicks-1;
expiring.x=.105;
aim(expiring,.105,60);
assert.ok(expiring.gifts[0].taken && expiring.archers===1);

// Version 5 barrels keep their original hit count. Partial columns keep
// exactly the unclaimed recruits and the fraction of a standard reached.
const legacy=snapshot(ready);
legacy.generator=5;
delete legacy.guards;
legacy.archers=16;
legacy.gifts[0]={...legacy.gifts[1],kind:'recruit',x:.105,hp:19,max:30,value:12};
const grouped=snapshot(legacy);
grouped.archers=7;
grouped.x=.105;
grouped.gifts[0]={...ready.gifts[0],groups:[4,5,6,6],hold:10};
game.migrate({boards:{1:legacy,2:grouped}});
assert.ok(game.canResume(grouped));
assert.deepEqual(grouped.gifts[0].groups,Array(21).fill(1));
assert.equal(grouped.gifts[0].hold,5);
assert.equal(aim(grouped,.105,1).filter(e=>e.kind==='join').length,1);
advance(grouped,120);
assert.equal(grouped.archers,28);
assert.ok(game.canResume(legacy) && game.barrel(legacy.gifts[0]));
assert.equal(aim(legacy,.105,90).filter(e=>e.kind==='join').length,1);
assert.equal(legacy.archers,28);

// Barrels claim the whole volley. Standards permit fire at the near flank.
for(const x of [.025,.18,.82,.975]){
  const s=snapshot(ready);
  s.x=x;
  const crate=s.gifts.find(g=>game.weaponAim(g,x));
  const hp=new Map(s.units.map(u=>[u.id,u.hp]));
  aim(s,x,27);
  if(game.standards(crate)) assert.equal(s.archers,5);
  else assert.ok(crate.hp>0 && crate.hp<crate.max);
  advance(s,140);
  assert.ok(crate.taken);
  if(game.standards(crate)) assert.ok(s.kills>0);
  else assert.deepEqual(new Map(s.units.map(u=>[u.id,u.hp])),hp);
  assert.ok(s.gifts.some(g=>!g.taken && (game.standards(g) ? !g.hold && g.groups.length===27 : g.hp===g.max)));
}
// The blast radius spans both targets. The shot is locked to the near
// flank even if the player moves to the centre while it is in flight.
for(const side of [-1,1]){
  const s=isolated(.5+side*.02,.49,200);
  s.x=.5+side*.395;
  s.armament='power';
  s.gifts=[{...snapshot(ready.gifts[0]),x:s.x}];
  const near=s.units[0],far={...near,id:2,x:.5-side*.02};
  s.units.push(far);
  aim(s,s.x,1);
  assert.ok(s.arrows.length && s.arrows.every(a=>a.flank===side));
  assert.ok(aim(s,.5,26).some(e=>e.kind==='blast'));
  assert.ok(near.hp<near.max);
  assert.equal(far.hp,far.max);
}
const center=snapshot(ready);
aim(center,.5,180);
assert.ok(center.kills>0 && center.archers===1 && center.gifts[1].hp===center.gifts[1].max);
assert.deepEqual(center.gifts[0].groups,ready.gifts[0].groups);
const both=snapshot(ready);
aim(both,.105,172);
assert.ok(aim(both,.895,90).some(e=>e.kind==='fire'));
assert.equal(both.archers,28);
assert.ok(both.fire>0 && both.gifts.every(g=>g.taken));
const saved=snapshot(both);
assert.ok(game.canResume(saved));
assert.deepEqual(advance(both,80),advance(saved,80));
assert.deepEqual(both,saved);

// The wave timer adds rows without wiping living enemies, pending shots or
// melee cooldowns. No intermission after a fast clear either.
const overlap=snapshot(ready);
overlap.archers=16;
overlap.units=[{id:1,x:.5,d:.8,hp:2000,max:2000,kind:1,wind:0}];
aim(overlap,.5,overlap.duration-1);
const survivor=overlap.units[0];
assert.equal(overlap.passed,0);
overlap.cooldown=1;
advance(overlap,1);
assert.ok(overlap.units.includes(survivor) && survivor.hp<survivor.max);
assert.ok(overlap.arrows.some(a=>a.wave===0));
assert.equal(overlap.units.length,1+game.waveStats(overlap).count);
assert.equal(overlap.waveAge,0);
assert.equal(overlap.passed,1);
const clear=snapshot(ready);
clear.units=[];
aim(clear,.5,1);
assert.ok(clear.passed===1 && clear.units.length && clear.gifts.length===2);

const choice=snapshot(first);
aim(choice,.5,choice.duration-choice.waveAge);
assert.equal(choice.passed,1);
assert.deepEqual(choice.gifts.map(g=>g.kind),['power','speed']);
for(const g of choice.gifts){
  const s=snapshot(choice);
  game.steer(s,g.x);
  for(let n=0;n<50 && !s.arrows.some(a=>a.side===game.lane(g.x));n++) advance(s,1);
  assert.ok(s.arrows.some(a=>a.side===game.lane(g.x)));
  const copy=snapshot(s);
  assert.ok(game.canResume(copy));
  const events=advance(s,110);
  assert.deepEqual(events,advance(copy,110));
  assert.deepEqual(s,copy);
  assert.equal(s.weapon[g.kind],1);
  assert.equal(s.armament,g.kind);
  assert.equal(events.filter(e=>e.rank).length,1);
  assert.ok(s.gifts.every(gift=>gift.taken));
  assert.ok(game.canResume(s));
}
const missed=snapshot(choice);
aim(missed,.5,missed.duration);
assert.deepEqual(missed.weapon,ready.weapon);
assert.equal(missed.armament,'bow');

// Release fixes the target lane and the issuing wave. A fast swipe or a
// fresh pair of barrels cannot collect the previous volley.
const target=snapshot(choice);
target.cooldown=20;
const crate=target.gifts[0];
const arrow={x:crate.x,d:crate.d-.02,dx:0,dd:.038,delay:0,power:9,fire:true,pierce:2,seen:[],ttl:20,
  armament:'power',wave:target.passed,side:-1};
target.arrows=[{...arrow,side:0},{...arrow,side:1},{...arrow,wave:0},{...arrow}];
aim(target,.895,1);
assert.equal(crate.hp,crate.max-1);

function wield(weapon){
  const s=isolated(.5,.42,99);
  s.armament=weapon;
  s.weapon[weapon]=1;
  s.units.unshift({...s.units[0],id:2,d:.49});
  s.archers=6;
  aim(s,.5,1);
  return s;
}
const scorpion=wield('power'),repeater=wield('speed'),ballista=wield('pierce');
assert.deepEqual([scorpion,repeater,ballista].map(s=>s.arrows.length),[2,6,3]);
assert.ok(game.interval(repeater)<game.interval(ballista) && game.interval(ballista)<game.interval(scorpion));
assert.equal(new Set(repeater.arrows.map(a=>a.delay)).size,2);
assert.ok(advance(scorpion,20).some(e=>e.kind==='blast'));
assert.ok(scorpion.units.every(u=>u.hp<u.max));
ballista.units[1].kind=1;
advance(ballista,14);
assert.ok(ballista.units.every(u=>u.hp<u.max),'Ballista pierces a living shield bearer');
assert.ok(ballista.arrows.some(a=>new Set(a.seen).size===2));
const ranks=snapshot(choice);
ranks.weapon.speed=2;
ranks.armament='speed';
aim(ranks,.105,140);
assert.equal(ranks.armament,'power');
assert.deepEqual(ranks.weapon,{power:1,speed:2,pierce:0});

// Fast diagonal arrows can cross an entire hitbox between two samples.
const mark=isolated(.26,.205,4);
mark.cooldown=20;
mark.arrows=[{...arrow,side:0,x:.2,d:.19,dx:.12,dd:.023,power:1,fire:false,pierce:1,armament:'pierce'}];
aim(mark,.54,1);
assert.equal(mark.units[0].hp,3);
assert.deepEqual(mark.arrows[0].seen,[1]);
mark.arrows[0].x=.26;
mark.arrows[0].d=.20;
mark.arrows[0].dx=0;
mark.units.unshift({...mark.units[0],d:.253,id:2});
advance(mark,3);
assert.deepEqual(mark.units.map(u=>u.hp),[2,3]);
assert.equal(mark.arrows.length,0);
assert.equal(mark.x,.54);

// Only enemies directly behind a shield are delayed. The other shield
// remains untouched and an exposed attacker continues down the road.
const defense=isolated(.42,.391,1000);
const held=defense.units[0],bypass={...held,id:2,x:.30};
defense.units.push(bypass);
const contact=aim(defense,.105,25);
assert.ok(held.d>bypass.d);
assert.equal(contact.filter(e=>e.kind==='guard').length,1);
assert.equal(defense.guards[0].hp,5);
assert.ok(defense.guards[0].d<defense.guards[1].d);
const contested=snapshot(defense);
assert.ok(game.canResume(contested));
const pressure=advance(defense,135);
assert.deepEqual(pressure,advance(contested,135));
assert.deepEqual(defense,contested);
assert.equal(pressure.filter(e=>e.kind==='guard').length,5);
assert.deepEqual(defense.guards.map(g=>g.hp),[0,6]);
assert.equal(defense.hits,0);
defense.gifts=[{...ready.gifts[1],kind:'shield',x:.105,hp:1}];
assert.ok(advance(defense,20).some(e=>e.kind==='shield'));
assert.ok(defense.shield);
assert.deepEqual(defense.guards,ready.guards);
assert.ok(held.d<defense.guards[0].d);

// Forced breaches cause repeated melee hits. An extra shield only stops one.
const breach=isolated(.32,.05,1000,1);
breach.shield=true;
const blows=aim(breach,.5,160);
assert.equal(breach.melee,1);
assert.ok(blows.filter(e=>e.kind==='slash').length>=2);
assert.equal(breach.hits,1);
assert.equal(breach.archers,14);
advance(breach,90);
assert.equal(breach.archers,12);
assert.equal(game.cost(breach),1);

const horn=isolated(.5,.065,1000,2);
horn.units[0].cast=90;
horn.units[0].wind=60;
horn.gifts=[{...ready.gifts[1],kind:'horn',x:.105,hp:1}];
horn.x=.105;
assert.ok(aim(horn,.105,20).some(e=>e.kind==='horn'));
assert.equal(horn.units[0].wind,0);
assert.ok(horn.units[0].d>.23 && horn.units[0].cast>90);
const rally=snapshot(ready);
rally.archers=game.maxArchers;
assert.equal(aim(rally,.105,100).filter(e=>e.kind==='double').length,1);
assert.ok(rally.double>0 && rally.double<=180);

// Both halves of a full legion contribute to the fighting. Recover the
// launch positions from two volleys, including arrows already one tick out.
const legion=isolated(.5,.81,1000);
legion.archers=game.maxArchers;
assert.equal(legion.archers,96);
const layout=game.ranks(legion);
const origins=new Set();
for(let volley=0;volley<2;volley++){
  legion.cooldown=1;
  legion.arrows=[];
  aim(legion,.5,1);
  assert.equal(legion.arrows.length,48);
  assert.ok(game.canResume(snapshot(legion)));
  for(const a of legion.arrows){
    const match=layout.slots.find(p=>{
      const x=game.archerX(layout,p),d=-p.row*game.rowDepth;
      return (a.x===x && a.d===d) || (a.x===x+a.dx && a.d===d+a.dd);
    });
    assert.ok(match,'Every shot starts at an occupied slot');
    origins.add(match.id);
  }
}
assert.equal(origins.size,legion.archers);
for(const x of [.025,.975]){
  for(let n=1;n<=game.maxArchers;n++){
    const formation=game.ranks({archers:n,x,trail:1-x});
    assert.equal(formation.slots.length,n);
    for(const p of formation.slots) assert.ok(game.archerX(formation,p)>0 && game.archerX(formation,p)<1);
  }
}

const caster=isolated(.5,.56,1,2);
caster.units[0].cast=0;
caster.x=.9;
aim(caster,.9,1);
assert.equal(caster.units[0].cast,game.castTime);
const interrupted=snapshot(caster);
assert.ok(!aim(interrupted,.5,game.castTime).some(e=>e.kind==='summon'));
assert.ok(interrupted.kills>=1);
assert.equal(advance(caster,game.castTime*2).filter(e=>e.kind==='summon').length,1);
assert.equal(caster.units.length,4);

// The warlord follows a monotone approach. There is no ranged boss damage
// and the swing cannot land before the last step and the complete windup.
for(const stage of [1,2]){
  const boss=campaignBoard(game,lastOpenLevel);
  boss.passed=boss.size-1;
  boss.units=[];boss.gifts=[];boss.archers=24;
  boss.boss.stage=stage;
  boss.boss.hp=Math.floor(boss.boss.max/stage);
  game.steer(boss,.895);
  assert.ok(game.bossDepth(boss)>=1);
  while(game.bossDepth(boss)>game.reach){
    const d=game.bossDepth(boss);
    advance(boss,1);
    assert.ok(game.bossDepth(boss)<d && !boss.boss.attack && !boss.hits);
  }
  advance(boss,1);
  assert.equal(boss.boss.attack,boss.boss.windup);
  const wind=boss.boss.windup;
  advance(boss,wind-1);
  assert.equal(boss.archers,24);
  assert.ok(game.warningProgress(boss)>.95);
  const again=snapshot(boss);
  assert.ok(game.canResume(again));
  const strike=advance(boss,1);
  assert.ok(strike.some(e=>e.kind==='strike'));
  assert.equal(boss.archers,stage===1 ? 20 : 18);
  assert.deepEqual(advance(again,1),strike);
  assert.deepEqual(again,boss);
  advance(boss,100);
  assert.equal(boss.boss.turn,2);
}

// Previous mobile saves include full-width formations, active shots,
// and in version 3 a possible unclaimed upgrade. A conversion is idempotent.
const running={...snapshot(first),generator:4,weapon:{power:1,speed:2,pierce:0},hits:1,
  gifts:[{x:.18,kind:'multiply',hold:21}],clear:0};
delete running.armament;
const pending={...snapshot(running),generator:3,passed:1,upgrade:true,units:[],clear:52,archers:19};
const oldBoss={...snapshot(running),passed:7,boss:{max:2500,hp:1250,age:64},gifts:[]};
const campaign={completed:6,stars:{6:3},boards:{1:pending,2:oldBoss},free:running,recordRun:{board:running,streak:5}};
game.migrate(campaign);
assert.deepEqual(campaign.stars,{6:3});
assert.equal(campaign.completed,6);
assert.equal(campaign.recordRun.streak,5);
assert.equal(campaign.free.gifts[0].kind,'recruit');
assert.equal(campaign.free.units.length,running.units.length);
assert.equal(campaign.boards[1].passed,1);
assert.ok(campaign.boards[1].gifts.some(game.weaponBarrel));
assert.equal(campaign.boards[1].archers,19);
assert.equal(campaign.boards[2].boss.stage,2);
for(const board of [campaign.free,campaign.recordRun.board,...Object.values(campaign.boards)]){
  assert.equal(board.generator,game.generator);
  assert.equal(board.armament,'speed');
  assert.ok(game.canResume(board));
  assert.equal(board.tick,first.tick);
  assert.equal(board.hits,1);
  assert.ok(!('upgrade' in board));
  advance(board,1);
  assert.equal(board.tick,first.tick+1);
}
const once=snapshot(campaign);
game.migrate(campaign);
assert.deepEqual(campaign,once);
const old={boards:{4:{generator:1,seed:15,size:8,level:4,ships:9,passed:1}},
  free:{generator:2,seed:15,size:8,level:4,archers:15,passed:3}};
game.migrate(old);
assert.deepEqual(old.boards[4],game.create(8,15,4));
assert.deepEqual(old.free,game.create(8,15,4));

// Independent of the finger simulations, exercise model hints, serialization,
// escalating wave stats and liveness for the entire campaign and both modes.
function pilot(s){
  const events=[];
  let took=-1;
  for(let i=0;i<15000 && !finished(s);i++){
    if(i%24===0) game.steer(s,game.hint(s));
    events.length=0;
    const wave=s.passed;
    game.step(s,events);
    assert.equal(s.tick,i+1);
    assert.ok(s.arrows.length<=480 && s.archers<=game.maxArchers);
    for(const event of events){
      if(!event.rank) continue;
      assert.notEqual(took,wave);
      took=wave;
      assert.equal(event.rank,s.weapon[event.kind]);
      assert.ok(event.rank<=game.maxRank);
    }
    if((i%231===0 || wave!==s.passed) && !finished(s)){
      assert.ok(game.canResume(s),'Cannot resume '+s.level+' at '+s.tick);
    }
  }
  assert.ok(finished(s) && took>=1);
  return game.score(s);
}
const routes=new Set();
for(let level=1;level<=lastOpenLevel;level++){
  const board=campaignBoard(game,level);
  routes.add(JSON.stringify(board.units));
  assert.ok(game.canResume(board));
  // Twelve visible ranks of six, with four seconds to react even if
  // the player starts by aiming down the middle and doesn't move.
  const visible=board.units.filter(u=>u.d<=1.03);
  assert.equal(visible.length,72);
  assert.ok(visible.at(-1).d>=.48 && visible.at(-1).d<.52);
  for(let i=6;i<visible.length;i++){
    const gap=visible[i-6].d-visible[i].d;
    assert.ok(gap>.025 && gap<.066);
  }
  const delayed=campaignBoard(game,level);
  aim(delayed,.5,240);
  assert.equal(delayed.archers,1);
  let stats=game.waveStats(board);
  for(let passed=1;passed<board.size-1;passed++){
    const next=game.waveStats({...board,passed});
    assert.ok(next.count>stats.count && next.count<=stats.count+5);
    assert.ok(next.shields>=stats.shields && next.mages>=stats.mages);
    assert.ok(next.speed>stats.speed && next.speed<.0033);
    stats=next;
  }
  assert.ok(pilot(board)>0,'Can finish level '+level);
  assert.ok(board.boss.age>160 && board.boss.stage===2 && board.boss.d<.5);
  const ended=snapshot(board);
  advance(board,60);
  assert.deepEqual(board,ended);
}
assert.equal(routes.size,lastOpenLevel);
for(const size of game.range.open){
  const free=game.create(size,0);
  assert.deepEqual(free,game.create(size,0));
  assert.notDeepEqual(free.units,game.create(size,1).units);
  assert.ok(pilot(free)>0);
  const record=game.recordBoard({size,seed:0xffffffff,streak:10});
  assert.ok(game.canResume(record));
  assert.ok(pilot(record)>0);
}
const rows=survey();
console.table(rows);
const [front,loot,sweep,mixed]=rows;
assert.ok(rows.every(r=>!r.stalled && !r.empty));
assert.equal(front.rewards,0);
assert.equal(front.wins,0);
assert.ok(loot.rewards>84 && loot.wins===0);
assert.ok(sweep.wins<28 && sweep.end===0);
assert.ok(mixed.start>=24 && mixed.middle>=22 && mixed.end>=14);
assert.ok(mixed.melee>10);
console.log('Last Legion continuous waves, split fire, weapon types, melee, saves and mobile balance passed');
