import {
  LAUNCH_OFFSET,
  SHELL_RADIUS,
  WORLD_H,
  WORLD_W,
  getTrack,
  sampleTrack,
  simulateShot
} from './model.js';
import {
  SHELL_CONTENT_PX,
  SPRITE_INDEX,
  SPRITE_TILE,
  arenaRect,
  loadBastionArt,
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

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

// Pre-scale all 6 shell sprites into a crisp DPR-matched offscreen strip (uses Nano Banana sprites.webp when ready,
// with procedural brass-rimmed fallback during the initial async image decode).
function buildShellAtlas(radiusCss, dpr, spritesSheet) {
  const pad = Math.ceil(radiusCss * 0.34) + 3;
  const tileCss = Math.ceil((radiusCss + pad) * 2);
  const tilePx = Math.max(8, Math.round(tileCss * dpr));
  const actualDpr = tilePx / tileCss;

  const atlas = document.createElement('canvas');
  atlas.width = tilePx * SHELL_PALETTE.length;
  atlas.height = tilePx;
  const ctx = atlas.getContext('2d');
  ctx.scale(actualDpr, actualDpr);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const spriteDrawSpan = (radiusCss * 2) * (SPRITE_TILE / SHELL_CONTENT_PX);

  for (let i = 0; i < SHELL_PALETTE.length; i++) {
    const cx = i * tileCss + tileCss / 2;
    const cy = tileCss / 2;
    ctx.save();
    ctx.translate(cx, cy);

    // Baked soft contact shadow (once offscreen)
    ctx.fillStyle = 'rgba(14, 24, 20, 0.28)';
    ctx.beginPath();
    ctx.arc(0, radiusCss * 0.17, radiusCss * 1.03, 0, Math.PI * 2);
    ctx.fill();

    if (spritesSheet?.ready) {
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

// Pre-render the themed arena terrain + armored rail trench + sleepers + stone tower base once per resize/level!
function buildArenaAndTrackCache(track, viewW, viewH, offsetX, offsetY, scale, dpr, art) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(viewW * dpr));
  canvas.height = Math.max(1, Math.round(viewH * dpr));
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const boardW = WORLD_W * scale;
  const boardH = WORLD_H * scale;
  const cornerR = Math.max(12, 18 * scale);
  const pal = track.palette;

  // 1. Arena card frame & Nano Banana illustrated tactical arena background
  ctx.save();
  ctx.shadowColor = 'rgba(20, 32, 28, 0.22)';
  ctx.shadowOffsetY = 4 * scale;
  ctx.shadowBlur = 10 * scale;
  ctx.fillStyle = pal.curb;
  roundRectPath(ctx, offsetX, offsetY, boardW, boardH, cornerR);
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRectPath(ctx, offsetX + 1.5, offsetY + 1.5, boardW - 3, boardH - 3, Math.max(10, cornerR - 1.5));
  ctx.clip();
  if (art.arenas.ready) {
    const ar = arenaRect(track.index);
    ctx.drawImage(art.arenas.img, ar.sx, ar.sy, ar.sw, ar.sh, offsetX, offsetY, boardW, boardH);
    // Subtle veil over the ground so vibrant shells & rails maintain crisp contrast everywhere
    ctx.fillStyle = 'rgba(255, 253, 248, 0.1)';
    ctx.fillRect(offsetX, offsetY, boardW, boardH);
  } else {
    ctx.fillStyle = pal.tint;
    ctx.fillRect(offsetX, offsetY, boardW, boardH);
  }

  const toX = wx => offsetX + wx * scale;
  const toY = wy => offsetY + wy * scale;
  const grooveW = SHELL_RADIUS * 2.16 * scale;
  const outerW = grooveW + Math.max(4.5, 6.2 * scale);

  const traceTrackPath = () => {
    ctx.beginPath();
    for (let i = 0; i <= track.samples; i += 2) {
      const lx = toX(track.lutX[i]);
      const ly = toY(track.lutY[i]);
      if (i === 0) ctx.moveTo(lx, ly);
      else ctx.lineTo(lx, ly);
    }
    ctx.lineTo(toX(track.lutX[track.samples]), toY(track.lutY[track.samples]));
  };

  // 2. Armored rail trench outer stone/iron curb (with baked elevation shadow)
  ctx.save();
  ctx.shadowColor = 'rgba(12, 20, 18, 0.34)';
  ctx.shadowOffsetY = 2.5 * scale;
  ctx.shadowBlur = 6 * scale;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = pal.curb;
  ctx.lineWidth = outerW;
  traceTrackPath();
  ctx.stroke();
  ctx.restore();

  // 3. Recessed rail bed & floor
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = pal.bed;
  ctx.lineWidth = grooveW;
  traceTrackPath();
  ctx.stroke();

  ctx.strokeStyle = pal.floor;
  ctx.lineWidth = grooveW * 0.68;
  traceTrackPath();
  ctx.stroke();
  ctx.restore();

  // 4. Cross-sleepers & twin steel guide rails along the trench
  ctx.save();
  ctx.strokeStyle = pal.sleeper;
  ctx.lineWidth = Math.max(1.4, 2.4 * scale);
  ctx.lineCap = 'butt';
  const halfTie = grooveW * 0.37;
  for (let s = 10; s < track.length - 10; s += 15) {
    const p = sampleTrack(track, s);
    const cx = toX(p.x), cy = toY(p.y);
    const nx = -p.ty, ny = p.tx;
    ctx.beginPath();
    ctx.moveTo(cx - nx * halfTie, cy - ny * halfTie);
    ctx.lineTo(cx + nx * halfTie, cy + ny * halfTie);
    ctx.stroke();
  }

  // Twin parallel iron rails
  const railOffset = SHELL_RADIUS * 0.56 * scale;
  ctx.strokeStyle = pal.rail;
  ctx.lineWidth = Math.max(1.2, 1.8 * scale);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    for (let i = 0; i <= track.samples; i += 3) {
      const nx = -track.lutTy[i] * railOffset * side;
      const ny = track.lutTx[i] * railOffset * side;
      const lx = toX(track.lutX[i]) + nx;
      const ly = toY(track.lutY[i]) + ny;
      if (i === 0) ctx.moveTo(lx, ly);
      else ctx.lineTo(lx, ly);
    }
    ctx.stroke();
  }
  ctx.restore();

  // 5. Breach warning chevrons in the final 18% danger stretch
  const dangerStart = track.length * 0.82;
  ctx.save();
  ctx.strokeStyle = pal.hazard;
  ctx.lineWidth = Math.max(1.5, 2.2 * scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let s = dangerStart; s < track.length - 20; s += 20) {
    const p = sampleTrack(track, s);
    const cx = toX(p.x), cy = toY(p.y);
    const ang = Math.atan2(p.ty, p.tx);
    const cs = 5.4 * scale;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(-cs * 0.7, -cs);
    ctx.lineTo(cs * 0.65, 0);
    ctx.lineTo(-cs * 0.7, cs);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // 6. Stationary stone tower battlement base under the rotating cannon
  const lx = toX(track.launcher.x);
  const ly = toY(track.launcher.y);
  const baseRadius = 33 * scale;
  ctx.save();
  ctx.shadowColor = 'rgba(12, 20, 18, 0.34)';
  ctx.shadowOffsetY = 3 * scale;
  ctx.shadowBlur = 7 * scale;
  ctx.fillStyle = 'rgba(26, 34, 30, 0.42)';
  ctx.beginPath();
  ctx.arc(lx, ly, baseRadius * 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (art.sprites.ready) {
    const br = spriteRect(SPRITE_INDEX.TOWER_BASE);
    const span = baseRadius * 2.24;
    ctx.drawImage(art.sprites.img, br.sx, br.sy, br.sw, br.sh, lx - span / 2, ly - span / 2, span, span);
  } else {
    ctx.save();
    ctx.fillStyle = '#5e6568';
    ctx.strokeStyle = '#2d3336';
    ctx.lineWidth = Math.max(2, 2.5 * scale);
    ctx.beginPath();
    ctx.arc(lx, ly, baseRadius * 0.92, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();

  // Crisp outer frame border
  ctx.save();
  ctx.strokeStyle = pal.curb;
  ctx.lineWidth = Math.max(2, 2.4 * scale);
  roundRectPath(ctx, offsetX + 1, offsetY + 1, boardW - 2, boardH - 2, cornerR);
  ctx.stroke();
  ctx.restore();

  return canvas;
}

export function bastionView(area, canvas, {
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
  let scale = 1, offsetX = 0, offsetY = 0;

  let trackCache = null, cachedTrackKey = '';
  let shellAtlas = null, miniAtlas = null, cachedShellKey = '';

  let frame = 0;
  let lastTickAt = 0;
  let activePointer = null;
  let pointerAiming = false;
  let pointerCancelled = false;

  let muzzleFlash = null; // {angle, start, duration}
  let recoilAnim = null;  // {start, duration}
  const shockwaves = [];  // {wx, wy, start, duration}
  const bursts = [];      // {wx, wy, vx, vy, color, start, duration, r}
  const floaters = [];    // {wx, wy, text, start, duration}
  let hintPulse = null;
  let lastVisibleCount = 0;
  let lastCulledCount = 0;

  const art = loadBastionArt(() => {
    // Invalidate caches when WebP sheets finish decoding so sprites & arena terrain appear immediately.
    cachedTrackKey = '';
    cachedShellKey = '';
    scheduleDraw();
  });

  const toLocalX = wx => offsetX + wx * scale;
  const toLocalY = wy => offsetY + wy * scale;
  const toWorldX = lx => (lx - offsetX) / scale;
  const toWorldY = ly => (ly - offsetY) / scale;

  function ensureCaches() {
    if (!state || viewW <= 0 || viewH <= 0) return;
    const track = getTrack(state.trackIndex);
    const artState = `${Number(art.arenas.ready)}${Number(art.sprites.ready)}`;

    const tKey = `${track.index}:${viewW}x${viewH}:${scale.toFixed(4)}@${dpr}:${artState}`;
    if (tKey !== cachedTrackKey) {
      cachedTrackKey = tKey;
      trackCache = buildArenaAndTrackCache(track, viewW, viewH, offsetX, offsetY, scale, dpr, art);
    }

    const rCss = SHELL_RADIUS * scale;
    const sKey = `${rCss.toFixed(3)}@${dpr}:${Number(art.sprites.ready)}`;
    if (sKey !== cachedShellKey && rCss > 2) {
      cachedShellKey = sKey;
      shellAtlas = buildShellAtlas(rCss, dpr, art.sprites);
      miniAtlas = buildShellAtlas(rCss * 0.58, dpr, art.sprites);
    }
  }

  function computeLayout() {
    const pad = 4;
    const availW = Math.max(40, viewW - pad * 2);
    const availH = Math.max(40, viewH - pad * 2);
    layoutMode = availW > availH * 1.16 && availW >= 320 ? 'landscape' : 'portrait';

    scale = Math.min(availW / WORLD_W, availH / WORLD_H);
    const boardW = WORLD_W * scale;
    const boardH = WORLD_H * scale;
    offsetX = (viewW - boardW) / 2;
    offsetY = (viewH - boardH) / 2;
    ensureCaches();
  }

  function measure() {
    const w = area.clientWidth, h = area.clientHeight;
    if (w <= 16 || h <= 16) return false;
    viewW = w;
    viewH = h;
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    areaRect = area.getBoundingClientRect();
    computeLayout();
    return true;
  }

  function pruneEffects(now) {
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
    return bursts.length > 0 ||
      shockwaves.length > 0 ||
      floaters.length > 0 ||
      muzzleFlash !== null ||
      recoilAnim !== null ||
      hintPulse !== null;
  }

  function needsLoop() {
    if (!state || !viewW) return false;
    const fx = hasVisualEffects();
    if (!canInteract()) return false;
    if (state.won || state.lost) return fx;
    if (state.projectiles.length > 0) return true;
    if (!state.hintFrozen) return true;
    return fx || pointerAiming;
  }

  function stopLoop() {
    if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    lastTickAt = 0;
  }

  function loopFrame() {
    frame = 0;
    const now = performance.now();
    const dt = lastTickAt > 0 ? Math.min(0.05, Math.max(0, (now - lastTickAt) / 1000)) : 1 / 60;
    lastTickAt = now;

    if (state && canInteract() && !state.won && !state.lost) {
      onStep(dt, now);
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
    const c = clamp(colorIndex | 0, 0, SHELL_PALETTE.length - 1);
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

  function drawGateCaps(track, now) {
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
    const headS = state.chain.length > 0 ? state.chain[state.chain.length - 1].s : 0;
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

  function drawCannonTurret(track, now) {
    const turLx = toLocalX(track.launcher.x);
    const turLy = toLocalY(track.launcher.y);
    let recoilPx = 0;
    if (recoilAnim && !reduced.matches) {
      const p = clamp((now - recoilAnim.start) / recoilAnim.duration, 0, 1);
      recoilPx = Math.sin(p * Math.PI) * (6.5 * scale);
    }

    ctx.save();
    ctx.translate(turLx, turLy);
    ctx.rotate(state.aimAngle);

    const span = 58 * scale;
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
      blitShell(miniAtlas, state.nextColor, -15.5 * scale - recoilPx * 0.6, 0, 0.96);
      blitShell(shellAtlas, state.currentColor, 8.5 * scale - recoilPx, 0, 0.78);
    }

    // Muzzle flash star at barrel tip on firing
    if (muzzleFlash && art.sprites.ready && !reduced.matches) {
      const p = clamp((now - muzzleFlash.start) / muzzleFlash.duration, 0, 1);
      const flashSpan = (28 + p * 12) * scale;
      const fr = spriteRect(SPRITE_INDEX.MUZZLE_FLASH);
      ctx.save();
      ctx.globalAlpha = 1 - p * 0.85;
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

    // 1. Pre-rendered Nano Banana arena background + armored rail trench + stone tower base
    ctx.drawImage(trackCache, 0, 0, viewW, viewH);

    const track = getTrack(state.trackIndex);

    // 2. Cannon trajectory sighting line & predicted impact marker
    const showAimRay = (pointerAiming && !pointerCancelled) || Boolean(hint);
    if (showAimRay && canInteract() && !state.won && !state.lost) {
      const rayAngle = hint && !pointerAiming ? hint.angle : state.aimAngle;
      const lx = track.launcher.x;
      const ly = track.launcher.y;
      const hit = simulateShot(state, rayAngle);
      const endWx = hit ? hit.hitX : lx + Math.cos(rayAngle) * 340;
      const endWy = hit ? hit.hitY : ly + Math.sin(rayAngle) * 340;
      const startWx = lx + Math.cos(rayAngle) * (LAUNCH_OFFSET + SHELL_RADIUS * 0.55);
      const startWy = ly + Math.sin(rayAngle) * (LAUNCH_OFFSET + SHELL_RADIUS * 0.55);

      const pal = SHELL_PALETTE[clamp(state.currentColor, 0, SHELL_PALETTE.length - 1)];
      ctx.save();
      ctx.strokeStyle = '#fffefa';
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = Math.max(3.2, 4.2 * scale);
      ctx.setLineDash([5 * scale, 6 * scale]);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(toLocalX(startWx), toLocalY(startWy));
      ctx.lineTo(toLocalX(endWx), toLocalY(endWy));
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

    // 3. Rolling convoy shells along the rail trench (with frustum culling)
    const cullPad = shellAtlas.halfCss + 2;
    let visible = 0;
    let culled = 0;
    for (let i = 0; i < state.chain.length; i++) {
      const m = state.chain[i];
      if (m.s < -SHELL_RADIUS * 0.45) {
        culled++;
        continue;
      }
      const pos = sampleTrack(track, m.s);
      const lx = toLocalX(pos.x);
      const ly = toLocalY(pos.y);
      if (lx < -cullPad || lx > viewW + cullPad || ly < -cullPad || ly > viewH + cullPad) {
        culled++;
        continue;
      }
      visible++;
      blitShell(shellAtlas, m.color, lx, ly);
    }
    lastVisibleCount = visible;
    lastCulledCount = culled;

    // 4. Armored supply tunnel hatch & citadel core caps (shells emerge cleanly from beneath hatch!)
    drawGateCaps(track, now);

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
      blitShell(shellAtlas, proj.color, lx, ly);
    }

    // 7. Rotating brass cannon turret + recoil + loaded/next shells + muzzle blast
    drawCannonTurret(track, now);

    // 8. Shockwave rings, detonation particles & floating combo callouts
    if (shockwaves.length > 0 && art.sprites.ready) {
      const sr = spriteRect(SPRITE_INDEX.SHOCKWAVE);
      for (let i = 0; i < shockwaves.length; i++) {
        const sw = shockwaves[i];
        const p = clamp((now - sw.start) / sw.duration, 0, 1);
        const span = (26 + p * 44) * scale;
        const lx = toLocalX(sw.wx);
        const ly = toLocalY(sw.wy);
        if (lx < -span || lx > viewW + span || ly < -span || ly > viewH + span) continue;
        ctx.save();
        ctx.globalAlpha = 1 - p;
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
      ctx.globalAlpha = 1 - p;
      ctx.fillStyle = pal.fill;
      ctx.beginPath();
      ctx.arc(lx, ly, Math.max(1.5, b.r * scale * (1 - p * 0.55)), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (floaters.length > 0) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const fontPx = Math.max(13, Math.round(16 * scale));
      ctx.font = `800 ${fontPx}px system-ui, sans-serif`;
      for (let i = 0; i < floaters.length; i++) {
        const f = floaters[i];
        const p = clamp((now - f.start) / f.duration, 0, 1);
        const lx = toLocalX(f.wx);
        const ly = toLocalY(f.wy - p * 22);
        if (lx < -40 || lx > viewW + 40 || ly < -20 || ly > viewH + 20) continue;
        ctx.globalAlpha = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
        ctx.strokeStyle = '#fffefa';
        ctx.lineWidth = 3.5;
        ctx.strokeText(f.text, lx, ly);
        ctx.fillStyle = '#b45309';
        ctx.fillText(f.text, lx, ly);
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
    const tx = toLocalX(track.launcher.x);
    const ty = toLocalY(track.launcher.y);
    if (Math.hypot(lx - tx, ly - ty) <= turretHitRadiusCss()) {
      return {type: 'launcher'};
    }
    const angle = Math.atan2(toWorldY(ly) - track.launcher.y, toWorldX(lx) - track.launcher.x);
    return {type: 'aim', angle};
  }

  function onPointerDown(event) {
    if (!canInteract() || !state || event.button !== 0 || activePointer !== null) return;
    areaRect = area.getBoundingClientRect();
    const lx = event.clientX - areaRect.left;
    const ly = event.clientY - areaRect.top;
    const track = getTrack(state.trackIndex);
    const tx = toLocalX(track.launcher.x);
    const ty = toLocalY(track.launcher.y);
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
      onAimChange(Math.atan2(toWorldY(ly) - track.launcher.y, toWorldX(lx) - track.launcher.x));
    }
    canvas.setPointerCapture?.(event.pointerId);
    scheduleDraw();
  }

  function onPointerMove(event) {
    if (!state || !canInteract()) return;
    const track = getTrack(state.trackIndex);

    if (activePointer === null) {
      if (event.pointerType === 'mouse' && areaRect.width > 0) {
        const lx = event.clientX - areaRect.left;
        const ly = event.clientY - areaRect.top;
        const tx = toLocalX(track.launcher.x);
        const ty = toLocalY(track.launcher.y);
        if (Math.hypot(lx - tx, ly - ty) > turretHitRadiusCss() * 0.6) {
          onAimChange(Math.atan2(toWorldY(ly) - track.launcher.y, toWorldX(lx) - track.launcher.x));
          if (!frame) scheduleDraw();
        }
      }
      return;
    }

    if (event.pointerId !== activePointer.id) return;
    const lx = event.clientX - areaRect.left;
    const ly = event.clientY - areaRect.top;
    const tx = toLocalX(track.launcher.x);
    const ty = toLocalY(track.launcher.y);
    const distFromTurret = Math.hypot(lx - tx, ly - ty);
    const dragDist = Math.hypot(event.clientX - activePointer.startX, event.clientY - activePointer.startY);

    if (activePointer.startedOnTurret && dragDist > 18 && distFromTurret > turretHitRadiusCss()) {
      pointerAiming = true;
    }

    if (pointerAiming) {
      pointerCancelled = distFromTurret <= turretHitRadiusCss() * 0.72;
      if (!pointerCancelled) {
        onAimChange(Math.atan2(toWorldY(ly) - track.launcher.y, toWorldX(lx) - track.launcher.x));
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

    const lx = event.clientX - areaRect.left;
    const ly = event.clientY - areaRect.top;
    const track = getTrack(state.trackIndex);
    const tx = toLocalX(track.launcher.x);
    const ty = toLocalY(track.launcher.y);
    const distFromTurret = Math.hypot(lx - tx, ly - ty);
    const dragDist = Math.hypot(event.clientX - ptr.startX, event.clientY - ptr.startY);

    if (ptr.startedOnTurret && !wasAiming && dragDist <= 18 && distFromTurret <= turretHitRadiusCss() * 1.15) {
      onSwap();
      scheduleDraw();
      return;
    }

    if (wasAiming && !wasCancelled) {
      const angle = Math.atan2(toWorldY(ly) - track.launcher.y, toWorldX(lx) - track.launcher.x);
      onShoot(angle);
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
    if (!canInteract() || !state) return;
    event.preventDefault();
    onSwap();
    scheduleDraw();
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

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerCancel);
  canvas.addEventListener('lostpointercapture', onPointerCancel);
  canvas.addEventListener('contextmenu', onContextMenu);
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
      const pos = sampleTrack(track, m.s);
      const lx = toLocalX(pos.x);
      const ly = toLocalY(pos.y);
      const visible = m.s >= -SHELL_RADIUS * 0.45 &&
        lx >= -cullPad && lx <= viewW + cullPad &&
        ly >= -cullPad && ly <= viewH + cullPad;
      return {
        id: m.id,
        color: m.color,
        s: m.s,
        visible,
        suggested: hint?.shellId === m.id,
        x: areaRect.left + lx,
        y: areaRect.top + ly,
        radius: rCss
      };
    });

    return {
      layout: layoutMode,
      arenaId: track.id,
      arenaName: track.name,
      spritesLoaded: art.sprites.ready,
      arenasLoaded: art.arenas.ready,
      trackLength: track.length,
      boardBounds: {
        x: areaRect.left + offsetX,
        y: areaRect.top + offsetY,
        width: WORLD_W * scale,
        height: WORLD_H * scale,
        scale
      },
      launcher: {
        x: areaRect.left + toLocalX(track.launcher.x),
        y: areaRect.top + toLocalY(track.launcher.y),
        radius: turretHitRadiusCss(),
        aimAngle: state?.aimAngle ?? 0,
        currentColor: state?.currentColor ?? 0,
        nextColor: state?.nextColor ?? 0
      },
      shells,
      projectiles: (state?.projectiles ?? []).map(p => ({
        color: p.color,
        x: areaRect.left + toLocalX(p.x),
        y: areaRect.top + toLocalY(p.y)
      })),
      hint: hint && {
        targetX: areaRect.left + toLocalX(hint.targetX),
        targetY: areaRect.top + toLocalY(hint.targetY),
        angle: hint.angle,
        color: hint.color,
        shellId: hint.shellId,
        reason: hint.reason
      },
      visibleCount: lastVisibleCount,
      culledCount: lastCulledCount,
      animating: frame !== 0,
      hitTest(clientX, clientY) {
        return hitTestLocal(clientX - areaRect.left, clientY - areaRect.top);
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
      muzzleFlash = {angle, start: now, duration: 140};
      recoilAnim = {start: now, duration: 180};
      scheduleDraw();
    },
    spawnPopEffect(popEvent, comboText) {
      if (reduced.matches) return;
      const now = performance.now();
      shockwaves.push({
        wx: popEvent.x,
        wy: popEvent.y,
        start: now,
        duration: 340
      });
      for (const item of popEvent.items) {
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
            duration: 320,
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
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerCancel);
      canvas.removeEventListener('lostpointercapture', onPointerCancel);
      canvas.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('keydown', onKeyDown);
      delete canvas.inspect;
    }
  };
}
