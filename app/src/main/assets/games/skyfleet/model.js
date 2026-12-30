import {sizeRange} from '../../shared/campaign.js';
import {seededRandom} from '../../random.js';

export const baseSeed=0xb10e5c7, generator=6;
export const range=sizeRange([8,10,12,14,16,18,20,22,24],20);
export const maxArchers=96, maxRank=4, castTime=105, standardTicks=6;
export const shooters=s=>Math.min(s.archers,48);
export const perks=['power','speed','pierce'];
const supplies=['recruit','fire','shield','double','horn'];
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const progress=s=>[s.passed,s.size];
export const cost=s=>s.archers ? Math.max(1,3-s.hits) : 0;
export const limit=()=>3;
export const lost=s=>!s.archers;
export const score=s=>s.passed===s.size ? cost(s) : 0;
export const fighting=s=>s.passed===s.size-1;
export const weaponBarrel=g=>perks.includes(g.kind);
// Earlier saves have a single destructible recruit barrel instead of a column.
export const standards=g=>g.kind==='recruit' && Array.isArray(g.groups);
export const barrel=g=>!standards(g) && (weaponBarrel(g) || supplies.includes(g.kind));
export const lane=x=>x<.225 ? -1 : x>.775 ? 1 : 0;
export const weaponAim=(g,x)=>lane(x)===lane(g.x);
export const volleyTicks=rank=>28-rank*3;
export function interval(s){
  const tempo=s.armament==='speed' ? .72 : s.armament==='power' ? 1.15 : 1;
  return Math.round(volleyTicks(s.weapon.speed)*tempo/(s.double ? 2 : 1));
}
export const aimRadius=d=>.13+.068*clamp(d,0,1);
export const bossDepth=s=>s.boss.d;
export const reach=.098;
export const warningProgress=s=>s.boss.attack>0 ? 1-s.boss.attack/s.boss.windup : 0;
const sight=1.03;
const rangeEnd=.87;
const difficulty=s=>Math.min(1,(s.level-1)/83);
const guards=()=>[.42,.58].map(x=>({x,d:.36,hp:6,max:6,hit:-100}));

// Fill a hexagonal grid from the inside out. A recruit takes a free place
// on the rim, so the rest of the legion doesn't reshuffle at each pickup.
const places=[];
for(let row=-6;row<=6;row++){
  for(let col=-6;col<=6;col++){
    const x=col+Math.abs(row%2)*.5;
    places.push({x,row,radius:x*x+row*row*.92});
  }
}
places.sort((a,b)=>a.radius-b.radius || a.row-b.row || a.x-b.x);
const layouts=[];
export const rowDepth=.009;
export function ranks(s){
  const count=s.archers;
  let layout=layouts[count];
  if(!layout){
    const slots=places.slice(0,count).map(({x,row},id)=>({x,row,id}));
    const order=slots.slice().sort((a,b)=>a.row-b.row || a.x-b.x);
    const first=order[0].row;
    for(const p of order) p.row-=first;
    const gap=.043,half=gap*Math.max(...slots.map(p=>Math.abs(p.x)));
    layout=layouts[count]={slots,order,gap,half,rows:order.at(-1).row+1};
  }
  const edge=layout.half+.037;
  const center=clamp(s.x,edge,1-edge);
  const rear=clamp(s.trail??s.x,edge,1-edge);
  return {...layout,center,drift:(rear-center)/Math.max(1,layout.rows-1)};
}
export const archerX=(r,p)=>r.center+p.x*r.gap+p.row*r.drift;

export function waveStats(s){
  const t=difficulty(s),i=s.passed;
  return {
    count:96+Math.floor(8*t+i*(2.55+.75*t)),
    speed:i ? .00237+.00031*t+.000023*i : .00165+.0001*t,
    duration:Math.round(320-32*t-2.5*i),
    shields:3+Math.floor(3*t+1.06*i),
    mages:1+Math.floor(t*2+i*.56)
  };
}
function unit(s,x,d,kind,hp,caster=false){
  const u={id:++s.serial,x,d,kind,hp,max:hp,wind:0};
  if(caster) u.cast=0;
  s.units.push(u);
}
const farFirst=(a,b)=>b.d-a.d;

