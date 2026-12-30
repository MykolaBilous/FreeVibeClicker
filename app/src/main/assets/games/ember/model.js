import {campaignLength,lastOpenLevel,sizeRange} from '../../shared/campaign.js';
import {seededRandom} from '../../random.js';
import {applySkill,blazeTime,canTakeFusion,consumables,evolved,extraWeapons,fireLimit,fireRadius,fireTime,
  maxRank,migrateFusions,offer,powerTimers,recipes,
  skills,validFusions,weapons} from './powers.js';
import {fireArsenal,fireFusions} from './fusion.js';
import {assignment,availableHero,freeOptions,heroById} from './heroes.js';
import {heroRadius,maps,siteCount,terrain} from './terrain.js';
import {addRelic,dropRelic,superRelic,validRelicLoot} from './relic-loot.js';
import {bossForm,bossPhase,bossTime,cancelCast,edge,enemyLimit,horde,isRanged,period,populate,prepare,radius,random,speed,wave} from './horde.js';
export {blazeTime,evolved,fireTime,maxRank,runes,skills,weapons} from './powers.js';
export {bossInterval,bossPhase,bossTime,edge,enemyLimit,period,radius,wave,waveTime} from './horde.js';

export const generator=2;
export const baseSeed=407733;
export const range=sizeRange([3,4,5,6,7,8,9,10],8);
// Introduce new formations as the timer grows, keeping waves near 20 seconds.
range.stage=n=>n<=3?3:n<=8?4:n<=15?5:n<=30?6:n<=51?7:8;
export const dashTime=12;
export const hitGlowTime=24;
export const dashRecharge=5*60;
const dashSpeed=9;
export const gemLimit=180;
const lootLimit=12;
export const lost=s=>s.hp<=0;
export const progress=s=>s.endless ? [0,1] :
  [s.won ? s.size+1 : s.tick>=bossTime(s)?s.size:Math.min(s.size-1,Math.floor(s.tick/period(s))),s.size+1];
export const cost=s=>s.hits+s.hints;
export const limit=s=>s.size+2;
export const score=s=>cost(s)<=limit(s) ? 3 : cost(s)<=limit(s)*2 ? 2 : 1;
export const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const previousExperience=level=>12+(level-1)*3+Math.max(0,level-9)*7+2*Math.max(0,level-12)**2;
// Keep the first upgrade at twelve slugs. The premium stops growing at +5 XP.
export const experience=level=>previousExperience(level)+Math.min(5,level-1);
export const relicGoals={fang:6,spur:12,feather:15,lens:3,hammer:24,crown:1,cup:650,lantern:5,
  totem:4,ring:80,shoe:4,mirror:5,heart:1,horn:18,moon:3,compass:8};
const earlierGoals={hammer:4,cup:120,lantern:3,totem:3,ring:15,mirror:3,moon:2};
export const relicIds=Object.keys(relicGoals);
const has=(s,id)=>s.relics.includes(id);
const difficulty=(size,stage)=>Math.min(1,stage ? (stage-1)/(lastOpenLevel-1) : (size-3)/5)**1.35;
const runStats=()=>({run:0,streak:0,best:0,wolves:0,knights:0,blocks:0,gems:0,chests:0,shrines:0,bosses:0,revived:false});
const timers={...powerTimers,nextLoot:600,dashTicks:0,dashCooldown:0,dirX:1,dirY:0,blaze:0};
export const unlocked=(collection,id)=>collection.progress[id]>=relicGoals[id];
// Each trophy records a personal best for ONE run. This makes checkpoints
// idempotent, including restored games and the final tick before a loss.
export function achievements(s,collection){
  const stats=s.stats;
  const evolutions=s.fusions.length;
  const values={fang:s.kills,spur:Math.floor(stats.run/60),feather:Math.floor(stats.best/60),
    lens:s.skills.bolt,hammer:stats.knights,crown:evolutions,cup:s.kills,
    lantern:stats.shrines,totem:weapons.filter(id=>s.skills[id]).length,
    ring:stats.wolves,shoe:stats.chests,mirror:stats.blocks,
    heart:Math.max(Number(s.won),stats.bosses),horn:s.level,moon:evolutions,compass:s.won?s.size:0};
  const earned=[];
  for(const id of relicIds){
    const progress=collection.progress;
    if(values[id]<=(progress[id]??0) || unlocked(collection,id)) continue;
    progress[id]=Math.min(values[id],relicGoals[id]);
    if(unlocked(collection,id)) earned.push(id);
  }
  // A first-time player can hunt the first unlock immediately.
  if(earned.length && s.moves && !s.won && !lost(s)){
    const first=!s.relicPool.length;
    s.relicPool=relicIds.filter(id=>unlocked(collection,id));
    if(first) dropRelic(s);
  }
  return earned;
}

