import {chapters, mount, obstacle, tower, zone} from './adventure.js';


import {
  EMERGE_TIME,
  LAUNCH_OFFSET,
  SHELL_RADIUS,
  distanceOf,
  WORLD_H,
  WORLD_W,
  getTrack,
  exposure,
  headProgress,
  powerFor,
  powerTargets,
  sampleTrack,
  shellPose,
  simulateShot
} from './model.js';
import {
  SHELL_CONTENT_PX,
  SPRITE_INDEX,
  SPRITE_TILE,
  loadBastionArt,
  tile, icons,
  spriteRect
} from './art.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

export const SHELL_PALETTE = [
  {fill: '#e84a5f', dark: '#9e1c2e', rim: '#6e3b20', hi: '#ffc4cc', rune: 'ring'},
  {fill: '#f5a623', dark: '#b36806', rim: '#7e5213', hi: '#ffe8b0', rune: 'triangle'},
  {fill: '#2bb673', dark: '#157646', rim: '#7c4825', hi: '#abfad0', rune: 'diamond'},
  {fill: '#3b82f6', dark: '#1d4ed8', rim: '#49617a', hi: '#bdd7ff', rune: 'plus'},
  {fill: '#9b5de5', dark: '#662bb0', rim: '#9a7322', hi: '#e5cdff', rune: 'star'},
  {fill: '#14b8a6', dark: '#0d7a6f', rim: '#374c54', hi: '#a7f9ee', rune: 'hex'}
];

const powerIndex = name => SHELL_PALETTE.length + icons.indexOf(name)-7;
const tileCount = SHELL_PALETTE.length + 7;

function buildShellAtlas(radiusCss, dpr, spritesSheet, turned, medals) {
  const pad = Math.ceil(radiusCss * 0.34) + 3;
  const tileCss = Math.ceil((radiusCss + pad) * 2);
  const tilePx = Math.max(8, Math.round(tileCss * dpr));
  const actualDpr = tilePx / tileCss;

  const atlas = document.createElement('canvas');
  atlas.width = tilePx * tileCount;
  atlas.height = tilePx;
  const ctx = atlas.getContext('2d');
  ctx.scale(actualDpr, actualDpr);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const spriteDrawSpan = (radiusCss * 2) * (SPRITE_TILE / SHELL_CONTENT_PX);

  for (let i = 0; i < tileCount; i++) {
    const cx = i * tileCss + tileCss / 2;
    const cy = tileCss / 2;
    ctx.save();
    ctx.translate(cx, cy);
    if (turned) ctx.rotate(-Math.PI / 2);

    // Baked soft contact shadow (once offscreen)
    ctx.fillStyle = 'rgba(14, 24, 20, 0.28)';
    ctx.beginPath();
    ctx.arc(0, radiusCss * 0.17, radiusCss * 1.03, 0, Math.PI * 2);
    ctx.fill();

    if (i >= SHELL_PALETTE.length) {
      tile(ctx,medals,4,i-SHELL_PALETTE.length+7,0,0,radiusCss*2.1);
    } else if (spritesSheet?.ready) {
      const rect = spriteRect(i);
      ctx.drawImage(
        spritesSheet.img,
        rect.sx,
        rect.sy,
        rect.sw,
        rect.sh,
        -spriteDrawSpan / 2,
        -spriteDrawSpan / 2,
        spriteDrawSpan,
        spriteDrawSpan
      );
    } else {
      const pal = SHELL_PALETTE[i];
      const grad = ctx.createRadialGradient(-radiusCss * 0.3, -radiusCss * 0.32, radiusCss * 0.1, 0, 0, radiusCss);
      grad.addColorStop(0, pal.hi);
      grad.addColorStop(0.32, pal.fill);
      grad.addColorStop(1, pal.dark);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, radiusCss, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.rim;
      ctx.lineWidth = Math.max(1.4, radiusCss * 0.18);
      ctx.stroke();
    }

    ctx.restore();
  }

  return {canvas: atlas, tilePx, tileCss, halfCss: tileCss / 2};
}

