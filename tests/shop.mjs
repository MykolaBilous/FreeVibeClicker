import assert from 'node:assert/strict';
import {names} from '../app/src/main/assets/games/shop/locales.js';
import {product} from '../app/src/main/assets/games/shop/art.js';
import {canContinue,hasLegalMove,rulesFor,solutionLength,hintFor,visibleShelves,freeBoard,shopSizes,layeredBoard,play,reverse,remaining,campaignBoard,shelfSizes,freeDeal,suggestMove,lastLevel,move,score,target} from '../app/src/main/assets/games/shop/model.js';

assert.equal(lastLevel,100);
assert.deepEqual(shelfSizes,Array.from({length:24},(_,i)=>4+2*i));
assert.deepEqual(shopSizes.open,shelfSizes.slice(0,18));
assert.deepEqual(shopSizes.locked,[40,42,44,46,48,50]);
for(const size of shopSizes.locked) assert.throws(()=>freeBoard(size,1),RangeError);
const deals=new Set();
const legacy={moves:1,slots:freeDeal(10,42),history:[]};
assert.equal(campaignBoard(30,legacy),legacy);
assert.equal(legacy.budget,16);
assert.equal(campaignBoard(30).slots.length,48);
const expiredSave={...campaignBoard(1),moves:2,timeLeft:0};
assert.equal(canContinue(expiredSave),false);
assert.deepEqual(campaignBoard(1,expiredSave),campaignBoard(1));
const deadlockedSave=campaignBoard(3);
play(deadlockedSave,0,5);
assert.equal(canContinue(deadlockedSave),false);
assert.deepEqual(campaignBoard(3,deadlockedSave),campaignBoard(3));

for (let level=1; level<=lastLevel; level++) {
  const board=campaignBoard(level);
  assert.deepEqual(board,campaignBoard(level));
  const size=level<=84 ? 4+2*Math.floor((level-1)*18/84) : 40+2*Math.floor((level-85)*6/16);
  assert.equal(board.slots.length,3*size);
  assert.equal(shopSizes.allows(size),level<=84);
  if(board.belts) assert.equal(!!board.vertical,level%6===3);
  deals.add(JSON.stringify([board.slots,board.queues]));
  if(board.stacks) {
    assert.equal(board.queues,undefined);
    assert.equal(board.stacks.length,3);
    assert.equal(visibleShelves(board).length,9);
    assert.equal(play(board,27,board.slots.indexOf(0)),null);
    if(size>=16) assert.ok(new Set(board.stacks.map(s=>s.length)).size>=2);
    assert.ok(board.budget>=board.total*1.9,`Expected non-linear falling puzzle on level ${level}`);
  } else assert.ok(board.queues.some(q=>q.length));
  const items=board.slots.concat(board.queues?.flat(2)??[]).filter(Boolean);
  assert.equal(items.length,3*board.total);
  for(const id of new Set(items)){
    assert.equal(items.filter(item=>id===item).length%3,0);
    assert.ok(names[id] && !product(id).includes('undefined'));
  }
  solveBoard(board);
  assert.equal(board.moves,board.budget);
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
    solveBoard(layeredBoard(size,seed));
    if(shopSizes.allows(size)) {
      const board=freeBoard(size,seed);
      assert.deepEqual(board,freeBoard(size,seed));
      solveBoard(board);
    }
    const slots=freeDeal(size,seed);
    assert.equal(slots.length,size*3);
    assert.deepEqual(slots,freeDeal(size,seed));
    solveWithHints(slots);
    solveWithHints(move(slots,0,slots.lastIndexOf(0)));
  }
}
for(const size of shopSizes.open) {
  const vertical={mode:'belt',vertical:true,locks:true,single:true};
  const verticalBoard=freeBoard(size,42,vertical);
  assert.deepEqual(rulesFor(verticalBoard),vertical);
  assert.deepEqual(freeBoard(size,verticalBoard.seed,rulesFor(verticalBoard)),verticalBoard);
  for(const mode of ['layers','belt','fall']) {
    for(const locks of [false,true]) for(const single of [false,true]) {
      const rules={mode,locks,single};
      const board=freeBoard(size,42,rules);
      if(mode==='belt' && locks && single) {
        assert.deepEqual(board.slots,verticalBoard.slots);
      }
      assert.deepEqual(rulesFor(board),mode==='fall' ? {mode,locks,single:false} : rules);
      assert.equal(board.slots.length,size*3);
      assert.ok(solutionLength(board)>0);
      if(locks) assert.ok(board.locks?.length>=1);
      if(board.single!=null) {
        assert.ok(board.queues[board.single].length>=2);
        assert.ok(board.queues[board.single].every(row=>row[0]===null && row[1] && row[2]===null));
      }
    }
  }
}
assert.throws(()=>freeBoard(8,0,{mode:'unknown'}),RangeError);
assert.ok(campaignBoard(26).locks);
assert.ok(campaignBoard(28).single!=null);
assert.ok(campaignBoard(29).stacks && campaignBoard(29).locks?.length);

