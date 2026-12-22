import {arsenal, chapters, fly, marks, obstacle, tower} from '../app/src/main/assets/games/bastion/adventure.js';
import assert from 'node:assert/strict';
import {bastionEnglish} from '../app/src/main/assets/games/bastion/locales.js';
import {createFeedback, synthesize} from '../app/src/main/assets/games/bastion/effects.js';
import {
  ARENA_THEMES,
  GENERATOR_VERSION,
  SHELL_DIAM,
  WORLD_H,
  WORLD_W,
  arenaIndexForLevel,
  bastionRange,
  bastionSizes,
  campaignBoard,
  canContinue,
  chargeGoal,
  powerFor,
  togglePower,
  freeBoard,
  getTrack,
  exposure,
  powerTargets,
  simulateShot,
  hintFor,
  lastLevel,
  sampleTrack,
  shellPose,
  score,
  shellCount,
  shootShell,
  stepGame,
  swapColors,
  tierForSize,
  trackCount
} from '../app/src/main/assets/games/bastion/model.js';

assert.equal(lastLevel, 100);
assert.deepEqual(bastionSizes, Array.from({length: 22}, (_, i) => 24 + 4 * i));
assert.deepEqual(bastionRange.open, bastionSizes.slice(0, 18));
assert.deepEqual(bastionRange.locked, [96, 100, 104, 108]);
for (const locked of bastionRange.locked) {
  assert.throws(() => freeBoard(locked, 5), RangeError);
}

// Verify all routes have English translations, fit world bounds, clear the tower cannon, and cross only at bridges.
assert.equal(ARENA_THEMES.length, 8);
assert.equal(trackCount, 96);
for (let t = 0; t < trackCount; t++) {
  const track = getTrack(t);
  assert.ok(bastionEnglish[track.name], `Missing English translation for arena ${track.name}`);
  assert.ok(track.length + (track.secondary?.length || 0) > (track.warp ? 820 : 900), `Track ${track.id} should have generous length`);
  // Cap curvature even on short bends that may fall between the clearance samples.
  for (let i = 1; i < track.samples; i++) {
    const turn = Math.hypot(track.lutTx[i] - track.lutTx[i-1], track.lutTy[i] - track.lutTy[i-1]);
    assert.ok(turn <= track.stepS / 30, `Tight turn on route ${t} at sample ${i}`);
  }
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
      `Track ${track.id} too close to tower cannon at s=${s}: dist=${launcherDist}`
    );
    pts.push({s, x: p.x, y: p.y});
  }
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      if (pts[j].s - pts[i].s < 115) continue;
      const laneDist = Math.hypot(pts[j].x - pts[i].x, pts[j].y - pts[i].y);
      assert.ok(
        laneDist >= SHELL_DIAM * 1.5 || track.covers.some(c =>
          c.over && Math.abs(pts[i].s - c.s) < 55 && Math.abs(pts[j].s - c.over) < 55),
        `Track ${track.id} lanes too close (${laneDist.toFixed(1)}) between s=${pts[i].s} and s=${pts[j].s}`
      );
    }
  }
}

// Each chapter visits two routes, followed by a special battle.
assert.deepEqual(
  [1, 4, 7, 10, 13, 16].map(l => ARENA_THEMES[arenaIndexForLevel(l)].id),
  ['forest', 'mountain', 'harbor', 'desert', 'frost', 'royal']
);

// Verify all 100 campaign levels are deterministic, well-formed, and produce valid cannon hints.
for (let level = 1; level <= lastLevel; level++) {
  const board = campaignBoard(level);
  assert.deepEqual(board, campaignBoard(level));
  if (level > 1) assert.notEqual(board.trackIndex, campaignBoard(level - 1).trackIndex);
  if (level % 3 === 0) {
    assert.equal(getTrack(board.trackIndex).id, level % 6 ? 'volcano' : 'astral');
    assert.equal(chargeGoal(board), 3);
  }
  const expectedTotal = shellCount(level);
  assert.equal(bastionRange.allows(expectedTotal), level <= 84);
  assert.equal(board.total, expectedTotal);
  assert.equal(board.chain.length + board.queue.length, expectedTotal);

  for (const lane of getTrack(board.trackIndex).secondary ? [0, 1] : [0]) {
    const fullWave = [
      ...board.chain.filter(m => m.lane === lane).reverse().map(m => m.color),
      ...(lane ? board.queue.slice(board.primaryLeft) : board.queue.slice(0, board.primaryLeft))
    ];
    for (let i = 2; i < fullWave.length; i++) {
      assert.ok(
        !(fullWave[i] === fullWave[i - 1] && fullWave[i] === fullWave[i - 2]),
        `Level ${level} convoy should not start with 3+ identical shells at ${i}`
      );
    }
  }

  const hint = hintFor(board);
  assert.ok(hint, `Expected valid raycast hint on campaign level ${level}`);
}

