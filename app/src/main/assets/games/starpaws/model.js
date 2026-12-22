import {seededRandom} from '../../random.js';
import {variant} from '../../shared/record-run.js';
import {campaignLength,sizeRange} from '../../shared/campaign.js';
import {sectors,sectorIndex} from './sectors.js';

export const width=360, step=1/120;
export const range=sizeRange([50,100,150,200,300,400,500,750,1000],1000);
export const unlock={spring:2,move:4,crystal:7,trampoline:9,crack:12,lift:20,shield:26,drone:26,wall:31};
export const elements=Object.keys(unlock);
export const generator=2;
export const lengths=[88,64,44];
export const pads={
  spring:{width:22,height:18,speed:815},
  trampoline:{width:36,height:12,speed:960}
};
export const spinTime=1.12;
const gravity=1270, jump=555, speed=285;
const wrap=x=>(x+width)%width;
export const distance=(a,b)=>wrap(a-b+width/2)-width/2;
export const height=s=>Math.floor(s.peak/10);
export const bottom=s=>Math.max(-55,s.peak-215);
export const score=s=>Math.max(1,3-s.hints);

export function campaignBoard(level) {
  if (!Number.isInteger(level) || level<1 || level>campaignLength) throw new RangeError('Invalid level');
  const size=140+level*5+4*Math.min(level,20)+(level%10===0 ? 40 : 0);
  return create(size,(0x5ca7+Math.imul(level,2654435761))>>>0,
    elements.filter(key=>unlock[key]<=level),level);
}

// Keep unfinished climbs at the same position and target across the artwork change.
export function restore(s){
  if(s?.generator!==1 || !s.platforms?.length) return s;
  for(const p of s.platforms){
    if(p.kind==='spring'){
      p.kind='plain';
      p.boost='spring';
    }
  }
  if(!s.size) s.enabled=elements.slice();
  s.generator=generator;
  return s;
}

export function create(size,seed,enabled=elements,level=0,sector=-1) {
  if(!level && size!==0 && !range.allows(size)) throw new RangeError('Invalid height');
  const s={generator,size,seed,level,sector,enabled:elements.filter(key=>enabled.includes(key)),
    x:180,y:0,vx:0,vy:jump,peak:0,time:0,rows:0,moves:0,hints:0,
    shield:false,charge:0,pulse:0,flight:0,slow:0,
    platforms:[{x:180,y:0,baseX:180,baseY:0,w:lengths[0],kind:'plain'}]};
  extend(s);
  return s;
}

function length(level,random){
  const roll=random(100);
  if(level>=16 && roll<Math.min(46,10+Math.floor((level-16)*.45))) return lengths[2];
  if(level>=6 && roll<Math.min(84,29+level)) return lengths[1];
  return lengths[0];
}

