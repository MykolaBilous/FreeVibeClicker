import {campaignLength, campaignStage, sizeRange} from '../../shared/campaign.js';
import {seededRandom} from '../../random.js';

export const GENERATOR_VERSION = 2;
export const lastLevel = campaignLength;
export const WORLD_W = 380;
export const WORLD_H = 320;
export const SHELL_RADIUS = 12;
export const SHELL_DIAM = SHELL_RADIUS * 2;
export const LAUNCH_OFFSET = 25;
export const PROJECTILE_SPEED = 490;
export const PULLBACK_SPEED = 245;

// 22 convoy wave sizes: 18 open (24..92) and 4 locked (96..108).
export const bastionSizes = Array.from({length: 22}, (_, i) => 24 + 4 * i);
export const bastionRange = sizeRange(bastionSizes, 92);

export function shellCount(level) {
  return campaignStage(level, bastionRange);
}

export function tierForSize(size) {
  if (size <= 36) return 'Легкий';
  if (size <= 56) return 'Середній';
  if (size <= 76) return 'Складний';
  if (size <= 92) return 'Експерт';
  return 'Майстер';
}

export function colorCountForSize(size) {
  if (size <= 36) return 4;
  if (size <= 72) return 5;
  return 6;
}

export function colorCountForLevel(level) {
  if (level <= 12) return 4;
  if (level <= 48) return 5;
  return 6;
}

export function speedForLevel(level) {
  return 21 + Math.min(18, (level - 1) * 0.2);
}

export function speedForSize(size) {
  return 22 + Math.min(16, Math.max(0, (size - 24) * 0.22));
}

export function parForTotal(total, colors) {
  const factor = colors <= 4 ? 0.5 : colors === 5 ? 0.55 : 0.6;
  return Math.max(10, Math.ceil(total * factor) + 3);
}

export function score({shots, par}) {
  if (!Number.isFinite(shots) || !Number.isFinite(par) || par <= 0) return 1;
  if (shots <= par) return 3;
  const twoStarSlack = Math.max(4, Math.ceil(par * 0.28));
  if (shots <= par + twoStarSlack) return 2;
  return 1;
}

// Keep the first six route indices stable for saved battles.
export const ARENA_THEMES = [
  {
    id: 'forest',
    name: 'Лісовий рубіж',
    accent: '#73f4b8',
    launcher: {x: 190, y: 160},
    points: [
      [42, 76], [110, 32], [190, 28], [276, 34], [342, 84],
      [348, 160], [338, 238], [272, 286], [190, 290], [104, 282],
      [46, 230], [44, 156], [68, 104], [126, 78], [190, 76],
      [256, 86], [292, 136], [284, 198], [232, 232], [164, 232],
      [112, 196]
    ]
  },
  {
    id: 'mountain',
    name: 'Гірський перевал',
    accent: '#ff925c',
    launcher: {x: 190, y: 258},
    points: [
      [34, 46], [110, 34], [190, 38], [272, 34], [338, 48],
      [350, 80], [332, 110], [264, 114], [190, 108], [112, 114],
      [50, 118], [32, 150], [54, 180], [124, 182], [190, 176],
      [264, 182], [332, 196], [344, 242], [298, 276]
    ]
  },
  {
    id: 'harbor',
    name: 'Портова фортеця',
    accent: '#62e8fc',
    launcher: {x: 190, y: 168},
    points: [
      [38, 274], [34, 190], [40, 92], [84, 36], [152, 42],
      [228, 42], [296, 36], [340, 92], [346, 190], [334, 270],
      [278, 286], [254, 232], [268, 152], [244, 96], [190, 86],
      [136, 96], [112, 152], [126, 232], [104, 278]
    ]
  },
  {
    id: 'desert',
    name: 'Піщана цитадель',
    accent: '#ffcc58',
    launcher: {x: 112, y: 160},
    points: [
      [196, 32], [104, 34], [42, 76], [32, 160], [42, 244],
      [104, 286], [196, 288], [286, 280], [342, 232], [348, 156],
      [336, 80], [280, 42], [228, 68], [214, 128], [230, 194],
      [278, 218], [294, 160], [270, 114]
    ]
  },
  {
    id: 'frost',
    name: 'Крижаний бастіон',
    accent: '#a6eaff',
    launcher: {x: 190, y: 160},
    points: [
      [338, 76], [270, 32], [190, 28], [104, 34], [38, 84],
      [32, 160], [42, 238], [108, 286], [190, 290], [276, 282],
      [334, 230], [336, 156], [312, 104], [254, 78], [190, 76],
      [124, 86], [88, 136], [96, 198], [148, 232], [216, 232],
      [268, 196]
    ]
  },
  {
    id: 'royal',
    name: 'Королівський замок',
    accent: '#edabff',
    launcher: {x: 190, y: 72},
    points: [
      [342, 42], [348, 116], [342, 204], [314, 274], [242, 290],
      [190, 274], [138, 290], [66, 274], [38, 204], [32, 116],
      [44, 46], [96, 42], [94, 116], [98, 196], [146, 226],
      [234, 226], [282, 196], [286, 126], [240, 150], [190, 164],
      [146, 150]
    ]
  },
  {
    id: 'volcano',
    name: 'Драконяча кузня',
    accent: '#ff793b',
    launcher: {x: 190, y: 165},
    points: [
      [36, 260], [38, 166], [34, 74], [74, 34], [134, 42],
      [190, 79], [246, 42], [306, 34], [346, 74], [342, 166],
      [344, 260], [296, 286], [240, 264], [190, 234], [140, 264],
      [95, 274], [89, 210], [108, 158], [90, 100]
    ]
  },
  {
    id: 'astral',
    name: 'Зоряний храм',
    accent: '#bf91ff',
    launcher: {x: 192, y: 158},
    points: [
      [102, 222], [90, 160], [136, 102], [210, 86], [276, 126],
      [274, 198], [216, 242], [130, 282], [60, 265], [32, 192],
      [54, 104], [130, 42], [222, 28], [308, 64], [350, 142],
      [328, 224], [266, 282]
    ]
  }
];

