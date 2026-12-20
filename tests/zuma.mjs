import assert from 'node:assert/strict';
import {zumaEnglish} from '../app/src/main/assets/games/zuma/locales.js';
import {
  MARBLE_DIAM,
  MARBLE_RADIUS,
  WORLD_H,
  WORLD_W,
  campaignBoard,
  canContinue,
  freeBoard,
  getTrack,
  hintFor,
  lastLevel,
  marbleCount,
  sampleTrack,
  score,
  shootMarble,
  stepGame,
  swapColors,
  tierForSize,
  trackCount,
  zumaRange,
  zumaSizes
} from '../app/src/main/assets/games/zuma/model.js';

assert.equal(lastLevel, 100);
assert.deepEqual(zumaSizes, Array.from({length: 22}, (_, i) => 24 + 4 * i));
assert.deepEqual(zumaRange.open, zumaSizes.slice(0, 18));
assert.deepEqual(zumaRange.locked, [96, 100, 104, 108]);
for (const locked of zumaRange.locked) {
  assert.throws(() => freeBoard(locked, 5), RangeError);
}

// Verify all 6 tracks fit inside world bounds, clear the launcher, and never self-overlap.
assert.equal(trackCount, 6);
for (let t = 0; t < trackCount; t++) {
  const track = getTrack(t);
  assert.ok(track.length > 900, `Track ${track.id} should have generous length`);
  const pts = [];
  for (let s = 0; s <= track.length; s += 8) {
    const p = sampleTrack(track, s);
    assert.ok(
      p.x >= 20 && p.x <= WORLD_W - 20 && p.y >= 20 && p.y <= WORLD_H - 20,
      `Track ${track.id} out of safe bounds at s=${s}: (${p.x}, ${p.y})`
    );
    const launcherDist = Math.hypot(p.x - track.launcher.x, p.y - track.launcher.y);
    assert.ok(
      launcherDist >= 56,
      `Track ${track.id} too close to launcher at s=${s}: dist=${launcherDist}`
    );
    pts.push({s, x: p.x, y: p.y});
  }
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      if (pts[j].s - pts[i].s < 115) continue;
      const laneDist = Math.hypot(pts[j].x - pts[i].x, pts[j].y - pts[i].y);
      assert.ok(
        laneDist >= MARBLE_DIAM * 1.5,
        `Track ${track.id} lanes too close (${laneDist.toFixed(1)}) between s=${pts[i].s} and s=${pts[j].s}`
      );
    }
  }
}

// Verify all 100 campaign levels are deterministic, well-formed, and produce valid hints.
for (let level = 1; level <= lastLevel; level++) {
  const board = campaignBoard(level);
  assert.deepEqual(board, campaignBoard(level));
  const expectedTotal = marbleCount(level);
  assert.equal(zumaRange.allows(expectedTotal), level <= 84);
  assert.equal(board.total, expectedTotal);
  assert.equal(board.chain.length + board.queue.length, expectedTotal);

  // Full initial wave never contains 3 identical marbles consecutively.
  const fullWave = [
    ...board.chain.slice().reverse().map(m => m.color),
    ...board.queue
  ];
  for (let i = 2; i < fullWave.length; i++) {
    assert.ok(
      !(fullWave[i] === fullWave[i - 1] && fullWave[i] === fullWave[i - 2]),
      `Level ${level} wave should not start with 3+ identical colors at ${i}`
    );
  }

  const hint = hintFor(board);
  assert.ok(hint, `Expected valid raycast hint on campaign level ${level}`);
}

// Seeded free-play reproducibility & distinctness
for (const seed of [0, 1, 2026, 4294967295]) {
  const a = freeBoard(36, seed);
  assert.equal(a.seed, seed);
  assert.deepEqual(freeBoard(36, seed), a);
  const b = freeBoard(36, (seed + 1) >>> 0);
  assert.notDeepEqual(
    [...a.chain.map(m => m.color), ...a.queue],
    [...b.chain.map(m => m.color), ...b.queue]
  );
}

// Swap mechanic
const swapSample = freeBoard(28, 12);
swapSample.currentColor = 0;
swapSample.nextColor = 2;
assert.equal(swapColors(swapSample), true);
assert.equal(swapSample.currentColor, 2);
assert.equal(swapSample.nextColor, 0);

// Direct 3-match pop + magnetic gap pullback cascade combo (combo === 2) -> wave clear victory!
const cascade = freeBoard(24, 99);
cascade.trackIndex = 0;
cascade.queue = [];
cascade.introLeft = 0;
// Tail to head: [Red, Red, Blue, Blue, Red] -> shooting Blue into [Blue, Blue] pops 3 Blues (combo 1),
// leaving [Red, Red] ...gap... [Red], which magnetically pulls back and pops 3 Reds (combo 2) & wins!
cascade.chain = [
  {id: 1, color: 0, s: 120},
  {id: 2, color: 0, s: 144},
  {id: 3, color: 3, s: 168},
  {id: 4, color: 3, s: 192},
  {id: 5, color: 0, s: 216}
];
cascade.total = 5;
cascade.cleared = 0;
cascade.currentColor = 3;
cascade.nextColor = 0;

const track0 = getTrack(0);
const targetBlue = sampleTrack(track0, 180);
const aimBlue = Math.atan2(targetBlue.y - track0.launcher.y, targetBlue.x - track0.launcher.x);
assert.ok(shootMarble(cascade, aimBlue));

const allEvents = [];
for (let step = 0; step < 90 && !cascade.won; step++) {
  allEvents.push(...stepGame(cascade, 1 / 60));
}
const pops = allEvents.filter(e => e.type === 'pop');
assert.equal(pops.length, 2, 'Expected initial pop followed by magnetic pullback cascade pop');
assert.equal(pops[0].combo, 1);
assert.equal(pops[1].combo, 2);
assert.equal(cascade.won, true);
assert.equal(cascade.cleared, 5);
assert.equal(canContinue(cascade), false);

// Exit vortex defeat check
const doomed = freeBoard(24, 3);
const dTrack = getTrack(doomed.trackIndex);
doomed.queue = [];
doomed.introLeft = 0;
doomed.chain = [{id: 1, color: 1, s: dTrack.length - 2}];
for (let i = 0; i < 10 && !doomed.lost; i++) stepGame(doomed, 0.05);
assert.equal(doomed.lost, true);
assert.equal(canContinue(doomed), false);

// Scoring & tier translations
assert.equal(score({shots: 14, par: 15}), 3);
assert.equal(score({shots: 18, par: 15}), 2);
assert.equal(score({shots: 28, par: 15}), 1);
for (const size of zumaSizes) {
  assert.ok(zumaEnglish[tierForSize(size)]);
}

console.log('Zuma tracks, campaign waves, raycast hints, magnetic cascades and scoring passed.');
