import {sizeRange} from '../../shared/campaign.js';
import {seededRandom} from '../../random.js';

export const baseSeed=0xb10e5c7, generator=3;
export const range=sizeRange([8,10,12,14,16,18,20,22,24],20);
export const maxArchers=48, maxRank=4, holdTime=108;
export const perks=['power','speed','pierce'];
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const progress=s=>[s.passed,s.size];
export const cost=s=>s.archers ? Math.max(1,3-s.hits) : 0;
export const limit=()=>3;
export const lost=s=>!s.archers;
export const score=s=>s.passed===s.size ? cost(s) : 0;
export const fighting=s=>s.passed===s.size-1 && !s.upgrade;
export const barrel=g=>g.kind==='fire' || g.kind==='double' || g.kind==='shield';
export const volleyTicks=rank=>28-rank*4;
export const interval=s=>volleyTicks(s.weapon.speed)/(s.double ? 2 : 1);
export const aimRadius=d=>.115+.095*clamp(d,0,1);
export const bossDepth=s=>Math.max(.55,.86-s.boss.age/225);
export const guarded=s=>s.boss.stage===2 && !s.boss.turn;
export const threatened=(s,x)=>s.boss.attack>0 && Math.abs(s.boss.mark-x)<s.boss.radius;
const sight=1.03;
const difficulty=s=>Math.min(1,(s.level-1)/83);

// The same formation positions drive drawing, arrow origins and melee range.
// Even at the parapets the outermost archer stays inside the bridge.
export function ranks(s){
  const cols=Math.min(9,Math.ceil(Math.sqrt(s.archers*1.8)));
  const gap=.069;
  const half=Math.max(0,(cols-1)*gap/2);
  const center=clamp(s.x,half+.027,1-half-.027);
  return {cols,gap,center,half};
}

export function waveStats(s){
  const tier=difficulty(s),i=s.passed;
  return {
    count:30+Math.floor(tier*15)+Math.floor(i*(3.65+2.25*tier)),
    speed:.00156+.00024*tier+.000017*i,
    shields:2+Math.floor(i*1.13+tier*3),
    mages:1+Math.floor(i*.72+tier*2)
  };
}
function unit(s,x,d,kind,hp){
  s.units.push({id:++s.serial,x,d,kind,hp,max:hp,wind:0});
}
const farFirst=(a,b)=>b.d-a.d;
function summon(s){
  const b=s.boss;
  const rows=b.stage===2 ? 3 : 2;
  for(let i=0;i<rows*10;i++){
    const x=.05+i%10*.10;
    const kind=i%5===0 ? 1 : i%7===0 ? 2 : 0;
    const armor=Math.floor(difficulty(s)*5);
    unit(s,x,.43+.075*Math.floor(i/10),kind,(kind ? 6+b.stage*2 : 2+b.stage)+armor);
  }
  s.units.sort(farFirst);
}
function deploy(s){
  s.waveAge=0;
  s.clear=0;
  s.melee=0;
  s.units=[];
  s.gifts=[];
  s.arrows=[];
  s.cooldown=1;
  if(fighting(s)){
    const b=s.boss;
    b.x=b.target=s.x>.5 ? .2 : .8;
    // Thin formations can still finish a long defence with careful dodges.
    b.hp=b.max=Math.max(1,Math.round(b.max*Math.min(1,(s.archers+3)/35)));
    summon(s);
    return;
  }
  const random=seededRandom((s.seed+Math.imul(s.passed,0x9e3779b9))>>>0);
  const i=s.passed;
  const {count,speed,shields,mages}=waveStats(s);
  s.speed=speed;
  const right=i===0 ? false : !!random(2);
  const x=right ? .82 : .18;
  const supply=(x,kind)=>{
    const hp=i===0 ? 15 : 20+2*i+random(9);
    s.gifts.push({x,d:.265,kind,hp,max:hp});
  };
  const banner=(x,kind,value=0)=>s.gifts.push({x,d:.26,kind,value,hold:0});
  if(!i) banner(x,'recruit',12);
  else if(i%5===2) banner(x,'multiply');
  else if(i%4===3) banner(x,'charge',2);
  else banner(x,'recruit',5+random(6));
  if(i && i%4===0) banner(1-x,'loss',-6-random(4));
  else supply(1-x,['fire','double','shield'][i%3]);

  // Build staggered platoons with exact counts. The rear ranks enter from
  // above the screen. No next wave exists until every attacker is gone.
  const pattern=i ? random(3) : 0;
  const cols=pattern===0 ? 10 : pattern===1 ? 12 : 14;
  const width=pattern===0 ? .75 : .94;
  const mark=shields+mages;
  for(let j=0;j<count;j++){
    const row=Math.floor(j/cols),slot=j%cols;
    const n=Math.min(cols,count-row*cols);
    const offset=(slot-(n-1)/2+random(37)/100-.18)/cols;
    const px=.5+offset*width+(pattern===1 ? Math.sign(offset)*.035 : 0);
    const d=(i===0 ? .48 : .61-.014*i)+row*.072+random(22)/1000+
      (pattern===2 ? Math.abs(offset)*.22 : pattern===1 ? (slot>=cols/2 ? .135 : 0) : 0);
    const k=Math.floor(j*mark/count);
    const special=j===Math.ceil(k*count/mark);
    const kind=special ? (k<shields ? 1 : 2) : 0;
    const hp=kind===1 ? 5+Math.floor(i*2.8) : kind===2 ? 3+Math.floor(i*1.75) : 1+Math.floor(i*.72);
    unit(s,clamp(px,.023,.977),d,kind,hp);
  }
  s.units.sort(farFirst);
}

