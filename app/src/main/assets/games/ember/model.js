import {lastOpenLevel,sizeRange} from '../../shared/campaign.js';
import {seededRandom} from '../../random.js';

export const generator=2;
export const baseSeed=407733;
export const range=sizeRange([3,4,5,6,7,8,9,10],8);
export const waveTime=15*60;
export const dashTime=12;
export const dashRecharge=5*60;
const dashSpeed=9;
export const blazeTime=6*60;
const draftPause=2*60;
export const edge=1040;
export const enemyLimit=132;
export const gemLimit=180;
export const weapons=['bolt','sickle','nova','chain'];
export const runes=['ruby','boots','magnet','sand'];
export const skills=[...weapons,...runes,'life','shield'];
export const partner=id=>runes[weapons.indexOf(id)];
export const evolved=(s,id)=>s.skills[id]===3 && s.skills[partner(id)]>0;
export const wave=s=>Math.min(s.size,1+Math.floor(s.tick/waveTime));
export const lost=s=>s.hp<=0;
export const progress=s=>[s.won ? s.size+1 : Math.min(s.size,Math.floor(s.tick/waveTime)),s.size+1];
export const cost=s=>s.hits+s.hints;
export const limit=s=>s.size+2;
export const score=s=>cost(s)<=limit(s) ? 3 : cost(s)<=limit(s)*2 ? 2 : 1;
export const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
export const experience=level=>6+(level-1)*3+Math.max(0,level-10)*4;
export const relicGoals={fang:6,spur:12,feather:15,lens:3,hammer:24,crown:1,cup:650,lantern:5,
  totem:4,ring:80,shoe:4,mirror:5,heart:1,horn:18,moon:3,compass:8};
const earlierGoals={hammer:4,cup:120,lantern:3,totem:3,ring:15,mirror:3,moon:2};
export const relicIds=Object.keys(relicGoals);
const has=(s,id)=>s.relics.includes(id);
export const bossPhase=e=>e.hp*3>2*e.max ? 1 : e.hp*3>e.max ? 2 : 3;
const difficulty=(size,stage)=>Math.min(1,stage ? (stage-1)/(lastOpenLevel-1) : (size-3)/5)**1.35;
const runStats=()=>({run:0,streak:0,best:0,wolves:0,knights:0,blocks:0,gems:0,revived:false});
const timers={dashTicks:0,dashCooldown:0,dirX:1,dirY:0,blaze:0,draftDelay:0,banked:0};
export const unlocked=(collection,id)=>collection.progress[id]>=relicGoals[id];
export function equip(collection,id){
  if(!relicIds.includes(id) || !unlocked(collection,id)) return false;
  const slots=collection.equipped;
  if(slots.includes(id)) slots.splice(slots.indexOf(id),1);
  else if(slots.length<2) slots.push(id);
  else return false;
  return true;
}

// Each trophy records a personal best for ONE run. This makes checkpoints
// idempotent, including restored games and the final tick before a loss.
export function achievements(s,collection){
  const stats=s.stats;
  const evolutions=weapons.filter(id=>evolved(s,id)).length;
  const values={fang:s.kills,spur:Math.floor(stats.run/60),feather:Math.floor(stats.best/60),
    lens:s.skills.bolt,hammer:stats.knights,crown:evolutions,cup:s.kills,
    lantern:6-s.items.filter(i=>i.kind==='shrine').length,totem:weapons.filter(id=>s.skills[id]).length,
    ring:stats.wolves,shoe:6-s.items.filter(i=>i.kind==='chest').length,mirror:stats.blocks,
    heart:Number(s.won),horn:s.level,moon:evolutions,compass:s.won?s.size:0};
  const earned=[];
  for(const id of relicIds){
    const progress=collection.progress;
    if(values[id]<=(progress[id]??0) || unlocked(collection,id)) continue;
    progress[id]=Math.min(values[id],relicGoals[id]);
    if(unlocked(collection,id)) earned.push(id);
  }
  return earned;
}

