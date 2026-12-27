import {defaultMusic, gameCues, gameMusic} from './game-sounds.js';

const audioUrl = name => new URL('../audio/' + name, import.meta.url).href;

const PRELOAD_SAMPLES = ['shelf-place', 'victory', 'loss'];

const BGM_LEVEL = 0.16;
const BGM_DUCK = 0.05;
const COMBO_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

const clamp01 = value => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(0, Math.min(1, n / 100)) : 1;
};

export function createAudio(settings) {
  let ctx = null;
  let bgmGain = null;
  let sfxGain = null;
  let sfxBus = null;
  let samplesLoaded = false;
  let unlocked = false;
  let background = false;
  let activeTracks = defaultMusic;
  let playlistToken = 0;
  let trackIndex = Math.floor(Math.random() * activeTracks.length);
  let bgmSource = null;
  let bgmBuffer = null;
  let bgmTrackName = '';
  let bgmOffset = 0;
  let bgmStartedAt = 0;
  let bgmLoadingName = '';
  let bgmStopTimer = 0;
  let duckTimer = 0;
  let ducked = false;
  let jingleSource = null;
  let jingleToken = 0;
  let lastShiftAt = 0;
  const buffers = new Map();
  const pendingLoads = new Map();
  const effects = new Map();
  let effectToken = 0;

  const musicScale = () => (settings.music ? clamp01(settings.musicVolume ?? 100) : 0);
  const sfxScale = () => (settings.sound ? clamp01(settings.soundVolume ?? 100) : 0);
  const targetBgmGain = () => (ducked ? BGM_DUCK : BGM_LEVEL) * musicScale();

  function syncSfxGain(durationSec = 0.04) {
    if (!ctx || !sfxGain) return;
    const now = ctx.currentTime;
    const target = sfxScale();
    try {
      sfxGain.gain.cancelScheduledValues(now);
      sfxGain.gain.setValueAtTime(sfxGain.gain.value, now);
      if (durationSec <= 0.005) sfxGain.gain.setValueAtTime(target, now);
      else sfxGain.gain.linearRampToValueAtTime(target, now + durationSec);
    } catch { /* Ignore audio scheduling errors. */ }
  }

  function ensureContext() {
    if (typeof window === 'undefined' || !window.AudioContext) return null;
    try {
      if (!ctx) {
        ctx = new AudioContext();
        bgmGain = ctx.createGain();
        bgmGain.gain.setValueAtTime(0, ctx.currentTime);
        bgmGain.connect(ctx.destination);

        sfxGain = ctx.createGain();
        sfxGain.gain.setValueAtTime(sfxScale(), ctx.currentTime);
        if (typeof ctx.createDynamicsCompressor === 'function') {
          const limiter = ctx.createDynamicsCompressor();
          limiter.threshold.setValueAtTime(-6, ctx.currentTime);
          limiter.knee.setValueAtTime(12, ctx.currentTime);
          limiter.ratio.setValueAtTime(4, ctx.currentTime);
          limiter.attack.setValueAtTime(0.003, ctx.currentTime);
          limiter.release.setValueAtTime(0.12, ctx.currentTime);
          sfxGain.connect(limiter).connect(ctx.destination);
        } else {
          sfxGain.connect(ctx.destination);
        }
        sfxBus = sfxGain;

        ctx.addEventListener?.('statechange', () => {
          if (ctx?.state === 'running') syncMusic();
        });
      }
      if (ctx.state === 'suspended' && !background) {
        void ctx.resume().then(() => syncMusic()).catch(() => {});
      }
      if (!samplesLoaded) {
        samplesLoaded = true;
        for (const name of PRELOAD_SAMPLES) void loadBuffer(name, name + '.mp3');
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

  function startBgmBuffer(buf, name, rampSec = 0.65) {
    if (!ctx || !bgmGain || musicScale() <= 0 || background || ctx.state === 'closed') return;
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
    if (bgmSource && bgmTrackName === name) {
      rampBgmGain(targetBgmGain(), rampSec);
      return;
    }
    stopBgmSource(true);
    bgmBuffer = buf;
    bgmTrackName = name;
    const offset = bgmOffset >= buf.duration - 0.5 ? 0 : bgmOffset;
    bgmOffset = offset;
    try {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(bgmGain);
      bgmSource = src;
      bgmStartedAt = ctx.currentTime;
      const token = playlistToken;
      src.onended = () => {
        if (bgmSource !== src || token !== playlistToken) return;
        bgmSource = null;
        bgmOffset = 0;
        if (musicScale() <= 0 || background) return;
        trackIndex = (trackIndex + 1) % activeTracks.length;
        syncMusic();
      };
      const now = ctx.currentTime;
      bgmGain.gain.cancelScheduledValues(now);
      bgmGain.gain.setValueAtTime(0, now);
      bgmGain.gain.linearRampToValueAtTime(targetBgmGain(), now + rampSec);
      src.start(0, offset);
    } catch {
      bgmSource = null;
    }
  }

  function syncMusic(live = false) {
    const shouldPlay = musicScale() > 0 && !background && unlocked;
    if (!shouldPlay) {
      stopBgmSource(background);
      return;
    }
    const activeCtx = ensureContext();
    if (!activeCtx || activeCtx.state === 'closed') return;
    const tracks = activeTracks;
    const index = trackIndex % tracks.length;
    const filename = tracks[index];
    if (bgmBuffer && bgmTrackName === filename) {
      startBgmBuffer(bgmBuffer, filename, live ? 0.06 : 0.35);
      return;
    }
    if (bgmLoadingName === filename) return;
    bgmLoadingName = filename;
    const token = playlistToken;
    fetch(audioUrl(filename))
      .then(res => (res.ok ? res.arrayBuffer() : null))
      .then(data => (data && ctx ? ctx.decodeAudioData(data) : null))
      .then(buf => {
        if (bgmLoadingName === filename) bgmLoadingName = '';
        if (!buf || token !== playlistToken || activeTracks[trackIndex % activeTracks.length] !== filename) return;
        bgmOffset = 0;
        startBgmBuffer(buf, filename);
      })
      .catch(() => {
        if (bgmLoadingName === filename) bgmLoadingName = '';
      });
  }

  function setGame(id = null) {
    const next = (id && gameMusic[id]) || defaultMusic;
    if (next === activeTracks) return;
    playlistToken++;
    stopBgmSource(true);
    activeTracks = next;
    bgmLoadingName = '';
    bgmBuffer = null;
    bgmTrackName = '';
    bgmOffset = 0;
    trackIndex = Math.floor(Math.random() * activeTracks.length);
    syncMusic();
  }

  function duckBgm(ms) {
    clearTimeout(duckTimer);
    ducked = true;
    if (bgmSource) rampBgmGain(targetBgmGain(), 0.16);
    duckTimer = setTimeout(() => {
      ducked = false;
      if (musicScale() > 0 && !background && bgmSource) rampBgmGain(targetBgmGain(), 0.7);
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
    return sfxScale() > 0 && !background;
  }

  function jitter(amount) {
    return 1 + (Math.random() * 2 - 1) * amount;
  }

  function playSample(name, { gain = 0.7, rate = 1, jitterAmount = 0, segment } = {}) {
    if (!canPlaySfx()) return false;
    const activeCtx = ensureContext();
    if (!activeCtx) return false;
    const buf = buffers.get(name);
    if (!buf) {
      void loadBuffer(name, name + '.mp3');
      return false;
    }
    try {
      const src = activeCtx.createBufferSource();
      const vol = activeCtx.createGain();
      src.buffer = buf;
      src.playbackRate.value = rate * jitter(jitterAmount);
      vol.gain.value = gain;
      src.connect(vol).connect(sfxBus ?? activeCtx.destination);
      if (segment) {
        src.onended = () => effects.delete(src);
        src.start(0, segment[0] / 1000, segment[1] / 1000);
        effects.set(src,vol);
      } else src.start();
      return true;
    } catch {
      return false;
    }
  }

  function stopEffects() {
    effectToken++;
    for (const [src,vol] of effects) {
      try {
        vol.gain.setTargetAtTime(0,ctx.currentTime,0.003);
        src.stop(ctx.currentTime + 0.015);
      } catch { /* Already stopped. */ }
    }
    effects.clear();
  }

  // One short audio sprite per game, decoded when its launch dialog opens.
  // Overrides are scoped to that session. Menus and other games keep their sounds.
  function forGame(id) {
    const bank = gameCues[id];
    if (!bank) return api;
    const key = 'sfx-' + id;
    const load = () => loadBuffer(key,key + '.ogg');
    if (canPlaySfx() && ensureContext()) void load();
    const local = {...api};
    let dealing = false;
    for (const [cue,segment] of Object.entries(bank)) {
      const result = cue==='victory' || cue==='loss';
      const limit = ['shot','volley','hit','xp'].includes(cue) ? 4 : 6;
      const play = () => {
        if (!result && effects.size>=limit) return false;
        const played = playSample(key,{segment,gain:0.84,jitterAmount:result ? 0 : 0.035});
        if (played && result) duckBgm(segment[1]);
        return played;
      };
      let last = -Infinity;
      local[cue] = () => {
        if (!canPlaySfx()) return false;
        const now = performance.now();
        if (!result && now-last<50) return false;
        last = now;
        // A first touch skips the deal animation. Undo also replaces any
        // remaining sounds of the cancelled move, including a long pour.
        if (dealing || cue==='undo' || result) stopEffects();
        dealing = cue==='deal';
        if (buffers.has(key)) return play();
        if (!ensureContext()) return false;
        const token = effectToken;
        // Never replay queued impacts after a slow load, pause or game change.
        void load().then(buf => {
          if (buf && token===effectToken && last===now && (result || performance.now()-now<360)) play();
        });
        return false;
      };
    }
    return local;
  }

  // Soft rounded sine voice using natural exponential decay (tau) routed through sfxBus.
  function voice(activeCtx, { freq, endFreq, delay = 0, attack = 0.005, tau = 0.04, glide, gain = 0.3 }) {
    const at = activeCtx.currentTime + delay;
    const osc = activeCtx.createOscillator();
    const vol = activeCtx.createGain();
    const glideDur = glide ?? tau * 3.2;
    const stopAt = at + attack + tau * 6.5;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, at);
    if (endFreq != null && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, at + glideDur);
    }
    vol.gain.setValueAtTime(0.0001, at);
    vol.gain.linearRampToValueAtTime(gain, at + attack);
    vol.gain.setTargetAtTime(0.0001, at + attack, tau);
    osc.connect(vol).connect(sfxBus ?? activeCtx.destination);
    osc.start(at);
    osc.stop(stopAt);
  }

  function stopJingles() {
    stopEffects();
    jingleToken++;
    clearTimeout(duckTimer);
    if (jingleSource) {
      try { jingleSource.stop(); } catch { /* Already stopped. */ }
      jingleSource = null;
    }
    if (ducked) {
      ducked = false;
      if (musicScale() > 0 && !background && bgmSource) rampBgmGain(targetBgmGain(), 0.45);
    }
  }

  function playJingle(name, gain, duckMs) {
    if (!canPlaySfx()) return;
    stopJingles();
    const token = jingleToken;
    duckBgm(duckMs);
    const activeCtx = ensureContext();
    if (!activeCtx) return;
    const playBuf = buf => {
      if (!buf || token !== jingleToken || !canPlaySfx()) return;
      try {
        const src = activeCtx.createBufferSource();
        const vol = activeCtx.createGain();
        src.buffer = buf;
        vol.gain.value = gain;
        src.connect(vol).connect(sfxBus ?? activeCtx.destination);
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

  const api = {
    unlock, forGame, setGame, stopEffects,
    // Game-specific procedural samples share the volume, limiter and lifecycle of other SFX.
    generated(key, render, gain = 0.6, rate = 1) {
      if (!canPlaySfx()) return false;
      const active = ensureContext();
      if (!active || active.state !== 'running') return false;
      const name = 'generated/' + key;
      try {
        if (!buffers.has(name)) {
          const samples = render(24000);
          const buffer = active.createBuffer(1, samples.length, 24000);
          buffer.getChannelData(0).set(samples);
          buffers.set(name, buffer);
        }
        return playSample(name, {gain, rate});
      } catch { return false; }
    },
    syncSettings(live = false) {
      syncSfxGain(live ? 0.03 : 0.06);
      syncMusic(live);
      if (sfxScale() <= 0) stopJingles();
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
    // Muffled, unmistakable wooden shelf placement thud (heavily low-passed real wood < 720 Hz).
    place() {
      if (!canPlaySfx()) return;
      if (playSample('shelf-place', { gain: 0.82, jitterAmount: 0.045 })) return;
      const activeCtx = ensureContext();
      if (!activeCtx) return;
      try {
        const p = jitter(0.04);
        voice(activeCtx, { freq: 185 * p, endFreq: 175 * p, attack: 0.003, tau: 0.022, gain: 0.48 });
        voice(activeCtx, { freq: 315 * p, endFreq: 300 * p, attack: 0.003, tau: 0.014, gain: 0.22 });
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
        voice(activeCtx, { freq: 270 * p, endFreq: 190 * p, attack: 0.008, tau: 0.036, glide: 0.12, gain: 0.34 });
        voice(activeCtx, { freq: 340 * p, endFreq: 240 * p, delay: 0.06, attack: 0.007, tau: 0.038, glide: 0.12, gain: 0.30 });
      } catch { /* Audio is optional. */ }
    },
    // Delicate soft bell tick when golden lock counter decreases.
    lockTick() {
      if (!canPlaySfx()) return;
      const activeCtx = ensureContext();
      if (!activeCtx) return;
      try {
        const p = jitter(0.03);
        voice(activeCtx, { freq: 680 * p, endFreq: 600 * p, attack: 0.004, tau: 0.032, glide: 0.1, gain: 0.34 });
        voice(activeCtx, { freq: 1360 * p, endFreq: 1240 * p, attack: 0.003, tau: 0.02, glide: 0.08, gain: 0.10 });
      } catch { /* Audio is optional. */ }
    },
    // Warm sparkling celesta arpeggio when a locked shelf opens.
    lockOpen() {
      if (!canPlaySfx()) return;
      const activeCtx = ensureContext();
      if (!activeCtx) return;
      try {
        [587.33, 783.99, 987.77, 1174.66].forEach((freq, i) => {
          voice(activeCtx, { freq, delay: i * 0.055, attack: 0.006, tau: 0.075, gain: 0.32 });
        });
      } catch { /* Audio is optional. */ }
    },
    // Soft cushioned muted wooden bump when an arrow is blocked.
    arrowBump() {
      if (!canPlaySfx()) return;
      const activeCtx = ensureContext();
      if (!activeCtx) return;
      try {
        const p = jitter(0.04);
        voice(activeCtx, { freq: 245 * p, endFreq: 150 * p, attack: 0.004, tau: 0.03, glide: 0.11, gain: 0.52 });
        voice(activeCtx, { freq: 370 * p, endFreq: 255 * p, attack: 0.003, tau: 0.018, glide: 0.08, gain: 0.18 });
      } catch { /* Audio is optional. */ }
    },
    // Silky, pillow-soft upward glide when a normal arrow slides free; bright 3-note chime for red goal arrow.
    arrowRelease(goal = false) {
      if (!canPlaySfx()) return;
      const activeCtx = ensureContext();
      if (!activeCtx) return;
      try {
        const p = jitter(0.03);
        if (goal) {
          [523.25, 659.25, 783.99].forEach((freq, i) => {
            voice(activeCtx, { freq, delay: i * 0.05, attack: 0.007, tau: 0.08, gain: 0.36 });
          });
        } else {
          voice(activeCtx, { freq: 250 * p, endFreq: 370 * p, attack: 0.015, tau: 0.045, glide: 0.18, gain: 0.42 });
          voice(activeCtx, { freq: 500 * p, endFreq: 660 * p, attack: 0.018, tau: 0.032, glide: 0.18, gain: 0.07 });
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
          voice(activeCtx, { freq, delay: i * 0.055, attack: 0.007, tau: 0.085, gain: 0.38 - i * 0.03 });
          voice(activeCtx, { freq: freq * 2, delay: i * 0.055, attack: 0.005, tau: 0.045, gain: 0.08 });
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
          voice(activeCtx, { freq, delay: i * 0.07, attack: 0.007, tau: 0.08, gain: 0.34 });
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
          tau: 0.018,
          glide: 0.05,
          gain: urgent ? 0.30 : 0.22
        });
      } catch { /* Audio is optional. */ }
    },
    // Soft two-note downward pluck for undo.
    undo() {
      if (!canPlaySfx()) return;
      const activeCtx = ensureContext();
      if (!activeCtx) return;
      try {
        voice(activeCtx, { freq: 523.25, endFreq: 466.16, attack: 0.006, tau: 0.032, glide: 0.09, gain: 0.30 });
        voice(activeCtx, { freq: 392.0, endFreq: 349.23, delay: 0.055, attack: 0.006, tau: 0.04, glide: 0.11, gain: 0.26 });
      } catch { /* Audio is optional. */ }
    },
    // Soft airy shimmer for hint.
    hint() {
      if (!canPlaySfx()) return;
      const activeCtx = ensureContext();
      if (!activeCtx) return;
      try {
        voice(activeCtx, { freq: 659.25, attack: 0.008, tau: 0.07, gain: 0.28 });
        voice(activeCtx, { freq: 987.77, delay: 0.065, attack: 0.008, tau: 0.085, gain: 0.26 });
      } catch { /* Audio is optional. */ }
    },
    victory() {
      playJingle('victory', 0.36, 3600);
    },
    loss() {
      playJingle('loss', 0.34, 4300);
    },
    stopJingles
  };
  return api;
}