export function create(size,seed,level=1+6*(size-8)){
  const hp=1280+Math.floor(level*26);
  const s={size,seed,level,generator,tick:0,passed:0,serial:0,x:.5,target:.5,moves:0,
    archers:16,hits:0,points:0,kills:0,shield:false,fire:0,double:0,upgrade:false,
    weapon:{power:0,speed:0,pierce:0},
    boss:{hp,max:hp,age:0,x:.5,target:.5,attack:0,mark:0,radius:0,turn:0,stage:1}};
  deploy(s);
  return s;
}

export function recordBoard(run){
  return create(run.size,run.seed,Math.min(84,15+run.streak*6+(run.seed%8)));
}

export function migrate(campaign){
  function fresh(b){
    const old=b?.generator===1 || b?.generator===2;
    if(!old || !range.allows(b.size) || !Number.isInteger(b.seed) || b.passed>=b.size ||
      !(b.ships ?? b.archers)) return b;
    return create(b.size,b.seed,b.level);
  }
  for(const [key,b] of Object.entries(campaign.boards)) campaign.boards[key]=fresh(b);
  if(campaign.free) campaign.free=fresh(campaign.free);
  if(campaign.recordRun?.board) campaign.recordRun.board=fresh(campaign.recordRun.board);
}

export function steer(s,x){
  if(lost(s) || s.upgrade || s.passed===s.size || !Number.isFinite(x)) return;
  x=clamp(x,.025,.975);
  if(s.target!==x || !s.moves) s.moves++;
  s.target=x;
}

export function choose(s,kind){
  if(!s.upgrade || !perks.includes(kind) || s.weapon[kind]>=maxRank) return false;
  s.weapon[kind]++;
  s.upgrade=false;
  deploy(s);
  return true;
}

export function hint(s){
  if(fighting(s)){
    const b=s.boss;
    if(threatened(s,b.target)) return b.mark<.5 ? .91 : .09;
    if(!s.melee) return b.target;
  }
  const nearest=s.units.at(-1);
  if(nearest && nearest.d<.29) return nearest.x;
  for(const g of s.gifts){
    if(g.taken || g.kind==='loss') continue;
    if(barrel(g) || s.archers<maxArchers) return g.x;
  }
  return nearest?.x ?? s.boss.target;
}

