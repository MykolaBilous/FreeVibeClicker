import assert from 'node:assert/strict';
import {campaignBoard,campaignLength,lastOpenLevel} from '../app/src/main/assets/shared/campaign.js';
import {campaignStars} from '../app/src/main/assets/shared/campaign-stars.js';
import {patterns} from '../app/src/main/assets/games/mosaic/patterns.js';
import {layout,pigment,position} from '../app/src/main/assets/games/mosaic/art.js';
import * as mosaic from '../app/src/main/assets/games/mosaic/model.js';

const {create,progress,colorOf,left,current,paint,undo,canResume,score,migrate}=mosaic;
const saved=s=>JSON.parse(JSON.stringify(s));

function finish(s){
  const original=saved(s);
  const total=s.zones.length;
  assert.deepEqual(progress(s),[0,total]);
  assert.equal(new Set(s.zones).size,total);
  assert.deepEqual(new Set(s.colors),new Set(s.zones.map(i=>colorOf(s,i))));
  assert.equal(new Set(s.colors).size,s.colors.length);
  assert.deepEqual(left(s,'unknown'),[]);
  for(const color of s.colors){
    const targets=s.zones.filter(i=>colorOf(s,i)===color);
    assert.equal(current(s),color);
    assert.deepEqual(left(s,color),targets);
    // A color can be filled in any order. It stays active until its last pane.
    for(const i of targets.reverse()){
      assert.equal(current(s),color);
      assert.equal(paint(s,i),true);
      assert.equal(paint(s,i),false);
      assert.equal(left(s,color).includes(i),false);
      assert.deepEqual(progress(s),[s.moves,total]);
      assert.equal(score(s),3);
    }
    assert.deepEqual(left(s,color),[]);
  }
  assert.equal(current(s),undefined);
  assert.deepEqual(progress(s),[total,total]);
  assert.equal(mosaic.cost(s),mosaic.limit(s));
  for(const i of [...s.history].reverse()) assert.equal(undo(s),i);
  assert.equal(undo(s),undefined);
  assert.deepEqual(s,original);
}

const pages=new Set();
for(let level=1;level<=campaignLength;level++){
  const s=campaignBoard(mosaic,level);
  assert.equal(s.pattern,(level-1)%patterns.length);
  assert.equal(s.variant,Math.floor((level-1)/patterns.length));
  pages.add(s.pattern+'-'+s.variant);
  assert.equal(mosaic.range.allows(s.size),level<=lastOpenLevel);
  assert.ok(paint(s,s.zones[0]));
  const before=saved(s);
  assert.equal(canResume(before),level<=lastOpenLevel);
  assert.deepEqual(s,before,'Resume validation must leave a save unchanged');
  assert.equal(undo(s),s.zones[0]);
  finish(s);
}
assert.equal(pages.size,campaignLength);

