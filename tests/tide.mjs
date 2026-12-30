import assert from 'node:assert/strict';
import {campaignBoard} from '../app/src/main/assets/shared/campaign.js';
import * as tide from '../app/src/main/assets/games/tide/model.js';

const campaign=n=>campaignBoard(tide,n);
const copy=s=>JSON.parse(JSON.stringify(s));
function checkMap(s){
  assert.ok(tide.canResume(s));
  assert.equal(s.islands.length,s.size);
  assert.deepEqual(tide.progress(s),[0,s.enemies]);
  assert.equal(s.islands.filter(p=>p.beacon).length,Number(s.level>=3));
  for(let i=1;i<=s.enemies+1;i++){
    const homes=s.islands.filter(p=>p.owner===i);
    assert.equal(homes.length,1);
    assert.ok(!homes[0].beacon);
  }
  for(const a of s.islands){
    assert.ok(a.x>=54 && a.x<=306 && a.y>=60 && a.y<=480);
    for(const b of s.islands) if(a!==b){
      assert.ok(Math.hypot(b.x-a.x,b.y-a.y)>=(s.size<=6 ? 140 : 89));
    }
  }
}

for(let level=1;level<=100;level++){
  const s=campaign(level);
  checkMap(s);
  assert.deepEqual(s,campaign(level));
  assert.equal(s.enemies,level<14 ? 1 : level<43 ? 2 : 3);
}
for(const size of tide.range.open){
  for(let seed=0;seed<40;seed++) checkMap(tide.create(size,seed));
  checkMap(tide.recordBoard({size,seed:71,streak:7}));
}

// No wall clock pressure before the first order. Invalid gestures are free.
const s=campaign(1);
const {from,to}=tide.suggestion(s);
const home=s.islands[from], target=s.islands[to];
assert.equal(home.owner,1);
assert.equal(target.owner,0);
assert.equal(tide.dispatch(s,[from],from),false);
assert.equal(tide.dispatch(s,[to],from),false);
assert.equal(tide.dispatch(s,[from],to,.25),false);
tide.advance(s,100);
assert.deepEqual(s,campaign(1));
assert.ok(tide.dispatch(s,[from,from],to,.5));
assert.equal(s.moves,1);
assert.equal(s.fleets.length,1);
assert.equal(home.units,11);
assert.equal(s.fleets[0].units,11);
tide.advance(s,.4);
const visible=new Set();
tide.forEachShip(s,s.fleets[0],(x,y,angle)=>{
  assert.ok(Number.isFinite(angle) && x>=0 && x<=360 && y>=0 && y<=540);
  visible.add([x,y].join(','));
});
assert.ok(visible.size>=2 && visible.size<11);
const resume=copy(s);
assert.ok(tide.canResume(resume));
assert.ok(!tide.canResume({...s,fleets:[{...s.fleets[0],to:88}]}));
for(const board of [s,resume]) tide.advance(board,1.7);
assert.deepEqual(s,resume);
assert.equal(target.owner,1);
assert.equal(s.fleets.length,0);
assert.equal(target.units,7);

// A joint command is one move. Hitting an allied target never drains it.
assert.ok(tide.dispatch(s,[from,to],1));
assert.equal(s.moves,2);
assert.equal(s.fleets.length,2);
assert.equal(home.units+target.units,0);
const beacon=campaign(3);
beacon.moves=1;
const tower=beacon.islands.find(p=>p.beacon);
Object.assign(tower,{owner:1,units:0});
const capital=beacon.islands.find(p=>p.owner===1 && !p.beacon);
capital.units=48;
tide.advance(beacon,2);
assert.equal(capital.units,50);
assert.equal(tower.units,8);
const towerId=beacon.islands.indexOf(tower);
assert.ok(tide.dispatch(beacon,[towerId],beacon.islands.indexOf(capital)));
tide.advance(beacon,2.5);
assert.equal(capital.units,58);
assert.equal(tower.units,10);

// A homeless fleet can reclaim a port. The last hostile ship must land
// before a win, even when the map already has only player and neutral ports.
const counter=campaign(1);
const enemy=counter.islands.find(p=>p.owner===2);
counter.islands[to].units=2;
assert.ok(tide.dispatch(counter,[from],to));
counter.islands[from].owner=2;
assert.ok(!tide.lost(counter));
tide.advance(counter,2.8);
assert.equal(counter.islands[to].owner,1);
assert.ok(!tide.lost(counter));
assert.ok(tide.dispatch(counter,[to],from));
counter.fleets[0].owner=2;
enemy.owner=counter.islands[from].owner=1;
counter.islands[from].units=50;
assert.deepEqual(tide.progress(counter),[0,1]);
tide.advance(counter,3);
assert.deepEqual(tide.progress(counter),[1,1]);
assert.equal(tide.score(counter),3);
const final=copy(counter);
tide.advance(counter,5);
assert.deepEqual(counter,final);

// One opening order followed by idling should lose, while following hints
// every two seconds should win the introductory encounters.
for(let level=1;level<=3;level++){
  for(const idle of [true,false]){
    const board=campaign(level);
    for(let i=0;i<65;i++){
      const order=tide.suggestion(board);
      if((!idle || !i) && order && board.islands[order.from].units>=5){
        tide.dispatch(board,[order.from],order.to);
      }
      if(!tide.advance(board,2)) break;
    }
    assert.equal(tide.lost(board),idle);
    assert.equal(tide.score(board)>0,!idle);
  }
}