// Version 2 games predate relics. Preserve their drafts and encounters.
export function migrate(campaign){
  const old=campaign.collection;
  const progress={};
  for(const id of relicIds){
    let n=old?.progress?.[id];
    // A longer challenge must never relock an already earned relic.
    if(!old?.version && earlierGoals[id] && n===earlierGoals[id]) n=relicGoals[id];
    if(Number.isInteger(n) && n>0) progress[id]=Math.min(n,relicGoals[id]);
  }
  const collection=campaign.collection={version:2,progress,equipped:[]};
  if(Array.isArray(old?.equipped)){
    for(const id of new Set(old.equipped)) equip(collection,id);
  }
  function restore(s,stage){
    if(s?.generator!==generator) return;
    s.difficulty??=difficulty(s.size,stage);
    s.relics??=[];
    s.stats??=runStats();
    for(const [key,value] of Object.entries(timers)) s[key]??=value;
  }
  for(const [n,s] of Object.entries(campaign.boards)) restore(s,Number(n));
  restore(campaign.free);
  restore(campaign.recordRun?.board);
}
const tau=2*Math.PI;
const distance2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
const bound=n=>clamp(n,-edge,edge);
const speed={bone:.74,bat:1.39,wolf:1.06,witch:.75,iron:.57,boss:.91};
const health={bone:11,bat:8,wolf:22,witch:24,iron:58};
export const radius={bone:12,bat:10,wolf:14,witch:13,iron:17,boss:31};
function random(s){
  // Store just one word so a resumed wave deals exactly the same items.
  s.random=(Math.imul(1664525,s.random)+1013904223)>>>0;
  return s.random/4294967296;
}
function spawn(s,kind,angle,r){
  const intensity=s.difficulty;
  const hp=kind==='boss' ? Math.round((890+48*s.size**2)*(1+.34*intensity)) :
    Math.ceil(health[kind]*(1+s.tick/6500+intensity*Math.min(.65,.15+s.tick/3000)));
  const x=s.x+r*Math.cos(angle),y=s.y+r*Math.sin(angle);
  // At the edge of the forest, reflect the spawn to the inward side.
  s.enemies.push({id:++s.serial,kind,hp,max:hp,
    x:Math.abs(x)>edge+54 ? 2*s.x-x : x,y:Math.abs(y)>edge+54 ? 2*s.y-y : y,
    face:x>s.x ? -1 : 1,hit:0,cut:0,cast:30+Math.floor(random(s)*70),rush:0,dx:0,dy:0});
}

export function create(size,seed,stage){
  const s={size,seed,generator,random:seed,serial:0,moves:0,tick:0,x:0,y:0,face:1,running:false,
    difficulty:difficulty(size,stage),stats:runStats(),relics:[],...timers,
    hp:100,maxHp:100,guard:0,hits:0,hints:0,level:1,xp:0,kills:0,points:0,
    skills:Object.fromEntries(skills.map(id=>[id,Number(id==='bolt')])),
    enemies:[],bolts:[],gems:[],hazards:[],items:[],offer:[],reward:'',boss:false,won:false,
    next:9,bolt:1,nova:0,chain:0,second:0,shield:0};
  const shift=random(s)*tau;
  for(let i=0;i<14;i++) spawn(s,i%4===2?'bat':'bone',shift+i*2.4,105+i*9);
  for(let i=0;i<12;i++){
    const a=shift+i*2.4,r=177+Math.sqrt(i/11)*804;
    s.items.push({kind:i%2 ? 'shrine' : 'chest',x:r*Math.cos(a),y:r*Math.sin(a)});
  }
  return s;
}

// Non-interactive scenery never enters a save or a collision test.
export function scenery(seed){
  const rand=seededRandom(seed);
  const rocks=[];
  for(let y=-edge-180;y<edge+360;y+=240){
    for(let x=-edge-180;x<edge+360;x+=240){
      const rock={x:x+rand(180),y:y+rand(180),flip:rand(2),size:72+rand(75)};
      if(rock.x**2+rock.y**2>145**2) rocks.push(rock);
    }
  }
  return rocks;
}
export function start(s,collection){
  if(lost(s) || s.won || s.offer.length) return false;
  if(!s.moves && collection) s.relics=collection.equipped.slice();
  s.moves=1;
  return true;
}