// A zero target denotes an endless climb. Each row has its own random stream.
function extend(s) {
  const platforms=s.platforms;
  while(platforms.length>1 && platforms[0].baseY<bottom(s)-160) platforms.shift();
  let prev=platforms.at(-1);
  if(prev.baseY>=bottom(s)+800 || (s.size && prev.baseY>=s.size*10-55)) return;
  const has=key=>s.enabled.includes(key);
  const kinds=['move','lift','crack'].filter(has);
  const custom=!s.level && !!s.size;
  const focus=s.size ? sectors[sectorIndex(s)].focus : null;
  while(prev.baseY<bottom(s)+800 && (!s.size || prev.baseY<s.size*10-55)){
    const i=++s.rows;
    const random=seededRandom(s.seed+Math.imul(i,0x9e3779b1));
    const level=s.level || (custom ? 46 : Math.min(100,i+3));
    const difficulty=(level-1)/99;
    let kind='plain';
    if(i>1 && kinds.length && random(100)<44+39*difficulty) kind=kinds[random(kinds.length)];
    // Deal every moving or fragile type before repeating, even on short routes.
    if(i>1 && kinds.length && (custom || !s.size)){
      const index=(i-2)%(kinds.length+2);
      if(index<kinds.length) kind=variant(s.seed+Math.floor((i-2)/(kinds.length+2)),index,kinds);
    }
    if(s.level && i%4===3 && kinds.includes(focus)) kind=focus;
    if(s.level && i===3) kind=kinds.find(key=>unlock[key]===s.level) ?? kind;

    const firstPad=s.level ? 4 : 2;
    let boost;
    if(has('trampoline') && (i===(s.level ? 7 : 4) || i%(focus==='trampoline' ? 9 : 15)===0)) boost='trampoline';
    else if(has('spring') && (i-firstPad)%(focus==='spring' ? 9 : 12)===0) boost='spring';
    // Reserve enough headroom for a pad, even between two opposing lifts.
    const gap=64+random(15)+Math.round(difficulty*20);
    const y=prev.baseY+Math.min(gap,118-(pads[boost]?.height ?? 0)-(kind==='lift'?8:0)-(prev.kind==='lift'?8:0));
    const dir=prev.wall ? -prev.wall.dir : random(2) ? 1 : -1;
    const x=wrap(prev.baseX+dir*(69+random(25)+Math.round(difficulty*20)));
    const w=i===1 ? lengths[0] : length(level,random);
    const p={kind,x,y,baseX:x,baseY:y,w,phase:random(628)/100};
    if(boost) p.boost=boost;
    else if(has('shield') && i%11=== (s.level ? 2 : 3)) p.item='shield';
    else if(has('crystal') && (i%5===1 || (custom && i===5))) p.item='crystal';

    // Side walls are shortcuts on the outside of turns. A regular landing
    // remains available, and the next island is always on the rebound side.
    const wallGap=focus==='wall' ? 4 : 7;
    const firstWall=custom ? 3 : s.size ? 3 : 17;
    if(has('wall') && i>=firstWall && (i-firstWall)%wallGap===0){
      // A player steering outwards from the island reaches the wall near
      // the apex. Keep both side faces visible, including at the wrap seam.
      const side=wrap(x+dir*(w/2+63));
      p.wall={x:Math.max(14,Math.min(width-14,side)),y:y+109,h:length(level,random),dir};
    } else if(!prev.wall && has('drone') && i>3 && ((custom && i===5) || i%(focus==='drone' ? 3 : Math.max(3,6-Math.floor(3*difficulty)))===0)){
      p.drone={x:wrap(x+width/2),y:y+26};
    }
    platforms.push(p);
    prev=p;
  }
}

export const waveHeight=225, waveSlope=.62, waveTime=.4;
export const waveFront=age=>Math.min(waveHeight,age*1125);
export function usePulse(s) {
  if(s.pulse>0 || s.lost || s.won) return false;
  s.pulse=2.4;
  s.shot={x:s.x,y:s.y+17,age:0};
  s.moves++;
  return true;
}

function inWave(shot,d){
  if(!shot) return false;
  const rise=d.y-shot.y;
  return rise>=0 && rise<=Math.min(waveHeight,waveFront(shot.age)+12) &&
    Math.abs(distance(shot.x,d.x))<=6+rise*waveSlope;
}

export function hint(s){
  if(s.slow>0 || s.won || s.lost) return false;
  s.hints++;
  s.slow=1.6;
  return true;
}

export function target(s) {
  // Show a reachable landing on the descent, including after a boost.
  const ascent=Math.max(0,s.vy);
  const apex=s.y+ascent*s.flight+ascent**2/(2*gravity)-ascent*step/2;
  for(let i=s.platforms.length-1;i>=0;i--){
    const p=s.platforms[i];
    if(!p.broken && p.y<=apex) return p;
  }
}

function bounce(s,p,emit,pad) {
  s.moves++;
  s.y=p.y+(pad?.height ?? 0);
  s.vy=pad?.speed ?? jump;
  if(pad){
    p.pressed=s.time;
    if(p.boost==='trampoline') s.spin=spinTime;
  }
  if(p.kind==='crack') p.broken=true;
  emit(pad ? p.boost : p.broken ? 'break' : 'bounce',p);
}

