import {seededRandom} from '../../random.js';
import {sizeRange} from '../../shared/campaign.js';

export const baseSeed = 9341;
export const range = sizeRange([4,5,6,7,8,9,10,11,12,13,14],12);

function neighbors(i,n) {
  const cells = [];
  if (i%n) cells.push(i-1);
  if (i%n<n-1) cells.push(i+1);
  if (i>=n) cells.push(i-n);
  if (i<n*(n-1)) cells.push(i+n);
  return cells;
}

// Carve a spanning tree, then put stars at the ends of side paths.
export function create(size,seed) {
  const random = seededRandom(seed);
  const exit = size*size-1;
  const paths = Array.from({length:exit+1},()=>[]);
  const stack = [0];
  while (stack.length) {
    const i = stack.at(-1);
    const next = neighbors(i,size).filter(j=>!paths[j].length);
    if (!next.length) {
      stack.pop();
      continue;
    }
    const j = next[random(next.length)];
    paths[i].push(j);
    paths[j].push(i);
    stack.push(j);
  }
  const ends = paths.flatMap((p,i)=>i && i!==exit && p.length===1 ? [i] : []);
  const stars = [];
  while (stars.length<Math.floor(size/3)) {
    const i = ends.length ? ends.splice(random(ends.length),1)[0] : 1+random(exit-1);
    if (!stars.includes(i)) stars.push(i);
  }
  const s = {size,seed,generator:1,paths,exit,stars,total:stars.length,pos:0,moves:0,trail:[0]};
  s.optimal = route(s).length;
  return s;
}

// Breadth-first search over (cell, uncollected stars). Revisits after a
// pickup are distinct states, so the hint also handles necessary detours.
export function route(s) {
  const count = s.paths.length;
  const start = s.pos + ((1<<s.stars.length)-1)*count;
  const parent = new Int32Array(count<<s.stars.length).fill(-1);
  parent[start] = start;
  const queue = [start];
  for (const key of queue) {
    if (key===s.exit) break;
    for (const j of s.paths[key%count]) {
      const star = s.stars.indexOf(j);
      const mask = Math.floor(key/count);
      const next = j + (star<0 ? mask : mask & ~(1<<star))*count;
      if (parent[next]!==-1) continue;
      parent[next] = key;
      queue.push(next);
    }
  }
  const result = [];
  for (let k=s.exit;k!==start;k=parent[k]) result.push(k%count);
  return result.reverse();
}

export function step(s,next) {
  if (!s.paths[s.pos].includes(next)) return;
  s.moves++;
  s.pos = next;
  if (s.trail.at(-2)===next) s.trail.pop();
  else s.trail.push(next);
  if (!s.stars.includes(next)) return 'place';
  s.stars.splice(s.stars.indexOf(next),1);
  return 'match';
}

export const progress = s => [s.total-s.stars.length+Number(s.pos===s.exit && !s.stars.length),s.total+1];
export const limit = s => s.optimal;
export const cost = s => s.moves;
export const score = s => s.moves<=s.optimal ? 3 : s.moves<=1.5*s.optimal ? 2 : 1;
