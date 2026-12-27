import assert from 'node:assert/strict';
import * as game from '../app/src/main/assets/games/ember/model.js';
import {horde} from '../app/src/main/assets/games/ember/horde.js';
import {maps} from '../app/src/main/assets/games/ember/terrain.js';

function field(map){
  const s=game.createFree(171,{map});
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

// A pre-update named pickup must turn into a choice even if the player
// had not reached the first level-up. Reopening the save must not reroll it.
const map=field();
map.items=[{kind:'skill',x:0,y:0,skill:'meteor'}];
game.migrate({boards:{},free:map});
assert.deepEqual(map.items,[{kind:'chest',x:0,y:0,site:true}]);
game.step(map,0,0);
assert.equal(map.skills.meteor,0);
assert.equal(map.stats.chests,1);
assert.equal(map.offer.length,3);
const pending=map.offer.slice();
game.migrate({boards:{},free:map});
assert.deepEqual(map.offer,pending);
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

// A map owns its local species and ruler regardless of seed or mode.
const roster={
  wood:['sprig','demon'],ruins:['idol','roots'],frost:['wisp','lich'],forge:['imp','axe'],
  fen:['toad','queen'],crypt:['shade','king'],dunes:['scarab','scorpion'],reef:['crab','kraken']
};
assert.deepEqual(new Set(maps),new Set(Object.keys(roster)));
const natives=Object.values(roster).map(([kind])=>kind);
for(const [index,place] of maps.entries()){
  const [kind,form]=roster[place];
  const s=field(place);
  s.tick=game.period(s);
  s.next=1;
  game.step(s,0,0);
  const local=s.enemies.filter(e=>natives.includes(e.kind));
  assert.deepEqual(local.map(e=>e.kind),[kind]);
  const e=local[0];
  Object.assign(e,{x:96,y:0,cast:1});
  s.enemies=local;
  game.step(s,0,0);
  assert.ok(e.cast>100 && s.hazards.length,kind+' must telegraph its attack');
  assert.ok(s.hazards.every(h=>h.kind==='orb'?h.delay>10:h.life>30));
  assert.equal(!!e.rush,kind==='scarab' || kind==='toad');
  assert.ok(game.canResume(JSON.parse(JSON.stringify(s))));

  for(const seed of [4,399]){
    const campaign=game.create(3,seed,index+1);
    game.start(campaign);
    assert.equal(campaign.map,place);
    Object.assign(campaign,{tick:game.bossTime(campaign)-1,enemies:[],next:120,bolt:120});
    game.step(campaign,0,0);
    assert.equal(campaign.enemies.find(e=>e.kind==='boss').form,form);
  }

  const run=field(place);
  run.tick=game.bossInterval-1;
  game.step(run,0,0);
  const boss=run.enemies.find(e=>e.kind==='boss');
  assert.equal(boss.form,form);
  const resumed=structuredClone(run);
  const original=resumed.enemies.find(e=>e.kind==='boss');
  original.form='demon';
  game.migrate({boards:{},free:resumed});
  assert.deepEqual(original,boss,'boss matches the map without resetting the saved encounter');
  boss.cast=1;
  game.step(run,0,0);
  if(form==='queen') assert.ok(run.enemies.some(e=>e.kind==='spider'));
  if(form==='lich') assert.ok(run.hazards.some(h=>h.kind==='orb' && h.delay>60));
  if(form==='roots') assert.equal(new Set(run.hazards.map(h=>h.duration)).size,5);
  if(form==='axe') assert.ok(boss.rush && run.hazards.some(h=>h.r>80));
  if(form==='king') assert.ok(run.enemies.some(e=>e.kind==='shade'));
  if(form==='scorpion') assert.deepEqual(run.hazards.map(h=>h.duration),[48,59,70,81,92]);
  if(form==='kraken') assert.equal(run.hazards.filter(h=>h.duration===61).length,5);
  assert.ok(game.canResume(JSON.parse(JSON.stringify(run))));
  run.hazards=[];
  boss.cast=1;
  game.step(run,0,0);
  assert.ok(run.hazards.some(h=>h.kind==='orb' && h.delay>0));
  assert.ok(game.canResume(JSON.parse(JSON.stringify(run))));
}

const run=field('reef');
let prev=0;
for(let i=0;i<6;i++){
  run.enemies=[];run.items=[];run.hazards=[];run.gems=[];run.bolts=[];
  run.tick=(i+1)*36000-2;
  run.next=100;run.bolt=100;
  game.step(run,0,0);
  assert.ok(!run.boss && !run.won);
  game.step(run,0,0);
  const boss=run.enemies.find(e=>e.kind==='boss');
  assert.equal(boss.form,'kraken');
  assert.ok(boss.max>prev && boss.max>=15000);
  prev=boss.max;
  assert.ok(run.boss && game.canResume(run));
  boss.cast=1;
  game.step(run,0,0);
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
crowded.enemies.find(e=>e.form==='demon').hp=0;
game.step(crowded,0,0);
assert.ok(crowded.boss && !crowded.won && game.canResume(crowded));
console.log('Ember Watch loot, save migration, eight local species, map bosses and repeated encounters passed');
