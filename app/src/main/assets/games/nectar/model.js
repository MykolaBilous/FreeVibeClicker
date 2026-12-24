import {seededRandom} from '../../random.js';
import {sizeRange} from '../../shared/campaign.js';

export const generator=1;
export const baseSeed=55401;
export const range=sizeRange([3,4,5,6,7,8,9,10],8);
range.stage=level=>[4,12,26,44,64,84].findIndex(end=>level<=end)+3;
export const capacity=4;

// Each bottle is stored bottom first. A negative layer is hidden in mist.
// A completed flower stays sealed, so the set of open buds is a pure
// function of the contents, including immediately after an undo.
export const full=b=>b.length===capacity && b.every(c=>c===b[0]);
export const locked=(s,i)=>!!s.locks[i] && !s.bottles.some(b=>b[0]===s.locks[i] && full(b));
export const progress=s=>[s.bottles.filter(full).length,s.size];
export const cost=s=>s.moves+s.hints;
export const limit=s=>s.par+Math.ceil(s.size/2);
export const score=s=>cost(s)<=limit(s) ? 3 : cost(s)<=limit(s)+s.size ? 2 : 1;

function amount(a,b){
  const color=a.at(-1);
  if(!color || full(a) || b.length===capacity || (b.length && b.at(-1)!==color)) return 0;
  let n=1;
  while(n+b.length<capacity && a.at(-1-n)===color) n++;
  return n;
}

export function pourSize(s,from,to){
  const a=s.bottles[from], b=s.bottles[to];
  if(!a || !b || a===b || locked(s,from) || locked(s,to)) return 0;
  return amount(a,b);
}

function transfer(a,b,n){
  b.push(...a.splice(-n));
  if(a.at(-1)<0){
    a[a.length-1]*=-1;
    return true;
  }
  return false;
}

function reverse(a,b,n,revealed){
  if(revealed) a[a.length-1]*=-1;
  a.push(...b.splice(-n));
}

export function play(s,from,to){
  const n=pourSize(s,from,to);
  if(!n) return;
  const a=s.bottles[from], b=s.bottles[to];
  const revealed=transfer(a,b,n);
  s.moves++;
  s.history.push([from,to,n,revealed]);
  return full(b) ? 'match' : 'place';
}

export function undo(s){
  if(!s.history.length) return;
  const [from,to,n,revealed]=s.history.pop();
  reverse(s.bottles[from],s.bottles[to],n,revealed);
  s.moves--;
  return 'undo';
}

// Bounded search, used for both board generation and hints. Equivalent
// bottles can trade positions, except while a bud is holding one of them.
export function solve(s,budget=1800){
  const bottles=s.bottles.map(b=>b.slice());
  const board={bottles,locks:s.locks};
  const seen=new Set(), path=[];
  function search(){
    if(bottles.every(b=>!b.length || full(b))) return true;
    if(seen.size>=budget || path.length>100) return false;
    const shut=bottles.map((_,i)=>locked(board,i));
    const key=bottles.map((b,i)=>String.fromCharCode(shut[i] ? s.locks[i] : 0,...b,99)).sort().join('');
    if(seen.has(key)) return false;
    seen.add(key);
    const options=[];
    for(let i=0;i<bottles.length;i++){
      const a=bottles[i];
      if(!a.length || shut[i] || full(a)) continue;
      let triedEmpty=false;
      for(let j=0;j<bottles.length;j++){
        const b=bottles[j];
        if(i===j || shut[j] || (!b.length && triedEmpty)) continue;
        const n=amount(a,b);
        if(!n || (!b.length && n===a.length)) continue;
        if(!b.length) triedEmpty=true;
        const seals=b.length+n===capacity && b.every(c=>c===a.at(-1));
        const priority=(seals ? 20 : 0)+(b.length ? 6 : 0)+(n===a.length ? 3 : 0)+n;
        options.push({i,j,n,priority});
      }
    }
    options.sort((a,b)=>b.priority-a.priority);
    for(const {i,j,n} of options){
      const revealed=transfer(bottles[i],bottles[j],n);
      path.push([i,j]);
      if(search()) return true;
      path.pop();
      reverse(bottles[i],bottles[j],n,revealed);
      if(seen.size>=budget) break;
    }
    return false;
  }
  return search() ? path : null;
}

function shuffle(items,random){
  for(let i=items.length-1;i>0;i--){
    const j=random(i+1);
    [items[i],items[j]]=[items[j],items[i]];
  }
  return items;
}

function deal(size,seed,random,cycle){
  const colors=shuffle(Array.from({length:size},(_,i)=>i+1),random);
  const layers=shuffle(colors.flatMap(c=>Array(capacity).fill(c)),random);
  const bottles=colors.map((c,i)=>{
    if(!cycle) return layers.splice(0,capacity);
    const prev=colors.at(i-1);
    return [c,c,prev,prev];
  });
  if(bottles.some(full)) return;
  const locks=Array(size).fill(0);
  const buds=size>=7 ? 2 : size>=5 ? 1 : 0;
  for(let i=0;i<buds;i++){
    const slot=size-1-i;
    const choices=colors.filter(c=>!locks.includes(c) && bottles.slice(size-buds).every(b=>!b.includes(c)));
    if(!choices.length) return;
    locks[slot]=cycle ? colors[i] : choices[random(choices.length)];
  }
  if(size>=4){
    const fog=shuffle([...bottles],random).slice(0,size-2);
    for(const b of fog){
      // In the fallback ring, removing the top pair must immediately expose
      // an entire pair of the next color, including under the mist.
      b[cycle ? 1 : random(3)]*=-1;
      if(!cycle && size>=6 && random(2) && b[0]>0) b[0]*=-1;
    }
  }
  const order=[...bottles.keys()];
  if(!cycle) shuffle(order,random);
  return {size,seed,generator,bottles:[...order.map(i=>bottles[i]),[],[]],
    locks:[...order.map(i=>locks[i]),0,0],moves:0,hints:0,history:[]};
}

// The fallback ring can always be untangled starting with the first color,
// unlocking the last bottles in order. Every accepted deal has also passed
// the very same pour and reveal rules as a human player.
export function create(size,seed,level){
  const random=seededRandom(seed);
  for(let attempt=0;attempt<12 && level!==1;attempt++){
    const s=deal(size,seed,random,false);
    if(!s) continue;
    const plan=solve(s,240);
    if(plan) return {...s,par:plan.length};
  }
  const s=deal(size,seed,random,true);
  return {...s,tutorial:level===1,par:solve(s).length};
}

export function canResume(s){
  if(!range.allows(s?.size) || s.generator!==generator || !Number.isSafeInteger(s.seed) || s.seed<0 || s.seed>0xffffffff ||
    !Array.isArray(s.history) || s.moves!==s.history.length || !Number.isSafeInteger(s.hints) || s.hints<0) return false;
  const board=create(s.size,s.seed,s.tutorial ? 1 : undefined);
  for(const entry of s.history){
    if(!Array.isArray(entry) || !entry.slice(0,2).every(Number.isInteger) || !play(board,entry[0],entry[1])) return false;
  }
  return board.par===s.par && ['bottles','locks','history'].every(k=>JSON.stringify(board[k])===JSON.stringify(s[k]));
}
