import assert from 'node:assert/strict';
import {campaignBoard,campaignLength,lastOpenLevel} from '../app/src/main/assets/shared/campaign.js';
import * as game from '../app/src/main/assets/games/jigsaw/model.js';
import {layout,pictures} from '../app/src/main/assets/games/jigsaw/art.js';

function checkCut(size,seed){
  const cut=game.edges(size,seed);
  assert.deepEqual(game.edges(size,seed),cut);
  assert.equal(cut.length,size*size);
  for(const [id,[top,right,bottom,left]] of cut.entries()){
    assert.equal(top,id<size ? 0 : -cut[id-size][2]);
    assert.equal(left,id%size===0 ? 0 : -cut[id-1][1]);
    assert.equal(Math.abs(right),Number(id%size<size-1));
    assert.equal(Math.abs(bottom),Number(id<size*(size-1)));
  }
}

assert.equal(pictures.length*game.range.open.length,lastOpenLevel);
for(let level=1;level<=campaignLength;level++){
  const s=campaignBoard(game,level);
  const {size,seed}=s;
  assert.deepEqual(s,game.create(size,seed,level));
  assert.equal(game.range.allows(size),level<=lastOpenLevel);
  assert.equal(s.picture,(level-1)%pictures.length);
  checkCut(size,seed);
  if(level>lastOpenLevel) continue;
  assert.equal(size,3+Math.floor((level-1)/pictures.length));
  assert.deepEqual(game.progress(s),[0,size*size]);
  while(s.tray.length){
    assert.ok(game.canResume(s));
    const id=s.tray[Math.floor(s.tray.length/2)];
    assert.ok(game.place(s,id,id));
    assert.ok(!s.tray.includes(id));
  }
  assert.deepEqual(game.progress(s),[size*size,size*size]);
  assert.equal(game.canResume(s),false);
  assert.equal(game.score(s),3);
}

for(const [w,h] of [[320,382],[426,320],[390,658],[702,390],[810,894]]){
  for(const size of game.range.open){
    const {cells,slots,arrows,board,step,dim,slotW,slotH}=layout(w,h,size);
    assert.equal(cells.length,size*size);
    assert.ok(step>30 && slotW>=44 && slotH>=44);
    for(const {x,y} of [...cells,...slots,...arrows]) assert.ok(x>0 && x<w && y>0 && y<h);
    for(const {x,y} of slots){
      assert.ok(x+slotW/2<=w && y+slotH/2<=h);
      assert.ok(x-slotW/2>=board.x+dim || y-slotH/2>=board.y+dim);
    }
  }
}
for(const seed of [0,1,2026,0xffffffff]){
  const s=game.create(5,seed);
  const other=(seed+1)>>>0;
  assert.ok(game.canResume(s));
  assert.deepEqual(game.create(5,seed),s);
  assert.notDeepEqual(game.create(5,other).tray,s.tray);
  assert.notDeepEqual(game.edges(5,other),game.edges(5,seed));
}

const board=game.create(4,12345);
const [a,b,c]=board.tray;
assert.ok(game.place(board,a,a));
const saved=JSON.parse(JSON.stringify(board));
assert.ok(game.canResume(saved));
for(const [id,cell] of [[a,a],[a,b],[b,a],[b,-1],[b,16],[null,c]]){
  assert.equal(game.place(saved,id,cell),false);
}
assert.equal(game.hint(saved,a),false);
assert.deepEqual(saved,board);
assert.equal(game.hint(saved,b),true);
assert.deepEqual(saved,{...board,hints:1});
assert.equal(game.limit(saved),null);
assert.equal(game.score(saved),2);
for(let i=0;i<3;i++) assert.equal(game.place(saved,b,c),false);
assert.equal(game.cost(saved),4);
assert.equal(game.score(saved),2);
assert.equal(game.place(saved,b,c),false);
assert.equal(game.score(saved),1);
assert.equal(game.lost(saved),false);
assert.ok(game.canResume(saved));
assert.ok(game.place(saved,b,b));
assert.deepEqual(game.progress(saved),[2,16]);
for(const patch of [{tray:null},{tray:[c,...saved.tray.slice(0,-1)]},{tray:[...saved.tray.slice(1),16]},
  {seed:2**32},{generator:-1},{picture:pictures.length},{moves:0},{mistakes:-1},{hints:1.2},{record:true}]){
  assert.equal(game.canResume({...saved,...patch}),false);
}

const round=streak=>game.recordBoard({series:123,seed:42+streak,size:4,streak});
const cycle=pictures.map((_,i)=>round(i).picture);
assert.equal(new Set(cycle).size,pictures.length);
assert.equal(round(pictures.length).picture,cycle[0]);
const run=round(0);
assert.equal(game.limit(run),run.size);
assert.equal(game.hint(run,run.tray[0]),false);
assert.equal(run.hints,0);
for(let i=0;i<run.size;i++){
  assert.equal(game.cost(run),i);
  assert.ok(game.canResume(run));
  assert.equal(game.place(run,0,1),false);
}
assert.ok(game.lost(run));
assert.equal(game.canResume(run),false);
assert.equal(game.place(run,0,0),false);
assert.equal(game.hint(run,0),false);
assert.deepEqual(game.progress(run),[0,16]);
console.log('Jigsaw campaign, matching cuts, placement, hints, saves and record rounds passed');
