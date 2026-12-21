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
    assert.deepEqual(game.create(size,seed),s);
    assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
    if(game===reef) {
      assert.equal(new Set(s.cards).size,size);
      for(let i=0;i<size;i++){
        const pair=reef.hint(s);
        assert.equal(pair.length,2);
        assert.equal(reef.flip(s,pair[0]),'place');
        assert.equal(reef.matches(s,...pair),true);
        assert.ok(pair.every(i=>reef.tops(s).includes(i)));
        assert.equal(reef.flip(s,pair[1]),'match');
      }
    } else if(game===grove) {
      assert.ok(s.gates.length>=2);
      const phaseHistory=new Set([s.phase]);
      const route=grove.route(s);
      assert.equal(route.length,s.optimal);
      for(const cell of route) {
        assert.ok(s.paths[cell].includes(s.pos));
        assert.ok(grove.step(s,cell));
        phaseHistory.add(s.phase);
      }
      assert.equal(phaseHistory.size,2);
      assert.equal(s.pos,s.exit);
      assert.equal(s.stars.length,0);
    } else {
      orbit.launch(s);
      // Return the ball at varying angles to exercise wall and edge collisions.
      for(let frame=0;frame<60*600 && s.blocks.length;frame++){
        orbit.steer(s,s.x+Math.sin(frame*.14)*s.half*.8);
        orbit.advance(s,1/60);
        assert.ok(s.x>=0 && s.x<=orbit.width && s.y>=0 && s.y<orbit.height);
      }
    }
    const [done,total]=game.progress(s);
    assert.equal(done,total);
    assert.equal(game.score(s),3);
  }
}

assert.deepEqual(Array.from({length:10},(_,i)=>campaignBoard(reef,i+1).size),[6,6,7,7,8,8,9,9,10,10]);
for(let seed=0;seed<50;seed++){
  const s=reef.create(6+seed%11,seed);
  assert.ok(s.piles.some(p=>p.length>1));
  for(let a=0;a<s.cards.length;a++) for(let b=a+1;b<s.cards.length;b++){
    assert.equal(reef.matches(s,a,b),s.cards[a]===s.cards[b]);
  }
  while(s.found.length<s.size){
    const top=reef.tops(s).filter(i=>i>=0);
    const pairs=top.flatMap((a,k)=>top.slice(k+1).filter(b=>reef.matches(s,a,b)).map(b=>[a,b]));
    assert.ok(pairs.length>=(s.found.length===0 ? 2 : 1));
    for(const card of pairs[seed%pairs.length]) reef.flip(s,card);
  }
}
const cards=reef.create(6,0);
const top=reef.tops(cards);
const buried=cards.piles.find(p=>p.length>1)[0];
assert.equal(reef.flip(cards,buried),undefined);
reef.flip(cards,top[0]);
reef.flip(cards,top[0]);
assert.deepEqual(cards.open,[]);
reef.flip(cards,top[0]);
reef.flip(cards,top.find(i=>i!==top[0] && !reef.matches(cards,top[0],i)));
assert.equal(cards.misses,1);
assert.equal(reef.flip(cards,top[2]),undefined);
for(let seed=0;seed<50;seed++){
  const maze=grove.create(5+seed%8,seed);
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
const ball=orbit.create(3,0);
for(let lives=2;lives>=0;lives--) {
  orbit.launch(ball);
  Object.assign(ball,{x:20,y:350,dx:0,dy:1});
  assert.equal(orbit.advance(ball,.4),'arrowBump');
  assert.equal(ball.lives,lives);
}
orbit.launch(ball);
assert.equal(ball.dy,0);
console.log('Canvas game seeds, campaign ranges, solutions, brick physics and scores passed');
