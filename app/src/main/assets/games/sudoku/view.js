import {boxOf, colOf, conflictingPeers, digitCounts, isCellWrong, rowOf} from './model.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = t => 1 - (1 - t) * (1 - t);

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

const BOARD_PAD = 12;
const KEY_PAD = 6;

// Pre-render the static 9x9 board (elevation shadow, outer frame, alternating 3x3 blocks)
// and a separate crisp gridlines overlay once per size/DPR change (zero per-frame shadowBlur).
function buildBoardTextures(boardSize, dpr) {
  const total = Math.ceil((boardSize + BOARD_PAD * 2) * dpr);
  const base = document.createElement('canvas');
  base.width = total;
  base.height = total;
  const bctx = base.getContext('2d');
  bctx.scale(dpr, dpr);
  bctx.translate(BOARD_PAD, BOARD_PAD);

  const framePad = 4;
  const outerRadius = 14;
  const innerRadius = 10;

  // Bake soft board drop shadow once into offscreen canvas
  bctx.save();
  bctx.shadowColor = 'rgba(30, 58, 44, 0.22)';
  bctx.shadowOffsetX = 0;
  bctx.shadowOffsetY = 5;
  bctx.shadowBlur = 10;
  bctx.fillStyle = '#254638';
  roundRectPath(bctx, -framePad, -framePad, boardSize + framePad * 2, boardSize + framePad * 2, outerRadius);
  bctx.fill();
  bctx.restore();

  // Crisp ivory inner board clipped to rounded corners
  bctx.save();
  roundRectPath(bctx, 0, 0, boardSize, boardSize, innerRadius);
  bctx.fillStyle = '#fffefa';
  bctx.fill();
  bctx.clip();

  // Alternating soft sage-ivory 3x3 boxes for instant visual grouping
  const boxSize = boardSize / 3;
  bctx.fillStyle = '#f2f7ee';
  for (let br = 0; br < 3; br++) {
    for (let bc = 0; bc < 3; bc++) {
      if ((br + bc) % 2 === 1) {
        bctx.fillRect(bc * boxSize, br * boxSize, boxSize, boxSize);
      }
    }
  }
  bctx.restore();

  // Separate offscreen gridlines layer drawn above cell highlights
  const lines = document.createElement('canvas');
  lines.width = total;
  lines.height = total;
  const lctx = lines.getContext('2d');
  lctx.scale(dpr, dpr);
  lctx.translate(BOARD_PAD, BOARD_PAD);

  lctx.save();
  roundRectPath(lctx, 0, 0, boardSize, boardSize, innerRadius);
  lctx.clip();

  const cellSize = boardSize / 9;
  lctx.strokeStyle = '#cad6c5';
  lctx.lineWidth = 1;
  lctx.beginPath();
  for (let i = 1; i < 9; i++) {
    if (i % 3 === 0) continue;
    const p = Math.round(i * cellSize * dpr) / dpr;
    lctx.moveTo(p, 0);
    lctx.lineTo(p, boardSize);
    lctx.moveTo(0, p);
    lctx.lineTo(boardSize, p);
  }
  lctx.stroke();

  lctx.strokeStyle = '#254638';
  lctx.lineWidth = Math.max(2, boardSize * 0.0085);
  lctx.beginPath();
  for (const i of [3, 6]) {
    const p = Math.round(i * cellSize * dpr) / dpr;
    lctx.moveTo(p, 0);
    lctx.lineTo(p, boardSize);
    lctx.moveTo(0, p);
    lctx.lineTo(boardSize, p);
  }
  lctx.stroke();
  lctx.restore();

  lctx.strokeStyle = '#254638';
  lctx.lineWidth = 2.2;
  roundRectPath(lctx, 0, 0, boardSize, boardSize, innerRadius);
  lctx.stroke();

  return {base, lines, scale: dpr};
}

