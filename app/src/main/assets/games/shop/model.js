import {campaignLength,campaignStage} from '../../shared/campaign.js';
import {seededRandom} from '../../random.js';

export const shelfSizes = Array.from({length:24},(_,i)=>4+2*i);
export const squareSize = 50*50;
export const freeSizes = [...shelfSizes,squareSize];
export const columnsFor = size => size===squareSize ? 50 : size<=12 ? 2 : size<=24 ? 4 : size<=36 ? 6 : 8;
export const tripleCount = size => size===squareSize ? size-100 : size-1;
export const shelfCount = level => campaignStage(level,shelfSizes);
export {campaignLength as lastLevel};
export function deal(level) {
  const kinds = shelfCount(level)-1;
  if (level === 1) return [1,1,0, 2,2,1, 3,3,2, 3,0,0];
  return shuffle(kinds,9127+level,level);
}

export function freeDeal(size,seed) {
  if (!freeSizes.includes(size)) throw new RangeError('Invalid shelf count');
  if (size!==squareSize) return shuffle(size-1,seed,seed);
  // Leave one spare shelf in every 5 × 5 region, including the starting view.
  const items = shuffle(tripleCount(size),seed,seed);
  let index=0;
  return Array.from({length:size*3},(_,i)=>{
    const shelf=Math.floor(i/3);
    return shelf%5===2 && Math.floor(shelf/50)%5===2 ? 0 : items[index++];
  });
}

function shuffle(kinds,seed,offset) {
  const random = seededRandom(seed);
  // Retain the original nine-item rotation for existing free-play seeds.
  const variety = kinds<=9 ? 9 : 21;
  const slots = Array.from({length: kinds*3}, (_, i) => 1 + (i % kinds + offset) % variety);
  // Keep one spare shelf. Even a completely scattered triple can be collected there.
  function mix() {
    for (let i=slots.length-1;i>0;i--) {
      const j=random(i+1);
      [slots[i],slots[j]]=[slots[j],slots[i]];
    }
  }
  mix();
  // Keep seed compatibility on the original sizes. Large layouts with repeated
  // products repair each ready-made triple instead of retrying the whole board.
  const triple = i => slots[i]===slots[i+1] && slots[i]===slots[i+2];
  if (kinds<=21) {
    while (slots.some((_,i)=>i%3===0 && triple(i))) mix();
  } else {
    for (let i=0;i<slots.length;i+=3) {
      if (!triple(i)) continue;
      const j=slots.findIndex((item,j)=>item!==slots[i] && !slots.slice(j-j%3,j-j%3+3).includes(slots[i]));
      [slots[i],slots[j]]=[slots[j],slots[i]];
    }
  }
  // Start with a reachable empty shelf on the larger standard boards.
  if (kinds>21 && kinds<50) {
    const columns=columnsFor(kinds+1);
    const middle=columns*Math.floor(Math.ceil((kinds+1)/columns)/2)+columns/2;
    slots.splice(middle*3,0,0,0,0);
    return slots;
  }
  return slots.concat(0,0,0);
}

export function move(slots, from, to) {
  const item = slots[from], start = to - to%3;
  if (!item || slots[to] !== 0 || Math.floor(from/3) === Math.floor(to/3)) return null;
  const next = slots.slice();
  next[from] = 0;
  next[to] = item;
  if (next.slice(start,start+3).every(value => value === item)) next.fill(0,start,start+3);
  return next;
}

// Unfinished saves from the original campaign keep their original goals.
const legacyBudgets = [
  3,8,5,4,11,10,8,9,12,7,
  8,15,17,14,15,15,13,15,16,15,
  19,20,18,19,17,16,18,18,20,16
];
export function campaignBoard(level,saved) {
  if (saved?.moves) {
    saved.budget ??= legacyBudgets[level-1] ?? target(level);
    return saved;
  }
  return {slots:deal(level),moves:0,history:[],budget:target(level)};
}

// Calculate the three-star limit from a playable solution for each fixed deal.
export function target(level) {
  let slots=deal(level), steps=0;
  while (slots.some(Boolean)) {
    const {from,to}=suggestMove(slots);
    slots=move(slots,from,to);
    if (++steps>3*shelfCount(level)) throw new Error('Unsolved shop level '+level);
  }
  return steps;
}

export function score({level,moves,budget=target(level)}) {
  return moves<=budget ? 3 : moves<=budget+3 ? 2 : 1;
}

// Prefer to finish a triple, then make space next to a pair. If all items
// are scattered, a shelf with room for two makes the best starting point.
export function suggestMove(slots) {
  let best;
  for (let i=0; i<slots.length; i+=3) {
    const shelf = slots.slice(i,i+3);
    const empty = shelf.filter(x=>!x).length;
    for (const item of new Set(shelf.filter(Boolean))) {
      const count = shelf.filter(x=>x===item).length;
      if (count===1 && !empty) continue;
      const rank = 3*count + empty;
      if (best && best.rank>=rank) continue;
      const outside = j=>j<i || j>=i+3;
      if (!empty) {
        const from = i+shelf.findIndex(x=>x!==item);
        best = {rank,from,to:slots.indexOf(0)};
      } else {
        const from = slots.findIndex((x,j)=>x===item && outside(j));
        best = {rank,from,to:i+shelf.indexOf(0)};
      }
    }
  }
  if (best) return {from:best.from,to:best.to};
  // All occupied shelves are full and mixed.
  if (slots.some(Boolean)) return {from:slots.findIndex(Boolean),to:slots.indexOf(0)};
  return null;
}
