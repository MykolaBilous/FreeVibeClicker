import {
  LAUNCH_OFFSET,
  MARBLE_RADIUS,
  WORLD_H,
  WORLD_W,
  getTrack,
  sampleTrack,
  simulateShot
} from './model.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

// Six high-contrast marble palettes with distinct inner geometric runes for colorblind clarity.
export const MARBLE_PALETTE = [
  {fill: '#e84a5f', dark: '#a62033', rim: '#7c1624', hi: '#ffc2ca', rune: 'ring'},
  {fill: '#f5a623', dark: '#b86d09', rim: '#844c04', hi: '#ffe7ad', rune: 'triangle'},
  {fill: '#2bb673', dark: '#167948', rim: '#0f5532', hi: '#a9f5ce', rune: 'diamond'},
  {fill: '#3b82f6', dark: '#1d4ed8', rim: '#163899', hi: '#b8d4ff', rune: 'plus'},
  {fill: '#9b5de5', dark: '#662bb0', rim: '#481b80', hi: '#e3caff', rune: 'star'},
  {fill: '#14b8a6', dark: '#0d7a6f', rim: '#09564e', hi: '#a5f7ec', rune: 'hex'}
];

function drawRune(ctx, rune, r) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 253, 248, 0.9)';
  ctx.fillStyle = 'rgba(255, 253, 248, 0.9)';
  ctx.lineWidth = Math.max(1.2, r * 0.14);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const s = r * 0.36;

  if (rune === 'ring') {
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.88, 0, Math.PI * 2);
    ctx.stroke();
  } else if (rune === 'triangle') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.92, s * 0.72);
    ctx.lineTo(-s * 0.92, s * 0.72);
    ctx.closePath();
    ctx.stroke();
  } else if (rune === 'diamond') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s, 0);
    ctx.lineTo(0, s);
    ctx.lineTo(-s, 0);
    ctx.closePath();
    ctx.stroke();
  } else if (rune === 'plus') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.88, 0);
    ctx.lineTo(s * 0.88, 0);
    ctx.moveTo(0, -s * 0.88);
    ctx.lineTo(0, s * 0.88);
    ctx.stroke();
  } else if (rune === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? s * 1.04 : s * 0.46;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else if (rune === 'hex') {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const ang = (i * Math.PI) / 3;
      const px = Math.cos(ang) * s * 0.92;
      const py = Math.sin(ang) * s * 0.92;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

// Pre-render all 6 marble sprites into one offscreen atlas (zero gradients or shadowBlur per frame).
function buildMarbleAtlas(radiusCss, dpr, withRunes = true) {
  const pad = Math.ceil(radiusCss * 0.32) + 3;
  const tileCss = Math.ceil((radiusCss + pad) * 2);
  const tilePx = Math.max(8, Math.round(tileCss * dpr));
  const actualDpr = tilePx / tileCss;

  const atlas = document.createElement('canvas');
  atlas.width = tilePx * MARBLE_PALETTE.length;
  atlas.height = tilePx;
  const ctx = atlas.getContext('2d');
  ctx.scale(actualDpr, actualDpr);

  for (let i = 0; i < MARBLE_PALETTE.length; i++) {
    const pal = MARBLE_PALETTE[i];
    const cx = i * tileCss + tileCss / 2;
    const cy = tileCss / 2;

    ctx.save();
    ctx.translate(cx, cy);

    // Baked soft contact shadow
    ctx.fillStyle = 'rgba(17, 36, 29, 0.24)';
    ctx.beginPath();
    ctx.arc(0, radiusCss * 0.16, radiusCss * 1.03, 0, Math.PI * 2);
    ctx.fill();

    // 3D sphere radial gradient baked once
    const grad = ctx.createRadialGradient(
      -radiusCss * 0.32,
      -radiusCss * 0.34,
      radiusCss * 0.12,
      0,
      0,
      radiusCss
    );
    grad.addColorStop(0, pal.hi);
    grad.addColorStop(0.28, pal.fill);
    grad.addColorStop(1, pal.dark);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, radiusCss, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = pal.rim;
    ctx.lineWidth = Math.max(1.1, radiusCss * 0.13);
    ctx.stroke();

    if (withRunes && radiusCss >= 7) {
      drawRune(ctx, pal.rune, radiusCss);
    }

    // Crisp glossy specular highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
    ctx.save();
    ctx.translate(-radiusCss * 0.34, -radiusCss * 0.38);
    ctx.rotate(-0.48);
    ctx.beginPath();
    ctx.ellipse(0, 0, radiusCss * 0.3, radiusCss * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  return {canvas: atlas, tilePx, tileCss, halfCss: tileCss / 2};
}

// Pre-render the carved jade idol launcher sprite once per scale/DPR.
function buildTurretSprite(scale, dpr) {
  const r = 27 * scale;
  const pad = Math.ceil(8 * scale) + 4;
  const sizeCss = Math.ceil((r + pad) * 2);
  const sizePx = Math.max(16, Math.round(sizeCss * dpr));
  const actualDpr = sizePx / sizeCss;

  const canvas = document.createElement('canvas');
  canvas.width = sizePx;
  canvas.height = sizePx;
  const ctx = canvas.getContext('2d');
  ctx.scale(actualDpr, actualDpr);
  ctx.translate(sizeCss / 2, sizeCss / 2);

  // Baked elevation shadow
  ctx.save();
  ctx.shadowColor = 'rgba(16, 38, 30, 0.28)';
  ctx.shadowOffsetY = 3 * scale;
  ctx.shadowBlur = 7 * scale;
  ctx.fillStyle = '#1d3c30';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Forward mouth cradle prongs (pointing toward +X)
  ctx.fillStyle = '#254638';
  ctx.strokeStyle = '#152b22';
  ctx.lineWidth = Math.max(1.4, 2 * scale);
  ctx.beginPath();
  ctx.moveTo(r * 0.38, -r * 0.56);
  ctx.lineTo(r * 1.06, -r * 0.38);
  ctx.lineTo(r * 1.06, r * 0.38);
  ctx.lineTo(r * 0.38, r * 0.56);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Main jade body
  const bodyGrad = ctx.createRadialGradient(-r * 0.2, -r * 0.25, r * 0.1, 0, 0, r * 0.92);
  bodyGrad.addColorStop(0, '#4f8a72');
  bodyGrad.addColorStop(0.65, '#2f5d4b');
  bodyGrad.addColorStop(1, '#1e3e32');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner carved gold-jade trim ring
  ctx.strokeStyle = '#a9dbc5';
  ctx.lineWidth = Math.max(1, 1.4 * scale);
  ctx.beginPath();
  ctx.arc(-r * 0.06, 0, r * 0.64, 0, Math.PI * 2);
  ctx.stroke();

  // Rear preview socket
  ctx.fillStyle = '#19352a';
  ctx.beginPath();
  ctx.arc(-r * 0.42, 0, r * 0.3, 0, Math.PI * 2);
  ctx.fill();

  // Friendly idol eyes
  for (const dir of [-1, 1]) {
    const ey = dir * r * 0.44;
    const ex = r * 0.16;
    ctx.fillStyle = '#fffefa';
    ctx.beginPath();
    ctx.arc(ex, ey, r * 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#152b22';
    ctx.beginPath();
    ctx.arc(ex + r * 0.04, ey, r * 0.075, 0, Math.PI * 2);
    ctx.fill();
  }

  return {canvas, sizeCss, halfCss: sizeCss / 2};
}

// Pre-render the static carved track groove, danger zone chevrons, portal, vortex & pedestal once.
function buildTrackTexture(track, viewW, viewH, offsetX, offsetY, scale, dpr) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(viewW * dpr));
  canvas.height = Math.max(1, Math.round(viewH * dpr));
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  const toX = wx => offsetX + wx * scale;
  const toY = wy => offsetY + wy * scale;
  const grooveW = MARBLE_RADIUS * 2.18 * scale;
  const outerW = grooveW + Math.max(4, 5.6 * scale);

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

  // 1. Baked soft track elevation shadow (executed once offscreen)
  ctx.save();
  ctx.shadowColor = 'rgba(20, 48, 38, 0.18)';
  ctx.shadowOffsetY = 3 * scale;
  ctx.shadowBlur = 7 * scale;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#24473a';
  ctx.lineWidth = outerW;
  traceTrackPath();
  ctx.stroke();
  ctx.restore();

  // 2. Recessed stone groove interior
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#dfeee7';
  ctx.lineWidth = grooveW;
  traceTrackPath();
  ctx.stroke();

  // Subtle inner track floor tint
  ctx.strokeStyle = '#eef7f2';
  ctx.lineWidth = grooveW * 0.64;
  traceTrackPath();
  ctx.stroke();

  // Center guide dashes
  ctx.strokeStyle = 'rgba(46, 89, 73, 0.24)';
  ctx.lineWidth = Math.max(1.2, 1.8 * scale);
  ctx.setLineDash([5.5 * scale, 7.5 * scale]);
  traceTrackPath();
  ctx.stroke();
  ctx.restore();

  // 3. Danger-zone warning chevrons along the final 18% of the track
  const dangerStart = track.length * 0.82;
  const chevStep = 22;
  ctx.save();
  ctx.strokeStyle = 'rgba(217, 72, 62, 0.36)';
  ctx.lineWidth = Math.max(1.4, 2 * scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let s = dangerStart; s < track.length - 18; s += chevStep) {
    const p = sampleTrack(track, s);
    const cx = toX(p.x), cy = toY(p.y);
    const ang = Math.atan2(p.ty, p.tx);
    const cs = 5.2 * scale;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(-cs * 0.7, -cs);
    ctx.lineTo(cs * 0.6, 0);
    ctx.lineTo(-cs * 0.7, cs);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // 4. Entrance tunnel archway at s = 0
  const start = sampleTrack(track, 0);
  const startAng = Math.atan2(start.ty, start.tx);
  ctx.save();
  ctx.translate(toX(start.x), toY(start.y));
  ctx.rotate(startAng);
  const archR = MARBLE_RADIUS * 1.38 * scale;
  ctx.fillStyle = '#183329';
  ctx.beginPath();
  ctx.arc(-archR * 0.25, 0, archR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6da68e';
  ctx.lineWidth = Math.max(1.6, 2.4 * scale);
  ctx.beginPath();
  ctx.arc(-archR * 0.25, 0, archR, Math.PI * 0.55, Math.PI * 1.45);
  ctx.stroke();
  ctx.restore();

  // 5. Exit vortex altar at s = track.length
  const end = sampleTrack(track, track.length);
  const ex = toX(end.x), ey = toY(end.y);
  const vr = MARBLE_RADIUS * 1.56 * scale;
  ctx.save();
  ctx.translate(ex, ey);
  ctx.fillStyle = '#24473a';
  ctx.beginPath();
  ctx.arc(0, 0, vr * 1.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#10211b';
  ctx.beginPath();
  ctx.arc(0, 0, vr * 0.82, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f2b84b';
  ctx.lineWidth = Math.max(1.5, 2.2 * scale);
  ctx.beginPath();
  ctx.arc(0, 0, vr * 0.96, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 6. Carved stone pedestal under the launcher
  const lx = toX(track.launcher.x);
  const ly = toY(track.launcher.y);
  const pedR = 31 * scale;
  ctx.save();
  ctx.fillStyle = 'rgba(36, 71, 58, 0.14)';
  ctx.beginPath();
  ctx.arc(lx, ly, pedR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(36, 71, 58, 0.28)';
  ctx.lineWidth = Math.max(1, 1.5 * scale);
  ctx.stroke();
  ctx.restore();

  return canvas;
}

export function zumaView(area, canvas, {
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
  let marbleAtlas = null, miniAtlas = null, cachedMarbleKey = '';
  let turretCache = null, cachedTurretKey = '';

  let frame = 0;
  let lastTickAt = 0;
  let activePointer = null;
  let pointerAiming = false;
  let pointerCancelled = false;

  const bursts = []; // {wx, wy, vx, vy, color, start, duration, r}
  const floaters = []; // {wx, wy, text, start, duration}
  let hintPulse = null;
  let lastVisibleCount = 0;
  let lastCulledCount = 0;

  const toLocalX = wx => offsetX + wx * scale;
  const toLocalY = wy => offsetY + wy * scale;
  const toWorldX = lx => (lx - offsetX) / scale;
  const toWorldY = ly => (ly - offsetY) / scale;

  function ensureCaches() {
    if (!state || viewW <= 0 || viewH <= 0) return;
    const track = getTrack(state.trackIndex);

    const tKey = `${track.index}:${viewW}x${viewH}:${scale.toFixed(4)}@${dpr}`;
    if (tKey !== cachedTrackKey) {
      cachedTrackKey = tKey;
      trackCache = buildTrackTexture(track, viewW, viewH, offsetX, offsetY, scale, dpr);
    }

    const rCss = MARBLE_RADIUS * scale;
    const mKey = `${rCss.toFixed(3)}@${dpr}`;
    if (mKey !== cachedMarbleKey && rCss > 2) {
      cachedMarbleKey = mKey;
      marbleAtlas = buildMarbleAtlas(rCss, dpr, true);
      miniAtlas = buildMarbleAtlas(rCss * 0.56, dpr, false);
    }

    const turKey = `${scale.toFixed(4)}@${dpr}`;
    if (turKey !== cachedTurretKey) {
      cachedTurretKey = turKey;
      turretCache = buildTurretSprite(scale, dpr);
    }
  }

  function computeLayout() {
    const pad = 6;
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
    for (let i = floaters.length - 1; i >= 0; i--) {
      if (now >= floaters[i].start + floaters[i].duration) floaters.splice(i, 1);
    }
    if (hintPulse && now >= hintPulse.start + hintPulse.duration) {
      hintPulse = null;
    }
  }

  function needsLoop() {
    if (!state || !viewW) return false;
    const hasVisualEffects = bursts.length > 0 || floaters.length > 0 || hintPulse !== null;
    if (!canInteract()) return false;
    if (state.won || state.lost) return hasVisualEffects;
    if (state.projectiles.length > 0) return true;
    if (!state.hintFrozen) return true;
    return hasVisualEffects || pointerAiming;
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

  function blitMarble(atlas, colorIndex, lx, ly, extraScale = 1) {
    if (!atlas) return;
    const c = clamp(colorIndex | 0, 0, MARBLE_PALETTE.length - 1);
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

  function draw(now) {
    if (!state || !trackCache || !marbleAtlas || !turretCache) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, viewW, viewH);

    // 1. Pre-rendered static track groove, portal, vortex & pedestal
    ctx.drawImage(trackCache, 0, 0, viewW, viewH);

    const track = getTrack(state.trackIndex);

    // Subtle animated vortex swirl ring when chain approaches the exit
    const headS = state.chain.length > 0 ? state.chain[state.chain.length - 1].s : 0;
    if (headS > track.length * 0.72 && !reduced.matches) {
      const end = sampleTrack(track, track.length);
      const ex = toLocalX(end.x), ey = toLocalY(end.y);
      const danger = clamp((headS - track.length * 0.72) / (track.length * 0.28), 0, 1);
      const pulse = 1 + Math.sin(now * 0.008) * 0.14 * danger;
      ctx.save();
      ctx.strokeStyle = `rgba(229, 72, 77, ${(0.35 + danger * 0.45).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.8, 2.6 * scale);
      ctx.beginPath();
      ctx.arc(ex, ey, MARBLE_RADIUS * 1.75 * scale * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Aiming trajectory guide & predicted hit ghost (shown during touch-aim or active hint)
    const showAimRay = (pointerAiming && !pointerCancelled) || Boolean(hint);
    if (showAimRay && canInteract() && !state.won && !state.lost) {
      const rayAngle = hint && !pointerAiming ? hint.angle : state.aimAngle;
      const lx = track.launcher.x;
      const ly = track.launcher.y;
      const hit = simulateShot(state, rayAngle);
      const endWx = hit ? hit.hitX : lx + Math.cos(rayAngle) * 340;
      const endWy = hit ? hit.hitY : ly + Math.sin(rayAngle) * 340;
      const startWx = lx + Math.cos(rayAngle) * (LAUNCH_OFFSET + MARBLE_RADIUS * 0.7);
      const startWy = ly + Math.sin(rayAngle) * (LAUNCH_OFFSET + MARBLE_RADIUS * 0.7);

      const pal = MARBLE_PALETTE[clamp(state.currentColor, 0, MARBLE_PALETTE.length - 1)];
      ctx.save();
      ctx.strokeStyle = pal.fill;
      ctx.globalAlpha = 0.68;
      ctx.lineWidth = Math.max(2, 2.6 * scale);
      ctx.setLineDash([5 * scale, 6 * scale]);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(toLocalX(startWx), toLocalY(startWy));
      ctx.lineTo(toLocalX(endWx), toLocalY(endWy));
      ctx.stroke();

      if (hit) {
        ctx.setLineDash([]);
        ctx.globalAlpha = 0.42;
        ctx.fillStyle = pal.fill;
        ctx.beginPath();
        ctx.arc(toLocalX(hit.hitX), toLocalY(hit.hitY), MARBLE_RADIUS * 0.65 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. Rolling marbles along the track with frustum culling
    const cullPad = marbleAtlas.halfCss + 2;
    let visible = 0;
    let culled = 0;
    for (let i = 0; i < state.chain.length; i++) {
      const m = state.chain[i];
      if (m.s < -MARBLE_RADIUS * 0.45) {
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
      blitMarble(marbleAtlas, m.color, lx, ly);
    }
    lastVisibleCount = visible;
    lastCulledCount = culled;

    // 4. Hint target pulsing golden reticle
    if (hint && !state.won && !state.lost) {
      const hx = toLocalX(hint.targetX);
      const hy = toLocalY(hint.targetY);
      let ringScale = 1;
      if (hintPulse && !reduced.matches) {
        const p = clamp((now - hintPulse.start) / hintPulse.duration, 0, 1);
        ringScale = 1 + Math.sin(p * Math.PI * 2) * 0.16;
      }
      const hr = MARBLE_RADIUS * 1.32 * scale * ringScale;
      ctx.save();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = Math.max(2.2, 3 * scale);
      ctx.beginPath();
      ctx.arc(hx, hy, hr, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = Math.max(1.2, 1.6 * scale);
      ctx.beginPath();
      ctx.arc(hx, hy, hr * 0.78, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 5. In-flight projectiles (with frustum culling)
    for (let i = 0; i < state.projectiles.length; i++) {
      const proj = state.projectiles[i];
      const lx = toLocalX(proj.x);
      const ly = toLocalY(proj.y);
      if (lx < -cullPad || lx > viewW + cullPad || ly < -cullPad || ly > viewH + cullPad) continue;
      blitMarble(marbleAtlas, proj.color, lx, ly);
    }

    // 6. Rotating jade turret + active marble in mouth + next preview marble on back
    const turLx = toLocalX(track.launcher.x);
    const turLy = toLocalY(track.launcher.y);
    ctx.save();
    ctx.translate(turLx, turLy);
    ctx.rotate(state.aimAngle);
    ctx.drawImage(
      turretCache.canvas,
      -turretCache.halfCss,
      -turretCache.halfCss,
      turretCache.sizeCss,
      turretCache.sizeCss
    );
    if (!state.won && !state.lost) {
      blitMarble(miniAtlas, state.nextColor, -27 * 0.42 * scale, 0);
      blitMarble(marbleAtlas, state.currentColor, LAUNCH_OFFSET * 0.74 * scale, 0, 0.88);
    }
    ctx.restore();

    // 7. Match pop burst particles & floating combo badges (frustum culled)
    for (let i = 0; i < bursts.length; i++) {
      const b = bursts[i];
      const p = clamp((now - b.start) / b.duration, 0, 1);
      const ease = 1 - (1 - p) * (1 - p);
      const wx = b.wx + b.vx * ease;
      const wy = b.wy + b.vy * ease;
      const lx = toLocalX(wx);
      const ly = toLocalY(wy);
      if (lx < -20 || lx > viewW + 20 || ly < -20 || ly > viewH + 20) continue;
      const pal = MARBLE_PALETTE[clamp(b.color, 0, MARBLE_PALETTE.length - 1)];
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
    return Math.max(24, 27 * scale);
  }

  function hitTestLocal(lx, ly) {
    if (!state || lx < 0 || ly < 0 || lx > viewW || ly > viewH) return null;
    const track = getTrack(state.trackIndex);
    const tx = toLocalX(track.launcher.x);
    const ty = toLocalY(track.launcher.y);
    const dist = Math.hypot(lx - tx, ly - ty);
    if (dist <= turretHitRadiusCss()) {
      return {type: 'launcher'};
    }
    const wx = toWorldX(lx);
    const wy = toWorldY(ly);
    const angle = Math.atan2(wy - track.launcher.y, wx - track.launcher.x);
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
      const wx = toWorldX(lx);
      const wy = toWorldY(ly);
      onAimChange(Math.atan2(wy - track.launcher.y, wx - track.launcher.x));
    }
    canvas.setPointerCapture?.(event.pointerId);
    scheduleDraw();
  }

  function onPointerMove(event) {
    if (!state || !canInteract()) return;
    const track = getTrack(state.trackIndex);

    // Desktop hover aiming without calling getBoundingClientRect()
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

  // Deterministic inspection API for Playwright mobile tests
  canvas.inspect = () => {
    areaRect = area.getBoundingClientRect();
    const track = state ? getTrack(state.trackIndex) : getTrack(0);
    const rCss = MARBLE_RADIUS * scale;
    const cullPad = (marbleAtlas?.halfCss ?? rCss) + 2;

    const marbles = (state?.chain ?? []).map(m => {
      const pos = sampleTrack(track, m.s);
      const lx = toLocalX(pos.x);
      const ly = toLocalY(pos.y);
      const visible = m.s >= -MARBLE_RADIUS * 0.45 &&
        lx >= -cullPad && lx <= viewW + cullPad &&
        ly >= -cullPad && ly <= viewH + cullPad;
      return {
        id: m.id,
        color: m.color,
        s: m.s,
        visible,
        suggested: hint?.marbleId === m.id,
        x: areaRect.left + lx,
        y: areaRect.top + ly,
        radius: rCss
      };
    });

    return {
      layout: layoutMode,
      trackId: track.id,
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
      marbles,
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
        marbleId: hint.marbleId,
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
      floaters.length = 0;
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
      if (nextHint && (!hint || hint.marbleId !== nextHint.marbleId || hint.angle !== nextHint.angle)) {
        hintPulse = reduced.matches ? null : {start: performance.now(), duration: 680};
      } else if (!nextHint) {
        hintPulse = null;
      }
      hint = nextHint;
      if (!viewW) measure();
      scheduleDraw();
    },
    spawnPopEffect(popEvent, comboText) {
      if (reduced.matches) return;
      const now = performance.now();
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