function buildKeyTexture(w, h, kind, dpr) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil((w + KEY_PAD * 2) * dpr);
  canvas.height = Math.ceil((h + KEY_PAD * 2) * dpr);
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.translate(KEY_PAD, KEY_PAD);

  const r = Math.min(13, h * 0.28);
  const styles = {
    normal: {bg: '#fffefa', border: '#c7d5c3', lip: '#dbe6d7', shadow: 'rgba(32, 58, 44, 0.12)'},
    active: {bg: '#254638', border: '#1a3328', lip: '#152a21', shadow: 'rgba(25, 50, 38, 0.24)'},
    note: {bg: '#e9f4e4', border: '#254638', lip: '#b7cfb0', shadow: 'rgba(32, 58, 44, 0.15)'},
    hint: {bg: '#ffe27a', border: '#c68316', lip: '#dda032', shadow: 'rgba(155, 98, 12, 0.24)'},
    done: {bg: '#eef3ec', border: '#d7e0d4', lip: '#e1e8df', shadow: 'rgba(0,0,0,0)'}
  }[kind];

  if (kind !== 'done') {
    ctx.save();
    ctx.shadowColor = styles.shadow;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 2;
    ctx.shadowBlur = 4;
    ctx.fillStyle = styles.lip;
    roundRectPath(ctx, 0, 1.5, w, h - 1, r);
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = styles.bg;
  roundRectPath(ctx, 0, 0, w, h - 1.5, r);
  ctx.fill();

  ctx.strokeStyle = styles.border;
  ctx.lineWidth = kind === 'hint' || kind === 'note' ? 2 : 1.4;
  roundRectPath(ctx, 0.7, 0.7, w - 1.4, h - 2.9, r);
  ctx.stroke();

  return canvas;
}

