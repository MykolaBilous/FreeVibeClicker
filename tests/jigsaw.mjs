import assert from 'node:assert/strict';
import {campaignBoard,campaignLength,lastOpenLevel} from '../app/src/main/assets/shared/campaign.js';
import * as game from '../app/src/main/assets/games/jigsaw/model.js';
import {layout,pictures} from '../app/src/main/assets/games/jigsaw/art.js';
import {cameraFor,dragPiece} from '../app/src/main/assets/games/jigsaw/camera.js';

function fit(s,id){
  const n=(4-s.turns[id])%4;
  for(let i=0;i<n;i++) assert.ok(game.rotate(s,id));
  assert.ok(game.place(s,id,id));
}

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

assert.deepEqual(game.range.open,Array.from({length:48},(_,i)=>i+3));
assert.deepEqual(game.range.record,[3,4,5,6,7,8,9,10]);
assert.equal(game.styleOf(game.create(15,0,25)),'original');
assert.equal(game.styleOf(game.create(16,0,26)),'painting');
assert.equal(game.styleOf({size:16}),'vector'); // earlier campaign save
assert.equal(game.styleOf(game.create(50,0,undefined,{style:'vector'})),'vector');
assert.equal(game.styleOf({size:50,glazed:true}),'glass');
assert.equal(game.styleOf({size:50,glazed:false}),'original');
const drawn=game.create(8,0,undefined,{style:'vector'});
assert.equal(game.styleOf(drawn),'vector');
assert.ok(game.canResume(drawn));
assert.equal(game.styleOf({...drawn,style:'glass'}),'glass');
assert.equal(game.canResume({...drawn,style:'unknown'}),false);
assert.equal(pictures.length*2,lastOpenLevel);
assert.equal(new Set(pictures.map(({url,row,col})=>[url,row,col].join('/'))).size,pictures.length);
const stages=[], puzzles=new Set();
for(let level=1;level<=campaignLength;level++){
  const s=campaignBoard(game,level);
  const {size,seed}=s;
  assert.deepEqual(s,game.create(size,seed,level));
  assert.equal(game.range.allows(size),level<=lastOpenLevel);
  assert.equal(s.picture,(level-1)%pictures.length);
  checkCut(size,seed);
  if(level>lastOpenLevel) continue;
  assert.notEqual(size,stages.at(-1));
  stages.push(size);
  puzzles.add(size+'-'+s.picture);
  assert.equal(s.rotation,false);
  assert.ok(s.turns.every(turn=>turn===0));
  assert.ok(!game.rotate(s,s.tray[0]));
  assert.ok(game.canResume(s));
  assert.deepEqual(game.progress(s),[0,size*size]);
  while(s.tray.length){
    const id=s.tray[Math.floor(s.tray.length/2)];
    assert.ok(game.place(s,id,id));
    assert.equal(s.turns[id],0);
  }
  assert.deepEqual(game.progress(s),[size*size,size*size]);
  assert.equal(game.canResume(s),false);
  assert.equal(game.score(s),3);
}
assert.equal(puzzles.size,lastOpenLevel);
assert.deepEqual(new Set(stages),new Set(game.range.open));
assert.deepEqual(stages.slice(0,5),[3,4,5,6,7]);
assert.deepEqual([10,25,50,70,84].map(n=>stages[n-1]),[10,15,25,36,50]);

