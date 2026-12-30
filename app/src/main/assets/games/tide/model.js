import {seededRandom} from '../../random.js';
import {sizeRange} from '../../shared/campaign.js';

export const baseSeed=0x714ebb, generator=1;
export const range=sizeRange([5,6,7,8,9,10,11,12,13,14,15]);
range.stage=n=>5+[3,7,13,20,27,35,42,51,61,72,84].findIndex(end=>n<=end);
const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
const layouts=[
  [2,1,2],[2,2,2],[2,3,2],[2,2,2,2],[2,3,2,2],[2,3,3,2],
  [3,2,3,3],[3,3,3,3],[3,2,3,2,3],[3,3,3,2,3],[3,3,3,3,3]
];

// Leave a guaranteed gap along each axis, sharing the remaining room
// between jitter cells. A dense archipelago never needs a placement retry.
function layout(size,random){
  const rows=layouts[size-5].slice();
  if(random(2)) rows.reverse();
  function place(i,n,span,gap){
    const room=(span-gap*(n-1))/n;
    return Math.round(i*(gap+room)+random(1000)*room/1000);
  }
  const islands=[], gap=rows.length===3 ? 145 : rows.length===4 ? 109 : 89;
  rows.forEach((cols,row)=>{
    for(let col=0;col<cols;col++){
      const x=cols===1 ? 158+random(45) : 54+place(col,cols,252,cols===2 ? 145 : 100);
      const y=60+place(row,rows.length,420,gap);
      islands.push({x,y,owner:0,units:3+random(6),beacon:false,growth:0});
    }
  });
  const top=[0,rows[0]-1], bottom=[size-rows.at(-1),size-1];
  const side=random(2);
  return {islands,starts:[bottom[1-side],top[side],top[1-side],bottom[side]]};
}

export function create(size=15,seed,level=1+7*(size-5)){
  const random=seededRandom(seed);
  const {islands,starts}=layout(size,random);
  const enemies=level<14 ? 1 : level<43 ? 2 : 3;
  for(let i=0;i<=enemies;i++){
    const home=islands[starts[i]];
    home.owner=i+1;
    home.units=i===0 ? 22 : Math.min(24,17+Math.floor(level/10));
  }
  if(level>=3){
    const center={x:180,y:270};
    const beacon=islands.filter(p=>!p.owner).reduce((a,b)=>distance(a,center)<distance(b,center) ? a : b);
    beacon.beacon=true;
    beacon.units=10+random(5);
  }
  return {generator,size,seed,level,enemies,islands,moves:0,fleets:[],time:0,
    orders:Array.from({length:enemies},(_,i)=>Math.max(2,5.5-level*.08)+i*.35)};
}

export function recordBoard(run){
  return create(run.size,run.seed,Math.min(84,14+run.streak*6));
}

const active=(s,owner)=>s.islands.some(p=>p.owner===owner) || s.fleets.some(f=>f.owner===owner);
export const lost=s=>!active(s,1);
export function progress(s){
  let left=0;
  for(let i=2;i<=s.enemies+1;i++) if(active(s,i)) left++;
  return [s.enemies-left,s.enemies];
}
const won=s=>!s.islands.some(p=>p.owner>1) && !s.fleets.some(f=>f.owner>1);
export const cost=s=>s.moves;
export const limit=s=>s.size+s.enemies*3;
export const score=s=>!won(s) ? 0 : s.moves<=limit(s) ? 3 : s.moves<=limit(s)*2 ? 2 : 1;

// Each convoy has up to 27 staggered ships. Large armies share hulls,
// keeping both saved state and frame work bounded by the number of orders.
const speed=138, interval=.052, dock=21, lanes=[0,-10,10];
const crossing=(a,b)=>(distance(a,b)-2*dock)/speed;
function sail(s,from,to,units){
  const a=s.islands[from], b=s.islands[to];
  a.units-=units;
  s.fleets.push({from,to,owner:a.owner,units,total:units,ships:Math.min(27,units),
    travel:crossing(a,b),age:0,landed:0});
}

export function dispatch(s,sources,to,fraction=1){
  if(!Number.isInteger(to) || !s.islands[to] || ![.5,1].includes(fraction) || lost(s) || won(s)) return false;
  const count=s.fleets.length;
  for(const from of new Set(sources)){
    const port=s.islands[from];
    if(!Number.isInteger(from) || from===to || port?.owner!==1) continue;
    const units=Math.floor(port.units*fraction);
    if(units) sail(s,from,to,units);
  }
  if(s.fleets.length===count) return false;
  s.moves++;
  return true;
}