// The second and third tours introduce new approaches, then reverse the siege.
// Each pair is a route and a firing position, independent of the scenery.
const alternateRoutes = [
  {
    launcher: {x: 104, y: 158},
    points: [
      [34, 208], [36, 96], [86, 40], [166, 44], [218, 102], [216, 213],
      [268, 274], [328, 266], [348, 196], [344, 106], [308, 36],
      [266, 62], [276, 150], [298, 202]
    ]
  },
  {
    launcher: {x: 192, y: 90},
    points: [
      [32, 282], [80, 228], [82, 138], [54, 64], [104, 32],
      [192, 28], [282, 32], [330, 72], [296, 142], [296, 226],
      [332, 270], [304, 289], [244, 274], [190, 224], [130, 270], [104, 289]
    ]
  },
  {
    launcher: {x: 268, y: 162},
    points: [
      [174, 96], [108, 84], [84, 144], [128, 194], [188, 214],
      [252, 268], [318, 282], [346, 218], [346, 104], [298, 40],
      [204, 30], [84, 30], [32, 94], [36, 204], [94, 276], [164, 284]
    ]
  },
  {
    launcher: {x: 188, y: 238},
    points: [
      [36, 272], [38, 140], [62, 52], [114, 42], [148, 118],
      [190, 162], [232, 118], [266, 42], [316, 54], [342, 142],
      [344, 250], [304, 278], [280, 218], [290, 138]
    ]
  },
  {
    launcher: {x: 184, y: 168},
    points: [
      [252, 174], [294, 118], [244, 70], [186, 31], [118, 62],
      [54, 106], [30, 172], [76, 230], [140, 272], [208, 286],
      [288, 250], [344, 180], [340, 96], [294, 36]
    ]
  },
  {
    launcher: {x: 189, y: 141},
    points: [
      [34, 34], [78, 86], [134, 64], [190, 28], [246, 64],
      [282, 94], [322, 55], [348, 84], [336, 148], [298, 216], [246, 208],
      [190, 210], [134, 208], [94, 214], [58, 162], [30, 192], [46, 258],
      [116, 286], [204, 276], [290, 286], [344, 258]
    ]
  },
  {
    launcher: {x: 278, y: 103},
    points: [
      [36, 64], [84, 34], [144, 52], [164, 110], [122, 156],
      [88, 208], [140, 230], [192, 168], [214, 76], [272, 32],
      [338, 62], [348, 158], [308, 233], [230, 276], [136, 287],
      [52, 264], [30, 190], [68, 124]
    ]
  },
  {
    launcher: {x: 112, y: 208},
    points: [
      [192, 272], [256, 282], [326, 240], [348, 174], [314, 100],
      [248, 42], [150, 30], [72, 66], [32, 156], [48, 248],
      [106, 284], [174, 228], [196, 140], [146, 94], [92, 128]
    ]
  }
];
const arenaCount = ARENA_THEMES.length;
export const trackCount = arenaCount * 4;

// Each three-stage chapter ends with a forge or temple challenge.
export function arenaIndexForLevel(level) {
  const chapter = Math.floor((level - 1) / 3);
  return level % 3 ? chapter % 6 : 6 + chapter % 2;
}

export function routeForLevel(level) {
  const arena = arenaIndexForLevel(level);
  const tour = arena < 6 ? Math.floor((level - 1) / 18) * 2 + (level - 1) % 3 : Math.floor((level - 1) / 6);
  return arena + (tour % 4) * arenaCount;
}

export function arenaById(arenaId) {
  return ARENA_THEMES.findIndex(a => a.id === arenaId);
}

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (
    (2 * p1) +
    (-p0 + p2) * t +
    (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
    (-p0 + 3 * p1 - 3 * p2 + p3) * t3
  );
}

