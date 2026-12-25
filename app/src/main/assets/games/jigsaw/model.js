import {seededRandom} from '../../random.js';
import {sizeRange} from '../../shared/campaign.js';
import {variant} from '../../shared/record-run.js';
import {pictures} from './art.js';

export const baseSeed=27183;
export const generator=1;
export const range=sizeRange([3,4,5,6,7,8,9,10],8);

// Index pieces by their destination, row by row. Each interior seam is
// chosen once: a tab (+1) on one piece is a socket (-1) on its neighbor.
export function edges(size,seed){
  const random=seededRandom(seed);
  const seam=()=>random(2) ? 1 : -1;
  const pieces=[];
  for(let i=0;i<size*size;i++){
    const top=i<size ? 0 : -pieces[i-size][2];
    const right=i%size===size-1 ? 0 : seam();
    const bottom=i>=size*(size-1) ? 0 : seam();
    const left=i%size===0 ? 0 : -pieces[i-1][1];
    pieces.push([top,right,bottom,left]);
  }
  return pieces;
}

// The tray is the entire mutable layout. Every piece missing from it is
// already locked in place. The cut can always be rebuilt from the seed.
export function create(size,seed,level,options){
  const random=seededRandom(seed);
  const tray=Array.from({length:size*size},(_,i)=>i);
  for(let i=tray.length-1;i>0;i--){
    const j=random(i+1);
    [tray[i],tray[j]]=[tray[j],tray[i]];
  }
  const picture=level ? (level-1)%pictures.length : options?.picture ?? random(pictures.length);
  const board={size,seed,generator,picture,tray,moves:0,mistakes:0,hints:0};
  if(options) board.options=options;
  return board;
}

export function recordBoard({size,seed,series,streak}){
  const board=create(size,seed);
  board.record=true;
  board.picture=variant(series,streak,pictures.map((_,i)=>i));
  return board;
}

export const lost=s=>s.record===true && s.mistakes>=s.size;

export function place(s,id,cell){
  const index=s.tray.indexOf(id);
  if(index<0 || lost(s) || !s.tray.includes(cell)) return false;
  s.moves++;
  if(id!==cell){
    s.mistakes++;
    return false;
  }
  s.tray.splice(index,1);
  return true;
}

export function hint(s,id){
  if(s.record || !s.tray.includes(id)) return false;
  s.hints++;
  return true;
}

export const progress=s=>[s.size*s.size-s.tray.length,s.size*s.size];
export const cost=s=>s.record ? s.mistakes : s.mistakes+s.hints;
export const limit=s=>s.record ? s.size : null;
export const score=s=>cost(s)===0 ? 3 : cost(s)<=Math.ceil(s.size*s.size/4) ? 2 : 1;

export function canResume(s){
  if(s?.generator!==generator || !range.allows(s.size) || lost(s)) return false;
  const count=s.size*s.size;
  const valid=n=>Number.isSafeInteger(n) && n>=0;
  return valid(s.seed) && s.seed<=0xffffffff && valid(s.picture) && s.picture<pictures.length &&
    (!s.options || s.options.picture===s.picture) &&
    Array.isArray(s.tray) && s.tray.length>0 && s.tray.length<=count &&
    new Set(s.tray).size===s.tray.length && s.tray.every(id=>valid(id) && id<count) &&
    (s.record===undefined || (s.record===true && s.hints===0)) &&
    valid(s.hints) && valid(s.mistakes) && valid(s.moves) &&
    s.moves-s.mistakes===count-s.tray.length;
}