// Version 2 games predate relics. Preserve their drafts and encounters.
export function migrate(campaign){
  if(!Number.isSafeInteger(campaign.completed) || campaign.completed<0) campaign.completed=0;
  const old=campaign.collection;
  const progress={};
  for(const id of relicIds){
    let n=old?.progress?.[id];
    // A longer challenge must never relock an already earned relic.
    if(!old?.version && earlierGoals[id] && n===earlierGoals[id]) n=relicGoals[id];
    if(Number.isInteger(n) && n>0) progress[id]=Math.min(n,relicGoals[id]);
  }
  const collection=campaign.collection={version:3,progress};
  function restore(s,stage){
    if(s?.generator!==generator) return;
    // Never place a new wall under a saved player, encounter or reward.
    s.hero??='hunter';
    s.map??='open';
    // Old encounters chose a random boss. Keep the saved position, health,
    // hazards and phase, and bind future attacks to the local boss.
    if(Array.isArray(s.enemies)){
      for(const e of s.enemies) if(e?.kind==='boss') e.form=bossForm(s);
      // Old lane hazards are obsolete. Pre-update wind-ups have no caster
      // to validate, so retire those once, keeping shots already in flight.
      if(Array.isArray(s.hazards)) s.hazards=s.hazards.filter(h=>{
        if(h?.kind==='flight') return false;
        if(h?.kind!=='mark' && !(h?.delay>0)) return true;
        return h.caster===0 || h.caster>0 && s.enemies.some(e=>e?.id===h.caster && e.hp>0);
      });
    }
    s.difficulty??=difficulty(s.size,stage);
    s.stage??=s.moves?0:stage??0;
    s.relics??=[];
    s.fusions??=[];
    s.fires??=[];
    s.relicPool??=relicIds.filter(id=>unlocked(collection,id));
    // Preserve an in-progress choice and the extra pick from an old horseshoe.
    s.chestSize??=s.reward==='chest' ? (s.bonusDraft?2:1) : 0;
    s.chestLeft??=s.chestSize;
    if(s.bonusDraft){s.shoeUsed=!!s.chestLeft;delete s.bonusDraft;}
    s.stats??={};
    if(typeof s.stats!=='object' || !s.skills || typeof s.skills!=='object') return;
    // The original maps contained exactly six of each pickup. Convert their
    // remaining counts once, before adding any random drops to those saves.
    if(Array.isArray(s.items)){
      for(const item of s.items){
        if(item?.kind!=='skill' || !skills.includes(item.skill)) continue;
        item.kind='chest';
        item.site=true;
        delete item.skill;
      }
      s.stats.chests??=Math.max(0,6-s.items.filter(i=>i?.kind==='chest').length);
      s.stats.shrines??=Math.max(0,6-s.items.filter(i=>i?.kind==='shrine').length);
    }
    for(const [key,value] of Object.entries(runStats())) s.stats[key]??=value;
    for(const id of skills) s.skills[id]??=0;
    s.endless=s===campaign.free || s===campaign.recordRun?.board;
    for(const [key,value] of Object.entries(timers)) s[key]??=value;
    const oldProgress=s.pendingLevels===undefined;
    s.banked??=0;
    s.pendingLevels??=0;
    delete s.draftDelay;
    migrateFusions(s);
    // Older runs could hold several full XP bars behind a chest or a timer.
    // Keep an open hand intact, including the RNG state until the next pick.
    if(oldProgress && s.moves && canResume(s)){
      creditLevels(s,previousExperience);
      nextReward(s);
    }
  }
  for(const [n,s] of Object.entries(campaign.boards)) restore(s,Number(n));
  restore(campaign.free);
  if(campaign.free && !availableHero(campaign.free.hero,campaign.completed)) delete campaign.free;
  const run=campaign.recordRun;
  restore(run?.board);
  // Keep the active hunter, draft and enemies from the former round mode.
  // Zero is the shell's endless run size, not the saved board's map size.
  if(run && range.allows(run.size)){
    run.size=0;
    run.streak=0;
  }
  if(canResume(run?.board)) campaign.recordPoints=Math.max(campaign.recordPoints??0,run.board.points);
}
const tau=2*Math.PI;
const distance2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
const bound=n=>clamp(n,-edge,edge);
export function create(size,seed,stage){
  return board(size,seed,stage,assignment(stage || 1));
}

function board(size,seed,stage,{hero,map}){
  const weapon=heroById.get(hero).weapon;
  const s={size,seed,stage:stage??0,hero,map,endless:false,generator,random:seed,serial:0,moves:0,tick:0,x:0,y:0,face:1,running:false,
    difficulty:difficulty(size,stage),stats:runStats(),relics:[],relicPool:[],fusions:[],chestSize:0,chestLeft:0,...timers,
    hp:100,maxHp:100,guard:0,hits:0,hints:0,level:1,xp:0,pendingLevels:0,banked:0,kills:0,points:0,
    siteCount,skills:Object.fromEntries(skills.map(id=>[id,Number(id===weapon)])),
    enemies:[],bolts:[],gems:[],hazards:[],fires:[],items:[],offer:[],reward:'',boss:false,won:false,
    next:9,bolt:1,nova:0,chain:0,second:0,shield:0};
  populate(s);
  return s;
}