for(const [w,h] of [[320,382],[426,320],[390,658],[702,390],[810,894]]){
  for(const size of game.range.open){
    const {cells,slots,arrows,board,step,dim,slotW,slotH}=layout(w,h,size);
    assert.equal(cells.length,size*size);
    assert.ok(step>0 && Math.abs(step*size-dim)<1e-8 && slotW>=44 && slotH>=44);
    for(const {x,y} of [...cells,...slots,...arrows]) assert.ok(x>0 && x<w && y>0 && y<h);
    for(const {x,y} of slots){
      assert.ok(x+slotW/2<=w && y+slotH/2<=h);
      assert.ok(x-slotW/2>=board.x+dim || y-slotH/2>=board.y+dim);
    }
  }
}
// Even when the lifted sprite is larger than a cell, a finger inside the
// frame can reach every corner. The tray itself never counts as a drop.
for(const [w,h] of [[320,382],[426,320]]) for(const n of [3,7,50]){
  const grid=layout(w,h,n),camera=cameraFor(grid,n);
  const {board,dim,side,slots}=grid;
  const drag=p=>dragPiece(grid,camera,{...p,touch:true});
  assert.ok(!drag(slots[0]).onBoard);
  const mouse=dragPiece(grid,camera,camera.center);
  assert.deepEqual({x:mouse.x,y:mouse.y},camera.center);
  const axis=side?'x':'y';
  const piece=drag(camera.center);
  assert.ok(camera.center[axis]-piece[axis]>=piece.size*.73+16);
  for(const right of [false,true]) for(const bottom of [false,true]){
    const p=drag({x:board.x+(right?dim-1:1),y:board.y+(bottom?dim-1:1)});
    assert.ok(p.onBoard && camera.inside(p.x,p.y));
    const cell=camera.cell(p.x,p.y);
    assert.equal(Math.floor(cell.x),right?n-1:0);
    assert.equal(Math.floor(cell.y),bottom?n-1:0);
  }
}

for(const [seed,picture] of [[0,16],[1,36],[2026,11],[0xffffffff,40]]){
  const s=game.create(5,seed);
  const other=(seed+1)>>>0;
  assert.ok(game.canResume(s));
  assert.equal(s.picture,picture);
  assert.deepEqual(game.create(5,seed),s);
  assert.notDeepEqual(game.create(5,other).tray,s.tray);
  const next=game.create(5,other),fixed=game.create(5,seed,undefined,{picture:1});
  for(const board of [s,next,fixed]) assert.ok(game.setRotation(board,true));
  assert.notDeepEqual(next.turns,s.turns);
  assert.deepEqual(fixed.turns,s.turns);
  assert.equal(s.picture,picture);
  assert.notDeepEqual(game.edges(5,other),game.edges(5,seed));
}

// A difficulty change affects the whole tray, including pieces hidden by
// the current square. Reapplying the preference must preserve manual turns.
const mode=game.create(5,0);
assert.deepEqual(mode.tray.slice(0,5),[12,2,8,15,13]);
assert.ok(game.place(mode,0,0));
assert.ok(game.setZone(mode,{x:1,y:0,size:2}));
const upright=structuredClone(mode);
assert.ok(!game.setRotation(mode,1));
assert.ok(!game.rotate(mode,1));
assert.ok(game.setRotation(mode,true));
assert.deepEqual(mode.turns.slice(0,6),[0,3,2,1,1,0]);
assert.ok(game.canResume(mode));
assert.ok(!game.rotate(mode,0));
assert.ok(!game.place(mode,1,1));
assert.equal(mode.moves,1);
assert.equal(mode.mistakes,0);
assert.equal(mode.turns[1],3);
assert.ok(game.rotate(mode,1));
assert.equal(mode.turns[1],0);
assert.ok(!game.setRotation(mode,true));
assert.equal(mode.turns[1],0);
assert.ok(game.setRotation(mode,false));
assert.deepEqual(mode,upright);

const board=game.create(4,12345);
const [a,b,c]=board.tray;
assert.ok(game.place(board,a,a));
const saved=JSON.parse(JSON.stringify(board));
assert.ok(game.canResume(saved));
assert.equal(game.rotate(saved,a),false);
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
  {rotation:'yes'},{rotation:undefined},{turns:[]},{turns:saved.turns.with(c,1)},
  {rotation:true,turns:saved.turns.with(a,1)},{rotation:true,turns:saved.turns.with(c,4)},{zone:{x:0,y:1,size:4}},
  {seed:2**32},{generator:-1},{picture:pictures.length},{moves:0},{mistakes:-1},{hints:1.2},{record:true}]){
  assert.equal(game.canResume({...saved,...patch}),false);
}

