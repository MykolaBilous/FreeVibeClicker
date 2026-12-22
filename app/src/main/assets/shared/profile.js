import {campaignLength} from './campaign.js';
import {gameKey} from './storage.js';

export const profileKey = 'free-vibe-clickers:profile:v1';
export const maxLevel = 10000;

// One first win, then 5, 6, 7, ... wins per level.
export function winsForLevel(level) {
  return level === 0 ? 0 : level * (level + 7) / 2 - 3;
}

export function levelProgress(wins) {
  let level = 0, high = maxLevel;
  while (level < high) {
    const mid = Math.ceil((level + high) / 2);
    if (winsForLevel(mid) <= wins) level = mid;
    else high = mid - 1;
  }
  if (level === maxLevel) return {level, current: 0, required: 0};
  const start = winsForLevel(level);
  return {level, current: wins - start, required: winsForLevel(level + 1) - start};
}

function count(value) {
  return Number.isSafeInteger(value) && value > 0 ? value : 0;
}

// Older saves track completed campaign stages, but no replay or free-play totals.
function campaignWins(id, saved) {
  if (id !== 'arrow-cube') return Math.min(campaignLength, count(saved?.completed));
  const board = saved?.campaign;
  if (board?.complete === true) return campaignLength;
  const level = Math.min(campaignLength, count(board?.level ?? saved?.level) || 1);
  return level - 1 + Number(Array.isArray(board?.removed) && board.removed.includes(0));
}

export function createProfile(storage, games) {
  const saved = storage.read(profileKey);
  const favorites = new Set(Array.isArray(saved?.favorites) ? saved.favorites : []);
  const wins = {...saved?.wins};
  let tycoon = saved?.tycoon !== false;
  function save() {
    storage.write(profileKey, {wins, favorites: [...favorites], tycoon});
  }

  let imported = false;
  for (const {id} of games) {
    if (!Object.hasOwn(wins, id)) {
      wins[id] = campaignWins(id, storage.read(gameKey(id)));
      imported = true;
    } else wins[id] = count(wins[id]);
  }
  if (imported) save();

  return {
    get tycoon() { return tycoon; },
    setTycoon(enabled) { tycoon = enabled; save(); },
    isFavorite: id => favorites.has(id),
    setFavorite(id, enabled) {
      if (enabled) favorites.add(id);
      else favorites.delete(id);
      save();
    },
    winsFor: id => wins[id],
    get totalWins() { return games.reduce((sum, {id}) => sum + wins[id], 0); },
    recordWin(id) { wins[id]++; save(); }
  };
}
