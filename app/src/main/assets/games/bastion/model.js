import {adventure, arsenal, fly, markShell, obstacle, pace, tickAdventure, tower} from './adventure.js';
import {campaignLength, campaignStage, sizeRange} from '../../shared/campaign.js';
import {seededRandom} from '../../random.js';
import {variant} from '../../shared/record-run.js';

export const GENERATOR_VERSION = 2;
export const lastLevel = campaignLength;
export const WORLD_W = 380;
export const WORLD_H = 320;
export const SHELL_RADIUS = 12;
export const SHELL_DIAM = SHELL_RADIUS * 2;
export const LAUNCH_OFFSET = 25;
export const PROJECTILE_SPEED = 490;
export const PULLBACK_SPEED = 215;
const DOCK_TIME = 0.17;
export const EMERGE_TIME = 0.14;
const RECOIL_TIME = 0.38;
const smoothstep = t => t * t * (3 - 2 * t);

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
      [34, 80], [109, 25], [190, 28], [278, 30], [347, 81],
      [353, 160], [343, 241], [274, 290], [190, 293], [101, 286],
      [40, 233], [38, 155], [65, 104], [125, 74], [190, 72],
      [260, 81], [299, 134], [290, 201], [234, 238], [163, 236],
      [104, 192]
    ]
  },
  {
    id: 'mountain',
    name: 'Гірський перевал',
    accent: '#ff925c',
    launcher: {x: 190, y: 258},
    points: [
      [28, 47], [110, 33], [190, 38], [272, 31], [341, 41],
      [356, 80], [335, 116], [264, 116], [190, 108], [111, 111],
      [49, 113], [26, 151], [51, 193], [124, 184], [190, 175],
      [265, 179], [336, 192], [349, 243], [294, 282]
    ]
  },
  {
    id: 'harbor',
    name: 'Портова фортеця',
    accent: '#62e8fc',
    launcher: {x: 190, y: 168},
    points: [
      [38, 285], [32, 190], [35, 89], [80, 30], [152, 40],
      [228, 40], [300, 30], [345, 89], [351, 191], [342, 278],
      [275, 294], [246, 235], [272, 151], [249, 91], [190, 79],
      [131, 90], [108, 151], [128, 232], [101, 289]
    ]
  },
  {
    id: 'desert',
    name: 'Піщана цитадель',
    accent: '#ffcc58',
    launcher: {x: 112, y: 160},
    points: [
      [205, 29], [101, 29], [36, 72], [26, 160], [36, 248],
      [101, 292], [196, 292], [289, 285], [348, 236], [354, 156],
      [342, 75], [281, 32], [221, 61], [206, 128], [223, 204],
      [282, 210], [305, 162], [266, 102]
    ]
  },
  {
    id: 'frost',
    name: 'Крижаний бастіон',
    accent: '#a6eaff',
    launcher: {x: 190, y: 160},
    points: [
      [346, 80], [271, 25], [190, 28], [102, 30], [33, 81],
      [27, 160], [37, 241], [106, 290], [190, 293], [279, 286],
      [340, 233], [342, 155], [315, 104], [255, 74], [190, 72],
      [120, 81], [81, 134], [90, 201], [146, 238], [217, 236],
      [276, 192]
    ]
  },
  {
    id: 'royal',
    name: 'Королівський замок',
    accent: '#edabff',
    launcher: {x: 190, y: 72},
    points: [
      [341, 28], [350, 116], [348, 206], [320, 282], [243, 295],
      [190, 273], [137, 295], [60, 282], [32, 206], [24, 120],
      [36, 36], [106, 37], [117, 114], [83, 201], [142, 235],
      [237, 234], [300, 202], [294, 137], [240, 126], [190, 168],
      [146, 151]
    ]
  },
  {
    id: 'volcano',
    name: 'Драконяча кузня',
    accent: '#ff793b',
    launcher: {x: 190, y: 165},
    points: [
      [36, 274], [36, 166], [26, 69], [70, 24], [134, 39],
      [190, 86], [246, 40], [310, 24], [354, 69], [346, 166],
      [353, 267], [299, 297], [241, 264], [191, 231], [142, 273],
      [91, 266], [78, 209], [112, 158], [88, 86]
    ]
  },
  {
    id: 'astral',
    name: 'Зоряний храм',
    accent: '#bf91ff',
    launcher: {x: 192, y: 158},
    points: [
      [102, 233], [84, 158], [132, 96], [212, 78], [284, 122],
      [281, 200], [219, 246], [130, 289], [55, 271], [25, 193],
      [49, 101], [128, 37], [223, 22], [313, 59], [357, 141],
      [333, 226], [259, 290]
    ]
  }
];

