import assert from 'node:assert/strict';
import {seededRandom} from '../app/src/main/assets/random.js';
import {campaignBoard,campaignLength,lastOpenLevel} from '../app/src/main/assets/shared/campaign.js';
import {patterns} from '../app/src/main/assets/games/mosaic/patterns.js';
import {numbers} from '../app/src/main/assets/games/mosaic/art.js';
import * as mosaic from '../app/src/main/assets/games/mosaic/model.js';

const {create,progress,play,group,destinations,hint,undo,canResume,score,limit}=mosaic;
const saved=s=>JSON.parse(JSON.stringify(s));
const inventory=cells=>cells.filter(Boolean).sort().join('');

function finish(s){
  const [,total]=progress(s);
  for(let step=hint(s);step;step=hint(s)){
    assert.ok(s.moves<2*total,'A gem can be parked and locked at most once');
    const [from,to]=step;
    assert.ok(group(s,from).length && destinations(s,from).includes(to));
    const move=play(s,from,to);
    assert.ok(move.from.length>0);
    assert.equal(move.from.length,move.to.length);
    assert.ok(move.to.every(i=>i>=s.target.length || s.cells[i]===s.target[i]));
  }
  assert.deepEqual(progress(s),[total,total]);
  assert.deepEqual(s.cells.slice(0,s.target.length),s.target);
  assert.ok(s.cells.slice(s.target.length).every(color=>color===null));
}

const boards=new Set();
for(let level=1;level<=campaignLength;level++){
  const s=campaignBoard(mosaic,level);
  const original=saved(s);
  const [done,total]=progress(s);
  const digits=numbers(s.target);
  const colors=[...new Set(s.target)].filter(c=>c!=='.');
  assert.ok(colors.every(c=>Number.isInteger(digits[c]) && digits[c]>0));
  assert.equal(new Set(colors.map(c=>digits[c])).size,colors.length);
  assert.deepEqual(mosaic.placements(s),[0,total-done]);
  assert.equal(mosaic.range.allows(s.size),level<=lastOpenLevel);
  assert.equal(s.pattern,(level-1)%patterns.length);
  assert.ok(done>0 && done<total);
  if(level===1) assert.ok(total-done>=16 && total-done<=25);
  assert.equal(s.cols*s.rows,s.target.length);
  assert.equal(inventory(s.cells),inventory(s.target));
  boards.add(s.cells.join(''));
  const step=hint(s);
  assert.deepEqual(s,original,'Getting a hint must not change the board');
  play(s,...step);
  assert.deepEqual(mosaic.placements(s),[0,total-done],'The tray only parks gems');
  assert.equal(canResume(saved(s)),level<=lastOpenLevel);
  finish(s);
  assert.deepEqual(mosaic.placements(s),[total-done,total-done]);
  assert.equal(s.moves,s.par);
  assert.equal(score(s),3);
  while(s.moves) assert.equal(undo(s),'undo');
  assert.deepEqual(mosaic.placements(s),[0,total-done]);
  assert.deepEqual(s,original);
}
assert.equal(boards.size,campaignLength);

// Any mix of legal moves, including filling the tray, can be finished by hints.
const random=seededRandom(294);
for(const size of mosaic.range.open){
  for(const seed of [0,37,0xffffffff]){
    const s=create(size,seed);
    assert.deepEqual(s,create(size,seed));
    for(let n=0;n<20 && hint(s);n++){
      const start=random(s.cells.length);
      for(let j=0;j<s.cells.length;j++){
        const from=(start+j)%s.cells.length;
        const targets=destinations(s,from);
        if(!targets.length) continue;
        assert.ok(play(s,from,targets[random(targets.length)]));
        break;
      }
      assert.equal(inventory(s.cells),inventory(s.target));
    }
    assert.ok(canResume(saved(s)));
    finish(s);
  }
}

for(const [pattern,art] of patterns.entries()){
  assert.ok(art.en && art.uk);
  assert.ok(art.rows.every(row=>row.length===art.rows[0].length && /^[.KWRPOYGTBVLC]+$/.test(row)));
  const s=create(2,18,undefined,{pattern});
  assert.equal(s.pattern,pattern);
  assert.deepEqual(s.options,{pattern});
  assert.ok(canResume(saved(s)));
  assert.deepEqual(create(s.size,s.seed,undefined,s.options),s);
}
assert.deepEqual(create(2,18,undefined,{pattern:-1}),create(2,18));

const sample={cols:3,target:[...'RRRGGG'],cells:[...'GGGRRR',null,null],history:[],moves:0};
const start=saved(sample);
for(const [a,b] of [[0,0],[0,1],[6,7],[-1,6],[0,8],[2.5,6],[2,null]]) assert.ok(!play(sample,a,b));
assert.deepEqual(sample,start);
assert.deepEqual(play(sample,2,7),{from:[2,1],to:[7,6],color:'G'});
assert.ok(!play(sample,7,1),'Wrong socket color');
assert.deepEqual(play(sample,3,1),{from:[3,4],to:[1,2],color:'R'});
assert.deepEqual(group(sample,2),[],'Correct gems stay locked');
assert.deepEqual(play(sample,7,3),{from:[7,6],to:[3,4],color:'G'});
finish(sample);
while(sample.moves) undo(sample);
assert.deepEqual(sample,start);
const edge={cols:4,target:[...'RRRRRRR.'],cells:[...'GRRGGRR.']};
assert.deepEqual(group(edge,3),[3],'Groups cannot wrap around the edge');
assert.deepEqual(group(edge,0),[0,4]);
assert.deepEqual(group(edge,7),[]);

const s=create(3,45);
play(s,...hint(s));
s.hints=limit(s)-s.moves;
assert.equal(score(s),3);
s.hints++;
assert.equal(score(s),2);
s.hints+=limit(s);
assert.equal(score(s),1);
assert.ok(canResume(s));
for(const bad of [null,{},...[
  {pattern:-1},{options:{pattern:-1}},{cols:0},{seed:-1},{level:100},{history:[null]},
  {history:[{from:[0],to:[1]}]},{target:[]},{cells:[]},{hints:-1},{moves:0},{par:0}
].map(change=>({...s,...change}))]) assert.ok(!canResume(bad));
console.log('Mosaic campaign, free boards, tray capacity, hints, scoring and save recovery passed');