function stock(s,random){
  const i=s.passed;
  const pair=perks.filter(key=>s.weapon[key]<maxRank);
  const pick=prefer=>{
    const index=pair.includes(prefer) ? pair.indexOf(prefer) : random(pair.length);
    return pair.splice(index,1)[0];
  };
  let left,right;
  if(!i){
    left='recruit';right='fire';
  }else if(i%2 && pair.length){
    left=pick(i===1 ? 'power' : i===3 ? 'pierce' : null);
    right=pair.length ? pick(i===1 ? 'speed' : null) : 'shield';
  }else{
    left=i!==s.size-2 && i%4===0 && s.archers>=68 ? 'horn' : 'recruit';
    right=i===s.size-2 ? 'shield' : ['double','shield','fire','horn'][(i/2-1)&3];
    if(right===left) right='double';
    if(random(2)) [left,right]=[right,left];
  }
  s.gifts=[left,right].map((kind,k)=>{
    const gift={kind,x:k ? .895 : .105,life:s.duration,ttl:s.duration,taken:false};
    if(kind==='recruit'){
      const groups=Array(i ? 12+random(7) : 27).fill(1);
      return {...gift,d:.14,groups,hold:0};
    }
    // Barrels count actual hits, irrespective of weapon damage or reserves.
    const volleys=perks.includes(kind) ? 2.18+.85*difficulty(s)+.049*i : 1.83+.58*difficulty(s);
    const hp=Math.ceil(shooters(s)*volleys);
    return {...gift,d:.62,hp,max:hp,value:0};
  });
}

function deploy(s){
  const i=s.passed,random=seededRandom((s.seed+Math.imul(i,0x9e3779b9))>>>0);
  const {count,speed,shields,mages,duration}=waveStats(s);
  s.speed=speed;
  s.duration=duration+(i===s.size-2 ? Math.round(30*difficulty(s)) : 0);
  s.waveAge=0;
  if(fighting(s)){
    s.gifts=[];
    return;
  }
  stock(s,random);
  // Feed rows in from the horizon. The next cohort starts on the clock
  // even if some of the previous ranks are already fighting in melee.
  const cols=i ? 6+random(2) : 6,rows=Math.ceil(count/cols);
  // Twelve ranks are already on the bridge at the start. Their slower
  // approach gives the lone archer time to move to the standards.
  const front=i ? .97 : .5;
  const startRows=i ? 1 : 12,gap=.046;
  const spacing=(.96+duration*speed-front-gap*(startRows-1))/(rows-startRows+1);
  const mark=shields+mages,t=difficulty(s);
  const health=1+Math.floor(i*(2+.7*t));
  const armor=4+Math.floor(i*(2.8+.7*t)+t*2);
  for(let j=0;j<count;j++){
    const row=Math.floor(j/cols),slot=j%cols;
    const n=Math.min(cols,count-row*cols);
    const offset=(slot-(n-1)/2+random(19)/100-.09)/cols;
    const x=.5+offset*(i ? .39 : .31);
    const d=front+Math.min(row,startRows-1)*gap+Math.max(0,row-startRows+1)*spacing+random(19)/1000;
    const k=Math.floor(j*mark/count);
    const special=j===Math.ceil(k*count/mark);
    const kind=special ? (k<shields ? 1 : 2) : 0;
    const hp=kind===1 ? armor : kind===2 ? 2*health+2 : health;
    unit(s,x,d,kind,hp,kind===2 && i>=2 && k-shields<=Math.floor(i/6));
  }
  s.units.sort(farFirst);
}

export function create(size,seed,level=1+6*(size-8)){
  const hp=1560+29*level+109*(size-8);
  const s={size,seed,level,generator,tick:0,passed:0,serial:0,x:.5,target:.5,moves:0,
    archers:1,guards:guards(),hits:0,points:0,kills:0,shield:false,fire:0,double:0,melee:0,
    units:[],arrows:[],cooldown:1,weapon:{power:0,speed:0,pierce:0},armament:'bow',
    boss:{hp,max:hp,age:0,x:.5,d:sight,attack:0,windup:36,turn:0,stage:1}};
  deploy(s);
  return s;
}