// The second and third tours introduce new approaches, then reverse the siege.
// Each pair is a route and a firing position, independent of the scenery.
const alternateRoutes = [
  {
    launcher: {x: 104, y: 158},
    points: [
      [32, 222], [29, 92], [82, 30], [171, 34], [223, 99],
      [211, 217], [264, 286], [335, 276], [355, 198], [352, 101],
      [311, 41], [253, 64], [269, 150], [303, 215]
    ]
  },
  {
    launcher: {x: 192, y: 90},
    points: [
      [27, 293], [90, 231], [79, 142], [41, 64], [98, 27],
      [193, 28], [290, 24], [342, 69], [293, 142], [308, 216],
      [332, 264], [301, 301], [244, 283], [190, 212], [123, 257],
      [90, 293]
    ]
  },
  {
    launcher: {x: 268, y: 162},
    points: [
      [186, 95], [101, 75], [72, 144], [124, 197], [188, 214],
      [251, 274], [323, 292], [353, 221], [353, 101], [302, 34],
      [204, 28], [80, 24], [24, 91], [28, 207], [90, 282],
      [176, 287]
    ]
  },
  {
    launcher: {x: 188, y: 238},
    points: [
      [36, 286], [33, 138], [51, 40], [120, 34], [140, 123],
      [190, 154], [232, 121], [258, 34], [324, 41], [350, 140],
      [357, 260], [295, 283], [257, 224], [292, 124]
    ]
  },
  {
    launcher: {x: 184, y: 168},
    points: [
      [249, 184], [301, 117], [249, 65], [187, 25], [116, 58],
      [49, 103], [23, 173], [72, 233], [139, 276], [209, 291],
      [291, 254], [350, 182], [345, 95], [289, 27]
    ]
  },
  {
    launcher: {x: 189, y: 141},
    points: [
      [26, 26], [71, 105], [134, 75], [192, 26], [239, 64],
      [280, 86], [316, 63], [357, 84], [352, 154], [311, 237],
      [248, 213], [190, 209], [132, 218], [103, 198], [66, 170],
      [22, 192], [28, 272], [111, 299], [204, 279], [295, 299],
      [353, 242]
    ]
  },
  {
    launcher: {x: 278, y: 103},
    points: [
      [27, 69], [84, 25], [153, 44], [174, 110], [107, 148],
      [88, 209], [143, 243], [200, 173], [209, 71], [271, 20],
      [347, 55], [356, 159], [313, 238], [232, 281], [135, 294],
      [44, 271], [21, 191], [73, 112]
    ]
  },
  {
    launcher: {x: 112, y: 208},
    points: [
      [191, 279], [258, 288], [332, 245], [356, 174], [319, 96],
      [250, 36], [149, 23], [66, 60], [24, 155], [40, 255],
      [108, 298], [182, 236], [207, 137], [149, 83], [84, 132]
    ]
  }
];
const arenaCount = ARENA_THEMES.length;
export const challenges = [
  {id: 'mines', name: 'Лісові копальні', arena: 0},
  {id: 'bridge', name: 'Вісімка над прірвою', arena: 1},
  {id: 'twins', name: 'Дві гавані', arena: 2},
  {id: 'vaults', name: 'Підземні канали', arena: 3},
  {id: 'summit', name: 'Крижаний віадук', arena: 4},
  {id: 'guards', name: 'Подвійна варта', arena: 5},
  {id: 'fork', name: 'Роздоріжжя', arena: 1},
  {id: 'rift', name: 'Зоряний розлом', arena: 7}
];
export const trackCount = arenaCount * (4 + challenges.length);

// Keep the first four tours addressable for saved battles.
const tourPlan = [
  [0,4,0], [0,5,0], [0,6,7], [1,7,5], [0,8,6], [1,9,8],
  [2,5,9], [1,6,4], [3,8,1], [0,9,2], [2,4,3], [0,7,6]
];

function challengeRoute(variant, theme, arena) {
  if (variant >= 10) return {
    launcher: {x:190, y:160}, fork: variant === 10, warp: variant === 11,
    points: [[30,139],[18,67],[120,39],[190,48],[270,48],[357,59],
      [351,163],[365,275],[290,296],[174,276],[34,306],[24,195]]
  };
  if (variant === 4 || variant === 7) {
    const source = variant === 4 ? theme : alternateRoutes[arena];
    return {...source, tunnels: variant === 4 ? [0.24, 0.66] : [0.15, 0.45, 0.78]};
  }
  if (variant === 5 || variant === 8) {
    const points = [[29,193],[26,272],[104,312],[190,160],[276,8],[366,55],
      [350,160],[366,265],[276,312],[190,160],[104,8],[26,48],[29,127]];
    return variant === 5
      ? {points, launcher: {x: 278, y: 160}, bridge: true}
      : {points: [[244,296],[301,300],[328,231],[190,160],[52,89],[90,15],[190,27],
          [290,15],[328,89],[190,160],[52,231],[79,300],[136,296]],
        launcher: {x: 190, y: 86}, bridge: true, tunnels: [0.5]};
  }
  const hook = [[144,110],[20,113],[17,29],[113,23],[268,23],[362,29],[361,130],[250,118]];
  const guard = [[128,202],[128,299],[42,302],[27,174],[17,36],[138,9],[168,88],[75,128]];
  const points = variant === 6 ? hook : guard;
  return {points, secondary: points.map(([x,y]) => [380-x,320-y]),
    launcher: {x: 190, y: 160}, tunnels: variant === 9 ? [0.43] : []};
}