const compiledTracks = new Map();

export function getTrack(trackIndex) {
  const idx = ((trackIndex % trackCount) + trackCount) % trackCount;
  if (compiledTracks.has(idx)) return compiledTracks.get(idx);

  const theme = ARENA_THEMES[idx % arenaCount];
  const variant = Math.floor(idx / arenaCount);
  const tpl = variant % 2 ? alternateRoutes[idx % arenaCount] : theme;
  const pts = variant >= 2 ? tpl.points.slice().reverse() : tpl.points;
  const n = pts.length;
  const ext = [
    [2 * pts[0][0] - pts[1][0], 2 * pts[0][1] - pts[1][1]],
    ...pts,
    [2 * pts[n - 1][0] - pts[n - 2][0], 2 * pts[n - 1][1] - pts[n - 2][1]]
  ];

  const rawX = [];
  const rawY = [];
  const rawS = [0];
  const stepsPerSeg = 48;
  let totalLen = 0;

  for (let seg = 0; seg < n - 1; seg++) {
    const p0 = ext[seg], p1 = ext[seg + 1], p2 = ext[seg + 2], p3 = ext[seg + 3];
    const limit = seg === n - 2 ? stepsPerSeg : stepsPerSeg - 1;
    for (let k = 0; k <= limit; k++) {
      const t = k / stepsPerSeg;
      const x = catmullRom(p0[0], p1[0], p2[0], p3[0], t);
      const y = catmullRom(p0[1], p1[1], p2[1], p3[1], t);
      if (rawX.length > 0) {
        totalLen += Math.hypot(x - rawX[rawX.length - 1], y - rawY[rawY.length - 1]);
        rawS.push(totalLen);
      }
      rawX.push(x);
      rawY.push(y);
    }
  }

  const samples = 1024;
  const stepS = totalLen / samples;
  const lutX = new Float32Array(samples + 1);
  const lutY = new Float32Array(samples + 1);
  const lutTx = new Float32Array(samples + 1);
  const lutTy = new Float32Array(samples + 1);

  let cursor = 0;
  for (let i = 0; i <= samples; i++) {
    const target = i === samples ? totalLen : i * stepS;
    while (cursor < rawS.length - 2 && rawS[cursor + 1] < target) cursor++;
    const s0 = rawS[cursor], s1 = rawS[cursor + 1];
    const f = s1 > s0 ? (target - s0) / (s1 - s0) : 0;
    lutX[i] = rawX[cursor] + (rawX[cursor + 1] - rawX[cursor]) * f;
    lutY[i] = rawY[cursor] + (rawY[cursor + 1] - rawY[cursor]) * f;
  }

  for (let i = 0; i <= samples; i++) {
    const prev = Math.max(0, i - 1);
    const next = Math.min(samples, i + 1);
    const dx = lutX[next] - lutX[prev];
    const dy = lutY[next] - lutY[prev];
    const len = Math.hypot(dx, dy) || 1;
    lutTx[i] = dx / len;
    lutTy[i] = dy / len;
  }

  const compiled = {
    index: idx,
    id: theme.id,
    name: theme.name,
    accent: theme.accent,
    launcher: {...tpl.launcher},
    length: totalLen,
    samples,
    stepS,
    lutX,
    lutY,
    lutTx,
    lutTy
  };
  compiledTracks.set(idx, compiled);
  return compiled;
}

export function sampleTrack(track, s) {
  if (s <= 0) {
    return {
      x: track.lutX[0] + track.lutTx[0] * s,
      y: track.lutY[0] + track.lutTy[0] * s,
      tx: track.lutTx[0],
      ty: track.lutTy[0]
    };
  }
  if (s >= track.length) {
    const last = track.samples;
    const over = s - track.length;
    return {
      x: track.lutX[last] + track.lutTx[last] * over,
      y: track.lutY[last] + track.lutTy[last] * over,
      tx: track.lutTx[last],
      ty: track.lutTy[last]
    };
  }
  const exact = s / track.stepS;
  const idx = Math.min(track.samples - 1, exact | 0);
  const f = exact - idx;
  const x = track.lutX[idx] + (track.lutX[idx + 1] - track.lutX[idx]) * f;
  const y = track.lutY[idx] + (track.lutY[idx + 1] - track.lutY[idx]) * f;
  let tx = track.lutTx[idx] + (track.lutTx[idx + 1] - track.lutTx[idx]) * f;
  let ty = track.lutTy[idx] + (track.lutTy[idx + 1] - track.lutTy[idx]) * f;
  const len = Math.hypot(tx, ty) || 1;
  tx /= len;
  ty /= len;
  return {x, y, tx, ty};
}

function campaignSeedFor(level) {
  return (Math.imul(level, 0x9e3779b1) ^ 0x51f2a7c3) >>> 0;
}

