import {sizeRange} from '../../shared/campaign.js';
import {seededRandom} from '../../random.js';

export const baseSeed=0xb10e5c7, generator=2;
export const range=sizeRange([8,10,12,14,16,18,20,22,24],20);
export const maxArchers=48, horizon=2.28, interval=25;
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const progress=s=>[s.passed,s.size];
export const cost=s=>s.archers ? Math.max(1,3-s.hits) : 0;
export const limit=()=>3;
export const lost=s=>!s.archers;
export const score=s=>s.passed===s.size ? cost(s) : 0;
export const distance=(s,i)=>(s.until/s.gap+i)/horizon;
export const fighting=s=>s.passed===s.size-1;
export const barrel=g=>g.kind==='fire' || g.kind==='double' || g.kind==='shield';
export const danger=s=>Math.min(1,(s.level-1)/83);
const sight=1.04;
const portalRadius=.155;

// World X is continuous across the bridge. Rows are generated on approach,
// so a long campaign save only contains the three nearest waves.
function wave(s,i){
  const random=seededRandom((s.seed+Math.imul(i,0x9e3779b9))>>>0);
  const opening=i===0;
  const left=opening ? .18 : .13+random(19)*.01;
  const right=opening ? .83 : .7+random(18)*.01;
  const swap=i===1 || (!opening && !!random(2));
  const refuge=swap ? right : left;
  // The second wave starts beside the level readout on a narrow phone.
  const other=i===1 ? .31 : swap ? left : right;
  const gifts=[],units=[];
  const portal=(x,kind,value=0)=>gifts.push({x,kind,value});
  function supply(x,kind){
    const hp=opening ? 15 : 19+random(16)+Math.floor(i*1.3);
    gifts.push({kind,x,hp,max:hp});
  }
  if(opening){
    portal(left,'recruit',12);
    supply(right,'fire');
  }else{
    const type=(i+random(3))%6;
    if(i===1 || type===1) portal(refuge,'recruit',6+random(6));
    else if(type===2) portal(refuge,'multiply');
    else if(type===3) portal(refuge,'charge',2);
    else supply(refuge,['double','shield','fire'][random(3)]);
    if(i===1) supply(other,'double');
    else if(type===4) portal(other,'loss',-6-random(5));
    else if(type===3) supply(other,'fire');
    else if(type===5) portal(other,'multiply');
  }
  // Ranks form around the item positions. A few heavy shields screen the
  // rear conjurers. Each combatant keeps its own HP, position and animation.
  const start=swap ? .04 : refuge+.16;
  const end=swap ? refuge-.16 : .96;
  const ranks=opening ? 6 : 6+random(2)+Math.floor(danger(s)*2);
  const columns=Math.round((end-start)*16);
  for(let row=0;row<ranks;row++){
    const z=-.23+row*.22/(ranks-1);
    for(let col=0;col<columns;col++){
      const x=start+(end-start)*(col+.22+random(56)/100)/columns;
      if(gifts.length>1 && Math.abs(x-other)<.115 && z>-.135) continue;
      const kind=row===0 && (col+i)%4===0 ? 1 :
        row===ranks-1 && (col+i)%5===2 ? 2 : 0;
      units.push({x,z:z-random(17)*.001,kind,hp:[1,5,3][kind]});
    }
  }
  // Far to near painter's order is also useful for resolving the nearest hit.
  units.sort((a,b)=>b.z-a.z);
  return {gifts,units,breach:false};
}

export function create(size,seed,level=1+6*(size-8)){
  const hp=740+Math.floor(level*8.2);
  const s={size,seed,level,generator,rows:[],tick:0,gap:144-Math.floor(38*danger({level})),
    until:135,passed:0,x:.5,target:.5,moves:0,archers:16,hits:0,points:0,kills:0,
    shield:false,fire:0,double:0,cooldown:0,arrows:[],
    boss:{hp,max:hp,age:0,x:.5,target:.5,attack:0,mark:0,radius:0,turn:0,stage:1,guards:[]}};
  for(let i=0;i<3;i++) s.rows.push(wave(s,i));
  shoot(s,.115);
  return s;
}

export function recordBoard(run){
  return create(run.size,run.seed,Math.min(84,15+run.streak*6+(run.seed%8)));
}

// Keep completed levels, stars and unlocked stages. Airship saves predate the
// continuous battlefield, so rebuild only unfinished maps using their seeds.
export function migrate(campaign){
  function fresh(board){
    if(board?.generator!==1 || !range.allows(board.size) || !Number.isInteger(board.seed)) return board;
    return create(board.size,board.seed,board.level);
  }
  for(const [key,board] of Object.entries(campaign.boards)) campaign.boards[key]=fresh(board);
  if(campaign.free?.generator===1 && campaign.free.ships && campaign.free.passed<campaign.free.size){
    campaign.free=fresh(campaign.free);
  }
  if(campaign.recordRun?.board) campaign.recordRun.board=fresh(campaign.recordRun.board);
}

