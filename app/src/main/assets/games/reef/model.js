import {seededRandom} from '../../random.js';
import {sizeRange} from '../../shared/campaign.js';

export const baseSeed = 34103;
export const range = sizeRange([3,4,5,6,8,10,12,14,15,18,20],15);

function shuffle(items, random) {
  for (let i = items.length-1; i > 0; i--) {
    const j = random(i+1);
    [items[i],items[j]] = [items[j],items[i]];
  }
  return items;
}

export function create(size, seed) {
  const random = seededRandom(seed);
  const faces = shuffle(Array.from({length:20}, (_,i)=>i), random).slice(0,size);
  return {size,seed,generator:1, cards:shuffle([...faces,...faces],random),
    found:[], open:[], moves:0, misses:0, hints:0};
}

export function flip(s, i) {
  if (!Number.isInteger(i) || i<0 || i>=s.cards.length || s.open.length===2 ||
      s.open.includes(i) || s.found.includes(s.cards[i])) return;
  s.moves++;
  s.open.push(i);
  if (s.open.length===1) return 'place';
  if (s.cards[s.open[0]]!==s.cards[i]) {
    s.misses++;
    return 'arrowBump';
  }
  s.found.push(s.cards[i]);
  s.open = [];
  return 'match';
}

export function hint(s) {
  const first = s.open[0] ?? s.cards.findIndex(face=>!s.found.includes(face));
  return s.cards.flatMap((face,i)=>face===s.cards[first] ? [i] : []);
}

export const progress = s => [s.found.length,s.size];
export const limit = s => Math.floor(s.size/2);
export const cost = s => s.misses+s.hints;
export const score = s => cost(s)<=limit(s) ? 3 : cost(s)<=s.size ? 2 : 1;
