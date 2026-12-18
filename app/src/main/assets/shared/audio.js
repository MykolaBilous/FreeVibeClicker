const audioUrl = name => new URL('../audio/' + name, import.meta.url).href;

const BGM_TRACKS = ['bgm-1.mp3', 'bgm-2.mp3', 'bgm-3.mp3'];
const JINGLES = ['victory', 'loss'];

const BGM_LEVEL = 0.48;
const BGM_DUCK = 0.14;
const COMBO_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

export function createAudio(settings) {
  let ctx = null;
  let bgmGain = null;
  let jinglesLoaded = false;
  let unlocked = false;
  let background = false;
  let trackIndex = Math.floor(Math.random() * BGM_TRACKS.length);
  let bgmSource = null;
  let bgmBuffer = null;
  let bgmBufferIndex = -1;
  let bgmOffset = 0;
  let bgmStartedAt = 0;
  let bgmLoadingIndex = -1;
  let bgmStopTimer = 0;
  let duckTimer = 0;
  let ducked = false;
  let jingleSource = null;
  let lastShiftAt = 0;
  const buffers = new Map();
  const pendingLoads = new Map();

  function ensureContext() {
    if (typeof window === 'undefined' || !window.AudioContext) return null;
    try {
      if (!ctx) {
        ctx = new AudioContext();
        bgmGain = ctx.createGain();
        bgmGain.gain.setValueAtTime(0, ctx.currentTime);
        bgmGain.connect(ctx.destination);
        ctx.addEventListener?.('statechange', () => {
          if (ctx?.state === 'running') syncMusic();
        });
      }
      if (ctx.state === 'suspended' && !background) {
        void ctx.resume().then(() => syncMusic()).catch(() => {});
      }
      if (!jinglesLoaded) {
        jinglesLoaded = true;
        for (const name of JINGLES) void loadBuffer(name, name + '.mp3');
      }
      return ctx;
    } catch {
      return null;
    }
  }

  function loadBuffer(key, filename) {
    if (buffers.has(key)) return Promise.resolve(buffers.get(key));
    if (pendingLoads.has(key)) return pendingLoads.get(key);
    const activeCtx = ctx;
    if (!activeCtx || typeof fetch !== 'function') return Promise.resolve(null);
    const task = fetch(audioUrl(filename))
      .then(res => (res.ok ? res.arrayBuffer() : null))
      .then(data => (data ? activeCtx.decodeAudioData(data) : null))
      .then(buf => {
        if (buf) buffers.set(key, buf);
        return buf;
      })
      .catch(() => null)
      .finally(() => pendingLoads.delete(key));
    pendingLoads.set(key, task);
    return task;
  }

  function rampBgmGain(target, durationSec) {
    if (!ctx || !bgmGain) return;
    const now = ctx.currentTime;
    const clamped = Math.max(0, Math.min(1, target));
    try {
      bgmGain.gain.cancelScheduledValues(now);
      bgmGain.gain.setValueAtTime(bgmGain.gain.value, now);
      if (durationSec <= 0.005) bgmGain.gain.setValueAtTime(clamped, now);
      else bgmGain.gain.linearRampToValueAtTime(clamped, now + durationSec);
    } catch { /* Ignore audio scheduling errors. */ }
  }

  function stopBgmSource(immediate = false) {
    clearTimeout(bgmStopTimer);
    if (!bgmSource) return;
    const src = bgmSource;
    bgmSource = null;
    src.onended = null;
    if (ctx && bgmBuffer) {
      const elapsed = Math.max(0, ctx.currentTime - bgmStartedAt);
      bgmOffset = (bgmOffset + elapsed) % Math.max(0.1, bgmBuffer.duration);
    }
    if (immediate || !ctx) {
      rampBgmGain(0, 0);
      try { src.stop(); } catch { /* Already stopped. */ }
    } else {
      rampBgmGain(0, 0.22);
      bgmStopTimer = setTimeout(() => {
        try { src.stop(); } catch { /* Already stopped. */ }
      }, 240);
    }
  }

  function startBgmBuffer(buf, index) {
    if (!ctx || !bgmGain || !settings.music || background || ctx.state === 'closed') return;
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
    if (bgmSource && bgmBufferIndex === index) {
      rampBgmGain(ducked ? BGM_DUCK : BGM_LEVEL, 0.35);
      return;
    }
    stopBgmSource(true);
    bgmBuffer = buf;
    bgmBufferIndex = index;
    const offset = bgmOffset >= buf.duration - 0.5 ? 0 : bgmOffset;
    bgmOffset = offset;
    try {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(bgmGain);
      bgmSource = src;
      bgmStartedAt = ctx.currentTime;
      src.onended = () => {
        if (bgmSource !== src) return;
        bgmSource = null;
        bgmOffset = 0;
        if (!settings.music || background) return;
        trackIndex = (trackIndex + 1) % BGM_TRACKS.length;
        syncMusic();
      };
      const now = ctx.currentTime;
      bgmGain.gain.cancelScheduledValues(now);
      bgmGain.gain.setValueAtTime(0, now);
      bgmGain.gain.linearRampToValueAtTime(ducked ? BGM_DUCK : BGM_LEVEL, now + 0.65);
      src.start(0, offset);
    } catch {
      bgmSource = null;
    }
  }

  function syncMusic() {
    const shouldPlay = Boolean(settings.music) && !background && unlocked;
    if (!shouldPlay) {
      stopBgmSource(background);
      return;
    }
    const activeCtx = ensureContext();
    if (!activeCtx || activeCtx.state === 'closed') return;
    const index = trackIndex;
    if (bgmBuffer && bgmBufferIndex === index) {
      startBgmBuffer(bgmBuffer, index);
      return;
    }
    if (bgmLoadingIndex === index) return;
    bgmLoadingIndex = index;
    const filename = BGM_TRACKS[index];
    fetch(audioUrl(filename))
      .then(res => (res.ok ? res.arrayBuffer() : null))
      .then(data => (data && ctx ? ctx.decodeAudioData(data) : null))
      .then(buf => {
        if (bgmLoadingIndex === index) bgmLoadingIndex = -1;
        if (!buf || index !== trackIndex) return;
        bgmOffset = 0;
        startBgmBuffer(buf, index);
      })
      .catch(() => {
        if (bgmLoadingIndex === index) bgmLoadingIndex = -1;
      });
  }

  function duckBgm(ms) {
    clearTimeout(duckTimer);
    ducked = true;
    if (bgmSource) rampBgmGain(BGM_DUCK, 0.16);
    duckTimer = setTimeout(() => {
      ducked = false;
      if (settings.music && !background && bgmSource) rampBgmGain(BGM_LEVEL, 0.7);
    }, ms);
  }

  function unlock() {
    unlocked = true;
    ensureContext();
    syncMusic();
  }

  if (typeof window !== 'undefined') {
    const onGesture = () => unlock();
    for (const type of ['pointerdown', 'touchend', 'click', 'keydown']) {
      window.addEventListener(type, onGesture, { passive: true, capture: true });
    }
  }

  function canPlaySfx() {
    return Boolean(settings.sound) && !background;
  }

  function jitter(amount) {
    return 1 + (Math.random() * 2 - 1) * amount;
  }

  // Soft rounded sine voice: smooth cosine-like attack, warm exponential tail, zero clicks.
  function voice(activeCtx, { freq, endFreq, delay = 0, attack = 0.006, decay = 0.12, gain = 0.06 }) {
    const at = activeCtx.currentTime + delay;
    const osc = activeCtx.createOscillator();
    const vol = activeCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, at);
    if (endFreq != null && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, at + decay);
    }
    vol.gain.setValueAtTime(0.0001, at);
    vol.gain.linearRampToValueAtTime(gain, at + attack);
    vol.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
    osc.connect(vol).connect(activeCtx.destination);
    osc.start(at);
    osc.stop(at + attack + decay + 0.02);
  }

  function stopJingles() {
    clearTimeout(duckTimer);
    if (jingleSource) {
      try { jingleSource.stop(); } catch { /* Already stopped. */ }
      jingleSource = null;
    }
    if (ducked) {
      ducked = false;
      if (settings.music && !background && bgmSource) rampBgmGain(BGM_LEVEL, 0.45);
    }
  }

  function playJingle(name, gain, duckMs) {
    if (!canPlaySfx()) return;
    stopJingles();
    duckBgm(duckMs);
    const activeCtx = ensureContext();
    if (!activeCtx) return;
    const playBuf = buf => {
      if (!buf || !canPlaySfx()) return;
      try {
        const src = activeCtx.createBufferSource();
        const vol = activeCtx.createGain();
        src.buffer = buf;
        vol.gain.value = gain;
        src.connect(vol).connect(activeCtx.destination);
        jingleSource = src;
        src.onended = () => { if (jingleSource === src) jingleSource = null; };
        src.start();
      } catch {
        jingleSource = null;
      }
    };
    const cached = buffers.get(name);
    if (cached) playBuf(cached);
    else void loadBuffer(name, name + '.mp3').then(playBuf);
  }

  return {
    unlock,
    syncSettings() {
      syncMusic();
      if (!settings.sound) stopJingles();
    },
    setBackground(value) {
      background = Boolean(value);
      if (background) {
        stopJingles();
        stopBgmSource(true);
        if (ctx?.state === 'running') void ctx.suspend().catch(() => {});
      } else {
        if (ctx?.state === 'suspended' && unlocked) {
          void ctx.resume().then(() => syncMusic()).catch(() => {});
        } else {
          syncMusic();
        }
      }
    },
    // Soft hollow wooden shelf "tok" (cozy cushioned marimba-wood placement).
    place() {
      if (!canPlaySfx()) return;
      const activeCtx = ensureContext();
      if (!activeCtx) return;
      try {
        const p = jitter(0.045);
        voice(activeCtx, { freq: 215 * p, endFreq: 132 * p, attack: 0.004, decay: 0.095, gain: 0.14 });
        voice(activeCtx, { freq: 430 * p, endFreq: 310 * p, attack: 0.003, decay: 0.055, gain: 0.052 });
        voice(activeCtx, { freq: 680 * p, endFreq: 520 * p, attack: 0.002, decay: 0.028, gain: 0.016 });
      } catch { /* Audio is optional. */ }
    },
    // Soft tiny upward wooden-bubble "pip" when picking up / selecting an item.
    pick() {
      if (!canPlaySfx()) return;
      const activeCtx = ensureContext();
      if (!activeCtx) return;
      try {
        const p = jitter(0.04);
        voice(activeCtx, { freq: 360 * p, endFreq: 520 * p, attack: 0.005, decay: 0.065, gain: 0.065 });
        voice(activeCtx, { freq: 720 * p, endFreq: 960 * p, attack: 0.004, decay: 0.04, gain: 0.016 });
      } catch { /* Audio is optional. */ }
    },
    // Soft cushioned wooden settle when back row reveals or shelves drop.
    shift() {
      if (!canPlaySfx()) return;
      const now = performance.now();
      if (now - lastShiftAt < 140) return;
      lastShiftAt = now;
      const activeCtx = ensureContext();
      if (!activeCtx) return;
      try {
        const p = jitter(0.03);
        voice(activeCtx, { freq: 185 * p, endFreq: 130 * p, attack: 0.01, decay: 0.095, gain: 0.068 });
        voice(activeCtx, { freq: 235 * p, endFreq: 165 * p, delay: 0.06, attack: 0.008, decay: 0.105, gain: 0.062 });
      } catch { /* Audio is optional. */ }
    },
    // Delicate soft bell tick when golden lock counter decreases.
    lockTick() {
      if (!canPlaySfx()) return;
      const activeCtx = ensureContext();
      if (!activeCtx) return;
      try {
        const p = jitter(0.03);
        voice(activeCtx, { freq: 620 * p, endFreq: 560 * p, attack: 0.004, decay: 0.085, gain: 0.062 });
        voice(activeCtx, { freq: 1240 * p, endFreq: 1180 * p, attack: 0.003, decay: 0.055, gain: 0.018 });
      } catch { /* Audio is optional. */ }
    },
    // Warm sparkling celesta arpeggio when a locked shelf opens.
    lockOpen() {
      if (!canPlaySfx()) return;
      const activeCtx = ensureContext();
      if (!activeCtx) return;
      try {
        [587.33, 783.99, 987.77, 1174.66].forEach((freq, i) => {
          voice(activeCtx, { freq, delay: i * 0.055, attack: 0.007, decay: 0.24, gain: 0.055 });
        });
      } catch { /* Audio is optional. */ }
    },
    // Soft cushioned muted bump when an arrow is blocked.
    arrowBump() {
      if (!canPlaySfx()) return;
      const activeCtx = ensureContext();
      if (!activeCtx) return;
      try {
        const p = jitter(0.04);
        voice(activeCtx, { freq: 165 * p, endFreq: 95 * p, attack: 0.005, decay: 0.085, gain: 0.12 });
        voice(activeCtx, { freq: 250 * p, endFreq: 175 * p, attack: 0.004, decay: 0.048, gain: 0.032 });
      } catch { /* Audio is optional. */ }
    },
    // Smooth, soft rising game glide-pop when an arrow slides free (no harsh noise).
    arrowRelease(goal = false) {
      if (!canPlaySfx()) return;
      const activeCtx = ensureContext();
      if (!activeCtx) return;
      try {
        const p = jitter(0.03);
        if (goal) {
          [523.25, 659.25, 783.99].forEach((freq, i) => {
            voice(activeCtx, { freq, delay: i * 0.05, attack: 0.007, decay: 0.24, gain: 0.068 });
          });
        } else {
          voice(activeCtx, { freq: 330 * p, endFreq: 560 * p, attack: 0.008, decay: 0.11, gain: 0.085 });
          voice(activeCtx, { freq: 660 * p, endFreq: 990 * p, delay: 0.012, attack: 0.008, decay: 0.085, gain: 0.025 });
        }
      } catch { /* Audio is optional. */ }
    },
    // Warm cozy marimba/celesta chord that climbs a pentatonic scale with combo.
    match(combo = 1) {
      if (!canPlaySfx()) return;
      const activeCtx = ensureContext();
      if (!activeCtx) return;
      try {
        const step = Math.max(0, Math.min(COMBO_SCALE.length - 1, combo - 1));
        const root = COMBO_SCALE[step];
        [root, root * 1.25, root * 1.5].forEach((freq, i) => {
          voice(activeCtx, { freq, delay: i * 0.055, attack: 0.008, decay: 0.26, gain: 0.072 - i * 0.008 });
          voice(activeCtx, { freq: freq * 2, delay: i * 0.055, attack: 0.006, decay: 0.14, gain: 0.015 });
        });
      } catch { /* Audio is optional. */ }
    },
    // Bright gentle 3-note chime for +5s combo bonus.
    timeBonus() {
      if (!canPlaySfx()) return;
      const activeCtx = ensureContext();
      if (!activeCtx) return;
      try {
        [783.99, 987.77, 1174.66].forEach((freq, i) => {
          voice(activeCtx, { freq, delay: i * 0.07, attack: 0.007, decay: 0.25, gain: 0.058 });
        });
      } catch { /* Audio is optional. */ }
    },
    // Subtle soft wooden clock tick during final 10 seconds.
    timerTick(seconds = 10) {
      if (!canPlaySfx()) return;
      const activeCtx = ensureContext();
      if (!activeCtx) return;
      try {
        const urgent = seconds <= 3;
        voice(activeCtx, {
          freq: urgent ? 880 : 720,
          endFreq: urgent ? 660 : 540,
          attack: 0.004,
          decay: 0.045,
          gain: urgent ? 0.042 : 0.028
        });
      } catch { /* Audio is optional. */ }
    },
    // Soft two-note downward pluck for undo.
    undo() {
      if (!canPlaySfx()) return;
      const activeCtx = ensureContext();
      if (!activeCtx) return;
      try {
        voice(activeCtx, { freq: 493.88, endFreq: 440, attack: 0.006, decay: 0.085, gain: 0.052 });
        voice(activeCtx, { freq: 392.0, endFreq: 349.23, delay: 0.055, attack: 0.006, decay: 0.11, gain: 0.046 });
      } catch { /* Audio is optional. */ }
    },
    // Soft airy shimmer for hint.
    hint() {
      if (!canPlaySfx()) return;
      const activeCtx = ensureContext();
      if (!activeCtx) return;
      try {
        voice(activeCtx, { freq: 659.25, attack: 0.01, decay: 0.2, gain: 0.045 });
        voice(activeCtx, { freq: 987.77, delay: 0.065, attack: 0.01, decay: 0.26, gain: 0.042 });
      } catch { /* Audio is optional. */ }
    },
    victory() {
      playJingle('victory', 0.85, 3600);
    },
    loss() {
      playJingle('loss', 0.8, 4300);
    },
    stopJingles
  };
}
