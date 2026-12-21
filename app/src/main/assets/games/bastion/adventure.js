// Adventure state is part of the board so pauses and saves preserve each encounter.
export const chapters = [
  ['forest','Лісовий рубіж','Кам’яний голем','armor'],
  ['mountain','Гірський перевал','Рогатий орел','wind'],
  ['temple','Затонулий храм','Кракен','flood'],
  ['desert','Піщана цитадель','Цар скарабеїв','magnet'],
  ['frost','Крижане королівство','Крижаний дракон','frost'],
  ['machine','Механічна фортеця','Вартовий часу','gear'],
  ['volcano','Вулкан','Вогняний титан','lava'],
  ['roots','Проклятий ліс','Древній ент','roots'],
  ['sky','Небесні острови','Небесний грифон','curse'],
  ['astral','Астральний храм','Чаклун розломів','rift']
];
export const marks = ['treasure','armor','bomb','clock','ice','shift','curse'];
export const arsenal = ['lightning','rainbow','laser','void','reverse','blast','prism'];

export function adventure(level, track) {
  if (!level) return null;
  const chapter = Math.floor((level - 1) / 10);
  const boss = level % 10 === 0;
  const stage = (level - 1) % 10;
  const terrain = chapters[chapter][3];
  return {
    chapter, boss, phase: 1, time: 0, cast: 0, nextCast: 5,
    stop: 0, reverse: 0, treasure: 0, tower: 0,
    field: level < 7 ? '' : terrain,
    shield: level >= 11 && stage === 1,
    magnet: level >= 12 && stage === 3,
    bounce: level >= 12 && (stage === 4 || stage === 7),
    towers: track.bridge && level >= 15 && stage % 2 === 0,
    moving: level >= 15 && (track.secondary || track.fork) && stage % 2 === 1,
    boost: level >= 7 && stage % 3 === 0
  };
}

export function markShell(state, m, ordinal) {
  if (!state.quest || state.level < 7 || ordinal % 6 !== 4) return;
  const unlocked = Math.min(marks.length, 1 + Math.floor((state.level - 7) / 3));
  m.mark = marks[(Math.floor(ordinal / 6) + state.level) % unlocked];
}

export function tower(state, track) {
  const q = state.quest;
  if (q?.moving) return {x: 190 + 21 * Math.sin(q.time * 0.75), y: 160};
  if (q?.towers && q.tower) return {x: 380 - track.launcher.x, y: 320 - track.launcher.y};
  return track.launcher;
}

export function tickAdventure(state, dt) {
  const q = state.quest;
  if (!q) return;
  const before = q.time;
  q.time += dt;
  q.stop = Math.max(0, q.stop - dt);
  q.reverse = Math.max(0, q.reverse - dt);
  q.cast = Math.max(0, q.cast - dt);
  if (Math.floor(before / 5) !== Math.floor(q.time / 5)) {
    for (const m of state.chain) if (m.mark === 'shift') m.color = (m.color + 1) % state.colors;
  }
  if (!q.boss) return;
  q.phase = Math.min(3, 1 + Math.floor(state.cleared * 3 / state.total));
  if (q.time < q.nextCast) return;
  q.cast = 2 + q.phase * 0.45;
  q.nextCast = q.time + 13 - 2 * q.phase;
  const debuff = {armor:'armor', frost:'ice', curse:'curse', wind:'shift'}[q.field];
  if (debuff) {
    let count = q.phase;
    for (const m of state.chain) {
      if (!m.mark && !m.shot) {
        m.mark = debuff;
        if (!--count) break;
      }
    }
  }
}

export function hazard(q) {
  if (!q) return '';
  if (q.shield) return 'shield';
  if (q.magnet) return 'magnet';
  if (q.boss && !q.cast) return '';
  if (['gear','roots','magnet'].includes(q.field)) return q.field;
  return '';
}

export function obstacle(q) {
  const type = hazard(q);
  if (!type) return null;
  const a = q.time * (type === 'gear' ? 1.15 : 0.65);
  const r = type === 'roots' ? 18 * (q.boss ? Math.sin(Math.min(1,q.cast/2.5)*Math.PI) : Math.max(0, Math.sin(a * 2))) : 15;
  return {type, x: 190 + Math.cos(a) * 93, y: 160 + Math.sin(a) * 73, r};
}

// Both the reticle and live shots use the same force field and wall geometry.
export function fly(p, dt, q, barrier) {
  if (barrier) {
    const dx = barrier.x - p.x, dy = barrier.y - p.y;
    const d = Math.hypot(dx, dy);
    if (barrier.type === 'magnet') {
      if (d < 96) {
        const a = Math.atan2(p.vy,p.vx) + dt * (p.vx*dy-p.vy*dx) / (490 * Math.max(12,d)) * (96-d) * 0.065;
        p.vx = 490*Math.cos(a);
        p.vy = 490*Math.sin(a);
      }
    } else if (barrier.r > 2 && d < barrier.r + 6) return false;
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (q?.bounce && !p.bounced) {
    if (p.x < 7 || p.x > 373) { p.vx *= -1; p.bounced = true; }
    if (p.y < 7 || p.y > 313) { p.vy *= -1; p.bounced = true; }
  }
  return true;
}

export function zone(q) {
  if (!q) return null;
  const type = q.field;
  if (!['flood','frost','lava','gear'].includes(type) && !q.boost) return null;
  const active = q.cast || (!q.boss && (type === 'frost' || type === 'gear' || q.time % 10 < 6));
  if (!active) return null;
  return {type, start: 0.33, end: 0.58, factor: type === 'flood' ? 0.48 :
    type === 'frost' ? (q.cast ? 0 : 1.32) : type === 'gear' && Math.sin(q.time) < 0 ? 0.55 : 1.42};
}

export function pace(state, progress) {
  const q = state.quest;
  if (!q) return 1;
  if (q.stop) return 0;
  if (q.reverse) return -2.5;
  const z = zone(q);
  let rate = z && progress > z.start && progress < z.end ? z.factor : 1;
  if (q.cast && ['lava','frost','wind','flood'].includes(q.field)) rate *= 1.35;
  if (state.chain.some(m => m.mark === 'curse')) rate *= 1.22;
  return Math.min(rate, 1.55);
}
