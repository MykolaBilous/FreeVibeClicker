import assert from 'node:assert/strict';
import {campaignBoard,lastOpenLevel} from '../app/src/main/assets/shared/campaign.js';
import * as tide from '../app/src/main/assets/games/tide/model.js';

const campaign=n=>campaignBoard(tide,n);
const copy=s=>JSON.parse(JSON.stringify(s));
const side=(a,b,c)=>Math.sign((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x));
function checkRoutes(s){
  const restored=copy(s);
  const visited=new Set([0]), routes=[];
  for(const i of visited){
    const ports=tide.neighbors(s,i);
    assert.deepEqual(tide.neighbors(restored,i),ports);
    assert.equal(new Set(ports).size,ports.length);
    for(const j of ports){
      assert.ok(Number.isInteger(j) && s.islands[j] && j!==i);
      assert.ok(tide.neighbors(s,j).includes(i));
      visited.add(j);
      if(i>j)continue;
      const a=s.islands[i], b=s.islands[j];
      for(const [c,d] of routes){
        assert.ok(side(a,b,c)*side(a,b,d)>=0 || side(c,d,a)*side(c,d,b)>=0,'Crossed sea lanes');
      }
      routes.push([a,b]);
    }
  }
  assert.equal(visited.size,s.size,'Unreachable island');
  const hint=tide.suggestion(s);
  assert.ok(hint && tide.neighbors(s,hint.from).includes(hint.to));
}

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
  checkRoutes(s);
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

// A square has two equally long diagonals. Neither can cut across it,
// and the fifth port cannot skip over the port directly in its path.
const square=campaign(1);
for(const [i,p] of square.islands.entries()){
  p.x=80+200*(i%2);
  p.y=80+200*Math.floor(i/2);
}
checkRoutes(square);
assert.ok(!tide.neighbors(square,0).includes(3));
assert.ok(!tide.neighbors(square,1).includes(2));
assert.ok(!tide.neighbors(square,0).includes(4));

// No wall clock pressure before the first order. Invalid gestures are free.
const s=campaign(1);
const {from,to}=tide.suggestion(s);
const home=s.islands[from], target=s.islands[to];
const distant=s.islands.findIndex(p=>p.owner===2);
assert.equal(home.owner,1);
assert.equal(target.owner,0);
assert.ok(!tide.neighbors(s,from).includes(distant));
assert.equal(tide.dispatch(s,[from],distant),false);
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

// Only neighbors participate in a joint order. A distant source cannot
// attack, claim or reinforce, even when dragged through a chain of allies.
for(const owner of [0,1,2]){
  const board=campaign(84);
  const goal=board.islands.findIndex((p,i)=>!p.owner && tide.neighbors(board,i).length>=2);
  const [a,b]=tide.neighbors(board,goal);
  const far=board.islands.findIndex((p,i)=>!p.owner && i!==goal && !tide.neighbors(board,goal).includes(i));
  for(const i of [a,b,far])Object.assign(board.islands[i],{owner:1,units:20});
  board.islands[goal].owner=owner;
  const before=copy(board);
  assert.equal(tide.dispatch(board,[far],goal),false);
  assert.deepEqual(board,before);
  assert.ok(tide.dispatch(board,[far,a,b,a,goal],goal));
  assert.equal(board.moves,1);
  assert.deepEqual(board.fleets.map(f=>[f.from,f.to,f.units]),[[a,goal,20],[b,goal,20]]);
  assert.equal(board.islands[a].units+board.islands[b].units,0);
  for(const i of [far,goal])assert.deepEqual(board.islands[i],before.islands[i]);
}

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

// A paced player using ordinary, single-port orders must be able to clear
// each available stage. No instant follow-up commands or hidden resources.
function followHints(level,seconds){
  const board=campaign(level);
  for(let elapsed=0;elapsed<180;elapsed+=seconds){
    const order=tide.suggestion(board);
    if(order && board.islands[order.from].units>=5){
      tide.dispatch(board,[order.from],order.to);
    }
    if(!tide.advance(board,seconds))break;
    for(const f of board.fleets)assert.ok(tide.neighbors(board,f.from).includes(f.to));
  }
  return tide.score(board)>0;
}
for(let level=1;level<=lastOpenLevel;level++){
  assert.ok([3,2.5,2].some(dt=>followHints(level,dt)),'No paced win on level '+level);
}

// Mirror a dispatch to order a counterattack at a precise point in the voyage.
function duel(blue,red,delay=0,split=false){
  const board=tide.create(5,2026,1), ports=board.islands;
  board.orders[0]=100;
  const a=ports.findIndex(p=>p.owner===1), [b]=tide.neighbors(board,a);
  ports.find(p=>p.owner===2).owner=0;
  ports[b].owner=2;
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

// Friendly reinforcements on the same route pass freely.
const allies=campaign(1);
for(const i of [from,to])Object.assign(allies.islands[i],{owner:1,units:20});
assert.ok(tide.dispatch(allies,[from],to));
assert.ok(tide.dispatch(allies,[to],from));
tide.advance(allies,allies.fleets[0].travel/2+.1);
assert.deepEqual(allies.fleets.map(f=>[f.units,f.battleUntil]),[[20,undefined],[20,undefined]]);

// Existing saves can contain long voyages crossing on the map. Both
// should finish without a battle or authorizing new long-range orders.
const legacy=campaign(1);
legacy.moves=2;
legacy.orders[0]=100;
for(const [a,b,owner] of [[4,0,1],[1,3,2]]){
  Object.assign(legacy.islands[a],{owner,units:0});
  legacy.fleets.push({from:a,to:b,owner,units:20,total:20,ships:20,travel:3,age:0,landed:0});
}
assert.ok(tide.canResume(legacy));
tide.advance(legacy,1.6);
assert.deepEqual(legacy.fleets.map(f=>[f.units,f.battleUntil]),[[20,undefined],[20,undefined]]);
assert.equal(tide.dispatch(legacy,[from],distant),false);
tide.advance(legacy,3);
assert.equal(legacy.fleets.length,0);
assert.equal(legacy.islands[3].owner,2);

const unopened=campaign(84), running=copy(resume);
unopened.orders=[2,2.35,2.7];
tide.migrate({boards:{84:unopened},free:running});
assert.deepEqual(unopened.orders,[5,6,7]);
assert.deepEqual(running,resume);
unopened.moves=1;
tide.advance(unopened,4.9);
assert.equal(unopened.fleets.length,0);
tide.advance(unopened,.2);
assert.ok(unopened.orders[0]>=3.9 && unopened.orders[1]<1);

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
assert.ok(tide.neighbors(admiral,admiral.fleets[0].from).includes(admiral.fleets[0].to));

// An unguarded distant port is off limits even when every legal target
// is fortified. A distant friendly port cannot send support either.
for(const owner of [1,2]){
  const board=campaign(1);
  board.moves=1;
  board.orders[0]=0;
  for(const p of board.islands)Object.assign(p,{owner:1,units:60});
  Object.assign(board.islands[distant],{owner:2,units:50});
  Object.assign(board.islands[from],{owner,units:owner===1 ? 0 : 20});
  tide.advance(board,.02);
  for(const f of board.fleets)assert.ok(tide.neighbors(board,f.from).includes(f.to));
}