function hit(s,effects,count,x=s.x){
  if(s.shield){
    s.shield=false;
    effects.push({kind:'block',x});
  }else{
    const value=-Math.min(s.archers,count);
    s.archers+=value;
    s.hits++;
    effects.push({kind:'damage',x,value});
  }
}
function pickup(s,g,effects){
  g.taken=true;
  if(g.kind==='loss') return hit(s,effects,-g.value);
  const old=s.archers;
  if(g.kind==='fire' || g.kind==='double') s[g.kind]=480;
  else if(g.kind==='shield') s.shield=true;
  else s.archers=Math.min(maxArchers,g.kind==='multiply' ? old*2 : old+g.value);
  s.points+=100+20*(s.archers-old);
  effects.push({kind:barrel(g) ? g.kind : 'join',x:g.x,d:g.d,value:s.archers-old});
}
function collect(s,effects){
  for(const g of s.gifts){
    if(g.taken || barrel(g)) continue;
    if(Math.abs(s.x-g.x)<(g.kind==='loss' ? .115 : .16)) g.hold++;
    else if(g.kind==='loss') g.hold=0;
    if(g.hold>=holdTime) pickup(s,g,effects);
  }
}

// Enemies that reach the front close laterally and wind up attacks. They
// remain hittable, chase a displaced formation and strike until defeated.
function march(s,effects){
  const {center,half}=ranks(s);
  let engaged=0;
  let front=false;
  for(const u of s.units){
    const stop=.048+(u.id%4)*.011;
    if(u.d>stop){
      u.d=Math.max(stop,u.d-s.speed);
      continue;
    }
    front=true;
    const dx=clamp(u.x,center-half,center+half)-u.x;
    u.x+=clamp(dx,-.0045,.0045);
    if(Math.abs(dx)>.042){
      u.wind=0;
      continue;
    }
    engaged++;
    if(!u.wind) u.wind=16+u.id%10;
    if(!--u.wind){
      effects.push({kind:'slash',x:u.x,d:u.d});
      hit(s,effects,u.kind ? 2 : 1,u.x);
      u.wind=78+u.id%30;
      if(!s.archers) break;
    }
  }
  if(front) s.units.sort(farFirst);
  s.melee=engaged;
}

function shoot(s){
  const {center,cols,gap}=ranks(s);
  const power=(1+s.weapon.power)*(s.fire ? 3 : 1);
  const targets=[];
  for(let i=s.units.length-1;i>=0;i--){
    const u=s.units[i];
    if(u.d>sight) break;
    if(Math.abs(s.x-u.x)<=aimRadius(u.d)) targets.push({x:u.x,d:u.d,hp:u.hp});
  }
  for(const g of s.gifts){
    if(!g.taken && Math.abs(g.x-s.x)<.115 && (barrel(g) || (g.kind==='charge' && g.value<18))){
      targets.unshift({x:g.x,d:g.d,hp:g.hp ?? 18-g.value});
    }
  }
  if(fighting(s) && Math.abs(s.x-s.boss.x)<=.27){
    targets.push({x:s.boss.x,d:bossDepth(s),hp:s.boss.hp});
  }
  for(let i=0;i<s.archers;i++){
    const n=Math.min(cols,s.archers-Math.floor(i/cols)*cols);
    const x=center+(i%cols-(n-1)/2)*gap;
    const offset=(i+.5)/s.archers-.5;
    let best,weight=Infinity;
    for(const target of targets){
      if(target.hp<=0) continue;
      const value=target.d+Math.abs(target.x-x)*.47;
      if(value<weight){best=target;weight=value;}
    }
    // Allocate a volley across several enemies rather than wasting every
    // arrow on one weak target. Aim is fixed at release, including at edges.
    const dx=(best?.x ?? clamp(s.x+offset*.23,.01,.99))-x;
    const d=best?.d ?? .82;
    const speed=.038/Math.hypot(dx,d);
    if(best) best.hp-=power;
    s.arrows.push({x,d:0,dx:dx*speed,dd:d*speed,delay:(i*17)%4,fire:!!s.fire,
      power,pierce:s.weapon.pierce,seen:[],ttl:48});
  }
  s.cooldown=interval(s);
}

