import assert from 'node:assert/strict';
import * as game from '../app/src/main/assets/games/ember/model.js';
import {skillSites,terrain} from '../app/src/main/assets/games/ember/terrain.js';

const oldEdge=1040,{edge}=game;
assert.equal(edge,oldEdge*3);
const campaign=game.create(6,42,16),free=game.createFree(42),record=game.recordBoard({seed:42});
const items=campaign.items;
assert.equal(items.length,4);
assert.deepEqual(items.map(i=>Math.round(Math.hypot(i.x,i.y))),[540,1120,1830,2650]);
assert.ok(items.every(i=>i.kind==='chest' && i.site && !('skill' in i)));
for(const item of items.slice(1)){
  assert.ok(Math.max(Math.abs(item.x),Math.abs(item.y))<edge-100);
  assert.ok(Math.hypot(item.x,item.y)>oldEdge);
  assert.ok(items.every(i=>i===item || Math.hypot(i.x-item.x,i.y-item.y)>500));
}

// Campaign tiers add one more ring at a time. Collecting the last chest
// and reloading the board must never replenish a site.
for(const [stage,limit] of [[1,1],[3,1],[4,2],[8,2],[9,3],[15,3],[16,4],[60,4]]){
  const s=game.create(game.range.stage(stage),42,stage);
  assert.deepEqual(s.items,items.slice(0,limit));
  assert.equal(s.random,campaign.random);
  game.start(s);
  for(const item of items.slice(0,limit)){
    s.x=item.x;s.y=item.y;
    game.step(s,0,0);
    assert.equal(s.reward,'chest');
    while(s.offer.length) assert.ok(game.choose(s,s.offer[0]));
  }
  const save=structuredClone({boards:{[stage]:s}});
  game.migrate(save);
  const resumed=save.boards[stage];
  assert.ok(game.canResume(resumed));
  game.step(resumed,0,0);
  assert.equal(resumed.stats.chests,limit);
  assert.ok(!resumed.items.some(i=>i.site));
}
assert.deepEqual(game.create(3,42).items,items);

// Earlier layouts cleared different paths. Keep all remaining pickups
// and their original clearances, even on the shortest campaign stage.
for(const count of [16,22]){
  const s=game.create(3,42,1);
  if(count===16) delete s.siteCount;
  else s.siteCount=count;
  s.items=skillSites(s.seed,count).map(pos=>({...pos,kind:'chest',site:true}));
  assert.deepEqual(s.items.slice(0,4).map(i=>Math.round(Math.hypot(i.x,i.y))),[350,558,766,974]);
  game.start(s);
  s.items.shift();
  const save=structuredClone({boards:{1:s}});
  game.migrate(save);
  const resumed=save.boards[1];
  assert.ok(game.canResume(resumed));
  assert.deepEqual(resumed.items,s.items);
  assert.ok(resumed.items.every(i=>!terrain(resumed).blocked(i.x,i.y,32)));
}

// All three modes use the same seeded placement and combat stream.
for(const s of [campaign,free,record]){
  assert.deepEqual(s.items,items);
  assert.equal(s.random,602196497);
  game.start(s);
  s.items=s.items.slice(1);
  s.x=oldEdge;
}
const save=JSON.parse(JSON.stringify({boards:{16:campaign},free,recordRun:{board:record}}));
game.migrate(save);
for(const s of [save.boards[16],save.free,save.recordRun.board]){
  assert.ok(game.canResume(s));
  assert.deepEqual(s.items,items.slice(1));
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
console.log('Ember Watch limited chest placements, old saves, corner crowds and camera culling passed');
