import assert from 'node:assert/strict';
import {deal,freeDeal,suggestMove,lastLevel,move,score,target} from '../app/src/main/assets/games/shop/model.js';

// Solve by filling the shelf with the largest ready group, clearing a blocker if needed.
for (let level=1; level<=lastLevel; level++) {
  let slots=deal(level), moves=0;
  assert.deepEqual(slots,deal(level));
  assert.equal(move(slots,0,1),null);
  assert.equal(move(slots,0,0),null);
  const items=new Set(slots.filter(Boolean));
  for (const id of items) assert.equal(slots.filter(x=>x===id).length,3);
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
    assert.ok(slots && ++moves<=50);
  }
  assert.equal(score({level,moves}),3);
  assert.equal(score({level,moves:target(level)+1}),2);
  assert.equal(score({level,moves:target(level)+4}),1);
}

function solveWithHints(slots) {
  let steps=0;
  while (slots.some(Boolean)) {
    const {from,to}=suggestMove(slots);
    slots=move(slots,from,to);
    assert.ok(slots && ++steps<=50);
  }
  assert.equal(suggestMove(slots),null);
}
for (let level=1;level<=lastLevel;level++) solveWithHints(deal(level));
for (const size of [4,6,8,10]) {
  for (const seed of [0,1,27,9834,4294967295]) {
    const slots=freeDeal(size,seed);
    assert.equal(slots.length,size*3);
    assert.deepEqual(slots,freeDeal(size,seed));
    solveWithHints(slots);
    solveWithHints(move(slots,0,slots.length-1));
  }
}
console.log('Sweet Shop campaign, seeded layouts and hints passed');
