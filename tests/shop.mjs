import assert from 'node:assert/strict';
import {names} from '../app/src/main/assets/games/shop/locales.js';
import {product} from '../app/src/main/assets/games/shop/art.js';
import {layeredBoard,play,reverse,remaining,campaignBoard,shelfSizes,freeDeal,suggestMove,lastLevel,move,score,target} from '../app/src/main/assets/games/shop/model.js';

assert.equal(lastLevel,100);
assert.deepEqual(shelfSizes,Array.from({length:24},(_,i)=>4+2*i));
const deals=new Set();
const legacy={moves:1,slots:freeDeal(10,42),history:[]};
assert.equal(campaignBoard(30,legacy),legacy);
assert.equal(legacy.budget,16);
assert.equal(campaignBoard(30).slots.length,48);

for (let level=1; level<=lastLevel; level++) {
  const board=campaignBoard(level);
  assert.deepEqual(board,campaignBoard(level));
  assert.equal(board.slots.length,3*(4+2*Math.floor((level-1)*24/100)));
  deals.add(JSON.stringify([board.slots,board.queues]));
  if(level>1) assert.ok(board.queues.some(q=>q.length));
  const items=board.slots.concat(board.queues?.flat(2)??[]).filter(Boolean);
  assert.equal(items.length,3*board.total);
  for(const id of new Set(items)){
    assert.equal(items.filter(item=>id===item).length%3,0);
    assert.ok(names[id] && !product(id).includes('undefined'));
  }
  solveLayers(board);
  assert.equal(score({level,moves:board.moves}),3);
  assert.equal(score({level,moves:target(level)+1}),2);
  assert.equal(score({level,moves:target(level)+4}),1);
}

function solveWithHints(slots) {
  let steps=0;
  while (slots.some(Boolean)) {
    const {from,to}=suggestMove(slots);
    slots=move(slots,from,to);
    assert.ok(slots && ++steps<=slots.length);
  }
  assert.equal(suggestMove(slots),null);
  return steps;
}
assert.equal(deals.size,100);
for (const size of shelfSizes) {
  for (const seed of [0,1,27,9834,4294967295]) {
    solveLayers(layeredBoard(size,seed));
    const slots=freeDeal(size,seed);
    assert.equal(slots.length,size*3);
    assert.deepEqual(slots,freeDeal(size,seed));
    solveWithHints(slots);
    solveWithHints(move(slots,0,slots.lastIndexOf(0)));
  }
}
const both={slots:[1,0,0,1,1,0],queues:[[[2,0,2]],[[0,2,0]]],moves:0};
const initial=structuredClone(both);
const match=play(both,0,5);
assert.deepEqual(match.revealed,[0,1]);
assert.deepEqual(both.slots,[2,0,2,0,2,0]);
reverse(both,match);
assert.deepEqual(both,initial);
function solveLayers(board) {
  while(remaining(board)) {
    const before=structuredClone(board);
    const {from,to}=suggestMove(board.slots,board.queues);
    const action=play(board,from,to);
    assert.equal(remaining(board),remaining(before)-Number(action.matched));
    reverse(board,action);
    assert.deepEqual(board,before);
    play(board,from,to);
    assert.ok(board.moves<=board.total*6);
  }
  assert.ok(!board.slots.some(Boolean));
}
console.log('Sweet Shop campaign, seeded layouts and hints passed');