export function createFree(seed,options,completed){
  const s=board(range.open[0],seed,undefined,freeOptions(options,completed));
  s.endless=true;
  return s;
}

export const recordBoard=run=>createFree(run.seed);

// One tree per cell. A moving camera only visits the cells in view.
export function scenery(seed,items=[]){
  const rand=seededRandom(seed);
  const side=240,offset=edge+side,count=Math.ceil(2*offset/side);
  const trees=new Array(count*count);
  for(let y=0;y<count;y++){
    for(let x=0;x<count;x++){
      const tree={x:x*side-offset+rand(180),y:y*side-offset+rand(180),flip:rand(2),size:72+rand(75)};
      if(tree.x**2+tree.y**2>145**2 && items.every(item=>distance2(item,tree)>95**2)) trees[y*count+x]=tree;
    }
  }
  const cell=n=>clamp(Math.floor((n+offset)/side),0,count-1);
  return (left,top,right,bottom,visit)=>{
    const x0=cell(left),x1=cell(right),y1=cell(bottom);
    for(let y=cell(top);y<=y1;y++) for(let x=x0;x<=x1;x++){
      const tree=trees[y*count+x];
      if(tree) visit(tree);
    }
  };
}
export function start(s,collection){
  if(lost(s) || s.won || s.offer.length) return false;
  if(!s.moves && collection){
    s.relicPool=relicIds.filter(id=>unlocked(collection,id));
    dropRelic(s);
  }
  s.moves=1;
  return true;
}

export function dash(s,dx=0,dy=0){
  if(!s.moves || s.won || lost(s) || s.offer.length || s.dashCooldown || s.dashTicks) return false;
  const length=Math.hypot(dx,dy);
  const x=length>.06?dx/length:s.dirX,y=length>.06?dy/length:s.dirY;
  // Preview the same sliding motion, so dashing into a nearby wall does
  // not waste the charge and a diagonal escape still works.
  const destination={x:s.x,y:s.y},field=terrain(s);
  for(let i=0;i<dashTime;i++) field.move(destination,x*dashSpeed,y*dashSpeed,heroRadius);
  if(Math.hypot(destination.x-s.x,destination.y-s.y)<24) return false;
  s.dirX=x;s.dirY=y;
  s.dashTicks=dashTime;
  s.dashCooldown=dashRecharge-30*s.skills.haste;
  return true;
}

function creditLevels(s,threshold=experience){
  // The HUD always shows progress toward the next level, even mid-dash.
  while(s.xp>=threshold(s.level)){
    s.xp-=threshold(s.level);
    s.level++;
    s.pendingLevels++;
  }
}

function nextReward(s){
  if(s.offer.length || s.dashTicks) return;
  // Apply level picks first so new rank V pairs qualify for a simultaneous
  // chest. Only roll the next three cards after the previous pick is applied.
  if(s.pendingLevels){
    s.pendingLevels--;
    offer(s,'level',random);
    return;
  }
  if(s.banked){
    s.banked--;
    const roll=random(s);
    let count=roll<.08 ? 3 : roll<.32 ? 2 : 1;
    if(has(s,'shoe') && !s.shoeUsed){
      count=Math.max(2,count);
      s.shoeUsed=true;
    }
    s.chestSize=s.chestLeft=count;
    if(count===3) superRelic(s);
    offer(s,'chest',random);
  }
}
export function choose(s,id,regrip=false){
  if(!s.offer.includes(id) || lost(s) || s.won) return false;
  if(recipes.has(id)){
    if(!canTakeFusion(s,id)) return false;
    s.fusions.push({id,cooldown:0});
  }else if(!applySkill(s,id)) return false;
  s.offer=[];
  s.reward='';
  if(regrip) s.guard=Math.max(s.guard,30);
  if(has(s,'horn')) s.horn=true;
  if(s.chestLeft>1){
    s.chestLeft--;
    // Rebuild the pool after each pick, including any newly eligible evolution.
    offer(s,'chest',random);
  }else{
    s.chestLeft=s.chestSize=0;
    delete s.chestRelic;
    nextReward(s);
  }
  return true;
}

