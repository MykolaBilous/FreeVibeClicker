import assert from 'node:assert/strict';
import {seededRandom} from '../app/src/main/assets/random.js';
import {campaignBoard,campaignLength,lastOpenLevel} from '../app/src/main/assets/shared/campaign.js';
import {boards} from '../app/src/main/assets/games/mosaic/boards.js';
import * as mosaic from '../app/src/main/assets/games/mosaic/model.js';

const {create,progress,play,group,destinations,hint,undo,canResume,score,limit,migrate}=mosaic;
const saved=s=>JSON.parse(JSON.stringify(s));
const inventory=cells=>cells.filter(Boolean).sort().join('');

function checkDeal(s){
  const n=s.target.length;
  assert.equal(n,s.cols*s.rows);
  assert.equal(s.trayCols,s.size<=2 ? 10 : 12);
  assert.equal(s.cells.length,n+s.trayCols*(s.size<=2 ? 3 : 4));
  assert.equal(inventory(s.cells),inventory(s.target));
  const loose=new Set(),sizes=new Map();
  for(let i=0;i<n;i++){
    if(s.target[i]===s.cells[i] || loose.has(i)) continue;
    const patch=group(s,i);
    assert.ok(patch.length>=6 && patch.length<=s.cells.length-n,'Each opening group must fit the tray');
    for(const j of patch){
      assert.match(s.target[j],/^[ROYGTBVPWC]$/,'Decorations and outlines must stay fixed');
      assert.equal(s.cells[j],s.cells[i]);
      assert.notEqual(s.cells[j],s.target[j]);
      assert.ok(!loose.has(j));
      loose.add(j);
    }
    const color=s.cells[i];
    if(!sizes.has(color)) sizes.set(color,new Set());
    sizes.get(color).add(patch.length);
  }
  assert.ok(sizes.size>=2);
  assert.deepEqual(progress(s),[0,loose.size]);
  return [...sizes.values()].some(lengths=>lengths.size>1);
}

function finish(s,wholeGroups=false){
  let [placed,total]=progress(s);
  for(let step=hint(s);step;step=hint(s)){
    assert.ok(s.moves<2*total,'A gem can be parked and locked at most once');
    const [from,to]=step;
    const gems=group(s,from);
    assert.ok(gems.length && destinations(s,from).includes(to));
    const move=play(s,from,to);
    assert.ok(move.from.length>0);
    assert.equal(move.from.length,move.to.length);
    if(wholeGroups) assert.equal(move.from.length,gems.length,'Following the guide should keep groups intact');
    assert.ok(move.to.every(i=>i>=s.target.length || s.cells[i]===s.target[i]));
    if(to<s.target.length) placed+=move.to.length;
    assert.deepEqual(progress(s),[placed,total]);
  }
  assert.deepEqual(progress(s),[total,total]);
  assert.deepEqual(s.cells.slice(0,s.target.length),s.target);
  assert.ok(s.cells.slice(s.target.length).every(color=>color===null));
}

// The first three placements teach parking a group, uncovering matching
// sockets, and taking the parked group back out without shuffling the face.
const kitten=campaignBoard(mosaic,1);
const boardSize=kitten.target.length;
assert.equal(kitten.par,3);
assert.deepEqual(progress(kitten),[0,40]);
const initial=saved(kitten);
for(const [color,fromTray,toTray,placed] of [
  ['R',false,true,0],['O',false,false,20],['R',true,false,40]
]){
  const before=saved(kitten);
  const [from,to]=hint(kitten);
  assert.deepEqual(kitten,before,'Hints are free and leave the board untouched');
  assert.equal(kitten.cells[from],color);
  assert.equal(from>=boardSize,fromTray);
  assert.equal(to>=boardSize,toTray);
  assert.equal(play(kitten,from,to).to.length,20);
  assert.deepEqual(progress(kitten),[placed,40]);
}
assert.equal(hint(kitten),undefined);
assert.equal(score(kitten),3);
while(kitten.moves) assert.equal(undo(kitten),'undo');
assert.deepEqual(kitten,initial);

const deals=new Set(),tiers=mosaic.range.open.map(()=>[]);
for(let level=1;level<=campaignLength;level++){
  const s=campaignBoard(mosaic,level);
  const original=saved(s);
  const choice=checkDeal(s);
  if(level===2) assert.equal(s.par,4,'The second level introduces a three-color exchange');
  if(level>=3) assert.ok(choice,'Level '+level+' needs different sizes of the same color');
  if(level<=lastOpenLevel) tiers[s.size-1].push(s.par);
  assert.equal(mosaic.range.allows(s.size),level<=lastOpenLevel);
  assert.equal(s.pattern,(level-1)%boards.length);
  assert.equal(s.variant,Math.floor((level-1)/boards.length));
  deals.add(s.cells.join(''));
  play(s,...hint(s));
  assert.equal(canResume(saved(s)),level<=lastOpenLevel);
  finish(s,true);
  assert.equal(s.moves,s.par);
  assert.equal(score(s),3);
  while(s.moves) assert.equal(undo(s),'undo');
  assert.deepEqual(s,original);
}
assert.equal(deals.size,campaignLength);
const averages=tiers.map(moves=>moves.reduce((a,b)=>a+b,0)/moves.length);
assert.ok(averages[0]>=5 && averages.at(-1)>=13);
assert.ok(averages.every((n,i)=>i===0 || n>averages[i-1]),'Later tiers should take more moves on average');

