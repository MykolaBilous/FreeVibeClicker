import assert from 'node:assert/strict';
import {campaignBoard,campaignLength,lastOpenLevel,sizeRange} from '../app/src/main/assets/shared/campaign.js';
import {baseSeed,createGame,hint,LEVELS,play,SIZE,validGame} from '../app/src/main/assets/games/aurora/model.js';

assert.equal(LEVELS.length,campaignLength);
const original=createGame(1,0);
assert.equal(original.seed,0);
assert.deepEqual(original,createGame());
assert.notDeepEqual(original.board,createGame(1,1).board);
assert.throws(()=>createGame(0),RangeError);
assert.throws(()=>createGame(campaignLength+1),RangeError);
Object.freeze(original.board);
Object.freeze(original.goals);
Object.freeze(original.frost);
for(const attempt of [[0],[0,1],[0,2],[7,8],[0,-1],[63,64],[1.5,2.5],[1,2,true]]){
  assert.equal(play(original,...attempt),null);
}

// Visible, deterministic openings for the four kinds of created boosts.
for(const [seed,from,to,boost] of [[0,28,36,5],[2,54,55,6],[7,35,36,7],[3,51,59,8]]){
  const start=createGame(1,seed);
  const {game,frames}=play(start,from,to);
  assert.equal(game.moves,1);
  assert.equal(frames[0].type,'swap');
  assert.equal(frames[0].board[to],start.board[from]);
  assert.equal(frames[1].type,'clear');
  assert.equal(frames[1].board[to],boost);
  assert.equal(frames[2].type,'fall');
  assert.deepEqual(frames.at(-1).board,game.board);
  assert.deepEqual(frames.at(-1).goals,game.goals);
  assert.ok(validGame(game));
}

const first=play(original,...hint(original));
const restored=JSON.parse(JSON.stringify(first.game));
assert.ok(validGame(restored));
assert.deepEqual(play(restored,...hint(restored)),play(first.game,...hint(first.game)));
for(const patch of [{board:[]},{moves:-1},{limit:99},{level:0},{seed:-1},{goals:{0:-1,2:1}},
  {status:'won'},{hammer:2},{frost:Array(64).fill(1)},{board:Array(64).fill(1)}]){
  assert.equal(validGame({...original,...patch}),false);
}
assert.equal(validGame(null),false);

// A rocket can fire another rocket, while an intentional double swap
// fuses its two charges. Overlap clears each cell just once.
const chain=createGame();
chain.board[25]=5;
chain.board[29]=6;
const cross=play(chain,25).frames[0];
assert.equal(cross.removed.length,15);
assert.deepEqual(cross.fired,[{index:25,kind:5},{index:29,kind:6}]);
for(const [a,b,area] of [[5,5,15],[6,7,39],[7,7,25],[8,8,64]]){
  const start=createGame();
  start.board[26]=a;
  start.board[27]=b;
  const {frames}=play(start,26,27);
  assert.equal(new Set(frames[1].removed).size,area);
  assert.equal(frames[1].removed.length,area);
}
const prism=createGame();
prism.board[27]=8;
const selected=prism.board[28];
const byColor=play(prism,27,28).frames[1];
assert.equal(byColor.removed.length,1+prism.board.filter(k=>k===selected).length);
assert.ok(!byColor.board.includes(selected));

const wood=createGame(5);
const crate=wood.board.indexOf(9);
assert.equal(play(wood,crate,crate-1),null);
const smashed=play(wood,crate,crate,true);
assert.equal(smashed.game.moves,0);
assert.equal(smashed.game.hammer,0);
assert.equal(smashed.frames[0].goals[9],wood.goals[9]-1);
assert.equal(play(smashed.game,0,0,true),null);
const iced=createGame(9);
const ice=iced.frost.indexOf(1);
const broken=play(iced,ice,ice,true).frames[0];
assert.equal(broken.frost[ice],0);
assert.equal(broken.goals[11],iced.goals[11]-1);

// A lantern survives the blast. The wood stops its fall, then opening
// the lane drops the lantern through the bottom exit on a separate wave.
const rescue=createGame(14);
const lantern=rescue.board.indexOf(10);
assert.equal(play(rescue,lantern,lantern,true),null);
const lane=lantern%SIZE;
const rocket=lane+SIZE*2;
rescue.board[rocket]=6;
const exit=play(rescue,rocket);
assert.equal(exit.frames[0].board[lantern],10);
assert.ok(exit.frames[0].removed.some(i=>rescue.board[i]===9));
assert.equal(exit.frames[1].board[56+lane],10);
assert.equal(exit.frames[2].goals[10],rescue.goals[10]-1);
const bottom=56+lane;
const blocked=play(rescue,bottom,bottom,true);
assert.equal(blocked.frames[1].board[lantern],10);
assert.deepEqual(blocked.frames[1].drops,[{from:lane-SIZE,to:bottom,top:7}]);
assert.ok(validGame(blocked.game));

const dead=createGame();
dead.board=dead.board.map((_,i)=>(i%SIZE+Math.floor(i/SIZE))%4);
assert.equal(hint(dead),null);
const fresh=play(dead,0,0,true);
assert.equal(fresh.frames.at(-1).type,'shuffle');
assert.ok(hint(fresh.game));
assert.equal(fresh.game.moves,0);

const lastMove={...original,moves:original.limit-1};
const lost=play(lastMove,28,36).game;
assert.equal(lost.status,'lost');
assert.equal(hint(lost),null);
assert.equal(play(lost,0,0,true),null);
const target=original.board[28];
const won=play({...lastMove,goals:{0:0,2:0,[target]:1}},28,36).game;
assert.equal(won.status,'won');
assert.equal(hint(won),null);
assert.equal(play(won,28,36),null);

// Verify actual routes through all campaign deals. If the straightforward
// strategy fails, try opening the board with the one free hammer strike.
const range=sizeRange(LEVELS.map((_,i)=>i+1),lastOpenLevel);
const campaign={baseSeed,range,create:createGame};
for(let level=1;level<=campaignLength;level++){
  const start=campaignBoard(campaign,level);
  assert.equal(start.level,level);
  assert.ok(validGame(start));
  assert.ok(validGame(createGame(level,0xffffffff)));
  let game;
  for(let cell=SIZE*SIZE;cell>=0;cell--){
    game=cell===SIZE*SIZE ? start : play(start,cell,cell,true)?.game;
    if(!game) continue;
    while(game.status==='playing'){
      const action=hint(game);
      assert.ok(action);
      const next=play(game,...action);
      assert.equal(next.game.moves,game.moves+1);
      assert.ok(validGame(next.game));
      game=next.game;
    }
    if(game.status==='won') break;
  }
  assert.equal(game?.status,'won','Reachable targets on level '+level);
}
console.log('Aurora Lights swaps, cascades, saves, boosts and 100 campaign solutions passed.');