function direct(a,b){
  return Math.atan2(b.y-a.y,b.x-a.x);
}
export function nearest(s,origin,range,skip){
  let result,min=range*range;
  for(const e of s.enemies){
    if(e.hp<=0 || skip?.has(e)) continue;
    const d=distance2(e,origin);
    if(d<min){min=d;result=e;}
  }
  return result;
}
export function blades(s,visit){
  if(has(s,'moon')){
    const a=s.tick*.106;
    visit(s.x+Math.cos(a)*40,s.y+Math.sin(a)*40,a);
  }
  const n=s.skills.sickle;
  if(!n) return;
  const angle=s.tick*(.065+.009*n)*(1+s.skills.sand*.16);
  for(let i=0;i<=n;i++){
    const a=angle+i*tau/(n+1);
    visit(s.x+Math.cos(a)*63,s.y+Math.sin(a)*63,a);
    if(evolved(s,'sickle')) visit(s.x+Math.cos(-a)*102,s.y+Math.sin(-a)*102,-a);
  }
}
function strike(s,e,base,events,knockback=true){
  if(e.hp<=0 || e.ward>0) return;
  const boss=e.kind==='boss';
  const execute=has(s,'fang') && e.hp<=.4*e.max;
  const crush=has(s,'hammer') && (boss || e.kind==='iron');
  const hunter=boss || e.elite ? 1+.12*s.skills.hunter : 1;
  let damage=Math.round(base*hunter*(1+.23*s.skills.ruby)*(execute?1.35:1)*(crush?1.22:1)*(e.exposed>s.tick?1.3:1));
  if(boss){
    const phase=bossPhase(e);
    const gate=Math.floor(e.max*(3-phase)/3);
    if(phase<3 && e.hp-damage<=gate){
      damage=e.hp-gate;
      e.ward=47;
      e.cast=45;
      e.attack=phase===1 ? 2 : 1;
      e.rush=0;
      cancelCast(s,e);
      events.push({kind:'phase',x:e.x,y:e.y,r:112,phase:phase+1,form:e.form});
    }
  }
  e.hp-=damage;
  e.hit=hitGlowTime;
  if(knockback && e.hp>0 && !boss && !e.rush){
    terrain(s).move(e,(e.x-s.x)*.025,(e.y-s.y)*.025,radius[e.kind]);
  }
  events.push({kind:'hit',x:e.x,y:e.y,value:damage,fatal:e.hp<=0});
}
function burst(s,events,r){
  events.push({kind:'nova',x:s.x,y:s.y,r});
  for(const e of s.enemies) if(distance2(e,s)<=r*r) strike(s,e,16+6*s.skills.nova,events);
}
function groundFire(s,events){
  // Pulse before adding this tick's impacts, on the same clock as Sun.
  // Walking through several flames still deals one hit per half-second.
  if(s.tick%30===0){
    for(const e of s.enemies){
      for(const f of s.fires){
        if(distance2(e,f)>f.r*f.r) continue;
        strike(s,e,1+s.skills.meteor,events,false);
        break;
      }
    }
  }
  for(let i=s.fires.length-1;i>=0;i--) if(++s.fires[i].age>=fireTime) s.fires.splice(i,1);
}
function weaponsFire(s,events){
  const k=s.skills;
  const rate=1+k.sand*.16;
  if(s.fires.length) groundFire(s,events);
  if(s.fusions.length) fireFusions(s,events,nearest,strike);
  fireArsenal(s,events,nearest,strike,rate);
  if(k.bolt && --s.bolt<=0){
    const target=nearest(s,s,has(s,'lens')?344:248);
    if(target){
      const fire=evolved(s,'bolt');
      const n=k.bolt+(fire?2:0);
      const angle=direct(s,target);
      if(!s.running) s.face=target.x>=s.x ? 1 : -1;
      s.bolt=Math.round((26-k.bolt*2)/rate);
      events.push({kind:'shot'});
      for(let i=0;i<n;i++){
        const a=angle+(i%2?-1:1)*Math.ceil(i/2)*.17;
        s.bolts.push({x:s.x,y:s.y,dx:Math.cos(a)*7,dy:Math.sin(a)*7,life:has(s,'lens')?56:41,hit:[],fire});
      }
    }
  }
  for(let i=s.bolts.length-1;i>=0;i--){
    const b=s.bolts[i];
    b.x+=b.dx;b.y+=b.dy;b.life--;
    for(const e of s.enemies){
      if(e.hp<=0 || distance2(b,e)>(radius[e.kind]+5)**2 || b.hit.includes(e.id)) continue;
      b.hit.push(e.id);
      strike(s,e,12+3*k.bolt,events);
      if(has(s,'ring')) e.venom=s.tick+120;
      if(b.hit.length>=(b.fire?6:2)){b.life=0;break;}
    }
    if(!b.life) s.bolts.splice(i,1);
  }
  if(k.sickle || has(s,'moon')) blades(s,(x,y)=>{
    for(const e of s.enemies) if(!e.cut && (x-e.x)**2+(y-e.y)**2<(radius[e.kind]+15)**2){
      strike(s,e,8+4*k.sickle,events);e.cut=13;
    }
  });
  if(k.nova && --s.nova<=0){
    burst(s,events,88+20*k.nova);
    s.nova=Math.round((150-15*k.nova)/rate);
    if(evolved(s,'nova')) s.second=31;
  }
  if(s.second && --s.second===0) burst(s,events,193);
  if(k.chain && --s.chain<=0){
    const struck=new Set();
    let from=s;
    for(let i=0;i<k.chain+1+(evolved(s,'chain')?5:0);i++){
      const to=nearest(s,from,i ? 142 : 230,struck);
      if(!to) break;
      events.push({kind:'chain',x:from.x,y:from.y,tx:to.x,ty:to.y});
      strike(s,to,16+7*k.chain,events);
      struck.add(to);
      from=to;
    }
    s.chain=struck.size ? Math.round((105-9*k.chain)*(s.hero==='storm' ? 2/3 : 1)/rate) : 6;
  }
  extraWeapons(s,events,nearest,strike);
}