export function recordBoard(run){
  return create(run.size,run.seed,Math.min(84,15+run.streak*6+(run.seed%8)));
}

export function migrate(campaign){
  function fresh(b){
    if(!b || !range.allows(b.size) || !Number.isInteger(b.seed) || b.passed>=b.size) return b;
    if((b.generator===1 || b.generator===2) && (b.ships ?? b.archers)) return create(b.size,b.seed,b.level);
    if(b.generator===5 && b.archers){
      // Keep the remaining number of recruits and partial progress. Legacy
      // barrels, arrows already in flight and all other rewards are intact.
      if(Array.isArray(b.gifts)) for(const g of b.gifts){
        if(!g || !standards(g) || g.groups.length>7 ||
           !g.groups.every(n=>Number.isInteger(n) && n>=1 && n<=6)) continue;
        g.groups=Array(g.groups.reduce((sum,n)=>sum+n,0)).fill(1);
        g.hold=Math.floor(g.hold*standardTicks/11);
      }
      b.guards=b.passed ? [] : guards();
      b.generator=generator;
      return b;
    }
    if((b.generator!==3 && b.generator!==4) || !b.archers) return b;
    // Keep the campaign, current wave, living enemies, wounds and upgrades.
    // Project the old full-width battlefield onto the new central road.
    const s=create(b.size,b.seed,b.level);
    for(const key of ['tick','passed','moves','archers','hits','points','kills','shield','fire','double','weapon']){
      if(b[key]!=null) s[key]=b[key];
    }
    s.armament=perks.reduce((best,k)=>s.weapon[k]>(s.weapon[best]??0) ? k : best,'bow');
    const center=x=>.32+.36*x;
    s.x=center(b.x);s.target=center(b.target);
    s.units=[];
    deploy(s);
    if(!b.upgrade && Array.isArray(b.units)){
      s.units=b.units.map(u=>({...u,x:center(u.x)}));
      s.serial=b.serial;
      s.melee=b.melee;
      s.waveAge=clamp(b.waveAge,0,s.duration-1);
      if(!fighting(s) && Array.isArray(b.gifts)){
        s.gifts=b.gifts.filter(g=>!g.taken && (barrel(g)||g.kind==='multiply'||g.kind==='charge')).map(g=>{
          const kind=barrel(g) ? g.kind : 'recruit';
          const ttl=Math.min(g.ttl??s.duration,s.duration-s.waveAge);
          const hp=g.hp??Math.ceil(s.archers*1.4);
          return {kind,ttl,life:s.duration,hp,max:g.max??hp,x:g.x<.5 ? .105 : .895,
            d:.14+.48*ttl/s.duration,taken:false,value:kind==='recruit' ? g.value||12 : 0};
        });
      }
    }
    if(fighting(s) && b.boss?.max){
      const ratio=clamp(b.boss.hp/b.boss.max,0,1);
      s.boss.hp=Math.max(1,Math.round(s.boss.max*ratio));
      s.boss.stage=ratio<=.5 ? 2 : 1;
      if(!b.upgrade) s.boss.d=Math.max(.55,.86-b.boss.age/225);
    }
    return s;
  }
  for(const key of Object.keys(campaign.boards)) campaign.boards[key]=fresh(campaign.boards[key]);
  if(campaign.free) campaign.free=fresh(campaign.free);
  if(campaign.recordRun?.board) campaign.recordRun.board=fresh(campaign.recordRun.board);
}

export function steer(s,x){
  if(lost(s) || s.passed===s.size || !Number.isFinite(x)) return;
  x=clamp(x,.025,.975);
  // The opening touch should not fire a free volley down the middle
  // while archers are moving to the chosen barrel.
  if(!s.moves) s.cooldown=Math.max(s.cooldown,Math.ceil(Math.abs(x-s.x)/.026));
  if(s.target!==x || !s.moves) s.moves++;
  s.target=x;
}