// Build the metal channel, inlays and tower once, in world coordinates.
function buildTrackCache(track, viewW, viewH, scale, dpr, art, quest) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(viewW * dpr);
  canvas.height = Math.round(viewH * dpr);
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  let path;
  function section(lane, start, end, branch = 1) {
    path = new Path2D();
    for (let s = start; s < end; s += 2) {
      const p = sampleTrack(lane, s, branch);
      path.lineTo(p.x, p.y);
    }
    const last = sampleTrack(lane, end, branch);
    path.lineTo(last.x, last.y);
  }

  function stroke(width, color, dy = 0) {
    ctx.save();
    ctx.translate(0, dy);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke(path);
    ctx.restore();
  }
  function disc(x, y, r, color) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  // Continuous gilded lips and a softly bevelled channel. Use a few long
  // highlights instead of perpendicular seams that flicker behind moving balls.
  const brass = ctx.createLinearGradient(0, 0, WORLD_W, WORLD_H);
  ['#885026', '#ffe4a3', '#c5894a', '#ffedbf', '#ac622c', '#ffda7c', '#8e5237']
    .forEach((color, i) => brass.addColorStop(i / 6, color));
  function channel() {
    for (let i = 6; i > 0; i--) stroke(30 + i * 1.5, '#0c0b101c', 2 + i * 0.4);
    stroke(31, '#211620', 1.6);
    stroke(30.5, '#49291b');
    stroke(29, brass, -0.45);
    stroke(26.5, '#83502f');
    stroke(25, '#ffdd86', 0.4);
    stroke(23.5, '#09111c');
    stroke(21, '#131c2c', 0.8);
    for (let i = 0; i < 9; i++) stroke(19 - i * 1.7, '#95becb08', 1.55);
    stroke(1, '#9fc3cb20', 1);
  }

  function arch(lane, s, width) {
    const p = sampleTrack(lane, s);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.atan2(p.ty, p.tx));
    ctx.fillStyle = '#281c21';
    ctx.fillRect(-width/2, -19, width, 38);
    ctx.fillStyle = brass;
    ctx.fillRect(1-width/2, -18, width-2, 36);
    ctx.fillStyle = '#71452c';
    ctx.fillRect(-1, -15, 2, 30);
    for (const y of [-16,16]) {
      disc(0, y, 3.2, '#41262a');
      disc(0, y, 2.5, '#ffda83');
      disc(0, y, 1.6, lane.accent);
    }
    ctx.restore();
  }

  function paintLane(track) {
    if (track.warp) {
      section(track, 0, track.warp.at - 0.01);
      channel();
      section(track, track.warp.at, track.length);
    } else {
      if (track.fork) {
        section(track, track.fork.start, track.fork.start + track.fork.span, -1);
        channel();
      }
      section(track, 0, track.length);
    }
    channel();
    for (let s = 40; s < track.length - 30; s += s < track.length * 0.82 ? 64 : 30) {
      const p = sampleTrack(track, s);
      const hazard = s >= track.length * 0.82;
      const accent = hazard ? '#ff8557' : track.accent;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.atan2(p.ty, p.tx));
      ctx.fillStyle = accent;
      ctx.globalAlpha = hazard ? 0.95 : 0.7;
      ctx.beginPath();
      ctx.moveTo(-3, -3.4);
      ctx.quadraticCurveTo(1, -2, 4, 0);
      ctx.quadraticCurveTo(1, 2, -3, 3.4);
      ctx.quadraticCurveTo(0.6, 0, -3, -3.4);
      ctx.fill();
      if (!hazard) {
        for (const side of [-1, 1]) {
          disc(0, side * 13.4, 1.8, '#5f341b');
          disc(0, side * 13.4, 1.2, '#ffde91');
          disc(0, side * 13.4, 0.8, accent);
        }
      }
      ctx.restore();
    }
    for (const {s, half, over} of track.covers) {
      ctx.save();
      ctx.lineCap = 'butt';
      section(track, s - half, s + half);
      stroke(38, '#090916a0', 4);
      if (over) {
        arch(track, s - half, 6);
        arch(track, s + half, 6);
        section(track, over - 36, over + 36);
        stroke(37, '#37212b');
        stroke(34, brass);
        channel();
        for (const offset of [-30,-18,-6,6,18,30]) {
          const p = sampleTrack(track, over + offset);
          for (const side of [-16,16]) {
            disc(p.x + side*p.ty, p.y - side*p.tx, 2, '#6e391b');
            disc(p.x + side*p.ty, p.y - side*p.tx, 1.3, '#ffecae');
          }
        }
      } else {
        // Ribbed vault with bronze bands and a gemstone keystone.
        stroke(37, '#251b24');
        stroke(34, brass);
        stroke(31, '#101829');
        stroke(27, '#344557');
        stroke(18, '#49667a', -2);
        stroke(7, '#73909b', -4);
        for (const offset of [-half, -half/2, half/2, half]) {
          arch(track, s + offset, Math.abs(offset) === half ? 7 : 4);
        }
        const p = sampleTrack(track, s);
        if (art.magic.ready) {
          tile(ctx,art.magic,3,2,p.x,p.y,27);
          ctx.restore();
          continue;
        }
        disc(p.x, p.y, 10, '#152333');
        disc(p.x, p.y, 8, brass);
        disc(p.x, p.y, 6, '#152333');
        disc(p.x, p.y, 4, track.accent);
        disc(p.x-1, p.y-1, 1.5, '#fff');
      }
      ctx.restore();
    }
  }
  paintLane(track);
  if (track.secondary) paintLane(track.secondary);

  if (quest && (quest.shield || (quest.field === 'gear' && !quest.magnet))) {
    const {x,y,radius,center,span} = mount(track);
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(center);
    ctx.lineCap = 'round';
    for (const [width,finish] of [[10,'#150f1b99'],[8,'#412522'],[6,'#ffcf7f'],[4,'#513425'],[2,'#2b2630']]) {
      ctx.beginPath();
      ctx.arc(0,0,radius,-span,span);
      ctx.lineWidth = width;
      ctx.strokeStyle = finish;
      ctx.stroke();
    }
    const stops = Math.max(2,Math.round(radius*span/6));
    for (let i=0;i<=stops;i++) {
      const a = span*(2*i/stops-1);
      const px = radius*Math.cos(a), py = radius*Math.sin(a);
      if (i===0 || i===stops) {
        disc(px,py,6,'#38221e');
        disc(px,py,4.6,'#ffca78');
        disc(px,py,3,'#864325');
      }
      disc(px,py,1.2,'#fff2bb');
    }
    ctx.restore();
  }
  if (quest?.moving) return canvas;
  function base({x,y}) {
    disc(x, y + 3, 34, '#160e1a60');
    disc(x, y, 33, '#42251d');
    disc(x, y, 32, '#fcce71');
    disc(x, y, 31, '#46302a');
    if (art.sprites.ready) {
      const br = spriteRect(SPRITE_INDEX.TOWER_BASE);
      ctx.drawImage(art.sprites.img, br.sx, br.sy, br.sw, br.sh, x - 35, y - 35, 70, 70);
    }
    for (let i = 0; i < 8; i++) {
      const a = Math.PI / 4 * i;
      const cx = x + Math.cos(a) * 27, cy = y + Math.sin(a) * 27;
      disc(cx, cy, 2.4, '#41291c');
      disc(cx, cy, 1.6, track.accent);
      disc(cx - 0.4, cy - 0.6, 0.65, '#fff');
    }
  }
  base(track.launcher);
  if (quest?.towers) base({x:380-track.launcher.x,y:320-track.launcher.y});
  return canvas;
}