// The former level 3 was a single red/white swap. Keep its in-progress
// layout and rating on resume, but give fresh starts the new exchanges.
const rocket=campaignBoard(mosaic,3);
const oldRocket=saved(rocket);
delete oldRocket.shuffleVersion;
oldRocket.par=3;
oldRocket.cells=oldRocket.target.concat(Array(30).fill(null));
for(const i of [733,734,735,736,737,769,770,771,772,773,805,806,807,808]) oldRocket.cells[i]='R';
for(const i of [747,748,749,783,784,785,819,820,821,822,855,856,857,858]) oldRocket.cells[i]='W';
assert.ok(!canResume(oldRocket));
play(oldRocket,771,oldRocket.target.length);
assert.ok(canResume(saved(oldRocket)));
assert.ok(!canResume({...oldRocket,shuffleVersion:2}));
finish(oldRocket,true);
assert.equal(oldRocket.moves,3);
assert.ok(rocket.par>oldRocket.par);

// Either white group can fill the red group's sockets. Choosing the
// smaller one first leaves a playable puzzle, including after a reload.
const red=rocket.cells.findIndex((c,i)=>c==='R' && rocket.target[i]==='W');
const small=rocket.cells.findIndex((c,i)=>c==='W' && rocket.target[i]==='B');
const parked=play(rocket,red,rocket.target.length);
const [exact]=hint(rocket);
assert.equal(group(rocket,exact).length,parked.from.length);
assert.ok(play(rocket,small,red).to.length<parked.from.length);
assert.ok(canResume(saved(rocket)));
finish(rocket);

// Check all six builder difficulties for every picture.
assert.equal(boards.length,25);
for(const [pattern,rows] of boards.entries()){
  assert.ok(rows.every(row=>row.length===rows[0].length));
  for(const size of mosaic.range.open){
    const s=create(size,18,null,{pattern});
    assert.equal(s.pattern,pattern);
    assert.deepEqual(s.options,{pattern});
    assert.deepEqual(create(s.size,s.seed,null,s.options),s);
    checkDeal(s);
    finish(s,true);
    assert.equal(s.moves,s.par);
  }
}
for(const pattern of [-1,1.5,boards.length]) assert.deepEqual(create(2,18,null,{pattern}),create(2,18));

// Hints must also work after arbitrary legal moves and partial transfers.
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

const sample={cols:3,target:[...'RRRGGG'],cells:[...'GGGRRR',null,null],history:[],moves:0};
const start=saved(sample);
for(const [a,b] of [[0,0],[0,1],[6,7],[-1,6],[0,8],[2.5,6],[2,null]]) assert.ok(!play(sample,a,b));
assert.deepEqual(sample,start);
assert.deepEqual(play(sample,2,7),{from:[2,1],to:[7,6],color:'G'});
assert.deepEqual(progress(sample),[0,6]);
assert.ok(!play(sample,7,1),'Wrong socket color');
assert.deepEqual(destinations(sample,0),[],'Full tray');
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
const diagonal={cols:3,target:[...'RRRRRRRRR'],cells:[...'GRRRGRRRG']};
assert.deepEqual(group(diagonal,8),[8,4,0]);

const s=create(3,45);
play(s,...hint(s));
assert.equal(score({...s,moves:limit(s)}),3);
assert.equal(score({...s,moves:limit(s)+1}),2);
assert.equal(score({...s,moves:limit(s)*2}),1);
assert.ok(canResume(s));
for(const bad of [null,{},...[
  {generator:1},{generator:2},{pattern:-1},{options:{pattern:-1}},{cols:0},{variant:10},
  {seed:-1},{level:100},{history:[null]},{history:[{from:[0],to:[1]}]},
  {target:[]},{cells:[]},{history:null},{moves:0},{par:0}
].map(change=>({...s,...change}))]) assert.ok(!canResume(bad));

for(const generator of [1,2]){
  const old={generator,size:4,seed:37,options:{pattern:6},moves:1};
  const campaign={completed:7,stars:{1:3,2:2},boards:{1:saved(kitten),8:saved(old)},free:saved(old)};
  migrate(campaign);
  assert.deepEqual(campaign,{completed:7,stars:{1:3,2:2},boards:{1:kitten},free:create(4,37,null,{pattern:6})});
  play(campaign.free,...hint(campaign.free));
  const migrated=saved(campaign);
  migrate(campaign);
  assert.deepEqual(campaign,migrated);
}
console.log('Mosaic sorting, tutorial, campaign, builder, hints, scoring and legacy saves passed');