export function dash(s,dx=0,dy=0){
  if(!s.moves || s.won || lost(s) || s.offer.length || s.dashCooldown || s.dashTicks) return false;
  const length=Math.hypot(dx,dy);
  const x=length>.06?dx/length:s.dirX,y=length>.06?dy/length:s.dirY;
  // On a boundary, never spend the whole charge running into the wall.
  const reach=dashSpeed*dashTime;
  if(Math.hypot(bound(s.x+x*reach)-s.x,bound(s.y+y*reach)-s.y)<24) return false;
  s.dirX=x;s.dirY=y;
  s.dashTicks=dashTime;
  s.dashCooldown=dashRecharge;
  return true;
}

function offer(s,source){
  const pool=skills.filter(id=>s.skills[id]<3);
  const take=list=>list[Math.floor(random(s)*list.length)];
  const active=weapons.filter(id=>s.skills[id]>0);
  const weapon=take(active.filter(id=>s.skills[id]<3)) ?? take(weapons.filter(id=>!s.skills[id]));
  const rune=take(active.filter(id=>s.skills[id]===3 && !evolved(s,id)).map(partner));
  const cards=[weapon,rune].filter(Boolean);
  // A fresh weapon on the first draft makes the change immediately visible.
  if(s.level<=2 && cards.length<3){
    const fresh=weapons.filter(id=>!s.skills[id] && !cards.includes(id));
    if(fresh.length) cards.push(take(fresh));
  }
  while(cards.length<3){
    const options=pool.filter(id=>!cards.includes(id));
    cards.push(take(options.length ? options : ['heal','storm','vacuum'].filter(id=>!cards.includes(id))));
  }
  const pivot=Math.floor(random(s)*3);
  s.offer=cards.slice(pivot).concat(cards.slice(0,pivot));
  s.reward=source;
}
function levelUp(s){
  // Bank rewards picked up together. Leave room to move after a draft,
  // even when a shrine pulls several levels of crystals in one burst.
  if(s.offer.length || s.draftDelay || s.dashTicks) return;
  if(s.banked){s.banked--;offer(s,'chest');return;}
  if(s.xp<experience(s.level)) return;
  s.xp-=experience(s.level++);
  offer(s,'level');
}
export function choose(s,id,regrip=false){
  if(!s.offer.includes(id) || lost(s) || s.won) return false;
  s.offer=[];
  s.reward='';
  if(skills.includes(id)) s.skills[id]++;
  if(id==='life'){s.maxHp+=25;s.hp=Math.min(s.maxHp,s.hp+45);}
  if(id==='heal') s.hp=s.maxHp;
  if(id==='shield') s.shield=1;
  if(id==='vacuum') for(const g of s.gems) g.pull=true;
  if(id==='storm') s.second=1;
  if(regrip) s.guard=Math.max(s.guard,30);
  if(has(s,'horn')) s.horn=true;
  if(s.bonusDraft){s.bonusDraft=false;offer(s,'chest');}
  else s.draftDelay=draftPause;
  return true;
}