export function bastionView(area, canvas, {
  feedback,
  canInteract,
  onStep,
  onShoot,
  onSwap,
  onAimChange
}) {
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  let state = null;
  let hint = null;

  let viewW = 0, viewH = 0, dpr = 1;
  let areaRect = {left: 0, top: 0, width: 0, height: 0};
  let layoutMode = 'portrait';
  let scale = 1;

  let trackCache = null, cachedTrackKey = '';
  let shellAtlas = null, miniAtlas = null, cachedShellKey = '';

  let frame = 0;
  let lastTickAt = 0;
  let activePointer = null;
  let pointerAiming = false;
  let pointerCancelled = false;

  let turretAngle = 0;
  let muzzleFlash = null; // {angle, start, duration}
  let recoilAnim = null;  // {start, duration}
  const shockwaves = [];  // {wx, wy, start, duration}
  const bursts = [];      // {wx, wy, vx, vy, color, start, duration, r}
  const floaters = [];    // {wx, wy, text, start, duration}
  let hintPulse = null;
  let lastVisibleCount = 0;
  let lastCulledCount = 0;

  const art = loadBastionArt(scheduleDraw);

  const toLocalX = wx => wx * scale;
  const toLocalY = wy => wy * scale;
  const toWorldX = lx => lx / scale;
  const toWorldY = ly => ly / scale;

  function ensureCaches() {
    if (!state || viewW <= 0 || viewH <= 0) return;
    const track = getTrack(state.trackIndex);
    const artState = Number(art.sprites.ready)+2*Number(art.magic.ready);

    const tKey = `${state.level}:${track.index}:${viewW}x${viewH}:${scale.toFixed(4)}@${dpr}:${artState}`;
    if (tKey !== cachedTrackKey) {
      cachedTrackKey = tKey;
      trackCache = buildTrackCache(track, viewW, viewH, scale, dpr, art, state.quest);
    }

    const rCss = SHELL_RADIUS * scale;
    const sKey = `${turned}:${rCss.toFixed(3)}@${dpr}:${Number(art.sprites.ready)}:${art.medals.ready}`;
    if (sKey !== cachedShellKey && rCss > 2) {
      cachedShellKey = sKey;
      shellAtlas = buildShellAtlas(rCss, dpr, art.sprites, turned, art.medals);
      miniAtlas = buildShellAtlas(rCss * 0.58, dpr, art.sprites, turned, art.medals);
    }
  }

  // The landscape lives behind the canvas. Only the moving portion needs a DPR bitmap.
  // On tall displays turn the playfield a quarter turn without changing the simulation.
  let turned = false;
  let centerX = 0, centerY = 0;
  let scene = null;

  function localPoint(clientX, clientY) {
    const x = clientX - areaRect.left - centerX;
    const y = clientY - areaRect.top - centerY;
    return {lx: viewW / 2 + (turned ? y : x), ly: viewH / 2 + (turned ? -x : y)};
  }

  function screenPoint(lx, ly) {
    const x = lx - viewW / 2, y = ly - viewH / 2;
    return {
      x: areaRect.left + centerX + (turned ? -y : x),
      y: areaRect.top + centerY + (turned ? x : y)
    };
  }

  function measure() {
    areaRect = area.getBoundingClientRect();
    const {width, height} = areaRect;
    if (width <= 16 || height <= 16 || !state) return false;
    const css = getComputedStyle(area);
    const left = parseFloat(css.paddingLeft), right = parseFloat(css.paddingRight);
    const top = parseFloat(css.paddingTop), bottom = parseFloat(css.paddingBottom);
    const w = Math.max(40, width - left - right);
    const h = Math.max(40, height - top - bottom);
    layoutMode = width > height ? 'landscape' : 'portrait';
    const track = getTrack(state.trackIndex);
    scene = art.scene(state.quest && state.level >= 10 ? chapters[state.quest.chapter][0] : track.id, layoutMode === 'portrait');
    area.style.backgroundImage = 'url("' + scene.img.src + '")';
    turned = h > w;
    centerX = left + w / 2;
    centerY = top + h / 2;
    scale = Math.min((turned ? h : w) / WORLD_W, (turned ? w : h) / WORLD_H);
    viewW = WORLD_W * scale;
    viewH = WORLD_H * scale;
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const pw = Math.round(viewW * dpr), ph = Math.round(viewH * dpr);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    Object.assign(canvas.style, {
      left: centerX + 'px', top: centerY + 'px',
      width: viewW + 'px', height: viewH + 'px',
      transform: 'translate(-50%, -50%) rotate(' + (turned ? 90 : 0) + 'deg)'
    });
    ensureCaches();
    return true;
  }

  function pruneEffects(now) {
    feedback.prune(now);
    for (let i = bursts.length - 1; i >= 0; i--) {
      if (now >= bursts[i].start + bursts[i].duration) bursts.splice(i, 1);
    }
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      if (now >= shockwaves[i].start + shockwaves[i].duration) shockwaves.splice(i, 1);
    }
    for (let i = floaters.length - 1; i >= 0; i--) {
      if (now >= floaters[i].start + floaters[i].duration) floaters.splice(i, 1);
    }
    if (muzzleFlash && now >= muzzleFlash.start + muzzleFlash.duration) muzzleFlash = null;
    if (recoilAnim && now >= recoilAnim.start + recoilAnim.duration) recoilAnim = null;
    if (hintPulse && now >= hintPulse.start + hintPulse.duration) hintPulse = null;
  }

  function hasVisualEffects() {
    return feedback.active || bursts.length > 0 ||
      shockwaves.length > 0 ||
      floaters.length > 0 ||
      muzzleFlash !== null ||
      recoilAnim !== null ||
      hintPulse !== null;
  }

  function needsLoop() {
    if (!state || !viewW) return false;
    const fx = hasVisualEffects();
    if (state.won) return fx;
    if (!canInteract() || state.lost) return false;
    if (state.projectiles.length > 0) return true;
    if (!state.hintFrozen) return true;
    return fx || (!reduced.matches && turretAngle !== state.aimAngle);
  }

  function stopLoop() {
    if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    lastTickAt = 0;
  }

  function loopFrame(now) {
    frame = 0;
    const dt = lastTickAt > 0 ? Math.min(0.05, Math.max(0, (now - lastTickAt) / 1000)) : 1 / 60;
    lastTickAt = now;

    if (state && canInteract() && !state.won && !state.lost) {
      onStep(dt, now);
      const aim = state.aimAngle;
      const delta = Math.atan2(Math.sin(aim - turretAngle), Math.cos(aim - turretAngle));
      turretAngle = reduced.matches || Math.abs(delta) < 0.002
        ? aim : turretAngle + delta * (1 - Math.exp(-dt * 29));
    }
    pruneEffects(now);
    draw(now);

    if (needsLoop()) {
      frame = requestAnimationFrame(loopFrame);
    } else {
      lastTickAt = 0;
    }
  }

  function scheduleDraw() {
    if (!state || !viewW) return;
    ensureCaches();
    // Pointer release, HUD sync and fire can all request a draw on the same tick.
    if (frame && needsLoop()) return;
    const now = performance.now();
    pruneEffects(now);
    draw(now);
    if (needsLoop()) {
      if (!frame) {
        lastTickAt = now;
        frame = requestAnimationFrame(loopFrame);
      }
    } else {
      stopLoop();
    }
  }

  function blitShell(atlas, colorIndex, lx, ly, extraScale = 1) {
    if (!atlas) return;
    const c = clamp(colorIndex | 0, 0, tileCount - 1);
    const size = atlas.tileCss * extraScale;
    const half = size / 2;
    ctx.drawImage(
      atlas.canvas,
      c * atlas.tilePx,
      0,
      atlas.tilePx,
      atlas.tilePx,
      lx - half,
      ly - half,
      size,
      size
    );
  }

  function drawGateCaps(track, now, lane = 0) {
    const start = sampleTrack(track, -SHELL_RADIUS * 0.45);
    const end = sampleTrack(track, track.length);
    const sx = toLocalX(start.x), sy = toLocalY(start.y);
    const ex = toLocalX(end.x), ey = toLocalY(end.y);
    const gateSpan = SHELL_RADIUS * 3.1 * scale;

    if (art.sprites.ready) {
      const hr = spriteRect(SPRITE_INDEX.HATCH);
      ctx.drawImage(art.sprites.img, hr.sx, hr.sy, hr.sw, hr.sh, sx - gateSpan / 2, sy - gateSpan / 2, gateSpan, gateSpan);

      const cr = spriteRect(SPRITE_INDEX.CORE);
      const coreSpan = gateSpan * 1.08;
      ctx.drawImage(art.sprites.img, cr.sx, cr.sy, cr.sw, cr.sh, ex - coreSpan / 2, ey - coreSpan / 2, coreSpan, coreSpan);
    } else {
      ctx.fillStyle = '#293238';
      ctx.beginPath();
      ctx.arc(sx, sy, SHELL_RADIUS * 1.35 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1b3544';
      ctx.strokeStyle = '#f2b84b';
      ctx.lineWidth = Math.max(1.5, 2.2 * scale);
      ctx.beginPath();
      ctx.arc(ex, ey, SHELL_RADIUS * 1.45 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Pulsing breach alarm ring when convoy enters final 26% of trench
    const headS = headProgress(track, state.chain, lane) * track.length;
    if (headS > track.length * 0.74 && !reduced.matches) {
      const danger = clamp((headS - track.length * 0.74) / (track.length * 0.26), 0, 1);
      const pulse = 1 + Math.sin(now * 0.009) * 0.14 * danger;
      ctx.save();
      ctx.strokeStyle = `rgba(235, 64, 64, ${(0.4 + danger * 0.48).toFixed(3)})`;
      ctx.lineWidth = Math.max(2, 2.8 * scale);
      ctx.beginPath();
      ctx.arc(ex, ey, SHELL_RADIUS * 1.85 * scale * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  const materials = new Map();
  function material(index) {
    if (!art.terrain.ready) return '#6ba6ce';
    if (!materials.has(index)) {
      const layer = document.createElement('canvas');
      layer.width = layer.height = 98;
      tile(layer.getContext('2d'),art.terrain,2,index,49,49,98);
      materials.set(index,ctx.createPattern(layer,'repeat'));
    }
    return materials.get(index);
  }

  function drawAdventure(track) {
    const q = state.quest;
    if (!q && !track.warp) return;
    const time = reduced.matches ? 0 : q?.time || 0;
    ctx.save();
    ctx.scale(scale, scale);
    const circle = (x,y,r,fill,edge) => {
      ctx.beginPath();
      ctx.arc(x,y,r,0,Math.PI*2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = edge;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    };
    if (q?.bounce) {
      ctx.strokeStyle = '#483026';
      ctx.lineWidth = 6;
      ctx.strokeRect(5,5,370,310);
      ctx.strokeStyle = '#ffdf86';
      ctx.lineWidth = 2;
      ctx.strokeRect(5,5,370,310);
      ctx.strokeStyle = '#96fbff';
      ctx.setLineDash([9,14]);
      ctx.lineDashOffset = -time * 14;
      ctx.strokeRect(7,7,366,306);
      ctx.setLineDash([]);
    }
    if (track.warp && art.magic.ready) {
      const entry = sampleTrack(track, track.warp.at-0.01);
      const exit = sampleTrack(track, track.warp.at);
      const gradient = ctx.createLinearGradient(entry.x,entry.y,exit.x,exit.y);
      gradient.addColorStop(0,'#c36bff');
      gradient.addColorStop(1,'#4df8ff');
      const cx = (entry.x+exit.x)/2, cy = (entry.y+exit.y)/2+27;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(entry.x,entry.y);
      ctx.quadraticCurveTo(cx,cy,exit.x,exit.y);
      ctx.strokeStyle = gradient;
      ctx.globalAlpha = 0.32;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([2,7]);
      ctx.lineDashOffset = -time*22;
      ctx.stroke();
      ctx.restore();
      for (let i=0;i<3;i++) {
        const t = (i/3+time*0.47)%1, u = 1-t;
        const x = u*u*entry.x+2*u*t*cx+t*t*exit.x;
        const y = u*u*entry.y+2*u*t*cy+t*t*exit.y;
        tile(ctx,art.magic,3,5,x,y,13);
      }
      const gates = [entry,exit];
      if (q?.cast && q.portal) gates.push(sampleTrack(track,q.portal));
      for (const [i,p] of gates.entries()) {
        ctx.save();
        ctx.translate(p.x,p.y);
        const size = 47+Math.sin(time*3+i)*1.4;
        tile(ctx,art.magic,3,i%2,0,0,size);
        ctx.beginPath();
        ctx.arc(0,0,size*0.302,0,Math.PI*2);
        ctx.clip();
        ctx.rotate(time*(i===0 ? 1.8 : -1.8));
        tile(ctx,art.magic,3,i%2,0,0,size);
        ctx.restore();
      }
    }
    if (q?.moving) {
      ctx.fillStyle = '#352020';
      ctx.fillRect(161,148,58,24);
      ctx.fillStyle = '#e4ae58';
      for (let i=164;i<219;i+=6) ctx.fillRect(i,150,3,20);
      if (art.sprites.ready) {
        const p = tower(state,track), br = spriteRect(SPRITE_INDEX.TOWER_BASE);
        ctx.drawImage(art.sprites.img,br.sx,br.sy,br.sw,br.sh,p.x-31,p.y-31,62,62);
      }
    }
    if (q?.towers) {
      const active = tower(state,track);
      const x = 380-active.x, y = 320-active.y;
      circle(x,y,28,'#172632','#f0ba66');
      if (art.sprites.ready) {
        const br = spriteRect(SPRITE_INDEX.CANNON);
        ctx.drawImage(art.sprites.img,br.sx,br.sy,br.sw,br.sh,x-21,y-25,50,50);
      }
      circle(x,y,30,'#5bfaff22','#94fbff');
    }
    const z = zone(q);
    if (z) {
      const surface = {lava:0,flood:1,frost:2}[z.type] ?? (z.factor > 1 ? 3 : 2);
      const color = ['#ff5c15','#35c3fa','#d3fcff','#ffe273'][surface];
      for (const lane of track.secondary ? [track,track.secondary] : [track]) {
        ctx.strokeStyle = material(surface);
        ctx.globalAlpha = 0.9;
        ctx.lineWidth = 20;
        ctx.beginPath();
        let pen = false;
        for (let s=lane.length*z.start;s<lane.length*z.end;s+=3) {
          if (lane.covers.some(c => Math.abs(s-c.s)<c.half+2)) { pen = false; continue; }
          const p = sampleTrack(lane,s);
          if (pen) ctx.lineTo(p.x,p.y);
          else ctx.moveTo(p.x,p.y);
          pen = true;
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
        for (let i=0;i<12;i++) {
          const s = lane.length*(z.start+((i+time*2)%12)/12*(z.end-z.start));
          if (lane.covers.some(c => Math.abs(s-c.s)<c.half)) continue;
          const p = sampleTrack(lane,s);
          const wave = Math.sin(i+time*4);
          if (z.type === 'lava') {
            const height = (time*1.4+i*0.41)%1;
            const rise = 22 * Math.sin(height*Math.PI);
            circle(p.x+p.ty*rise,p.y-p.tx*rise,3*(1-height),'#ffdb60','#ff5308');
          } else if (z.type === 'flood') {
            ctx.lineWidth = 1.4;
            ctx.strokeStyle = '#b3f5ff';
            ctx.beginPath();
            ctx.arc(p.x,p.y,5+wave*2,time+i,time+i+2.3);
            ctx.stroke();
          } else tile(ctx,art.magic,3,5,p.x,p.y,8+wave*4);
        }
        const start = sampleTrack(lane,lane.length*z.start);
        ctx.save();
        ctx.translate(start.x,start.y);
        if (turned) ctx.rotate(-Math.PI/2);
        tile(ctx,art.medals,4,z.factor > 1 ? 14 : 15,0,0,20);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawGuardian(track) {
    const q = state.quest;
    if (!q) return;
    const time = reduced.matches ? 0 : q.time;
    const block = obstacle(q,track);
    ctx.save();
    ctx.scale(scale,scale);
    if (block && art.machines.ready) {
      const {type,x,y,r,offset} = block;
      ctx.save();
      ctx.translate(x,y);
      if (turned) ctx.rotate(-Math.PI/2);
      ctx.fillStyle = '#0b0d1c70';
      ctx.beginPath();
      ctx.ellipse(0,4,18,16,0,0,Math.PI*2);
      ctx.fill();
      if (type === 'roots') {
        tile(ctx,art.magic,3,2,0,0,35);
        if (r > 0) tile(ctx,art.machines,2,3,0,0,r*2.5);
      } else if (type === 'magnet') {
        ctx.save();
        ctx.globalAlpha = 0.55 + 0.16*Math.sin(time*5);
        ctx.rotate(time*0.65);
        tile(ctx,art.magic,3,6,0,0,66);
        ctx.restore();
        tile(ctx,art.machines,2,1,0,0,39);
        for (const sign of [-1,1]) {
          const t = (time*0.84)%1;
          ctx.globalAlpha = Math.sin(t*Math.PI);
          tile(ctx,art.magic,3,6,sign*(40-31*t),-11+14*Math.sin(t*Math.PI),16);
        }
      } else if (type === 'gear') {
        ctx.rotate(-offset*mount(track).radius/16);
        tile(ctx,art.machines,2,2,0,0,40);
      } else {
        tile(ctx,art.machines,2,0,0,0,42);
      }
      ctx.restore();
    }
    if (q.boss && art.guardians.ready) {
      const p = sampleTrack(track,track.length);
      ctx.translate(p.x,p.y);
      if (turned) ctx.rotate(-Math.PI/2);
      const a = time * (1.4+q.chapter*0.17);
      const r = 18 + Math.sin(a) + (q.cast ? 2 : 0);
      ctx.rotate(0.07*Math.sin(a*2));
      if (!reduced.matches && q.cast) {
        const beat = Math.sin(Math.PI * q.cast / (2+q.phase*0.45));
        const mode = q.chapter % 5;
        if (mode === 0) ctx.translate(0, -4 * Math.abs(Math.sin(a*4)));
        if (mode === 1) ctx.rotate(beat * 0.55);
        if (mode === 2) ctx.translate(beat * Math.sin(a*6)*4,0);
        if (mode === 3) ctx.rotate(-beat * 0.7);
        if (mode === 4) ctx.scale(1+beat*0.16,1+beat*0.16);
      }
      ctx.save();
      ctx.beginPath();
      ctx.arc(0,0,r,0,Math.PI*2);
      ctx.clip();
      ctx.drawImage(art.guardians.img,q.chapter%5*160,Math.floor(q.chapter/5)*160,160,160,-r,-r,2*r,2*r);
      ctx.restore();
      ctx.lineWidth = 3;
      ctx.strokeStyle = q.cast ? '#ff5821' : '#ffe278';
      ctx.beginPath();
      ctx.arc(0,0,r+1,-Math.PI/2,Math.PI*(1.5-2*state.cleared/state.total));
      ctx.stroke();
      if (q.cast) {
        ctx.fillStyle = track.accent;
        for(let i=0;i<q.phase*4;i++) {
          const angle = a+i*2*Math.PI/(q.phase*4);
          const radius = r+4+Math.sin(time*6+i)*3;
          ctx.beginPath();
          ctx.arc(radius*Math.cos(angle),radius*Math.sin(angle),2,0,Math.PI*2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  function badge(mark,x,y,size) {
    ctx.save();
    ctx.translate(x,y);
    if (turned) ctx.rotate(-Math.PI/2);
    tile(ctx,art.medals,4,icons.indexOf(mark),0,0,size);
    ctx.restore();
  }

  function drawCannonTurret(track, now) {
    const turLx = toLocalX(tower(state, track).x);
    const turLy = toLocalY(tower(state, track).y);
    let recoilPx = 0, reload = 1;
    if (recoilAnim && !reduced.matches) {
      const p = clamp((now - recoilAnim.start) / recoilAnim.duration, 0, 1);
      reload = 1 - (1 - p) ** 3;
      recoilPx = 5 * scale * 6.75 * p * (1 - p) ** 2;
    }

    ctx.save();
    ctx.translate(turLx, turLy);
    ctx.rotate(reduced.matches ? state.aimAngle : turretAngle);

    const span = 66 * scale;
    if (art.sprites.ready) {
      const cr = spriteRect(SPRITE_INDEX.CANNON);
      // Pivot around circular turret dome at (0.39, 0.50) inside the 224x224 tile
      ctx.drawImage(
        art.sprites.img,
        cr.sx,
        cr.sy,
        cr.sw,
        cr.sh,
        -span * 0.39 - recoilPx,
        -span * 0.5,
        span,
        span
      );
    } else {
      ctx.fillStyle = '#8b6529';
      ctx.strokeStyle = '#33230d';
      ctx.lineWidth = Math.max(1.5, 2 * scale);
      ctx.fillRect(0 - recoilPx, -8 * scale, 28 * scale, 16 * scale);
      ctx.strokeRect(0 - recoilPx, -8 * scale, 28 * scale, 16 * scale);
      ctx.beginPath();
      ctx.arc(0 - recoilPx, 0, 16 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Show loaded shell gleaming in chamber/muzzle collar & next shell in rear loader socket
    if (!state.won && !state.lost) {
      blitShell(miniAtlas, state.nextColor, -15.5 * scale - recoilPx * 0.6, 0, 0.96 * reload);
      blitShell(shellAtlas, state.powerArmed ? powerIndex(powerFor(state)) : state.currentColor, (5 - 20 * (1 - reload)) * scale - recoilPx, 0, 0.55 + 0.43 * reload);
    }

    // Muzzle flash star at barrel tip on firing
    if (muzzleFlash && art.sprites.ready && !reduced.matches) {
      const p = clamp((now - muzzleFlash.start) / muzzleFlash.duration, 0, 1);
      const flashSpan = (28 + p * 12) * scale;
      const fr = spriteRect(SPRITE_INDEX.MUZZLE_FLASH);
      ctx.save();
      ctx.globalAlpha = (1 - p) ** 2;
      ctx.drawImage(
        art.sprites.img,
        fr.sx,
        fr.sy,
        fr.sw,
        fr.sh,
        (LAUNCH_OFFSET + 6) * scale - flashSpan / 2,
        -flashSpan / 2,
        flashSpan,
        flashSpan
      );
      ctx.restore();
    }

    ctx.restore();
  }

  function draw(now) {
    if (!state || !trackCache || !shellAtlas) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, viewW, viewH);
    ctx.imageSmoothingEnabled = true;

    // 1. Pre-rendered channel and tower
    ctx.drawImage(trackCache, 0, 0, viewW, viewH);

    const track = getTrack(state.trackIndex);

    drawAdventure(track);
    // 2. Cannon trajectory sighting line & predicted impact marker
    const showAimRay = (pointerAiming && !pointerCancelled) || Boolean(hint);
    let hitPreview, blocked;
    if (showAimRay && canInteract() && !state.won && !state.lost) {
      const rayAngle = hint && !pointerAiming ? hint.angle : state.aimAngle;
      const lx = tower(state, track).x;
      const ly = tower(state, track).y;
      const trail = [];
      const hit = simulateShot(state, rayAngle, trail);
      blocked = trail.blocked;
      if (state.powerArmed && hit) {
        hitPreview = new Set(powerTargets(state.chain, hit.hitIdx, powerFor(state), track, hit.direction).map(m => m.id));
      }
      const startWx = lx + Math.cos(rayAngle) * (LAUNCH_OFFSET + SHELL_RADIUS * 0.55);
      const startWy = ly + Math.sin(rayAngle) * (LAUNCH_OFFSET + SHELL_RADIUS * 0.55);

      const pal = state.powerArmed
        ? {fill: powerFor(state) === 'blast' ? '#ff902f' : '#df9aff'}
        : SHELL_PALETTE[state.currentColor];
      ctx.save();
      ctx.strokeStyle = '#fffefa';
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = Math.max(3.2, 4.2 * scale);
      ctx.setLineDash([5 * scale, 6 * scale]);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(toLocalX(startWx), toLocalY(startWy));
      for (const p of trail) ctx.lineTo(toLocalX(p.x), toLocalY(p.y));
      ctx.stroke();

      ctx.strokeStyle = pal.fill;
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = Math.max(2, 2.5 * scale);
      ctx.stroke();

      if (hit) {
        ctx.setLineDash([]);
        ctx.globalAlpha = 0.52;
        ctx.fillStyle = pal.fill;
        ctx.beginPath();
        ctx.arc(toLocalX(hit.hitX), toLocalY(hit.hitY), SHELL_RADIUS * 0.68 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Keep the very first and last hittable shells visible above the gate sprites.
    drawGateCaps(track, now);
    if (track.secondary) drawGateCaps(track.secondary, now, 1);

    // Rolling convoy shells along the rail trench (with frustum culling)
    const cullPad = shellAtlas.halfCss + 2;
    let visible = 0;
    let culled = 0;
    for (let i = 0; i < state.chain.length; i++) {
      const m = state.chain[i];
      const light = exposure(track, m);
      if (!light || m.s < -SHELL_RADIUS * 0.45) {
        culled++;
        continue;
      }
      const pos = shellPose(track, m);
      const lx = toLocalX(pos.x);
      const ly = toLocalY(pos.y);
      if (lx < -cullPad || lx > viewW + cullPad || ly < -cullPad || ly > viewH + cullPad) {
        culled++;
        continue;
      }
      if (light < 1) {
        const lane = m.lane ? track.secondary : track;
        const distance = distanceOf(m);
        const cover = lane.covers.find(c => Math.abs(c.s - distance) < c.half + SHELL_RADIUS);
        const side = distance < cover.s ? -1 : 1;
        const edge = sampleTrack(lane, cover.s + side * cover.half);
        ctx.save();
        ctx.translate(toLocalX(edge.x), toLocalY(edge.y));
        const angle = Math.atan2(edge.ty, edge.tx);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.rect(0, -40 * scale, side * 80 * scale, 80 * scale);
        ctx.clip();
        ctx.rotate(-angle);
        ctx.translate(-toLocalX(edge.x), -toLocalY(edge.y));
        ctx.globalAlpha = 0.4 + light * 0.6;
      }
      if (hitPreview?.has(m.id)) {
        ctx.beginPath();
        ctx.arc(lx, ly, 13 * scale, 0, Math.PI * 2);
        ctx.lineWidth = 2.5 * scale;
        ctx.strokeStyle = '#fff9a7';
        ctx.stroke();
      }
      visible++;
      const emerging = reduced.matches ? 0 : (m.emerging || 0) / EMERGE_TIME;
      const warpScale = track.warp && !reduced.matches ?
        0.28+0.72*Math.min(1,Math.abs(distanceOf(m)-track.warp.at)/17) : 1;
      const size = (1 - 0.8 * emerging ** 2)*warpScale;
      blitShell(shellAtlas,m.color,lx,ly,size);
      if (m.mark) badge(m.mark,lx+pos.ty*8*scale*size,ly-pos.tx*8*scale*size,16*scale*size);
      if (light < 1) ctx.restore();
    }
    lastVisibleCount = visible;
    lastCulledCount = culled;

    drawGuardian(track);

    // 5. Hint target golden artillery reticle
    if (hint && !state.won && !state.lost) {
      const hx = toLocalX(hint.targetX);
      const hy = toLocalY(hint.targetY);
      let ringScale = 1;
      if (hintPulse && !reduced.matches) {
        const p = clamp((now - hintPulse.start) / hintPulse.duration, 0, 1);
        ringScale = 1 + Math.sin(p * Math.PI * 2) * 0.16;
      }
      const hr = SHELL_RADIUS * 1.35 * scale * ringScale;
      ctx.save();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = Math.max(2.4, 3.2 * scale);
      ctx.beginPath();
      ctx.arc(hx, hy, hr, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = Math.max(1.2, 1.8 * scale);
      ctx.beginPath();
      ctx.arc(hx, hy, hr * 0.76, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 6. Fired cannon shells in flight (frustum culled)
    for (let i = 0; i < state.projectiles.length; i++) {
      const proj = state.projectiles[i];
      const lx = toLocalX(proj.x);
      const ly = toLocalY(proj.y);
      if (lx < -cullPad || lx > viewW + cullPad || ly < -cullPad || ly > viewH + cullPad) continue;
      const index = proj.power ? powerIndex(proj.power) : proj.color;
      if (!reduced.matches) {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(Math.atan2(proj.vy, proj.vx));
        ctx.scale(scale, scale);
        ctx.fillStyle = proj.power ? '#fff3bc' : SHELL_PALETTE[index].hi;
        for (let j = 3; j >= 1; j--) {
          ctx.globalAlpha = 0.24;
          ctx.beginPath();
          ctx.moveTo(-j * 14, 0);
          ctx.lineTo(0, 3 * j);
          ctx.lineTo(0, -3 * j);
          ctx.fill();
        }
        ctx.restore();
      }
      blitShell(shellAtlas, index, lx, ly);

    }

    // 7. Rotating brass cannon turret + recoil + loaded/next shells + muzzle blast
    drawCannonTurret(track, now);
    if (blocked) {
      const x = toLocalX(blocked.x), y = toLocalY(blocked.y);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (const side of [-1,1]) {
        ctx.moveTo(x-5*scale,y+side*5*scale);
        ctx.lineTo(x+5*scale,y-side*5*scale);
      }
      ctx.lineWidth = 5*scale;
      ctx.strokeStyle = '#4d101f';
      ctx.stroke();
      ctx.lineWidth = 2.6*scale;
      ctx.strokeStyle = '#ff9b83';
      ctx.stroke();
      ctx.restore();
    }


    // 8. Shockwave rings, detonation particles & floating combo callouts
    if (shockwaves.length > 0 && art.sprites.ready) {
      const sr = spriteRect(SPRITE_INDEX.SHOCKWAVE);
      for (let i = 0; i < shockwaves.length; i++) {
        const sw = shockwaves[i];
        const p = clamp((now - sw.start) / sw.duration, 0, 1);
        const ease = 1 - (1 - p) ** 2;
        const span = (12 + ease * (sw.power === 'blast' ? 112 : 44)) * scale;
        const lx = toLocalX(sw.wx);
        const ly = toLocalY(sw.wy);
        if (lx < -span || lx > viewW + span || ly < -span || ly > viewH + span) continue;
        ctx.save();
        const sink = sw.power === 'void';
        const lifetime = sink ? 0.82 : 0.4;
        if (p < lifetime) {
          const fade = 1 - p / lifetime;
          ctx.globalAlpha = fade;
          for (const item of sw.targets) {
            let x = toLocalX(item.x), y = toLocalY(item.y);
            if (sink) {
              const dx = (x-lx)*fade, dy = (y-ly)*fade;
              const a = (1-fade)*1.9;
              x = lx+dx*Math.cos(a)-dy*Math.sin(a);
              y = ly+dy*Math.cos(a)+dx*Math.sin(a);
            }
            blitShell(shellAtlas, item.color, x, y, fade * (2 - fade));
          }
        }
        ctx.globalAlpha = (1 - p) ** 2;
        if (sw.power === 'lightning' || sw.power === 'laser') {
          ctx.save();
          ctx.strokeStyle = sw.power === 'lightning' ? '#ffdb45' : '#ff3b51';
          ctx.lineWidth = (1-p)*6*scale;
          ctx.globalAlpha = 1-p;
          ctx.lineJoin = 'round';
          ctx.beginPath();
          if (sw.power === 'laser') {
            const dx = Math.cos(sw.angle)*scale, dy = Math.sin(sw.angle)*scale;
            ctx.moveTo(lx-18*dx,ly-18*dy);
            ctx.lineTo(lx+500*dx,ly+500*dy);
          } else {
            let x = lx, y = ly;
            ctx.moveTo(x,y);
            for (const item of sw.targets) {
              const nx = toLocalX(item.x), ny = toLocalY(item.y);
              const bend = Math.sin(item.id+18*p)*6*scale;
              ctx.lineTo(x+(nx-x)*0.38+bend,y+(ny-y)*0.38-bend);
              ctx.lineTo(x+(nx-x)*0.65-bend,y+(ny-y)*0.65+bend);
              ctx.lineTo(nx,ny);
              x = nx;
              y = ny;
            }
          }
          ctx.stroke();
          ctx.lineWidth *= 0.38;
          ctx.strokeStyle = '#fffdf6';
          ctx.stroke();
          ctx.restore();
        }
        if (sw.power === 'prism') {
          ctx.beginPath();
          for (const item of sw.targets) {
            ctx.moveTo(lx, ly);
            ctx.lineTo(toLocalX(item.x), toLocalY(item.y));
          }
          ctx.lineWidth = 5 * (1 - p) * scale;
          ctx.strokeStyle = '#c785ff';
          ctx.stroke();
          ctx.lineWidth *= 0.45;
          ctx.strokeStyle = '#dffcff';
          ctx.stroke();
        }
        ctx.drawImage(art.sprites.img, sr.sx, sr.sy, sr.sw, sr.sh, lx - span / 2, ly - span / 2, span, span);
        ctx.restore();
      }
    }

    for (let i = 0; i < bursts.length; i++) {
      const b = bursts[i];
      const p = clamp((now - b.start) / b.duration, 0, 1);
      const ease = 1 - (1 - p) * (1 - p);
      const wx = b.wx + b.vx * ease;
      const wy = b.wy + b.vy * ease;
      const lx = toLocalX(wx);
      const ly = toLocalY(wy);
      if (lx < -20 || lx > viewW + 20 || ly < -20 || ly > viewH + 20) continue;
      const pal = SHELL_PALETTE[clamp(b.color, 0, SHELL_PALETTE.length - 1)];
      ctx.save();
      ctx.globalAlpha = Math.sin(Math.PI * Math.sqrt(p));
      ctx.fillStyle = p < 0.3 ? pal.hi : pal.fill;
      ctx.beginPath();
      ctx.arc(lx, ly, Math.max(1.5, b.r * scale * (1 - p * 0.55)), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    feedback.draw(ctx, now, scale, art.magic);
    if (floaters.length > 0) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const fontPx = Math.max(13, Math.round(16 * scale));
      ctx.font = `800 ${fontPx}px system-ui, sans-serif`;
      for (let i = 0; i < floaters.length; i++) {
        const f = floaters[i];
        const p = clamp((now - f.start) / f.duration, 0, 1);
        const rise = (1 - (1 - p) ** 2) * 25;
        // Text stays upright even when the arena turns. Keep the entire
        // callout inside the canvas on both sides of the outermost bend.
        if (f.fontPx !== fontPx) {
          f.fontPx = fontPx;
          f.halfWidth = ctx.measureText(f.text).width / 2 + 5;
        }
        const padX = turned ? fontPx : f.halfWidth;
        const padY = turned ? f.halfWidth : fontPx;
        const lx = clamp(toLocalX(f.wx - (turned ? rise : 0)), padX, viewW - padX);
        const ly = clamp(toLocalY(f.wy - (turned ? 0 : rise)), padY, viewH - padY);
        ctx.globalAlpha = Math.min(1, p / 0.12, (1 - p) / 0.35);
        ctx.lineWidth = 3.5;
        ctx.save();
        ctx.translate(lx, ly);
        if (turned) ctx.rotate(-Math.PI / 2);
        ctx.strokeStyle = '#271827';
        ctx.strokeText(f.text, 0, 0);
        ctx.fillStyle = '#ffdf86';
        ctx.fillText(f.text, 0, 0);
        ctx.restore();
      }
      ctx.restore();
    }
  }

  function turretHitRadiusCss() {
    return Math.max(24, 29 * scale);
  }

  function hitTestLocal(lx, ly) {
    if (!state || lx < 0 || ly < 0 || lx > viewW || ly > viewH) return null;
    const track = getTrack(state.trackIndex);
    const tx = toLocalX(tower(state, track).x);
    const ty = toLocalY(tower(state, track).y);
    if (Math.hypot(lx - tx, ly - ty) <= turretHitRadiusCss()) {
      return {type: 'launcher'};
    }
    const angle = Math.atan2(toWorldY(ly) - tower(state, track).y, toWorldX(lx) - tower(state, track).x);
    return {type: 'aim', angle};
  }

  function onPointerDown(event) {
    if (!canInteract() || !state || activePointer !== null) return;
    // Android can send contextmenu while a finger is still aiming.
    if (event.pointerType === 'mouse' && event.button === 2) {
      onSwap();
      return;
    }
    if (event.button !== 0) return;
    areaRect = area.getBoundingClientRect();
    const {lx, ly} = localPoint(event.clientX, event.clientY);
    const track = getTrack(state.trackIndex);
    const tx = toLocalX(tower(state, track).x);
    const ty = toLocalY(tower(state, track).y);
    if (state.quest?.towers && Math.hypot(lx-toLocalX(380-tower(state,track).x), ly-toLocalY(320-tower(state,track).y)) < 30*scale) {
      state.quest.tower ^= 1;
      onAimChange(state.aimAngle, true);
      scheduleDraw();
      return;
    }
    const startedOnTurret = Math.hypot(lx - tx, ly - ty) <= turretHitRadiusCss();

    activePointer = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startedOnTurret
    };
    pointerCancelled = false;

    if (!startedOnTurret) {
      pointerAiming = true;
      onAimChange(Math.atan2(toWorldY(ly) - tower(state, track).y, toWorldX(lx) - tower(state, track).x));
    }
    canvas.setPointerCapture?.(event.pointerId);
    scheduleDraw();
  }

  function onPointerMove(event) {
    if (!state || !canInteract()) return;
    const track = getTrack(state.trackIndex);

    if (activePointer === null) {
      if (event.pointerType === 'mouse' && areaRect.width > 0) {
        const {lx, ly} = localPoint(event.clientX, event.clientY);
        const tx = toLocalX(tower(state, track).x);
        const ty = toLocalY(tower(state, track).y);
        if (Math.hypot(lx - tx, ly - ty) > turretHitRadiusCss() * 0.6) {
          onAimChange(Math.atan2(toWorldY(ly) - tower(state, track).y, toWorldX(lx) - tower(state, track).x));
          if (!frame) scheduleDraw();
        }
      }
      return;
    }

    if (event.pointerId !== activePointer.id) return;
    const {lx, ly} = localPoint(event.clientX, event.clientY);
    const tx = toLocalX(tower(state, track).x);
    const ty = toLocalY(tower(state, track).y);
    const distFromTurret = Math.hypot(lx - tx, ly - ty);
    const dragDist = Math.hypot(event.clientX - activePointer.startX, event.clientY - activePointer.startY);

    if (activePointer.startedOnTurret && dragDist > 18 && distFromTurret > turretHitRadiusCss()) {
      pointerAiming = true;
    }

    if (pointerAiming) {
      pointerCancelled = distFromTurret <= turretHitRadiusCss() * 0.72;
      if (!pointerCancelled) {
        onAimChange(Math.atan2(toWorldY(ly) - tower(state, track).y, toWorldX(lx) - tower(state, track).x));
      }
      if (!frame) scheduleDraw();
    }
  }

  function onPointerUp(event) {
    if (!activePointer || event.pointerId !== activePointer.id) return;
    const ptr = activePointer;
    const wasAiming = pointerAiming;
    const wasCancelled = pointerCancelled;
    activePointer = null;
    pointerAiming = false;
    pointerCancelled = false;
    if (canvas.hasPointerCapture?.(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
    if (!canInteract() || !state) {
      scheduleDraw();
      return;
    }

    const {lx, ly} = localPoint(event.clientX, event.clientY);
    const track = getTrack(state.trackIndex);
    const tx = toLocalX(tower(state, track).x);
    const ty = toLocalY(tower(state, track).y);
    const distFromTurret = Math.hypot(lx - tx, ly - ty);
    const dragDist = Math.hypot(event.clientX - ptr.startX, event.clientY - ptr.startY);

    if (ptr.startedOnTurret && !wasAiming && dragDist <= 18 && distFromTurret <= turretHitRadiusCss() * 1.15) {
      onSwap();
      scheduleDraw();
      return;
    }

    if (wasAiming && !wasCancelled) {
      const angle = Math.atan2(toWorldY(ly) - tower(state, track).y, toWorldX(lx) - tower(state, track).x);
      const suggested = hint && Math.hypot(lx-toLocalX(hint.targetX),ly-toLocalY(hint.targetY)) <= 16*scale;
      onShoot(suggested ? hint.angle : angle);
    }
    scheduleDraw();
  }

  function onPointerCancel(event) {
    if (activePointer && event.pointerId === activePointer.id) {
      activePointer = null;
      pointerAiming = false;
      pointerCancelled = false;
      scheduleDraw();
    }
  }

  function onContextMenu(event) {
    event.preventDefault();
  }

  function onKeyDown(event) {
    if (!canInteract() || !state || document.querySelector('dialog[open]')) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    const {key} = event;
    if (key === ' ' || key === 's' || key === 'S') {
      if (tag === 'BUTTON' && key === ' ') return;
      event.preventDefault();
      onSwap();
      scheduleDraw();
      return;
    }
    if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
      event.preventDefault();
      onAimChange(state.aimAngle - 0.11);
      scheduleDraw();
      return;
    }
    if (key === 'ArrowRight' || key === 'd' || key === 'D') {
      event.preventDefault();
      onAimChange(state.aimAngle + 0.11);
      scheduleDraw();
      return;
    }
    if (key === 'ArrowUp' || key === 'Enter' || key === 'w' || key === 'W') {
      if (tag === 'BUTTON' && key === 'Enter') return;
      event.preventDefault();
      onShoot(state.aimAngle);
      scheduleDraw();
    }
  }

  area.addEventListener('pointerdown', onPointerDown);
  area.addEventListener('pointermove', onPointerMove);
  area.addEventListener('pointerup', onPointerUp);
  area.addEventListener('pointercancel', onPointerCancel);
  area.addEventListener('lostpointercapture', onPointerCancel);
  area.addEventListener('contextmenu', onContextMenu);
  window.addEventListener('keydown', onKeyDown);

  const observer = new ResizeObserver(() => {
    if (measure()) scheduleDraw();
  });
  observer.observe(area);

  canvas.inspect = () => {
    areaRect = area.getBoundingClientRect();
    const track = state ? getTrack(state.trackIndex) : getTrack(0);
    const rCss = SHELL_RADIUS * scale;
    const cullPad = (shellAtlas?.halfCss ?? rCss) + 2;

    const shells = (state?.chain ?? []).map(m => {
      const pos = shellPose(track, m);
      const lx = toLocalX(pos.x);
      const ly = toLocalY(pos.y);
      const visible = exposure(track,m) >= 0.5 && m.s >= -SHELL_RADIUS * 0.45 &&
        lx >= -cullPad && lx <= viewW + cullPad &&
        ly >= -cullPad && ly <= viewH + cullPad;
      return {
        id: m.id,
        color: m.color,
        s: m.s,
        visible,
        mark: m.mark,
        suggested: hint?.shellId === m.id,
        ...screenPoint(lx, ly),
        radius: rCss
      };
    });

    return {
      layout: layoutMode,
      chapter: state?.quest?.chapter,
      guardianReady: art.guardians.ready,
      propsReady: art.magic.ready && art.machines.ready && art.medals.ready && art.terrain.ready,
      alternate: state?.quest?.towers ? screenPoint(toLocalX(380-tower(state,track).x),toLocalY(320-tower(state,track).y)) : null,
      phase: state?.quest?.phase,
      arenaId: track.id,
      arenaName: track.name,
      spritesLoaded: art.sprites.ready,
      arenasLoaded: scene?.ready,
      trackLength: track.length,
      boardBounds: {
        ...screenPoint(0, turned ? viewH : 0),
        width: turned ? viewH : viewW,
        height: turned ? viewW : viewH,
        scale
      },
      launcher: {
        ...screenPoint(toLocalX(tower(state, track).x), toLocalY(tower(state, track).y)),
        radius: turretHitRadiusCss(),
        aimAngle: state?.aimAngle ?? 0,
        power: state?.powerArmed ? powerFor(state) : null,
        currentColor: state?.currentColor ?? 0,
        nextColor: state?.nextColor ?? 0
      },
      shells,
      projectiles: (state?.projectiles ?? []).map(p => ({
        color: p.color,
        ...screenPoint(toLocalX(p.x), toLocalY(p.y))
      })),
      hint: hint && {
        targetX: screenPoint(toLocalX(hint.targetX), toLocalY(hint.targetY)).x,
        targetY: screenPoint(toLocalX(hint.targetX), toLocalY(hint.targetY)).y,
        angle: hint.angle,
        color: hint.color,
        shellId: hint.shellId,
        reason: hint.reason
      },
      visibleCount: lastVisibleCount,
      culledCount: lastCulledCount,
      animating: frame !== 0,
      hitTest(clientX, clientY) {
        const {lx, ly} = localPoint(clientX, clientY);
        return hitTestLocal(lx, ly);
      }
    };
  };

  return {
    reset(nextState) {
      stopLoop();
      bursts.length = 0;
      shockwaves.length = 0;
      floaters.length = 0;
      muzzleFlash = null;
      recoilAnim = null;
      hintPulse = null;
      activePointer = null;
      pointerAiming = false;
      pointerCancelled = false;
      state = nextState;
      feedback.reset(state);
      turretAngle = state.aimAngle;
      hint = null;
      measure();
      scheduleDraw();
    },
    sync(nextState, nextHint) {
      state = nextState;
      if (nextHint && (!hint || hint.shellId !== nextHint.shellId || hint.angle !== nextHint.angle)) {
        hintPulse = reduced.matches ? null : {start: performance.now(), duration: 680};
      } else if (!nextHint) {
        hintPulse = null;
      }
      hint = nextHint;
      if (!viewW) measure();
      scheduleDraw();
    },
    animateCannonFire(angle) {
      if (reduced.matches) return;
      const now = performance.now();
      turretAngle = angle;
      muzzleFlash = {angle, start: now, duration: 165};
      recoilAnim = {start: now, duration: 230};
    },
    celebrate(now) {
      if (reduced.matches) return;
      // Answer the last explosion with two rings of the tower's shell colours.
      const {x, y} = tower(state, getTrack(state.trackIndex));
      for (let i = 0; i < 36; i++) {
        const angle = i * Math.PI / 18;
        const distance = i % 2 ? 65 : 106;
        bursts.push({
          wx: x, wy: y, vx: Math.cos(angle) * distance, vy: Math.sin(angle) * distance,
          color: i % SHELL_PALETTE.length, start: now + (i % 2 ? 390 : 210), duration: 680, r: 5
        });
      }
    },
    spawnPopEffect(popEvent, comboText) {
      if (reduced.matches) return;
      const now = performance.now();
      shockwaves.push({
        wx: popEvent.x,
        wy: popEvent.y,
        power: popEvent.power,
        angle: popEvent.angle,
        targets: popEvent.items,
        start: now,
        duration: 425
      });
      if (popEvent.power !== 'void') for (const item of popEvent.items) {
        for (let k = 0; k < 5; k++) {
          const ang = (k * Math.PI * 2) / 5 + (item.id % 3) * 0.4;
          const dist = 14 + (k % 2) * 8;
          bursts.push({
            wx: item.x,
            wy: item.y,
            vx: Math.cos(ang) * dist,
            vy: Math.sin(ang) * dist,
            color: item.color,
            start: now,
            duration: 410 + k * 22,
            r: 4.4
          });
        }
      }
      if (comboText) {
        floaters.push({
          wx: popEvent.x,
          wy: popEvent.y - 8,
          text: comboText,
          start: now,
          duration: 680
        });
      }
    },
    cancel() {
      activePointer = null;
      pointerAiming = false;
      pointerCancelled = false;
      stopLoop();
    },
    dispose() {
      stopLoop();
      art.dispose();
      observer.disconnect();
      area.removeEventListener('pointerdown', onPointerDown);
      area.removeEventListener('pointermove', onPointerMove);
      area.removeEventListener('pointerup', onPointerUp);
      area.removeEventListener('pointercancel', onPointerCancel);
      area.removeEventListener('lostpointercapture', onPointerCancel);
      area.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('keydown', onKeyDown);
      delete canvas.inspect;
    }
  };
}
