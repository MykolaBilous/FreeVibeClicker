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
        assert.equal(reef.flip(s,pair[0]),undefined);
        assert.equal(reef.flip(s,pair[1]),'match');
      }
    } else if(game===grove) {
      assert.equal(s.paths.flat().length,2*(size*size-1));
      const route=grove.route(s);
      assert.equal(route.length,s.optimal);
      for(const cell of route) {
        assert.ok(s.paths[cell].includes(s.pos));
        assert.ok(grove.step(s,cell));
      }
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

const cards=reef.create(6,0);
reef.flip(cards,0);
reef.flip(cards,cards.cards.findIndex(v=>v!==cards.cards[0]));
assert.equal(cards.misses,1);
assert.equal(reef.flip(cards,3),undefined);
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
