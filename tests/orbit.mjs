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
// Existing saves have a short field. Height adds flight distance without
// changing the tile grid, the opening target, or the speed of the ball.
const tall=campaignBoard(game,1);
delete tall.height;
assert.ok(game.canResume(tall));
const grid=structuredClone(tall.blocks);
game.resizeField(tall,600);
assert.equal(tall.height,540);
assert.equal(tall.y,485);
assert.deepEqual(tall.blocks,grid);
assert.equal(tall.speed,first.speed);
game.launch(tall);
game.advance(tall,1.25);
assert.equal(tall.drops.length,0);
game.advance(tall,.3);
assert.equal(tall.drops[0].kind,'wide');
game.collect(tall,'magnet');
Object.assign(tall,{x:tall.paddle,y:484,dx:0,dy:1});
game.advance(tall,.02);
assert.ok(tall.hold);
game.collect(tall,'split');
game.collect(tall,'guns');
game.advance(tall,.02);
assert.ok(tall.shots[0].y>470);
const volley=structuredClone(tall);
game.resizeField(tall,400);
assert.ok([tall,...tall.extras].every(b=>b.hold && b.y===345));
assert.ok(tall.shots.every(b=>b.y<=350));
game.resizeField(tall,540);
assert.deepEqual(tall,volley);
assert.ok(game.canResume(JSON.parse(JSON.stringify(tall))));
assert.ok(!game.canResume({...tall,height:0}));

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
for(const count of [3,9,27]){
  catchDrop(multi,'split');
  assert.equal(multi.extras.length+1,count);
}
Object.assign(multi,{y:game.height+7,dy:1});
game.advance(multi,.01);
assert.equal(multi.lives,3);
assert.equal(multi.extras.length,25);
assert.ok(multi.dy<0);
for(const ball of [multi,...multi.extras]) Object.assign(ball,{y:game.height+7,dy:1});
game.advance(multi,.01);
assert.equal(multi.lives,2);
assert.equal(multi.dy,0);

const sizes=flight();
assert.equal(game.ballRadius(sizes),5);
for(const [kind,expected] of [
  ['tiny',4],['tiny',3],['tiny',3],['large',4],['large',5],
  ['large',6],['large',7],['large',7],['tiny',6]
]){
  catchDrop(sizes,kind);
  assert.equal(game.ballRadius(sizes),expected);
  assert.equal(sizes.timers.tiny,undefined);
  assert.ok(game.canResume(structuredClone(sizes)));
}
Object.assign(sizes,{y:410,dy:1});
game.advance(sizes,.01);
assert.equal(sizes.ballLevel,0);

const caught=flight();
game.collect(caught,'magnet');
game.collect(caught,'split');
const [left,right]=caught.extras;
Object.assign(left,{x:100,y:220});
Object.assign(right,{x:250,y:210});
incoming(caught,caught.paddle);
assert.ok(caught.hold && game.moving(caught));
assert.ok(left.y<220 && right.y<210);
game.steer(caught,130);
assert.equal(caught.x,130);
Object.assign(left,{x:130,y:344,dy:1});
game.advance(caught,.02);
assert.equal(left.hold,true);
const lastY=right.y;
game.collect(caught,'split');
assert.equal(caught.extras.length,8);
assert.equal([caught,...caught.extras].filter(b=>b.hold).length,6);
assert.equal(caught.extras.filter(b=>b.y===lastY).length,3);
game.steer(caught,250);
game.aim(caught,.4);
game.collect(caught,'large');
const held=[caught,...caught.extras].filter(b=>b.hold);
assert.ok(held.every(b=>b.y===344 && Math.abs(b.x-250)<=caught.half));
assert.equal(new Set(held.map(b=>b.dx)).size,held.length);
assert.ok(game.canResume(JSON.parse(JSON.stringify(caught))));
const stillFlying=structuredClone(right);
game.launch(caught);
assert.ok([caught,...caught.extras].every(b=>b.dy<0 && !b.hold));
assert.deepEqual(right,stillFlying);

const last=flight();
game.collect(last,'magnet');
game.collect(last,'split');
Object.assign(last.extras[0],{x:180,y:344,dy:1});
Object.assign(last.extras[1],{y:410,dy:1});
Object.assign(last,{y:410,dy:1});
game.advance(last,.02);
assert.equal(last.lives,3);
assert.equal(last.hold,true);
assert.equal(last.extras.length,0);
game.steer(last,95);
game.launch(last);
assert.ok(last.dy<0 && last.x===95);

const legacy=flight();
delete legacy.ballLevel;
delete legacy.aim;
Object.assign(legacy,{hold:1.5,dy:0,timers:{tiny:4,magnet:8}});
assert.ok(game.canResume(legacy));
assert.equal(legacy.ballLevel,-1);
assert.equal(legacy.hold,true);
assert.equal(legacy.y,game.floor-game.ballRadius(legacy));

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
assert.equal(guard.hold,true);
game.advance(guard,15);
assert.equal(guard.dy,0,'Held balls require an explicit launch even after magnet expiry');
game.steer(guard,90);
assert.equal(guard.x,90);
game.launch(guard);
assert.ok(guard.dy<0);
assert.equal(guard.moves,1);
catchDrop(guard,'magnet');
const before=structuredClone(guard.blocks);
for(let i=0;i<10;i++){
  game.launch(guard);
  incoming(guard,guard.paddle);
}
assert.deepEqual(guard.blocks,before,'Returns alone must never clear a block');
game.launch(guard);
assert.equal(guard.hold,false);

const shooter=flight();
catchDrop(shooter,'guns');
assert.equal(shooter.shots.length,2);
const docked=flight();
game.collect(docked,'magnet');
incoming(docked,docked.paddle);
game.collect(docked,'split');
game.collect(docked,'guns');
docked.blocks=[{x:7,y:46,hp:1,kind:'plain',color:5}];
game.advance(docked,.4);
assert.equal(docked.shots.length,2);
game.steer(docked,240);
game.advance(docked,.06);
assert.deepEqual(docked.shots.map(b=>b.x),[139,221,199,281]);
assert.ok([docked,...docked.extras].every(b=>b.hold && !b.dy));
game.advance(docked,11);
assert.equal(docked.timers.guns,undefined);
assert.equal(docked.shots.length,0);
assert.ok(docked.hold);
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
  for(const kind of ['large','tiny','split']) assert.ok(board.blocks.some(b=>b.drop===kind));
  for(const w of board.walls) assert.ok(board.blocks.every(b=>b.x!==w.x || b.y>w.y));
  for(const kind of ['wide','shrink']) assert.ok(board.blocks.filter(b=>b.drop===kind).length>=2);
  layouts.add(board.blocks.map(b=>b.x+','+b.y).join(' '));
}
assert.equal(layouts.size,100);
console.log('Orbit ships, weapons, crystal tiers, obstacles, campaign progression and restore passed');
