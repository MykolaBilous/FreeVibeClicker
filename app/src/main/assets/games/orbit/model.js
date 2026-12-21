import {sizeRange} from '../../shared/campaign.js';
import {formation,capsules,brickWidth,brickHeight,pitchX,pitchY} from './formations.js';

export {baseSeed,capsules} from './formations.js';
export const generator=4;
export const range=sizeRange([8,9,10,11,12,13,14,15,16],14);
export const width=360, height=400, floor=350, radius=7, ceiling=26;
export const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
export const hazards=['shrink','fast','tiny'];
export const durations={magnet:14,guns:10,slow:14,fast:10,tiny:10,fire:8};
const value={plain:100,armor:250,bomb:150};
const wings=[21,34,48,62,77];
export const shipIndex=s=>s.shipLevel+2;
const smallRadius=4.5;
export const ballRadius=s=>s.timers.tiny ? smallRadius : radius;
const cruise=size=>180+size*6;

export function create(size,seed){
  const {blocks,first}=formation(size,seed);
  // The default aim introduces a collectible even on a first-tap launch.
  const offset=first.x+brickWidth/2-width/2;
  const dx=offset/Math.hypot(offset,floor-radius-(first.y+brickHeight+radius));
  return {size,seed,generator,blocks,total:blocks.length,lives:3,moves:0,
    points:0,shipLevel:0,shield:false,
    timers:{},drops:[],shots:[],extras:[],cooldown:0,hold:0,
    half:wings[2],paddle:180,x:180,y:floor-radius,dx:clamp(dx,-.85,.85),dy:0,
    speed:cruise(size)};
}

export function canResume(s){
  const finite=(obj,keys)=>keys.every(k=>Number.isFinite(obj?.[k]));
  const position=p=>finite(p,['x','y']);
  return finite(s,['dx','dy','paddle','half','speed','lives','points','hold','cooldown','total','moves']) &&
    position(s) && s.speed>0 && s.timers && Object.entries(s.timers).every(([k,v])=>Object.hasOwn(durations,k) && Number.isFinite(v) && v>0) &&
    Number.isInteger(s.shipLevel) && s.half===wings[shipIndex(s)] && typeof s.shield==='boolean' &&
    Array.isArray(s.blocks) && s.blocks.every(b=>position(b) && Object.hasOwn(value,b.kind) && b.hp>0 &&
      Number.isInteger(b.color) && b.color>=0 && b.color<8 && (!b.drop || capsules.includes(b.drop))) &&
    Array.isArray(s.drops) && s.drops.every(d=>position(d) && capsules.includes(d.kind)) &&
    Array.isArray(s.shots) && s.shots.every(position) &&
    Array.isArray(s.extras) && s.extras.every(b=>position(b) && finite(b,['dx','dy']));
}

export function steer(s,x){
  s.paddle=clamp(x,s.half,width-s.half);
  if(!s.dy) s.x=s.paddle;
}

export function launch(s){
  if(s.dy || !s.lives || !s.blocks.length) return;
  if(!s.hold) s.moves++;
  s.hold=0;
  s.dy=-Math.sqrt(1-s.dx*s.dx);
}

export function bounce(s,ball=s){
  const dx=clamp((ball.x-s.paddle)/s.half*.89,-.89,.89);
  ball.dx=Math.abs(dx)<.11 ? (Math.sign(ball.dx)||1)*.11 : dx;
  ball.dy=-Math.sqrt(1-ball.dx*ball.dx);
  ball.y=floor-ballRadius(s);
}

function refit(s){
  s.half=wings[shipIndex(s)];
  steer(s,s.paddle);
  if(!s.dy) s.y=floor-ballRadius(s);
}

export function collect(s,kind){
  if(kind==='wide' || kind==='shrink'){
    s.shipLevel=clamp(s.shipLevel+(kind==='wide' ? 1 : -1),-2,2);
    refit(s);
  }else if(durations[kind]){
    if(kind==='fast' || kind==='slow') {delete s.timers.fast;delete s.timers.slow;}
    s.timers[kind]=durations[kind];
    refit(s);
  }else if(kind==='shield') s.shield=true;
  else if(kind==='heart'){
    if(s.lives===3) s.points+=500;
    else s.lives++;
  }else if(kind==='split'){
    for(const dx of [-.66,.66]){
      if(s.extras.length>=4) break;
      s.extras.push({x:s.x,y:s.y,dx,dy:-Math.sqrt(1-dx*dx)});
    }
    if(s.hold) launch(s);
  }
}

// One explosion chain can damage a given block only once.
export function strike(s,target,events){
  const pending=new Set([target]);
  for(const block of pending){
    if(--block.hp>0){
      events?.push({type:'crack',block});
      continue;
    }
    if(block.kind==='bomb'){
      for(const other of s.blocks){
        if(Math.abs(other.x-block.x)<=pitchX && Math.abs(other.y-block.y)<=pitchY) pending.add(other);
      }
    }
    if(block.drop) s.drops.push({x:block.x+brickWidth/2,y:block.y+brickHeight/2,kind:block.drop});
    const points=value[block.kind];
    s.points+=points;
    events?.push({type:'break',block,points});
  }
  s.blocks=s.blocks.filter(b=>b.hp>0);
}

