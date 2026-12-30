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

// Trim diagonals from the Gabriel graph, including near-right angles on
// slightly irregular rows. A lane can only be blocked by two strictly
// shorter legs, so every island stays reachable even on a sparse chart.
const squared=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
function adjacent(ports,a,b){
  const direct=squared(a,b);
  return !ports.some(p=>{
    if(p===a || p===b)return false;
    const first=squared(a,p), second=squared(p,b);
    return direct>=Math.max(first,second)+.8*Math.min(first,second);
  });
}

const charts=new WeakMap();
export function neighbors(s,from){
  const ports=s.islands;
  let links=charts.get(ports);
  if(!links){
    links=ports.map(()=>[]);
    for(let i=0;i<ports.length;i++){
      for(let j=i+1;j<ports.length;j++){
        if(!adjacent(ports,ports[i],ports[j]))continue;
        links[i].push(j);
        links[j].push(i);
      }
    }
    charts.set(ports,links);
  }
  return links[from];
}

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

const openingOrders=(level,enemies)=>Array.from({length:enemies},(_,i)=>Math.max(5,8-level/28)+i);

// Give unopened boards from earlier releases the same head start. Preserve
// pending orders and voyages in battles that were already underway.
export function migrate(campaign){
  for(const s of [...Object.values(campaign.boards??{}),campaign.free,campaign.recordRun?.board]){
    if(s?.moves===0 && [1,2,3].includes(s.enemies))s.orders=openingOrders(s.level,s.enemies);
  }
}

