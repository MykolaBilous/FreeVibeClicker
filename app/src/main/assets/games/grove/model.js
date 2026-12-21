import {seededRandom} from '../../random.js';
import {sizeRange} from '../../shared/campaign.js';

export const baseSeed = 9341;
export const generator = 2;
export const range = sizeRange([5,6,7,8,9,10,11,12,13,14],12);

function neighbors(i,n) {
  const cells = [];
  if (i%n) cells.push(i-1);
  if (i%n<n-1) cells.push(i+1);
  if (i>=n) cells.push(i-n);
  if (i<n*(n-1)) cells.push(i+n);
  return cells;
}

export function create(size,seed) {
  const random=seededRandom(seed);
  const count=size*size, exit=count-1;
  const paths=Array.from({length:count},()=>[]);
  const gates=[], plates=[], stars=[];
  const chambers=size<8 ? 3 : 4;
  const horizontal=random(2);
  const cell=(col,row)=>horizontal ? row+size*col : col+size*row;
  const connect=(a,b)=>{paths[a].push(b);paths[b].push(a);};
  let entrance=0;
  for(let chamber=0;chamber<chambers;chamber++){
    const left=Math.ceil(chamber*size/chambers);
    const right=Math.ceil((chamber+1)*size/chambers);
    const cells=new Set();
    for(let col=left;col<right;col++){
      for(let row=0;row<size;row++) cells.add(cell(col,row));
    }
    const visited=new Set([entrance]), stack=[entrance];
    while(stack.length){
      const a=stack.at(-1);
      const choices=neighbors(a,size).filter(b=>cells.has(b) && !visited.has(b));
      if(!choices.length){stack.pop();continue;}
      const b=choices[random(choices.length)];
      connect(a,b);
      visited.add(b);
      stack.push(b);
    }
    const gateRow=random(size);
    const door=chamber===chambers-1 ? exit : cell(right-1,gateRow);
    const spots=[...cells].filter(i=>i!==entrance && i!==door && i!==exit);
    function pickSpot(){
      const deadEnds=spots.filter(i=>paths[i].length===1);
      const pool=deadEnds.length ? deadEnds : spots;
      const i=pool[random(pool.length)];
      spots.splice(spots.indexOf(i),1);
      return i;
    }
    if(chamber<chambers-1) plates.push(pickSpot());
    if(chamber!==0 || size>=7) stars.push(pickSpot());
    // The plate switches both the onward gate and the available shortcuts.
    const options=[...cells].flatMap(a=>neighbors(a,size)
      .filter(b=>a<b && cells.has(b) && !paths[a].includes(b))
      .map(b=>[a,b]));
    if(options.length){
      const [a,b]=options[random(options.length)];
      connect(a,b);
      gates.push({a,b,phase:chamber%2});
    }
    if(chamber<chambers-1){
      entrance=cell(right,gateRow);
      connect(door,entrance);
      gates.push({a:door,b:entrance,phase:(chamber+1)%2});
    }
  }
  const s={size,seed,generator,paths,exit,stars,total:stars.length,pos:0,moves:0,trail:[0],
    gates,plates,phase:0};
  s.optimal=route(s).length;
  return s;
}

export function blocked(s,from,to,phase=s.phase){
  return s.gates.some(g=>g.phase!==phase &&
    ((g.a===from && g.b===to) || (g.b===from && g.a===to)));
}

// Search cell, gate phase and remaining pickups together, including return trips.
export function route(s) {
  const count=s.paths.length;
  const encode=(cell,phase,mask)=>cell+count*(phase+2*mask);
  const start=encode(s.pos,s.phase,(1<<s.stars.length)-1);
  const parent=new Int32Array((2*count)<<s.stars.length).fill(-1);
  parent[start]=start;
  const queue=[start];
  for(const key of queue){
    const cell=key%count, state=Math.floor(key/count), phase=state%2, mask=state>>1;
    if(cell===s.exit && mask===0){
      const result=[];
      for(let k=key;k!==start;k=parent[k]) result.push(k%count);
      return result.reverse();
    }
    for(const j of s.paths[cell]){
      if(blocked(s,cell,j,phase)) continue;
      const star=s.stars.indexOf(j);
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
  if(index<0) return 'place';
  s.stars.splice(index,1);
  return 'match';
}

export const progress = s => [s.total-s.stars.length+Number(s.pos===s.exit && !s.stars.length),s.total+1];
export const limit = s => s.optimal;
export const cost = s => s.moves;
export const score = s => s.moves<=s.optimal ? 3 : s.moves<=1.5*s.optimal ? 2 : 1;
