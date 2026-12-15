import {seededRandom} from '../../random.js';

export const lastLevel = 30;
export function deal(level) {
  if (level === 1) return [1,1,0, 2,2,1, 3,3,2, 3,0,0];
  const kinds = level <= 4 ? 3 : level <= 11 ? 5 : level <= 20 ? 7 : 9;
  return shuffle(kinds,9127+level,level);
}

export function freeDeal(size,seed) {
  return shuffle(size-1,seed,seed%9);
}

function shuffle(kinds,seed,offset) {
  const random = seededRandom(seed);
  const slots = Array.from({length: kinds*3}, (_, i) => 1 + (i % kinds + offset) % 9);
  // Keep one spare shelf. Even a completely scattered triple can be collected there.
  do {
    for (let i = slots.length-1; i > 0; i--) {
      const j = random(i+1);
      [slots[i], slots[j]] = [slots[j], slots[i]];
    }
  } while (slots.some((item,i) => i%3 === 0 && item === slots[i+1] && item === slots[i+2]));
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

// Move budgets for the fixed deals, checked by playing each board in tests/shop.mjs.
const budgets = [
  3,8,5,4,11,10,8,9,12,7,
  8,15,17,14,15,15,13,15,16,15,
  19,20,18,19,17,16,18,18,20,16
];
export const target = level => budgets[level-1];
export const score = ({level,moves}) => moves <= target(level) ? 3 : moves <= target(level)+3 ? 2 : 1;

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