// Sweep the actual tip segment, including lateral motion. A fast diagonal
// can cross a whole hitbox between two ticks, particularly in melee.
function touches(a,x,d,r){
  const dx=x-a.x,dd=d-a.d;
  const along=clamp((dx*a.dx+dd*a.dd)/(a.dx*a.dx+a.dd*a.dd),0,1);
  return (dx-a.dx*along)**2+(dd-a.dd*along)**2<=r*r;
}
function strike(s,a,effects){
  for(let i=s.units.length-1;i>=0;i--){
    const u=s.units[i];
    if(u.d>a.d+a.dd+.04 || u.d>sight) break;
    if(u.d<a.d-.04 || a.seen.includes(u.id) || !touches(a,u.x,u.d,u.kind ? .036 : .029)) continue;
    u.hp-=u.kind===1 && a.fire ? a.power/3 : a.power;
    if(u.hp<=0){
      s.units.splice(i,1);
      if(u.wind) s.melee--;
      s.kills++;
      s.points+=u.kind ? 20 : 5;
      effects.push({kind:'fall',x:u.x,d:u.d,unit:u.kind,fire:a.fire});
    }else if(u.hp%2===0) effects.push({kind:'spark',x:u.x,d:u.d});
    if(!a.pierce || (u.kind===1 && u.hp>0)) return true;
    a.pierce--;
    a.seen.push(u.id);
  }
  for(const g of s.gifts){
    if(g.taken || !touches(a,g.x,g.d,.077)) continue;
    if(g.hp){
      g.hp=Math.max(0,g.hp-a.power);
      if(!g.hp) pickup(s,g,effects);
      else if(g.hp%6===0) effects.push({kind:'spark',x:g.x,d:g.d});
      return true;
    }
    if(g.kind==='charge' && g.value<18){g.value++;return true;}
  }
  if(fighting(s)){
    const b=s.boss,d=bossDepth(s);
    if(!touches(a,b.x,d,.137)) return false;
    if(guarded(s)) return true;
    b.hp=Math.max(0,b.hp-a.power);
    s.points++;
    if(!b.hp){
      s.points+=500+s.archers*50;
      s.passed=s.size;
      effects.push({kind:'burst',x:b.x,d});
    }else if(b.stage===1 && b.hp*2<=b.max){
      b.stage=2;
      summon(s);
      effects.push({kind:'rage',x:b.x,d});
    }else if(b.hp%9===0) effects.push({kind:'spark',x:a.x,d});
    return true;
  }
  return false;
}

function warningTime(s){
  return 82-Math.floor(18*difficulty(s))-(s.boss.attackStage===2 ? 8 : 0);
}
export function warningProgress(s){
  return s.boss.attack>0 ? clamp(1-s.boss.attack/warningTime(s),0,1) : 0;
}
function attack(s,effects){
  const b=s.boss;
  b.age++;
  b.x+=clamp(b.target-b.x,-.013,.013);
  if(b.attack>0){
    if(b.attack===1){
      if(threatened(s,s.x)) hit(s,effects,6+3*(b.attackStage??b.stage));
      effects.push({kind:'strike',x:b.mark,radius:b.radius});
      b.turn++;
      const inset=.16+.08*(b.turn%2);
      b.target=s.x>.5 ? inset : 1-inset;
      b.attack=-Math.round(90-difficulty(s)*19-b.stage*6);
    }else b.attack--;
  }else if(b.age>72 && ++b.attack>=0){
    // A transition at half health must not shorten a wind-up already in progress.
    b.attackStage=b.stage;
    b.mark=s.x;
    b.radius=b.stage===1 ? .17 : .245;
    b.attack=warningTime(s);
    effects.push({kind:'warning'});
  }
}