// Emptying a trap shelf without matching collapses the column or reveals a full back row, blocking all free slots.
for(const deadBoard of [
  campaignBoard(17), // fall mode
  campaignBoard(27), // large belt mode
  campaignBoard(22)  // layers mode
]) {
  const snapshot=structuredClone(deadBoard);
  const vis=visibleShelves(deadBoard);
  const trapId=vis.find(id=>id!==deadBoard.single && !deadBoard.locks?.some(l=>l.shelf===id) &&
    deadBoard.slots.slice(id*3,id*3+3).filter(x=>x===0).length===2);
  assert.notEqual(trapId,undefined);
  const from=[0,1,2].map(j=>trapId*3+j).find(s=>deadBoard.slots[s]>0);
  const to=vis.flatMap(id=>id===trapId || id===deadBoard.single || deadBoard.locks?.some(l=>l.shelf===id) ? [] : [id*3,id*3+1,id*3+2])
    .find(s=>deadBoard.slots[s]===0);
  assert.notEqual(to,undefined);
  const blunder=play(deadBoard,from,to);
  assert.ok(blunder && !blunder.matched);
  assert.equal(hasLegalMove(deadBoard),false);
  assert.equal(canContinue(deadBoard),false);
  reverse(deadBoard,blunder);
  assert.deepEqual(deadBoard,snapshot);
}
for(const level of [56,84]) {
  const board=campaignBoard(level);
  assert.ok(board.single!=null);
  assert.deepEqual(board.locks.map(lock=>lock.left),[2,3,4]);
  const lockedSlot=board.locks[0].shelf*3;
  const source=board.single*3+1;
  const occupied=board.slots.findIndex((v,i)=>i>=lockedSlot && v);
  assert.equal(play(board,occupied,board.slots.indexOf(0)),null);
  assert.equal(play(board,source,lockedSlot),null);
  let matches=0;
  while(matches<9) {
    const {from,to}=hintFor(board);
    assert.notEqual(Math.floor(to/3),board.single);
    if(play(board,from,to).matched) matches++;
    assert.deepEqual(board.locks.map(lock=>lock.left),[
      Math.max(0,2-matches),Math.min(3,Math.max(0,5-matches)),Math.min(4,9-matches)
    ]);
  }
}

const blocked={slots:[1,0,0,1,1,0,null,2,null],single:2,locks:[{shelf:1,left:2}],moves:0};
assert.equal(play(blocked,0,5),null);
assert.equal(play(blocked,3,1),null);
assert.equal(play(blocked,7,1).matched,false);
assert.equal(blocked.locks[0].left,2);
assert.equal(play(blocked,1,7),null);
assert.equal(hintFor(blocked),null);

const first=campaignBoard(1);
const opening=structuredClone(first);
const shift=play(first,0,2);
assert.deepEqual(first.slots.slice(0,3),[0,5,5]);
assert.deepEqual(first.queues,opening.queues);
assert.equal(first.moves,1);
reverse(first,shift);
assert.deepEqual(first,opening);
const both={slots:[1,0,0,1,1,0],queues:[[[2,0,2]],[[0,2,0]]],moves:0};
const initial=structuredClone(both);
const match=play(both,0,5);
assert.deepEqual(match.revealed,[0,1]);
assert.deepEqual(both.slots,[2,0,2,0,2,0]);
reverse(both,match);
assert.deepEqual(both,initial);
function solveBoard(board) {
  while(remaining(board)) {
    const before=structuredClone(board);
    const {from,to}=hintFor(board);
    const visible=visibleShelves(board);
    assert.ok([from,to].every(i=>visible.includes(Math.floor(i/3))));
    const action=play(board,from,to);
    if(board.stacks) {
      assert.equal(board.stacks.flat().length,before.stacks.flat().length-Number(action.matched));
      assert.equal(board.slots.filter(x=>x===0).length,3);
      if(action.matched) assert.ok(!visibleShelves(board).includes(Math.floor(to/3)));
    }
    assert.equal(remaining(board),remaining(before)-Number(action.matched));
    reverse(board,action);
    assert.deepEqual(board,before);
    play(board,from,to);
    assert.ok(board.moves<=board.total*6);
  }
  assert.ok(!board.slots.some(Boolean));
}
console.log('Sweet Shop campaign, seeded layouts and hints passed');