for (const level of [2, 5, 11, 14, 17]) {
  const board = campaignBoard(level);
  const track = getTrack(board.trackIndex);
  for (const cover of track.covers) {
    board.chain = [{id: 1, s: cover.s, color: 0}];
    assert.equal(exposure(track, board.chain[0]), 0);
    assert.equal(hintFor(board), null);
    const p = sampleTrack(track, cover.s);
    const angle = Math.atan2(p.y - track.launcher.y, p.x - track.launcher.x);
    assert.equal(simulateShot(board, angle), null);
    if (cover.over) {
      const top = sampleTrack(track, cover.over);
      assert.ok(Math.hypot(top.x - p.x, top.y - p.y) < 2);
      board.chain.push({id: 2, s: cover.over, color: 1});
      assert.equal(simulateShot(board, angle).hitIdx, 1);
      assert.equal(hintFor(board).shellId, 2);
    }
  }
}

// Pass both bridge decks, tunnel mouths, forks and a moving tower's turnaround.
// Teleports still flash, but all of these crossings are silent.
for (const arena of ['mines', 'bridge', 'fork', 'moving', 'rift']) {
  const board = arena === 'moving' ? campaignBoard(16) : freeBoard(32, 77, {arena});
  const track = getTrack(board.trackIndex);
  const sounds = [];
  const feedback = createFeedback({generated: name => sounds.push(name)}, {matches: false});
  board.chain = [{id: 1, s: 0, color: 0}];
  feedback.reset(board);
  const now = performance.now() + 2200;
  feedback.prune(now);
  sounds.length = 0;
  if (arena === 'moving') {
    assert.ok(board.quest.moving);
    board.quest.time = 2.2;
  }
  board.chain[0].s = track.length * 0.8;
  feedback.begin(now);
  feedback.update(board, [], 1, false, false);
  assert.equal(feedback.active, arena === 'rift', arena);
  assert.deepEqual(sounds, [], arena);
  if (track.warp) {
    // A silent teleport must leave the quiet audio channel available in the same frame.
    feedback.trigger('fast', sampleTrack(track, track.warp.at), true);
    assert.deepEqual(sounds, ['bastion/fast']);
  }
}
assert.ok(synthesize('warp', 24000).every(sample => sample === 0));

for (const lane of [0, 1]) {
  const board = campaignBoard(8);
  const track = getTrack(board.trackIndex);
  assert.ok(track.secondary);
  for (let i = 0; i < 40; i++) stepGame(board, 0.05);
  const saved = campaignBoard(8, JSON.parse(JSON.stringify(board)));
  assert.equal(saved.primaryLeft, board.primaryLeft);
  assert.equal(saved.chain.filter(m => m.lane).length, board.chain.filter(m => m.lane).length);
  assert.ok(powerTargets(saved.chain, 0, 'blast').every(m => !m.lane));
  saved.chain.filter(m => m.lane === lane).at(-1).s = track.length + 1;
  stepGame(saved, 0.01);
  assert.equal(saved.lost, true);
}

// Seeded free-play reproducibility & explicit thematic arena selection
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
for (let i = 0; i < ARENA_THEMES.length; i++) {
  const custom = freeBoard(32, 77, {arena: ARENA_THEMES[i].id});
  assert.equal(custom.trackIndex, i);
  assert.equal(custom.arenaChoice, ARENA_THEMES[i].id);
}

// Shell swap mechanic
const swapSample = freeBoard(28, 12);
swapSample.currentColor = 0;
swapSample.nextColor = 2;
assert.equal(swapColors(swapSample), true);
assert.equal(swapSample.currentColor, 2);
assert.equal(swapSample.nextColor, 0);

