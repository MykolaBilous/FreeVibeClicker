import {seededRandom} from '../../random.js';
import {levelOpen,sizeRange} from '../../shared/campaign.js';
import {boards} from './boards.js';

export const generator=3;
export const baseSeed=37961;
export const range=sizeRange([1,2,3,4,5,6,7,8],6);
export const cost=s=>s.moves;
export const limit=s=>s.par+Math.ceil(s.par/5);
export const score=s=>cost(s)<=limit(s) ? 3 : cost(s)<=limit(s)*1.5 ? 2 : 1;

const colors=new Set('ROYGTBVPWC');

// Parking a gem uncovers a socket. Only filling a socket counts towards the goal.
export function progress(s){
  let placed=0,remaining=0;
  for(const {to} of s.history) if(to[0]<s.target.length) placed+=to.length;
  for(let i=0;i<s.target.length;i++) if(s.cells[i]!==s.target[i]) remaining++;
  return [placed,placed+remaining];
}

function neighbors(s,i,visit){
  const x=i%s.cols;
  for(let row=i-s.cols;row<=i+s.cols;row+=s.cols){
    for(let j=row-(x>0 ? 1 : 0);j<=row+(x<s.cols-1 ? 1 : 0);j++){
      if(j!==i && j>=0 && j<s.target.length) visit(j);
    }
  }
}

