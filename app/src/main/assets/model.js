export const faces = [
  {origin: [-1,-1,1], u: [1,0,0], v: [0,1,0], normal: [0,0,1], view: [0,0]},
  {origin: [1,-1,1], u: [0,0,-1], v: [0,1,0], normal: [1,0,0], view: [-Math.PI/2,0]},
  {origin: [1,-1,-1], u: [-1,0,0], v: [0,1,0], normal: [0,0,-1], view: [Math.PI,0]},
  {origin: [-1,-1,-1], u: [0,0,1], v: [0,1,0], normal: [-1,0,0], view: [Math.PI/2,0]},
  {origin: [-1,-1,-1], u: [1,0,0], v: [0,0,1], normal: [0,-1,0], view: [0,-Math.PI/2]},
  {origin: [-1,1,1], u: [1,0,0], v: [0,0,-1], normal: [0,1,0], view: [0,Math.PI/2]}
];
const steps = [[1,0], [-1,0], [0,1], [0,-1]];
const key = cell => cell.join(',');
const dot = (a,b) => a.reduce((sum,n,i) => sum + n*b[i],0);

export function world([face,x,y], size) {
  const {origin,u,v} = faces[face];
  return origin.map((n,i) => n + ((2*x+1)*u[i]+(2*y+1)*v[i])/size);
}

function neighbor([face,x,y], [dx,dy], size) {
  const nx = x+dx, ny = y+dy;
  if (nx >= 0 && ny >= 0 && nx < size && ny < size) return [face,nx,ny];
  const {u,v,normal} = faces[face];
  const outward = u.map((n,i) => n*dx+v[i]*dy);
  const next = faces.findIndex(side => dot(side.normal,outward) === 1);
  const side = faces[next];
  const center = world([face,x,y],size).map((n,i) =>
    n + (outward[i]-normal[i])/size - side.origin[i]);
  return [next,Math.floor(dot(center,side.u)*size/2),Math.floor(dot(center,side.v)*size/2)];
}

function clearRay([face,x,y], [dx,dy], occupied, size) {
  for (x+=dx,y+=dy; x>=0 && y>=0 && x<size && y<size; x+=dx,y+=dy) {
    if (occupied.has(key([face,x,y]))) return false;
  }
  return true;
}

export function canRelease(arrow, arrows, size) {
  const occupied = new Set(arrows.filter(other => other !== arrow && other.id !== arrow.id)
    .flatMap(other => other.path.map(key)));
  return clearRay(arrow.path.at(-1),arrow.direction,occupied,size);
}

export function makeLevel(level) {
  const size = Math.min(10,7+Math.floor((level-1)/3));
  let seed = Math.imul(level,2654435761) || 1;
  function pick(array) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return array[(seed >>> 0) % array.length];
  }
  const pieces = [], occupied = new Set();
  function place(path,direction) {
    const id = pieces.length;
    pieces.push({id, path, direction, face:path.at(-1)[0], goal:id === 0});
    path.forEach(cell => occupied.add(key(cell)));
  }
  // The goal points at a blocker whose head lies around the right edge.
  const row = 2 + pick([0,1,2]);
  place([[0,1,row+1],[0,1,row],[0,2,row]], [1,0]);
  place([[0,size-2,row],[0,size-1,row],[1,0,row],[1,1,row],[1,1,row-1]], [0,-1]);
  for (let face=0; face<6; face++) {
    for (;;) {
      const candidates = [];
      for (let x=0;x<size;x++) for (let y=0;y<size;y++) {
        const head = [face,x,y];
        if (occupied.has(key(head))) continue;
        for (const direction of steps) {
          const neck = neighbor(head,direction.map(n=>-n),size);
          if (!occupied.has(key(neck)) && clearRay(head,direction,occupied,size))
            candidates.push({head,neck,direction});
        }
      }
      if (!candidates.length) break;
      const {head,neck,direction} = pick(candidates);
      const path = [head,neck];
      const used = new Set(path.map(key));
      const length = pick([4,5,6,7,8,9]);
      while (path.length < length) {
        const options = steps.map(step=>neighbor(path.at(-1),step,size))
          .filter(cell=>!occupied.has(key(cell)) && !used.has(key(cell)));
        if (!options.length) break;
        const next = pick(options);
        used.add(key(next));
        path.push(next);
      }
      place(path.reverse(),direction);
    }
  }
  return {size,pieces};
}

export function createPauseController(onChange) {
  const reasons = new Set();
  return {
    get paused() { return reasons.size > 0; },
    has(reason) { return reasons.has(reason); },
    set(reason, active) {
      if (reasons.has(reason) === active) return;
      if (active) reasons.add(reason);
      else reasons.delete(reason);
      onChange();
    }
  };
}