export function step(s,effects){
  if(!s.moves || s.upgrade || lost(s) || s.passed===s.size) return;
  s.tick++;
  s.waveAge++;
  s.x+=clamp(s.target-s.x,-.026,.026);
  if(s.fire) s.fire--;
  if(s.double) s.double--;
  if(fighting(s)) attack(s,effects);
  else collect(s,effects);
  if(!s.archers) return;
  march(s,effects);
  if(!s.archers) return;
  if(--s.cooldown<=0) shoot(s);
  let count=0;
  for(const a of s.arrows){
    if(a.delay>0){a.delay--;s.arrows[count++]=a;continue;}
    if(!strike(s,a,effects)){
      a.x+=a.dx;
      a.d+=a.dd;
      if(--a.ttl && a.x>-.025 && a.x<1.025 && a.d<sight) s.arrows[count++]=a;
    }
    if(s.passed===s.size) break;
  }
  s.arrows.length=count;
  if(s.passed===s.size || fighting(s) || s.units.length) return;
  if(++s.clear>=52 && s.waveAge>=275){
    s.passed++;
    s.upgrade=s.passed%2===1;
    if(!s.upgrade) deploy(s);
    effects.push({kind:'arrival'});
  }
}

export function canResume(s){
  const int=(n,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n) && n>=min && n<=max;
  const position=x=>Number.isFinite(x) && x>=0 && x<=1;
  const list=(arr,max,valid)=>Array.isArray(arr) && arr.length<=max && arr.every(valid);
  const gift=g=>g && position(g.x) && position(g.d) && (barrel(g) ? int(g.max,1) && int(g.hp,0,g.max)
    : ['recruit','multiply','charge','loss'].includes(g.kind) && int(g.value,-10,18) && int(g.hold,0,holdTime));
  const b=s.boss;
  return int(s.seed,0,0xffffffff) && int(s.level,1,100) && int(s.waveAge) && int(s.serial) && int(s.clear) &&
    int(s.passed,0,s.size-1) && int(s.archers,1,maxArchers) && int(s.tick) && int(s.melee) &&
    int(s.points) && int(s.kills) && int(s.moves) && int(s.hits) && position(s.x) && position(s.target) &&
    typeof s.shield==='boolean' && int(s.fire,0,480) && int(s.double,0,480) && int(s.cooldown,0,28) &&
    typeof s.upgrade==='boolean' && perks.every(key=>int(s.weapon?.[key],0,maxRank)) &&
    s.speed>0 && s.speed<.01 && list(s.gifts,2,gift) &&
    list(s.units,180,u=>u && position(u.x) && u.d>0 && u.d<3 && int(u.id,1,s.serial) &&
      int(u.kind,0,2) && int(u.max,1) && int(u.hp,1,u.max) && int(u.wind,0,110)) &&
    list(s.arrows,440,a=>a && a.x>-.025 && a.x<1.025 && a.d>=0 && a.d<sight &&
      Number.isFinite(a.dx) && a.dd>0 && Number.isFinite(a.dd) && int(a.delay,0,3) && int(a.ttl,1,48) &&
      int(a.power,1,15) && int(a.pierce,0,maxRank) && list(a.seen,maxRank,id=>int(id,1))) &&
    b && int(b.max,1) && int(b.hp,1,b.max) && int(b.age) && position(b.x) && position(b.mark) &&
    position(b.radius) && position(b.target) && int(b.turn) && int(b.stage,1,2) && int(b.attack,-90,82) &&
    (b.attackStage===undefined || int(b.attackStage,1,2));
}