function rebound(s,wall,oldX,emit){
  if(s.flight || s.time<(wall.pressed ?? -1)+.55 || Math.abs(s.y+17-wall.y)>wall.h/2+9) return;
  const before=distance(oldX,wall.x),now=distance(s.x,wall.x);
  if(Math.abs(before)<21 || Math.abs(now)>=21) return;
  const away=Math.sign(before);
  s.x=wrap(wall.x+away*21);
  s.vx=away*330;
  s.kick=.12;
  s.vy=690;
  s.moves++;
  wall.pressed=s.time;
  emit('wall',wall);
}

function collect(s,p,emit) {
  if(p.item==='shield') s.shield=true;
  else if(++s.charge===3) {
    s.charge=0;
    s.flight=.75;
    s.vy=540;
  }
  emit(s.flight ? 'flight' : p.item,p);
  delete p.item;
}

function encounter(s,p,emit) {
  const d=p.drone;
  const dx=distance(s.x,d.x),dy=s.y+17-d.y;
  if(inWave(s.shot,d) || (s.flight && Math.abs(dy)<32 && Math.abs(dx)<32)){
    delete p.drone;
    emit('pop',d);
  } else if(Math.abs(dx)<26 && Math.abs(dy)<29){
    if(s.vy<0 && dy>16) s.vy=jump;
    else if(s.shield) s.shield=false;
    else { s.lost='drone'; return; }
    delete p.drone;
    emit('pop',d);
  }
}

// Fixed simulation tick. Platforms only catch feet crossing their top on descent.
export function tick(s,dir,emit=()=>{}) {
  if(s.won || s.lost) return;
  const dt=step*(s.slow>0 ? .43 : 1);
  s.time+=dt;
  s.slow=Math.max(0,s.slow-dt);
  s.pulse=Math.max(0,s.pulse-dt);
  s.flight=Math.max(0,s.flight-dt);
  if(s.spin) s.spin=Math.max(0,s.spin-dt);
  if(s.shot && (s.shot.age+=dt)>=waveTime) delete s.shot;
  if(s.kick) s.kick=Math.max(0,s.kick-dt);
  else s.vx+=(dir*speed-s.vx)*Math.min(1,dt*(dir ? 16 : 24));
  const oldX=s.x;
  s.x=wrap(s.x+s.vx*dt);
  const old=s.y;
  if(s.flight>0) s.vy=540;
  else s.vy-=gravity*dt;
  s.y+=s.vy*dt;
  s.peak=Math.max(s.peak,s.y);
  if(s.size && height(s)>=s.size) {
    s.won=true;
    return;
  }
  if(s.y<bottom(s)-24) {
    s.lost='fall';
    return;
  }
  extend(s);
  for (const p of s.platforms) {
    if(p.wall) rebound(s,p.wall,oldX,emit);
    if(p.broken) continue;
    const prevY=p.y;
    if(p.kind==='move') p.x=wrap(p.baseX+24*Math.sin(s.time*2+p.phase));
    if(p.kind==='lift') p.y=p.baseY+8*Math.sin(s.time*3+p.phase);
    if(p.drone){
      p.drone.x=wrap(p.baseX+width/2+50*Math.sin(s.time*1.6+p.phase));
      p.drone.y=p.y+26;
      if(s.shot || Math.abs(p.drone.y-s.y)<55) encounter(s,p,emit);
      if(s.lost) return;
    }
    if(Math.abs(p.y-s.y)>50) continue;
    const dx=Math.abs(distance(s.x,p.x));
    if(p.item && dx<25 && Math.abs(s.y-p.y-12)<24) collect(s,p,emit);
    if(s.vy>=0) continue;
    const pad=pads[p.boost];
    if(pad && old>=prevY+pad.height && s.y<=p.y+pad.height && dx<=pad.width/2+6) bounce(s,p,emit,pad);
    else if(old>=prevY && s.y<=p.y && dx<=p.w/2+10) bounce(s,p,emit);
  }
}
