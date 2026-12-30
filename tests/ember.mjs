import assert from 'node:assert/strict';
import {campaignBoard,campaignLength,campaignStage,lastOpenLevel} from '../app/src/main/assets/shared/campaign.js';
import * as ember from '../app/src/main/assets/games/ember/model.js';
import {terrain} from '../app/src/main/assets/games/ember/terrain.js';
import {relics} from '../app/src/main/assets/games/ember/relics.js';

const saved=s=>JSON.parse(JSON.stringify(s));
for(let level=1;level<=campaignLength;level++){
  const s=campaignBoard(ember,level);
  assert.equal(ember.range.allows(campaignStage(level,ember.range)),level<=lastOpenLevel);
  assert.deepEqual(ember.create(s.size,s.seed,level),s);
  assert.deepEqual(saved(s),s);
  assert.deepEqual(ember.progress(s),[0,s.size+1]);
  assert.equal(ember.canResume(s),level<=lastOpenLevel);
  assert.ok(s.enemies.length>=10 && s.enemies.every(e=>e.kind==='slug' && e.hp<=7));
  assert.ok(s.items.every(i=>i.kind==='chest' && i.site));
  assert.equal(s.items.length,level<=3?1:level<=8?2:level<=15?3:4);
  assert.equal(s.level,1);
  assert.equal(Object.values(s.skills).reduce((a,b)=>a+b),1);
  assert.deepEqual(s.fusions,[]);
  const idle=saved(s);
  ember.step(s,1,0);
  assert.deepEqual(s,idle);
  ember.start(s);
  while(!s.offer.length && s.tick<600) ember.step(s,0,0);
  assert.ok(s.tick>=240 && s.tick<600,'the first upgrade should take 4–10s even when stationary');
  assert.ok(s.level>1 && s.kills>0 && s.hp>0,'early auto-fire must earn the first draft');
  assert.equal(new Set(s.offer).size,3);
  const draft=saved(s);
  ember.step(s,1,1);
  assert.equal(ember.choose(s,'unknown'),false);
  assert.deepEqual(s,draft,'the world waits for a choice');
  const id=s.offer[0];
  assert.ok(ember.choose(s,id));
  assert.equal(s.skills[id],draft.skills[id]+1);
  assert.ok(ember.choose(draft,id));
  for(let tick=0;tick<15;tick++){
    ember.step(s,.5,-.5);
    ember.step(draft,.5,-.5);
  }
  assert.deepEqual(s,draft,'saving must preserve movement, timers and random draws');
}

function arena(){
  const s=ember.create(3,0);
  ember.start(s);
  Object.assign(s,{items:[],enemies:[],next:600});
  return s;
}
const walk=arena(),diagonal=arena();
ember.step(walk,1,0);
ember.step(diagonal,1,-1);
assert.ok(Math.abs(walk.x-Math.hypot(diagonal.x,diagonal.y))<1e-6);
walk.x=ember.edge;
ember.step(walk,1,0);
assert.equal(walk.x,ember.edge);

// A flank stays clustered and leaves room to retreat on the opposite side.
const flank=arena();
flank.tick=479;
ember.step(flank,0,0);
assert.equal(flank.enemies.length,8);
const leader=flank.enemies[0];
assert.ok(flank.enemies.every(e=>e.kind==='slug' && e.x*leader.x+e.y*leader.y>0));

const shrine=arena();
shrine.hp=48;
shrine.gems=[{x:610,y:0,value:2,pull:false}];
shrine.items=[{x:0,y:0,kind:'shrine'}];
ember.step(shrine,0,0);
assert.equal(shrine.hp,83);
assert.equal(shrine.items.length,0);
assert.ok(shrine.gems[0].pull);
for(let i=0;i<60;i++) ember.step(shrine,0,0);
assert.equal(shrine.xp,2);
assert.equal(shrine.hp,83);

