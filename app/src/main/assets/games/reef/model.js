import {seededRandom} from '../../random.js';
import {sizeRange} from '../../shared/campaign.js';

export const generator=4;
export const baseSeed=35436;
export const pearl=5;
const columns=new Map([[12,4],[16,4],[20,5],[24,6],[30,6],[36,6],[42,6]]);
export const range=sizeRange([...columns.keys()],30);
range.stage=level=>level<=4 ? 12 : level<=12 ? 16 : level<=28 ? 20 : level<=52 ? 24 : 30;

export const lower=rank=>rank===1 ? 10 : rank-1;
export const higher=rank=>rank===10 ? 1 : rank+1;
export const adjacent=(a,b)=>lower(a)===b || higher(a)===b;
export const depth=s=>s.size/s.piles.length;
export const progress=s=>[s.moves-s.draws,s.size];
export const limit=s=>Math.floor(s.size/5);
export const cost=s=>s.draws+s.hints;
export const score=s=>cost(s)<=limit(s) ? 3 : cost(s)<=limit(s)+2 ? 2 : 1;

// Deal backwards from the last card. Each predecessor can take the first
// exposed card of the suffix. At a break the stock supplies that predecessor.
function deal(size,seed){
  const random=seededRandom(seed);
  const rank=()=>1+random(10);
  const piles=Array.from({length:columns.get(size)},()=>[]);
  const stock=[rank(),rank(),rank()];
  const route=[];
  const s={size,seed,generator,piles,stock,top:rank(),charge:0,history:[],moves:0,draws:0,hints:0};
  const runs=Array(limit(s)+1).fill(2);
  runs[0]=pearl;
  for(let left=size-2*runs.length-(pearl-2);left>0;left--) runs[random(runs.length)]++;
  const slots=Array.from({length:size},(_,i)=>i%piles.length);
  let up=random(2);
  while(runs.length){
    const count=runs.pop();
    for(let i=0;i<count;i++){
      const [col]=slots.splice(random(slots.length),1);
      piles[col].push(s.top);
      route.push(col);
      if(!random(4)) up=1-up;
      s.top=up ? higher(s.top) : lower(s.top);
    }
    if(runs.length){
      stock.push(s.top);
      route.push('draw');
      // Make the draw a natural break, with no adjacent card left to play.
      const options=[];
      for(let n=1;n<=10;n++){
        if(!piles.some(pile=>adjacent(n,pile.at(-1)))) options.push(n);
      }
      s.top=options.length ? options[random(options.length)] : rank();
    }
  }
  return {s,route:route.reverse()};
}

export const create=(size,seed)=>deal(size,seed).s;

export function play(s,action,wild=false){
  if(progress(s)[0]===s.size) return;
  const {top,charge}=s;
  if(action==='draw'){
    if(!s.stock.length) return;
    s.top=s.stock.pop();
    s.draws++;
    if(charge<pearl) s.charge=0;
  }else{
    const pile=Number.isInteger(action) && s.piles[action];
    if(!pile?.length) return;
    if(adjacent(top,pile.at(-1))) s.charge=Math.min(pearl,charge+1);
    else if(wild && charge===pearl) s.charge=0;
    else return;
    s.top=pile.pop();
  }
  s.history.push({action,top,charge});
  s.moves++;
  return action==='draw' ? 'place' : 'match';
}

export function undo(s){
  if(!s.moves) return;
  const {action,top,charge}=s.history.pop();
  if(action==='draw'){
    s.stock.push(s.top);
    s.draws--;
  }else s.piles[action].push(s.top);
  s.top=top;
  s.charge=charge;
  s.moves--;
  return 'undo';
}

export function canResume(s){
  if(!Number.isInteger(s.seed) || s.seed<0 || s.seed>0xffffffff ||
    !Number.isSafeInteger(s.hints) || s.hints<0 || !Array.isArray(s.history) ||
    s.history.length!==s.moves || s.moves>s.size+limit(s)+3) return false;
  // Replaying also verifies that undo cannot bring back impossible cards.
  const copy=create(s.size,s.seed);
  for(const move of s.history){
    if(move?.top!==copy.top || move.charge!==copy.charge || !play(copy,move.action,true)) return false;
  }
  return s.top===copy.top && s.charge===copy.charge && s.draws===copy.draws &&
    JSON.stringify(s.piles)===JSON.stringify(copy.piles) && JSON.stringify(s.stock)===JSON.stringify(copy.stock);
}

export function hasMatch(s){
  return s.piles.some(pile=>adjacent(s.top,pile.at(-1)));
}

export function lost(s){
  return !s.stock.length && s.charge<pearl && progress(s)[0]<s.size && !hasMatch(s);
}

export function hint(s){
  if(progress(s)[0]===s.size || lost(s)) return null;
  const {route}=deal(s.size,s.seed);
  if(s.history.every((move,i)=>move.action===route[i])) return route[s.moves];

  // Off the dealt route, prefer a long run. Bound the search even for
  // positions with many equivalent choices on a small phone.
  let budget=1500, best=-Infinity, suggestion=null;
  function visit(first,steps){
    const removed=progress(s)[0];
    const value=removed*10-s.draws;
    if(value>best){best=value;suggestion=first;}
    if(removed===s.size || steps===0 || --budget<=0) return;
    const actions=[],wild=[];
    s.piles.forEach((pile,i)=>{
      if(!pile.length) return;
      if(adjacent(s.top,pile.at(-1))) actions.push(i);
      else if(s.charge===pearl) wild.push(i);
    });
    if(s.stock.length) actions.push('draw');
    for(const action of actions.concat(wild)){
      play(s,action,true);
      visit(first ?? action,steps-1);
      undo(s);
      if(budget<=0) break;
    }
  }
  visit(null,8);
  return suggestion ?? 'draw';
}
