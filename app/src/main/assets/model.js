const steps = [[1,0], [-1,0], [0,1], [0,-1]];
const key = ([x,y]) => x + ',' + y;
const inside = ([x,y], size) => x >= 0 && y >= 0 && x < size && y < size;

function clearRay(head, direction, occupied, size) {
  let [x,y] = head;
  for (;;) {
    x += direction[0];
    y += direction[1];
    if (!inside([x,y], size)) return true;
    if (occupied.has(key([x,y]))) return false;
  }
}

export function canRelease(arrow, arrows, size) {
  const occupied = new Set(arrows.filter(other => other.face === arrow.face && other.id !== arrow.id)
    .flatMap(other => other.path.map(key)));
  return clearRay(arrow.path.at(-1), arrow.direction, occupied, size);
}

export function makeLevel(level) {
  const size = Math.min(10, 7 + Math.floor((level - 1) / 3));
  let seed = Math.imul(level, 2654435761) || 1;
  function pick(array) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return array[(seed >>> 0) % array.length];
  }
  const pieces = [];
  for (let face = 0; face < 6; face++) {
    const occupied = new Set();
    for (;;) {
      const candidates = [];
      for (let x = 0; x < size; x++) {
        for (let y = 0; y < size; y++) {
          const head = [x,y];
          if (occupied.has(key(head))) continue;
          for (const direction of steps) {
            const neck = [x-direction[0], y-direction[1]];
            if (inside(neck,size) && !occupied.has(key(neck)) && clearRay(head,direction,occupied,size)) {
              candidates.push({head, neck, direction});
            }
          }
        }
      }
      if (!candidates.length) break;
      const {head, neck, direction} = pick(candidates);
      const path = [head, neck];
      const length = pick([4,5,6,7,8,9]);
      occupied.add(key(head));
      occupied.add(key(neck));
      while (path.length < length) {
        const [x,y] = path.at(-1);
        const options = steps.map(([dx,dy]) => [x+dx,y+dy])
          .filter(point => inside(point,size) && !occupied.has(key(point)));
        if (!options.length) break;
        const next = pick(options);
        occupied.add(key(next));
        path.push(next);
      }
      pieces.push({id:pieces.length, face, path:path.reverse(), direction});
    }
  }
  return {size, pieces};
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
