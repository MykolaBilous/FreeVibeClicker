import {seededRandom} from '../../random.js';

export const lastLevel = 30;
export function deal(level) {
  if (level === 1) return [1,1,0, 2,2,1, 3,3,2, 3,0,0];
  const random = seededRandom(9127 + level);
  const kinds = level <= 4 ? 3 : level <= 11 ? 5 : level <= 20 ? 7 : 9;
  const slots = Array.from({length: kinds*3}, (_, i) => 1 + (i % kinds + level) % 9);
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