function hurt(s,damage,events){
  if(s.dashTicks){
    if(!s.counter){
      s.counter=true;
      events.push({kind:'counter',x:s.x,y:s.y,r:62});
    }
    return;
  }
  if(s.guard || s.aegis>s.tick) return;
  s.guard=has(s,'feather')?62:44;
  if(s.shield){
    s.shield=0;
    s.stats.blocks++;
    events.push({kind:'ward',x:s.x,y:s.y,r:48});
  } else {
    // Introduce heavy strikes gradually while players learn the tells.
    const cap=14+(s.endless?13:100)*s.difficulty;
    damage=Math.round(Math.min(cap,damage)*(1+s.difficulty*.28));
    damage=Math.max(1,damage-s.skills.armor);
    s.hp=Math.max(0,s.hp-damage);
    s.hits++;
    s.stats.streak=0;
    if(!s.hp && has(s,'heart') && !s.stats.revived){
      s.stats.revived=true;
      s.hp=30;s.guard=100;
      events.push({kind:'rebirth',x:s.x,y:s.y,r:140});
    }
    events.push({kind:'hurt',x:s.x,y:s.y,value:damage});
  }
}
function drop(s,kind,x,y){
  // Limit abandoned items in long runs. Map chests and timed embers are separate.
  let first=-1,count=0;
  for(let i=0;i<s.items.length;i++){
    const item=s.items[i];
    if(item.site || item.kind!=='chest' && item.kind!=='shrine') continue;
    if(first<0) first=i;
    count++;
  }
  if(count>=lootLimit) s.items.splice(first,1);
  s.items.push({kind,x,y});
}

function reap(s,events){
  for(let i=s.enemies.length-1;i>=0;i--){
    const e=s.enemies[i];
    if(e.hp>0) continue;
    cancelCast(s,e);
    s.enemies.splice(i,1);
    s.kills++;
    if(e.kind==='wolf') s.stats.wolves++;
    if(e.kind==='iron') s.stats.knights++;
    if(has(s,'cup') && s.kills%30===0) s.hp=Math.min(s.maxHp,s.hp+4);
    s.points+=e.kind==='boss'?500:e.elite?100:10;
    const boss=e.kind==='boss',x=bound(e.x),y=bound(e.y);
    if(boss){
      s.stats.bosses++;
      if(!s.endless){s.won=true;continue;}
      s.boss=s.enemies.some(foe=>foe.kind==='boss' && foe.hp>0);
      events.push({kind:'victory',x,y,r:155});
    }
    if(e.elite){
      s.items.push({kind:'ember',x,y,until:s.tick+480});
      events.push({kind:'ember',x,y,r:78});
      dropRelic(s,{x,y});
    }
    // A bat can die above a wall. Pull the crystal out rather than
    // leaving a reward there that cannot be reached on foot.
    const pull=!!e.flight && terrain(s).blocked(x,y,heroRadius);
    if(boss || e.loot) drop(s,boss?'chest':e.loot,x,y);
    else if(!pull && s.tick>=s.nextLoot && random(s)<.005){
      drop(s,random(s)<.5?'chest':'shrine',x,y);
      s.nextLoot=s.tick+15*60;
    }
    const value=boss?40:e.elite?10:e.loot?6:e.kind==='iron'||e.kind==='boar'?4:
      isRanged(e.kind) || e.kind==='toad' || e.kind==='idol' || e.kind==='crab'?2:1;
    if(s.gems.length<gemLimit) s.gems.push({x,y,value,pull});
    else {
      // Keep the latest kill collectible on site, even after crossing a
      // map full of abandoned gems. Preserve the previous gem's experience.
      const i=s.kills%gemLimit;
      s.gems[(i+gemLimit/2)%gemLimit].value+=s.gems[i].value;
      s.gems[i]={x,y,value,pull};
    }
  }
}

