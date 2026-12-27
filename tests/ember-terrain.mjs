import assert from 'node:assert/strict';
import * as game from '../app/src/main/assets/games/ember/model.js';
import {heroRadius,maps,siteCount,terrain,tileSize} from '../app/src/main/assets/games/ember/terrain.js';
import {horde} from '../app/src/main/assets/games/ember/horde.js';

const {edge}=game,width=2*edge/tileSize;
function tiles(s){
  const result=[];
  terrain(s).visit(-edge,-edge,edge,edge,t=>result.push(t));
  return result;
}

// Independently flood the walkable cells, including the outer perimeter.
// Every reward has a route even with the largest enemy's collision radius.
function connected(s,walls){
  const field=terrain(s),seen=new Set(),queue=[[0,0]];
  for(let i=0;i<queue.length;i++){
    const [x,y]=queue[i];
    const id=x+width*y;
    if(seen.has(id) || field.blocked(x,y,game.radius.boss)) continue;
    seen.add(id);
    if(x+tileSize<edge) queue.push([x+tileSize,y]);
    if(x-tileSize>-edge) queue.push([x-tileSize,y]);
    if(y+tileSize<edge) queue.push([x,y+tileSize]);
    if(y-tileSize>-edge) queue.push([x,y-tileSize]);
  }
  assert.equal(seen.size+walls.length,width*width,s.map);
  for(const item of s.items){
    assert.ok(!field.blocked(item.x,item.y,32));
    checkHint(s,item);
  }
}

function checkHint(s,item){
  const field=terrain(s),path=field.route(s,item);
  assert.equal(path.at(-1),item);
  let from=s;
  for(const to of path){
    const dx=to.x-from.x,dy=to.y-from.y,steps=Math.ceil(Math.hypot(dx,dy)/2);
    for(let j=1;j<=steps;j++){
      assert.ok(!field.blocked(from.x+dx*j/steps,from.y+dy*j/steps,heroRadius),'hint leads through a wall');
    }
    from=to;
  }
  return path.length;
}

const layouts=new Set();
for(const map of maps){
  const s=game.createFree(42,{map}),field=terrain(s),walls=tiles(s);
  assert.equal(s.map,map);
  assert.equal(s.items.length,siteCount);
  assert.ok(s.items.every(i=>i.site && i.kind==='chest' && i.skill===undefined));
  assert.ok(walls.length>200);
  layouts.add(JSON.stringify(walls.map(t=>[t.x,t.y])));
  connected(s,walls);
  const other=game.createFree(91,{map});
  connected(other,tiles(other));
  assert.notDeepEqual(tiles(other),walls);
  const local=[];
  field.visit(-210,-400,210,400,t=>local.push(t));
  assert.ok(local.length && local.length<50);
  assert.ok(local.every(t=>Math.abs(t.x)<=210+tileSize/2 && Math.abs(t.y)<=400+tileSize/2));
  for(const e of s.enemies) assert.ok(!field.blocked(e.x,e.y,game.radius[e.kind]));

  // Approach the left side of a wall. Running and dashing stop at the
  // same boundary, while a diagonal input slides along it.
  const {x,y}=walls.find(t=>!(t.mask&8));
  game.start(s);
  Object.assign(s,{x:x-tileSize,y,items:[],enemies:[],next:600});
  const dash=JSON.parse(JSON.stringify(s));
  assert.deepEqual(tiles(dash),walls,'collected chests cannot move walls');
  assert.ok(game.dash(dash,1,0));
  for(let i=0;i<game.dashTime;i++) game.step(dash,1,0);
  for(let i=0;i<30;i++) game.step(s,1,0);
  assert.ok(s.x>x-tileSize && s.x<x-tileSize/2);
  assert.equal(s.x,dash.x);
  assert.equal(game.dash(s,1,0),false);
  assert.equal(s.dashCooldown,0);
  game.step(s,1,1);
  assert.equal(s.x,dash.x);
  assert.ok(s.y>y);

  for(let wave=1;wave<=8;wave++){
    Object.assign(s,{tick:game.period(s)*(wave-1)+1,next:1});
    horde(s,[]);
    for(const e of s.enemies) assert.ok(!field.blocked(e.x,e.y,game.radius[e.kind]));
  }
  assert.deepEqual(tiles(JSON.parse(JSON.stringify(s))),walls,'resume must regenerate the identical geometry');
}
assert.equal(layouts.size,8);
assert.equal(tiles({map:'open',seed:42}).length,0);

// A single obstacle separates an attacker from the hero. The boar warns
// and lands on the near side, while the boss finds a passage around it.
for(const kind of ['boar','boss']){
  const s=game.createFree(42),field=terrain(s);
  const {x,y}=tiles(s).find(t=>!t.mask);
  game.start(s);
  const e={...s.enemies[0],kind,x:x-tileSize,y,cast:kind==='boar'?1:1800};
  Object.assign(s,{x:x+tileSize,y,items:[],enemies:[e],next:1800,bolt:1800,boss:kind==='boss'});
  assert.ok(checkHint(s,e)>1,'the paused hint must bend around the obstacle');
  assert.equal(checkHint(s,{x:s.x,y:s.y+30}),1,'clear sight needs no detour');
  game.step(s,0,0);
  if(kind==='boar'){
    const mark=s.hazards.find(h=>h.kind==='mark');
    assert.ok(mark.x<x-tileSize/2 && e.rush);
    while(e.rush) game.step(s,0,0);
    assert.ok(Math.abs(mark.x-e.x)<1e-6);
  }else{
    for(let i=0;i<600 && !s.hits;i++){
      game.step(s,0,0);
      assert.ok(!field.blocked(e.x,e.y,game.radius.boss));
    }
    assert.equal(s.hits,1);
  }
}
console.log('Ember Watch eight themed layouts, accessible chests, dash collisions, enemy routes and charges passed');