export function hint(s){
  const nearest=s.units.at(-1);
  if(nearest && nearest.d<.23) return clamp(nearest.x,.34,.66);
  if(fighting(s)) return s.boss.x;
  let best;
  for(const g of s.gifts){
    if(g.taken || g.ttl<(standards(g) ? standardTicks-g.hold : 30)) continue;
    if(weaponBarrel(g)){
      if(!best || !weaponBarrel(best) || s.weapon[g.kind]<s.weapon[best.kind]) best=g;
    }else if(!best && (g.kind==='recruit' && s.archers<maxArchers || g.kind==='fire' || g.kind==='double' || (g.kind==='shield' && !s.shield))) best=g;
  }
  return best?.x ?? .5;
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
  if(weaponBarrel(g)){
    for(const other of s.gifts) if(weaponBarrel(other)) other.taken=true;
    s.armament=g.kind;
    const rank=++s.weapon[g.kind];
    s.points+=150;
    effects.push({kind:g.kind,x:g.x,d:g.d,rank});
    return;
  }
  const old=s.archers;
  const rally=old===maxArchers && g.kind==='recruit';
  if(rally) s.double=Math.max(s.double,180);
  else if(g.kind==='fire' || g.kind==='double') s[g.kind]=360;
  else if(g.kind==='shield'){
    s.shield=true;
    s.guards=guards();
  }
  else if(g.kind==='horn'){
    for(const u of s.units){
      if(u.d>sight) continue;
      u.d+=.21;u.wind=0;
      if(u.cast>0) u.cast=0;
    }
    s.units.sort(farFirst);
    s.melee=0;
  }else if(standards(g)){
    s.archers=Math.min(maxArchers,old+g.groups.shift());
    g.taken=!g.groups.length;
  }else s.archers=Math.min(maxArchers,old+g.value);
  s.points+=(g.taken ? 100 : 0)+20*(s.archers-old);
  effects.push({kind:rally ? 'double' : g.kind==='recruit' ? 'join' : g.kind,
    x:g.x,d:g.d,value:s.archers-old,standard:standards(g)});
}
function collect(s,effects){
  for(const g of s.gifts){
    if(g.taken) continue;
    g.ttl--;
    if(standards(g)){
      // The line only advances while occupied. Keep partial progress on exit.
      if(weaponAim(g,s.x) && ++g.hold===standardTicks){
        g.hold=0;
        pickup(s,g,effects);
      }
    }else g.d=.14+.48*g.ttl/g.life;
    if(!g.ttl && !g.taken){
      g.taken=true;
      effects.push({kind:'miss',x:g.x,d:g.d});
    }
  }
}