const chest=arena();
chest.items=[{x:0,y:0,kind:'chest'}];
ember.step(chest,0,0);
assert.equal(chest.level,1);
assert.equal(chest.reward,'chest');
assert.equal(new Set(chest.offer).size,3);
assert.ok(ember.choose(chest,chest.offer[1]));
assert.equal(chest.items.length,0);

const kit=arena();
for(const rune of ember.runes) kit.skills[rune]=5;
for(const id of ember.weapons){
  kit.skills[id]=5;
  assert.equal(ember.evolved(kit,id),false);
}
for(const id of ['bolt+sickle','nova+chain']){
  kit.reward='chest';
  kit.chestLeft=kit.chestSize=1;
  kit.offer=[id,'life','shield'];
  assert.ok(ember.choose(kit,id));
  for(const weapon of id.split('+')) assert.ok(ember.evolved(kit,weapon));
}
// Let the upgraded regular attacks fire without the extra combined cast.
for(const item of kit.fusions) item.cooldown=90;
for(const id of ember.weapons.slice(4)) kit[id]=90;
let blades=0;
ember.blades(kit,()=>blades++);
assert.equal(blades,12);
// Keep a target alive for lightning after the larger rank V fire ring.
kit.enemies=ember.create(3,0).enemies;
Object.assign(kit.enemies[0],{x:145,y:0,hp:500,max:500});
const events=[];
ember.step(kit,0,0,events);
assert.equal(kit.bolts.length,7);
assert.ok(kit.bolts.every(b=>b.fire));
assert.ok(kit.second>0 && events.some(e=>e.kind==='nova') && events.some(e=>e.kind==='chain'));

const damage=arena();
damage.hazards=[{kind:'mark',x:0,y:0,r:50,life:2}];
ember.step(damage,0,0);
assert.equal(damage.hits,0,'telegraphs cannot deal early damage');
const dodged=saved(damage),protectedHero=saved(damage);
dodged.x=55;
protectedHero.shield=1;
for(const s of [dodged,protectedHero,damage]) ember.step(s,0,0);
assert.equal(dodged.hp,100);
assert.equal(protectedHero.hp,100);
assert.equal(protectedHero.shield,0);
assert.equal(damage.hits,1);
damage.hazards=[{kind:'orb',x:0,y:0,dx:1,dy:0,life:99}];
ember.step(damage,0,0);
assert.equal(damage.hits,1,'contact protection lasts across frames');
damage.guard=0;
damage.hp=1;
damage.hazards=[{kind:'orb',x:0,y:0,dx:1,dy:0,life:99}];
ember.step(damage,0,0);
assert.ok(ember.lost(damage));
assert.equal(ember.canResume(damage),false);
assert.equal(ember.start(damage),false);
const restart=ember.create(damage.size,damage.seed);
assert.equal(restart.level,1);
assert.equal(restart.kills,0);
assert.equal(restart.hp,100);
assert.equal(ember.score(restart),3);
restart.hints=ember.limit(restart)+1;
assert.equal(ember.score(restart),2);
restart.hits=8;
assert.equal(ember.score(restart),1);
for(const invalid of [{generator:1},{enemies:null},{hazards:[null]},{items:[null]},{offer:['bolt']},{skills:{}},
  {stats:null},{stats:{}},{relics:['fang','fang']},{relics:['no-such-relic']},{x:Infinity}]){
  assert.equal(ember.canResume({...restart,...invalid}),false);
}

