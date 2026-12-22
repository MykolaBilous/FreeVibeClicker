import assert from 'node:assert/strict';
import {campaignStage,campaignLength,lastOpenLevel,campaignBoard} from '../app/src/main/assets/shared/campaign.js';
import * as reef from '../app/src/main/assets/games/reef/model.js';
import * as grove from '../app/src/main/assets/games/grove/model.js';
import * as orbit from '../app/src/main/assets/games/orbit/model.js';

for (const game of [reef,grove,orbit]) {
  for(let level=1;level<=campaignLength;level++) {
    const size=campaignStage(level,game.range);
    assert.equal(game.range.allows(size),level<=lastOpenLevel);
    const s=campaignBoard(game,level);
    const {seed}=s;
    assert.deepEqual(game.create(size,seed,level),s);
    assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
    if(game===reef) {
      assert.equal(s.piles.flat().length,size);
      assert.ok(reef.hasMatch(s));
      for(let i=0;i<size+reef.limit(s);i++){
        assert.ok(reef.canResume(s));
        assert.equal(reef.lost(s),false);
        const action=reef.hint(s);
        assert.equal(reef.play(s,action),action==='draw' ? 'place' : 'match');
        if(i===4) assert.equal(s.charge,reef.pearl);
      }
      assert.ok(s.piles.every(pile=>!pile.length));
      assert.equal(reef.lost(s),false);
      assert.equal(reef.hint(s),null);
      assert.equal(reef.play(s,'draw'),undefined);
    } else if(game===grove) {
      assert.equal(s.paths[0].length,2);
      assert.ok(s.paths.flat().length/2>s.paths.length+s.gates.length);
      assert.equal(new Set(Object.values(s.starPhase)).size,2);
      assert.ok(s.gates.length>=4);
      assert.ok(s.plates.length>=3);
      const phaseHistory=new Set([s.phase]);
      const route=grove.route(s);
      assert.equal(route.length,s.optimal);
      assert.ok(grove.route(s,true).length>s.optimal,'Gates should save steps');
      const night={...s,stars:[],pos:s.exit,phase:1};
      assert.ok(grove.progress(night)[0]<grove.progress(night)[1]);
      assert.ok(grove.route(night).length>0);
      for(const cell of route) {
        assert.ok(s.paths[cell].includes(s.pos));
        assert.ok(grove.step(s,cell));
        phaseHistory.add(s.phase);
      }
      assert.equal(phaseHistory.size,2);
      assert.equal(s.phase,0);
      assert.equal(s.pos,s.exit);
      assert.equal(s.stars.length,0);
    } else {
      orbit.launch(s);
      // Return the ball at varying angles to exercise wall and edge collisions.
      for(let frame=0;frame<60*600 && s.blocks.length;frame++){
        if(orbit.ready(s)) orbit.launch(s);
        orbit.steer(s,s.x+Math.sin(frame*.14)*s.half*.8);
        orbit.advance(s,1/60);
        assert.ok(s.x>=0 && s.x<=orbit.width && s.y>=0 && s.y<orbit.height);
      }
    }
    if(game===orbit) assert.ok(s.points>=s.total*100);
    const [done,total]=game.progress(s);
    assert.equal(done,total);
    assert.equal(game.score(s),3);
  }
}