export function sudokuView(area, canvas, {
  canInteract,
  onSelectCell,
  onDigit,
  onErase,
  onToggleNotes,
  onUndo
}) {
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  let state = null;
  let selected = null;
  let highlightDigit = null;
  let hint = null;
  let noteMode = false;

  let viewW = 0, viewH = 0, dpr = 1;
  let areaRect = {left: 0, top: 0, width: 0, height: 0};
  let layoutMode = 'portrait';
  let boardX = 0, boardY = 0, boardSize = 0, cellSize = 0;
  let keyRects = []; // [{digit, x, y, w, h}]

  let boardCache = null, cachedBoardKey = '';
  let keyCache = null, cachedKeySpec = '';

  let frame = 0;
  const pops = new Map(); // cell -> {start, duration, correct}
  const waves = [];       // {cell, start, delay, duration}
  let hintPulse = null;   // {start, duration}
  let activePointer = null;

  function ensureCaches() {
    const bKey = `${boardSize.toFixed(2)}@${dpr}`;
    if (bKey !== cachedBoardKey && boardSize > 0) {
      cachedBoardKey = bKey;
      boardCache = buildBoardTextures(boardSize, dpr);
    }
    if (keyRects.length > 0) {
      const {w, h} = keyRects[0];
      const kSpec = `${w.toFixed(2)}x${h.toFixed(2)}@${dpr}`;
      if (kSpec !== cachedKeySpec) {
        cachedKeySpec = kSpec;
        keyCache = {
          normal: buildKeyTexture(w, h, 'normal', dpr),
          active: buildKeyTexture(w, h, 'active', dpr),
          note: buildKeyTexture(w, h, 'note', dpr),
          hint: buildKeyTexture(w, h, 'hint', dpr),
          done: buildKeyTexture(w, h, 'done', dpr)
        };
      }
    }
  }

  function computeLayout() {
    const pad = 6;
    const availW = Math.max(40, viewW - pad * 2);
    const availH = Math.max(40, viewH - pad * 2);
    const isLandscape = availW > availH * 1.16 && availW >= 320;
    layoutMode = isLandscape ? 'landscape' : 'portrait';
    keyRects = [];

    if (isLandscape) {
      // 9x9 board on the left, 3x3 keypad on the right (>= 44x44 CSS px keys when space permits).
      const gap = clamp(Math.round(availW * 0.03), 10, 20);
      const keyGap = 6;
      const maxBoard = Math.min(availH - 4, availW * 0.62);
      const minKeySide = Math.min(48, Math.max(36, Math.floor((availH - keyGap * 2) / 3)));
      let keyW = clamp(Math.floor((availW - maxBoard - gap - keyGap * 2) / 3), Math.min(44, minKeySide), 62);
      let keyH = clamp(keyW, Math.min(44, minKeySide), Math.min(58, Math.floor((availH - keyGap * 2) / 3)));
      const padW = keyW * 3 + keyGap * 2;
      boardSize = Math.max(120, Math.min(availH - 4, availW - padW - gap));
      // Snap boardSize to a crisp multiple of 9 in device pixels
      boardSize = Math.floor((boardSize * dpr) / 9) * 9 / dpr;
      cellSize = boardSize / 9;

      const totalW = boardSize + gap + padW;
      boardX = Math.round((viewW - totalW) / 2);
      boardY = Math.round((viewH - boardSize) / 2);

      const padH = keyH * 3 + keyGap * 2;
      const padX = boardX + boardSize + gap;
      const padY = Math.round((viewH - padH) / 2);

      for (let d = 1; d <= 9; d++) {
        const idx = d - 1;
        const r = (idx / 3) | 0, c = idx % 3;
        keyRects.push({
          digit: d,
          x: padX + c * (keyW + keyGap),
          y: padY + r * (keyH + keyGap),
          w: keyW,
          h: keyH
        });
      }
    } else {
      // Portrait: 9x9 board on top, 5 + 4 two-row keypad below so every key stays >= 44x44 CSS px even at 320px width.
      const keyGap = 6;
      const sectionGap = clamp(Math.round(availH * 0.025), 8, 14);
      const keyH = availH >= 280 ? clamp(Math.floor(availH * 0.115), 44, 52) : Math.max(32, Math.floor(availH * 0.14));
      const padH = keyH * 2 + keyGap;
      const rawBoard = Math.min(availW - 4, availH - padH - sectionGap, 432);
      boardSize = Math.max(126, Math.floor((rawBoard * dpr) / 9) * 9 / dpr);
      cellSize = boardSize / 9;

      const rowWidth = Math.max(boardSize, Math.min(availW, 360));
      const keyW = clamp(Math.floor((rowWidth - keyGap * 4) / 5), 44, 68);
      const actualRow1W = keyW * 5 + keyGap * 4;
      const actualRow2W = keyW * 4 + keyGap * 3;

      const totalH = boardSize + sectionGap + padH;
      boardX = Math.round((viewW - boardSize) / 2);
      boardY = Math.max(pad, Math.round((viewH - totalH) / 2));

      const row1X = Math.round((viewW - actualRow1W) / 2);
      const row2X = Math.round((viewW - actualRow2W) / 2);
      const row1Y = boardY + boardSize + sectionGap;
      const row2Y = row1Y + keyH + keyGap;

      for (let d = 1; d <= 5; d++) {
        keyRects.push({
          digit: d,
          x: row1X + (d - 1) * (keyW + keyGap),
          y: row1Y,
          w: keyW,
          h: keyH
        });
      }
      for (let d = 6; d <= 9; d++) {
        keyRects.push({
          digit: d,
          x: row2X + (d - 6) * (keyW + keyGap),
          y: row2Y,
          w: keyW,
          h: keyH
        });
      }
    }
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

  function pruneAnimations(now) {
    for (const [cell, anim] of pops) {
      if (now >= anim.start + anim.duration) pops.delete(cell);
    }
    for (let i = waves.length - 1; i >= 0; i--) {
      const w = waves[i];
      if (now >= w.start + w.delay + w.duration) waves.splice(i, 1);
    }
    if (hintPulse && now >= hintPulse.start + hintPulse.duration) {
      hintPulse = null;
    }
  }

  function hasActiveAnimations() {
    return pops.size > 0 || waves.length > 0 || hintPulse !== null;
  }

  function stopLoop() {
    if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  function tick() {
    frame = 0;
    const now = performance.now();
    pruneAnimations(now);
    draw(now);
    if (hasActiveAnimations()) {
      frame = requestAnimationFrame(tick);
    }
  }

  function scheduleDraw() {
    if (!state || !viewW) return;
    const now = performance.now();
    pruneAnimations(now);
    draw(now);
    if (hasActiveAnimations() && !frame) {
      frame = requestAnimationFrame(tick);
    } else if (!hasActiveAnimations()) {
      stopLoop();
    }
  }

  function focusDigitForHighlights() {
    if (!state) return 0;
    if (highlightDigit) return highlightDigit;
    if (hint) return hint.digit;
    if (selected != null && state.values[selected] > 0) return state.values[selected];
    return 0;
  }

  function draw(now) {
    if (!state || !boardCache) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, viewW, viewH);

    // 1. Pre-rendered board base & baked shadow
    ctx.drawImage(
      boardCache.base,
      boardX - BOARD_PAD,
      boardY - BOARD_PAD,
      boardCache.base.width / boardCache.scale,
      boardCache.base.height / boardCache.scale
    );

    // 2. Dynamic cell highlights (clipped cleanly inside the inner rounded rect)
    ctx.save();
    roundRectPath(ctx, boardX, boardY, boardSize, boardSize, 10);
    ctx.clip();

    const activeDigit = focusDigitForHighlights();
    const selRow = selected != null ? rowOf(selected) : -1;
    const selCol = selected != null ? colOf(selected) : -1;
    const selBox = selected != null ? boxOf(selected) : -1;

    const conflictSet = new Set();
    for (let i = 0; i < 81; i++) {
      if (isCellWrong(state, i)) {
        for (const p of conflictingPeers(state, i)) conflictSet.add(p);
      }
    }

    for (let i = 0; i < 81; i++) {
      const r = (i / 9) | 0, c = i % 9;
      const cx = boardX + c * cellSize;
      const cy = boardY + r * cellSize;
      const val = state.values[i];
      const wrong = isCellWrong(state, i);

      if (i === selected) {
        ctx.fillStyle = hint && hint.cell === i ? 'rgba(255, 220, 100, 0.72)' : 'rgba(255, 226, 122, 0.56)';
        ctx.fillRect(cx, cy, cellSize, cellSize);
      } else if (wrong) {
        ctx.fillStyle = 'rgba(218, 62, 82, 0.17)';
        ctx.fillRect(cx, cy, cellSize, cellSize);
      } else if (conflictSet.has(i)) {
        ctx.fillStyle = 'rgba(218, 62, 82, 0.13)';
        ctx.fillRect(cx, cy, cellSize, cellSize);
      } else if (activeDigit > 0 && val === activeDigit) {
        ctx.fillStyle = 'rgba(255, 211, 92, 0.36)';
        ctx.fillRect(cx, cy, cellSize, cellSize);
      } else if (selected != null && (r === selRow || c === selCol || boxOf(i) === selBox)) {
        ctx.fillStyle = 'rgba(37, 70, 56, 0.075)';
        ctx.fillRect(cx, cy, cellSize, cellSize);
      }
    }

    // Completed unit shimmer waves
    for (let i = 0; i < waves.length; i++) {
      const w = waves[i];
      const elapsed = now - w.start - w.delay;
      if (elapsed <= 0 || elapsed >= w.duration) continue;
      const p = elapsed / w.duration;
      const alpha = Math.sin(p * Math.PI) * 0.44;
      const r = (w.cell / 9) | 0, c = w.cell % 9;
      ctx.fillStyle = w.gold ? '#ffbc29' : '#70d692';
      ctx.globalAlpha = alpha;
      ctx.fillRect(boardX + c * cellSize, boardY + r * cellSize, cellSize, cellSize);
    }

    ctx.restore();

    // 3. Pre-rendered crisp gridlines & outer border
    ctx.drawImage(
      boardCache.lines,
      boardX - BOARD_PAD,
      boardY - BOARD_PAD,
      boardCache.lines.width / boardCache.scale,
      boardCache.lines.height / boardCache.scale
    );

    // 4. Selection / Hint cell focus ring
    if (selected != null) {
      const sr = rowOf(selected), sc = colOf(selected);
      const sx = boardX + sc * cellSize, sy = boardY + sr * cellSize;
      ctx.save();
      let pulsePad = 1.2;
      if (hint && hint.cell === selected && hintPulse) {
        const p = clamp((now - hintPulse.start) / hintPulse.duration, 0, 1);
        pulsePad = 1.2 - Math.sin(p * Math.PI) * 2.2;
      }
      ctx.strokeStyle = hint && hint.cell === selected ? '#c47b0e' : '#254638';
      ctx.lineWidth = 2.4;
      ctx.strokeRect(sx + pulsePad, sy + pulsePad, cellSize - pulsePad * 2, cellSize - pulsePad * 2);
      ctx.restore();
    }

    // 5. Cell digits & 3x3 pencil notes
    const mainFontPx = Math.max(12, Math.round(cellSize * 0.62));
    const noteFontPx = Math.max(7, Math.round(cellSize * 0.255));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < 81; i++) {
      const r = (i / 9) | 0, c = i % 9;
      const cx = boardX + c * cellSize + cellSize / 2;
      const cy = boardY + r * cellSize + cellSize / 2 + cellSize * 0.02;
      const val = state.values[i];

      if (val > 0) {
        const given = state.givens[i] !== 0;
        const wrong = !given && val !== state.solution[i];
        const pop = pops.get(i);
        let scale = 1, dx = 0;
        if (pop && !reduced.matches) {
          const p = clamp((now - pop.start) / pop.duration, 0, 1);
          if (pop.correct) {
            scale = p < 0.45 ? lerp(0.55, 1.18, easeOut(p / 0.45)) : lerp(1.18, 1, easeOut((p - 0.45) / 0.55));
          } else {
            dx = Math.sin(p * Math.PI * 3) * (1 - p) * cellSize * 0.14;
          }
        }

        ctx.save();
        ctx.translate(cx + dx, cy);
        if (scale !== 1) ctx.scale(scale, scale);
        ctx.font = `${given || wrong ? 750 : 680} ${mainFontPx}px system-ui, sans-serif`;
        ctx.fillStyle = given ? '#1f2622' : wrong ? '#c42b42' : '#1b7249';
        ctx.fillText(String(val), 0, 0);

        // Non-color error indicator dot for accessibility
        if (wrong) {
          ctx.fillStyle = '#c42b42';
          ctx.beginPath();
          ctx.arc(cellSize * 0.32, -cellSize * 0.31, Math.max(2, cellSize * 0.065), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else {
        const mask = state.notes[i];
        if (mask) {
          const baseX = boardX + c * cellSize;
          const baseY = boardY + r * cellSize;
          const step = cellSize / 3;
          for (let d = 1; d <= 9; d++) {
            if (!(mask & (1 << (d - 1)))) continue;
            const nr = ((d - 1) / 3) | 0, nc = (d - 1) % 3;
            const match = d === activeDigit;
            ctx.font = `${match ? 800 : 650} ${noteFontPx}px system-ui, sans-serif`;
            ctx.fillStyle = match ? '#165938' : '#5c6e62';
            ctx.fillText(String(d), baseX + (nc + 0.5) * step, baseY + (nr + 0.54) * step);
          }
        }
      }
    }

    // 6. 1-9 Tactile Keypad
    if (!keyCache) return;
    const counts = digitCounts(state);
    for (let i = 0; i < keyRects.length; i++) {
      const k = keyRects[i];
      const rem = Math.max(0, 9 - counts[k.digit]);
      const isDone = rem === 0;
      const isHinted = hint && hint.digit === k.digit;
      const isHighlighted = highlightDigit === k.digit;

      const kind = isHinted ? 'hint' : isHighlighted ? 'active' : isDone ? 'done' : noteMode ? 'note' : 'normal';
      const tex = keyCache[kind];

      let kScale = 1;
      if (isHinted && hintPulse && !reduced.matches) {
        const p = clamp((now - hintPulse.start) / hintPulse.duration, 0, 1);
        kScale = 1 + Math.sin(p * Math.PI) * 0.08;
      }

      ctx.save();
      if (kScale !== 1) {
        ctx.translate(k.x + k.w / 2, k.y + k.h / 2);
        ctx.scale(kScale, kScale);
        ctx.translate(-(k.x + k.w / 2), -(k.y + k.h / 2));
      }
      ctx.drawImage(tex, k.x - KEY_PAD, k.y - KEY_PAD, tex.width / dpr, tex.height / dpr);

      const digitPx = Math.max(15, Math.round(k.h * 0.48));
      const subPx = Math.max(9, Math.round(k.h * 0.21));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.font = `750 ${digitPx}px system-ui, sans-serif`;
      ctx.fillStyle = isHinted ? '#683805' : isHighlighted ? '#f3ffdf' : isDone ? '#98a69b' : '#22362c';
      ctx.fillText(String(k.digit), k.x + k.w / 2, k.y + k.h * (isDone ? 0.5 : 0.42));

      if (!isDone) {
        ctx.font = `650 ${subPx}px system-ui, sans-serif`;
        ctx.fillStyle = isHinted ? '#854b0b' : isHighlighted ? '#cbe8b0' : '#65776b';
        ctx.fillText(String(rem), k.x + k.w / 2, k.y + k.h * 0.78);
      } else {
        // Subtle checkmark when all 9 instances of this digit are solved
        ctx.strokeStyle = '#6d9b7b';
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const cx = k.x + k.w - 10, cy = k.y + 10;
        ctx.beginPath();
        ctx.moveTo(cx - 3.5, cy);
        ctx.lineTo(cx - 1, cy + 2.6);
        ctx.lineTo(cx + 3.8, cy - 2.6);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function hitTestLocal(lx, ly) {
    if (lx < 0 || ly < 0 || lx > viewW || ly > viewH) return null;
    if (lx >= boardX && lx < boardX + boardSize && ly >= boardY && ly < boardY + boardSize) {
      const c = clamp(Math.floor((lx - boardX) / cellSize), 0, 8);
      const r = clamp(Math.floor((ly - boardY) / cellSize), 0, 8);
      return {type: 'cell', cell: r * 9 + c};
    }
    // Slight hit-padding (+3px) around keypad buttons without overlapping neighbors
    for (let i = 0; i < keyRects.length; i++) {
      const k = keyRects[i];
      if (lx >= k.x - 2 && lx <= k.x + k.w + 2 && ly >= k.y - 2 && ly <= k.y + k.h + 2) {
        return {type: 'key', digit: k.digit};
      }
    }
    return null;
  }

  function onPointerDown(event) {
    if (!canInteract() || event.button !== 0 || activePointer !== null) return;
    areaRect = area.getBoundingClientRect();
    activePointer = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY
    };
    canvas.setPointerCapture?.(event.pointerId);
  }

  function onPointerUp(event) {
    if (!activePointer || event.pointerId !== activePointer.id) return;
    const start = activePointer;
    activePointer = null;
    if (canvas.hasPointerCapture?.(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
    if (!canInteract()) return;
    if (Math.hypot(event.clientX - start.startX, event.clientY - start.startY) > 18) return;

    const hit = hitTestLocal(event.clientX - areaRect.left, event.clientY - areaRect.top);
    if (!hit) return;
    if (hit.type === 'cell') onSelectCell(hit.cell);
    else if (hit.type === 'key') onDigit(hit.digit);
  }

  function onPointerCancel(event) {
    if (activePointer && event.pointerId === activePointer.id) {
      activePointer = null;
    }
  }

  function onKeyDown(event) {
    if (!canInteract() || document.querySelector('dialog[open]')) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    const {key} = event;
    if (key >= '1' && key <= '9') {
      event.preventDefault();
      onDigit(Number(key));
      return;
    }
    if (key === 'Backspace' || key === 'Delete' || key === '0') {
      event.preventDefault();
      onErase();
      return;
    }
    if (key === 'n' || key === 'N') {
      event.preventDefault();
      onToggleNotes();
      return;
    }
    if ((key === 'z' || key === 'Z') && (event.ctrlKey || event.metaKey || !event.altKey)) {
      event.preventDefault();
      onUndo();
      return;
    }
    const moves = {ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1]};
    if (moves[key]) {
      event.preventDefault();
      const [dr, dc] = moves[key];
      const base = selected ?? 40;
      const nr = (rowOf(base) + dr + 9) % 9;
      const nc = (colOf(base) + dc + 9) % 9;
      onSelectCell(nr * 9 + nc);
    }
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerCancel);
  canvas.addEventListener('lostpointercapture', onPointerCancel);
  window.addEventListener('keydown', onKeyDown);

  const observer = new ResizeObserver(() => {
    if (measure()) scheduleDraw();
  });
  observer.observe(area);

  // Expose deterministic inspection API for Playwright mobile tests
  canvas.inspect = () => {
    areaRect = area.getBoundingClientRect();
    const cells = Array.from({length: 81}, (_, i) => {
      const r = (i / 9) | 0, c = i % 9;
      return {
        cell: i,
        row: r,
        col: c,
        value: state?.values[i] ?? 0,
        given: Boolean(state?.givens[i]),
        wrong: state ? isCellWrong(state, i) : false,
        notes: state?.notes[i] ?? 0,
        selected: selected === i,
        suggested: hint?.cell === i,
        x: areaRect.left + boardX + c * cellSize,
        y: areaRect.top + boardY + r * cellSize,
        width: cellSize,
        height: cellSize
      };
    });
    const keys = keyRects.map(k => ({
      digit: k.digit,
      suggested: hint?.digit === k.digit,
      highlighted: highlightDigit === k.digit,
      x: areaRect.left + k.x,
      y: areaRect.top + k.y,
      width: k.w,
      height: k.h
    }));
    return {
      layout: layoutMode,
      noteMode,
      boardBounds: {
        x: areaRect.left + boardX,
        y: areaRect.top + boardY,
        width: boardSize,
        height: boardSize
      },
      cells,
      keys,
      animating: frame !== 0,
      hitTest(clientX, clientY) {
        return hitTestLocal(clientX - areaRect.left, clientY - areaRect.top);
      }
    };
  };

  return {
    reset(nextState) {
      stopLoop();
      pops.clear();
      waves.length = 0;
      hintPulse = null;
      activePointer = null;
      state = nextState;
      selected = null;
      highlightDigit = null;
      hint = null;
      measure();
      scheduleDraw();
    },
    sync(nextState, ui) {
      state = nextState;
      selected = ui.selected;
      highlightDigit = ui.highlightDigit;
      noteMode = ui.noteMode;
      const newHint = ui.hint;
      if (newHint && (!hint || hint.cell !== newHint.cell || hint.digit !== newHint.digit)) {
        hintPulse = reduced.matches ? null : {start: performance.now(), duration: 560};
      } else if (!newHint) {
        hintPulse = null;
      }
      hint = newHint;
      if (!viewW) measure();
      scheduleDraw();
    },
    animatePlacement(cell, correct, completedUnits = [], finished = false) {
      if (reduced.matches) return;
      const now = performance.now();
      pops.set(cell, {start: now, duration: correct ? 240 : 280, correct});
      const seen = new Set();
      for (const unit of completedUnits) {
        unit.cells.forEach((idx, step) => {
          if (seen.has(idx)) return;
          seen.add(idx);
          waves.push({cell: idx, start: now, delay: step * 24, duration: 340});
        });
      }
      if (finished) {
        // The last digit sends a second, golden ripple across the whole grid.
        for (let i = 0; i < 81; i++) {
          const d = Math.hypot(rowOf(i) - rowOf(cell), colOf(i) - colOf(cell));
          waves.push({cell: i, start: now, delay: 180 + d * 45, duration: 400, gold: true});
        }
      }
      scheduleDraw();
    },
    clearEffects() {
      pops.clear();
      waves.length = 0;
      hintPulse = null;
      scheduleDraw();
    },
    cancel() {
      activePointer = null;
      stopLoop();
    },
    dispose() {
      stopLoop();
      observer.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerCancel);
      canvas.removeEventListener('lostpointercapture', onPointerCancel);
      window.removeEventListener('keydown', onKeyDown);
      delete canvas.inspect;
    }
  };
}
