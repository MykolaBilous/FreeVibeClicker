import assert from 'node:assert/strict';
import {
  campaignBoard,create,distance,elements,height,hint,range,score,target,tick,usePulse
} from '../app/src/main/assets/games/starpaws/model.js';

function steer(s){
  // Use only the regular steering and pulse controls, with no position changes.
  if(s.platforms.some(p=>p.drone && Math.abs(p.drone.y-s.y)<70 && Math.abs(distance(s.x,p.drone.x))<70)){
    usePulse(s);
  }
  const p=target(s);
  const dx=p ? distance(p.x,s.x) : 0;
  tick(s,Math.abs(dx)<12 ? 0 : Math.sign(dx));
}

for(let i=1;i<=100;i++){
  const s=campaignBoard(i);
  assert.deepEqual(s,campaignBoard(i));
  for(let f=0;f<120*140 && !s.lost && !s.won;f++) steer(s);
  assert.ok(s.won,'Unfinished campaign level '+i);
  assert.equal(height(s),s.size);
  assert.equal(score(s),3);
}
assert.throws(()=>campaignBoard(101),RangeError);
assert.throws(()=>create(99,0),RangeError);
for(const size of range.open){
  const board=create(size,0,[]);
  assert.ok(board.platforms.every(p=>p.kind==='plain' && !p.item && !p.drone));
  assert.deepEqual(board,create(size,0,[]));
}
for(const key of elements){
  const short=create(50,73,[key]);
  assert.ok(short.platforms.some(p=>p.kind===key || p.item===key || (key==='drone' && p.drone)));
  const s=create(1000,42,[key]);
  const seen=new Set();
  for(let i=0;i<12000 && !s.lost && !s.won;i++){
    for(const p of s.platforms){
      if(p.kind!=='plain') seen.add(p.kind);
      if(p.item) seen.add(p.item);
      if(p.drone) seen.add('drone');
    }
    steer(s);
  }
  assert.deepEqual([...seen],[key]);
}
const run=create(0,31,[]);
for(let i=0;i<30000;i++) steer(run);
assert.ok(height(run)>1500 && run.rows>200 && !run.won && !run.lost);
assert.ok(run.platforms.length<16);
const resumed=JSON.parse(JSON.stringify(run));
for(let i=0;i<500;i++){steer(run);steer(resumed);}
assert.deepEqual(resumed,run);
assert.ok(hint(run));
assert.equal(hint(run),false);
assert.equal(score(run),2);
for(let i=0;i<600;i++) steer(run);
assert.ok(hint(run));
assert.equal(score(run),1);

const impact=()=>{
  const s=create(0,1,[]);
  s.platforms[0].drone={x:0,y:15};
  s.platforms[0].phase=0;
  s.x=0;
  return s;
};
const fatal=impact();
tick(fatal,0);
assert.equal(fatal.lost,'drone');
const protectedCat=impact();
protectedCat.shield=true;
tick(protectedCat,0);
assert.ok(!protectedCat.lost && !protectedCat.shield && !protectedCat.platforms[0].drone);
const pulse=impact();
assert.ok(usePulse(pulse));
assert.ok(!usePulse(pulse));
tick(pulse,-1);
assert.ok(!pulse.platforms[0].drone && pulse.x>359);
const fall=create(0,1);
fall.y=-90;
tick(fall,0);
assert.equal(fall.lost,'fall');
console.log('Starpaws campaign, builder, physics, saves and endless generation passed');