// Each three-stage chapter ends with a forge or temple challenge.
export function arenaIndexForLevel(level) {
  const chapter = Math.floor((level - 1) / 3);
  return level % 3 ? chapter % 6 : 6 + chapter % 2;
}

export function routeForLevel(level) {
  const arena = arenaIndexForLevel(level);
  const chapter = Math.floor((level - 1) / 3);
  if (level >= 11) {
    const stage = (level - 1) % 10;
    if (stage === 0 || stage === 5) return arena + (stage === 0 ? 10 : 9) * arenaCount;
    if (stage === 2 || stage === 6) return arena + (stage === 2 ? 5 : 8) * arenaCount;
    if (stage === 7) return arena + (chapter % 4) * arenaCount;
    if (stage === 8 && (level === 89 || level === 99)) return arena + 7 * arenaCount;
    if (stage === 8 || level === 100 || level === 90) return arena + 11 * arenaCount;
    if (stage === 9) {
      const finales = [1, 5, 9, 6, 8, 10, 7, 4, 11, 11];
      return arena + finales[Math.floor((level-1)/10)] * arenaCount;
    }
  }
  const planned = tourPlan[chapter % tourPlan.length][(level - 1) % 3];
  if (planned >= 4 || chapter < tourPlan.length) return arena + planned * arenaCount;
  const tour = arena < 6 ? Math.floor((level - 1) / 18) * 2 + (level - 1) % 3 : Math.floor((level - 1) / 6);
  return arena + (tour % 4) * arenaCount;
}

export function arenaById(arenaId) {
  const challenge = challenges.findIndex(a => a.id === arenaId);
  if (challenge >= 0) return (4 + challenge) * arenaCount + challenges[challenge].arena;
  return ARENA_THEMES.findIndex(a => a.id === arenaId);
}

// A uniform cubic B-spline gives continuous curvature at every join.
// Extrapolated end controls keep the two gates at their authored positions.
function spline(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return (u ** 3 * p0 + (4 - 6 * t * t + 3 * t ** 3) * p1 +
    (4 - 6 * u * u + 3 * u ** 3) * p2 + t ** 3 * p3) / 6;
}

const compiledTracks = new Map();

export function getTrack(trackIndex) {
  const idx = ((trackIndex % trackCount) + trackCount) % trackCount;
  if (compiledTracks.has(idx)) return compiledTracks.get(idx);

  const theme = ARENA_THEMES[idx % arenaCount];
  const variant = Math.floor(idx / arenaCount);
  const tpl = variant >= 4 ? challengeRoute(variant, theme, idx % arenaCount)
    : variant % 2 ? alternateRoutes[idx % arenaCount] : theme;
  const points = variant === 2 || variant === 3 ? tpl.points.slice().reverse() : tpl.points;
  const track = compileLane(idx, theme, tpl, points);
  track.bridge = !!tpl.bridge;
  if (tpl.fork) track.fork = {start: 101, span: 218};
  if (tpl.warp) {
    track.warp = {at: 196, skip: 140};
    track.length -= track.warp.skip;
  }
  if (tpl.secondary) track.secondary = compileLane(idx, theme, tpl, tpl.secondary);
  compiledTracks.set(idx, track);
  return track;
}