// Inspect every numbered region at full difficulty on small portrait and
// landscape canvases. Each needs its own readable badge and matching swatch.
assert.equal(patterns.length,25);
for(const [pattern,art] of patterns.entries()){
  assert.ok(art.uk && art.en && art.uk!==art.en);
  const zones=[];
  for(const [i,layer] of art.layers.entries()){
    assert.ok(layer.length===2 || layer.length===4,art.en);
    const [key,path,x,y]=layer;
    assert.match(path,/^M/);
    assert.doesNotMatch(path,/NaN|undefined|Infinity/);
    for(let variant=0;variant<4;variant++){
      assert.match(pigment(key.replace(/^!/,''),variant),/^#(?:[\da-f]{3}|[\da-f]{6}|[\da-f]{8})$/i,art.en);
    }
    if(layer.length===2) continue;
    assert.match(key,/^[A-Z]$/);
    assert.ok(Number.isFinite(x) && Number.isFinite(y),art.en);
    zones.push(i);
  }
  const full=create(mosaic.range.open.at(-1),18,null,{pattern});
  assert.deepEqual(new Set(full.zones),new Set(zones));
  assert.ok(full.colors.length>=3,art.en);
  for(const [w,h] of [[320,400],[426,320]]){
    const {board,clip,swatches}=layout(w,h,full);
    assert.deepEqual(swatches.map(b=>b.color),full.colors);
    for(const {x,y,w:size} of swatches){
      assert.ok(size>=44 && Math.min(x,w-x,y,h-y)>=size/2,art.en);
    }
    const r=board.w*.046;
    const centers=[];
    for(const i of zones){
      const {x,y}=position(board,art.layers[i]);
      assert.ok(x-r>=clip.x && x+r<=clip.x+clip.w && y-r>=clip.y && y+r<=clip.y+clip.h,art.en);
      for(const p of centers) assert.ok(Math.hypot(x-p.x,y-p.y)>2*r+2,art.en+' badges overlap');
      centers.push({x,y});
    }
  }
  let previous=[];
  for(const size of mosaic.range.open){
    const s=create(size,18,null,{pattern});
    assert.equal(s.pattern,pattern);
    assert.deepEqual(s.options,{pattern});
    assert.deepEqual(create(size,s.seed,null,s.options),s);
    assert.ok(previous.every(i=>s.zones.includes(i)),art.en+' lost a region on higher difficulty');
    previous=s.zones;
    assert.ok(canResume(saved(s)));
    finish(s);
  }
}
for(const size of mosaic.range.open){
  for(const seed of [0,37,0xffffffff]){
    const s=create(size,seed);
    assert.equal(s.options,null);
    assert.deepEqual(create(size,seed),s);
    assert.ok(canResume(saved(s)));
    finish(s);
  }
}
for(const pattern of [-1,1.5,patterns.length]) assert.deepEqual(create(2,18,null,{pattern}),create(2,18));

// On the kitten the heart comes first, then the ears and paws. Starting
// another color is free. Returning to a partly painted color costs one star.
const kitten=campaignBoard(mosaic,1);
assert.deepEqual(kitten.colors,['R','P','W']);
assert.deepEqual(kitten.colors.map(c=>left(kitten,c).length),[1,2,2]);
const [heart]=left(kitten,'R'),[ear,ear2]=left(kitten,'P'),[paw,paw2]=left(kitten,'W');
const unpainted=saved(kitten);
const detail=patterns[kitten.pattern].layers.findIndex(layer=>layer.length===2);
const colored=patterns[kitten.pattern].layers.findIndex(layer=>layer.length===4 && layer[0]==='O');
for(const i of [-1,null,undefined,ear+.5,String(ear),detail,colored]){
  assert.equal(paint(kitten,i),false);
}
assert.deepEqual(kitten,unpainted);
for(const [zone,next,stars] of [[ear,'P',3],[paw,'W',3],[ear2,'R',2],[paw2,'R',1],[heart,undefined,1]]){
  assert.ok(paint(kitten,zone));
  assert.equal(current(kitten),next);
  assert.equal(score(kitten),stars);
  assert.equal(mosaic.cost(kitten),stars);
}
for(const stars of [1,2,3]){
  undo(kitten);
  assert.equal(score(kitten),stars);
}
assert.ok(canResume(saved(kitten)));
for(const bad of [null,{},...[
  {generator:1},{pattern:-1},{options:{pattern:-1}},{variant:3},{seed:-1},{seed:0x100000000},
  {size:0},{level:lastOpenLevel+1},{zones:[]},{colors:[]},{moves:1},{history:null},
  {history:[ear,ear]},{history:[ear,null]},{history:[ear,-1]},{history:[ear,{from:[0],to:[1]}]}
].map(change=>({...kitten,...change}))]) assert.equal(canResume(bad),false);

// Color the entire sunflower one pane per color at a time. The score has
// a floor of one star even after several switches back to unfinished colors.
const mixed=create(6,18,null,{pattern:1});
while(current(mixed)){
  for(const color of mixed.colors){
    const [next]=left(mixed,color);
    if(next!=null) assert.ok(paint(mixed,next));
  }
}
assert.equal(score(mixed),1);
assert.deepEqual(progress(mixed),[mixed.zones.length,mixed.zones.length]);

// An old tray move has no corresponding pane. Keep earned stars, progress,
// builder settings and any new-format boards alongside legacy records.
const old={generator:1,size:4,seed:37,options:{pattern:6},moves:1,history:[{from:[0],to:[1]}]};
const campaign={completed:7,stars:{1:3,2:2},boards:{1:saved(kitten),8:saved(old)},free:saved(old)};
migrate(campaign);
assert.deepEqual(campaign,{completed:7,stars:{1:3,2:2},boards:{1:kitten},free:create(4,37,null,{pattern:6})});
assert.ok(paint(campaign.free,campaign.free.zones[0]));
const migrated=saved(campaign);
migrate(campaign);
assert.deepEqual(campaign,migrated);
const stars=campaignStars(campaign,score);
for(const i of [ear2,paw2,heart]) paint(kitten,i);
assert.equal(stars.finish(1,kitten),1);
assert.equal(stars.best(1),3);
assert.equal(stars.best(2),2);
console.log('Mosaic illustrations, badges, campaign, painting, scoring, undo and legacy saves passed');
