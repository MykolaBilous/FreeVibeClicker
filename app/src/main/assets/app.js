import {canRelease, createPauseController, makeLevel} from './model.js';
import {createCube} from './cube.js';

const get = id => document.getElementById(id);
const saveKey = 'free-vibe-clickers-v1';
const guide = 'Свайпом обертай куб. Торкнись стрілки, щоб випустити її.';
function load() {
  try {
    return JSON.parse(localStorage.getItem(saveKey)) || {};
  } catch {
    return {};
  }
}

const saved = load();
let level = Number.isSafeInteger(saved.level) && saved.level > 0 ? saved.level : 1;
let removed = new Set(Array.isArray(saved.removed) ? saved.removed : []);
let tiles = makeLevel(level).filter(tile => !removed.has(tile.id));
let hint;
let status = guide;
let audio;
const settings = {sound: saved.settings?.sound ?? true, vibration: saved.settings?.vibration ?? true};
const turns = [...document.querySelectorAll('[data-turn]')];
const pause = createPauseController(render);
const cube = createCube(get('cube'), onTile, canInteract);

function persist() {
  try {
    localStorage.setItem(saveKey, JSON.stringify({level, removed: [...removed], settings}));
  } catch {
    // The current session remains playable when storage is unavailable.
  }
}

function canInteract() {
  return !get('game').hidden && !pause.paused && tiles.length > 0;
}

function render() {
  const won = tiles.length === 0;
  get('level').textContent = `Рівень ${level}`;
  get('remaining').textContent = `Залишилось: ${tiles.length}`;
  get('status').textContent = status;
  get('overlay').hidden = !pause.paused && !won;
  get('overlay-title').textContent = won ? 'Усі стрілки вільні!' : 'Гру призупинено';
  get('resume').textContent = won ? 'Наступний рівень' : 'Продовжити';
  get('resume').disabled = won ? pause.paused : !pause.has('manual');
  get('pause').disabled = !canInteract();
  get('hint').disabled = !canInteract();
  get('restart').disabled = pause.paused;
  turns.forEach(button => { button.disabled = !canInteract(); });
  cube.setRunning(!pause.paused && !get('game').hidden);
  cube.update(tiles, hint);
}

function feedback(released) {
  if (settings.vibration) navigator.vibrate?.(released ? 18 : 35);
  if (!settings.sound || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume().catch(() => {});
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.frequency.value = released ? 490 : 155;
    volume.gain.setValueAtTime(.075, audio.currentTime);
    volume.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .13);
    tone.connect(volume).connect(audio.destination);
    tone.start();
    tone.stop(audio.currentTime + .14);
  } catch {
    // Audio availability does not affect gameplay.
  }
}

function onTile(tile) {
  if (!canInteract()) return;
  const released = canRelease(tile, tiles);
  feedback(released);
  if (released) {
    removed.add(tile.id);
    tiles = tiles.filter(other => other.id !== tile.id);
    hint = undefined;
    status = tiles.length ? 'Стрілку звільнено.' : 'Рівень пройдено.';
    cube.release(tile);
    persist();
  } else {
    status = 'На шляху є інша стрілка. Звільни її першою.';
  }
  render();
}

function reset(nextLevel) {
  level = nextLevel;
  removed = new Set();
  tiles = makeLevel(level);
  hint = undefined;
  status = guide;
  cube.clear();
  persist();
  render();
}

get('play').addEventListener('click', () => {
  get('menu').hidden = true;
  get('game').hidden = false;
  render();
});
get('home').addEventListener('click', () => {
  get('menu').hidden = false;
  get('game').hidden = true;
  pause.set('manual', false);
  render();
});
get('pause').addEventListener('click', () => pause.set('manual', true));
get('resume').addEventListener('click', () => {
  if (!tiles.length && !pause.paused) reset(level + 1);
  else pause.set('manual', false);
});
get('hint').addEventListener('click', () => {
  if (!canInteract()) return;
  hint = tiles.find(tile => canRelease(tile, tiles));
  cube.showFace(hint.face);
  status = 'Виділена стрілка має вільний шлях.';
  render();
});
get('restart').addEventListener('click', () => reset(level));
turns.forEach(button => button.addEventListener('click', () => {
  if (canInteract()) cube.turn(button.dataset.turn);
}));
for (const name of Object.keys(settings)) {
  get(name).checked = settings[name];
  get(name).addEventListener('change', event => {
    settings[name] = event.target.checked;
    persist();
  });
}
get('settings').addEventListener('click', () => {
  get('preferences').showModal();
  pause.set('settings', true);
});
get('preferences').addEventListener('close', () => pause.set('settings', false));
document.addEventListener('visibilitychange', () => pause.set('background', document.hidden));
render();