function buildWaveColors(total, colors, rand, clumpChance) {
  const list = [];
  let lastColor = -1;
  while (list.length < total) {
    let c = rand(colors);
    if (c === lastColor && colors > 1) {
      c = (c + 1 + rand(colors - 1)) % colors;
    }
    const maxRem = total - list.length;
    const clump = maxRem >= 2 && rand(100) < clumpChance ? 2 : 1;
    for (let k = 0; k < clump; k++) list.push(c);
    lastColor = c;
  }
  return list;
}

function nextSupplyColor(state) {
  const present = activeColors(state);
  const pool = present.length > 0 ? present : Array.from({length: state.colors}, (_, i) => i);
  state.drawStep = (state.drawStep + 1) >>> 0;
  const mixed = ((state.seed ^ Math.imul(state.drawStep, 0x85ebca6b)) >>> 0);
  const rand = seededRandom(mixed);
  return pool[rand(pool.length)];
}

export function activeColors(state) {
  const set = new Set();
  for (let i = 0; i < state.chain.length; i++) set.add(state.chain[i].color);
  for (let i = 0; i < state.queue.length; i++) set.add(state.queue[i]);
  return Array.from(set);
}

export function syncShooterColors(state) {
  const present = activeColors(state);
  if (!present.length) return;
  if (!present.includes(state.currentColor)) {
    state.currentColor = present.includes(state.nextColor) ? state.nextColor : nextSupplyColor(state);
  }
  if (!present.includes(state.nextColor)) {
    state.nextColor = nextSupplyColor(state);
  }
}

function buildBoard({size, seed, trackIndex, arenaChoice = 'auto', colors, speed, clumpChance, level = null}) {
  const cleanSeed = seed >>> 0;
  const rand = seededRandom(cleanSeed ^ 0x2c1b3c6d);
  const wave = buildWaveColors(size, colors, rand, clumpChance);
  const initialCount = Math.min(8, size);
  const chain = [];
  let nextId = 1;
  for (let i = 0; i < initialCount; i++) {
    const color = wave[initialCount - 1 - i];
    chain.push({
      id: nextId++,
      color,
      s: i * SHELL_DIAM,
      shot: false
    });
  }
  const queue = wave.slice(initialCount);
  const track = getTrack(trackIndex);
  const defaultAim = Math.atan2(WORLD_H * 0.5 - track.launcher.y, WORLD_W * 0.5 - track.launcher.x);

  const state = {
    generator: GENERATOR_VERSION,
    level,
    size,
    total: size,
    seed: cleanSeed,
    trackIndex: track.index,
    arenaChoice,
    colors,
    speed,
    par: parForTotal(size, colors),
    nextId,
    chain,
    queue,
    projectiles: [],
    cleared: 0,
    shots: 0,
    charge: 0,
    powerArmed: false,
    powersUsed: 0,
    maxCombo: 0,
    chainCombo: 0,
    drawStep: 0,
    currentColor: 0,
    nextColor: 0,
    aimAngle: Number.isFinite(defaultAim) ? defaultAim : -Math.PI / 2,
    introLeft: 1.35,
    knockbackVel: 0,
    hintFrozen: false,
    won: false,
    lost: false
  };
  state.currentColor = nextSupplyColor(state);
  state.nextColor = nextSupplyColor(state);
  if (colors > 1 && state.nextColor === state.currentColor) {
    const present = activeColors(state).filter(c => c !== state.currentColor);
    if (present.length) state.nextColor = present[rand(present.length)];
  }
  return state;
}

export function canContinue(record) {
  if (!record || record.generator !== GENERATOR_VERSION) return false;
  if (record.won || record.lost) return false;
  if (!Array.isArray(record.chain) || !Array.isArray(record.queue)) return false;
  // A wave may still contain unmatched shells fired by the player.
  if (record.chain.length === 0 && record.queue.length === 0) return false;
  return true;
}

function recomputeCleared(state) {
  let waveRemaining = state.queue.length;
  for (let i = 0; i < state.chain.length; i++) {
    if (!state.chain[i].shot) waveRemaining++;
  }
  state.cleared = Math.max(0, Math.min(state.total, state.total - waveRemaining));
}

function hydrateBoard(saved, fallbackFactory) {
  if (!canContinue(saved)) return fallbackFactory();
  const track = getTrack(saved.trackIndex ?? 0);
  const hydrated = {
    charge: 0,
    powersUsed: 0,
    powerArmed: false,
    ...saved,
    trackIndex: track.index,
    arenaChoice: saved.arenaChoice ?? 'auto',
    chain: saved.chain.map(m => ({id: m.id, color: m.color, s: m.s, shot: Boolean(m.shot)})),
    queue: [...saved.queue],
    projectiles: Array.isArray(saved.projectiles) ? saved.projectiles.map(p => ({...p})) : [],
    knockbackVel: Number(saved.knockbackVel) || 0,
    introLeft: Number(saved.introLeft) || 0,
    hintFrozen: false,
    won: false,
    lost: false
  };
  recomputeCleared(hydrated);
  return hydrated;
}

