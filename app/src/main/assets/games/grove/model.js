import {seededRandom} from '../../random.js';
import {sizeRange} from '../../shared/campaign.js';

export const baseSeed = 9341;
export const generator = 3;
export const range = sizeRange([5,6,7,8,9,10,11,12,13,14],12);

function neighbors(i,n) {
  const cells = [];
  if (i%n) cells.push(i-1);
  if (i%n<n-1) cells.push(i+1);
  if (i>=n) cells.push(i-n);
  if (i<n*(n-1)) cells.push(i+n);
  return cells;
}

// Grow in all directions from a real fork, then braid the branches with
// permanent links and phase gates. The ungated tree keeps every detour reversible.
function layout(size,seed,random) {
  const count=size*size, exit=count-1;
  const paths=Array.from({length:count},()=>[]);
  const gates=[], plates=[], stars=[], starPhase={};
  const connect=(a,b)=>{paths[a].push(b);paths[b].push(a);};
  const reached=new Set(), frontier=[];
  function visit(a){
    reached.add(a);
    for(const b of neighbors(a,size)) if(!reached.has(b)) frontier.push([a,b]);
  }
  visit(0);
  for(const b of [1,size]){
    connect(0,b);
    visit(b);
  }
  while(frontier.length){
    const [a,b]=frontier.splice(random(frontier.length),1)[0];
    if(reached.has(b)) continue;
    connect(a,b);
    visit(b);
  }
  const walls=paths.flatMap((links,a)=>neighbors(a,size)
    .filter(b=>a<b && !links.includes(b)).map(b=>[a,b]));
  const distance=(a,b)=>Math.abs(a%size-b%size)+Math.abs(Math.floor(a/size)-Math.floor(b/size));
  const gateCount=2*Math.ceil(size/3);
  const openings=gateCount+Math.ceil(count/10);
  for(let i=0;i<openings;i++){
    const [a,b]=walls.splice(random(walls.length),1)[0];
    connect(a,b);
    if(i<gateCount) gates.push({a,b,phase:i%2});
  }
  // Spread the goals across different branches. Leave a choice of nearby
  // switches rather than forcing a visit to a single room.
  const spots=Array.from({length:count-2},(_,i)=>i+1);
  function takeFarFrom(occupied){
    let best=-1, index;
    for(const [k,cell] of spots.entries()){
      const spread=Math.min(...occupied.map(other=>distance(cell,other)));
      const weight=spread+random(100)/100;
      if(weight>best){best=weight;index=k;}
    }
    return spots.splice(index,1)[0];
  }
  for(let i=0;i<Math.min(5,Math.floor(size/3)+2);i++){
    const cell=takeFarFrom([0,exit,...stars]);
    stars.push(cell);
    starPhase[cell]=(i+seed)%2;
  }
  for(let i=0;i<Math.ceil(size/3)+1;i++){
    plates.push(takeFarFrom([0,exit,...stars,...plates]));
  }
  const s={size,seed,generator,paths,exit,stars,starPhase,total:stars.length,pos:0,moves:0,trail:[0],
    gates,plates,phase:0};
  return s;
}

// Compare a full solution with a route avoiding every gate. A shortcut
// should change the player's route, not just decorate an unused passage.
export function create(size,seed){
  const random=seededRandom(seed);
  let best, saving=-Infinity;
  for(let attempt=0;attempt<16;attempt++){
    const board=layout(size,seed,random);
    board.optimal=route(board).length;
    const detour=route(board,true).length-board.optimal;
    if(detour>saving){
      best=board;
      saving=detour;
    }
    if(saving>=Math.max(4,size-2) || (attempt>=7 && saving>0)) break;
  }
  return best;
}

export function blocked(s,from,to,phase=s.phase){
  return s.gates.some(g=>g.phase!==phase &&
    ((g.a===from && g.b===to) || (g.b===from && g.a===to)));
}

// Search cell, gate phase and remaining pickups together, including return trips.
export function route(s,avoidGates=false) {
  const count=s.paths.length;
  const encode=(cell,phase,mask)=>cell+count*(phase+2*mask);
  const links=[0,1].map(phase=>s.paths.map((neighbors,i)=>
    neighbors.filter(j=>!blocked(s,i,j,avoidGates ? -1 : phase))));
  const start=encode(s.pos,s.phase,(1<<s.stars.length)-1);
  const parent=new Int32Array((2*count)<<s.stars.length).fill(-1);
  parent[start]=start;
  const queue=[start];
  for(const key of queue){
    const cell=key%count, state=Math.floor(key/count), phase=state%2, mask=state>>1;
    if(cell===s.exit && mask===0 && phase===0){
      const result=[];
      for(let k=key;k!==start;k=parent[k]) result.push(k%count);
      return result.reverse();
    }
    for(const j of links[phase][cell]){
      const star=s.starPhase[j]===phase ? s.stars.indexOf(j) : -1;
      const next=encode(j,phase^Number(s.plates.includes(j)),star<0 ? mask : mask & ~(1<<star));
      if(parent[next]!==-1) continue;
      parent[next]=key;
      queue.push(next);
    }
  }
  return [];
}

export function step(s,next) {
  if(!s.paths[s.pos].includes(next) || blocked(s,s.pos,next)) return;
  s.moves++;
  s.pos=next;
  if(s.trail.at(-2)===next) s.trail.pop();
  else s.trail.push(next);
  if(s.plates.includes(next)) s.phase^=1;
  const index=s.stars.indexOf(next);
  if(index<0 || s.starPhase[next]!==s.phase) return 'place';
  s.stars.splice(index,1);
  return 'match';
}

export const progress = s => [s.total-s.stars.length+Number(s.pos===s.exit && !s.stars.length && s.phase===0),s.total+1];
export const limit = s => s.optimal;
export const cost = s => s.moves;
export const score = s => s.moves<=s.optimal ? 3 : s.moves<=1.5*s.optimal ? 2 : 1;
