import assert from 'node:assert/strict';
import * as game from '../app/src/main/assets/tycoon/model.js';
import {chapters,lineAt} from '../app/src/main/assets/tycoon/story.js';
import {staff} from '../app/src/main/assets/tycoon/catalog.js';
import {supply} from '../app/src/main/assets/tycoon/company.js';
import {studio} from '../app/src/main/assets/tycoon/inventory.js';

function reload(s) {
  const restored=game.restore(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(restored,s);
  return restored;
}

function develop(s,choice,auto=false) {
  for(let i=0;i<250 && s.project.phase!==3;i++) {
    const p=s.project;
    if(game.deciding(p)) {
      assert.equal(game.work(s,p.slot),false);
      assert.equal(game.decide(s,choice),true);
      assert.equal(game.decide(s,choice),false);
    } else {
      assert.ok(game.work(s,auto?null:p.slot));
    }
  }
  assert.equal(s.project.phase,3);
  assert.equal(game.publish(s,60000),true);
  assert.equal(game.publish(s,60000),false);
  assert.equal(s.report,true);
  reload(s);
  s.report=false;
}

// Play both routes from an empty attic, including consecutive cutscenes
// when a previously achieved objective comes up. No external wins or grants.
for(const choice of [1,2]) {
  let s=game.restore();
  const visited=new Set();
  for(let i=0;i<150;i++) {
    s=reload(s);
    if(s.line>=0) {
      const [speaker,text]=lineAt(s.chapter,s.line,s.finale);
      assert.ok(staff[speaker] && text.split('|').length===2);
      visited.add(s.chapter);
      game.advance(s,choice===2);
      continue;
    }
    const [,kind,n]=chapters[s.chapter];
    if(!kind) break;
    if(!studio(s).desks) assert.ok(supply(s,'seat'));
    if(kind==='office' && !s.depot.movers) supply(s,'movers');
    if(kind==='team') {
      if(studio(s).desks<=n) supply(s,'seat');
      if(studio(s).pc.length<=n) supply(s,'install',1);
    }
    if(game.buy(s,kind,n)) {
      assert.equal(game.buy(s,kind,n),false);
    } else {
      const size=kind==='finale'?3:Math.min(s.office,2);
      assert.ok(game.start(s,game.trend(s),s.releases%6,size));
      assert.equal(game.start(s,1,1,0),false);
      assert.equal(game.publish(s),false);
      develop(s,choice,choice===2 && s.team>0);
    }
    assert.ok(s.coins>=0);
  }
  assert.equal(visited.size,chapters.length);
  assert.equal(s.finale,choice);
  assert.equal(s.team,5);
  assert.equal(s.office,3);
  assert.equal(game.start(s,0,0,3),false);
  assert.ok(game.start(s,2,3,0));
  develop(s,2);
  assert.ok(s.releases>7 && s.fans>0);
  const balance=s.coins;
  assert.ok(game.claim(s,0));
  assert.equal(s.coins,balance+game.awards(s)[0].prize);
  assert.equal(game.claim(reload(s),0),false);
  assert.equal(game.claim(s,7),false);
}
assert.notDeepEqual(lineAt(chapters.length-1,0,1),lineAt(chapters.length-1,0,2));

const s=game.restore();
assert.equal(game.buy(s,'hardware',1),false);
game.advance(s,true);
assert.equal(game.buy(s,'software',1),false);
assert.equal(game.buy(s,'hardware',2),false);
assert.equal(game.start(s,1,2,0),false);
assert.equal(game.buy(s,'hardware',1),false);
assert.ok(supply(s,'seat'));
assert.equal(s.coins,90);
reload(s);
assert.ok(game.buy(s,'hardware',1));
game.advance(s,true);
assert.ok(game.buy(s,'software',1));
game.advance(s,true);
assert.equal(s.coins,0);
assert.equal(game.buy(s,'decor',0),false);
assert.equal(game.start(s,0,0,1),false);
const brief=game.briefs(s)[0];
assert.equal(game.start(s,brief.genre,0,0,1),false);
assert.ok(game.start(s,brief.genre,brief.theme,0,1));
assert.equal(game.work(s),false);
assert.ok(game.work(s,(s.project.slot+1)%3));
assert.equal(s.project.misses,1);
reload(s);
develop(s,1);
assert.equal(s.portfolio[0].bonus,brief.bonus);
assert.equal(s.orders,1);
game.advance(s,true);
assert.equal(game.buy(s,'team',1),false);
assert.equal(game.mail(s,60000*800),480);
assert.ok(game.collect(s,60000*800));
assert.equal(game.collect(s,60000*800),false);
assert.equal(game.mail(s,60000*801),1);
assert.equal(game.buy(s,'office',1),false);
assert.ok(supply(s,'movers'));
assert.ok(game.buy(s,'office',1));
game.advance(s,true);
assert.equal(game.buy(s,'team',1),false);
assert.ok(supply(s,'seat'));
assert.ok(supply(s,'install',1));
assert.ok(game.collect(s,60000*1400));
assert.ok(game.buy(s,'team',1));
game.advance(s,true);
const before=game.tickPower(s);
assert.ok(game.train(s,1));
assert.equal(game.tickPower(s),before+1);
assert.ok(game.buy(s,'decor',0));
assert.equal(game.artBoost(s),3);
assert.ok(game.buy(s,'decor',0));
assert.equal(game.artBoost(s),6);
assert.equal(game.restore({line:42,project:{phase:6},portfolio:[null],chapter:12}).chapter,0);
console.log('Studio campaign, both endings, free play, economy, jobs and saves passed');