export function create(size=15,seed,level=1+7*(size-5)){
  const random=seededRandom(seed);
  const {islands,starts}=layout(size,random);
  const enemies=level<14 ? 1 : level<43 ? 2 : 3;
  for(let i=0;i<=enemies;i++){
    const home=islands[starts[i]];
    home.owner=i+1;
    home.units=i===0 ? 22 : Math.min(22,17+Math.floor(level/10));
  }
  if(level>=3){
    const center={x:180,y:270};
    const beacon=islands.filter(p=>!p.owner).reduce((a,b)=>distance(a,center)<distance(b,center) ? a : b);
    beacon.beacon=true;
    beacon.units=10+random(5);
  }
  return {generator,size,seed,level,enemies,islands,moves:0,fleets:[],time:0,
    orders:openingOrders(level,enemies)};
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
// Advancing through a chain of friendly ports now takes several orders.
export const limit=s=>s.size*2+s.enemies*3;
export const score=s=>!won(s) ? 0 : s.moves<=limit(s) ? 3 : s.moves<=limit(s)*2 ? 2 : 1;

// Each convoy has up to 27 staggered ships. Large armies share hulls,
// keeping both saved state and frame work bounded by the number of orders.
const speed=138, interval=.052, dock=21, lanes=[0,-10,10];
export const battleDuration=.6;
const crossing=(a,b)=>(distance(a,b)-2*dock)/speed;
function sail(s,from,to,fraction){
  if(!neighbors(s,from).includes(to))return;
  const a=s.islands[from], b=s.islands[to];
  const units=Math.floor(a.units*fraction);
  if(!units)return;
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
    sail(s,from,to,fraction);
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

// The front is the first hull still at sea, even if earlier hulls have
// already landed. Measure both directions in seconds along the same route.
const front=f=>f.age-f.landed*interval;
const opposite=(a,b)=>a.from===b.to && a.to===b.from;
export const battlePosition=f=>(dock+front(f)*speed)/(2*dock+f.travel*speed);

// Each contested route has exactly two locked fronts. Keeping them in the
// fleet list preserves strength, last-fleet survival and JSON checkpoints.
export function forEachBattle(s,visit){
  for(const a of s.fleets){
    if(!a.battleUntil || a.from>a.to)continue;
    const b=s.fleets.find(f=>f.battleUntil===a.battleUntil && opposite(a,f));
    visit(a,b);
  }
}

function engage(s,a,b){
  const overshoot=(front(a)+front(b)-a.travel)/2;
  const contact=Math.max(0,Math.min(a.travel,front(a)-overshoot));
  a.age=contact+a.landed*interval;
  b.age=a.travel-contact+b.landed*interval;
  a.battleUntil=b.battleUntil=s.time+battleDuration;
}

function resolve(a,b){
  const damage=Math.min(a.units,b.units);
  for(const f of [a,b]){
    delete f.battleUntil;
    f.units-=damage;
    // Remove hulls at the rear so the surviving front resumes in place.
    f.ships=Math.min(f.ships,f.landed+f.units);
  }
}

function moveFleets(s,dt,outcomes){
  const fleets=s.fleets;
  for(const f of fleets)if(!f.battleUntil)f.age+=dt;
  // Orders are appended chronologically. A following wave may reach a
  // fight, but it cannot slip past either side or spend the same ships twice.
  for(let i=0;i<fleets.length;i++){
    const a=fleets[i];
    if(a.battleUntil)continue;
    for(let j=i+1;j<fleets.length;j++){
      const b=fleets[j];
      if(b.battleUntil || a.owner===b.owner || !opposite(a,b))continue;
      if(front(a)+front(b)<a.travel-1e-9)continue;
      if(fleets.some(f=>f.battleUntil && opposite(a,f)))break;
      engage(s,a,b);
      break;
    }
  }
  forEachBattle(s,(a,b)=>{
    for(const f of fleets){
      if(f.battleUntil)continue;
      const lead=opposite(f,a)?b:opposite(f,b)?a:null;
      if(lead)f.age=Math.min(f.age,Math.max(0,front(lead)-interval)+f.landed*interval);
    }
    if(s.time>=a.battleUntil-1e-9){
      outcomes?.push({from:a.from,to:a.to,at:battlePosition(a),time:s.time,
        owner:a.units===b.units ? 0 : a.units>b.units ? a.owner : b.owner,
        survivors:Math.abs(a.units-b.units)});
      resolve(a,b);
    }
  });
  for(let k=fleets.length-1;k>=0;k--){
    const f=fleets[k];
    if(f.battleUntil)continue;
    while(f.landed<f.ships && front(f)>=f.travel){
      const units=Math.ceil(f.units/(f.ships-f.landed));
      land(s.islands[f.to],f.owner,units);
      f.units-=units;
      f.landed++;
    }
    if(!f.units)fleets.splice(k,1);
  }
}

// The admiral estimates defenders at landfall including reinforcements
// and avoids overcommitting to a target already covered by another convoy.
function plan(s,owner){
  let best=null, score=-Infinity;
  for(const [from,a] of s.islands.entries()){
    if(a.owner!==owner || !a.units) continue;
    for(const to of neighbors(s,from)){
      const b=s.islands[to];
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
      // Hints favor a strong launch port. Bots stop optimizing surplus
      // strength once they expect to secure the target.
      const margin=owner===1 ? a.units-need : Math.min(6,a.units-need);
      const value=margin-travel*3+(b.beacon ? 5 : 0)+(b.owner ? 4 : 0)-need*.3;
      if(value>score){
        score=value;
        best={from,to,need};
      }
    }
  }
  return best;
}

function supportPort(s,from){
  const home=s.islands[from];
  let best;
  for(const i of neighbors(s,from)){
    const p=s.islands[i];
    if(p.owner===home.owner && p.units>=12 && (best===undefined || p.units>s.islands[best].units))best=i;
  }
  return best;
}

export function suggestion(s){
  const attack=plan(s,1);
  if(!attack)return null;
  const {from,to,need}=attack;
  if(s.islands[from].units<need){
    const support=supportPort(s,from);
    if(support!==undefined)return {from:support,to:from};
  }
  return {from,to};
}

function command(s,owner){
  const order=plan(s,owner);
  if(!order) return;
  const {from,to,need}=order;
  const units=s.islands[from].units;
  if(units>=need+1) sail(s,from,to,Math.floor(units/2)>=need+1 ? .5 : 1);
  else if(units>=45){
    // Break a stalemate at the production cap by pooling two garrisons.
    const support=supportPort(s,from);
    if(support!==undefined) sail(s,support,from,.5);
    else sail(s,from,to,1);
  }
}

function step(s,dt,outcomes){
  s.time+=dt;
  for(const p of s.islands){
    if(!p.owner || p.units>=50) continue;
    p.growth+=dt*(p.beacon ? 4 : 2);
    if(p.growth>=1-1e-9){p.units++;p.growth=Math.max(0,p.growth-1);}
  }
  if(s.fleets.length)moveFleets(s,dt,outcomes);
  for(let i=0;i<s.enemies;i++){
    s.orders[i]-=dt;
    if(s.orders[i]>0) continue;
    command(s,i+2);
    s.orders[i]+=Math.max(4,5.7-.02*s.level);
  }
}

export function advance(s,dt,outcomes){
  if(!s.moves || !Number.isFinite(dt) || dt<=0 || lost(s) || won(s)) return false;
  while(dt>0){
    const slice=Math.min(dt,1/30);
    step(s,slice,outcomes);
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
      Number.isFinite(f.age) && Number.isFinite(f.travel) &&
      (f.battleUntil===undefined || (Number.isFinite(f.battleUntil) && f.battleUntil>s.time &&
        f.battleUntil<=s.time+battleDuration && s.fleets.filter(g=>g && opposite(f,g) &&
          g.owner!==f.owner && g.battleUntil===f.battleUntil).length===1)));
}