// Prefer open space and useful pickups, avoid telegraphed hazards. A
// repeating circular input is no longer sufficient for harder stages.
function steer(s){
  let best=-Infinity,angle=0;
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    const x=s.x+85*Math.cos(a),y=s.y+85*Math.sin(a);
    const safe=ember.edge-115;
    let score=-.005*Math.hypot(x,y)-Math.max(0,Math.abs(x)-safe)-Math.max(0,Math.abs(y)-safe);
    for(const e of s.enemies){
      const d=(e.x-x)**2+(e.y-y)**2;
      if(d<110**2) score-=Math.min(50,22000/(d+1));
      if(e.flight && d<285**2){
        // Dodge on sight using the approaching bat's current velocity.
        const dx=Math.cos(a)*2.23-e.dx,dy=Math.sin(a)*2.23-e.dy;
        const rx=s.x-e.x,ry=s.y-e.y;
        const t=-(rx*dx+ry*dy)/(dx*dx+dy*dy);
        if(t>=0 && t<=42 && (rx+dx*t)**2+(ry+dy*t)**2<30**2) score-=100;
      }
    }
    for(const h of s.hazards){
      const d=(h.x+(h.dx||0)*30-x)**2+(h.y+(h.dy||0)*30-y)**2;
      if(d<80**2) score-=Math.min(120,80000/(d+1));
    }
    for(const c of s.items){
      if(c.kind==='chest'||s.hp<75) score+=1500/(Math.hypot(c.x-x,c.y-y)+10);
    }
    if(score>best){best=score;angle=a;}
  }
  return angle;
}

// With the Reaper's charge the first long route can clear its last chest
// before a V + V pair is ready. Exercise a route with a late chest as well.
for(const [size,seed] of [[3,0],[8,0],[8,1]]){
  const s=ember.create(size,seed);
  s.relics=['feather','cup'];
  ember.start(s);
  const attacks=new Set(),types=new Set(),phases=new Set();
  let angle=0;
  while(!s.won && !ember.lost(s) && s.tick<13000){
    if(s.tick%10===0) angle=steer(s);
    ember.step(s,Math.cos(angle),Math.sin(angle));
    if(s.tick===ember.bossTime(s)){
      assert.ok(s.boss);
      assert.deepEqual(ember.progress(s),[size,size+1]);
    }
    if(s.boss) for(const h of s.hazards) attacks.add(h.kind);
    for(const e of s.enemies){
      types.add(e.kind);
      if(e.kind==='boss') phases.add(ember.bossPhase(e));
    }
    assert.ok(s.enemies.length<=ember.enemyLimit && s.gems.length<=ember.gemLimit);
    if(!s.won && s.tick%60===0) assert.ok(ember.canResume(saved(s)));
    while(s.offer.length){
      assert.equal(new Set(s.offer).size,3);
      const id=s.offer.find(id=>id.includes('+')) ??
        ['bolt','ruby','sickle','chain','sand','nova','life','shield','boots'].find(id=>s.offer.includes(id));
      assert.ok(ember.choose(s,id??s.offer[0]));
    }
  }
  assert.equal(s.won,true);
  assert.equal(ember.canResume(s),false);
  assert.deepEqual(ember.progress(s),[size+1,size+1]);
  assert.deepEqual(attacks,new Set(['mark','orb']));
  assert.deepEqual(phases,new Set([1,2,3]));
  const common=['slug','bone','bat','wolf','iron','spider','boss','sprig'];
  assert.deepEqual(types,new Set(size===3?common:[...common,'witch','archer','boar']));
  if(size===8 && seed===1) assert.ok(ember.weapons.some(id=>ember.evolved(s,id)));
}
// Restore every mode from the previous generator-2 save shape, including
// a player who is choosing an upgrade with a charged ward.
const legacy=ember.create(3,79);
delete legacy.stats;delete legacy.difficulty;delete legacy.relics;
for(const key of ['dashTicks','dashCooldown','dirX','dirY','blaze','pendingLevels','banked']) delete legacy[key];
legacy.skills.shield=2;
Object.assign(legacy,{moves:1,shield:1,offer:['ruby','boots','sand'],reward:'level'});
const campaign={boards:{12:legacy},free:saved(legacy),recordRun:{board:saved(legacy)}};
ember.migrate(campaign);
for(const s of [campaign.free,campaign.boards[12],campaign.recordRun.board]){
  assert.ok(ember.canResume(s));
  assert.equal(s.skills.shield,2);
  assert.ok(ember.choose(s,'boots'));
  s.hazards=[{kind:'orb',x:0,y:0,dx:0,dy:1,life:90}];
  ember.step(s,0,0);
  assert.equal(s.hp,100);
  assert.equal(s.stats.blocks,1);
  assert.ok(ember.canResume(saved(s)));
}
assert.deepEqual(ember.relicIds,Object.keys(relics));
assert.equal(ember.relicIds.length,16);
const vault=campaign.collection;
assert.ok(!ember.unlocked(vault,'fang'));
const trophy=ember.create(8,0);
trophy.kills=6;
assert.deepEqual(ember.achievements(trophy,vault),['fang']);
assert.deepEqual(ember.achievements(trophy,vault),[]);
assert.equal(vault.progress.cup,6);
Object.assign(trophy,{items:[],kills:650,level:18,won:true});
Object.assign(trophy.skills,{bolt:5,ruby:1,sickle:5,boots:1,nova:5,magnet:1,chain:5,fan:5,vine:5});
trophy.fusions=['bolt+sickle','nova+chain','fan+vine'].map(id=>({id,cooldown:0}));
Object.assign(trophy.stats,{best:900,run:720,knights:24,wolves:80,blocks:5,chests:4,shrines:5});
assert.equal(ember.achievements(trophy,vault).length,15);
assert.deepEqual(vault.progress,ember.relicGoals);
const geared=ember.create(3,0);
ember.start(geared,vault);
assert.deepEqual(geared.relics,[],'no unlocked attack is active on spawn');
assert.deepEqual(geared.relicPool,ember.relicIds);
assert.deepEqual(geared.skills,ember.create(3,0).skills);