// The bottom-right corner exercises both inclusive boundaries of a 50×50
// board. Switching the selection never reshuffles or drops the other pieces.
const large=game.create(50,31337,undefined,{picture:pictures.length-1});
const corner={x:48,y:48,size:2};
const cornerIds=[2448,2449,2498,2499];
const original=large.tray.slice();
assert.ok(game.setRotation(large,true));
assert.deepEqual(new Set(large.turns),new Set([0,1,2,3]));
assert.equal(game.placedInZone(large,corner),0);
assert.ok(game.setZone(large,corner));
assert.deepEqual(game.pool(large),original.filter(id=>cornerIds.includes(id)));
assert.ok(game.validZone(large,{x:1,y:1,size:49}));
for(const patch of [{x:-1},{y:49},{x:2.1},{size:1},{size:2.5},{x:0,y:0,size:50}]){
  const invalid={...corner,...patch};
  assert.equal(game.placedInZone(large,invalid),null);
  assert.ok(!game.validZone(large,invalid));
  assert.ok(!game.setZone(large,invalid));
  assert.ok(!game.setZone(large,invalid,null));
  assert.deepEqual(large.zone,corner);
}
const before=structuredClone(large);
assert.ok(!game.rotate(large,0));
assert.ok(!game.hint(large,0));
assert.ok(!game.place(large,0,0));
assert.ok(!game.place(large,2448,0));
assert.deepEqual(large,before);
for(let i=1;i<=4;i++){
  assert.ok(game.rotate(large,2448));
  assert.equal(large.turns[2448],(before.turns[2448]+i)%4);
}
assert.deepEqual(large,before);
if(!large.turns[2448]) game.rotate(large,2448);
assert.ok(!game.place(large,2448,2448));
assert.deepEqual([large.moves,large.mistakes],[0,0]);
fit(large,2448);
assert.equal(large.turns[2448],0);
assert.ok(!game.validZone(large,corner));
assert.ok(!game.validZone(large,{x:1,y:1,size:49}));
const partial=JSON.parse(JSON.stringify(large));
assert.ok(game.canResume(partial));
assert.deepEqual(game.pool(partial),game.pool(large));
assert.ok(game.setZone(large,{x:0,y:0,size:4}));
assert.equal(game.pool(large).length,16);
assert.ok(!game.setZone(large,corner));
assert.ok(game.setZone(large,null));
assert.deepEqual(game.pool(large),original.filter(id=>id!==2448));

// A confirmation applies only to the count the player saw. A piece just
// outside the square and a manually turned loose piece must survive it.
assert.equal(game.placedInZone(large,corner),1);
fit(large,2447);
fit(large,2499);
assert.ok(game.rotate(large,2449));
assert.ok(game.hint(large,2449));
assert.ok(!game.place(large,2449,2498));
assert.equal(game.placedInZone(large,corner),2);
const pending=structuredClone(large);
for(const count of [undefined,0,1,3,true,'2',null]){
  assert.ok(!game.setZone(large,corner,count));
  assert.deepEqual(large,pending);
}
assert.ok(game.setZone(large,corner,2));
assert.deepEqual(large.zone,corner);
assert.deepEqual(new Set(game.pool(large)),new Set(cornerIds));
assert.deepEqual(large.tray.slice(0,-2),pending.tray);
assert.ok(!large.tray.includes(2447));
assert.equal(large.turns[2449],pending.turns[2449]);
for(const id of [2448,2499]) assert.equal(large.turns[id],before.turns[id]);
assert.deepEqual(game.progress(large),[1,2500]);
assert.deepEqual([large.moves,large.mistakes,large.hints],[2,1,1]);
assert.ok(game.canResume(JSON.parse(JSON.stringify(large))));
assert.ok(!game.setZone(large,corner,2));
assert.equal(game.placedInZone(large,corner),0);
for(const id of cornerIds) fit(large,id);
assert.equal(large.zone,null);
assert.deepEqual(game.progress(large),[5,2500]);
assert.equal(game.placedInZone(large,corner),4);
assert.ok(game.setZone(large,corner,4));
assert.deepEqual(game.pool(large),game.pool(before));
assert.ok(game.canResume(large));

