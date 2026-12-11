export const directions = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
export const add = (point, direction, distance = 1) =>
  point.map((coordinate, axis) => coordinate + direction[axis] * distance);
const key = point => point.join(',');

export function firstCollision(piece, pieces, size) {
  const occupied = new Set(pieces
    .filter(other => other.id !== piece.id)
    .flatMap(other => other.path.map(key)));
  return collisionWith(piece, occupied, size);
}

function collisionWith(piece, occupied, size) {
  for (let distance = 1; distance < size; distance++) {
    if (piece.path.some(point => occupied.has(key(add(point, piece.direction, distance))))) return distance;
  }
  return Infinity;
}

export function canRelease(piece, pieces, size) {
  return firstCollision(piece, pieces, size) === Infinity;
}

function makePiece(path, id) {
  const beforeHead = path[path.length - 2];
  return {id, path, direction: path[path.length - 1].map((value, axis) => value - beforeHead[axis])};
}

export function makeLevel(level) {
  const size = level === 1 ? 3 : level < 5 ? 4 : 5;
  const target = Math.min(Math.floor(size ** 3 * .24), level + 6);
  let seed = (Math.imul(level, 2654435761) >>> 0) || 1;
  const pick = array => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return array[(seed >>> 0) % array.length];
  };
  const filled = new Set();
  const pieces = [];
  const cells = Array.from({length: size ** 3}, (_, index) =>
    [index % size, Math.floor(index / size) % size, Math.floor(index / size ** 2)]);
  const shape = level % 3;
  const allowed = new Set(cells.filter(([x, y, z]) => {
    if (shape === 0) return y >= Math.floor(size / 2) || z < size - 1;
    if (shape === 1) return x > 0 || y > 0;
    return z !== 0 || x < size - 1;
  }).map(key));

  while (pieces.length < target) {
    const candidates = [];
    for (const tail of cells) {
      if (!allowed.has(key(tail)) || filled.has(key(tail))) continue;
      for (const direction of directions) {
        const elbow = add(tail, direction);
        if (!allowed.has(key(elbow)) || filled.has(key(elbow))) continue;
        for (const next of directions) {
          const head = add(elbow, next);
          if (!allowed.has(key(head)) || filled.has(key(head)) || key(head) === key(tail)) continue;
          const piece = makePiece([tail, elbow, head], pieces.length);
          if (collisionWith(piece, filled, size) === Infinity) candidates.push(piece);
        }
      }
    }
    if (!candidates.length) break;
    const bent = candidates.filter(({path, direction}) =>
      direction.some((value, axis) => value !== path[1][axis] - path[0][axis]));
    const piece = pick(bent.length ? bent : candidates);
    pieces.push(piece);
    piece.path.forEach(point => filled.add(key(point)));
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