function hero(id,kind='bone',range=65){
  const s=arena();
  s.relics=[id];
  const enemy=ember.create(3,17).enemies[0];
  s.enemies=[{...enemy,x:range,y:0,kind,hp:40,max:100,cast:100}];
  return s;
}
for(const [id,kind,damage] of [['fang','bone',20],['hammer','iron',18]]){
  const s=hero(id,kind,20);
  ember.step(s,0,0);
  assert.equal(s.enemies[0].hp,40-damage);
}
const spur=hero('spur');
spur.sprint=120;
ember.step(spur,1,0);
assert.ok(spur.x>2.5);
for(const [id,hp,guard] of [['heart',30,100],['feather',39,62],['mirror',53,0]]){
  const s=hero(id);
  s.hp=id==='heart'?4:53;
  s.hazards=[{kind:'orb',x:0,y:0,dx:1,dy:0,life:70}];
  ember.step(s,0,0);
  assert.equal(s.hp,hp);assert.equal(s.guard,guard);
  if(id==='mirror') assert.ok(s.bolts.some(b=>b.dx<0 && b.fire));
  if(id==='heart'){
    assert.ok(s.stats.revived);
    s.hp=1;s.guard=0;
    s.hazards=[{kind:'mark',x:0,y:0,r:100,life:1}];
    ember.step(s,0,0);assert.ok(ember.lost(s));
  }
}
const lens=hero('lens','bone',300);
ember.step(lens,0,0);
assert.ok(lens.bolts[0].life>41);
const crown=hero('crown');
crown.tick=599;
ember.step(crown,0,0);
assert.ok(crown.frost>0 && crown.enemies[0].x>64.5);
const cup=hero('cup');
cup.enemies[0].hp=0;cup.kills=29;cup.hp=90;
ember.step(cup,0,0);
assert.equal(cup.hp,94);
const lantern=hero('lantern');
lantern.tick=719;
lantern.gems=[{x:890,y:0,value:1}];
ember.step(lantern,0,0);
assert.ok(lantern.gems[0].pull);
const totem=hero('totem');
ember.step(totem,0,0);
assert.equal(totem.bolts.filter(b=>b.fire).length,12);
const ring=hero('ring','bone',22);
ring.tick=27;
ember.step(ring,0,0);
assert.ok(ring.enemies[0].venom>120);
ember.step(ring,0,0);ember.step(ring,0,0);
assert.equal(ring.enemies[0].hp,21);
const shoe=hero('shoe');
shoe.items=Array.from({length:6},(_,i)=>({kind:'chest',x:i*100,y:0}));
ember.step(shoe,0,0);
ember.choose(shoe,shoe.offer[0]);
assert.equal(shoe.offer.length,3);
while(shoe.offer.length) ember.choose(shoe,shoe.offer[0]);
assert.equal(shoe.chestLeft,0);
const horn=hero('horn');
horn.offer=['bolt','ruby','boots'];
ember.choose(horn,'boots');
ember.step(horn,0,0);
assert.ok(horn.enemies[0].x>124);
const moon=hero('moon');
let count=0;
ember.blades(moon,()=>count++);
assert.equal(count,1);
const compass=hero('compass');
compass.stats.gems=4;
compass.gems=[{x:0,y:0,value:2}];
ember.step(compass,0,0);
assert.equal(compass.xp,4);
const oldGoals={hammer:4,cup:120,lantern:3,totem:3,ring:15,mirror:3,moon:2};
const profile={boards:{},collection:{progress:{...oldGoals},equipped:['cup','hammer']}};
ember.migrate(profile);
for(const key of Object.keys(oldGoals)) assert.ok(ember.unlocked(profile.collection,key));
assert.ok(!('equipped' in profile.collection));
const clean=ember.createFree(4);
ember.start(clean,profile.collection);
assert.deepEqual(clean.relics,[]);
assert.ok(clean.relicPool.includes('cup') && clean.relicPool.includes('hammer'));
profile.collection.progress.moon=2;
ember.migrate(profile);
assert.equal(ember.unlocked(profile.collection,'moon'),false,'apply old unlock thresholds only once');

