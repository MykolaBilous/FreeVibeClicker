import assert from 'node:assert/strict';
import * as game from '../app/src/main/assets/games/orbit/model.js';
import {crystal,bombColor,prismColor} from '../app/src/main/assets/games/orbit/formations.js';
import {campaignBoard} from '../app/src/main/assets/shared/campaign.js';

function flight(){
  const s=campaignBoard(game,1);
  game.launch(s);
  return s;
}
function incoming(s,x){
  Object.assign(s,{x,y:game.floor-game.ballRadius(s)-1,dx:0,dy:1});
  game.advance(s,.02);
}
function catchDrop(s,kind,x=s.paddle){
  s.drops.push({kind,x,y:game.floor-11});
  game.advance(s,.02);
}

const first=flight();
game.advance(first,1.25);
assert.equal(first.drops.length,1);
assert.equal(first.drops[0].kind,'wide');
assert.equal(first.half,48);
const s=flight();
game.steer(s,0);
catchDrop(s,'shrink',300);
assert.equal(game.shipIndex(s),2);
for(const [kind,level,half] of [
  ['shrink',-1,34],['shrink',-2,21],['shrink',-2,21],
  ['wide',-1,34],['wide',0,48],['wide',1,62],['wide',2,77],['wide',2,77],
  ['shrink',1,62],['shrink',0,48]
]){
  game.steer(s,0);
  const oldCenter=s.paddle;
  catchDrop(s,kind);
  assert.equal(s.shipLevel,level);
  assert.equal(s.half,half);
  assert.equal(game.shipIndex(s),level+2);
  assert.equal(s.paddle,Math.max(oldCenter,half));
  assert.deepEqual(s.timers,{});
  assert.ok(game.canResume(JSON.parse(JSON.stringify(s))));
}
assert.ok(!game.canResume({...s,shipLevel:3}));
catchDrop(s,'wide');
incoming(s,s.paddle+60);
assert.ok(s.dy<0);
catchDrop(s,'shrink');
catchDrop(s,'shrink');
incoming(s,s.paddle+55);
assert.ok(s.dy>0);
game.advance(s,.3);
assert.equal(s.lives,2);
assert.equal(s.half,48);
assert.deepEqual(s.drops,[]);
game.launch(s);
catchDrop(s,'heart');
assert.equal(s.lives,3);
catchDrop(s,'heart');
assert.equal(s.points,500);

const multi=flight();
for(let i=0;i<3;i++) catchDrop(multi,'split');
assert.equal(multi.extras.length,4);
Object.assign(multi,{y:game.height+7,dy:1});
game.advance(multi,.01);
assert.equal(multi.lives,3);
assert.equal(multi.extras.length,3);
assert.ok(multi.dy<0);
for(const ball of [multi,...multi.extras]) Object.assign(ball,{y:game.height+7,dy:1});
game.advance(multi,.01);
assert.equal(multi.lives,2);
assert.equal(multi.dy,0);

const guard=flight();
catchDrop(guard,'shield');
incoming(guard,20);
game.advance(guard,.2);
assert.equal(guard.shield,false);
assert.equal(guard.lives,3);
assert.ok(guard.dy<0);
catchDrop(guard,'magnet');
incoming(guard,guard.paddle);
assert.equal(guard.dy,0);
assert.ok(guard.hold>0);
game.advance(guard,2.01);
assert.ok(guard.dy<0);
assert.equal(guard.moves,1);
const before=structuredClone(guard.blocks);
for(let i=0;i<10;i++){
  game.launch(guard);
  incoming(guard,guard.paddle);
}
assert.deepEqual(guard.blocks,before,'Returns alone must never clear a block');
game.launch(guard);
assert.equal(guard.hold,0);

const shooter=flight();
catchDrop(shooter,'guns');
assert.equal(shooter.shots.length,2);
catchDrop(shooter,'tiny');
assert.ok(game.ballRadius(shooter)<game.radius);
catchDrop(shooter,'fast');
catchDrop(shooter,'slow');
assert.equal(shooter.timers.fast,undefined);
assert.ok(shooter.timers.slow);
catchDrop(shooter,'fire');
catchDrop(shooter,'split');
const copy=JSON.parse(JSON.stringify(shooter));
assert.ok(game.canResume(copy));
assert.ok(!game.canResume({...copy,extras:[{}]}));
assert.ok(!game.canResume({...copy,drops:[{x:10,y:10,kind:'invalid'}]}));
game.advance(shooter,.57);
game.advance(copy,.57);
assert.deepEqual(shooter,copy);
assert.ok(shooter.points>0);
assert.ok(shooter.timers.fire>7);
const fire=flight();
fire.blocks=[{x:165,y:300,hp:1,kind:'plain',color:5},{x:194,y:300,hp:1,kind:'plain',color:5}];
game.collect(fire,'fire');
game.advance(fire,.14);
assert.ok(fire.dy<0);
assert.equal(fire.blocks.length,1);
assert.equal(fire.points,100);