// At impact a new shell glides from the contact point while its neighbors
// slide forward one slot. The same transition must resume after a save.
for (const hz of [30, 60, 120]) {
  let board = campaignBoard(1);
  const track = getTrack(board.trackIndex);
  board.introLeft = board.speed = 0;
  board.chain.forEach(m => { m.color = 1; });
  board.currentColor = 2;
  const target = sampleTrack(track, board.chain[3].s);
  const shot = shootShell(board, Math.atan2(target.y - track.launcher.y, target.x - track.launcher.x));
  let last = board.chain.at(-1);
  const start = last.s;
  for (let i = 0; i < hz && board.projectiles.length; i++) stepGame(board, 1 / hz);
  const incoming = board.chain.find(m => m.shot);
  assert.ok(incoming);
  const pose = shellPose(track, incoming);
  assert.ok(Math.hypot(pose.x - shot.x, pose.y - shot.y) < 0.001);
  assert.equal(last.s, start + SHELL_DIAM);
  let previous = sampleTrack(track, start);
  for (let i = 0; i < hz / 4; i++) {
    const current = shellPose(track, last);
    assert.ok(Math.hypot(current.x - previous.x, current.y - previous.y) < 215 / hz);
    previous = current;
    if (i === 2) {
      board = campaignBoard(1, structuredClone(board));
      last = board.chain.at(-1);
      assert.deepEqual(shellPose(track, last), current);
    }
    stepGame(board, 1 / hz);
  }
  assert.deepEqual(shellPose(track, last), sampleTrack(track, last.s));
}

// The rear can close a small gap in a single frame before braking is evaluated.
const closing = campaignBoard(1);
closing.chain = [{s: 0, color: 1}, {s: SHELL_DIAM + 0.3, color: 1}];
stepGame(closing, 1 / 30);
assert.equal(closing.chain[1].s, closing.chain[0].s + SHELL_DIAM);

// Direct 3-shell detonation + magnetic gap pullback cascade combo (combo === 2) -> bastion defended!
const cascade = freeBoard(24, 99);
cascade.generator = GENERATOR_VERSION;
cascade.trackIndex = 0;
cascade.queue = [];
cascade.introLeft = 0;
cascade.chain = [
  {id: 1, color: 0, s: 120, shot: false},
  {id: 2, color: 0, s: 144, shot: false},
  {id: 3, color: 3, s: 168, shot: false},
  {id: 4, color: 3, s: 192, shot: false},
  {id: 5, color: 0, s: 216, shot: false}
];
cascade.total = 5;
cascade.cleared = 0;
cascade.currentColor = 3;
cascade.nextColor = 0;

const track0 = getTrack(0);
const targetBlue = sampleTrack(track0, 180);
const aimBlue = Math.atan2(targetBlue.y - track0.launcher.y, targetBlue.x - track0.launcher.x);
assert.ok(shootShell(cascade, aimBlue));

const allEvents = [];
for (let step = 0; step < 90 && !cascade.won; step++) {
  allEvents.push(...stepGame(cascade, 1 / 60));
}
const pops = allEvents.filter(e => e.type === 'pop');
assert.equal(pops.length, 2, 'Expected initial detonation followed by magnetic pullback cascade');
assert.equal(pops[0].combo, 1);
assert.equal(pops[1].combo, 2);
assert.equal(cascade.won, true);
assert.equal(cascade.cleared, 5);
assert.equal(canContinue(cascade), false);

// Charged shots keep both regular rounds, work with hints and persist during flight.
assert.equal(cascade.charge, 5);
assert.equal(togglePower(campaignBoard(1)), false);
for (const [level, power, ids] of [[3, 'blast', [1, 7]], [6, 'prism', [1, 3, 5, 7]]]) {
  const board = campaignBoard(level);
  board.charge = chargeGoal(board);
  assert.equal(togglePower(board), true);
  assert.equal(powerFor(board), power);
  assert.equal(swapColors(board), false);
  assert.equal(board.powerArmed, true);
  assert.equal(togglePower(board), true);
  assert.equal(board.powerArmed, false);
  assert.equal(board.charge, chargeGoal(board));
  assert.equal(togglePower(board), true);
  const armed = campaignBoard(level, structuredClone(board));
  assert.equal(armed.powerArmed, true);
  assert.equal(hintFor(armed).needSwap, false);
  const shot = shootShell(armed, hintFor(armed).angle);
  assert.equal(shot.power, power);
  assert.equal(armed.currentColor, board.currentColor);
  assert.equal(armed.nextColor, board.nextColor);
  const restored = campaignBoard(level, structuredClone(armed));
  assert.equal(restored.projectiles[0].power, power);
  assert.equal(restored.charge, 0);
  assert.equal(restored.powerArmed, false);

  // Deliver a direct center hit against alternating colors with three shells either side.
  restored.introLeft = restored.speed = 0;
  restored.chain = Array.from({length: 7}, (_, i) => ({id: i + 1, s: i * SHELL_DIAM, color: i % 2}));
  restored.queue = [0, 1];
  restored.total = 9;
  const target = sampleTrack(getTrack(restored.trackIndex), restored.chain[3].s);
  Object.assign(restored.projectiles[0], {x: target.x, y: target.y});
  const [event] = stepGame(restored, 1 / 120);
  assert.equal(event.power, power);
  assert.deepEqual(restored.chain.map(m => m.id), ids);
  assert.deepEqual(restored.queue, [0, 1]);
  assert.equal(restored.cleared, 7 - ids.length);
  assert.equal(restored.charge, 0);
}