// A dash commits to one direction. Crossing two hits in the same burst
// triggers one counter without using the equipped ward or costing a star.
const dash=arena();
dash.shield=1;
dash.hazards=[{kind:'orb',x:12,y:0,dx:2,dy:0,life:90},{kind:'mark',x:39,y:0,r:30,life:4}];
assert.ok(ember.dash(dash,1,0));
assert.equal(ember.dash(dash,-1,0),false);
const trail=[];
for(let i=0;i<4;i++) ember.step(dash,-1,1,trail);
const copy=saved(dash);
assert.ok(ember.canResume(copy));
assert.equal(ember.canResume({...copy,dashTicks:99}),false);
assert.equal(ember.canResume({...copy,dirX:null}),false);
for(let i=4;i<ember.dashTime;i++){
  ember.step(dash,-1,1,trail);ember.step(copy,-1,1);
}
assert.deepEqual(dash,copy,'the exact dash must survive pause and restore');
assert.equal(dash.shield,1);
assert.equal(dash.hits,0);
assert.equal(dash.x,108);assert.equal(dash.y,0);
assert.equal(trail.filter(e=>e.kind==='counter').length,1);
assert.equal(dash.bolts.length,10);
assert.equal(ember.dash(dash,0,1),false);
while(dash.tick<ember.dashRecharge) ember.step(dash,0,0);
assert.ok(ember.dash(dash,0,1));
const atWall=arena();
atWall.x=ember.edge;
assert.equal(ember.dash(atWall,1,0),false);
assert.ok(ember.dash(atWall,-1,0));