export function campaignBoard(level, saved = null) {
  if (!Number.isInteger(level) || level < 1 || level > campaignLength) {
    throw new RangeError('Invalid campaign level');
  }
  const size = shellCount(level);
  const colors = colorCountForLevel(level);
  const speed = speedForLevel(level);
  const seed = campaignSeedFor(level);
  const trackIndex = routeForLevel(level);
  const clumpChance = Math.max(30, 58 - Math.floor(level * 0.32));
  const create = () => buildBoard({
    size,
    seed,
    trackIndex,
    arenaChoice: getTrack(trackIndex).id,
    colors,
    speed,
    clumpChance,
    level
  });
  if (saved && saved.level === level && saved.size === size) {
    return hydrateBoard(saved, create);
  }
  return create();
}

export function freeBoard(size, seed = 0, options = {}) {
  if (!bastionRange.allows(size)) {
    throw new RangeError(`Unsupported Color Bastion wave size: ${size}`);
  }
  const cleanSeed = seed >>> 0;
  const rand = seededRandom(cleanSeed ^ 0x6a09e667);
  const arenaChoice = typeof options === 'object' && options !== null
    ? (options.arena ?? 'auto')
    : 'auto';
  const explicitIdx = arenaById(arenaChoice);
  const trackIndex = explicitIdx >= 0 ? explicitIdx : rand(arenaCount);
  const generator = (typeof options === 'number' ? options : options?.generator) ?? GENERATOR_VERSION;
  const colors = colorCountForSize(size);
  const speed = speedForSize(size);
  const clumpChance = size <= 44 ? 52 : size <= 72 ? 42 : 34;
  const board = buildBoard({
    size,
    seed: cleanSeed,
    trackIndex,
    arenaChoice: explicitIdx >= 0 ? arenaChoice : 'auto',
    colors,
    speed,
    clumpChance,
    level: null
  });
  board.generator = generator;
  return board;
}

export function powerFor(state) {
  const {id} = getTrack(state.trackIndex);
  if (id === 'volcano') return 'blast';
  if (id === 'astral') return 'prism';
  return state.powersUsed % 2 ? 'prism' : 'blast';
}

export function chargeGoal(state) {
  const {id} = getTrack(state.trackIndex);
  return id === 'volcano' || id === 'astral' ? 3 : 5;
}

export function togglePower(state) {
  if (!state || state.won || state.lost || state.charge < chargeGoal(state)) return false;
  state.powerArmed = !state.powerArmed;
  return true;
}

export function swapColors(state) {
  if (state?.powerArmed) return togglePower(state);
  if (!state || state.won || state.lost) return false;
  if (state.currentColor === state.nextColor) return false;
  const tmp = state.currentColor;
  state.currentColor = state.nextColor;
  state.nextColor = tmp;
  return true;
}

export function shootShell(state, angle) {
  if (!state || state.won || state.lost || !Number.isFinite(angle)) return null;
  if (state.projectiles.length >= 3) return null;
  const track = getTrack(state.trackIndex);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const projectile = {
    x: track.launcher.x + cos * LAUNCH_OFFSET,
    y: track.launcher.y + sin * LAUNCH_OFFSET,
    vx: cos * PROJECTILE_SPEED,
    vy: sin * PROJECTILE_SPEED,
    color: state.currentColor
  };
  if (state.powerArmed) {
    projectile.power = powerFor(state);
    state.powerArmed = false;
    state.charge = 0;
    state.powersUsed++;
  }
  state.aimAngle = angle;
  state.projectiles.push(projectile);
  state.shots++;
  state.hintFrozen = false;
  if (!projectile.power) {
    state.currentColor = state.nextColor;
    state.nextColor = nextSupplyColor(state);
  }
  return projectile;
}

function findSameColorRun(chain, index) {
  const color = chain[index].color;
  let start = index;
  let end = index;
  while (start > 0 && chain[start - 1].color === color && chain[start].s - chain[start - 1].s <= SHELL_DIAM + 1.5) {
    start--;
  }
  while (end < chain.length - 1 && chain[end + 1].color === color && chain[end + 1].s - chain[end].s <= SHELL_DIAM + 1.5) {
    end++;
  }
  return {start, end, count: end - start + 1, color};
}

function popRunIfMatched(state, track, pivotIndex, isChainReaction) {
  if (pivotIndex < 0 || pivotIndex >= state.chain.length) return null;
  const run = findSameColorRun(state.chain, pivotIndex);
  if (run.count < 3) return null;

  const removed = state.chain.splice(run.start, run.count);
  return finishPop(state, track, removed, isChainReaction);
}

export function powerTargets(chain, hitIdx, power) {
  const target = chain[hitIdx];
  return chain.filter(m => power === 'prism'
    ? m.color === target.color
    : Math.abs(m.s - target.s) <= 2 * SHELL_DIAM + 1);
}

