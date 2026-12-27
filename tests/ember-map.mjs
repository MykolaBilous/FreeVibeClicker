import assert from 'node:assert/strict';
import * as game from '../app/src/main/assets/games/ember/model.js';

const oldEdge=1040,{edge}=game;
assert.equal(edge,oldEdge*3);
const campaign=game.create(3,42,1),free=game.createFree(42),record=game.recordBoard({seed:42});
const items=campaign.items;
assert.equal(items.length,22);
assert.deepEqual(items.slice(0,4).map(i=>Math.round(Math.hypot(i.x,i.y))),[350,558,766,974]);
assert.ok(items.every(i=>i.kind==='chest' && i.site && !('skill' in i)));
for(const item of items.slice(4)){
  assert.ok(Math.max(Math.abs(item.x),Math.abs(item.y))<edge-100);
  assert.ok(Math.hypot(item.x,item.y)>oldEdge);
  assert.ok(items.every(i=>i===item || Math.hypot(i.x-item.x,i.y-item.y)>500));
}

// Resuming a smaller forest keeps its remaining pickups and combat stream.
for(const s of [campaign,free,record]){
  assert.deepEqual(s.items,items);
  assert.equal(s.random,602196497);
  game.start(s);
  s.items=s.items.slice(1,4);
  s.x=oldEdge;
}
const save=JSON.parse(JSON.stringify({boards:{1:campaign},free,recordRun:{board:record}}));
game.migrate(save);
for(const s of [save.boards[1],save.free,save.recordRun.board]){
  assert.ok(game.canResume(s));
  assert.deepEqual(s.items,items.slice(1,4));
  game.step(s,1,0);
  assert.ok(s.x>oldEdge);
  const far=items.at(-1);
  s.x=far.x;s.y=far.y;s.items=[far];
  const ranks={...s.skills};
  game.step(s,0,0);
  assert.deepEqual(s.skills,ranks);
  assert.equal(s.reward,'chest');
  assert.equal(s.offer.length,3);
  assert.ok(game.choose(s,s.offer[0]));
  assert.ok(game.canResume(JSON.parse(JSON.stringify(s))));
}

// At each corner, enemies still separate and the camera only visits local trees.
const visit=game.scenery(42,items);
for(const dx of [-1,1]) for(const dy of [-1,1]){
  const s=game.createFree(42);
  game.start(s);
  Object.assign(s,{x:dx*edge,y:dy*edge,tick:1,bolt:600,next:1});
  s.enemies.length=2;
  const [a,b]=s.enemies;
  a.x=b.x=s.x-dx*48;
  a.y=s.y-dy*48;b.y=a.y+1;
  assert.equal(game.dash(s,dx,dy),false);
  game.step(s,dx,dy);
  assert.equal(s.x,dx*edge);
  assert.equal(s.y,dy*edge);
  assert.ok(b.y-a.y>5);
  assert.ok(s.enemies.every(e=>Math.max(Math.abs(e.x),Math.abs(e.y))<=edge+55));
  assert.ok(game.canResume(s));
  assert.equal(game.canResume({...s,x:s.x+dx}),false);
  let count=0;
  visit(s.x-300,s.y-300,s.x+300,s.y+300,t=>{
    assert.ok(Math.abs(t.x-s.x)<540 && Math.abs(t.y-s.y)<540);
    count++;
  });
  assert.ok(count>0 && count<=16);
}
console.log('Ember Watch expanded maps, outer chests, old saves, corner crowds and camera culling passed');
