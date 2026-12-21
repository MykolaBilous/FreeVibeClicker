import assert from 'node:assert/strict';
import * as game from '../app/src/main/assets/games/orbit/model.js';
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
fire.blocks=[{x:165,y:300,hp:1,kind:'plain'},{x:194,y:300,hp:1,kind:'plain'}];
game.collect(fire,'fire');
game.advance(fire,.14);
assert.ok(fire.dy<0);
assert.equal(fire.blocks.length,1);
assert.equal(fire.points,100);

const layouts=new Set();
for(let level=1;level<=100;level++){
  const board=campaignBoard(game,level);
  assert.ok(board.total>=50);
  assert.ok(board.blocks.every(b=>['plain','armor','bomb'].includes(b.kind)));
  for(const kind of ['wide','shrink']) assert.ok(board.blocks.filter(b=>b.drop===kind).length>=2);
  layouts.add(board.blocks.map(b=>b.x+','+b.y).join(' '));
}
assert.equal(layouts.size,100);
console.log('Orbit capsules, transformations, multiball, shield, magnet, lasers and restore passed');