function returnBall(s,ball){
  bounce(s,ball);
  s.speed=Math.min(cruise(s.size)+60,s.speed+3);
  if(s.timers.magnet && !s.extras.length){
    s.hold=2;
    s.dy=0;
    s.x=s.paddle;
  }
  return 'place';
}

function fly(s,b,dt,events){
  const r=ballRadius(s);
  const distance=s.speed*dt*(s.timers.slow ? .73 : s.timers.fast ? 1.32 : 1);
  const oldY=b.y;
  b.x+=b.dx*distance;
  b.y+=b.dy*distance;
  if(b.x<r || b.x>width-r){
    b.dx=b.x<r ? Math.abs(b.dx) : -Math.abs(b.dx);
    b.x=clamp(b.x,r,width-r);
  }
  if(b.y<ceiling+r){
    b.y=ceiling+r;
    b.dy=Math.abs(b.dy);
  }
  // Keep the contact window open if a micro ball grows near the ship.
  if(b.dy>0 && oldY<=floor-smallRadius && b.y>=floor-r && Math.abs(b.x-s.paddle)<=s.half+r){
    return returnBall(s,b);
  }
  if(b.y>=floor+34-r && s.shield && b.dy>0){
    s.shield=false;
    b.dy=-b.dy;
    events?.push({type:'save',x:b.x,y:b.y});
    return 'place';
  }
  if(b.y>height+r) return 'miss';
  for(const block of s.blocks){
    if(b.x<=block.x-r || b.x>=block.x+brickWidth+r || b.y<=block.y-r || b.y>=block.y+brickHeight+r) continue;
    strike(s,block,events);
    if(!s.timers.fire || block.hp>0){
      if(oldY<=block.y-r || oldY>=block.y+brickHeight+r){
        b.y=b.dy>0 ? block.y-r : block.y+brickHeight+r;
        b.dy*=-1;
      }else{
        b.x=b.dx>0 ? block.x-r : block.x+brickWidth+r;
        b.dx*=-1;
      }
    }
    return 'match';
  }
}

function equipment(s,dt,events){
  let effect;
  for(const kind in s.timers){
    if((s.timers[kind]-=dt)<=0){
      delete s.timers[kind];
      refit(s);
      effect=''; // refresh the status without a sound
    }
  }
  for(let i=s.drops.length-1;i>=0;i--){
    const d=s.drops[i];
    d.y+=dt*108;
    if(d.y>=floor-10 && d.y<=floor+16 && Math.abs(d.x-s.paddle)<=s.half+8){
      collect(s,d.kind);
      events?.push({type:'catch',kind:d.kind,x:d.x,y:d.y});
      effect=hazards.includes(d.kind) ? 'arrowBump' : 'place';
      s.drops.splice(i,1);
    }else if(d.y>height+12) s.drops.splice(i,1);
  }
  s.cooldown=Math.max(0,s.cooldown-dt);
  if(s.timers.guns && !s.cooldown){
    for(const side of [-1,1]) s.shots.push({x:s.paddle+side*(s.half-7),y:floor});
    s.cooldown=.42;
  }
  for(let i=s.shots.length-1;i>=0;i--){
    const shot=s.shots[i];
    shot.y-=dt*465;
    const target=s.blocks.find(b=>shot.x>=b.x && shot.x<=b.x+brickWidth && shot.y>=b.y && shot.y<=b.y+brickHeight);
    if(target){
      strike(s,target,events);
      effect='match';
    }
    if(target || shot.y<ceiling) s.shots.splice(i,1);
  }
  return effect;
}

function loseLife(s){
  s.lives--;
  s.shipLevel=0;
  s.cooldown=s.hold=0;
  s.timers={};
  s.shield=false;
  s.drops.length=s.shots.length=0;
  s.speed=cruise(s.size);
  s.dy=0;
  s.dx=(Math.sign(s.dx)||1)*.42;
  refit(s);
}

// Substeps keep even the smallest ball and laser bolts inside a tile on entry.
export function advance(s,seconds,events){
  if((!s.dy && !s.hold) || !s.blocks.length) return;
  const steps=Math.ceil(seconds*180),dt=seconds/steps;
  let effect;
  for(let i=0;i<steps;i++){
    effect=equipment(s,dt,events) ?? effect;
    if(!s.blocks.length) return 'match';
    if(s.hold){
      if(s.hold>dt){s.hold-=dt;continue;}
      launch(s);
      effect='place';
    }
    // Process the main ball last, so a promoted survivor never moves twice.
    for(let j=s.extras.length-1;j>=-1;j--){
      const result=fly(s,j<0 ? s : s.extras[j],dt,events);
      if(!s.blocks.length) return 'match';
      if(result==='miss'){
        if(j>=0) s.extras.splice(j,1);
        else if(s.extras.length) Object.assign(s,s.extras.pop());
        else {loseLife(s);return 'arrowBump';}
        effect='place';
      }else effect=result ?? effect;
    }
  }
  return effect;
}

export const progress=s=>[s.total-s.blocks.length,s.total];
export const cost=s=>3-s.lives;
export const limit=()=>0;
export const score=s=>s.lives;