function direct(a,b){
  return Math.atan2(b.y-a.y,b.x-a.x);
}
function nearest(s,origin,range,skip){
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
function strike(s,e,base,events){
  if(e.hp<=0 || e.ward>0) return;
  const boss=e.kind==='boss';
  const execute=has(s,'fang') && e.hp<=.4*e.max;
  const crush=has(s,'hammer') && (boss || e.kind==='iron');
  let damage=Math.round(base*(1+.23*s.skills.ruby)*(execute?1.35:1)*(crush?1.22:1));
  if(boss){
    const phase=bossPhase(e);
    const gate=Math.floor(e.max*(3-phase)/3);
    if(phase<3 && e.hp-damage<=gate){
      damage=e.hp-gate;
      e.ward=47;
      e.cast=45;
      e.attack=phase===1 ? 2 : 1;
      e.rush=0;
      events.push({kind:'phase',x:e.x,y:e.y,r:112});
    }
  }
  e.hp-=damage;
  e.hit=6;
  if(e.hp>0 && !boss && !e.rush){
    e.x+=(e.x-s.x)*.025;
    e.y+=(e.y-s.y)*.025;
  }
  events.push({kind:'hit',x:e.x,y:e.y,value:damage,fatal:e.hp<=0});
}
function burst(s,events,r){
  events.push({kind:'nova',x:s.x,y:s.y,r});
  for(const e of s.enemies) if(distance2(e,s)<=r*r) strike(s,e,16+6*s.skills.nova,events);
}
function weaponsFire(s,events){
  const k=s.skills;
  const rate=1+k.sand*.16;
  if(--s.bolt<=0){
    const target=nearest(s,s,has(s,'lens')?344:248);
    if(target){
      const fire=evolved(s,'bolt');
      const n=k.bolt+(fire?2:0);
      const angle=direct(s,target);
      if(!s.running) s.face=target.x>=s.x ? 1 : -1;
      s.bolt=Math.round((26-k.bolt*2)/rate);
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
    s.chain=struck.size ? Math.round((105-9*k.chain)/rate) : 6;
  }
}

function hurt(s,damage,events){
  if(s.dashTicks){
    if(!s.counter){
      s.counter=true;
      events.push({kind:'counter',x:s.x,y:s.y,r:62});
    }
    return;
  }
  if(s.guard) return;
  s.guard=has(s,'feather')?62:44;
  if(s.shield){
    s.shield=0;
    s.stats.blocks++;
    events.push({kind:'ward',x:s.x,y:s.y,r:48});
  } else {
    // Introduce heavy strikes gradually while players learn the tells.
    const cap=14+100*s.difficulty;
    damage=Math.round(Math.min(cap,damage)*(1+s.difficulty*.28));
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
function orb(s,e,a,speed,delay){
  s.hazards.push({kind:'orb',x:e.x,y:e.y,dx:speed*Math.cos(a),dy:speed*Math.sin(a),life:136,delay});
}
function mark(s,x,y,r,duration=61){
  s.hazards.push({kind:'mark',x,y,r,life:duration,duration});
}
// Warning geometry is fixed at cast time. Changing direction can break
// a predicted attack without requiring a movement-speed upgrade.
function cast(s,e){
  const angle=direct(e,s),intensity=s.difficulty;
  if(e.elite){
    const lead=s.dashTicks?0:26+20*intensity;
    mark(s,s.x+s.vx*lead,s.y+s.vy*lead,57,57);
    if(wave(s)>=3) for(const direction of [-1,1]) orb(s,e,angle+direction*.36,2.7,28);
    e.cast=156;
  }else if(e.kind==='wolf'){
    // Later flanks intercept a runner. The line locks before the lunge.
    const lead=wave(s)>1 && !s.dashTicks && e.id%3 ? 26*intensity : 0;
    const aim=Math.atan2(s.y+s.vy*lead-e.y,s.x+s.vx*lead-e.x);
    e.dx=5.2*Math.cos(aim);e.dy=5.2*Math.sin(aim);
    e.rush=49;e.cast=134;
  }else if(e.kind==='witch'){
    orb(s,e,angle,2.35+intensity*.53,19);
    if(intensity>.55 && s.tick>1800) orb(s,e,angle+(e.id%2?-.35:.35),2.5,19);
    e.cast=127-Math.floor(21*intensity);
  }else if(e.kind==='iron'){
    mark(s,e.x,e.y,73,52);
    e.cast=155;
  }else if(e.kind==='boss'){
    const phase=bossPhase(e);
    const attack=(e.attack??0)%(phase===1?2:3);
    e.attack=attack+1;
    if(attack===0){
      mark(s,s.x,s.y,51+4*phase);
      if(s.running && !s.dashTicks){
        const lead=32+intensity*13;
        mark(s,s.x+s.vx*lead,s.y+s.vy*lead,51+5*phase);
        if(phase>1) mark(s,s.x-s.vx*42,s.y-s.vy*42,52);
      }else for(const i of [-1,1]) mark(s,s.x+i*117*Math.sin(angle),s.y-i*117*Math.cos(angle),54);
    }else if(attack===1){
      const count=8+2*phase;
      for(let i=0;i<count;i++) orb(s,e,angle+i*tau/count,2.45+.26*phase,25);
    }else{
      e.rush=65;
      e.dx=9.5*Math.cos(angle);e.dy=9.5*Math.sin(angle);
      if(phase===3) mark(s,s.x,s.y,61);
    }
    e.cast=133-17*phase-Math.floor(18*intensity);
  }
}

function reap(s,events){
  for(let i=s.enemies.length-1;i>=0;i--){
    const e=s.enemies[i];
    if(e.hp>0) continue;
    s.enemies.splice(i,1);
    s.kills++;
    if(e.kind==='wolf') s.stats.wolves++;
    if(e.kind==='iron') s.stats.knights++;
    if(has(s,'cup') && s.kills%30===0) s.hp=Math.min(s.maxHp,s.hp+4);
    s.points+=e.kind==='boss'?500:e.elite?100:10;
    if(e.kind==='boss'){s.won=true;continue;}
    if(e.elite){
      const x=bound(e.x),y=bound(e.y);
      s.items.push({kind:'ember',x,y,until:s.tick+480});
      events.push({kind:'ember',x,y,r:78});
    }
    const value=e.kind==='iron'?4:e.kind==='witch'?2:1;
    if(s.gems.length<gemLimit) s.gems.push({x:e.x,y:e.y,value,pull:false});
    else s.gems[s.kills%gemLimit].value+=value;
  }
}

// Reuse a grid for local separation. It contains no persistent state and
// keeps a dense mob from collapsing into a single point on the player.
const gridWidth=96;
const heads=new Int16Array(gridWidth*gridWidth),links=new Int16Array(enemyLimit);
function separate(enemies){
  heads.fill(-1);
  for(let i=0;i<enemies.length;i++){
    const a=enemies[i];
    const bucket=clamp(Math.floor(a.x/40)+48,1,94)+gridWidth*clamp(Math.floor(a.y/40)+48,1,94);
    for(let row=bucket-gridWidth;row<=bucket+gridWidth;row+=gridWidth){
      for(let col=row-1;col<=row+1;col++){
        for(let j=heads[col];j>=0;j=links[j]){
          const b=enemies[j],dx=a.x-b.x,dy=a.y-b.y;
          const r=(radius[a.kind]+radius[b.kind])*.92;
          const d2=dx*dx+dy*dy;
          if(d2>=r*r || d2===0) continue;
          const factor=.35*(r/Math.sqrt(d2)-1);
          a.x+=dx*factor;a.y+=dy*factor;
          b.x-=dx*factor;b.y-=dy*factor;
        }
      }
    }
    links[i]=heads[bucket];heads[bucket]=i;
  }
}
function pursue(s,events){
  for(const e of s.enemies){
    const d2=distance2(e,s);
    e.hit=Math.max(0,e.hit-1);
    e.cut=Math.max(0,e.cut-1);
    const d=Math.sqrt(d2)||1;
    const dx=(s.x-e.x)/d,dy=(s.y-e.y)/d;
    if(Math.abs(dx)>.1) e.face=dx>0?1:-1;
    const kind=e.kind;
    if(e.ward>0) e.ward--;
    if((kind==='wolf' || kind==='witch' || kind==='boss' || kind==='iron') && --e.cast<=0 &&
        d<(e.elite?245:kind==='wolf'?148:kind==='iron'?98:kind==='boss'?285:224)) cast(s,e);
    if(e.rush>0){
      if(e.rush<=22){e.x+=e.dx;e.y+=e.dy;}
      e.rush--;
    }else{
      const pace=(e.elite?1.29:speed[kind])*(1+Math.min(.58,s.tick/10500)+.19*s.difficulty)*
        (kind==='witch' && d<158?0:1)*(kind==='boss'?(d>210?3.2:1.06+.13*bossPhase(e)):s.frost>0?.46:1);
      const weave=kind==='bat' ? .53*Math.sin(s.tick*.078+e.id) : 0;
      e.x+=pace*(dx+dy*weave);
      e.y+=pace*(dy-dx*weave);
    }
    if(d<radius[kind]+10) hurt(s,kind==='boss'?27:kind==='iron'||e.rush?18:11,events);
  }
  if(s.tick%2===0) separate(s.enemies);
  for(let i=s.hazards.length-1;i>=0;i--){
    const h=s.hazards[i];
    if(h.delay>0){h.delay--;continue;}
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
    s.items.splice(i,1);
    if(item.kind==='chest'){
      if(has(s,'shoe') && s.items.filter(i=>i.kind==='chest').length===5) s.bonusDraft=true;
      s.banked++;
      events.push({kind:'chest',x:item.x,y:item.y,r:64});
    }else if(item.kind==='ember'){
      s.blaze=blazeTime;
      s.dashCooldown=0;
      events.push({kind:'blaze',x:s.x,y:s.y,r:114});
    }else {
      for(const g of s.gems) g.pull=true;
      s.hp=Math.min(s.maxHp,s.hp+35);
      events.push({kind:'ward',x:s.x,y:s.y,r:150});
    }
    break;
  }
  levelUp(s);
}

function horde(s){
  if(s.tick>=s.size*waveTime && !s.boss){
    s.boss=true;
    spawn(s,'boss',random(s)*tau,195);
    s.enemies.at(-1).cast=48;
  }
  if(!s.boss && s.tick%(2*waveTime)===360){
    // Keep the scheduled encounter and the boss slot even in a full swarm.
    if(s.enemies.length>=enemyLimit-1){
      let far=0;
      for(let i=1;i<s.enemies.length;i++) if(distance2(s,s.enemies[i])>distance2(s,s.enemies[far])) far=i;
      s.enemies.splice(far,1);
    }
    const angle=Math.atan2(s.dirY,s.dirX)+(s.seed%2?1:-1)*.54;
    spawn(s,'iron',angle,191);
    const knight=s.enemies.at(-1);
    knight.elite=true;
    knight.cast=39;
    knight.hp=knight.max=Math.round(52+wave(s)*(45+s.difficulty*34));
  }
  const crossfire=s.tick%waveTime===205 && wave(s)>=4;
  if(!s.boss && (crossfire || s.tick%waveTime===696 && wave(s)>=2)){
    mark(s,s.x,s.y,50);
    const lead=crossfire?50:30+s.difficulty*15;
    if(s.running && !s.dashTicks) mark(s,s.x+s.vx*lead,s.y+s.vy*lead,55);
  }
  // A dense flank once per wave gives piercing and area attacks a target.
  // Keep the other side open so the hunter can circle back for crystals.
  if(!s.boss && s.tick%waveTime===480){
    const angle=wave(s)>2 && s.running ? Math.atan2(s.dirY,s.dirX) : random(s)*tau;
    const count=14+wave(s)*2;
    for(let i=0;i<count && s.enemies.length<enemyLimit-1;i++){
      const a=angle+((i>>1)-(count/4))*0.099+(i%2)*.046;
      const kind=wave(s)>2 && i%7===0?'iron':wave(s)>1 && i%5===0?'wolf':'bone';
      spawn(s,kind,a,286+30*(i%2)+random(s)*14);
    }
  }
  if(--s.next>0) return;
  for(let i=s.enemies.length-1;i>=0;i--){
    const e=s.enemies[i];
    if(e.kind!=='boss' && distance2(e,s)>580**2) s.enemies.splice(i,1);
  }
  const n=wave(s);
  const size=s.tick%waveTime<80 ? 6 : 3;
  const start=random(s)*tau;
  for(let i=0;i<size && s.enemies.length<enemyLimit-1;i++){
    const v=random(s);
    const kind=v<.45 ? 'bone' : v<.69 ? 'bat' : v<.83 || s.tick<360 ? 'wolf' :
      v<.93 || n===1 ? 'witch' : 'iron';
    spawn(s,kind,start+i*.47,310+random(s)*70);
  }
  const opening=Math.max(0,Math.round(12-120*s.difficulty));
  s.next=Math.max(19,56+opening-5*n-Math.round(s.difficulty*12))+(s.boss?10:0);
}

function volley(s,n,offset){
  for(let i=0;i<n;i++){
    const a=tau*i/n+offset;
    s.bolts.push({x:s.x,y:s.y,dx:7*Math.cos(a),dy:7*Math.sin(a),fire:true,life:44,hit:[]});
  }
}
function relicEffects(s,events){
  if(s.reflect>0) s.reflect--;
  if(s.frost>0) s.frost--;
  if(has(s,'crown') && s.tick%600===0){
    s.frost=108;
    events.push({kind:'frost',x:s.x,y:s.y,r:235});
  }
  if(has(s,'lantern') && s.tick%720===0){
    for(const g of s.gems) g.pull=true;
    events.push({kind:'ward',x:s.x,y:s.y,r:87});
  }
  if(has(s,'totem') && s.tick%waveTime===1) volley(s,12,0);
  if(has(s,'ring') && s.tick%30===0){
    for(const e of s.enemies) if(e.venom>=s.tick) strike(s,e,4,events);
  }
}

export function step(s,dx,dy,events=[]){
  if(!s.moves || s.offer.length || s.won || lost(s)) return;
  s.tick++;
  if(s.draftDelay) s.draftDelay--;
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
    s.vx=bound(s.x+dx*rate)-s.x;
    s.vy=bound(s.y+dy*rate)-s.y;
    if(s.vx || s.vy) s.stats.run++;
    s.x+=s.vx;s.y+=s.vy;
    if(Math.abs(dx)>.1) s.face=dx>0 ? 1 : -1;
  }
  if(s.guard) s.guard--;
  if(s.skills.shield && s.tick%(900-150*s.skills.shield)===0) s.shield=1;
  horde(s);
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
      e.x+=65*Math.cos(a);e.y+=65*Math.sin(a);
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
    finite(s.difficulty) && s.difficulty>=0 && s.difficulty<=1 && Array.isArray(s.relics) &&
    [s.dashTicks,s.dashCooldown,s.blaze,s.draftDelay,s.banked].every(count) && s.dashTicks<=dashTime &&
    s.dashCooldown<=dashRecharge && s.blaze<=blazeTime && s.draftDelay<=draftPause && s.banked<=6 &&
    finite(s.dirX) && finite(s.dirY) && Math.abs(Math.hypot(s.dirX,s.dirY)-1)<1e-6 &&
    s.relics.length<=2 && s.relics.every(id=>relicIds.includes(id)) && new Set(s.relics).size===s.relics.length &&
    typeof s.stats?.revived==='boolean' &&
    [s.stats.run,s.stats.streak,s.stats.best,s.stats.wolves,s.stats.knights,s.stats.blocks,s.stats.gems].every(count) &&
    [s.seed,s.random,s.tick,s.level,s.hints,s.hits,s.xp,s.points,s.kills,s.serial,s.guard,s.shield].every(count) &&
    s.level>0 && s.hp>0 && s.hp<=s.maxHp && s.maxHp<=175 && !s.won &&
    [s.next,s.bolt,s.nova,s.second,s.chain].every(finite) &&
    skills.every(id=>count(s.skills?.[id]) && s.skills[id]<=3) && s.skills.bolt>0 &&
    Array.isArray(s.offer) && [0,3].includes(s.offer.length) && new Set(s.offer).size===s.offer.length &&
    s.offer.every(id=>skills.includes(id) && s.skills[id]<3 || ['heal','vacuum','storm'].includes(id)) &&
    [s.enemies,s.gems,s.items,s.hazards,s.bolts].every(list=>Array.isArray(list) && list.every(point)) &&
    s.enemies.length<=enemyLimit && s.gems.length<=gemLimit &&
    s.enemies.every(e=>Object.hasOwn(speed,e.kind) && e.hp>0 && e.hp<=e.max && finite(e.cast)) &&
    s.boss===s.enemies.some(e=>e.kind==='boss') &&
    s.bolts.every(b=>Array.isArray(b.hit) && finite(b.dx) && finite(b.dy) && b.life>0) &&
    s.hazards.every(h=>h.life>0 && (h.kind==='mark' ? h.r>0 : finite(h.dx) && finite(h.dy)));
}