// Reuse a grid for local separation. It contains no persistent state and
// keeps a dense mob from collapsing into a single point on the player.
// Even the largest enemy fits one cell. Include a margin for off-map
// spawns and charges so a crowd near the wall keeps its own buckets.
const cellSize=64,center=Math.ceil((edge+640)/cellSize),gridWidth=2*center;
const gridCell=p=>clamp(Math.floor(p/cellSize)+center,1,gridWidth-2);
const heads=new Int16Array(gridWidth*gridWidth),links=new Int16Array(enemyLimit);
function separate(enemies,field){
  heads.fill(-1);
  for(let i=0;i<enemies.length;i++){
    const a=enemies[i];
    if(a.flight) continue;
    const bucket=gridCell(a.x)+gridWidth*gridCell(a.y);
    for(let row=bucket-gridWidth;row<=bucket+gridWidth;row+=gridWidth){
      for(let col=row-1;col<=row+1;col++){
        for(let j=heads[col];j>=0;j=links[j]){
          const b=enemies[j],dx=a.x-b.x,dy=a.y-b.y;
          const r=(radius[a.kind]+radius[b.kind])*.92;
          const d2=dx*dx+dy*dy;
          if(d2>=r*r || d2===0) continue;
          const factor=.35*(r/Math.sqrt(d2)-1);
          field.move(a,dx*factor,dy*factor,radius[a.kind]);
          field.move(b,-dx*factor,-dy*factor,radius[b.kind]);
        }
      }
    }
    links[i]=heads[bucket];heads[bucket]=i;
  }
}
function flyBy(s,e,events){
  const rate=e.rooted>s.tick?0:e.chilled>s.tick?.2:s.frost>0?.46:1;
  const dx=e.dx*rate,dy=e.dy*rate;
  // Sweep the relative movement, including a dash in the opposite direction.
  const x=e.x-s.x+s.vx,y=e.y-s.y+s.vy,u=dx-s.vx,v=dy-s.vy;
  const t=clamp(-(x*u+y*v)/(u*u+v*v||1),0,1);
  if(!e.passed && (x+t*u)**2+(y+t*v)**2<(radius.bat+10)**2){
    hurt(s,11,events);
    e.passed=true;
  }
  e.x+=dx;e.y+=dy;
  // Leave through the far edge even when the player follows the flock.
  return distance2(e,s)>980**2 && (e.x-s.x)*e.dx+(e.y-s.y)*e.dy>0;
}
function pursue(s,events){
  const field=terrain(s);
  const n=wave(s);
  const pressure=n===1?0:Math.min(1,.62+(n-2)*.13);
  const tempo=1+Math.min(.54,s.tick/(s.endless?49000:15000))+.15*s.difficulty;
  for(let i=0;i<s.enemies.length;i++){
    const e=s.enemies[i];
    e.hit=Math.max(0,e.hit-1);
    e.cut=Math.max(0,e.cut-1);
    if(e.flight){
      if(flyBy(s,e,events)) s.enemies.splice(i--,1);
      continue;
    }
    const d2=distance2(e,s);
    const d=Math.sqrt(d2)||1;
    const kind=e.kind,r=radius[kind];
    const target=field.target(e,s,r);
    const range=target===s?d:Math.hypot(target.x-e.x,target.y-e.y)||1;
    const dx=(target.x-e.x)/range,dy=(target.y-e.y)/range;
    if(Math.abs(dx)>.1) e.face=dx>0?1:-1;
    if(e.ward>0) e.ward--;
    prepare(s,e,d);
    if(e.rush>0){
      if(e.rush<=22) field.move(e,e.dx,e.dy,r);
      e.rush--;
    }else{
      const ranged=isRanged(kind);
      const hunter=kind==='bat'||kind==='bone'||kind==='spider'||kind==='slug';
      // Ordinary pursuers accelerate after the opening. The bonus stays
      // additive so the longest stages don't multiply it again by tempo.
      const advance=(e.elite?1.21:speed[kind])*tempo+pressure*(hunter?.58:kind==='wolf'?.19:0);
      const pace=(ranged && d<158 || e.rooted>s.tick?0:advance)*
        (kind==='boss'?(d>210?3.2:1.06+.13*bossPhase(e)):e.chilled>s.tick?.2:s.frost>0?.46:1);
      const weave=target!==s ? 0 : kind==='bat' ? .53*Math.sin(s.tick*.078+e.id) :
        kind==='spider' ? .94*Math.sin(s.tick*.028+e.id) : 0;
      // Part of each pack cuts across the running line. Keep the flow field
      // near walls and stop leading once the monster is in striking distance.
      if(pressure && hunter && e.id%2 && target===s && d>55 && s.running && !s.dashTicks){
        const lead=Math.min(52,d*.28);
        const x=s.x+s.vx*lead-e.x,y=s.y+s.vy*lead-e.y;
        const step=pace/Math.max(1,Math.hypot(x,y));
        field.move(e,x*step,y*step,r);
      }else field.move(e,pace*(dx+dy*weave),pace*(dy-dx*weave),r);
    }
    if(d<radius[kind]+10) hurt(s,kind==='boss'?27:kind==='iron'||e.rush?18:kind==='slug'?5:kind==='bone'?8:11,events);
  }
  if(s.tick%2===0) separate(s.enemies,field);
  for(let i=s.hazards.length-1;i>=0;i--){
    const h=s.hazards[i];
    if(h.delay>0){
      // Projectiles become visible at delay zero. From that tick onward
      // they are independent, even if a later shot is still charging.
      if(--h.delay===0) h.caster=0;
      continue;
    }
    h.life--;
    if(h.kind==='orb'){
      h.x+=h.dx;h.y+=h.dy;
      if(distance2(h,s)<17**2){
        if(has(s,'mirror') && !s.reflect && !s.dashTicks){
          s.reflect=300;
          s.bolts.push({x:h.x,y:h.y,dx:-3*h.dx,dy:-3*h.dy,life:50,hit:[],fire:true});
          events.push({kind:'ward',x:s.x,y:s.y,r:46});
        }else hurt(s,14,events);
        h.life=0;
      }
    }else if(!h.life){
      if(distance2(h,s)<h.r**2) hurt(s,26,events);
      events.push({kind:'blast',x:h.x,y:h.y,r:h.r});
    }
    if(!h.life) s.hazards.splice(i,1);
  }
}