export function forEachShip(s,f,draw){
  const a=s.islands[f.from], b=s.islands[f.to];
  const angle=Math.atan2(b.y-a.y,b.x-a.x), cos=Math.cos(angle), sin=Math.sin(angle);
  for(let i=f.landed;i<f.ships;i++){
    const age=f.age-i*interval;
    if(age<0) break;
    const along=dock+speed*age, across=lanes[i%3];
    draw(a.x+along*cos-across*sin,a.y+along*sin+across*cos,angle);
  }
}

function land(p,owner,units){
  if(owner===p.owner) p.units+=units;
  else if(units<=p.units) p.units-=units;
  else {
    p.owner=owner;
    p.units=units-p.units;
    p.growth=0;
  }
}

// The admiral estimates defenders at landfall including reinforcements
// and avoids overcommitting to a target already covered by another convoy.
function plan(s,owner){
  let best=null, score=-Infinity;
  for(const [from,a] of s.islands.entries()){
    if(a.owner!==owner || !a.units) continue;
    for(const [to,b] of s.islands.entries()){
      if(from===to) continue;
      const rescue=b.owner===owner;
      let guards=b.units;
      for(const f of s.fleets){
        if(f.to!==to) continue;
        if(f.owner===b.owner) guards+=f.units;
        else if(rescue || f.owner===owner) guards-=f.units;
      }
      if(rescue ? guards>=0 : guards<0) continue;
      const travel=crossing(a,b);
      const need=rescue ? -guards : guards+1+(b.owner ? Math.ceil(travel*(b.beacon ? 4 : 2)) : 0);
      const value=Math.min(6,a.units-need)-travel*3+(b.beacon ? 5 : 0)+(b.owner ? 4 : 0)-need*.3;
      if(value>score){
        score=value;
        best={from,to,need};
      }
    }
  }
  return best;
}

export function suggestion(s){
  const attack=plan(s,1);
  return attack && {from:attack.from,to:attack.to};
}

function command(s,owner){
  const order=plan(s,owner);
  if(!order) return;
  const {from,to,need}=order;
  const units=s.islands[from].units;
  if(units>=need+1) sail(s,from,to,Math.max(need+1,Math.floor(units*.75)));
  else if(units>=45){
    // Break a stalemate at the production cap by pooling two garrisons.
    const support=s.islands.findIndex((p,i)=>i!==from && p.owner===owner && p.units>=12);
    if(support>=0) sail(s,support,from,s.islands[support].units-5);
    else sail(s,from,to,units);
  }
}

function step(s,dt){
  s.time+=dt;
  for(const p of s.islands){
    if(!p.owner || p.units>=50) continue;
    p.growth+=dt*(p.beacon ? 4 : 2);
    if(p.growth>=1-1e-9){p.units++;p.growth=Math.max(0,p.growth-1);}
  }
  for(let k=s.fleets.length-1;k>=0;k--){
    const f=s.fleets[k];
    f.age+=dt;
    while(f.landed<f.ships && f.age>=f.travel+interval*f.landed){
      const units=Math.ceil(f.units/(f.ships-f.landed));
      land(s.islands[f.to],f.owner,units);
      f.units-=units;
      f.landed++;
    }
    if(!f.units) s.fleets.splice(k,1);
  }
  for(let i=0;i<s.enemies;i++){
    s.orders[i]-=dt;
    if(s.orders[i]>0) continue;
    command(s,i+2);
    s.orders[i]+=Math.max(1.75,3.7-.027*s.level);
  }
}

export function advance(s,dt){
  if(!s.moves || !Number.isFinite(dt) || dt<=0 || lost(s) || won(s)) return false;
  while(dt>0){
    const slice=Math.min(dt,1/30);
    step(s,slice);
    dt-=slice;
    if(lost(s) || won(s)) break;
  }
  return true;
}

export function canResume(s){
  const integer=n=>Number.isSafeInteger(n) && n>=0;
  const owner=n=>integer(n) && n<=s.enemies+1;
  return [1,2,3].includes(s.enemies) && integer(s.moves) && integer(s.level) && Number.isFinite(s.time) &&
    Array.isArray(s.orders) && s.orders.length===s.enemies && s.orders.every(Number.isFinite) &&
    Array.isArray(s.islands) && s.islands.length===s.size && s.islands.every(p=>p && owner(p.owner) &&
      integer(p.x) && integer(p.y) && integer(p.units) && typeof p.beacon==='boolean' && Number.isFinite(p.growth)) &&
    Array.isArray(s.fleets) && s.fleets.every(f=>f && f.owner && owner(f.owner) && f.from!==f.to &&
      integer(f.from) && f.from<s.size && integer(f.to) && f.to<s.size && integer(f.units) && f.units>0 &&
      integer(f.landed) && integer(f.ships) && f.landed<f.ships && f.ships<=27 &&
      Number.isFinite(f.age) && Number.isFinite(f.travel));
}
