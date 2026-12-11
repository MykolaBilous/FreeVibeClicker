export const gridSize = 4;
export const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]];

export function canRelease(tile, tiles) {
  return !tiles.some(other => {
    if (other.face !== tile.face || other.id === tile.id) return false;
    const dx = other.x - tile.x;
    const dy = other.y - tile.y;
    return dx * tile.dy === dy * tile.dx && dx * tile.dx + dy * tile.dy > 0;
  });
}

export function makeLevel(level) {
  let seed = (Math.imul(level, 2654435761) >>> 0) || 1;
  const pick = length => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) % length;
  };
  const tiles = [];
  const population = Math.min(16, level + 4);
  for (let face = 0; face < 6; face++) {
    const cells = Array.from({length: gridSize ** 2}, (_, index) => index);
    while (cells.length > population) cells.splice(pick(cells.length), 1);
    const occupied = cells.map(cell => ({
      id: face * gridSize ** 2 + cell,
      face,
      x: cell % gridSize,
      y: Math.floor(cell / gridSize)
    }));
    const solution = [];
    while (occupied.length) {
      const candidates = occupied.flatMap(cell => directions
        .map(([dx, dy]) => ({...cell, dx, dy}))
        .filter(tile => canRelease(tile, occupied)));
      // The outermost occupied cells always have at least one clear direction.
      const tile = candidates[pick(candidates.length)];
      solution.push(tile);
      occupied.splice(occupied.findIndex(cell => cell.id === tile.id), 1);
    }
    tiles.push(...solution.reverse());
  }
  return tiles;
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