export function steer(s,x){
  if(lost(s) || s.passed===s.size || !Number.isFinite(x)) return;
  x=clamp(x,.14,.86);
  if(s.target!==x || !s.moves) s.moves++;
  s.target=x;
}
export const bossDepth=s=>Math.max(.60,.86-s.boss.age/185);
export const threatened=(s,x)=>s.boss.attack>0 && Math.abs(s.boss.mark-x)<s.boss.radius;
export function hint(s){
  if(fighting(s)){
    const b=s.boss;
    if(!threatened(s,b.target)) return b.target;
    return b.mark<.5 ? .86 : .14;
  }
  return s.rows[0].gifts[0].x;
}

function hit(s,effects,count){
  if(s.shield){
    s.shield=false;
    effects.push({kind:'block',x:s.x});
  }else{
    const value=-Math.min(s.archers,count);
    s.archers+=value;
    s.hits++;
    effects.push({kind:'damage',x:s.x,value});
  }
}
function pickup(s,g,effects,d){
  if(g.kind==='loss') return hit(s,effects,-g.value);
  const old=s.archers;
  if(g.kind==='fire' || g.kind==='double') s[g.kind]=480;
  else if(g.kind==='shield') s.shield=true;
  else s.archers=Math.min(maxArchers,g.kind==='multiply' ? old*2 : old+g.value);
  s.points+=100+20*(s.archers-old);
  effects.push({kind:barrel(g) ? g.kind : 'join',x:g.x,d,value:s.archers-old});
}
function advanceRank(s,effects){
  const row=s.rows.shift();
  for(const g of row.gifts){
    if(!barrel(g) && Math.abs(s.x-g.x)<=portalRadius) pickup(s,g,effects,0);
  }
  s.until=s.gap;
  s.passed++;
  if(s.passed+2<s.size-1) s.rows.push(wave(s,s.passed+2));
  if(fighting(s)){
    s.arrows.length=0;
    const b=s.boss;
    b.x=b.target=s.x>.5 ? .19 : .81;
    summon(b);
    effects.push({kind:'arrival'});
  }
}

function march(s,effects){
  const row=s.rows[0],front=distance(s,0);
  for(let i=row.units.length-1;i>=0;i--){
    const u=row.units[i];
    if(front+u.z>0) break;
    if(!row.breach && Math.abs(u.x-s.x)<.14){
      hit(s,effects,4+Math.floor(5*danger(s)));
      row.breach=true;
    }else effects.push({kind:'bypass',x:u.x,unit:u.kind});
    row.units.pop();
  }
}

function shoot(s,start=0){
  const count=s.archers;
  for(let i=0;i<count;i++){
    const offset=(i+.5)/count-.5;
    const x=clamp(s.x+offset*.295,.01,.99);
    // Stagger releases across the ranks. Near the edge, the outermost
    // archers lean into the shot without standing on the parapet.
    const origin=clamp(s.x,.236,.764)+offset*.445;
    const delay=((i*47+17)%83)/780;
    s.arrows.push({x,origin,d:start-delay,fire:!!s.fire});
  }
  s.cooldown=s.double ? 12 : interval;
}

// Only test contacts within the current depth slice. Discarding a fallen
// soldier also prevents another arrow from hitting a corpse on the same tick.
function intercept(s,arrow,units,d,effects){
  for(let i=units.length-1;i>=0;i--){
    const u=units[i];
    const z=d+u.z;
    if(z>arrow.d+.016) break;
    if(z<0 || z>sight || z<arrow.d-.048 || Math.abs(arrow.x-u.x)>.04) continue;
    u.hp-=arrow.fire ? 3 : 1;
    if(u.hp<=0){
      units.splice(i,1);
      s.kills++;
      s.points+=u.kind ? 20 : 5;
      effects.push({kind:'fall',x:u.x,d:z,unit:u.kind,fire:arrow.fire});
    }else effects.push({kind:'spark',x:u.x,d:z});
    return true;
  }
  return false;
}

function strike(s,arrow,effects){
  if(fighting(s)){
    const b=s.boss,d=bossDepth(s);
    if(intercept(s,arrow,b.guards,d,effects)) return true;
    if(arrow.d<d-.035 || arrow.d>d+.035 || Math.abs(arrow.x-b.x)>.165) return false;
    b.hp=Math.max(0,b.hp-(arrow.fire ? 3 : 1));
    s.points++;
    if(!b.hp){
      s.points+=500+s.archers*50;
      s.passed=s.size;
      effects.push({kind:'burst',x:b.x,d});
    }else if(b.stage===1 && b.hp*2<=b.max){
      b.stage=2;
      summon(b);
      effects.push({kind:'rage',x:b.x,d});
    }else if(s.tick%2===0) effects.push({kind:'spark',x:arrow.x,d});
    return true;
  }
  for(let i=0;i<s.rows.length;i++){
    const row=s.rows[i],d=distance(s,i);
    if(d>arrow.d+.27 || d>sight+.25) break;
    if(intercept(s,arrow,row.units,d,effects)) return true;
    if(d>sight || Math.abs(d-arrow.d)>.028) continue;
    for(const g of row.gifts){
      if(Math.abs(g.x-arrow.x)>.095) continue;
      if(g.hp){
        g.hp=Math.max(0,g.hp-(arrow.fire ? 3 : 1));
        if(!g.hp) pickup(s,g,effects,d);
        else if(g.hp%6===0) effects.push({kind:'spark',x:arrow.x,d});
        return true;
      }
      if(g.kind==='charge' && g.value<18){
        g.value++;
        return true;
      }
    }
  }
  return false;
}

