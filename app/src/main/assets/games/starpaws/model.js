import {seededRandom} from '../../random.js';
import {variant} from '../../shared/record-run.js';
import {campaignLength,sizeRange} from '../../shared/campaign.js';

export const width=360, step=1/120;
export const range=sizeRange([50,100,150,200,300,400,500,750,1000],1000);
export const unlock={spring:2,move:4,crystal:7,crack:12,lift:20,shield:26,drone:26};
export const elements=Object.keys(unlock);
export const generator=1;
const gravity=1270, jump=555, speed=285;
const wrap=x=>(x+width)%width;
export const distance=(a,b)=>wrap(a-b+width/2)-width/2;
export const height=s=>Math.floor(s.peak/10);
export const bottom=s=>Math.max(-55,s.peak-215);
export const score=s=>Math.max(1,3-s.hints);

export function campaignBoard(level) {
  if (!Number.isInteger(level) || level<1 || level>campaignLength) throw new RangeError('Invalid level');
  const size=50+4*(level-1)+(level%10===0 ? 50 : 0);
  return create(size,(0x5ca7+Math.imul(level,2654435761))>>>0,
    elements.filter(key=>unlock[key]<=level),level);
}

// A zero target denotes an endless climb. Generate each ledge from its own
// index so a restored run needs neither a replay nor a serialized RNG.
export function create(size,seed,enabled=elements,level=0) {
  if(!level && size!==0 && !range.allows(size)) throw new RangeError('Invalid height');
  const s={generator,size,seed,level,enabled:elements.filter(key=>enabled.includes(key)),
    x:180,y:0,vx:0,vy:jump,peak:0,time:0,rows:0,moves:0,hints:0,
    shield:false,charge:0,pulse:0,flight:0,slow:0,
    platforms:[{x:180,y:0,baseX:180,baseY:0,w:102,kind:'plain'}]};
  extend(s);
  return s;
}

function extend(s) {
  const platforms=s.platforms;
  while(platforms[0].y < bottom(s)-50) platforms.shift();
  let prev=platforms.at(-1);
  while(prev.baseY < bottom(s)+800 && (!s.size || prev.baseY < s.size*10-55)){
    const i=++s.rows;
    const random=seededRandom(s.seed+Math.imul(i,0x9e3779b1));
    const has=key=>s.enabled.includes(key);
    const difficulty=s.level ? (s.level-1)/99 : s.size ? .45 : Math.min(1,i/90);
    // Even the highest moving step is below the 121-unit jump apex.
    // Adjacent centres are within steering range on either side of the seam.
    const y=prev.baseY+64+random(15)+Math.round(difficulty*20);
    const x=wrap(prev.baseX+(random(2) ? 1 : -1)*(69+random(25)+Math.round(difficulty*22)));
    const kinds=['move','lift','crack','spring'].filter(has);
    let kind='plain';
    if(i>1 && kinds.length && random(100)<50+35*difficulty) kind=kinds[random(kinds.length)];
    // Give every selected platform a spot even on a short custom route.
    if (!s.level && s.size && i>=2 && i<2+kinds.length) kind=kinds[(s.seed+i-2)%kinds.length];
    // Each stretch of the endless climb includes every enabled special ledge.
    if(!s.size && i>1 && kinds.length){
      const block=kinds.length+2;
      const index=(i-2)%block;
      if(index<kinds.length) kind=variant(s.seed+Math.floor((i-2)/block),index,kinds);
    }
    if (i===2 && s.level && has('spring')) kind='spring';
    if (i===3 && s.level && kinds.some(key=>unlock[key]===s.level)) kind=kinds.find(key=>unlock[key]===s.level);
    const p={kind,x,y,baseX:x,baseY:y,w:Math.round(89-29*difficulty),phase:random(628)/100};
    if(has('shield') && i%9===2) p.item='shield';
    else if(has('crystal') && (i%3===1 || (!s.level && s.size===50 && i===5))) p.item='crystal';
    if(has('drone') && i>3 && i%Math.max(3,6-Math.floor(3*difficulty))===0){
      p.drone={x:wrap(x+width/2),y:y+26};
    }
    platforms.push(p);
    prev=p;
  }
}

export function usePulse(s) {
  if(s.pulse>0 || s.lost || s.won) return false;
  s.pulse=2.4;
  s.moves++;
  return true;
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

function bounce(s,p,emit) {
  s.moves++;
  s.y=p.y;
  s.vy=p.kind==='spring' ? 815 : jump;
  if(p.kind==='crack') p.broken=true;
  emit(p.kind==='spring' ? 'spring' : p.broken ? 'break' : 'bounce',p);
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
  if((s.pulse>2 && dx*dx+dy*dy<125*125) || (s.flight && Math.abs(dy)<32 && Math.abs(dx)<32)){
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
  s.vx+=(dir*speed-s.vx)*Math.min(1,dt*(dir ? 16 : 24));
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
    if(p.broken) continue;
    const prevY=p.y;
    if(p.kind==='move') p.x=wrap(p.baseX+24*Math.sin(s.time*2+p.phase));
    if(p.kind==='lift') p.y=p.baseY+8*Math.sin(s.time*3+p.phase);
    if(p.drone){
      p.drone.x=wrap(p.baseX+width/2+50*Math.sin(s.time*1.6+p.phase));
      p.drone.y=p.y+26;
    }
    if(Math.abs(p.y-s.y)>175) continue;
    if(p.drone) encounter(s,p,emit);
    if(s.lost) return;
    const dx=Math.abs(distance(s.x,p.x));
    if(p.item && dx<25 && Math.abs(s.y-p.y-12)<24) collect(s,p,emit);
    if(s.vy<0 && old>=prevY && s.y<=p.y && dx<=p.w/2+10) bounce(s,p,emit);
  }
}
