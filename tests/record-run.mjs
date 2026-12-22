import assert from 'node:assert/strict';
import {nextRound,validRun,variant} from '../app/src/main/assets/shared/record-run.js';
import {scopedStorage} from '../app/src/main/assets/shared/storage.js';
import * as bastion from '../app/src/main/assets/games/bastion/model.js';
import * as orbit from '../app/src/main/assets/games/orbit/model.js';
import * as shop from '../app/src/main/assets/games/shop/model.js';
import * as paws from '../app/src/main/assets/games/starpaws/model.js';
import * as reef from '../app/src/main/assets/games/reef/model.js';

const storage=scopedStorage({write:(_,value)=>value.canWrite},'record-test');
storage.write({canWrite:false});
assert.ok(storage.failed);
storage.write({canWrite:true});
assert.equal(storage.failed,false);

for(const {open} of [bastion.bastionRange,orbit.range,shop.shopSizes,reef.range]){
  let prev;
  for(let i=0;i<100;i++){
    const run=nextRound(open,prev);
    assert.ok(validRun(run,open));
    assert.equal(run.streak,i);
    assert.notEqual(run.size,prev?.size);
    assert.notEqual(run.seed,prev?.seed);
    assert.ok(run.size>open[0]);
    if(prev) assert.equal(run.series,prev.series);
    if(i>=5) assert.ok(open.indexOf(run.size)>=Math.floor((open.length-1)*.5));
    prev=run;
  }
  assert.ok(!validRun({...prev,seed:-1},open));
  assert.ok(!validRun({...prev,streak:-1},open));
  assert.ok(!validRun({...prev,size:0},open));
}

for(const series of [0,17,938592,0xffffffff]){
  const encounters=new Set(),modes=new Set(),patterns=new Set();
  const opening=paws.create(0,series).platforms.slice(2,5);
  assert.deepEqual(new Set(opening.map(p=>p.kind)),new Set(['move','lift','crack']));
  assert.deepEqual(opening.map(p=>p.boost).filter(Boolean),['spring','trampoline']);
  for(let streak=0;streak<16;streak++){
    const seed=(series+streak*1237)>>>0;
    const round={series,seed,streak};
    const b=bastion.recordBoard({...round,size:44});
    assert.ok(b.quest && b.chain.some(m=>m.mark));
    assert.equal(b.quest.boss,streak%5===4);
    assert.ok(bastion.canContinue(b));
    if(!b.quest.boss && streak<9) encounters.add(b.level%10);
    const field=orbit.recordBoard({...round,size:10});
    assert.ok(field.walls.length);
    assert.ok(field.blocks.some(b=>b.kind==='bomb'));
    assert.ok(field.blocks.some(b=>b.kind==='prism'));
    assert.ok(field.blocks.some(b=>b.drop==='guns'));
    assert.ok(orbit.canResume(field));
    const layout=field.blocks.concat(field.walls).map(b=>b.x+','+b.y).sort().join('|');
    patterns.add(layout);
    if(streak<3){
      const shelves=shop.recordBoard({...round,size:12});
      assert.ok(shop.rulesFor(shelves).locks);
      modes.add(shop.rulesFor(shelves).mode);
      assert.ok(shop.solutionLength(shelves)>0);
    }
  }
  assert.equal(encounters.size,8);
  assert.equal(patterns.size,16);
  assert.deepEqual(modes,new Set(shop.modes));
  assert.equal(variant(series,0,shop.modes),variant(series,3,shop.modes));
}
// These locked falling layouts previously exhausted the generator mid-run.
for(const [size,seed] of [[36,2623393357],[38,978736662],[30,711146641],[34,398555762]]){
  const rules={mode:'fall',locks:true};
  const board=shop.freeBoard(size,seed,rules);
  assert.ok(board.stacks && board.locks.length && shop.solutionLength(board)>0);
  assert.deepEqual(board,shop.freeBoard(size,seed,rules));
}
console.log('Record difficulty, rotation of game mechanics and round parameters passed');
