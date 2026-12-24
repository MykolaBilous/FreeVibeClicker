import {sizeRange} from '../../shared/campaign.js';
import {seededRandom} from '../../random.js';

export const baseSeed=0xb10e5c7, generator=1;
export const range=sizeRange([8,10,12,14,16,18,20,22,24],20);
export const maxFleet=15, horizon=2.4;
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const lane=s=>Math.round(s.x);
export const progress=s=>[s.passed,s.size];
export const cost=s=>s.ships ? Math.max(1,3-s.hits) : 0;
export const limit=()=>3;
export const lost=s=>!s.ships;
export const score=s=>s.passed===s.size ? cost(s) : 0;
export const distance=(s,index)=>(s.until/s.gap+index-s.passed)/horizon;
const danger=s=>Math.min(1,(s.level-1)/83);

function route(size,level,random){
  const rows=[];
  const add=value=>({kind:'add',value});
  const gate=kind=>({kind});
  const charge=()=>({kind:'charge',value:-2});
  function pirates(i){
    const hp=5+Math.floor(i*2.6)+random(i+3)+Math.floor(level*.18);
    return {kind:'pirates',hp,max:hp};
  }
  function shuffle(a){
    for(let i=a.length-1;i>0;i--){
      const j=random(i+1);
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  }
  // Every wave has a safe option, even for a captain reduced to one ship.
  rows.push(shuffle([add(3),add(1),add(2)]));
  let order=[1,2,3,4,5,0];
  for(let i=1;i<size-1;i++){
    // Introduce each kind once in a predictable order on the first flights.
    // Later routes deal a fresh permutation of the six encounters per sector.
    if(i%6===1 && (level>=4 || i>1)) order=shuffle(order);
    const enemy=()=>pirates(i);
    let cells;
    switch(order[(i-1)%6]){
      case 1: cells=[enemy(),gate('boost'),add(1)];break;
      case 2: cells=[add(2),charge(),enemy()];break;
      case 3: cells=[enemy(),enemy(),gate('shield')];break;
      case 4: cells=[gate('double'),add(3),add(-2)];break;
      case 5: cells=[enemy(),charge(),gate('boost')];break;
      case 0: cells=[enemy(),add(2),enemy()];break;
    }
    if(level>=4 && i>1 && random(4)===0){
      const j=cells.findIndex(c=>c.kind==='pirates');
      if(j>=0) cells[j]=add(-2-random(3));
    }
    if(level>=12 && i>2 && random(5)===0){
      cells=[enemy(),add(-3),random(2) ? gate('shield') : charge()];
      if(cells[2].kind==='charge') cells[2].value=0;
    }
    rows.push(shuffle(cells));
  }
  return rows;
}

// Use integer 60 Hz ticks for the track, projectiles and warning windows.
// Device size and frame rate never affect the sequence of encounters.
export function create(size,seed,level=1+6*(size-8)){
  const random=seededRandom(seed), gap=126-Math.floor(39*danger({level}));
  const hp=182+Math.floor(2.55*level);
  return {size,seed,level,generator,rows:route(size,level,random),tick:0,gap,
    until:Math.round(gap*1.2),passed:0,x:1,target:1,moves:0,ships:1,
    hits:0,points:0,shield:false,boost:0,cooldown:0,volleys:[],
    boss:{hp,max:hp,age:0,x:1,target:1,attack:0,mask:0,turn:0}};
}
export function recordBoard(run){
  return create(run.size,run.seed,Math.min(84,15+run.streak*6+(run.seed%8)));
}
export const fighting=s=>s.passed===s.size-1;
export const bossDepth=s=>Math.max(.72,1-s.boss.age/150);
const threatened=(s,n)=>!!(s.boss.mask&(1<<n));
export function steer(s,n){
  if(lost(s) || s.passed===s.size) return;
  n=clamp(Math.round(n),0,2);
  if(s.target!==n || !s.moves) s.moves++;
  s.target=n;
}
export function hint(s){
  const b=s.boss;
  const values=fighting(s) ? [0,1,2].map(n=>threatened(s,n) ? -10 : -Math.abs(b.target-n))
    : s.rows[s.passed].map(g=>{
      switch(g.kind){
        case 'charge': case 'add': return g.value;
        case 'double': return s.ships;
        case 'shield': return s.shield ? 0 : 3;
        case 'boost': return s.boost ? 1 : 2;
        case 'pirates': return g.hp ? -4 : 0;
      }
    });
  return values.indexOf(Math.max(...values));
}

function hit(s,effects){
  if(s.shield){
    s.shield=false;
    effects.push({kind:'block',lane:lane(s)});
  }else{
    const count=Math.min(s.ships,2+Math.floor(2*danger(s)));
    s.ships-=count;
    s.hits++;
    effects.push({kind:'damage',lane:lane(s),value:-count});
  }
}
function cross(s,effects){
  const n=lane(s), gate=s.rows[s.passed][n];
  const before=s.ships;
  switch(gate.kind){
    case 'pirates':
      if(gate.hp) hit(s,effects);
      break;
    case 'double': s.ships=Math.min(maxFleet,s.ships*2);break;
    case 'add': case 'charge':
      if(gate.value<0){
        if(s.shield) return hit(s,effects);
        s.hits++;
      }
      s.ships=clamp(s.ships+gate.value,0,maxFleet);
      break;
    case 'boost': s.boost=480;break;
    case 'shield': s.shield=true;break;
  }
  if(gate.kind==='pirates') return;
  const value=s.ships-before;
  if(value>=0) s.points+=50+25*value;
  const kind=value<0 ? 'damage' : value ? 'join' : gate.kind;
  effects.push({kind,lane:n,value});
}

function volley(s,effects){
  if(!s.cooldown){
    s.volleys.push({lane:lane(s),depth:0,power:s.ships});
    s.cooldown=s.boost ? 9 : 16;
  }
  s.cooldown--;
  for(let i=s.volleys.length-1;i>=0;i--){
    const shot=s.volleys[i];
    shot.depth+=.046;
    let spent=false;
    if(fighting(s)){
      const b=s.boss;
      if(shot.depth>=bossDepth(s)){
        spent=true;
        if(Math.abs(shot.lane-b.x)<=.51){
          b.hp=Math.max(0,b.hp-shot.power);
          s.points+=shot.power;
          effects.push({kind:'spark',lane:b.x,depth:bossDepth(s)});
          if(!b.hp){
            s.points+=500+s.ships*50;
            s.passed=s.size;
            effects.push({kind:'burst',lane:b.x,depth:bossDepth(s)});
            return;
          }
        }
      }
    }else{
      // Only the first visible target in this lane intercepts a volley.
      for(let j=s.passed;j<s.rows.length;j++){
        const depth=distance(s,j);
        if(depth>1 || depth>shot.depth) break;
        const g=s.rows[j][shot.lane];
        if(g.kind==='pirates' && g.hp){
          g.hp=Math.max(0,g.hp-shot.power);
          if(!g.hp) s.points+=100;
          effects.push({kind:g.hp ? 'spark' : 'burst',lane:shot.lane,depth});
          spent=true;
        }else if(g.kind==='charge' && g.value<5){
          g.value++;
          effects.push({kind:'spark',lane:shot.lane,depth});
          spent=true;
        }
        if(spent) break;
      }
    }
    if(spent || shot.depth>=1) s.volleys.splice(i,1);
  }
}

export function warningTime(s){
  return 73-Math.floor(26*danger(s))-(s.boss.hp*2<s.boss.max ? 8 : 0);
}
function flank(s){
  // Enter from a side and escape the lane that was just bombarded.
  // A stationary pilot must move to bring the next target into range.
  const b=s.boss;
  const shift=1+((s.seed>>>(b.turn%16))&1);
  const next=(b.target+shift)%3;
  b.target=next===lane(s) ? (b.target+3-shift)%3 : next;
}
function attack(s,effects){
  const b=s.boss;
  b.age++;
  b.x+=clamp(b.target-b.x,-.05,.05);
  if(b.attack>0){
    if(--b.attack===0){
      if(threatened(s,lane(s))) hit(s,effects);
      effects.push({kind:'beam',mask:b.mask});
      b.mask=0;
      b.turn++;
      flank(s);
      b.attack=-Math.round(76-danger(s)*23);
    }
  }else if(b.age>65 && ++b.attack>=0){
    const n=lane(s);
    b.mask=1<<n;
    if(s.level>=15 && b.hp*2<=b.max) b.mask|=1<<((n+1+b.turn%2)%3);
    b.attack=warningTime(s);
    effects.push({kind:'warning'});
  }
}

export function step(s,effects){
  if(!s.moves || lost(s) || s.passed===s.size) return;
  s.tick++;
  s.x+=clamp(s.target-s.x,-.105,.105);
  if(s.boost) s.boost--;
  if(fighting(s)) attack(s,effects);
  else if(--s.until<=0){
    cross(s,effects);
    s.until=s.gap;
    s.passed++;
    if(fighting(s)){
      s.volleys.length=0;
      flank(s);
      s.boss.x=s.boss.target;
      effects.push({kind:'arrival'});
    }
  }
  if(s.ships) volley(s,effects);
}

export function canResume(s){
  const int=(n,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n) && n>=min && n<=max;
  const position=x=>Number.isFinite(x) && x>=0 && x<=2;
  const cell=g=>g && (g.kind==='pirates' ? int(g.max,1) && int(g.hp,0,g.max)
    : ['add','charge'].includes(g.kind) ? int(g.value,-4,5)
    : ['double','boost','shield'].includes(g.kind));
  const b=s.boss;
  return int(s.seed,0,0xffffffff) && int(s.level,1,100) && int(s.until,1,160) &&
    int(s.gap,87,126) && int(s.passed,0,s.size-1) && int(s.ships,1,maxFleet) &&
    int(s.tick) && int(s.points) && int(s.moves) && int(s.hits) && position(s.x) &&
    int(s.target,0,2) && typeof s.shield==='boolean' && int(s.boost,0,480) && int(s.cooldown,0,16) &&
    Array.isArray(s.rows) && s.rows.length===s.size-1 &&
    s.rows.every(row=>Array.isArray(row) && row.length===3 && row.every(cell)) &&
    Array.isArray(s.volleys) && s.volleys.length<=3 && s.volleys.every(v=>
      v && int(v.lane,0,2) && position(v.depth) && int(v.power,1,maxFleet)) &&
    b && int(b.max,1) && int(b.hp,1,b.max) && int(b.age) && position(b.x) &&
    int(b.target,0,2) && int(b.mask,0,6) && int(b.turn) && int(b.attack,-76,73);
}
