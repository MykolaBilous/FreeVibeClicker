const audioUrl = name => new URL('../audio/' + name, import.meta.url).href;

const BGM_TRACKS = ['bgm-1.mp3', 'bgm-2.mp3', 'bgm-3.mp3'];
const SAMPLES = [
  'shelf-place', 'shelf-pick', 'shelf-shift',
  'lock-tick', 'lock-open', 'arrow-bump',
  'victory', 'loss'
];

const BGM_LEVEL = 0.24;
const BGM_DUCK = 0.07;
const COMBO_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

export function createAudio(settings) {
  let ctx = null;
  let noiseBuffer = null;
  let preloaded = false;
  let unlocked = false;
  let background = false;
  let bgmEl = null;
  let trackIndex = Math.floor(Math.random() * BGM_TRACKS.length);
  let fadeRaf = 0;
  let duckTimer = 0;
  let ducked = false;
  let jingleSource = null;
  let jingleEl = null;
  let lastShiftAt = 0;
  const buffers = new Map();
  const pendingLoads = new Map();

  function ensureContext() {
    if (typeof window === 'undefined' || !window.AudioContext) return null;
    try {
      ctx ??= new AudioContext();
      if (ctx.state === 'suspended' && !background) void ctx.resume().catch(() => {});
      if (!preloaded) {
        preloaded = true;
        for (const name of SAMPLES) void loadSample(name);
      }
      return ctx;
    } catch {
      return null;
    }
  }

  function loadSample(name) {
    if (buffers.has(name)) return Promise.resolve(buffers.get(name));
    if (pendingLoads.has(name)) return pendingLoads.get(name);
    const activeCtx = ctx;
    if (!activeCtx || typeof fetch !== 'function') return Promise.resolve(null);
    const task = fetch(audioUrl(name + '.mp3'))
      .then(res => (res.ok ? res.arrayBuffer() : null))
      .then(data => (data ? activeCtx.decodeAudioData(data) : null))
      .then(buf => {
        if (buf) buffers.set(name, buf);
        return buf;
      })
      .catch(() => null)
      .finally(() => pendingLoads.delete(name));
    pendingLoads.set(name, task);
    return task;
  }

  function getNoise(activeCtx) {
    if (noiseBuffer) return noiseBuffer;
    const len = Math.floor(activeCtx.sampleRate * 0.25);
    const buf = activeCtx.createBuffer(1, len, activeCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    noiseBuffer = buf;
    return buf;
  }

  function stopFade() {
    if (fadeRaf) {
      cancelAnimationFrame(fadeRaf);
      fadeRaf = 0;
    }
  }

  function fadeBgmTo(target, durationMs = 420, pauseAtZero = false) {
    if (!bgmEl) return;
    stopFade();
    const startVol = bgmEl.volume;
    const clampedTarget = Math.max(0, Math.min(1, target));
    if (Math.abs(startVol - clampedTarget) < 0.005 || durationMs <= 0) {
      bgmEl.volume = clampedTarget;
      if (pauseAtZero && clampedTarget === 0) bgmEl.pause();
      return;
    }
    const startAt = performance.now();
    function step(now) {
      if (!bgmEl) { fadeRaf = 0; return; }
      const p = Math.min(1, (now - startAt) / durationMs);
      bgmEl.volume = Math.max(0, Math.min(1, startVol + (clampedTarget - startVol) * p));
      if (p < 1) {
        fadeRaf = requestAnimationFrame(step);
      } else {
        fadeRaf = 0;
        if (pauseAtZero && clampedTarget === 0) bgmEl.pause();
      }
    }
    fadeRaf = requestAnimationFrame(step);
  }

  function ensureBgmElement() {
    if (bgmEl || typeof Audio === 'undefined') return bgmEl;
    bgmEl = new Audio();
    bgmEl.preload = 'auto';
    bgmEl.volume = 0;
    bgmEl.src = audioUrl(BGM_TRACKS[trackIndex]);
    bgmEl.addEventListener('ended', () => {
      if (!settings.music || background) return;
      trackIndex = (trackIndex + 1) % BGM_TRACKS.length;
      bgmEl.src = audioUrl(BGM_TRACKS[trackIndex]);
      bgmEl.volume = ducked ? BGM_DUCK : BGM_LEVEL;
      void bgmEl.play().catch(() => {});
    });
    return bgmEl;
  }

  function syncMusic() {
    const shouldPlay = Boolean(settings.music) && !background && unlocked;
    if (!shouldPlay) {
      if (bgmEl && !bgmEl.paused) {
        if (background) {
          stopFade();
          bgmEl.pause();
          bgmEl.volume = 0;
        } else {
          fadeBgmTo(0, 260, true);
        }
      }
      return;
    }
    const el = ensureBgmElement();
    if (!el) return;
    const target = ducked ? BGM_DUCK : BGM_LEVEL;
    if (el.paused) {
      el.volume = 0;
      const playAttempt = el.play();
      if (playAttempt && typeof playAttempt.then === 'function') {
        playAttempt.then(() => {
          if (settings.music && !background) fadeBgmTo(ducked ? BGM_DUCK : BGM_LEVEL, 650);
          else el.pause();
        }).catch(() => {});
      }
    } else {
      fadeBgmTo(target, 350);
    }
  }

  function duckBgm(ms) {
    clearTimeout(duckTimer);
    ducked = true;
    if (bgmEl && !bgmEl.paused) fadeBgmTo(BGM_DUCK, 180);
    duckTimer = setTimeout(() => {
      ducked = false;
      if (settings.music && !background && bgmEl && !bgmEl.paused) {
        fadeBgmTo(BGM_LEVEL, 700);
      }
    }, ms);
  }

  function unlock() {
    if (!unlocked) {
      unlocked = true;
      ensureContext();
      syncMusic();
    } else if (ctx?.state === 'suspended' && !background) {
      void ctx.resume().catch(() => {});
    }
  }

  if (typeof window !== 'undefined') {
    const onGesture = () => unlock();
    window.addEventListener('pointerdown', onGesture, { passive: true });
    window.addEventListener('keydown', onGesture, { passive: true });
  }

  function canPlaySfx() {
    return Boolean(settings.sound) && !background;
  }

  function playSample(name, { gain = 0.7, rate = 1, jitter = 0 } = {}) {
    if (!canPlaySfx()) return false;
    const activeCtx = ensureContext();
    if (!activeCtx) return false;
    const buf = buffers.get(name);
    if (!buf) {
      void loadSample(name);
      return false;
    }
    try {
      const src = activeCtx.createBufferSource();
      const vol = activeCtx.createGain();
      src.buffer = buf;
      src.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * jitter);
      vol.gain.value = gain;
      src.connect(vol).connect(activeCtx.destination);
      src.start();
      return true;
    } catch {
      return false;
    }
  }

  function tone(activeCtx, { freq, endFreq, type = 'sine', delay = 0, attack = 0.008, decay = 0.2, gain = 0.06 }) {
    const at = activeCtx.currentTime + delay;
    const osc = activeCtx.createOscillator();
    const vol = activeCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    if (endFreq != null) osc.frequency.exponentialRampToValueAtTime(endFreq, at + decay);
    vol.gain.setValueAtTime(0.0001, at);
    vol.gain.linearRampToValueAtTime(gain, at + attack);
    vol.gain.exponentialRampToValueAtTime(0.0001, at + decay);
    osc.connect(vol).connect(activeCtx.destination);
    osc.start(at);
    osc.stop(at + decay + 0.02);
  }

  function stopJingles() {
    clearTimeout(duckTimer);
    if (jingleSource) {
      try { jingleSource.stop(); } catch { /* Already stopped. */ }
      jingleSource = null;
    }
    if (jingleEl) {
      try { jingleEl.pause(); jingleEl.currentTime = 0; } catch { /* Ignore. */ }
      jingleEl = null;
    }
    if (ducked) {
      ducked = false;
      if (settings.music && !background && bgmEl && !bgmEl.paused) fadeBgmTo(BGM_LEVEL, 450);
    }
  }

  function playJingle(name, gain, duckMs) {
    if (!canPlaySfx()) return;
    stopJingles();
    duckBgm(duckMs);
    const activeCtx = ensureContext();
    const buf = activeCtx && buffers.get(name);
    if (buf) {
      try {
        const src = activeCtx.createBufferSource();
        const vol = activeCtx.createGain();
        src.buffer = buf;
        vol.gain.value = gain;
        src.connect(vol).connect(activeCtx.destination);
        jingleSource = src;
        src.onended = () => { if (jingleSource === src) jingleSource = null; };
        src.start();
        return;
      } catch {
        jingleSource = null;
      }
    }
    if (typeof Audio !== 'undefined') {
      try {
        const el = new Audio(audioUrl(name + '.mp3'));
        el.volume = Math.min(1, gain);
        jingleEl = el;
        el.onended = () => { if (jingleEl === el) jingleEl = null; };
        void el.play().catch(() => {});
      } catch { /* Audio is optional. */ }
    }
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
        syncMusic();
        if (ctx?.state === 'running') void ctx.suspend().catch(() => {});
      } else {
        if (ctx?.state === 'suspended' && unlocked) void ctx.resume().catch(() => {});
        syncMusic();
      }
    },
    place() {
      if (!playSample('shelf-place', { gain: 0.78, jitter: 0.045 })) {
        const activeCtx = canPlaySfx() && ensureContext();
        if (activeCtx) tone(activeCtx, { freq: 195, endFreq: 105, type: 'triangle', decay: 0.085, gain: 0.08 });
      }
    },
    pick() {
      playSample('shelf-pick', { gain: 0.36, jitter: 0.05 });
    },
    shift() {
      const now = performance.now();
      if (now - lastShiftAt < 140) return;
      lastShiftAt = now;
      playSample('shelf-shift', { gain: 0.48, jitter: 0.03 });
    },
    lockTick() {
      playSample('lock-tick', { gain: 0.52, jitter: 0.04 });
    },
    lockOpen() {
      playSample('lock-open', { gain: 0.62 });
      const activeCtx = canPlaySfx() && ensureContext();
      if (!activeCtx) return;
      tone(activeCtx, { freq: 783.99, type: 'triangle', delay: 0.05, decay: 0.24, gain: 0.045 });
      tone(activeCtx, { freq: 1174.66, type: 'sine', delay: 0.11, decay: 0.32, gain: 0.05 });
    },
    arrowBump() {
      if (!playSample('arrow-bump', { gain: 0.68, jitter: 0.04 })) {
        const activeCtx = canPlaySfx() && ensureContext();
        if (activeCtx) tone(activeCtx, { freq: 150, endFreq: 85, type: 'triangle', decay: 0.09, gain: 0.08 });
      }
    },
    arrowRelease(goal = false) {
      if (!canPlaySfx()) return;
      const activeCtx = ensureContext();
      if (!activeCtx) return;
      try {
        const now = activeCtx.currentTime;
        const noise = activeCtx.createBufferSource();
        noise.buffer = getNoise(activeCtx);
        const filter = activeCtx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = 2.2;
        filter.frequency.setValueAtTime(goal ? 900 : 750, now);
        filter.frequency.exponentialRampToValueAtTime(goal ? 2600 : 1900, now + 0.12);
        const nGain = activeCtx.createGain();
        nGain.gain.setValueAtTime(0.0001, now);
        nGain.gain.linearRampToValueAtTime(goal ? 0.09 : 0.065, now + 0.015);
        nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
        noise.connect(filter).connect(nGain).connect(activeCtx.destination);
        noise.start(now);
        noise.stop(now + 0.15);

        playSample('shelf-pick', { gain: 0.28, rate: goal ? 1.15 : 1.02, jitter: 0.03 });
        tone(activeCtx, { freq: goal ? 659.25 : 460, endFreq: goal ? 987.77 : 620, type: 'triangle', attack: 0.006, decay: 0.12, gain: 0.045 });
        if (goal) {
          tone(activeCtx, { freq: 1046.5, type: 'sine', delay: 0.06, decay: 0.28, gain: 0.055 });
          tone(activeCtx, { freq: 1318.51, type: 'sine', delay: 0.12, decay: 0.34, gain: 0.055 });
        }
      } catch { /* Audio is optional. */ }
    },
    match(combo = 1) {
      if (!canPlaySfx()) return;
      const activeCtx = ensureContext();
      if (!activeCtx) return;
      try {
        const step = Math.max(0, Math.min(COMBO_SCALE.length - 1, combo - 1));
        const root = COMBO_SCALE[step];
        tone(activeCtx, { freq: root, type: 'triangle', delay: 0, attack: 0.006, decay: 0.26, gain: 0.065 });
        tone(activeCtx, { freq: root * 1.25, type: 'sine', delay: 0.05, attack: 0.008, decay: 0.3, gain: 0.052 });
        tone(activeCtx, { freq: root * 1.5, type: 'sine', delay: 0.1, attack: 0.008, decay: 0.36, gain: 0.045 });
      } catch { /* Audio is optional. */ }
    },
    timeBonus() {
      if (!canPlaySfx()) return;
      const activeCtx = ensureContext();
      if (!activeCtx) return;
      try {
        tone(activeCtx, { freq: 783.99, type: 'triangle', delay: 0, decay: 0.2, gain: 0.055 });
        tone(activeCtx, { freq: 987.77, type: 'sine', delay: 0.075, decay: 0.24, gain: 0.055 });
        tone(activeCtx, { freq: 1174.66, type: 'sine', delay: 0.15, decay: 0.38, gain: 0.06 });
      } catch { /* Audio is optional. */ }
    },
    timerTick(seconds = 10) {
      if (!canPlaySfx()) return;
      const activeCtx = ensureContext();
      if (!activeCtx) return;
      try {
        const urgent = seconds <= 3;
        tone(activeCtx, { freq: urgent ? 1120 : 880, endFreq: urgent ? 760 : 620, type: 'triangle', attack: 0.002, decay: 0.045, gain: urgent ? 0.04 : 0.026 });
      } catch { /* Audio is optional. */ }
    },
    undo() {
      if (!canPlaySfx()) return;
      const activeCtx = ensureContext();
      if (!activeCtx) return;
      try {
        tone(activeCtx, { freq: 523.25, type: 'triangle', delay: 0, decay: 0.1, gain: 0.042 });
        tone(activeCtx, { freq: 392.0, type: 'sine', delay: 0.055, decay: 0.14, gain: 0.038 });
      } catch { /* Audio is optional. */ }
    },
    hint() {
      if (!canPlaySfx()) return;
      const activeCtx = ensureContext();
      if (!activeCtx) return;
      try {
        tone(activeCtx, { freq: 659.25, type: 'sine', delay: 0, decay: 0.2, gain: 0.04 });
        tone(activeCtx, { freq: 987.77, type: 'sine', delay: 0.065, decay: 0.28, gain: 0.042 });
      } catch { /* Audio is optional. */ }
    },
    victory() {
      playJingle('victory', 0.85, 3600);
    },
    loss() {
      playJingle('loss', 0.8, 2700);
    },
    stopJingles
  };
}
