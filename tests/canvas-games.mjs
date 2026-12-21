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
      for(let i=0;i<size;i++){
        const pair=reef.hint(s);
        assert.equal(pair.length,2);
        assert.ok(reef.link(s,...pair).length<=4);
        assert.equal(reef.pick(s,pair[0]),'place');
        assert.equal(reef.pick(s,pair[1]),'match');
      }
      assert.ok(s.cards.every(face=>face===null));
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

const cards=reef.create(8,0);
cards.cards=[1,2,1,3, 3,4,5,6, 7,5,6,4, 7,2,8,8];
assert.deepEqual(reef.link(cards,0,2),[[0,0],[0,-1],[2,-1],[2,0]]);
assert.equal(reef.link(cards,5,11),null);
reef.pick(cards,5);
assert.equal(reef.pick(cards,11),'arrowBump');
assert.equal(cards.misses,1);
assert.equal(reef.pick(cards,0),'place');
assert.equal(reef.pick(cards,0),'place');
assert.equal(cards.selected,null);
const tide=reef.create(10,0);
tide.cards[16]=tide.cards[17]=30;
const above=tide.cards[12];
reef.pick(tide,16);
reef.pick(tide,17);
assert.equal(tide.cards[16],above);
assert.equal(tide.cards[0],null);

const volley=orbit.create(3,0);
const block=(x,y,kind)=>({x,y,kind,hp:kind==='armor' ? 2 : 1});
volley.blocks=[block(0,0,'plasma'),block(43,0,'armor'),block(86,0,'bomb'),block(129,0,'laser'),block(258,0,'plain')];
orbit.strike(volley,volley.blocks[0]);
assert.equal(volley.power,'plasma');
assert.equal(orbit.strike(volley,volley.blocks[0]),true);
assert.equal(volley.charges,3);
orbit.strike(volley,volley.blocks[0]);
assert.equal(volley.blocks.length,0);
assert.equal(volley.points,150+250*2+150*3+150*4+100*5);
orbit.bounce(volley);
assert.equal(volley.combo,0);
for(const kind of ['fire','arc']){
  const shot=orbit.create(2,1);
  shot.blocks=[block(0,0,kind),block(43,0,'plain'),block(86,0,'armor'),block(258,0,'plain')];
  orbit.strike(shot,shot.blocks[0]);
  orbit.strike(shot,shot.blocks[0]);
  assert.equal(shot.blocks[0].hp,1);
  assert.equal(shot.blocks.length,kind==='fire' ? 2 : 1);
  assert.equal(shot.charges,2);
}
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
const ball=orbit.create(3,0);
ball.power='arc';ball.charges=3;ball.combo=4;
for(let lives=2;lives>=0;lives--) {
  orbit.launch(ball);
  Object.assign(ball,{x:20,y:350,dx:0,dy:1});
  assert.equal(orbit.advance(ball,.4),'arrowBump');
  assert.equal(ball.lives,lives);
  assert.equal(ball.power,null);
  assert.equal(ball.combo,0);
}
orbit.launch(ball);
assert.equal(ball.dy,0);
console.log('Canvas game seeds, campaign ranges, solutions, brick physics and scores passed');
