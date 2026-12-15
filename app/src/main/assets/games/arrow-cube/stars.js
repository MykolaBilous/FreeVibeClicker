export function cubeStars({layout, removed}) {
  if (!removed.has(0)) return 0;
  // Once the red arrow exits, all its transitive blockers are gone.
  const optional = layout.pieces.length - 1 - layout.required.length;
  const remaining = layout.pieces.length - removed.size;
  if (remaining === 0) return 3;
  return remaining * 2 <= optional ? 2 : 1;
}