export function warningTime(s){
  return 73-Math.floor(22*danger(s))-(s.boss.stage===2 ? 8 : 0);
}
function summon(b,ranks=3){
  b.guards=[];
  for(let row=0;row<ranks;row++){
    for(let i=0;i<14;i++){
      const kind=(i+row)%5===0 ? 1 : row===0 && i%4===0 ? 2 : 0;
      b.guards.push({x:(i+.36+.28*(row%2))/14,z:-.07-row*.068,kind,hp:kind ? 4 : 1});
    }
  }
}
function attack(s,effects){
  const b=s.boss;
  b.age++;
  b.x+=clamp(b.target-b.x,-.022,.022);
  for(const u of b.guards) u.z=Math.max(-.5,u.z-.0018);
  if(b.attack>0){
    if(b.attack===1){
      if(threatened(s,s.x)) hit(s,effects,7+3*b.stage);
      effects.push({kind:'strike',x:b.mark,radius:b.radius});
      b.turn++;
      // Reserves thin out during a long duel. Even a lone survivor can
      // eventually break the screen instead of fighting endless shields.
      if(b.turn<9 && s.archers>=7) summon(b,Math.min(Math.floor(s.archers/7),3-Math.floor(b.turn/3)));
      const inset=.16+.08*(b.turn%2);
      b.target=s.x>.5 ? inset : 1-inset;
      b.attack=-Math.round(78-danger(s)*22-b.stage*6);
    }else b.attack--;
  }else if(b.age>49 && ++b.attack>=0){
    b.mark=s.x;
    b.radius=b.stage===1 ? .17 : .245;
    b.attack=warningTime(s);
    effects.push({kind:'warning'});
  }
}

export function step(s,effects){
  if(!s.moves || lost(s) || s.passed===s.size) return;
  s.tick++;
  s.x+=clamp(s.target-s.x,-.032,.032);
  if(s.fire) s.fire--;
  if(s.double) s.double--;
  if(fighting(s)) attack(s,effects);
  else{
    s.until--;
    march(s,effects);
    if(!s.until && s.archers) advanceRank(s,effects);
  }
  if(!s.archers) return;
  if(--s.cooldown<=0) shoot(s);
  let count=0;
  for(const arrow of s.arrows){
    arrow.d+=.032;
    if(arrow.d<sight && !strike(s,arrow,effects)) s.arrows[count++]=arrow;
    if(s.passed===s.size) break;
  }
  s.arrows.length=count;
}

export function canResume(s){
  const int=(n,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n) && n>=min && n<=max;
  const position=x=>Number.isFinite(x) && x>=0 && x<=1;
  const list=(arr,max,valid)=>Array.isArray(arr) && arr.length<=max && arr.every(valid);
  const units=arr=>list(arr,160,u=>u && position(u.x) && position(-u.z) && int(u.kind,0,2) && int(u.hp,1,5));
  const gift=g=>g && position(g.x) && (barrel(g) ? int(g.max,1) && int(g.hp,0,g.max)
    : ['recruit','multiply','charge','loss'].includes(g.kind) && int(g.value,-10,18));
  const b=s.boss;
  return int(s.seed,0,0xffffffff) && int(s.level,1,100) && int(s.until,1,144) &&
    int(s.gap,106,144) && int(s.passed,0,s.size-1) && int(s.archers,1,maxArchers) &&
    int(s.tick) && int(s.points) && int(s.kills) && int(s.moves) && int(s.hits) && position(s.x) &&
    position(s.target) && typeof s.shield==='boolean' && int(s.fire,0,480) && int(s.double,0,480) &&
    int(s.cooldown,0,interval) && list(s.rows,3,r=>r && units(r.units) && list(r.gifts,2,gift) && r.gifts.length) &&
    s.rows.length===Math.min(3,s.size-1-s.passed) &&
    list(s.arrows,160,a=>a && position(a.x) && position(a.origin) && Number.isFinite(a.d) && a.d>=-.11 && a.d<sight) &&
    b && int(b.max,1) && int(b.hp,1,b.max) && int(b.age) && position(b.x) && position(b.mark) &&
    position(b.radius) && position(b.target) && int(b.turn) && int(b.stage,1,2) && units(b.guards) && int(b.attack,-78,73);
}
