import assert from 'node:assert/strict';
import {campaignBoard,campaignLength,lastOpenLevel} from '../app/src/main/assets/shared/campaign.js';
import * as nectar from '../app/src/main/assets/games/nectar/model.js';
import {layout} from '../app/src/main/assets/games/nectar/art.js';
import {angleFor,surfaceAt} from '../app/src/main/assets/games/nectar/liquid.js';

const {play,pourSize,undo,progress,solve,locked,canResume,create}=nectar;
function verify(s){
  const original=structuredClone(s);
  assert.deepEqual(JSON.parse(JSON.stringify(s)),original);
  const path=solve(s);
  assert.ok(path?.length>0);
  assert.equal(path.length,s.par);
  assert.deepEqual(s,original,'Planning a hint must have no side effects');
  assert.deepEqual(progress(s),[0,s.size]);
  assert.equal(s.bottles.filter(b=>!b.length).length,2);
  const lockedSlots=s.locks.flatMap((c,i)=>c ? [i] : []);
  assert.equal(lockedSlots.length,s.size>=7 ? 2 : s.size>=5 ? 1 : 0);
  for(const i of lockedSlots){
    assert.ok(locked(s,i));
    assert.ok(!play(s,i,s.size));
    assert.ok(!play(s,0,i));
  }
  assert.equal(s.bottles.some(b=>b.some(c=>c<0)),s.size>=4);
  const inventory=()=>s.bottles.flat().map(Math.abs).sort((a,b)=>a-b);
  const layers=Array.from({length:s.size*4},(_,i)=>1+Math.floor(i/4));
  assert.deepEqual(inventory(),layers);
  for(const [from,to] of path){
    const count=pourSize(s,from,to);
    assert.ok(count>0 && count<=3);
    const before=s.bottles[from].length;
    assert.ok(play(s,from,to));
    assert.equal(s.bottles[from].length,before-count);
    assert.ok(s.bottles.every(b=>b.length<=4 && (!b.length || b.at(-1)>0)));
    assert.deepEqual(inventory(),layers);
  }
  assert.deepEqual(progress(s),[s.size,s.size]);
  assert.equal(nectar.score(s),3);
  assert.deepEqual(solve(s),[]);
  assert.ok(lockedSlots.every(i=>!locked(s,i)));
  assert.equal(s.moves,path.length);
  while(s.moves) assert.equal(undo(s),'undo');
  assert.deepEqual(s,original);
}

for(let i=1;i<=campaignLength;i++){
  const s=campaignBoard(nectar,i);
  assert.equal(nectar.range.allows(s.size),i<=lastOpenLevel);
  assert.deepEqual(create(s.size,s.seed,i),s);
  verify(s);
  if(i<=lastOpenLevel){
    assert.ok(canResume(s));
    play(s,...solve(s)[0]);
    assert.ok(canResume(JSON.parse(JSON.stringify(s))));
    assert.ok(!canResume({...s,history:[null]}));
    assert.ok(!canResume({...s,bottles:[]}));
  }
}

for(const size of nectar.range.open){
  verify(create(size,77,1)); // The fallback ring also works with mist and buds.
  for(const seed of [0,1,22,99,1117,19876,0xffffffff]){
    const s=create(size,seed);
    assert.deepEqual(s,create(size,seed));
    verify(s);
  }
}

const sample={bottles:[[1,-2,2,2],[3,3,2],[],[1,1,1,1]],locks:[],history:[],moves:0};
const start=structuredClone(sample);
for(const [from,to] of [[0,0],[1,3],[2,0],[3,2],[0,5],[-1,0]]) assert.ok(!play(sample,from,to));
assert.deepEqual(sample,start);
assert.equal(pourSize(sample,0,1),1);
assert.equal(play(sample,0,1),'place');
assert.deepEqual(sample.bottles[0],[1,-2,2]);
assert.equal(play(sample,0,2),'place');
assert.deepEqual(sample.bottles[0],[1,2]);
assert.deepEqual(sample.bottles[2],[2]);
undo(sample);
undo(sample);
assert.deepEqual(sample,start);
play(sample,0,2);
assert.deepEqual(sample.bottles[2],[2,2]);
assert.deepEqual(sample.bottles[0],[1,2]);
assert.equal(solve({bottles:[[1,2,1,2],[2,1,2,1]],locks:[]}),null);
const rated=create(4,5);
rated.hints=nectar.limit(rated);
assert.equal(nectar.score(rated),3);
rated.hints++;
assert.equal(nectar.score(rated),2);
rated.hints+=rated.size;
assert.equal(nectar.score(rated),1);

// A poured volume must meet the lower lip, including when tilted past horizontal.
let last=Infinity;
for(let i=1;i<=80;i++){
  const units=i/20,a=angleFor(units);
  assert.ok(a<last);
  assert.ok(Math.abs(surfaceAt(units,a)-24*Math.sin(a)-2*Math.cos(a))<.1);
  assert.ok(Math.abs(surfaceAt(units,a)-surfaceAt(units,-a))<.1);
  last=a;
}

for(const [width,height] of [[320,568],[568,320],[360,800],[800,360],[768,1024]]){
  for(let count=5;count<=10;count++){
    const slots=layout(width,height,count);
    assert.equal(slots.length,count);
    for(const {x,y,w,h} of slots){
      assert.ok(x-w*.65>=0 && x+w*.65<=width && y-h/2>0 && y+h/2<height);
      assert.ok(w*1.3>=44);
      assert.equal(slots.filter(p=>Math.abs(x-p.x)<1.3*w && Math.abs(y-p.y)<h).length,1);
    }
  }
}
console.log('Nectar campaign, seeded deals, hints, undo, storage, tilt and phone layouts passed');