function compileLane(idx, theme, tpl, pts) {
  const n = pts.length;
  const ext = [
    [2 * pts[0][0] - pts[1][0], 2 * pts[0][1] - pts[1][1]],
    ...pts,
    [2 * pts[n - 1][0] - pts[n - 2][0], 2 * pts[n - 1][1] - pts[n - 2][1]]
  ];

  const rawX = [];
  const rawY = [];
  const rawS = [0];
  const stepsPerSeg = tpl.secondary || tpl.bridge ? 128 : 48;
  let totalLen = 0;

  for (let seg = 0; seg < n - 1; seg++) {
    const p0 = ext[seg], p1 = ext[seg + 1], p2 = ext[seg + 2], p3 = ext[seg + 3];
    const limit = seg === n - 2 ? stepsPerSeg : stepsPerSeg - 1;
    for (let k = 0; k <= limit; k++) {
      const t = k / stepsPerSeg;
      const x = spline(p0[0], p1[0], p2[0], p3[0], t);
      const y = spline(p0[1], p1[1], p2[1], p3[1], t);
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
  compiled.covers = (tpl.tunnels ?? []).map(f => ({s: f * totalLen, half: 29}));
  if (tpl.bridge) {
    // Both diagonals of the symmetric spline pass through the arena centre.
    const middle = samples >> 1;
    let under = 0;
    for (let i = 1; i < middle; i++) {
      if (Math.hypot(lutX[i] - 190, lutY[i] - 160) < Math.hypot(lutX[under] - 190, lutY[under] - 160)) under = i;
    }
    compiled.covers.push({s: under * stepS, half: 20, over: totalLen - under * stepS});
  }
  return compiled;
}

export function sampleTrack(track, s, branch = 1) {
  const pos = railPoint(track, s);
  if (track.fork) {
    const t = (s - track.fork.start) / track.fork.span;
    if (t > 0 && t < 1) {
      pos.y += branch * 24 * Math.sin(Math.PI * t) ** 2;
      pos.ty += branch * 24 * Math.PI / track.fork.span * Math.sin(2 * Math.PI * t);
      const len = Math.hypot(pos.tx, pos.ty);
      pos.tx /= len;
      pos.ty /= len;
    }
  }
  return pos;
}

function railPoint(track, s) {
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
  if (track.warp && s >= track.warp.at) s += track.warp.skip;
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

// A shell reserves its slot on impact. Its visible and hittable center slides
// into that slot together with the displaced shells, following the track.
function slideWeight(m) {
  return m.slide ? 1 - smoothstep(m.slide.age / DOCK_TIME) : 0;
}

function laneFor(track, m) {
  return m.lane ? track.secondary : track;
}

export function distanceOf(m) {
  return m.s + (m.slide?.offset ?? 0) * slideWeight(m);
}

export function headProgress(track, chain, lane = 0) {
  let progress = 0;
  for (const m of chain) {
    if ((m.lane || 0) === lane) progress = Math.max(progress, distanceOf(m) / track.length);
  }
  return progress;
}

export function exposure(track, m) {
  const covers = laneFor(track, m).covers;
  if (!covers.length) return 1;
  const s = distanceOf(m);
  for (const cover of covers) {
    const edge = Math.abs(s - cover.s) - cover.half;
    if (edge < SHELL_RADIUS) return smoothstep(Math.max(0, (edge + SHELL_RADIUS) / SHELL_DIAM));
  }
  return 1;
}

export function shellPose(track, m) {
  track = laneFor(track, m);
  const branch = forkSide(m);
  if (!m.slide) return sampleTrack(track, m.s, branch);
  const k = slideWeight(m);
  const pos = sampleTrack(track, m.s + m.slide.offset * k, branch);
  pos.x += m.slide.dx * k;
  pos.y += m.slide.dy * k;
  return pos;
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
  const track = getTrack(trackIndex);
  const chain = [];
  const queue = [];
  let nextId = 1;
  const lanes = track.secondary ? 2 : 1;
  if (track.secondary) speed *= 0.55;
  // Each lane consumes a contiguous half of the seeded wave, even after a combo.
  for (let lane = 0; lane < lanes; lane++) {
    const colors = wave.slice(lane * size / lanes, (lane + 1) * size / lanes);
    const initial = colors.splice(0, 8 / lanes).reverse();
    initial.forEach((color, i) => chain.push({id: nextId++, lane, color, s: i * SHELL_DIAM, shot: false}));
    queue.push(...colors);
  }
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
    // Budget time from the head after the opening surge, per lane.
    speed: Math.min(speed, (track.length - (track.secondary ? 135 : 278)) / (level && level % 10 === 0 ? 56 : 48)),
    quest: adventure(level, track),
    par: parForTotal(size, colors) + (track.secondary ? 5 : 0) + (level >= 10 ? 4 : 0),
    nextId,
    chain,
    queue,
    primaryLeft: queue.length / lanes,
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
    recoilLeft: 0,
    hintFrozen: false,
    won: false,
    lost: false
  };
  chain.forEach((m, i) => markShell(state, m, i));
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
    chain: saved.chain.map(m => ({...m, slide: m.slide ? {...m.slide} : null})),
    queue: [...saved.queue],
    projectiles: Array.isArray(saved.projectiles) ? saved.projectiles.map(p => ({...p})) : [],
    recoilLeft: saved.recoilLeft ?? 0,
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

// Use the adventure's routes, hazards and marked shells, but scale the
// convoy independently so early rounds can already feature advanced tracks.
export function recordBoard({size,seed,series,streak,board}) {
  const create=()=>{
    const boss=streak%5===4;
    const encounter=streak-Math.floor(streak/5);
    const stage=boss ? 10 : variant(series,encounter,[1,2,3,4,5,6,7,9]);
    const chapter=variant(series^0xb451,streak,[1,2,3,4,5,6,7,8,9]);
    const level=chapter*10+stage;
    const trackIndex=routeForLevel(level);
    return buildBoard({
      size,seed,level,trackIndex,arenaChoice:getTrack(trackIndex).id,
      colors:colorCountForSize(size),speed:speedForSize(size),
      clumpChance:Math.max(30,48-streak*2)
    });
  };
  return hydrateBoard(board,create);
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
  if (state.quest && state.level >= 7) return arsenal[(state.level - 7 + state.powersUsed) % arsenal.length];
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
  if (!state || state.won || state.lost || state.powerArmed) return false;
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
  const origin = tower(state, track);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const projectile = {
    x: origin.x + cos * LAUNCH_OFFSET,
    y: origin.y + sin * LAUNCH_OFFSET,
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
  // Keep a small end group playable when no matching wave is left to charge the cannon.
  if (state.quest && !projectile.power && !state.queue.length && state.chain.length <= 6) {
    state.charge = Math.min(chargeGoal(state), state.charge + 1);
  }
  state.hintFrozen = false;
  if (!projectile.power) {
    state.currentColor = state.nextColor;
    state.nextColor = nextSupplyColor(state);
  }
  return projectile;
}

function differentLanes(a, b) {
  return Boolean(a.lane) !== Boolean(b.lane);
}

function forkSide(m) {
  return m.branch ?? (Math.floor((m.id-1)/4) % 2 ? -1 : 1);
}

function findSameColorRun(chain, index, track) {
  const connects = (a,b) => {
    if (differentLanes(a,b) || b.s-a.s > SHELL_DIAM + 1.5) return false;
    const f = track?.fork;
    return !f || forkSide(a) === forkSide(b) || b.s < f.start || a.s > f.start + f.span;
  };
  const color = chain[index].color;
  let start = index;
  let end = index;
  while (start > 0 && chain[start-1].color === color && connects(chain[start-1],chain[start])) start--;
  while (end < chain.length-1 && chain[end+1].color === color && connects(chain[end],chain[end+1])) end++;
  return {start, end, count: end - start + 1, color};
}

function popRunIfMatched(state, track, pivotIndex, isChainReaction) {
  if (pivotIndex < 0 || pivotIndex >= state.chain.length) return null;
  const run = findSameColorRun(state.chain, pivotIndex, track);
  if (run.count < 3) return null;

  const removed = state.chain.splice(run.start, run.count);
  return finishPop(state, track, removed, isChainReaction);
}

export function powerTargets(chain, hitIdx, power, track, direction) {
  const target = chain[hitIdx];
  if (power === 'reverse') return [target];
  if (power === 'rainbow') {
    const run = findSameColorRun(chain, hitIdx, track);
    return chain.slice(run.start, run.end + 1);
  }
  if (power === 'lightning') {
    const hits = [target];
    while (hits.length < 6) {
      const a = shellPose(track, hits.at(-1));
      let best, distance = 126;
      for (const m of chain) {
        if (hits.includes(m) || exposure(track, m) < 0.5) continue;
        const p = shellPose(track, m);
        const d = Math.hypot(p.x-a.x,p.y-a.y);
        if (d < distance) { best = m; distance = d; }
      }
      if (!best) break;
      hits.push(best);
    }
    return hits;
  }
  if (power === 'laser' || power === 'void') {
    const a = shellPose(track, target);
    return chain.filter(m => {
      const p = shellPose(track, m), dx = p.x-a.x, dy = p.y-a.y;
      return power === 'void' ? Math.hypot(dx,dy) <= 86 :
        dx * direction.vx + dy * direction.vy >= -12 * PROJECTILE_SPEED &&
        Math.abs(dx * direction.vy - dy * direction.vx) < 24 * PROJECTILE_SPEED;
    });
  }
  return chain.filter(m => power === 'prism'
    ? m.color === target.color
    : !differentLanes(m, target) && Math.abs(m.s - target.s) <= 2 * SHELL_DIAM + 1);
}

function finishPop(state, track, removed, isChainReaction, power = null, center = null) {
  for (const item of removed) {
    if (item.mark === 'bomb') {
      const extra = powerTargets([...state.chain,item], state.chain.length, 'blast');
      extra.pop();
      state.chain = state.chain.filter(m => !extra.includes(m));
      removed.push(...extra);
    }
    if (item.mark === 'clock') state.quest.stop = 4;
    if (item.mark === 'treasure') {
      state.quest.treasure++;
      state.par += 2;
      state.charge = chargeGoal(state);
    }
    for (const m of state.chain) {
      if (m.mark === 'ice' && !differentLanes(m,item) && Math.abs(item.s-m.s) <= SHELL_DIAM+2) m.mark = null;
    }
  }
  if (power === 'reverse') state.quest.reverse = 3.5;
  const combo = isChainReaction ? state.chainCombo + 1 : 1;
  state.chainCombo = combo;
  if (combo > state.maxCombo) state.maxCombo = combo;

  if (!power) {
    const gain = removed.filter(m => !m.shot).length;
    state.charge = Math.min(chargeGoal(state), state.charge + gain);
  }
  recomputeCleared(state);

  const items = removed.map(m => {
    const pos = shellPose(track, m);
    return {id: m.id, color: m.color, mark: m.mark, s: m.s, x: pos.x, y: pos.y};
  });
  const mid = items[(items.length / 2) | 0];

  state.recoilLeft = RECOIL_TIME;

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

function insertShellAt(state, track, hitIdx, along, projectile) {
  const chain = state.chain;
  let insertIdx;
  let insertS;

  if (along >= 0) {
    insertIdx = hitIdx + 1;
    insertS = chain[hitIdx].s + SHELL_DIAM;
  } else {
    insertIdx = hitIdx;
    const hasTouchingBehind = hitIdx > 0 && !differentLanes(chain[hitIdx], chain[hitIdx - 1]) && chain[hitIdx].s - chain[hitIdx - 1].s <= SHELL_DIAM + 1.2;
    if (hasTouchingBehind) {
      insertS = chain[hitIdx].s;
    } else {
      insertS = Math.max(0, chain[hitIdx].s - SHELL_DIAM);
    }
  }

  const slot = sampleTrack(laneFor(track, chain[hitIdx]), insertS, forkSide(chain[hitIdx]));
  const inserted = {
    id: state.nextId++,
    lane: chain[hitIdx].lane,
    branch: forkSide(chain[hitIdx]),
    color: projectile.color,
    s: insertS,
    slide: {age: 0, offset: 0, dx: projectile.x - slot.x, dy: projectile.y - slot.y},
    shot: true
  };
  chain.splice(insertIdx, 0, inserted);

  const shifted = [];
  for (let i = insertIdx + 1; i < chain.length; i++) {
    const minS = chain[i - 1].s + SHELL_DIAM;
    const m = chain[i];
    if (differentLanes(m, inserted) || m.s >= minS) break;
    shifted.push({m, s: m.s, slide: m.slide});
    const k = slideWeight(m);
    m.slide = {
      age: 0, offset: m.s - minS + (m.slide?.offset ?? 0) * k,
      dx: (m.slide?.dx ?? 0) * k, dy: (m.slide?.dy ?? 0) * k
    };
    m.s = minS;
  }
  const pop = popRunIfMatched(state, track, insertIdx, false);
  if (pop) {
    // A disappearing match opens a gap without bumping the rest of the convoy forward.
    for (const {m, s, slide} of shifted) {
      m.s = s;
      m.slide = slide;
    }
  }
  return pop;
}

function spawnFromQueue(state, track) {
  const chain = state.chain;
  for (let lane = 0; lane <= (track.secondary ? 1 : 0) && state.queue.length; lane++) {
    let at = lane ? chain.findIndex(m => m.lane) : 0;
    if (at < 0) at = chain.length;
    const first = chain[at];
    let s = first && (first.lane || 0) === lane ? first.s - SHELL_DIAM : 0;
    while (s >= 0 && state.queue.length) {
      if (track.secondary && (lane ? state.primaryLeft === state.queue.length : !state.primaryLeft)) break;
      const [color] = state.queue.splice(lane ? state.primaryLeft : 0, 1);
      if (!lane && state.primaryLeft) state.primaryLeft--;
      chain.splice(at, 0, {
        id: state.nextId++, lane, color, s, emerging: EMERGE_TIME, shot: false
      });
      markShell(state, chain[at], state.total - state.queue.length - 1);
      s -= SHELL_DIAM;
    }
  }
}

export function dangerProgress(track, chain) {
  const primary = headProgress(track, chain);
  return track.secondary ? Math.max(primary, headProgress(track.secondary, chain, 1)) : primary;
}

export function stepGame(state, dtSeconds, effect) {
  const events = [];
  if (!state || state.won || state.lost) return events;
  const dt = Math.min(0.05, Math.max(0, dtSeconds));
  if (dt <= 0) return events;

  const track = getTrack(state.trackIndex);

  if (!state.hintFrozen) {
    const q = state.quest;
    const casting = q?.cast;
    tickAdventure(state, dt);
    if (q?.boss && q.cast && !casting && q.field === 'rift' && state.queue.length) {
      const s = (state.chain.at(-1)?.s ?? 0) + SHELL_DIAM;
      if (s < track.length * 0.72) {
        q.portal = s;
        state.chain.push({id: state.nextId++, s, color: state.queue.shift(), emerging: EMERGE_TIME, shot: false});
        state.primaryLeft--;
      }
    }
    if (q?.boss && !q.rescued && dangerProgress(track, state.chain) > 0.86) {
      q.rescued = true;
      q.reverse = 5;
      state.charge = chargeGoal(state);
      events.push({type: 'rescue'});
    }
  }
  // 1. Advance convoy segments along the rail trench (unless frozen by an active hint).
  if (!state.hintFrozen) {
    spawnFromQueue(state, track);

    const chain = state.chain;
    if (chain.length > 0) {
      for (const m of chain) {
        if (m.slide && (m.slide.age += dt) >= DOCK_TIME) m.slide = null;
        if (m.emerging) m.emerging = Math.max(0, m.emerging - dt);
      }
      const CONTACT_EPS = 0.05;
      const segments = [];
      let segStart = 0;
      for (let i = 0; i < chain.length - 1; i++) {
        if (differentLanes(chain[i], chain[i + 1]) || chain[i + 1].s - chain[i].s > SHELL_DIAM + CONTACT_EPS) {
          segments.push({start: segStart, end: i});
          segStart = i + 1;
        }
      }
      segments.push({start: segStart, end: chain.length - 1});

      let rearVel = state.speed * pace(state, dangerProgress(track, chain));
      if (state.introLeft > 0) {
        state.introLeft = Math.max(0, state.introLeft - dt);
        const boost = smoothstep(state.introLeft / 1.35) * (track.secondary ? 78 : 145);
        rearVel = state.speed + boost;
      }
      if (state.recoilLeft > 0) {
        const t = 1 - state.recoilLeft / RECOIL_TIME;
        const envelope = Math.sin(Math.PI * t) ** 2;
        rearVel -= envelope * (rearVel + Math.min(205, 70 + state.chainCombo * 42));
        state.recoilLeft = Math.max(0, state.recoilLeft - dt);
      } else {
        const headS = dangerProgress(track, chain) * track.length;
        if (headS > track.length * 0.62) {
          const dangerT = Math.min(1, (headS / track.length - 0.62) / 0.38);
          rearVel *= 1 - 0.72 * smoothstep(dangerT);
        }
      }

      // A clock freezes the advance, while completed matches can still close their gaps.
      const delta0 = state.quest?.stop ? 0 : rearVel * dt;
      const pullingGaps = new Set();
      for (let segIdx = 0; segIdx < segments.length; segIdx++) {
        const prevSeg = segments[segIdx - 1];
        const curSeg = segments[segIdx];
        const lead = chain[curSeg.start];
        if (!prevSeg || differentLanes(lead, chain[prevSeg.end])) {
          const delta = Math.max(-lead.s, delta0);
          for (let i = curSeg.start; i <= curSeg.end; i++) chain[i].s += delta;
          continue;
        }
        if (chain[prevSeg.end].color === lead.color) {
          pullingGaps.add(prevSeg.end);
          // Accelerate into a gap and brake over the remaining stopping distance.
          // The rear may already have closed the gap during this step.
          const gap = Math.max(0, lead.s - chain[prevSeg.end].s - SHELL_DIAM);
          const acceleration = 1650;
          lead.pull = Math.min(PULLBACK_SPEED, (lead.pull || 0) + acceleration * dt,
            Math.sqrt(2 * acceleration * gap));
          const pullDelta = -lead.pull * dt;
          for (let i = curSeg.start; i <= curSeg.end; i++) {
            chain[i].s += pullDelta;
          }
        } else {
          lead.pull = 0;
        }
      }

      const closedMatches = [];
      for (let i = 0; i < chain.length - 1; i++) {
        if (differentLanes(chain[i], chain[i + 1])) continue;
        const minNext = chain[i].s + SHELL_DIAM;
        if (chain[i + 1].s <= minNext + CONTACT_EPS) {
          const wasGap = segments.some(s => s.end === i);
          if (wasGap) chain[i + 1].pull = 0;
          if (chain[i + 1].s < minNext || wasGap) {
            chain[i + 1].s = minNext;
          }
          if (wasGap && pullingGaps.has(i)) {
            closedMatches.push(chain[i]);
          }
        }
      }

      spawnFromQueue(state, track);

      for (const pivot of closedMatches) {
        const popEv = popRunIfMatched(state, track, chain.indexOf(pivot), true);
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
    const barrier = obstacle(state.quest,track);
    const hitRadius = SHELL_RADIUS * 1.88;
    const hitRadiusSq = hitRadius * hitRadius;

    for (let pIdx = state.projectiles.length - 1; pIdx >= 0; pIdx--) {
      const proj = state.projectiles[pIdx];
      const travel = Math.hypot(proj.vx, proj.vy) * dt;
      const subSteps = Math.max(1, Math.ceil(travel / (SHELL_RADIUS * 0.55)));
      const subDt = dt / subSteps;
      let removedProj = false;

      for (let step = 0; step < subSteps; step++) {
        const bounced = proj.bounced;
        const live = fly(proj, subDt, state.quest, barrier);
        if (effect) {
          if (!live) effect(barrier.type, proj);
          if (!bounced && proj.bounced) effect('bounce', proj);
          if (barrier?.type === 'magnet' && !proj.deflected &&
              Math.hypot(proj.x - barrier.x, proj.y - barrier.y) < 85) {
            proj.deflected = true;
            effect('magnet', barrier);
          }
        }

        if (!live || proj.x < -36 || proj.x > WORLD_W + 36 || proj.y < -36 || proj.y > WORLD_H + 36) {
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
          if (m.s < -SHELL_RADIUS * 0.4 || exposure(track, m) < 0.5) continue;
          const pos = shellPose(track, m);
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
          const struck = state.chain[bestIdx];
          if (!proj.power && (struck.mark === 'armor' || struck.mark === 'ice')) {
            events.push({type: 'clack', mark: struck.mark, x: bestSample.x, y: bestSample.y});
            struck.mark = null;
            syncShooterColors(state);
            break;
          }
          if (proj.power) {
            const targets = powerTargets(state.chain, bestIdx, proj.power, track, proj);
            state.chain = state.chain.filter(m => !targets.includes(m));
            const impact = finishPop(state, track, targets, false, proj.power, bestSample);
            impact.angle = Math.atan2(proj.vy, proj.vx);
            events.push(impact);
            break;
          }
          const along = (proj.x - bestSample.x) * bestSample.tx + (proj.y - bestSample.y) * bestSample.ty;
          const popEv = insertShellAt(state, track, bestIdx, along, proj);
          if (popEv) {
            events.push(popEv);
          } else {
            state.chainCombo = 0;
            events.push({
              type: 'insert',
              color: proj.color,
              x: proj.x,
              y: proj.y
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
    if (dangerProgress(track, state.chain) >= 1) {
      state.lost = true;
      state.projectiles.length = 0;
      events.push({type: 'loss'});
    }
  }

  return events;
}

export function simulateShot(state, angle, trail) {
  const track = getTrack(state.trackIndex);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const origin = tower(state, track);
  const p = {x: origin.x + cos * LAUNCH_OFFSET, y: origin.y + sin * LAUNCH_OFFSET,
    vx: cos * PROJECTILE_SPEED, vy: sin * PROJECTILE_SPEED};
  const barrier = obstacle(state.quest,track);
  const stepDist = SHELL_RADIUS * 0.45;
  const hitRadiusSq = (SHELL_RADIUS * 1.88) ** 2;

  const shellSamples = state.chain.map(m => (m.s >= -SHELL_RADIUS * 0.4 && exposure(track, m) >= 0.5 ? shellPose(track, m) : null));

  for (let iter = 0; iter < 190; iter++) {
    if (!fly(p, stepDist / PROJECTILE_SPEED, state.quest, barrier)) {
      if (trail) trail.blocked = {x:p.x,y:p.y};
      return null;
    }
    const {x,y} = p;
    if (trail) trail.push({x,y});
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
        direction: {vx:p.vx, vy:p.vy},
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

function evaluateInsertion(chain, hitIdx, along, color, track) {
  const trackLen = track.length;
  const target = chain[hitIdx];
  chain = chain.filter(m => !differentLanes(m, target));
  hitIdx = chain.indexOf(target);
  const sim = chain.map(m => ({color: m.color, s: m.s, branch: forkSide(m)}));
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
  sim.splice(insertIdx, 0, {color, s: insertS, branch: forkSide(target)});
  for (let i = insertIdx + 1; i < sim.length; i++) {
    const minS = sim[i - 1].s + SHELL_DIAM;
    if (sim[i].s < minS) sim[i].s = minS;
    else break;
  }

  const run = findSameColorRun(sim, insertIdx, track);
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
  const {x: lx, y: ly} = tower(state, track);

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
    if (m.s < 0 || m.s >= laneFor(track, m).length || exposure(track, m) < 0.5) continue;
    const pos = shellPose(track, m);

    for (const off of offsets) {
      const aimX = pos.x + pos.tx * off;
      const aimY = pos.y + pos.ty * off;
      const angle = Math.atan2(aimY - ly, aimX - lx);
      const hit = simulateShot(state, angle);
      if (!hit) continue;

      for (const choice of colorChoices) {
        const rawScore = state.powerArmed
          ? 1000 + powerTargets(state.chain, hit.hitIdx, powerFor(state), track, hit.direction).length * 120
          : evaluateInsertion(state.chain, hit.hitIdx, hit.along, choice.color, laneFor(track, state.chain[hit.hitIdx]));
        const adjusted = rawScore - (choice.needSwap ? 35 : 0);
        if (!best || adjusted > best.score) {
          const hitPos = shellPose(track, state.chain[hit.hitIdx]);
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
