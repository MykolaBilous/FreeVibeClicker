import {seededRandom} from '../../random.js';
import {sizeRange} from '../../shared/campaign.js';
import {variant} from '../../shared/record-run.js';
import {pictures} from './art.js';

export const baseSeed=27183;
export const generator=2;
export const range=sizeRange(Array.from({length:50},(_,i)=>i+3),50);
range.record=range.open.filter(n=>n<=10);

// Smaller puzzles break up the increases before the final climb to 50×50.
const sizes=[
  3,4,5,6,7,6,7,8,9,10,
  9,10,11, 10,11,12, 11,12,13, 12,13,14, 13,14,15,
  16,14,15,16,17, 18,16,17,18,19, 20,18,19,20,21, 22,20,21,22,23, 24,22,23,24,25,
  26,27,25,26,27,28, 29,30,28,29,30,31, 32,33,31,32,33,34,
  35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50
];
range.stage=level=>sizes[level-1];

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

// The tray always holds every unplaced piece, even with a region selected.
// Turns are keyed by piece ID, independent of tray position and picture.
function deal(size,seed){
  const random=seededRandom(seed);
  const tray=Array.from({length:size*size},(_,i)=>i);
  for(let i=tray.length-1;i>0;i--){
    const j=random(i+1);
    [tray[i],tray[j]]=[tray[j],tray[i]];
  }
  // Keep the original draw order so earlier seeds still pick the same art.
  const turns=tray.map(()=>random(4));
  return {tray,turns,picture:random(pictures.length)};
}

export function create(size,seed,level,options){
  const {tray,turns,picture:drawn}=deal(size,seed);
  const picture=level ? (level-1)%pictures.length : options?.picture ?? drawn;
  const board={size,seed,generator,picture,tray,turns:turns.fill(0),rotation:false,zone:null,moves:0,mistakes:0,hints:0};
  if(size>=16 && !options?.style) board.style='painting';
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

// Keep the artwork selected in earlier saves, including the old two-way switch.
export function styleOf(s){
  if(s.style) return s.style;
  if(s.options?.style) return s.options.style;
  if(typeof s.glazed==='boolean') return s.glazed?'glass':'original';
  return s.size>=16?'vector':'original';
}

export function migrate(campaign){
  campaign.boards??={};
  for(const s of [...Object.values(campaign.boards),campaign.free,campaign.recordRun?.board]){
    if(!s || !range.allows(s.size)) continue;
    if(s.generator===1){
      s.zone=null;
      s.generator=generator;
    }else if(s.generator!==generator || s.rotation!==undefined) continue;
    s.turns=Array(s.size*s.size).fill(0);
    s.rotation=false;
  }
}

function fits(s,z){
  return Number.isInteger(z?.size) && z.size>=2 && z.size<s.size &&
    Number.isInteger(z.x) && z.x>=0 && z.x+z.size<=s.size &&
    Number.isInteger(z.y) && z.y>=0 && z.y+z.size<=s.size;
}

function inside(s,id,z=s.zone){
  if(!z) return true;
  const x=id%s.size, y=Math.floor(id/s.size);
  return x>=z.x && x<z.x+z.size && y>=z.y && y<z.y+z.size;
}

export const pool=s=>s.zone ? s.tray.filter(id=>inside(s,id)) : s.tray;

// Count against the full tray even when a different square is active.
export function placedInZone(s,z){
  if(!fits(s,z)) return null;
  let placed=z.size*z.size;
  for(const id of s.tray) if(inside(s,id,z)) placed--;
  return placed;
}

export const validZone=(s,z)=>placedInZone(s,z)===0;

export function setZone(s,z,confirmedCount=0){
  if(lost(s) || !s.tray.length) return false;
  const count=z===null ? 0 : placedInZone(s,z);
  if(count===null || count!==confirmedCount) return false;
  if(count){
    // Replay the seeded deal for just the returned pieces. Existing tray
    // pages and manual turns stay intact.
    const original=deal(s.size,s.seed);
    const loose=new Set(s.tray);
    for(const id of original.tray){
      if(!inside(s,id,z) || loose.has(id)) continue;
      s.tray.push(id);
      s.turns[id]=s.rotation ? original.turns[id] : 0;
    }
    s.moves-=count;
  }
  s.zone=z && {x:z.x,y:z.y,size:z.size};
  return true;
}

export function setRotation(s,enabled){
  if(typeof enabled!=='boolean' || enabled===s.rotation || lost(s) || !s.tray.length) return false;
  s.rotation=enabled;
  if(enabled){
    const {turns}=deal(s.size,s.seed);
    for(const id of s.tray) s.turns[id]=turns[id];
  }else s.turns.fill(0);
  return true;
}

export function rotate(s,id){
  if(!s.rotation || lost(s) || !inside(s,id) || !s.tray.includes(id)) return false;
  s.turns[id]=(s.turns[id]+1)%4;
  return true;
}

export function place(s,id,cell){
  const index=s.tray.indexOf(id);
  if(index<0 || lost(s) || !inside(s,id) || !inside(s,cell) || !s.tray.includes(cell)) return false;
  if(id===cell && s.turns[id]!==0) return false;
  s.moves++;
  if(id!==cell){
    s.mistakes++;
    return false;
  }
  s.turns[id]=0;
  s.tray.splice(index,1);
  if(s.zone && !s.tray.some(other=>inside(s,other))) s.zone=null;
  return true;
}

export function hint(s,id){
  if(s.record || !inside(s,id) || !s.tray.includes(id)) return false;
  s.hints++;
  return true;
}

export const progress=s=>[s.size*s.size-s.tray.length,s.size*s.size];
export const cost=s=>s.record ? s.mistakes : s.mistakes+s.hints;
export const limit=s=>s.record ? s.size : null;
export function score(s){
  const count=s.size*s.size;
  if(!s.hints && s.mistakes<=(s.size>8 ? Math.floor(count/50) : 0)) return 3;
  return cost(s)<=Math.ceil(count/4) ? 2 : 1;
}

export function canResume(s){
  if(s?.generator!==generator || !range.allows(s.size) || lost(s)) return false;
  const count=s.size*s.size;
  const valid=n=>Number.isSafeInteger(n) && n>=0;
  if(!Array.isArray(s.tray) || !s.tray.length || s.tray.length>count) return false;
  const remaining=new Set(s.tray);
  return valid(s.seed) && s.seed<=0xffffffff && valid(s.picture) && s.picture<pictures.length &&
    (s.options?.picture===undefined || s.options.picture===s.picture) &&
    ['original','glass','vector','painting'].includes(styleOf(s)) &&
    remaining.size===s.tray.length && s.tray.every(id=>valid(id) && id<count) &&
    typeof s.rotation==='boolean' && Array.isArray(s.turns) && s.turns.length===count &&
    s.turns.every((turn,id)=>turn===0 || (s.rotation && valid(turn) && turn<=3 && remaining.has(id))) &&
    (s.zone===null || (fits(s,s.zone) && s.tray.some(id=>inside(s,id)))) &&
    (s.record===undefined || (s.record===true && range.record.includes(s.size) && s.hints===0)) &&
    valid(s.hints) && valid(s.mistakes) && valid(s.moves) &&
    s.moves-s.mistakes===count-s.tray.length;
}
