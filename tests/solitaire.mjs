import assert from 'node:assert/strict';
import {campaignBoard,lastOpenLevel} from '../app/src/main/assets/shared/campaign.js';
import {nextRound,validRun} from '../app/src/main/assets/shared/record-run.js';
import {rules,create,play,legal,hint,progress,undo,capacity,finishMoves,movable,touchMoves,
  HOME,STOCK,WASTE,CELL,DONE} from '../app/src/main/assets/games/solitaire/model.js';
import {layout} from '../app/src/main/assets/games/solitaire/art.js';

const won=s=>progress(s)[0]===progress(s)[1];
const decks=s=>s.piles.flat().sort((a,b)=>a-b);
function checkLayout(s,width,height){
  const board=layout(s,width,height);
  board.slots.forEach((slot,i)=>{
    const {x,y,w,h}=board.rect(i);
    assert.ok(x>=0 && y>=0 && x+w<=width && y+h<=height-30);
    assert.equal(board.hit(x+w/2,y+h/2).i,i);
    if(i>=HOME) return;
    for(let n=2;n<=movable(s,i);n++){
      const card=board.rect(i,s.piles[i].length-n);
      assert.equal(board.hit(x+w/2,card.y+card.step/2).n,n);
    }
  });
}

for(const id of ['klondike','freecell','spider']){
  const model=rules(id);
  for(const size of model.range.open){
    const s=model.create(size,0);
    assert.deepEqual(s,model.create(size,0));
    assert.notDeepEqual(s.piles,model.create(size,1).piles);
    assert.ok(model.canResume(s));
    assert.equal(s.piles[STOCK].length,id==='klondike' ? 24 : id==='spider' ? 50 : 0);
    const expected=Array.from({length:id==='spider' ? 104 : 52},(_,i)=>i%(id==='spider' ? size*13 : 52));
    assert.deepEqual(decks(s),expected.sort((a,b)=>a-b));
    assert.deepEqual(s.piles.slice(0,s.hidden.length).map(p=>p.length),
      id==='freecell' ? [7,7,7,7,6,6,6,6] : id==='spider' ? [6,6,6,6,5,5,5,5,5,5] : [1,2,3,4,5,6,7]);
    assert.deepEqual(s.hidden,s.hidden.map((_,i)=>id==='freecell' ? 0 : s.piles[i].length-1));
    assert.equal(model.canResume({...s,hints:-1}),false);
    assert.equal(model.canResume({...s,moves:1,history:[[2,35,0]]}),false);
    assert.equal(model.canResume({...s,piles:[]}),false);
    for(const [hints,rating] of [[3,3],[4,2],[7,1]]) assert.equal(model.score({hints}),rating);
  }
  // Replay every open level, including stock deals, flips and completed suits.
  for(let level=1;level<=lastOpenLevel;level++){
    const s=campaignBoard(model,level), deck=decks(s);
    if(id==='klondike') assert.equal(s.size,3);
    assert.equal(model.canResume(s),true);
    assert.deepEqual(deck,decks(model.create(s.size,0)));
    let auto=false;
    while(!won(s)){
      if(s.moves>350) assert.fail(id+' cycle at level '+level);
      if(level%14===1){
        checkLayout(s,318,377);
        checkLayout(s,428,314);
      }
      const next=hint(s);
      const stockBefore=s.piles[STOCK].length;
      if(next?.length===3){
        const [from,to,n]=next;
        assert.equal(touchMoves(s,from,n).get(to),n);
        // Occupied columns and king-only gaps admit just one run length.
        if(s.piles[to].length || id==='klondike') assert.equal(touchMoves(s,from,1).get(to),n);
      }
      const finish=finishMoves(s);
      if(finish){
        auto=true;
        const test=structuredClone(s);
        for(const m of finish) assert.ok(play(test,m));
        assert.ok(won(test));
      }
      assert.ok(play(s,next),id+' level '+level+' move '+s.moves+' '+next);
      if(id==='klondike' && next[0]===STOCK && stockBefore){
        assert.equal(s.wasteCount,Math.min(3,stockBefore));
        assert.equal(s.piles[STOCK].length,Math.max(0,stockBefore-3));
      }
      if(s.moves===6 || won(s)){
        const saved=JSON.parse(JSON.stringify(s));
        assert.equal(model.canResume(saved),true);
        assert.ok(undo(saved));
        assert.ok(play(saved,next));
        assert.deepEqual(saved,s);
      }
    }
    assert.ok(id==='spider' || auto);
    assert.deepEqual(decks(s),deck);
  }
}

