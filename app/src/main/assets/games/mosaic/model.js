import {seededRandom} from '../../random.js';
import {levelOpen,sizeRange} from '../../shared/campaign.js';
import {patterns} from './patterns.js';

export const generator=1;
export const baseSeed=37961;
export const range=sizeRange([1,2,3,4,5,6,7,8],6);
export const cost=s=>s.moves+s.hints;
export const limit=s=>s.par+Math.ceil(s.par/5);
export const score=s=>cost(s)<=limit(s) ? 3 : cost(s)<=limit(s)*1.5 ? 2 : 1;

export function progress(s){
  let done=0,total=0;
  for(let i=0;i<s.target.length;i++){
    if(s.target[i]==='.') continue;
    total++;
    if(s.cells[i]===s.target[i]) done++;
  }
  return [done,total];
}

// The HUD counts only the gems the player needs to place. Moving a group
// to the tray uncovers sockets but doesn't complete any of them.
export function placements(s){
  const [done,total]=progress(s);
  let placed=0;
  for(const {to} of s.history) if(to[0]<s.target.length) placed+=to.length;
  return [placed,placed+total-done];
}

// Breadth first, so a partial transfer always starts at the tapped gem.
function flood(s,start,accept,seen=new Set()){
  const indices=[start];
  seen.add(start);
  for(const i of indices){
    const x=i%s.cols;
    for(let row=i-s.cols;row<=i+s.cols;row+=s.cols){
      for(let j=row-(x>0 ? 1 : 0);j<=row+(x<s.cols-1 ? 1 : 0);j++){
        if(j<0 || j>=s.target.length || seen.has(j) || !accept(j)) continue;
        indices.push(j);
        seen.add(j);
      }
    }
  }
  return indices;
}

// The tray occupies the tail of cells. Its slots are not bound to a color.
function tray(s,start,color){
  const first=s.target.length, count=s.cells.length-first;
  const slots=[];
  for(let n=0;n<count;n++){
    const i=first+(start-first+n)%count;
    if(s.cells[i]===color) slots.push(i);
  }
  return slots;
}

const movable=(s,i)=>Number.isInteger(i) && !!s.cells[i] && s.cells[i]!==s.target[i];

export function group(s,i){
  if(!movable(s,i)) return [];
  const color=s.cells[i];
  if(i>=s.target.length) return tray(s,i,color);
  return flood(s,i,j=>s.cells[j]===color && s.target[j]!==color);
}

export function destinations(s,i){
  if(!movable(s,i)) return [];
  const result=[];
  for(let j=0;j<s.cells.length;j++){
    if(s.cells[j]!==null) continue;
    if(j<s.target.length ? s.target[j]===s.cells[i] : i<s.target.length) result.push(j);
  }
  return result;
}

export function play(s,from,to){
  if(!destinations(s,from).includes(to)) return;
  const color=s.cells[from], sources=group(s,from);
  const holes=to>=s.target.length ? tray(s,to,null) :
    flood(s,to,j=>s.cells[j]===null && s.target[j]===color);
  const n=Math.min(sources.length,holes.length);
  const move={from:sources.slice(0,n),to:holes.slice(0,n),color};
  for(const i of move.from) s.cells[i]=null;
  for(const i of move.to) s.cells[i]=color;
  s.history.push(move);
  s.moves++;
  return move;
}

export function undo(s){
  const move=s.history.pop();
  if(!move) return;
  for(const i of move.to) s.cells[i]=null;
  for(const i of move.from) s.cells[i]=move.color;
  s.moves--;
  return 'undo';
}

// Find the largest connected patch per color. Shared by the deal and hints.
function patches(s,colors,include,offset=0){
  const seen=new Set(), best=new Map();
  for(let n=0;n<s.target.length;n++){
    const i=(n+offset)%s.target.length;
    if(seen.has(i) || !include(i)) continue;
    const color=colors[i];
    const patch=flood(s,i,j=>colors[j]===color && include(j),seen);
    if(!best.has(color) || best.get(color).length<patch.length) best.set(color,patch);
  }
  return best;
}

// Every empty socket has a matching gem somewhere, even with a full tray.
// A move either locks at least one gem or parks it until its socket is open.
export function hint(s){
  const gems=patches(s,s.cells,i=>movable(s,i));
  const holes=patches(s,s.target,i=>s.cells[i]===null);
  const first=s.target.length;
  let choice, best=0;
  if(!holes.size){
    for(const patch of gems.values()){
      if(patch.length<=best) continue;
      best=patch.length;
      choice=[patch[0],first];
    }
    return choice;
  }
  for(const [color,patch] of holes){
    for(const source of [tray(s,first,color),gems.get(color)]){
      const count=Math.min(patch.length,source?.length ?? 0);
      if(count<=best) continue;
      best=count;
      choice=[source[0],patch[0]];
    }
  }
  return choice;
}

// Rotate equal-sized pieces of different colors. The dark outline and tiny
// details remain readable until the larger interior patches are exhausted.
function shuffle(s,random){
  const [total]=progress(s);
  let left=s.level===1 ? 21 : Math.round(total*(.19+.065*s.size));
  while(left>=2){
    const available=patches(s,s.target,i=>s.target[i]!=='.' && s.target[i]===s.cells[i],random(s.target.length));
    const weight=a=>s.target[a[0]]==='K' ? Math.min(3,a.length) : a.length;
    const order=[...available.values()].sort((a,b)=>weight(b)-weight(a));
    if(order.length<2) break;
    const cycle=order.slice(0,order.length>=3 && left>=9 && (s.level===1 || random(2)) ? 3 : 2);
    const n=Math.min(Math.floor(left/cycle.length),s.level===1 ? 7 : 4+random(6),...cycle.map(a=>a.length));
    for(const [k,patch] of cycle.entries()){
      for(let j=0;j<n;j++) s.cells[patch[j]]=s.target[cycle.at(k-1)[j]];
    }
    left-=n*cycle.length;
  }
}

export function create(size,seed,level=null,options){
  const random=seededRandom(seed);
  const chosen=level===null && Number.isInteger(options?.pattern) && !!patterns[options.pattern];
  const pattern=level ? (level-1)%patterns.length : chosen ? options.pattern : random(patterns.length);
  const {rows}=patterns[pattern];
  const target=rows.join('').split('');
  const trayRows=Math.min(4,1+Math.ceil(size/2)), trayCols=6+trayRows;
  const s={generator,size,level,seed,pattern,options:chosen ? {pattern} : null,cols:rows[0].length,rows:rows.length,trayCols,
    target,cells:target.concat(Array(trayRows*trayCols).fill(null)),moves:0,hints:0,history:[]};
  shuffle(s,random);
  const preview={...s,cells:s.cells.slice(),history:[]};
  for(let step=hint(preview);step;step=hint(preview)) play(preview,...step);
  s.par=preview.moves;
  return s;
}

export function canResume(s){
  if(s?.generator!==generator || !range.allows(s.size) || (s.level!==null && !levelOpen(s.level)) ||
    !Number.isInteger(s.seed) || s.seed<0 || s.seed>0xffffffff || !Number.isSafeInteger(s.hints) || s.hints<0 ||
    !Array.isArray(s.history) || s.moves!==s.history.length) return false;
  const board=create(s.size,s.seed,s.level,s.options);
  if(s.moves>board.target.length*2) return false;
  for(const move of s.history){
    if(!play(board,move?.from?.[0],move?.to?.[0])) return false;
  }
  board.hints=s.hints;
  return Object.keys(board).every(key=>JSON.stringify(board[key])===JSON.stringify(s[key]));
}