function finishPop(state, track, removed, isChainReaction, power = null, center = null) {
  const combo = isChainReaction ? state.chainCombo + 1 : 1;
  state.chainCombo = combo;
  if (combo > state.maxCombo) state.maxCombo = combo;

  if (!power) {
    const gain = removed.filter(m => !m.shot).length;
    state.charge = Math.min(chargeGoal(state), state.charge + gain);
  }
  recomputeCleared(state);

  const items = removed.map(m => {
    const pos = sampleTrack(track, m.s);
    return {id: m.id, color: m.color, s: m.s, x: pos.x, y: pos.y};
  });
  const mid = items[(items.length / 2) | 0];

  state.knockbackVel = -Math.min(230, 88 + combo * 36);

  if (state.chain.length === 0 && state.queue.length === 0) {
    state.won = true;
    state.cleared = state.total;
    state.projectiles.length = 0;
  } else {
    syncShooterColors(state);
  }

  return {
    type: 'pop',
    combo,
    count: removed.length,
    color: mid.color,
    power,
    x: center?.x ?? mid.x,
    y: center?.y ?? mid.y,
    items
  };
}

function insertShellAt(state, track, hitIdx, along, color) {
  const chain = state.chain;
  let insertIdx;
  let insertS;

  if (along >= 0) {
    insertIdx = hitIdx + 1;
    insertS = chain[hitIdx].s + SHELL_DIAM;
  } else {
    insertIdx = hitIdx;
    const hasTouchingBehind = hitIdx > 0 && chain[hitIdx].s - chain[hitIdx - 1].s <= SHELL_DIAM + 1.2;
    if (hasTouchingBehind) {
      insertS = chain[hitIdx].s;
    } else {
      insertS = Math.max(0, chain[hitIdx].s - SHELL_DIAM);
    }
  }

  const inserted = {
    id: state.nextId++,
    color,
    s: insertS,
    shot: true
  };
  chain.splice(insertIdx, 0, inserted);

  for (let i = insertIdx + 1; i < chain.length; i++) {
    const minS = chain[i - 1].s + SHELL_DIAM;
    if (chain[i].s < minS) {
      chain[i].s = minS;
    } else {
      break;
    }
  }
  return insertIdx;
}

function spawnFromQueue(state) {
  while (state.queue.length > 0) {
    if (state.chain.length === 0) {
      state.chain.push({
        id: state.nextId++,
        color: state.queue.shift(),
        s: 0,
        shot: false
      });
      continue;
    }
    if (state.chain[0].s >= SHELL_DIAM) {
      state.chain.unshift({
        id: state.nextId++,
        color: state.queue.shift(),
        s: state.chain[0].s - SHELL_DIAM,
        shot: false
      });
    } else {
      break;
    }
  }
}