const bank=arena();
bank.items=[{kind:'chest',x:50,y:0}];
bank.gems=[{x:0,y:0,value:ember.experience(1)}];
ember.dash(bank,1,0);
while(bank.dashTicks){
  assert.equal(bank.offer.length,0);
  ember.step(bank,0,0);
  assert.equal(bank.level,2);
  assert.equal(bank.xp,0,'XP rolls over before landing');
}
assert.equal(bank.reward,'level');
assert.equal(ember.dash({...bank,dashCooldown:0}),false);
assert.ok(ember.choose(bank,bank.offer[0],true));
assert.equal(bank.reward,'chest');
assert.equal(bank.tick,ember.dashTime);
while(bank.offer.length) ember.choose(bank,bank.offer[0],true);
assert.equal(bank.guard,30);
bank.gems=[{x:bank.x,y:bank.y,value:ember.experience(2)+4}];
ember.step(bank,0,0);
assert.equal(bank.reward,'level','another pickup can level up on the very next step');
assert.equal(bank.xp,4);

const warden=arena();
warden.tick=ember.waveTime+359;
ember.step(warden,0,0);
const elite=warden.enemies.find(e=>e.elite);
assert.equal(elite.kind,'iron');
assert.ok(elite.hp>90);
elite.cast=1;
ember.step(warden,0,0);
assert.ok(warden.hazards.some(h=>h.kind==='mark' && h.life>45));
elite.hp=0;
ember.step(warden,0,0);
assert.equal(warden.items[0].kind,'ember');
assert.equal(warden.points,100);
const expired=saved(warden);
expired.tick=expired.items[0].until-1;
ember.step(expired,0,0);
assert.equal(expired.items.length,0);
assert.equal(expired.blaze,0);
warden.hazards=[];
warden.next=600;
warden.dashCooldown=200;
warden.x=warden.items[0].x;warden.y=warden.items[0].y;
ember.step(warden,0,0);
assert.equal(warden.blaze,ember.blazeTime);
assert.equal(warden.dashCooldown,0);
assert.ok(ember.canResume(saved(warden)));
const blaze=[];
for(let i=0;i<ember.blazeTime;i++) ember.step(warden,0,0,blaze);
assert.equal(blaze.filter(e=>e.kind==='volley').length,6);

// A new player can follow a hint path around walls, pick the first card and
// take 0.4s to return a thumb to the stick. No relics or dashes needed.
for(const n of [1,2,3]){
  const s=campaignBoard(ember,n);
  ember.start(s);
  let angle=0,delay=0;
  while(!s.won && !ember.lost(s) && s.tick<90*60){
    if(s.tick%30===0){
      const d=c=>Math.hypot(c.x-s.x,c.y-s.y);
      const target=s.items.filter(c=>c.kind==='chest' || s.hp<65).sort((a,b)=>d(a)-d(b))[0];
      if(target){
        const next=terrain(s).route(s,target)[0];
        angle=Math.atan2(next.y-s.y,next.x-s.x);
      }
      else angle+=.38;
    }
    if(delay){delay--;ember.step(s,0,0);}
    else ember.step(s,Math.cos(angle),Math.sin(angle));
    if(s.offer.length){
      ember.choose(s,s.offer[0],true);
      delay=24;
    }
  }
  assert.ok(s.won,'opening stage '+n+' should be playable without prior unlocks');
}

// Wide circles in winged boots used to leave the demon just outside range.
for(const n of [61,64,67,70,84]){
  const s=campaignBoard(ember,n);
  ember.start(s);
  Object.assign(s,{tick:ember.bossTime(s)-1,hp:175,maxHp:175});
  for(const id of ember.skills) s.skills[id]=3;
  for(let i=0;!s.won && !ember.lost(s) && i<60*60;i++){
    const a=i*3.16/530;
    ember.step(s,Math.cos(a),Math.sin(a));
    if(s.offer.length) ember.choose(s,s.offer[0]);
  }
  assert.ok(s.won || ember.lost(s),'a wide orbit must not stall the boss fight');
}
console.log('Ember Watch hordes, dash, warden, banked rewards, evolutions, legacy saves, bosses and 16 relics passed');