// Enemies that reach the front close laterally and wind up attacks. They
// remain hittable, chase a displaced formation and strike until defeated.
function march(s,effects){
  const {center,half}=ranks(s);
  let engaged=0;
  let front=false;
  const count=s.units.length;
  for(let i=0;i<count;i++){
    const u=s.units[i];
    if(u.cast===0 && u.d<=.58) u.cast=castTime;
    else if(u.cast>0 && !--u.cast){
      u.cast=-1;
      const d=Math.max(.32,u.d-.075);
      const x=clamp(u.x,.405,.595);
      for(let n=-1;n<=1;n++) unit(s,x+n*.085,d+Math.abs(n)*.035,0,1+Math.floor(s.passed*.9));
      effects.push({kind:'summon',x,d});
    }
    // Each shield holds just one narrow stretch of road. Enemies already
    // through it keep marching, even if a fresh pair of guards arrives.
    const guard=s.guards[u.x<.5 ? 0 : 1];
    if(guard?.hp && Math.abs(u.x-guard.x)<=.07 && u.d>=guard.d && u.d<=guard.d+.035){
      front=true;
      if(s.tick-guard.hit>=30){
        guard.hit=s.tick;
        guard.hp--;
        effects.push({kind:'guard',x:guard.x,d:guard.d,value:guard.hp});
        guard.d-=.028;
      }
      continue;
    }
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
  if(front || s.units.length>count) s.units.sort(farFirst);
  s.melee=engaged;
}

const onFlank=(flank,x)=>(x-.5)*flank>0;
function shoot(s){
  // Commit at release. Barrels claim the volley, standards leave the
  // archers free to engage enemies on the near half of the bridge.
  const track=lane(s.x);
  const gift=track && s.gifts.find(g=>!g.taken && lane(g.x)===track);
  if(track && !gift){
    s.cooldown=1;
    return;
  }
  const flank=gift && standards(gift) ? track : 0;
  const side=flank ? 0 : track;
  const crate=side && gift;
  const formation=ranks(s),targets=[],weapon=s.armament;
  const power=(1+s.weapon.power)*(s.fire ? 3 : 1);
  if(!side){
    for(let i=s.units.length-1;i>=0;i--){
      const u=s.units[i];
      if(u.d>rangeEnd) break;
      if(flank ? onFlank(flank,u.x) : Math.abs(s.x-u.x)<=aimRadius(u.d)){
        targets.push({x:u.x,d:u.d,hp:u.hp,shield:u.kind===1,casting:u.cast>0});
      }
    }
    if(fighting(s) && Math.abs(s.x-s.boss.x)<=.24){
      targets.push({x:s.boss.x,d:s.boss.d,hp:s.boss.hp});
    }
  }
  // Large squads alternate bowmen, drawing from the whole formation.
  // A heavy bolt is loaded by a team. Each active bow hits a crate once.
  const crew=side ? 1 : weapon==='power' ? 3 : weapon==='pierce' ? 2 : 1;
  const team=shooters(s);
  for(let i=0;i<team;i+=crew){
    const slot=formation.slots[Math.floor((i+(s.volley ? .5 : 0))*s.archers/team)];
    const x=archerX(formation,slot),origin=slot.row ? -slot.row*rowDepth : 0;
    // Every third bolt in the repeater's burst has a reinforced tip.
    const bonus=weapon==='speed' && i%3===0 ? (s.fire ? 3 : 1) : 0;
    const damage=power*Math.min(crew,team-i)+bonus;
    let best=crate,weight=Infinity;
    for(const target of targets){
      if(target.hp<=0) continue;
      const value=target.d+Math.abs(target.x-x)*.38-(target.casting ? .11 : 0);
      if(value<weight){best=target;weight=value;}
    }
    const dx=(best?.x ?? clamp(s.x+((i+.5)/team-.5)*.18,.01,.99))-x;
    const d=(best?.d ?? .82)-origin;
    const speed=(side ? .044 : weapon==='power' ? .032 : weapon==='pierce' ? .052 : .041)/Math.hypot(dx,d);
    if(best && !side) best.hp-=best.shield && s.fire ? damage/3 : damage;
    const delay=weapon==='speed' && !side ? (i%2)*Math.min(6,Math.floor(interval(s)/2)) : (i*17)%4;
    s.arrows.push({x,d:origin,dx:dx*speed,dd:d*speed,delay,fire:!!s.fire,
      power:damage,pierce:s.weapon.pierce+(weapon==='pierce' ? 2 : 0),seen:[],ttl:48,
      armament:weapon,side,flank,wave:s.passed});
  }
  s.volley=!s.volley;
  s.cooldown=interval(s);
  return true;
}

// Sweep the actual tip segment, including lateral motion. A fast diagonal
// can cross a whole hitbox between two ticks, particularly in melee.
function touches(a,x,d,r){
  const dx=x-a.x,dd=d-a.d;
  const along=clamp((dx*a.dx+dd*a.dd)/(a.dx*a.dx+a.dd*a.dd),0,1);
  return (dx-a.dx*along)**2+(dd-a.dd*along)**2<=r*r;
}
function wound(s,i,damage,fire,effects){
  const u=s.units[i];
  u.hp-=u.kind===1 && fire ? Math.ceil(damage/3) : damage;
  if(u.hp<=0){
    s.units.splice(i,1);
    if(u.wind) s.melee--;
    s.kills++;
    s.points+=u.kind ? 20 : 5;
    effects.push({kind:'fall',x:u.x,d:u.d,unit:u.kind,fire});
  }else if(u.hp%2===0) effects.push({kind:'spark',x:u.x,d:u.d});
}
function strike(s,a,effects){
  if(a.side){
    if(s.passed!==a.wave) return false;
    for(const g of s.gifts){
      if(g.taken || standards(g) || lane(g.x)!==a.side || !touches(a,g.x,g.d,.067)) continue;
      if(!--g.hp) pickup(s,g,effects);
      else if(g.hp%6===0) effects.push({kind:'spark',x:g.x,d:g.d});
      return true;
    }
    return false;
  }
  for(let i=s.units.length-1;i>=0;i--){
    const u=s.units[i];
    if(u.d>a.d+a.dd+.04 || u.d>rangeEnd) break;
    if(u.d<a.d-.04 || (a.flank && !onFlank(a.flank,u.x)) || a.seen.includes(u.id) ||
       !touches(a,u.x,u.d,u.kind ? .036 : .029)) continue;
    wound(s,i,a.power,a.fire,effects);
    if(a.armament==='power'){
      const radius=.1+.018*a.pierce;
      effects.push({kind:'blast',x:u.x,d:u.d,radius});
      for(let j=s.units.length-1;j>=0;j--){
        const v=s.units[j];
        if(v.d>u.d+radius || v.d>sight) break;
        if(v!==u && (!a.flank || onFlank(a.flank,v.x)) && (v.x-u.x)**2+(v.d-u.d)**2<radius*radius){
          wound(s,j,Math.ceil(a.power*.35),a.fire,effects);
        }
      }
      return true;
    }
    if(!a.pierce || (u.kind===1 && u.hp>0 && a.armament!=='pierce')) return true;
    a.pierce--;a.seen.push(u.id);
  }
  if(!a.flank && fighting(s)){
    const b=s.boss;
    if(b.d>rangeEnd || !touches(a,b.x,b.d,.111)) return false;
    // Bronze armour sheds most of the fire. The Scorpion's packed
    // charge deals its splash damage to the giant on a direct hit.
    const shot=a.fire ? a.power/3 : a.power;
    const impact=a.armament==='power' ? Math.round(shot*1.7) : a.armament==='pierce' ? Math.ceil(shot*1.24) : shot;
    b.hp=Math.max(0,b.hp-impact-a.pierce);
    s.points++;
    if(!b.hp){
      s.points+=500+s.archers*50;
      s.passed=s.size;
      effects.push({kind:'burst',x:b.x,d:b.d});
    }else if(b.stage===1 && b.hp*2<=b.max){
      b.stage=2;
      effects.push({kind:'rage',x:b.x,d:b.d});
    }else if(b.hp%9===0) effects.push({kind:'spark',x:a.x,d:b.d});
    return true;
  }
  return false;
}

function attack(s,effects){
  const b=s.boss;
  b.age++;
  if(b.d>reach){
    b.d=Math.max(reach,b.d-(.00313+.00039*difficulty(s))*(b.stage===2 ? 1.25 : 1));
    return;
  }
  const {center}=ranks(s);
  b.x+=clamp(center-b.x,-.01,.01);
  if(b.attack<0){b.attack++;return;}
  if(!b.attack){
    b.windup=b.attack=b.stage===1 ? 39 : 29;
  }else if(!--b.attack){
    hit(s,effects,b.stage===1 ? 4 : 6,b.x);
    effects.push({kind:'strike',x:b.x,d:b.d});
    b.turn++;
    b.attack=b.stage===1 ? -48 : -35;
  }
}

export function step(s,effects){
  if(!s.moves || lost(s) || s.passed===s.size) return;
  s.tick++;s.waveAge++;
  s.trail=(s.trail??s.x)*.82+s.x*.18;
  s.x+=clamp(s.target-s.x,-.026,.026);
  if(s.fire) s.fire--;
  if(s.double) s.double--;
  if(fighting(s)) attack(s,effects);
  if(s.gifts.length) collect(s,effects);
  if(!s.archers) return;
  march(s,effects);
  if(!s.archers) return;
  if(s.cooldown) s.cooldown--;
  if(!s.cooldown && shoot(s)) effects.push({kind:'volley'});
  let count=0;
  for(const a of s.arrows){
    if(a.delay>0){a.delay--;s.arrows[count++]=a;continue;}
    if(!strike(s,a,effects)){
      a.x+=a.dx;a.d+=a.dd;
      if(--a.ttl && a.x>-.025 && a.x<1.025 && a.d<rangeEnd) s.arrows[count++]=a;
    }
    if(s.passed===s.size) break;
  }
  s.arrows.length=count;
  if(s.passed<s.size-1 && (s.waveAge>=s.duration || !s.units.length)){
    s.passed++;
    deploy(s);
    effects.push({kind:'arrival'});
  }
}

export function canResume(s){
  const int=(n,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n) && n>=min && n<=max;
  const position=x=>Number.isFinite(x) && x>=0 && x<=1;
  const list=(arr,max,valid)=>Array.isArray(arr) && arr.length<=max && arr.every(valid);
  const armed=id=>id==='bow' || perks.includes(id);
  const gift=g=>g && position(g.x) && lane(g.x)!==0 && position(g.d) && typeof g.taken==='boolean' &&
    int(g.life,1,s.duration) && int(g.ttl,g.taken ? 0 : 1,g.life) &&
    (standards(g) ? int(g.hold,0,standardTicks-1) && (g.taken || g.groups.length>0) &&
      list(g.groups,27,n=>n===1) :
      barrel(g) && int(g.value,0,18) && int(g.max,1) && int(g.hp,g.taken ? 0 : 1,g.max) &&
      (g.taken || !weaponBarrel(g) || s.weapon[g.kind]<maxRank));
  const b=s.boss;
  return int(s.seed,0,0xffffffff) && int(s.level,1,100) && int(s.waveAge) && int(s.serial) &&
    int(s.passed,0,s.size-1) && int(s.archers,1,maxArchers) && int(s.tick) && int(s.melee) &&
    int(s.duration,1,320) && int(s.points) && int(s.kills) && int(s.moves) && int(s.hits) &&
    position(s.x) && position(s.target) && typeof s.shield==='boolean' &&
    list(s.guards,2,g=>g && position(g.x) && position(g.d) && g.max===6 &&
      int(g.hp,0,g.max) && int(g.hit,-100,s.tick)) &&
    (s.trail===undefined || position(s.trail)) && (s.volley===undefined || typeof s.volley==='boolean') &&
    int(s.fire,0,480) && int(s.double,0,480) && int(s.cooldown,0,33) &&
    armed(s.armament) && perks.every(key=>int(s.weapon?.[key],0,maxRank)) &&
    s.speed>0 && s.speed<.01 && list(s.gifts,2,gift) &&
    list(s.units,450,u=>u && position(u.x) && u.d>0 && u.d<3 && int(u.id,1,s.serial) &&
      int(u.kind,0,2) && int(u.max,1) && int(u.hp,1,u.max) && int(u.wind,0,110) &&
      (u.cast===undefined || (u.kind===2 && int(u.cast,-1,castTime)))) &&
    list(s.arrows,480,a=>a && a.x>-.025 && a.x<1.025 && a.d>=-.12 && a.d<sight &&
      Number.isFinite(a.dx) && a.dd>0 && Number.isFinite(a.dd) && int(a.delay,0,6) && int(a.ttl,1,48) &&
      int(a.power,1,45) && int(a.pierce,0,maxRank+2) && list(a.seen,maxRank+2,id=>int(id,1)) &&
      armed(a.armament) && int(a.side,-1,1) && int(a.wave,0,s.passed) &&
      (a.flank===undefined || (int(a.flank,-1,1) && !(a.side && a.flank)))) &&
    b && int(b.max,1) && int(b.hp,1,b.max) && int(b.age) && position(b.x) &&
    Number.isFinite(b.d) && b.d>=reach && b.d<=sight && int(b.turn) && int(b.stage,1,2) && int(b.attack,-48,39) && int(b.windup,1,39);
}
