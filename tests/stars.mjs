import assert from 'node:assert/strict';
import {campaignStars} from '../app/src/main/assets/shared/campaign-stars.js';
import {cubeStars} from '../app/src/main/assets/games/arrow-cube/stars.js';

const save = {};
const stars = campaignStars(save, cubeStars);
function win(total, left) {
  const layout = {pieces: Array(total + 7), required: [1,2,3,4,5,6]};
  const removed = new Set(Array.from({length: layout.pieces.length - left}, (_, i) => i));
  return stars.finish(1, {layout, removed});
}
assert.equal(stars.finish(1, {removed: new Set([1])}), 0);
assert.equal(stars.best(1), 0);
assert.equal(win(5, 3), 1);
assert.equal(win(4, 2), 2);
assert.equal(win(5, 1), 2);
assert.equal(win(5, 0), 3);
assert.equal(win(0, 0), 3);
assert.equal(win(4, 4), 1);
assert.equal(campaignStars(JSON.parse(JSON.stringify(save)), cubeStars).best(1), 3);
assert.equal(stars.best(2), 0);
assert.equal(campaignStars({}, () => 2).finish(1, {}), 2);
console.log('Campaign stars passed');