for(const id of cornerIds.slice(1)) fit(partial,id);
assert.equal(partial.zone,null);
assert.deepEqual(game.pool(partial),original.filter(id=>!cornerIds.includes(id)));
assert.ok(!game.canResume({...partial,zone:corner}));
assert.deepEqual(game.progress(partial),[4,2500]);
assert.ok(game.canResume(partial));
for(const id of game.pool(partial).slice()) fit(partial,id);
assert.deepEqual(game.progress(partial),[2500,2500]);
assert.equal(game.score(partial),3);
assert.ok(!game.setZone(partial,corner,4));
assert.ok(!game.setRotation(partial,false));
const first=campaignBoard(game,1);
assert.ok(game.place(first,0,0));
assert.ok(game.setZone(first,{x:0,y:0,size:2},1));
assert.ok(first.turns.every(turn=>turn===0));
assert.ok(game.canResume(first));
assert.ok(game.setRotation(first,true));
const mini=game.create(3,first.seed);
assert.ok(game.setRotation(mini,true));
assert.deepEqual(first.turns,mini.turns);
const miniTurns=mini.turns.slice();
for(const id of [0,1,3,4]) fit(mini,id);
assert.ok(game.setZone(mini,{x:0,y:0,size:2},4));
assert.deepEqual(mini.turns,miniTurns);
for(const [size,allowance] of [[8,0],[9,1],[10,2],[50,50]]){
  const s={size,mistakes:allowance,hints:0};
  assert.equal(game.score(s),3);
  assert.equal(game.score({...s,mistakes:allowance+1}),2);
  assert.equal(game.score({...s,mistakes:0,hints:1}),2);
}

const round=streak=>game.recordBoard({series:123,seed:42+streak,size:4,streak});
const cycle=pictures.map((_,i)=>round(i).picture);
assert.equal(new Set(cycle).size,pictures.length);
assert.equal(round(pictures.length).picture,cycle[0]);
const run=round(0);
assert.equal(run.rotation,false);
assert.ok(game.setRotation(run,true));
if(!run.turns[0]) game.rotate(run,0);
assert.ok(!game.place(run,0,0));
assert.deepEqual([run.moves,run.mistakes],[0,0]);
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
assert.equal(game.rotate(run,0),false);
assert.equal(game.setRotation(run,false),false);
assert.equal(game.setZone(run,{x:0,y:0,size:2}),false);
assert.deepEqual(game.progress(run),[0,16]);

// Saved cuts from the first release remain at their original board sizes,
// with the original picture, tray order and already placed pieces.
function legacy(s){
  game.place(s,0,0);
  delete s.turns;
  delete s.rotation;
  delete s.zone;
  s.generator=1;
  return s;
}
const campaign={completed:42,boards:{43:legacy(game.create(6,1,1))},
  free:legacy(game.create(8,2,undefined,{picture:13})),recordRun:{board:legacy(round(2))}};
const old=structuredClone(campaign);
game.migrate(campaign);
for(const [s,prev] of [[campaign.boards[43],old.boards[43]],[campaign.free,old.free],
  [campaign.recordRun.board,old.recordRun.board]]){
  assert.deepEqual(s,{...prev,generator:game.generator,rotation:false,turns:Array(s.size*s.size).fill(0),zone:null});
  assert.ok(game.canResume(s));
  assert.ok(!game.rotate(s,s.tray[0]));
  assert.ok(game.setRotation(s,true));
  assert.ok(game.rotate(s,s.tray[0]));
}
const current=structuredClone(campaign);
game.migrate(campaign);
assert.deepEqual(campaign,current);

// The previous build assigned angles automatically. Preserve progress,
// tray order and selection, and only restore angles with explicit opt-in.
const optIn=structuredClone(large);
assert.ok(game.rotate(optIn,2448));
const previous=structuredClone(optIn);
delete previous.rotation;
const oldSave={boards:{84:structuredClone(previous)},free:previous,recordRun:{board:round(1)}};
delete oldSave.recordRun.board.rotation;
game.migrate(oldSave);
for(const s of [oldSave.boards[84],oldSave.free,oldSave.recordRun.board]){
  assert.ok(game.canResume(s));
  assert.equal(s.rotation,false);
  assert.ok(s.turns.every(turn=>turn===0));
}
assert.deepEqual(previous,{...optIn,rotation:false,turns:Array(2500).fill(0)});
const manual=structuredClone(optIn);
game.migrate({boards:{84:optIn}});
assert.deepEqual(optIn,manual);
console.log('Jigsaw campaign, cuts, rotation, regions, scoring, save migration and record rounds passed');
