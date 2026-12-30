import {seededRandom} from '../../random.js';
import {levelOpen,sizeRange} from '../../shared/campaign.js';
import {patterns} from './patterns.js';

export const generator=2;
export const baseSeed=37961;
export const range=sizeRange([1,2,3,4,5,6,7,8],6);
export const progress=s=>[s.history.length,s.zones.length];

export function create(size,seed,level=null,options){
  const random=seededRandom(seed);
  const chosen=level===null && Number.isInteger(options?.pattern) && !!patterns[options.pattern];
  const pattern=level ? (level-1)%patterns.length : chosen ? options.pattern : random(patterns.length);
  const {layers}=patterns[pattern];
  const available=layers.map((_,i)=>i).filter(i=>layers[i].length===4);
  for(let i=available.length-1;i>0;i--){
    const j=random(i+1);
    [available[i],available[j]]=[available[j],available[i]];
  }
  const tutorial=level===1;
  // More difficult pages leave more panes unpainted. The same drawing
  // returns in a new colorway on each lap through the album.
  const zones=tutorial ? available.filter(i=>['R','P','W'].includes(layers[i][0])) :
    available.slice(0,Math.min(available.length,3+Math.ceil((available.length-3)*size/6)));
  const colors=tutorial ? ['R','P','W'] : [...new Set(zones.map(i=>layers[i][0]))];
  const variant=level ? Math.floor((level-1)/patterns.length) : random(4);
  return {generator,size,seed,level,pattern,options:chosen ? {pattern} : null,variant,zones,colors,
    moves:0,history:[]};
}

export const colorOf=(s,i)=>patterns[s.pattern].layers[i][0];
export const left=(s,color)=>s.zones.filter(i=>!s.history.includes(i) && colorOf(s,i)===color);
export function current(s){
  const last=s.history.at(-1);
  if(last!=null && left(s,colorOf(s,last)).length) return colorOf(s,last);
  return s.colors.find(color=>left(s,color).length);
}
export function paint(s,i){
  if(!s.zones.includes(i) || s.history.includes(i)) return false;
  s.history.push(i);
  s.moves++;
  return true;
}
export function undo(s){
  if(!s.moves) return;
  s.moves--;
  return s.history.pop();
}

// Returning to an unfinished color costs a star. Selecting a swatch,
// following a hint or touching a finished area never consumes a move.
export function score(s){
  const used=new Set();
  let previous,stars=3;
  for(const i of s.history){
    const color=colorOf(s,i);
    if(color!==previous && used.has(color)) stars--;
    used.add(color);
    previous=color;
  }
  return Math.max(1,stars);
}
export const cost=score;
export const limit=()=>3;

export function canResume(s){
  if(s?.generator!==generator || !range.allows(s.size) || (s.level!==null && !levelOpen(s.level)) ||
    !Number.isInteger(s.seed) || s.seed<0 || s.seed>0xffffffff || !Array.isArray(s.history)) return false;
  const board=create(s.size,s.seed,s.level,s.options);
  if(s.history.length>board.zones.length || !s.history.every(i=>paint(board,i))) return false;
  return Object.keys(board).every(key=>JSON.stringify(board[key])===JSON.stringify(s[key]));
}

// Preserve earned campaign progress and the chosen builder settings. Old
// sorting moves have no matching region in the new illustrations.
export function migrate(campaign){
  for(const [level,board] of Object.entries(campaign.boards)){
    if(board?.generator===1) delete campaign.boards[level];
  }
  const old=campaign.free;
  if(old?.generator===1 && range.allows(old.size)) campaign.free=create(old.size,old.seed,null,old.options);
}