// Breadth first, so a partial transfer always starts at the tapped gem.
function flood(s,start,accept,seen=new Set()){
  const indices=[start];
  seen.add(start);
  for(const i of indices){
    neighbors(s,i,j=>{
      if(seen.has(j) || !accept(j)) return;
      indices.push(j);
      seen.add(j);
    });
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

const movable=(s,i)=>Number.isInteger(i) && colors.has(s.cells[i]) && s.cells[i]!==s.target[i];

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

// Find the largest connected patch per color. If a hole is open for this
// color, prefer an exact fit so that a hint won't split a larger group.
function patches(s,colors,include,offset=0,holes){
  const seen=new Set(), best=new Map();
  for(let n=0;n<s.target.length;n++){
    const i=(n+offset)%s.target.length;
    if(seen.has(i) || !include(i)) continue;
    const color=colors[i];
    const patch=flood(s,i,j=>colors[j]===color && include(j),seen);
    const previous=best.get(color),exact=holes?.get(color)?.length;
    if(!previous || patch.length===exact || (previous.length!==exact && previous.length<patch.length)){
      best.set(color,patch);
    }
  }
  return best;
}

// Aim the hand at a real gem near the middle of a patch, including for
// crescent shapes whose geometric center lies outside the patch.
function center(s,patch){
  let x=0,y=0;
  for(const i of patch){
    x+=i%s.cols;
    y+=Math.floor(i/s.cols);
  }
  return closest(s,patch,x/patch.length,y/patch.length);
}

function closest(s,patch,x,y){
  let best=Infinity,index;
  for(const i of patch){
    const d=(i%s.cols-x)**2+(Math.floor(i/s.cols)-y)**2;
    if(d<best){
      best=d;
      index=i;
    }
  }
  return index;
}

// The number of open sockets equals the number of gems in the tray.
// With no open sockets we can always park a group. Otherwise some group
// fits an open socket, even when the tray is completely full.
export function hint(s){
  const holes=patches(s,s.target,i=>s.cells[i]===null);
  const gems=patches(s,s.cells,i=>movable(s,i),0,holes);
  const first=s.target.length;
  if(!holes.size){
    let largest;
    for(const patch of gems.values()) if(!largest || patch.length>largest.length) largest=patch;
    if(s.level===1 && gems.has('R')) largest=gems.get('R');
    if(largest) return [center(s,largest),first];
    return;
  }
  let choice,best=0;
  for(const [color,patch] of holes){
    for(const source of [tray(s,first,color),gems.get(color)]){
      const count=Math.min(patch.length,source?.length ?? 0);
      if(count<=best) continue;
      best=count;
      choice=[source[0]>=first ? source[0] : center(s,source),center(s,patch)];
    }
  }
  return choice;
}

// Expand each patch outwards from an interior cell. Equal volumes make
// a color cycle reversible without changing the inventory of the picture.
function rotate(s,starts,count,available){
  const moved=[];
  for(const [k,start] of starts.entries()){
    const color=s.target[start];
    const area=flood(s,start,j=>s.target[j]===color && available(j));
    const incoming=s.target[starts.at(k-1)];
    for(const i of area.slice(0,count)){
      s.cells[i]=incoming;
      moved.push(i);
    }
  }
  return moved;
}

// Two equal heart-shaped groups make the first exchange easy to follow.
// These coordinates are specific to the 36-column kitten. A few edge
// positions overlap a painted highlight that normally stays fixed.
function tutorial(s){
  const heart=['.xx.xx.','xxxxxxx','.xxxxx.','..xxx..','...x...'];
  for(const [y,row] of heart.entries()) for(let x=0;x<row.length;x++){
    if(row[x]!=='x') continue;
    const forehead=(8+y)*s.cols+13+x;
    const chest=(24+y)*s.cols+13+x;
    s.target[forehead]=s.cells[chest]='O';
    s.target[chest]=s.cells[forehead]='R';
  }
}

function shuffle(s,random){
  if(s.level===1) return tutorial(s);
  const {target}=s;
  const border=new Set();
  const available=i=>colors.has(target[i]) && s.cells[i]===target[i] && !border.has(i);

  // Budget groups in the campaign, so even small pictures offer choices.
  // The builder and pre-update saves keep their original tile budget.
  const mixed=s.shuffleVersion===2;
  let groups=s.level===2 ? 3 : 4+Math.floor((s.level+5)/10);
  let tiles=mixed ? 0 : Math.round(target.filter(c=>colors.has(c)).length*(.08+.055*s.size));
  let repeat,previous=0;
  while(mixed ? groups>=2 : tiles>=12){
    const regions=patches(s,target,available,random(target.length));
    const cap=mixed ? 10+random(6) : 16+random(9);
    const preferred=regions.get(repeat);
    const weight=patch=>patch===preferred && patch.length>=8 ? cap+1 : Math.min(cap,patch.length);
    const order=[...regions.values()].sort((a,b)=>weight(b)-weight(a));
    if(order.length<2 || order[1].length<6) break;

    let cycle,count;
    if(mixed){
      // Carry a color across exchanges. A group of the right color can
      // fit only part of the open sockets, while another fits exactly.
      const three=groups%2 || (groups>=6 && random(2));
      cycle=order.slice(0,three && order[2]?.length>=6 ? 3 : 2);
      count=Math.min(cap,...cycle.map(patch=>patch.length));
      if(Math.abs(count-previous)<3 && count>=10) count=Math.max(7,previous-3);
      previous=count;
      const largest=cycle.reduce((a,b)=>a.length>=b.length ? a : b);
      repeat=target[largest[0]];
      groups-=cycle.length;
    }else{
      cycle=order.slice(0,tiles>=30 && order[2]?.length>=10 && random(3) ? 3 : 2);
      count=Math.min(Math.floor(tiles/cycle.length),weight(cycle.at(-1)));
      tiles-=count*cycle.length;
    }
    const starts=cycle.map(patch=>patch.length>count*2 ? patch[random(patch.length)] : center(s,patch));
    // Leave a one-cell margin between cycles. Two adjacent exchanges
    // would merge into oversized groups and leave loose single gems.
    for(const i of rotate(s,starts,count,available)) neighbors(s,i,j=>border.add(j));
  }
}

export function create(size,seed,level=null,options){
  return deal(size,seed,level,options,level>1);
}

function deal(size,seed,level,options,mixed){
  const random=seededRandom(seed);
  const chosen=level===null && Number.isInteger(options?.pattern) && !!boards[options.pattern];
  const pattern=level ? (level-1)%boards.length : chosen ? options.pattern : random(boards.length);
  const variant=level ? Math.floor((level-1)/boards.length) : random(4);
  const rows=boards[pattern],target=rows.join('').split('');
  const [trayCols,trayRows]=size<=2 ? [10,3] : [12,4];
  const s={generator,size,level,seed,pattern,variant,options:chosen ? {pattern} : null,
    cols:rows[0].length,rows:rows.length,trayCols,target,
    cells:target.concat(Array(trayRows*trayCols).fill(null)),moves:0,history:[]};
  if(mixed) s.shuffleVersion=2;
  shuffle(s,random);
  const preview={...s,cells:s.cells.slice(),history:[]};
  for(let step=hint(preview);step;step=hint(preview)) play(preview,...step);
  s.par=preview.moves;
  return s;
}

const validSeed=seed=>Number.isInteger(seed) && seed>=0 && seed<=0xffffffff;

export function canResume(s){
  if(s?.generator!==generator || !range.allows(s.size) || (s.level!==null && !levelOpen(s.level)) ||
    !validSeed(s.seed) || !Array.isArray(s.history) || s.moves!==s.history.length) return false;
  // Retain an unfinished campaign board, including its original star limit.
  const mixed=s.level>1 && (s.shuffleVersion!==undefined || s.moves===0);
  const board=deal(s.size,s.seed,s.level,s.options,mixed);
  if(s.moves>board.target.length*2) return false;
  for(const move of s.history){
    if(!play(board,move?.from?.[0],move?.to?.[0])) return false;
  }
  return Object.keys(board).every(key=>JSON.stringify(board[key])===JSON.stringify(s[key]));
}

// Both older board formats use different cell coordinates. Keep the player's
// completed levels, stars and builder choices when replacing those boards.
export function migrate(campaign){
  const legacy=s=>s?.generator===1 || s?.generator===2;
  for(const [level,board] of Object.entries(campaign.boards)){
    if(legacy(board)) delete campaign.boards[level];
  }
  const old=campaign.free;
  if(legacy(old) && range.allows(old.size) && validSeed(old.seed)){
    campaign.free=create(old.size,old.seed,null,old.options);
  }
}
