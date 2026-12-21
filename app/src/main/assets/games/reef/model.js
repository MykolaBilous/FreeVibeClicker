import {seededRandom} from '../../random.js';
import {sizeRange} from '../../shared/campaign.js';

export const baseSeed=34103;
export const generator=2;
export const range=sizeRange([6,7,8,9,10,11,12,13,14,15,16],15);
range.stage=level=>level<=10 ? 6+Math.floor((level-1)/2) : 10+Math.ceil((level-10)*5/74);

function shuffle(items,random){
  for(let i=items.length-1;i>0;i--){
    const j=random(i+1);
    [items[i],items[j]]=[items[j],items[i]];
  }
  return items;
}

export function create(size,seed){
  const random=seededRandom(seed);
  const groups=shuffle([0,1,2,3],random).slice(0,Math.ceil(size/4));
  const species=shuffle(groups.flatMap(g=>[0,1,2,3].map(rank=>4*g+rank)),random).slice(0,size);
  const difference=size>=8 && !!random(2);
  const target=(difference ? 5 : 9)+random(3);
  const cards=[], clues=[];
  const piles=Array.from({length:size<10 ? 6 : 8},()=>[]);
  // Deal complete pairs backwards. The last two pairs use four distinct piles,
  // giving the player a choice at the opening and a solution at every depth.
  while(species.length){
    const order=shuffle([...piles.keys()],random).sort((a,b)=>piles[a].length-piles[b].length);
    const batch=species.length%2 ? 1 : 2;
    for(let k=0;k<batch;k++){
      const face=species.pop(), low=1+face%4;
      const numbers=shuffle([low,difference ? low+target : target-low],random);
      for(let side=0;side<2;side++){
        piles[order[2*k+side]].push(cards.length);
        cards.push(face);
        clues.push(numbers[side]);
      }
    }
  }
  const s={size,seed,generator,cards,clues,piles,target,difference,found:[],open:[],moves:0,misses:0,hints:0,dives:0};
  s.optimal=divePlan(s).remaining;
  return s;
}

export function tops(s){
  return s.piles.map(pile=>pile.findLast(i=>!s.found.includes(s.cards[i])) ?? -1);
}
export const crest=face=>Math.floor(face/4);
export function matches(s,a,b){
  if(a===b || crest(s.cards[a])!==crest(s.cards[b])) return false;
  const x=s.clues[a], y=s.clues[b];
  return (s.difference ? Math.abs(x-y) : x+y)===s.target;
}

export function currentPiles(s){
  const last=s.found.at(-1);
  return s.piles.map(p=>p.some(i=>s.cards[i]===last));
}

// A species becomes available once both of its cards have been uncovered.
// Minimize new dives over the remaining removal orders, with the last species
// determining which piles carry the current into the next move.
function divePlan(s){
  const covers=new Map(), locations=new Map();
  for(const [slot,pile] of s.piles.entries()){
    let above=0;
    for(const i of [...pile].reverse()){
      const face=s.cards[i];
      covers.set(face,(covers.get(face) ?? 0)|above);
      locations.set(face,(locations.get(face) ?? 0)|(1<<slot));
      above|=1<<face;
    }
  }
  const memo=new Map();
  function search(mask,previous){
    const key=mask*17+previous+1;
    if(memo.has(key)) return memo.get(key);
    let remaining=Infinity, first;
    for(const [face,required] of covers){
      if((mask & (1<<face)) || (required & ~mask)) continue;
      const dive=(locations.get(previous) & locations.get(face)) ? 0 : 1;
      const cost=dive+search(mask|(1<<face),face).remaining;
      if(cost<remaining){remaining=cost;first=face;}
    }
    const result={remaining:first===undefined ? 0 : remaining,first};
    memo.set(key,result);
    return result;
  }
  const mask=s.found.reduce((bits,face)=>bits|(1<<face),0);
  return search(mask,s.found.at(-1) ?? -1);
}

export function flip(s,i){
  if(!Number.isInteger(i) || i<0 || s.open.length===2 || !tops(s).includes(i)) return;
  if(s.open[0]===i){
    s.open=[];
    return 'place';
  }
  s.moves++;
  s.open.push(i);
  if(s.open.length===1) return 'place';
  if(!matches(s,s.open[0],i)){
    s.misses++;
    return 'arrowBump';
  }
  const current=currentPiles(s);
  const continued=s.piles.some((pile,k)=>current[k] && s.open.some(card=>pile.includes(card)));
  if(!continued) s.dives++;
  s.found.push(s.cards[i]);
  s.open=[];
  return 'match';
}

export function hint(s){
  const available=tops(s).filter(i=>i>=0);
  const selected=s.open[0];
  if(selected!==undefined){
    const mate=available.find(j=>matches(s,selected,j));
    if(mate!==undefined) return [selected,mate];
  }
  const face=divePlan(s).first;
  return available.filter(i=>s.cards[i]===face);
}

export const progress=s=>[s.found.length,s.size];
export const limit=s=>s.optimal;
export const cost=s=>s.dives+s.misses+s.hints;
export const score=s=>cost(s)<=s.optimal ? 3 : cost(s)<=s.optimal+Math.ceil(s.size/3) ? 2 : 1;