export function stepGame(state, dtSeconds) {
  const events = [];
  if (!state || state.won || state.lost) return events;
  const dt = Math.min(0.05, Math.max(0, dtSeconds));
  if (dt <= 0) return events;

  const track = getTrack(state.trackIndex);

  // 1. Advance convoy segments along the rail trench (unless frozen by an active hint).
  if (!state.hintFrozen) {
    spawnFromQueue(state);

    const chain = state.chain;
    if (chain.length > 0) {
      const CONTACT_EPS = 0.05;
      const segments = [];
      let segStart = 0;
      for (let i = 0; i < chain.length - 1; i++) {
        if (chain[i + 1].s - chain[i].s > SHELL_DIAM + CONTACT_EPS) {
          segments.push({start: segStart, end: i});
          segStart = i + 1;
        }
      }
      segments.push({start: segStart, end: chain.length - 1});

      let rearVel = state.speed;
      if (state.introLeft > 0) {
        state.introLeft = Math.max(0, state.introLeft - dt);
        const boost = (state.introLeft / 1.35) * 145;
        rearVel = state.speed + boost;
      }
      if (state.knockbackVel < 0) {
        rearVel = state.knockbackVel;
        state.knockbackVel = Math.min(0, state.knockbackVel + 380 * dt);
      } else {
        const headS = chain[chain.length - 1].s;
        if (headS > track.length * 0.8) {
          const dangerT = Math.min(1, (headS - track.length * 0.8) / (track.length * 0.2));
          rearVel *= 1 - 0.45 * dangerT;
        }
      }

      const delta0 = rearVel * dt;
      const actualDelta0 = chain[0].s + delta0 < 0 ? -chain[0].s : delta0;
      for (let i = segments[0].start; i <= segments[0].end; i++) {
        chain[i].s += actualDelta0;
      }

      const pullingGaps = new Set();
      for (let segIdx = 1; segIdx < segments.length; segIdx++) {
        const prevSeg = segments[segIdx - 1];
        const curSeg = segments[segIdx];
        const leftColor = chain[prevSeg.end].color;
        const rightColor = chain[curSeg.start].color;
        if (leftColor === rightColor) {
          pullingGaps.add(prevSeg.end);
          const pullDelta = -PULLBACK_SPEED * dt;
          for (let i = curSeg.start; i <= curSeg.end; i++) {
            chain[i].s += pullDelta;
          }
        }
      }

      let closedMatchPivot = -1;
      for (let i = 0; i < chain.length - 1; i++) {
        const minNext = chain[i].s + SHELL_DIAM;
        if (chain[i + 1].s <= minNext + CONTACT_EPS) {
          const wasGap = segments.some(s => s.end === i);
          if (chain[i + 1].s < minNext || wasGap) {
            chain[i + 1].s = minNext;
          }
          if (wasGap && pullingGaps.has(i) && closedMatchPivot === -1) {
            closedMatchPivot = i;
          }
        }
      }

      spawnFromQueue(state);

      if (closedMatchPivot !== -1) {
        const popEv = popRunIfMatched(state, track, closedMatchPivot, true);
        if (popEv) {
          events.push(popEv);
        } else {
          events.push({type: 'clack'});
        }
      }
    }
  }

  // 2. Step fired cannon shells with sub-stepping for tunnel-free collision accuracy.
  if (state.projectiles.length > 0 && !state.won && !state.lost) {
    const hitRadius = SHELL_RADIUS * 1.88;
    const hitRadiusSq = hitRadius * hitRadius;

    for (let pIdx = state.projectiles.length - 1; pIdx >= 0; pIdx--) {
      const proj = state.projectiles[pIdx];
      const travel = Math.hypot(proj.vx, proj.vy) * dt;
      const subSteps = Math.max(1, Math.ceil(travel / (SHELL_RADIUS * 0.55)));
      const subDt = dt / subSteps;
      let removedProj = false;

      for (let step = 0; step < subSteps; step++) {
        proj.x += proj.vx * subDt;
        proj.y += proj.vy * subDt;

        if (proj.x < -36 || proj.x > WORLD_W + 36 || proj.y < -36 || proj.y > WORLD_H + 36) {
          state.projectiles.splice(pIdx, 1);
          syncShooterColors(state);
          removedProj = true;
          break;
        }

        let bestIdx = -1;
        let bestDistSq = hitRadiusSq;
        let bestSample = null;

        for (let i = 0; i < state.chain.length; i++) {
          const m = state.chain[i];
          if (m.s < -SHELL_RADIUS * 0.4) continue;
          const pos = sampleTrack(track, m.s);
          const dx = proj.x - pos.x;
          const dy = proj.y - pos.y;
          const dSq = dx * dx + dy * dy;
          if (dSq <= bestDistSq) {
            bestDistSq = dSq;
            bestIdx = i;
            bestSample = pos;
          }
        }

        if (bestIdx !== -1) {
          state.projectiles.splice(pIdx, 1);
          removedProj = true;
          if (proj.power) {
            const targets = powerTargets(state.chain, bestIdx, proj.power);
            state.chain = state.chain.filter(m => !targets.includes(m));
            events.push(finishPop(state, track, targets, false, proj.power, bestSample));
            break;
          }
          const along = (proj.x - bestSample.x) * bestSample.tx + (proj.y - bestSample.y) * bestSample.ty;
          const insertedIdx = insertShellAt(state, track, bestIdx, along, proj.color);
          const popEv = popRunIfMatched(state, track, insertedIdx, false);
          if (popEv) {
            events.push(popEv);
          } else {
            state.chainCombo = 0;
            const insPos = sampleTrack(track, state.chain[insertedIdx].s);
            events.push({
              type: 'insert',
              color: proj.color,
              x: insPos.x,
              y: insPos.y
            });
            syncShooterColors(state);
          }
          break;
        }
      }

      if (removedProj && state.won) break;
    }
  }

  // 3. Check victory or citadel breach defeat.
  if (!state.won && state.chain.length === 0 && state.queue.length === 0) {
    state.won = true;
    state.cleared = state.total;
    state.projectiles.length = 0;
  }
  if (!state.won && !state.lost && state.chain.length > 0) {
    const head = state.chain[state.chain.length - 1];
    if (head.s >= track.length) {
      state.lost = true;
      state.projectiles.length = 0;
      events.push({type: 'loss'});
    }
  }

  return events;
}

