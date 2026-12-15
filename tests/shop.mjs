import assert from 'node:assert/strict';
import {names} from '../app/src/main/assets/games/shop/locales.js';
import {product} from '../app/src/main/assets/games/shop/art.js';
import {campaignBoard,shelfSizes,squareSize,tripleCount,deal,freeDeal,suggestMove,lastLevel,move,score,target} from '../app/src/main/assets/games/shop/model.js';

assert.equal(lastLevel,100);
assert.deepEqual(shelfSizes,Array.from({length:24},(_,i)=>4+2*i));
const deals=new Set();
const legacy={moves:1,slots:freeDeal(10,42),history:[]};
assert.equal(campaignBoard(30,legacy),legacy);
assert.equal(legacy.budget,16);
assert.equal(campaignBoard(30).slots.length,48);

// Solve by filling the shelf with the largest ready group, clearing a blocker if needed.
for (let level=1; level<=lastLevel; level++) {
  let slots=deal(level), moves=0;
  assert.deepEqual(slots,deal(level));
  assert.equal(slots.length,3*(4+2*Math.floor((level-1)*24/100)));
  deals.add(slots.join(','));
  assert.equal(move(slots,0,1),null);
  assert.equal(move(slots,0,0),null);
  const items=new Set(slots.filter(Boolean));
  assert.equal(items.size,Math.min(21,slots.length/3-1));
  for (const id of items) {
    assert.equal(slots.filter(x=>x===id).length%3,0);
    assert.ok(names[id] && !product(id).includes('undefined'));
  }
  while (slots.some(Boolean)) {
    const options=[];
    for (let i=0;i<slots.length;i+=3) {
      const shelf=slots.slice(i,i+3);
      for (const id of new Set(shelf.some(Boolean) ? shelf.filter(Boolean) : [slots.find(Boolean)])) {
        const count=shelf.filter(x=>x===id).length;
        assert.ok(count<3);
        const blocker=shelf.findIndex(x=>x && x!==id);
        options.push({i,id,count,blocker,cost:3-count+shelf.filter(x=>x && x!==id).length});
      }
    }
    options.sort((a,b)=>a.cost-b.cost || a.blocker-b.blocker);
    const {i,id,blocker}=options[0];
    const outside=(_,j)=>j<i || j>=i+3;
    const from=blocker<0 ? slots.findIndex((x,j)=>outside(x,j)&&x===id) : i+blocker;
    const to=blocker<0 ? slots.indexOf(0,i) : slots.findIndex((x,j)=>outside(x,j)&&!x);
    slots=move(slots,from,to);
    assert.ok(slots && ++moves<=slots.length);
  }
  assert.equal(score({level,moves:solveWithHints(deal(level))}),3);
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
    const slots=freeDeal(size,seed);
    assert.equal(slots.length,size*3);
    assert.deepEqual(slots,freeDeal(size,seed));
    solveWithHints(slots);
    solveWithHints(move(slots,0,slots.lastIndexOf(0)));
  }
}
const square=freeDeal(squareSize,0);
assert.equal(square.length,7500);
assert.equal(square.filter(Boolean).length,3*tripleCount(squareSize));
for (let i=0;i<square.length;i+=3) {
  if (square[i]) assert.ok(square[i]!==square[i+1] || square[i]!==square[i+2]);
}
assert.deepEqual(square,freeDeal(squareSize,0));
solveWithHints(square);
console.log('Sweet Shop campaign, seeded layouts and hints passed');
