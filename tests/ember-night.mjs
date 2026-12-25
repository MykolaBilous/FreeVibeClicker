import assert from 'node:assert/strict';
import * as game from '../app/src/main/assets/games/ember/model.js';
import {horde} from '../app/src/main/assets/games/ember/horde.js';

function field(){
  const s=game.createFree(171);
  game.start(s);
  Object.assign(s,{items:[],enemies:[],next:600,bolt:600});
  return s;
}
const template=game.createFree(11).enemies[0];
const dead=(kind='slug')=>({...template,kind,hp:0,x:140,y:0});

// No sudden rushes in the opening, even when the player is leveling quickly.
const intro=field();
intro.level=6;
intro.next=1;
for(let i=1;i<game.period(intro);i++){
  intro.tick=i;
  horde(intro,[]);
  assert.ok(intro.enemies.every(e=>e.kind==='slug' && !e.rush));
}
assert.ok(intro.enemies.some(e=>e.loot==='chest'));
const variants=new Set();
for(let n=1;n<=8;n++){
  const s=field();
  s.tick=(n-1)*game.period(s)+1;
  s.next=1;
  horde(s,[]);
  variants.add(s.enemies[0].kind);
}
assert.deepEqual(variants,new Set(['slug','bone','spider','wolf','iron','boar']));

for(const [kind,delay] of [['chest',0],['shrine',2]]){
  const s=field();
  s.tick=game.period(s)*(.8+delay)-1;
  game.step(s,0,0);
  const carrier=s.enemies.find(e=>e.loot);
  assert.equal(carrier.loot,kind);
  carrier.hp=0;
  s.nextLoot=s.tick+500;
  game.step(s,0,0);
  assert.equal(s.items.length,1);
  assert.equal(s.items[0].kind,kind);
  assert.equal(s.gems[0].value,6);
  assert.equal(s.stats.chests+s.stats.shrines,0);
  Object.assign(s,{x:s.items[0].x,y:s.items[0].y});
  game.step(s,0,0);
  assert.equal(s.stats[kind==='chest'?'chests':'shrines'],1);
  assert.ok(game.canResume(s));
}

// Check unmarked kills and the drop cooldown separately from carriers.
// Use the same saved random stream for all independent trials.
const drops=field(),kinds=new Set();
let total=0;
for(let i=0;i<4000;i++){
  drops.tick=605;
  drops.enemies=[dead()];
  drops.gems=[];drops.items=[];
  drops.nextLoot=0;drops.next=30;
  game.step(drops,0,0);
  if(!drops.items.length) continue;
  total++;
  kinds.add(drops.items[0].kind);
  assert.equal(drops.nextLoot,drops.tick+900);
  drops.enemies=Array.from({length:game.enemyLimit},()=>dead());
  game.step(drops,0,0);
  assert.equal(drops.items.length,1);
}
assert.deepEqual(kinds,new Set(['chest','shrine']));
assert.ok(total>=8 && total<=36);

const map=field();
for(let rank=1;rank<=4;rank++){
  map.items=[{kind:'skill',x:0,y:0,skill:'meteor'}];
  const events=[];
  game.step(map,0,0,events);
  assert.equal(map.skills.meteor,Math.min(3,rank));
  assert.equal(map.offer.length,rank===4?3:0);
  if(rank<4) assert.ok(events.some(e=>e.kind==='skill' && e.skill==='meteor'));
  assert.equal(map.stats.chests,0);
}
assert.ok(game.canResume(map));

const old=game.create(8,31);
old.items=Array.from({length:7},(_,i)=>({x:120+i*60,y:0,kind:i<4?'chest':'shrine'}));
for(const key of ['chests','shrines','bosses']) delete old.stats[key];
for(const key of ['meteor','frostRay','hunter','armor','regen','haste']) delete old.skills[key];
for(const key of ['endless','nextLoot','meteor','frostRay']) delete old[key];
const save={boards:{},free:old};
game.migrate(save);
assert.ok(old.endless && game.canResume(old));
assert.equal(old.stats.chests,2);
assert.equal(old.stats.shrines,3);
old.items=[];
game.migrate(save);
assert.equal(old.stats.shrines,3);
assert.equal(old.stats.chests,2);

const run=field();
let prev=0;
for(const [i,form] of ['queen','lich','roots','axe','demon','queen'].entries()){
  run.enemies=[];run.items=[];run.hazards=[];run.gems=[];run.bolts=[];
  run.tick=(i+1)*36000-2;
  run.next=100;run.bolt=100;
  game.step(run,0,0);
  assert.ok(!run.boss && !run.won);
  game.step(run,0,0);
  const boss=run.enemies.find(e=>e.kind==='boss');
  assert.equal(boss.form,form);
  assert.ok(boss.max>prev && boss.max>=15000);
  prev=boss.max;
  assert.ok(run.boss && game.canResume(run));
  boss.cast=1;
  game.step(run,0,0);
  if(form==='queen') assert.ok(run.enemies.some(e=>e.kind==='spider'));
  if(form==='lich') assert.ok(run.hazards.some(h=>h.kind==='orb' && h.delay>60));
  if(form==='roots') assert.equal(new Set(run.hazards.map(h=>h.duration)).size,5);
  if(form==='axe') assert.ok(boss.rush && run.hazards.some(h=>h.r>80));
  boss.hp=0;
  game.step(run,0,0);
  assert.ok(!run.boss && !run.won && run.endless);
  assert.deepEqual(game.progress(run),[0,1]);
  assert.equal(run.stats.bosses,i+1);
  assert.ok(run.items.some(item=>item.kind==='chest'));
  assert.ok(run.gems.some(g=>g.value===40));
  assert.ok(game.canResume(JSON.parse(JSON.stringify(run))));
}
// A second boss can arrive even when the previous one survives and the
// ordinary enemy slots are full. Neither should be silently despawned.
const crowded=field();
crowded.tick=game.bossInterval-1;
game.step(crowded,0,0);
while(crowded.enemies.length<game.enemyLimit) crowded.enemies.push({...template,x:400,y:10,id:++crowded.serial});
crowded.tick=2*game.bossInterval-1;
game.step(crowded,0,0);
assert.equal(crowded.enemies.length,game.enemyLimit);
assert.equal(crowded.enemies.filter(e=>e.kind==='boss').length,2);
crowded.enemies.find(e=>e.form==='queen').hp=0;
game.step(crowded,0,0);
assert.ok(crowded.boss && !crowded.won && game.canResume(crowded));
console.log('Ember Watch wave tiers, rare and guaranteed loot, legacy counts and six endless bosses passed');