for(const [a,b] of [[1,10],[1,2],[6,7],[9,10]]){
  assert.ok(reef.adjacent(a,b) && reef.adjacent(b,a));
  assert.ok(!reef.adjacent(a,a));
}
const cards=campaignBoard(reef,1);
const original=structuredClone(cards);
assert.equal(reef.play(cards,0,true),undefined);
assert.equal(reef.undo(cards),undefined);
assert.deepEqual(cards,original);
for(let i=0;i<5;i++) reef.play(cards,reef.hint(cards));
assert.equal(cards.charge,5);
const charged=structuredClone(cards);
assert.equal(reef.play(cards,'draw'),'place');
assert.equal(cards.charge,5);
assert.equal(reef.undo(cards),'undo');
assert.deepEqual(cards,charged);
assert.ok(!reef.hasMatch(cards));
assert.equal(reef.play(cards,1),undefined);
assert.equal(reef.play(cards,1,true),'match');
assert.equal(cards.charge,0);
assert.ok(reef.canResume(cards));
const spent=structuredClone(cards);
const suggestion=reef.hint(cards);
assert.deepEqual(cards,spent);
assert.ok(reef.play(spent,suggestion,true));
assert.equal(reef.undo(cards),'undo');
assert.deepEqual(cards,charged);
while(cards.moves>1) reef.undo(cards);
assert.equal(cards.charge,1);
while(cards.stock.length) reef.play(cards,'draw');
assert.equal(cards.charge,0);
assert.equal(reef.play(cards,'draw'),undefined);
assert.equal(reef.score(cards),1);
reef.undo(cards);
assert.equal(reef.score(cards),2);
cards.hints++;
assert.equal(reef.score(cards),1);
assert.equal(reef.canResume({...cards,stock:[]}),false);
assert.equal(reef.canResume({...cards,history:[null]}),false);
assert.equal(reef.canResume({...cards,piles:null}),false);
assert.equal(reef.canResume({...cards,charge:5}),false);
while(cards.moves) reef.undo(cards);
assert.deepEqual(cards,{...original,hints:1});

// One card remains. Only the final draw, a matching rank or a full pearl
// can keep this deal alive. Clearing the last card must still win.
const last={...original,piles:[[],[10],[],[]],moves:15,draws:4,top:3,stock:[2],charge:4,history:[]};
assert.equal(reef.lost(last),false);
assert.equal(reef.play(last,'draw'),'place');
assert.equal(reef.lost(last),true);
assert.equal(reef.hint(last),null);
for(const [top,charge,wild] of [[1,0,false],[9,0,false],[2,reef.pearl,true]]){
  const playable={...structuredClone(last),top,charge};
  assert.equal(reef.lost(playable),false);
  assert.equal(reef.play(playable,1,wild),'match');
  assert.deepEqual(reef.progress(playable),[12,12]);
  assert.equal(reef.lost(playable),false);
}

const volley=orbit.create(8,0);
const block=(x,y,kind,hp=1)=>({x,y,kind,hp});
volley.blocks=[block(0,0,'bomb'),block(29,0,'bomb'),block(29,15,'plain',2),block(58,0,'plain'),block(87,0,'plain')];
orbit.strike(volley,volley.blocks[0]);
assert.equal(volley.blocks.length,2);
assert.equal(volley.blocks[0].hp,1,'A chain only damages a crystal once');
assert.equal(volley.points,150+150+100+50);
orbit.strike(volley,volley.blocks[0]);
assert.equal(volley.points,550);
orbit.bounce(volley);
assert.equal(volley.blocks.length,1);
for(let seed=0;seed<50;seed++){
  const maze=grove.create(5+seed%8,seed);
  const star=maze.stars[0];
  const from=maze.paths[star].find(i=>!maze.gates.some(g=>[g.a,g.b].includes(star) && [g.a,g.b].includes(i)));
  const wrongPhase=structuredClone(maze);
  wrongPhase.pos=from;
  wrongPhase.phase=1-maze.starPhase[star];
  assert.equal(grove.step(wrongPhase,star),'place');
  assert.ok(wrongPhase.stars.includes(star));
  const gate=maze.gates[0];
  const blocked={...maze,pos:gate.a,phase:1-gate.phase};
  assert.equal(grove.step(blocked,gate.b),undefined);
  assert.equal(blocked.moves,0);
  let switches=0;
  for(const cell of grove.route(maze)){
    const before=maze.phase;
    grove.step(maze,cell);
    if(before!==maze.phase) switches++;
  }
  assert.ok(switches>=2);
  assert.equal(maze.pos,maze.exit);
}
const ball=orbit.create(8,0);
orbit.collect(ball,'fire');orbit.collect(ball,'wide');
for(let lives=2;lives>=0;lives--) {
  orbit.launch(ball);
  Object.assign(ball,{x:20,y:350,dx:0,dy:1});
  assert.equal(orbit.advance(ball,.4),'arrowBump');
  assert.equal(ball.lives,lives);
  assert.deepEqual(ball.timers,{});
  assert.equal(ball.shipLevel,0);
}
orbit.launch(ball);
assert.equal(ball.dy,0);
console.log('Canvas game seeds, campaign ranges, solutions, brick physics and scores passed');
