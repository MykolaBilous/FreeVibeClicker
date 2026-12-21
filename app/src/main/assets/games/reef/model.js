import {seededRandom} from '../../random.js';
import {sizeRange} from '../../shared/campaign.js';

export const baseSeed=34103;
export const generator=3;
const widths=new Map([[8,4],[10,4],[12,4],[15,5],[18,6],[21,6],[24,6],[28,7],[32,8]]);
export const range=sizeRange([...widths.keys()],24);
export function canResume(s){
  return s.cols===widths.get(s.size) && s.rows*s.cols===2*s.size &&
    Array.isArray(s.cards) && s.cards.length===2*s.size &&
    Number.isInteger(s.found) && s.found===s.cards.filter(face=>face===null).length/2 &&
    (s.selected===null || Number.isInteger(s.selected) && s.cards[s.selected]!=null);
}
range.stage=level=>level<=3 ? 8 : level<=6 ? 10 : level<=10 ? 12 :
  level<=24 ? 15 : level<=44 ? 18 : level<=64 ? 21 : 24;

function shuffle(items,random){
  for(let i=items.length-1;i>0;i--){
    const j=random(i+1);
    [items[i],items[j]]=[items[j],items[i]];
  }
}

// Coordinates include a one-cell lane outside the board. A path of at most
// two bends has either a shared middle row or a shared middle column.
export function link(s,a,b){
  const {cards,cols,rows}=s;
  if(a===b || cards[a]==null || cards[a]!==cards[b]) return null;
  const start=[a%cols,Math.floor(a/cols)], end=[b%cols,Math.floor(b/cols)];
  function clear([x,y],[u,v]){
    const dx=Math.sign(u-x),dy=Math.sign(v-y);
    while(x!==u || y!==v){
      x+=dx;y+=dy;
      if(x<0 || x>=cols || y<0 || y>=rows) continue;
      const cell=y*cols+x;
      if(cell!==b && cards[cell]!==null) return false;
    }
    return true;
  }
  let best=null, shortest=Infinity;
  function check(first,second){
    if(!clear(start,first) || !clear(first,second) || !clear(second,end)) return;
    const points=[start,first,second,end];
    let length=0;
    for(let i=1;i<points.length;i++){
      length+=Math.abs(points[i][0]-points[i-1][0])+Math.abs(points[i][1]-points[i-1][1]);
    }
    if(length<shortest){
      shortest=length;
      best=points.filter(([x,y],i)=>!i || x!==points[i-1][0] || y!==points[i-1][1]);
    }
  }
  for(let x=-1;x<=cols;x++) check([x,start[1]],[x,end[1]]);
  for(let y=-1;y<=rows;y++) check([start[0],y],[end[0],y]);
  return best;
}

export function hint(s,first=s.selected){
  for(let i=0;i<s.cards.length;i++){
    if(s.cards[i]===null || (first!==null && i!==first)) continue;
    for(let j=0;j<s.cards.length;j++) if(link(s,i,j)) return [i,j];
  }
  return first===null ? [] : hint(s,null);
}

function settle(s){
  if(!s.gravity) return;
  for(let x=0;x<s.cols;x++){
    let dest=x+(s.rows-1)*s.cols;
    for(let i=dest;i>=0;i-=s.cols){
      if(s.cards[i]===null) continue;
      const face=s.cards[i];
      s.cards[i]=null;
      s.cards[dest]=face;
      dest-=s.cols;
    }
  }
}

function removePair(s,a,b){
  s.cards[a]=s.cards[b]=null;
  settle(s);
}

// Check a complete play-through before dealing. After a player creates a
// dead end, keep the gaps and place a matching pair on two exposed edges.
function canClear(s){
  const copy={...s,cards:s.cards.slice()};
  for(let n=0;n<s.size;n++){
    const pair=hint(copy);
    if(!pair.length) return false;
    removePair(copy,...pair);
  }
  return true;
}

export function create(size,seed){
  const random=seededRandom(seed);
  const faces=Array.from({length:16},(_,i)=>i);
  shuffle(faces,random);
  const types=Math.min(16,Math.ceil(size*.70));
  const cards=Array.from({length:size},(_,i)=>faces[i%types]).flatMap(face=>[face,face]);
  const cols=widths.get(size);
  const s={size,seed,generator,cards,cols,rows:2*size/cols,gravity:size>=10 && (size===10 || random(3)!==0),
    selected:null,found:0,moves:0,misses:0,hints:0,shuffles:0};
  let best=null, fewest=Infinity;
  for(let attempt=0;attempt<64;attempt++){
    shuffle(cards,random);
    let neighbors=0;
    for(let i=0;i<cards.length;i++){
      if(i%cols && cards[i-1]===cards[i]) neighbors++;
      if(cards[i+cols]===cards[i]) neighbors++;
    }
    if(neighbors>=fewest || !canClear(s)) continue;
    // Prefer deals with a choice of openings and a reason to use the outer lane.
    let choices=0;
    for(let i=0;i<cards.length;i++){
      for(let j=i+1;j<cards.length;j++) if(link(s,i,j)) choices++;
    }
    if(choices<2 || choices===neighbors) continue;
    if(neighbors<=1) return s;
    best=cards.slice();
    fewest=neighbors;
  }
  if(best) return {...s,cards:best};
  // Horizontal pairs clear from the bottom even with gravity. Odd-width
  // boards have an even number of rows and use vertical pairs instead.
  const deck=Array.from({length:size},(_,i)=>faces[i%types]);
  shuffle(deck,random);
  const step=cols%2 ? cols : 1;
  for(let i=0;i<cards.length;i++){
    if(Math.floor(i/step)%2===0) cards[i]=cards[i+step]=deck.pop();
  }
  return s;
}

function rescue(s){
  const occupied=s.cards.flatMap((face,i)=>face===null ? [] : [i]);
  const random=seededRandom(s.seed+ ++s.shuffles);
  const values=occupied.map(i=>s.cards[i]);
  shuffle(values,random);
  // The first two occupied cells can always link via the upper lane or
  // through the empty cells between them.
  const mate=values.indexOf(values[0],1);
  [values[1],values[mate]]=[values[mate],values[1]];
  occupied.forEach((i,k)=>{s.cards[i]=values[k];});
}

export function pick(s,i){
  if(!Number.isInteger(i) || s.cards[i]==null) return;
  const a=s.selected;
  s.moves++;
  if(a===null || a===i){
    s.selected=a===null ? i : null;
    return 'place';
  }
  if(s.cards[a]!==s.cards[i]){
    s.selected=i;
    return 'place';
  }
  s.selected=null;
  if(!link(s,a,i)){
    s.misses++;
    return 'arrowBump';
  }
  removePair(s,a,i);
  s.found++;
  if(s.found<s.size && !hint(s).length) rescue(s);
  return 'match';
}

export const progress=s=>[s.found,s.size];
export const limit=s=>Math.floor(s.size/8);
export const cost=s=>s.misses+s.hints;
export const score=s=>cost(s)<=limit(s) ? 3 : cost(s)<=Math.ceil(s.size/2) ? 2 : 1;
