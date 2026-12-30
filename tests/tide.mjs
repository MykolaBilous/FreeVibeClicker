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

// Mirror a dispatch to order a counterattack at a precise point in the voyage.
function duel(blue,red,delay=0,split=false){
  const board=tide.create(5,2026,1), ports=board.islands;
  board.orders[0]=100;
  const a=ports.findIndex(p=>p.owner===1), b=ports.findIndex(p=>p.owner===2);
  ports[a].units=blue;
  ports[b].units=red;
  assert.ok(tide.dispatch(board,[a],b,split ? .5 : 1));
  const reverse={...board.fleets[0],owner:2,from:b,to:a};
  if(delay)tide.advance(board,delay);
  const units=ports[b].units;
  ports[b].units=0;
  board.fleets.push({...reverse,units,total:units,ships:Math.min(27,units)});
  if(split)assert.ok(tide.dispatch(board,[a],b));
  return {board,a,b,travel:reverse.travel};
}

// Evenly matched fleets used to pass through one another and swap islands.
const tie=duel(25,25);
tide.advance(tie.board,tie.travel/2-.1);
assert.ok(tie.board.fleets.every(f=>f.battleUntil==null));
tide.advance(tie.board,.2);
const [left,right]=tie.board.fleets;
assert.ok(left.battleUntil>tie.board.time);
assert.equal(left.battleUntil,right.battleUntil);
assert.deepEqual([left.units,right.units],[25,25]);
const contact=[left.age,right.age];
tide.advance(tie.board,tide.battleDuration/3);
assert.deepEqual([left.age,right.age],contact);
const frozen=copy(tie.board);
assert.ok(tide.canResume(frozen));
assert.ok(!tide.canResume({...frozen,fleets:[frozen.fleets[0]]}));
tide.advance(tie.board,0);
assert.deepEqual(tie.board,frozen);
for(const board of [tie.board,frozen]){
  tide.advance(board,4.21-board.time);
  assert.equal(board.fleets.length,0);
  assert.deepEqual([tie.a,tie.b].map(i=>[board.islands[i].owner,board.islands[i].units]),[[1,8],[2,8]]);
}
assert.deepEqual(frozen,tie.board);

// Both sides draw the maximum 27 hulls. Actual troops decide the winner,
// which keeps its original target and sails only the remaining half-route.
for(const winner of [1,2]){
  const {board,a,b,travel}=winner===1 ? duel(49,31) : duel(31,49);
  const destination=winner===1 ? b : a;
  tide.advance(board,travel/2+tide.battleDuration+.1);
  assert.deepEqual(board.fleets.map(f=>[f.owner,f.units,f.to]),[[winner,18,destination]]);
  assert.notEqual(board.islands[destination].owner,winner);
  tide.advance(board,travel/2+1);
  assert.equal(board.islands[destination].owner,winner);
}

// A late counter must fight only the remainder of a partially landed stream.
const late=duel(25,31,tie.travel+.12);
const [incoming,reply]=late.board.fleets;
assert.ok(incoming.landed>0 && incoming.units>0);
const survivors=reply.units-incoming.units;
tide.advance(late.board,.1);
assert.ok(reply.battleUntil>late.board.time);
tide.advance(late.board,tide.battleDuration);
assert.deepEqual(late.board.fleets.map(f=>[f.owner,f.units]),[[2,survivors]]);

// Two half-orders against one equal full order cannot count any ship twice.
const waves=duel(48,48,0,true);
tide.advance(waves.board,6);
assert.equal(waves.board.fleets.length,0);
assert.deepEqual([waves.a,waves.b].map(i=>waves.board.islands[i].units),[12,12]);

// Two waves on both sides reach the line together. Only the leading
// convoys fight first, even when all four orders share a timestamp.
const queue=duel(50,25,0,true);
queue.board.fleets.push({...queue.board.fleets[1]});
const results=[];
tide.advance(queue.board,queue.travel/2+.2,results);
assert.equal(queue.board.fleets.filter(f=>f.battleUntil).length,2);
assert.ok(tide.canResume(queue.board));
tide.advance(queue.board,3,results);
assert.deepEqual(results.map(r=>r.survivors),[0,0]);
assert.equal(queue.board.fleets.length,0);

// Friendly reinforcements and unrelated routes crossing on the chart pass freely.
for(const friendly of [true,false]){
  const board=tide.create(5,2026,1);
  board.orders[0]=100;
  const [a,b,c,d]=board.islands;
  for(const [port,x,y,owner] of [[a,80,100,1],[b,280,400,1],[c,280,100,1],[d,80,400,2]]){
    Object.assign(port,{x,y,owner,units:20});
  }
  assert.ok(tide.dispatch(board,[0],1));
  assert.ok(tide.dispatch(board,[friendly ? 1 : 2],friendly ? 0 : 3));
  if(!friendly)board.fleets[1].owner=2;
  tide.advance(board,board.fleets[0].travel/2+.1);
  assert.deepEqual(board.fleets.map(f=>[f.units,f.battleUntil]),[[20,undefined],[20,undefined]]);
}

// Admirals use the same starting ceiling and half/full orders as the player.
for(const p of campaign(84).islands)if(p.owner>1)assert.ok(p.units<=22);
const admiral=campaign(1);
const rival=admiral.islands.find(p=>p.owner===2);
rival.units=41;
admiral.moves=1;
admiral.orders[0]=0;
tide.advance(admiral,.02);
assert.ok([20,41].includes(admiral.fleets[0].units));
assert.equal(rival.units+admiral.fleets[0].units,41);
