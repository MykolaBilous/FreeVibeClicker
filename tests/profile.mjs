import assert from 'node:assert/strict';
import {createProfile, levelProgress, maxLevel, profileKey, winsForLevel} from '../app/src/main/assets/shared/profile.js';
import {gameKey} from '../app/src/main/assets/shared/storage.js';

assert.deepEqual(levelProgress(0), {level:0, current:0, required:1});
assert.deepEqual(levelProgress(1), {level:1, current:0, required:5});
assert.deepEqual(levelProgress(5), {level:1, current:4, required:5});
assert.deepEqual(levelProgress(6), {level:2, current:0, required:6});
assert.equal(winsForLevel(10), 82);
assert.equal(maxLevel, 10000);
assert.equal(winsForLevel(maxLevel), 50034997);
for (let level=1; level<=maxLevel; level++) {
  const wins = winsForLevel(level);
  assert.equal(levelProgress(wins).level, level);
  const before = levelProgress(wins - 1);
  assert.equal(before.level, level - 1);
  assert.equal(before.current, before.required - 1);
}
assert.deepEqual(levelProgress(50035000), {level:maxLevel, current:0, required:0});

const records = new Map();
const storage = {read:key=>records.get(key), write:(key,data)=>records.set(key,structuredClone(data))};
const games = ['arrow-cube','sudoku','orbit'].map(id=>({id}));
const load = () => createProfile(storage, games);
storage.write(gameKey('arrow-cube'), {campaign:{level:3,removed:[1,2,0]}});
storage.write(gameKey('sudoku'), {completed:2,boards:{},stars:{1:3,2:1}});
const profile = load();
assert.equal(profile.totalWins, 5);
assert.equal(profile.tycoon, true);
profile.setTycoon(false);
profile.setFavorite('orbit', true);
profile.recordWin('orbit');
profile.recordWin('sudoku');
assert.equal(profile.winsFor('sudoku'), 3);
assert.equal(profile.totalWins, 7);
assert.equal(storage.read(gameKey('sudoku')).completed, 2);
const restored = load();
assert.equal(restored.totalWins, 7);
assert.equal(restored.tycoon, false);
assert.equal(restored.isFavorite('orbit'), true);
assert.equal(restored.isFavorite('sudoku'), false);
restored.setFavorite('orbit', false);
assert.equal(load().isFavorite('orbit'), false);
storage.write(profileKey, {wins:{orbit:-1,sudoku:'9'},favorites:null});
assert.equal(load().totalWins, 3);
console.log('Account levels, campaign import, favorites and studio settings passed');