function collect(s,events){
  const pull=132+s.skills.magnet*45;
  for(let i=s.gems.length-1;i>=0;i--){
    const g=s.gems[i];
    const d2=distance2(g,s);
    if(d2<17**2){
      s.stats.gems++;
      s.xp+=g.value*(has(s,'compass') && s.stats.gems%5===0 ? 2 : 1);
      s.gems.splice(i,1);
      events.push({kind:'xp',x:g.x,y:g.y});
    } else if(g.pull || d2<pull*pull){
      g.pull=true;
      const v=Math.max(5,Math.sqrt(d2)*.1)/Math.sqrt(d2);
      g.x+=(s.x-g.x)*v;g.y+=(s.y-g.y)*v;
    }
  }
  for(let i=0;i<s.items.length;i++){
    const item=s.items[i];
    if(item.until<=s.tick){s.items.splice(i--,1);continue;}
    if(distance2(s,item)>32**2) continue;
    s.items.splice(i--,1);
    if(item.kind==='relic'){
      addRelic(s,item.id);
      // Filling both slots clears any other relics, including earlier ones.
      i=-1;
    }else if(item.kind==='chest'){
      s.stats.chests++;
      s.banked++;
      events.push({kind:'chest',x:item.x,y:item.y,r:64});
    }else if(item.kind==='ember'){
      s.blaze=blazeTime;
      s.dashCooldown=0;
      events.push({kind:'blaze',x:s.x,y:s.y,r:114});
    }else {
      for(const g of s.gems) g.pull=true;
      s.stats.shrines++;
      s.hp=Math.min(s.maxHp,s.hp+35);
      events.push({kind:'ward',x:s.x,y:s.y,r:150});
    }
  }
  creditLevels(s);
  nextReward(s);
}

function volley(s,n,offset){
  for(let i=0;i<n;i++){
    const a=tau*i/n+offset;
    s.bolts.push({x:s.x,y:s.y,dx:7*Math.cos(a),dy:7*Math.sin(a),fire:true,life:44,hit:[]});
  }
}
function relicEffects(s,events){
  if(s.reflect>0) s.reflect--;
  if(has(s,'crown') && s.tick%600===0){
    s.frost=Math.max(s.frost??0,108);
    events.push({kind:'frost',x:s.x,y:s.y,r:235});
  }
  if(has(s,'lantern') && s.tick%720===0){
    for(const g of s.gems) g.pull=true;
    events.push({kind:'ward',x:s.x,y:s.y,r:87});
  }
  if(has(s,'totem') && s.tick%period(s)===1) volley(s,12,0);
  if(has(s,'ring') && s.tick%30===0){
    for(const e of s.enemies) if(e.venom>=s.tick) strike(s,e,4,events);
  }
}

export function step(s,dx,dy,events=[]){
  if(!s.moves || s.offer.length || s.won || lost(s)) return;
  s.tick++;
  if(s.frost>0) s.frost--;
  if(s.dashCooldown) s.dashCooldown--;
  if(s.blaze){
    if(s.blaze%60===0){
      volley(s,12,s.blaze*.004);
      events.push({kind:'volley',x:s.x,y:s.y,r:58});
    }
    s.blaze--;
  }
  if(s.dashTicks){dx=s.dirX;dy=s.dirY;}
  const length=Math.hypot(dx,dy);
  s.running=length>.06;
  s.stats.best=Math.max(s.stats.best,++s.stats.streak);
  s.sprint=s.running ? (s.sprint??0)+1 : 0;
  s.vx=s.vy=0;
  if(s.running){
    if(!s.dashTicks){s.dirX=dx/length;s.dirY=dy/length;}
    const rate=s.dashTicks?dashSpeed:(2.23+s.skills.boots*.31)*(has(s,'spur') && s.sprint>120?1.14:1)/Math.max(1,length);
    const x=s.x,y=s.y;
    terrain(s).move(s,dx*rate,dy*rate,heroRadius);
    s.vx=s.x-x;
    s.vy=s.y-y;
    if(s.vx || s.vy) s.stats.run++;
    if(Math.abs(dx)>.1) s.face=dx>0 ? 1 : -1;
  }
  if(s.guard) s.guard--;
  if(s.skills.shield && s.tick%(900-150*s.skills.shield)===0) s.shield=1;
  horde(s,events);
  if(s.relics.length) relicEffects(s,events);
  weaponsFire(s,events);
  reap(s,events);
  if(s.won) return;
  pursue(s,events);
  if(s.dashTicks && --s.dashTicks===0){
    if(s.counter){
      volley(s,10,Math.atan2(s.dirY,s.dirX));
      s.counter=false;
    }
    // Brief landing protection lets the player clear a packed exit.
    s.guard=Math.max(s.guard,10);
    events.push({kind:'land',x:s.x,y:s.y,r:46});
  }
  if(s.horn){
    for(const e of s.enemies){
      if(e.kind==='boss' || e.rush || distance2(e,s)>150**2) continue;
      const a=direct(s,e);
      terrain(s).move(e,65*Math.cos(a),65*Math.sin(a),radius[e.kind]);
    }
    events.push({kind:'ward',x:s.x,y:s.y,r:95});
    s.horn=false;
  }
  if(!lost(s)) collect(s,events);
}

