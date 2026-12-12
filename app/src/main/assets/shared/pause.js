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
