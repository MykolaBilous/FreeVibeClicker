import assert from 'node:assert/strict';
import {
  campaignBoard,create,distance,elements,generator,height,hint,lengths,pads,range,restore,
  score,spinTime,target,tick,usePulse
} from '../app/src/main/assets/games/starpaws/model.js';
import {sectorIndex} from '../app/src/main/assets/games/starpaws/sectors.js';

function steer(s){
  // Use only the regular steering and pulse controls, with no position changes.
  if(s.platforms.some(p=>p.drone && Math.abs(p.drone.y-s.y)<70 && Math.abs(distance(s.x,p.drone.x))<70)){
    usePulse(s);
  }
  const p=target(s);
  const dx=p ? distance(p.x,s.x) : 0;
  tick(s,Math.abs(dx)<12 ? 0 : Math.sign(dx));
}

const sizes=new Map();
for(let i=1;i<=100;i++){
  const s=campaignBoard(i);
  assert.deepEqual(s,campaignBoard(i));
  assert.equal(sectorIndex(s),Math.floor((i-1)/10));
  let rows=0;
  for(let f=0;f<120*140 && !s.lost && !s.won;f++){
    if(rows!==s.rows){
      for(const p of s.platforms.slice(rows ? rows-s.rows : 0)){
        assert.ok(lengths.includes(p.w));
        if(i<6) assert.equal(p.w,lengths[0]);
        if(i<16) assert.notEqual(p.w,lengths[2]);
        if(i<31) assert.ok(!p.wall);
        for(const [type,length] of [[p.kind,p.w],['wall',p.wall?.h]]){
          if(!length) continue;
          if(!sizes.has(type)) sizes.set(type,new Set());
          sizes.get(type).add(length);
        }
      }
      rows=s.rows;
    }
    steer(s);
  }
  assert.ok(s.won,'Unfinished campaign level '+i);
  if(i<=20) assert.ok(s.time>=10,'Opening level too short: '+i);
  assert.equal(height(s),s.size);
  assert.equal(score(s),3);
}
for(const type of ['plain','move','lift','crack','wall']) assert.deepEqual(sizes.get(type),new Set(lengths));
assert.ok(campaignBoard(6).platforms.some(p=>p.w===64));
assert.ok(campaignBoard(16).platforms.some(p=>p.w===44));
assert.throws(()=>campaignBoard(101),RangeError);
assert.throws(()=>create(99,0),RangeError);
for(const size of range.open){
  const board=create(size,0,[]);
  assert.ok(board.platforms.every(p=>p.kind==='plain' && !p.item && !p.drone && !p.boost && !p.wall));
  assert.deepEqual(board,create(size,0,[]));
}
for(const key of elements){
  const short=create(50,73,[key]);
  assert.ok(short.platforms.some(p=>p.kind===key || p.item===key || p.boost===key || p[key]));
  const s=create(1000,42,[key]);
  const seen=new Set();
  for(let i=0;i<12000 && !s.lost && !s.won;i++){
    for(const p of s.platforms){
      if(p.kind!=='plain') seen.add(p.kind);
      if(p.item) seen.add(p.item);
      if(p.boost) seen.add(p.boost);
      if(p.wall) seen.add('wall');
      if(p.drone) seen.add('drone');
    }
    steer(s);
  }
  assert.deepEqual([...seen],[key]);
}
// A pad has a smaller landing area than the platform underneath.
for(const [boost,pad] of Object.entries(pads)){
  for(const offset of [0,34]){
    const s=create(50,30,[]);
    const p=s.platforms[0];
    p.boost=boost;
    s.x+=offset;
    s.y=pad.height+.1;
    s.vy=-100;
    for(let f=0;f<50 && !s.moves;f++) tick(s,0);
    assert.equal(s.vy,offset ? 555 : pad.speed);
    assert.equal(s.y,offset ? 0 : pad.height);
    assert.equal(s.spin,!offset && boost==='trampoline' ? spinTime : undefined);
    assert.equal(!!p.pressed,!offset);
    for(let f=0;f<140;f++) tick(s,0);
    assert.ok(!s.spin);
  }
}
for(const n of [31,32]){
  const s=campaignBoard(n);
  const p=s.platforms[3],w=p.wall;
  s.x=p.x;
  s.y=s.peak=p.y;
  for(let f=0;f<70 && !w.pressed;f++) tick(s,w.dir);
  assert.ok(w.pressed && s.vy>555 && s.vx*w.dir<0);
}
const legacy=create(0,53,['spring']);
legacy.generator=1;
legacy.platforms[1].kind='spring';
legacy.y=53;
restore(legacy);
assert.equal(legacy.generator,generator);
assert.equal(legacy.y,53);
assert.equal(legacy.platforms[1].kind,'plain');
assert.equal(legacy.platforms[1].boost,'spring');
assert.deepEqual(legacy.enabled,elements);
const run=create(0,31,[]);
assert.equal(sectorIndex(run),1);
assert.equal(sectorIndex({...run,peak:2000}),2);
for(let i=0;i<30000;i++) steer(run);
assert.ok(height(run)>1500 && run.rows>200 && !run.won && !run.lost);
assert.ok(run.platforms.length<16);
const resumed=JSON.parse(JSON.stringify(run));
for(let i=0;i<500;i++){steer(run);steer(resumed);}
assert.deepEqual(resumed,run);
assert.ok(hint(run));
assert.equal(hint(run),false);
assert.equal(score(run),2);
for(let i=0;i<600;i++) steer(run);
assert.ok(hint(run));
assert.equal(score(run),1);

const impact=()=>{
  const s=create(0,1,[]);
  s.platforms[0].drone={x:0,y:15};
  s.platforms[0].phase=0;
  s.x=0;
  return s;
};
const fatal=impact();
tick(fatal,0);
assert.equal(fatal.lost,'drone');
const protectedCat=impact();
protectedCat.shield=true;
tick(protectedCat,0);
assert.ok(!protectedCat.lost && !protectedCat.shield && !protectedCat.platforms[0].drone);
const pulse=impact();
assert.ok(usePulse(pulse));
assert.ok(!usePulse(pulse));
tick(pulse,-1);
assert.ok(!pulse.platforms[0].drone && pulse.x>359);
// The projectile expands from the firing point, even across the wrap seam.
for(const [x,rise,hit] of [[325,100,true],[70,100,false],[60,130,true],[58,0,false],[0,-70,false],[0,240,false]]){
  const s=impact();
  const p=s.platforms[0];
  p.baseX=(x+180)%360;
  p.y=17+rise-26;
  usePulse(s);
  tick(s,0);
  assert.ok(p.drone,'A distant shot needs time to travel');
  for(let f=0;f<50;f++) tick(s,0);
  assert.equal(!p.drone,hit,'Cone at '+x+' / '+rise);
  assert.ok(!s.shot && s.pulse>0);
}
const fall=create(0,1);
fall.y=-90;
tick(fall,0);
assert.equal(fall.lost,'fall');
console.log('Starpaws campaign, builder, physics, saves and endless generation passed');