// Citadel breach defeat check
const doomed = freeBoard(24, 3);
const dTrack = getTrack(doomed.trackIndex);
doomed.queue = [];
doomed.introLeft = 0;
doomed.chain = [{id: 1, color: 1, s: dTrack.length - 2, shot: false}];
for (let i = 0; i < 10 && !doomed.lost; i++) stepGame(doomed, 0.05);
assert.equal(doomed.lost, true);
assert.equal(canContinue(doomed), false);

assert.equal(score({shots: 14, par: 15}), 3);
assert.equal(score({shots: 18, par: 15}), 2);
assert.equal(score({shots: 28, par: 15}), 1);
for (const size of bastionSizes) {
  assert.ok(bastionEnglish[tierForSize(size)]);
}

// Regression budget for short rails, including the split, moving base and rift.
const seen = new Set(), fired = new Set();
for (let level = 1; level <= 100; level++) {
  const b = campaignBoard(level);
  const t = getTrack(b.trackIndex);
  assert.equal(b.quest.chapter, Math.floor((level-1)/10));
  assert.equal(b.quest.boss, level % 10 === 0);
  assert.ok((t.length - (t.secondary ? 135 : 278)) / b.speed >= 47.99);
  if (b.quest.boss) assert.ok(bastionEnglish[chapters[b.quest.chapter][2]]);
  // One shot every 1.75 seconds, including misses, without freezing the field.
  for (let frame = 0; frame < 8000 && !b.won && !b.lost; frame++) {
    if (frame % 35 === 0) {
      for (const m of b.chain) if (m.mark) seen.add(m.mark);
      if (b.chain.length && (b.chain.length > 6 || !b.queue.length || b.chain.at(-1).s > 500)) {
        if (b.charge === chargeGoal(b) && !b.powerArmed) togglePower(b);
        const hint = hintFor(b);
        if (hint) {
          if (hint.needSwap) swapColors(b);
          const shot = shootShell(b,hint.angle);
          if (shot?.power) fired.add(shot.power);
        }
      }
    }
    stepGame(b,0.05);
  }
  assert.ok(b.won, 'Slow campaign simulation failed on level ' + level);
}
assert.deepEqual(seen, new Set(marks));
assert.deepEqual(fired, new Set(arsenal));

const twin = campaignBoard(23);
const base = tower(twin,getTrack(twin.trackIndex));
twin.quest.tower = 1;
const switched = campaignBoard(23,JSON.parse(JSON.stringify(twin)));
assert.notDeepEqual(tower(switched,getTrack(switched.trackIndex)),base);
const bouncing = {x:372,y:100,vx:490,vy:0};
fly(bouncing,0.01,campaignBoard(15).quest);
assert.ok(bouncing.vx < 0);
const magnetBoard = campaignBoard(14);
const magnet = magnetBoard.quest;
const field = obstacle(magnet,getTrack(magnetBoard.trackIndex));
const shot = {x:field.x-43,y:field.y-20,vx:490,vy:0};
fly(shot,0.01,magnet,field);
assert.ok(shot.vy > 0);
magnet.time = 2;
assert.deepEqual(obstacle(magnet,getTrack(magnetBoard.trackIndex)),field);
const guard = campaignBoard(12);
const rail = getTrack(guard.trackIndex);
const shield = obstacle(guard.quest,rail);
const aim = Math.atan2(shield.y-rail.launcher.y,shield.x-rail.launcher.x);
const trail = [];
assert.equal(simulateShot(guard,aim,trail),null);
assert.ok(trail.blocked);
assert.ok(Math.hypot(trail.blocked.x-shield.x,trail.blocked.y-shield.y) <= shield.r+6);
guard.quest.time = 2;
assert.notDeepEqual(obstacle(guard.quest,rail),shield);
const roots = campaignBoard(71);
roots.quest.time = 0.4;
const early = obstacle(roots.quest,getTrack(roots.trackIndex));
roots.quest.time = 1.2;
const grown = obstacle(roots.quest,getTrack(roots.trackIndex));
assert.ok(early.r < grown.r && early.x === grown.x && early.y === grown.y);
const warp = getTrack(campaignBoard(19).trackIndex);
const before = sampleTrack(warp,warp.warp.at-0.01);
const after = sampleTrack(warp,warp.warp.at);
assert.ok(Math.hypot(before.x-after.x,before.y-after.y) > 100);

console.log('Color Bastion thematic arenas, cannon physics, raycast hints and cascades passed.');
