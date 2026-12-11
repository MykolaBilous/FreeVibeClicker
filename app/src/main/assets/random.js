// Seeds are saved alongside the generator version and the game's parameters.
export function freshSeed(previous) {
  const word = new Uint32Array(1);
  do { crypto.getRandomValues(word); } while (word[0] === previous);
  return word[0];
}

export function seededRandom(seed) {
  let state = seed >>> 0;
  return limit => {
    state = (state + 0x6d2b79f5) >>> 0;
    let n = Math.imul(state ^ (state >>> 15), state | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return Math.floor(((n ^ (n >>> 14)) >>> 0) / 4294967296 * limit);
  };
}