export function canResume(s){
  const finite=Number.isFinite;
  const point=p=>p && finite(p.x) && finite(p.y);
  const count=n=>Number.isSafeInteger(n) && n>=0;
  return s?.generator===generator && range.allows(s.size) && point(s) && Math.abs(s.x)<=edge && Math.abs(s.y)<=edge &&
    count(s.stage) && s.stage<=campaignLength &&
    finite(s.difficulty) && s.difficulty>=0 && s.difficulty<=1 && Array.isArray(s.relics) &&
    [s.dashTicks,s.dashCooldown,s.blaze,s.pendingLevels,s.banked].every(count) && s.dashTicks<=dashTime &&
    s.dashCooldown<=dashRecharge && s.blaze<=blazeTime && s.pendingLevels<s.level && count(s.nextLoot) && typeof s.endless==='boolean' &&
    finite(s.dirX) && finite(s.dirY) && Math.abs(Math.hypot(s.dirX,s.dirY)-1)<1e-6 &&
    Array.isArray(s.relicPool) && s.relicPool.every(id=>relicIds.includes(id)) &&
    new Set(s.relicPool).size===s.relicPool.length &&
    count(s.chestSize) && s.chestSize<=3 && count(s.chestLeft) && s.chestLeft<=s.chestSize &&
    (s.chestLeft>0 ? s.reward==='chest' && s.offer?.length===3 : !s.chestSize && s.reward!=='chest') &&
    s.relics.length<=2 && s.relics.every(id=>relicIds.includes(id)) && new Set(s.relics).size===s.relics.length &&
    typeof s.stats?.revived==='boolean' &&
    [s.stats.run,s.stats.streak,s.stats.best,s.stats.wolves,s.stats.knights,s.stats.blocks,s.stats.gems,
      s.stats.shrines,s.stats.chests,s.stats.bosses].every(count) &&
    [s.seed,s.random,s.tick,s.level,s.hints,s.hits,s.xp,s.points,s.kills,s.serial,s.guard,s.shield].every(count) &&
    (s.aegis===undefined || count(s.aegis) && s.aegis<=s.tick+36) &&
    s.level>0 && s.hp>0 && s.hp<=s.maxHp && s.maxHp<=100+25*maxRank && !s.won &&
    [s.next,s.bolt,s.nova,s.second,s.chain].every(finite) && Object.keys(powerTimers).every(id=>count(s[id])) &&
    (s.siteCount===undefined || s.siteCount===22 || s.siteCount===siteCount) &&
    skills.every(id=>count(s.skills?.[id]) && s.skills[id]<=maxRank) && validFusions(s) &&
    heroById.has(s.hero) && s.skills[heroById.get(s.hero).weapon]>0 && (s.map==='open' || maps.includes(s.map)) &&
    Array.isArray(s.offer) && [0,3].includes(s.offer.length) && new Set(s.offer).size===s.offer.length &&
    s.offer.filter(id=>recipes.has(id)).length<=1 &&
    s.offer.every(id=>skills.includes(id) && s.skills[id]<maxRank || consumables.includes(id) ||
      canTakeFusion(s,id)) &&
    [s.enemies,s.gems,s.items,s.hazards,s.bolts,s.fires].every(list=>Array.isArray(list) && list.every(point)) &&
    s.gems.every(g=>count(g.value) && g.value>0) &&
    s.fires.length<=fireLimit && s.fires.every(f=>s.skills.meteor && count(f.age) && f.age<fireTime &&
      count(f.r) && f.r>0 && f.r<=fireRadius) &&
    s.enemies.length<=enemyLimit && s.gems.length<=gemLimit &&
    s.enemies.every(e=>Object.hasOwn(speed,e.kind) && e.hp>0 && e.hp<=e.max && finite(e.cast) &&
      (e.flight===undefined || e.flight===true && e.kind==='bat' && finite(e.dx) && finite(e.dy) && Math.hypot(e.dx,e.dy)>0) &&
      (e.exposed===undefined || count(e.exposed)) && (e.chilled===undefined || count(e.chilled)) &&
      (e.burning===undefined || count(e.burning)) && (e.rooted===undefined || count(e.rooted)) &&
      (!e.loot || e.loot==='shrine' || e.loot==='chest')) &&
    s.boss===s.enemies.some(e=>e.kind==='boss') &&
    validRelicLoot(s) &&
    s.bolts.every(b=>Array.isArray(b.hit) && finite(b.dx) && finite(b.dy) && b.life>0) &&
    s.hazards.every(h=>h.life>0 && (h.caster===undefined || count(h.caster)) &&
      (h.kind==='mark' ? h.r>0 : h.kind==='orb' && finite(h.dx) && finite(h.dy) &&
        (h.delay===undefined || count(h.delay))));
}