export function simulateShot(state, angle) {
  const track = getTrack(state.trackIndex);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  let x = track.launcher.x + cos * LAUNCH_OFFSET;
  let y = track.launcher.y + sin * LAUNCH_OFFSET;
  const stepDist = SHELL_RADIUS * 0.45;
  const hitRadiusSq = (SHELL_RADIUS * 1.88) ** 2;

  const shellSamples = state.chain.map(m => (m.s >= -SHELL_RADIUS * 0.4 ? sampleTrack(track, m.s) : null));

  for (let iter = 0; iter < 120; iter++) {
    x += cos * stepDist;
    y += sin * stepDist;
    if (x < -20 || x > WORLD_W + 20 || y < -20 || y > WORLD_H + 20) return null;

    let bestIdx = -1;
    let bestDistSq = hitRadiusSq;
    for (let i = 0; i < state.chain.length; i++) {
      const pos = shellSamples[i];
      if (!pos) continue;
      const dx = x - pos.x;
      const dy = y - pos.y;
      const dSq = dx * dx + dy * dy;
      if (dSq <= bestDistSq) {
        bestDistSq = dSq;
        bestIdx = i;
      }
    }

    if (bestIdx !== -1) {
      const pos = shellSamples[bestIdx];
      const along = (x - pos.x) * pos.tx + (y - pos.y) * pos.ty;
      return {
        hitIdx: bestIdx,
        along,
        hitX: x,
        hitY: y,
        shellX: pos.x,
        shellY: pos.y
      };
    }
  }
  return null;
}

function evaluateInsertion(chain, hitIdx, along, color, trackLen) {
  const sim = chain.map(m => ({color: m.color, s: m.s}));
  let insertIdx;
  let insertS;
  if (along >= 0) {
    insertIdx = hitIdx + 1;
    insertS = sim[hitIdx].s + SHELL_DIAM;
  } else {
    insertIdx = hitIdx;
    const hasBehind = hitIdx > 0 && sim[hitIdx].s - sim[hitIdx - 1].s <= SHELL_DIAM + 1.2;
    insertS = hasBehind ? sim[hitIdx].s : Math.max(0, sim[hitIdx].s - SHELL_DIAM);
  }
  sim.splice(insertIdx, 0, {color, s: insertS});
  for (let i = insertIdx + 1; i < sim.length; i++) {
    const minS = sim[i - 1].s + SHELL_DIAM;
    if (sim[i].s < minS) sim[i].s = minS;
    else break;
  }

  const run = findSameColorRun(sim, insertIdx);
  const pops = run.count >= 3;
  if (!pops && sim[sim.length - 1].s >= trackLen - 4) {
    return -1e6;
  }

  const urgency = sim[insertIdx].s / Math.max(1, trackLen);
  if (pops) {
    const leftIdx = run.start - 1;
    const rightIdx = run.end + 1;
    const cascade = leftIdx >= 0 && rightIdx < sim.length && sim[leftIdx].color === sim[rightIdx].color ? 400 : 0;
    return 1000 + run.count * 120 + cascade + urgency * 80;
  }
  if (run.count === 2) {
    return 300 + urgency * 60;
  }
  return 40 + urgency * 20;
}

export function hintFor(state) {
  if (!state || state.won || state.lost || state.chain.length === 0) return null;
  const track = getTrack(state.trackIndex);
  const lx = track.launcher.x;
  const ly = track.launcher.y;

  let best = null;
  const offsets = [0, -SHELL_RADIUS * 0.42, SHELL_RADIUS * 0.42];
  const colorChoices = state.powerArmed || state.currentColor === state.nextColor
    ? [{color: state.currentColor, needSwap: false}]
    : [
        {color: state.currentColor, needSwap: false},
        {color: state.nextColor, needSwap: true}
      ];

  for (let i = 0; i < state.chain.length; i++) {
    const m = state.chain[i];
    if (m.s < 0 || m.s >= track.length) continue;
    const pos = sampleTrack(track, m.s);

    for (const off of offsets) {
      const aimX = pos.x + pos.tx * off;
      const aimY = pos.y + pos.ty * off;
      const angle = Math.atan2(aimY - ly, aimX - lx);
      const hit = simulateShot(state, angle);
      if (!hit) continue;

      for (const choice of colorChoices) {
        const rawScore = state.powerArmed
          ? 1000 + powerTargets(state.chain, hit.hitIdx, powerFor(state)).length * 120
          : evaluateInsertion(state.chain, hit.hitIdx, hit.along, choice.color, track.length);
        const adjusted = rawScore - (choice.needSwap ? 35 : 0);
        if (!best || adjusted > best.score) {
          const hitPos = sampleTrack(track, state.chain[hit.hitIdx].s);
          const targetX = hitPos.x + hitPos.tx * (hit.along >= 0 ? SHELL_RADIUS * 0.35 : -SHELL_RADIUS * 0.35);
          const targetY = hitPos.y + hitPos.ty * (hit.along >= 0 ? SHELL_RADIUS * 0.35 : -SHELL_RADIUS * 0.35);
          best = {
            score: adjusted,
            angle,
            targetX,
            targetY,
            hitIdx: hit.hitIdx,
            shellId: state.chain[hit.hitIdx].id,
            color: choice.color,
            needSwap: choice.needSwap,
            reason: rawScore >= 1000 ? 'pop' : rawScore >= 300 ? 'pair' : 'aim'
          };
        }
      }
    }
  }

  return best;
}