{
  const model=rules('klondike');
  assert.deepEqual(model.range.open,[3,1]);
  let run;
  for(let i=0;i<50;i++){
    run=nextRound(model.range.record,run);
    assert.equal(run.size,3);
  }
  // An upgrade must preserve both the original draw and a move using it.
  const old=create('klondike',1,4,1);
  assert.ok(play(old,[STOCK]));
  assert.ok(play(old,[WASTE,HOME+3,1]));
  const current=structuredClone(old.piles);
  const save={boards:{1:old,2:create('klondike',1,24,2)},free:create('klondike',1,37),
    recordRun:{...run,size:1,board:create('klondike',1,run.seed)}};
  model.migrate(save);
  assert.equal(save.boards[2],undefined);
  assert.equal(save.free.size,3);
  assert.ok(validRun(save.recordRun,model.range.record));
  assert.equal(save.recordRun.streak,run.streak);
  assert.equal(save.recordRun.board.size,3);
  assert.equal(old.size,3);
  assert.ok(model.canResume(old));
  assert.deepEqual(old.piles,current);
  assert.ok(play(old,[STOCK]));
  assert.equal(old.wasteCount,3);
  assert.ok(model.canResume(old));
  assert.ok(undo(old));
  assert.deepEqual(old.piles,current);
  assert.ok(undo(old));
  assert.equal(old.wasteCount,1);
  assert.ok(undo(old));
  assert.ok(play(old,[STOCK]));
  assert.equal(old.wasteCount,3);
  assert.ok(model.canResume(old));
  // A deliberate builder choice after the update survives future launches.
  save.free=create('klondike',1,17);
  model.migrate(save);
  assert.equal(save.free.size,1);
}
// The same endgame requires recycling the waste in draw-one, but a
// draw-three packet keeps the jack buried. Even the playable king must
// stay put unless the entire finish has been verified.
for(const size of [1,3]){
  const s=create('klondike',size,42);
  s.hidden.fill(0);
  for(const pile of s.piles) pile.length=0;
  for(const [i,count] of [10,12,13,13].entries()){
    s.piles[HOME+i]=Array.from({length:count},(_,j)=>13*i+j);
  }
  s.piles[0]=[25];
  s.piles[WASTE]=[10,11,12];
  s.wasteCount=size;
  const before=structuredClone(s);
  const moves=finishMoves(s);
  assert.deepEqual(s,before);
  if(size===3){
    assert.equal(moves,null);
  }else{
    assert.ok(moves.some(([from])=>from===STOCK));
    for(const move of moves) assert.ok(play(s,move));
    assert.ok(won(s));
    assert.equal(finishMoves(s),null);
  }
}
// Only the newest packet should fan out, and only its top card plays.
for(const size of [1,3]){
  const s=create('klondike',size,77);
  const stock=s.piles[STOCK].slice();
  assert.ok(play(s,[STOCK]));
  assert.equal(s.piles[WASTE].at(-1),stock.at(-size));
  while(s.piles[STOCK].length){
    assert.ok(play(s,[STOCK]));
    assert.equal(s.wasteCount,size);
    assert.equal(movable(s,WASTE),1);
    const table=layout(s,358,529);
    const r=table.slots[WASTE];
    assert.equal(table.hit(r.x+4,r.y+10).n,size);
    assert.equal(table.hit(table.rect(WASTE).x+4,r.y+10).n,1);
  }
  assert.ok(play(s,[STOCK]));
  assert.equal(s.wasteCount,0);
  assert.deepEqual(s.piles[STOCK],stock);
  assert.ok(undo(s));
  assert.equal(s.piles[WASTE].length,24);
}
// Playing one or two cards before recycling leaves a short final packet.
for(const taken of [1,2]){
  const s=create('klondike',3,20);
  play(s,[STOCK]);
  for(const to of [1,6].slice(0,taken)) assert.ok(play(s,[WASTE,to,1]));
  assert.equal(s.wasteCount,3-taken);
  while(s.piles[STOCK].length) assert.ok(play(s,[STOCK]));
  assert.ok(play(s,[STOCK]));
  assert.equal(s.piles[STOCK].length,24-taken);
  for(let i=0;i<7;i++) assert.ok(play(s,[STOCK]));
  const before=structuredClone(s);
  assert.ok(play(s,[STOCK]));
  assert.equal(s.wasteCount,3-taken);
  assert.equal(s.piles[STOCK].length,0);
  const legacy=structuredClone(s);
  delete legacy.wasteCount;
  assert.ok(rules('klondike').canResume(legacy));
  assert.deepEqual(legacy,s);
  assert.ok(undo(legacy));
  assert.deepEqual(legacy,before);
}
{
  const s=create('klondike',1,47);
  s.hidden.fill(0);
  s.piles[0]=[12,24]; // black king, red queen
  s.piles[1]=[];
  assert.ok(legal(s,[0,1,2]));
  assert.ok(!legal(s,[0,1,1]));
  s.piles[2]=[38];
  assert.ok(legal(s,[0,2,1]));
  assert.equal(touchMoves(s,0,1).get(1),2);
  assert.equal(touchMoves(s,0,1).get(2),1);
  assert.ok(!touchMoves(s,0,2).has(2),'An explicit group must never be split');
  s.hidden[0]=1;
  assert.ok(!touchMoves(s,0,1).has(1),'Never pick up a hidden king');
  s.hidden[0]=0;
  s.piles[2]=[25];
  assert.ok(!legal(s,[0,2,1]));
  s.piles[2]=[0];
  assert.ok(!legal(s,[2,HOME+1,1]));
  assert.ok(play(s,[2,HOME,1]));
  s.piles[2]=[14];
  assert.ok(play(s,[HOME,2,1]));
}
{
  const s=create('freecell',4,18);
  s.piles[0]=[5,17,3,15,1,13];
  s.piles[1]=[];
  assert.equal(capacity(s,1),5);
  assert.equal(capacity(s,2),10);
  assert.ok(!legal(s,[0,1,6]));
  assert.equal(touchMoves(s,0,1).get(1),1);
  assert.ok(!touchMoves(s,0,6).has(1));
  assert.ok(legal(s,[0,1,5]));
  s.piles[2]=[];
  assert.ok(legal(s,[0,1,6]));
  s.piles[3]=[19]; // red seven accepts the entire six-card run
  assert.equal(touchMoves(s,0,3).get(3),6,'A grip in the middle can move the full run');
  assert.equal(touchMoves(s,0,3).get(1),3,'A blank lane respects the chosen length');
  assert.ok(!touchMoves(s,0,3).has(CELL),'A grip on a run never moves just one card');
  for(const [w,h] of [[318,377],[428,314]]){
    const board=layout(s,w,h), options=touchMoves(s,0,3);
    const lane=i=>board.x(i)+board.w/2;
    assert.equal(board.target(lane(1),h-40,options),1);
    assert.equal(board.target(lane(3),h-40,options),3);
    assert.equal(board.target(lane(0),h-40,options),undefined);
    assert.equal(board.target(lane(0),board.top+board.h+6,touchMoves(s,0,1)),CELL);
  }
  assert.ok(!legal(s,[0,CELL,2]));
  assert.ok(play(s,[0,CELL,1]));
  assert.ok(!legal(s,[0,CELL,1]));
  assert.ok(play(s,[CELL,HOME+1,1]));
  assert.ok(!legal(s,[HOME+1,CELL,1]));
}
{
  const s=create('spider',2,73);
  s.hidden.fill(0);
  s.piles[0]=[5,17,16];
  assert.equal(movable(s,0),2);
  s.piles[1]=[5];
  s.piles[2]=[6];
  assert.equal(touchMoves(s,0,1).get(1),2);
  assert.ok(!touchMoves(s,0,1).has(2),'Mixed-suit runs cannot travel as a group');
  assert.ok(play(s,[0,1,2]));
  s.piles[2]=[];
  assert.ok(!legal(s,[STOCK]));
  s.piles[2]=[12];
  for(const i of [3,4]){
    s.piles[i]=[1,12,11,10,9,8,7,6,5,4,3,2,1];
    s.hidden[i]=1;
    s.piles[STOCK][s.piles[STOCK].length-i-1]=0;
  }
  assert.ok(play(s,[STOCK]));
  assert.equal(s.piles[DONE].length,26);
  assert.deepEqual(s.hidden.slice(3,5),[0,0]);
}
console.log('Solitaire rules, mobile layouts, saves and 252 campaign solutions passed.');