// A chip changes color, but only the last hit releases the drop and
// counts toward the level objective.
const durable=flight();
const gold={x:165,y:300,hp:4,kind:'plain',color:2,drop:'wide'};
durable.blocks=[gold];
durable.total=1;
for(const color of [3,0,5]){
  assert.equal(game.strike(durable,gold),false);
  assert.equal(gold.color,color);
  assert.deepEqual(game.progress(durable),[0,1]);
  assert.deepEqual(durable.drops,[]);
  assert.ok(game.canResume(structuredClone(durable)));
}
assert.equal(game.strike(durable,gold),true);
assert.equal(durable.drops[0].kind,'wide');
assert.deepEqual(game.progress(durable),[1,1]);

const prism=()=>({x:165,y:300,hp:1,kind:'prism',color:prismColor});
const locked=flight();
locked.blocks=[prism(),{x:136,y:300,kind:'bomb',hp:1,color:bombColor}];
game.strike(locked,locked.blocks[1]);
assert.deepEqual(locked.blocks,[prism()]);
game.advance(locked,.14);
assert.ok(locked.dy>0);
assert.deepEqual(locked.blocks,[prism()]);
assert.equal(locked.drops.length,1);
assert.equal(locked.drops[0].kind,'guns');
locked.drops[0].y=415; // missed the only capsule
game.advance(locked,.02);
game.advance(locked,.02);
assert.equal(locked.drops[0].kind,'guns');
assert.equal(locked.drops.length,1);
locked.shots.push({x:180,y:315});
game.advance(locked,.02);
assert.equal(locked.blocks.length,0);

const powered=flight();
powered.blocks=[prism()];
game.collect(powered,'fire');
game.advance(powered,.14);
assert.equal(powered.blocks.length,0);

const solid=flight();
const wall={x:165,y:300,kind:'steel'};
solid.walls=[wall];
solid.blocks=[{x:165,y:270,kind:'plain',color:5,hp:1}];
solid.total=1;
solid.shots.push({x:180,y:315});
game.collect(solid,'fire');
game.advance(solid,.14);
assert.ok(solid.dy>0);
assert.equal(solid.shots.length,0);
assert.equal(solid.blocks.length,1);
assert.equal(solid.points,0);
assert.deepEqual(solid.walls,[{x:165,y:300,kind:'steel'}]);
game.strike(solid,solid.blocks[0]);
assert.deepEqual(game.progress(solid),[1,1]);
assert.equal(solid.walls.length,1);

const layouts=new Set();
for(let level=1;level<=100;level++){
  const board=campaignBoard(game,level);
  assert.ok(board.total>=50);
  assert.ok(game.canResume(JSON.parse(JSON.stringify(board))));
  assert.ok(board.blocks.every(b=>b.kind!=='plain' || crystal[b.hp]===b.color));
  for(const [hp,start] of [[1,1],[2,2],[3,6],[4,12]]){
    assert.equal(board.blocks.some(b=>b.kind==='plain' && b.hp===hp),level>=start);
  }
  assert.equal(board.blocks.some(b=>b.kind==='bomb'),level>=3);
  assert.equal(board.blocks.some(b=>b.kind==='prism'),level>=18);
  if(level>=18) assert.ok(board.blocks.some(b=>b.drop==='guns'));
  assert.equal(board.walls.length>0,level>=25);
  assert.equal(board.total,board.blocks.length);
  for(const w of board.walls) assert.ok(board.blocks.every(b=>b.x!==w.x || b.y>w.y));
  for(const kind of ['wide','shrink']) assert.ok(board.blocks.filter(b=>b.drop===kind).length>=2);
  layouts.add(board.blocks.map(b=>b.x+','+b.y).join(' '));
}
assert.equal(layouts.size,100);
console.log('Orbit ships, weapons, crystal tiers, obstacles, campaign progression and restore passed');
