import {sizeRange} from '../../shared/campaign.js';
import {formation,capsules,brickWidth,brickHeight,pitchX,pitchY,crystal,bombColor,prismColor} from './formations.js';

export {baseSeed,capsules} from './formations.js';
export const generator=5;
export const range=sizeRange([8,9,10,11,12,13,14,15,16],14);
export const width=360, height=400, floor=350, radius=5, ceiling=26;
const maxHeight=540;
export const shipY=s=>s.height-(height-floor);
export const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
export const hazards=['shrink','fast','tiny'];
export const durations={magnet:14,guns:10,slow:14,fast:10,fire:8};
const value={plain:100,bomb:150,prism:300};
const wings=[21,34,48,62,77];
export const shipIndex=s=>s.shipLevel+2;
export const ballRadius=s=>radius+s.ballLevel;
const cruise=size=>180+size*6;

function openingAngle(first,ship){
  const offset=first.x+brickWidth/2-width/2;
  return clamp(offset/Math.hypot(offset,ship-first.y-brickHeight-2*radius),-.85,.85);
}

// Record runs include steel, bombs and prisms from the opening round.
export function recordBoard(run){
  const level=Math.min(84,25+run.streak*5+(run.seed%12));
  return create(run.size,run.seed,level,run);
}

// The builder keeps the first campaign difficulty for its row count.
export function create(size,seed,level=1+12*(size-8),run){
  const {blocks,walls,first}=formation(size,seed,level,run);
  return {size,seed,level,generator,height,blocks,walls,total:blocks.length,lives:3,moves:0,
    points:0,shipLevel:0,ballLevel:0,shield:false,
    timers:{},drops:[],shots:[],extras:[],cooldown:0,hold:false,aim:0,ricochets:0,
    half:wings[2],paddle:180,x:180,y:floor-radius,dx:openingAngle(first,floor),dy:0,
    speed:cruise(size)};
}

export function canResume(s){
  // Saves made before variable-height fields always used a 400-unit board.
  if(s.height===undefined) s.height=height;
  if(!Number.isInteger(s.height) || s.height<height || s.height>maxHeight) return false;
  const finite=(obj,keys)=>keys.every(k=>Number.isFinite(obj?.[k]));
  const position=p=>finite(p,['x','y']);
  const validBlock=b=>{
    if(!position(b) || !Number.isInteger(b.hp) || b.hp<1) return false;
    if(b.kind==='plain') return b.hp<crystal.length && b.color===crystal[b.hp] && (!b.drop || capsules.includes(b.drop));
    return b.hp===1 && !b.drop && ((b.kind==='bomb' && b.color===bombColor) || (b.kind==='prism' && b.color===prismColor));
  };
  // Existing boards used a countdown for the main ball and a timed size penalty.
  if(s.ballLevel===undefined && Number.isFinite(s.hold) && s.timers && Array.isArray(s.extras) && s.extras.every(position)){
    s.ricochets=0;
    s.ballLevel=s.timers.tiny ? -1 : 0;
    delete s.timers.tiny;
    s.hold=s.hold>0;
    s.aim=s.dx;
    for(const b of s.extras){b.hold=false;b.ricochets=0;}
    if(!s.dy) s.y=shipY(s)-ballRadius(s);
  }
  return finite(s,['level','dx','dy','paddle','half','speed','lives','points','aim','cooldown','total','moves']) &&
    Number.isInteger(s.ballLevel) && Math.abs(s.ballLevel)<=2 && typeof s.hold==='boolean' && (!s.hold || !s.dy) &&
    position(s) && s.speed>0 && s.timers && Object.entries(s.timers).every(([k,v])=>Object.hasOwn(durations,k) && Number.isFinite(v) && v>0) &&
    Number.isInteger(s.shipLevel) && s.half===wings[shipIndex(s)] && typeof s.shield==='boolean' &&
    Array.isArray(s.blocks) && s.blocks.every(validBlock) &&
    Array.isArray(s.walls) && s.walls.every(b=>position(b) && b.kind==='steel') &&
    Array.isArray(s.drops) && s.drops.every(d=>position(d) && capsules.includes(d.kind)) &&
    Array.isArray(s.shots) && s.shots.every(position) &&
    Array.isArray(s.extras) && s.extras.every(b=>position(b) && finite(b,['dx','dy']) && b.hold===(b.dy===0));
}

export const ready=s=>!s.dy || s.extras.some(b=>b.hold);
export const moving=s=>!!s.dy || s.extras.some(b=>!b.hold);

// Extend only the open lane. Rotation leaves the block grid intact and
// keeps objects near the wings on the same side of the collision plane.
export function resizeField(s,availableHeight){
  const next=clamp(Math.round(availableHeight),height,maxHeight);
  if(next===s.height) return;
  const old=shipY(s);
  s.height=next;
  const ship=shipY(s);
  const edge=Math.max(ceiling,...s.blocks.map(b=>b.y+brickHeight),...s.walls.map(b=>b.y+brickHeight))+8;
  function shift(b){
    if(b.y>=old-16) b.y+=ship-old;
    else if(b.y>edge) b.y=edge+(b.y-edge)*(ship-16-edge)/(old-16-edge);
  }
  shift(s);
  s.extras.forEach(shift);
  s.shots.forEach(shift);
  s.drops.forEach(shift);
  if(!s.moves && !s.dy){
    const first=s.blocks.find(b=>b.drop==='wide' && openingAngle(b,old)===s.dx);
    if(first) s.dx=openingAngle(first,ship);
  }
}

// Keep every caught ball on the ship. Spread their launch angles as well
// as their positions, even if the pickups arrived at the same instant.
function dock(s){
  let count=s.dy ? 0 : 1;
  for(const b of s.extras) if(b.hold) count++;
  if(!count) return;
  const r=ballRadius(s);
  const step=count===1 ? 0 : Math.min(2*r+3,2*(s.half-r)/(count-1));
  const spread=Math.min(.64,(count-1)*.21);
  let index=0;
  for(let i=-1;i<s.extras.length;i++){
    const b=i<0 ? s : s.extras[i];
    if(b.dy) continue;
    const slot=index++-(count-1)/2;
    b.x=s.paddle+slot*step;
    b.y=shipY(s)-r;
    if(b.hold) b.dx=s.aim*(1-spread)+slot*2*spread/Math.max(1,count-1);
  }
}

export function steer(s,x){
  s.paddle=clamp(x,s.half,width-s.half);
  if(ready(s)) dock(s);
}

export function aim(s,delta){
  if(!ready(s)) return;
  if(!s.dy && !s.hold) s.dx=clamp(s.dx+delta,-.85,.85);
  else s.aim=clamp(s.aim+delta,-.85,.85);
  dock(s);
}

export function launch(s){
  if(!ready(s) || !s.lives || !s.blocks.length) return false;
  if(!s.dy && !s.hold) s.moves++;
  for(let i=-1;i<s.extras.length;i++){
    const b=i<0 ? s : s.extras[i];
    if(b.dy) continue;
    b.hold=false;
    b.dy=-Math.sqrt(1-b.dx*b.dx);
  }
  return true;
}

function shoot(s){
  if(!s.timers.guns || s.cooldown) return;
  for(const side of [-1,1]) s.shots.push({x:s.paddle+side*(s.half-7),y:shipY(s)});
  s.cooldown=.42;
}

export function bounce(s,ball=s){
  const dx=clamp((ball.x-s.paddle)/s.half*.89,-.89,.89);
  ball.dx=Math.abs(dx)<.11 ? (Math.sign(ball.dx)||1)*.11 : dx;
  ball.dy=-Math.sqrt(1-ball.dx*ball.dx);
  ball.y=shipY(s)-ballRadius(s);
}

function refit(s){
  s.half=wings[shipIndex(s)];
  steer(s,s.paddle);
}

function triple(s){
  const initial=s.extras.length;
  // Vary the fan on successive splits so simultaneous pickups don't
  // stack the new balls on the same tracks.
  const angle=.52/Math.sqrt(initial+1);
  for(let i=-1;i<initial;i++){
    const parent=i<0 ? s : s.extras[i];
    for(const side of [-1,1]){
      const center=clamp(Math.asin(parent.dx),-1.25+angle,1.25-angle);
      const horizontal=Math.sin(center+side*angle);
      const dy=parent.dy ? Math.sign(parent.dy)*Math.sqrt(1-horizontal*horizontal) : 0;
      s.extras.push({x:parent.x,y:parent.y,dx:horizontal,dy,hold:!dy,ricochets:0});
    }
  }
  if(ready(s)) dock(s);
}

export function collect(s,kind){
  if(kind==='wide' || kind==='shrink'){
    s.shipLevel=clamp(s.shipLevel+(kind==='wide' ? 1 : -1),-2,2);
    refit(s);
  }else if(kind==='large' || kind==='tiny'){
    const floor=shipY(s);
    s.ballLevel=clamp(s.ballLevel+(kind==='large' ? 1 : -1),-2,2);
    const r=ballRadius(s);
    for(let i=-1;i<s.extras.length;i++){
      const b=i<0 ? s : s.extras[i];
      b.x=clamp(b.x,r,width-r);
      if(kind==='large' && b.dy>0 && b.y<=floor-r+1) b.y=Math.min(b.y,floor-r);
    }
    dock(s);
  }else if(durations[kind]){
    if(kind==='fast' || kind==='slow') {delete s.timers.fast;delete s.timers.slow;}
    s.timers[kind]=durations[kind];
    refit(s);
  }else if(kind==='shield') s.shield=true;
  else if(kind==='heart'){
    if(s.lives===3) s.points+=500;
    else s.lives++;
  }else if(kind==='split') triple(s);
}

function needsWeapon(s){
  return !s.timers.fire && !s.timers.guns && !s.drops.some(d=>d.kind==='guns' || d.kind==='fire');
}

// Only a direct weapon hit can open a prism. A blast never inherits the
// weapon that set it off, and a chain damages each neighbor at most once.
export function strike(s,target,events,source='ball'){
  if(target.kind==='steel') return false;
  if(target.kind==='prism' && source!=='fire' && source!=='laser'){
    if(needsWeapon(s)) s.drops.push({x:target.x+brickWidth/2,y:target.y+brickHeight,kind:'guns'});
    return false;
  }
  const pending=new Set([target]);
  for(const block of pending){
    if(block.kind==='prism' && block!==target) continue;
    if(--block.hp>0){
      block.color=crystal[block.hp];
      s.points+=50;
      events?.push({type:'hit',block,points:50});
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
  return target.hp===0;
}

function returnBall(s,ball){
  bounce(s,ball);
  ball.ricochets=0;
  s.speed=Math.min(cruise(s.size)+60,s.speed+3);
  if(s.timers.magnet){
    if(!ready(s)) s.aim=ball.dx;
    ball.hold=true;
    ball.dy=0;
    dock(s);
  }
  return 'place';
}

function fly(s,b,dt,events){
  const floor=shipY(s);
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
  if(b.dy>0 && oldY<=floor-r && b.y>=floor-r && Math.abs(b.x-s.paddle)<=s.half+r){
    return returnBall(s,b);
  }
  if(b.y>=floor+34-r && s.shield && b.dy>0){
    s.shield=false;
    b.dy=-b.dy;
    events?.push({type:'save',x:b.x,y:b.y});
    return 'place';
  }
  if(b.y>s.height+r) return 'miss';
  const block=contact(s,b.x,b.y,r);
  if(block){
    const broken=strike(s,block,events,s.timers.fire ? 'fire' : 'ball');
    b.ricochets=block.kind==='steel' ? (b.ricochets ?? 0)+1 : 0;
    if(!s.timers.fire || !broken){
      if(oldY<=block.y-r || oldY>=block.y+brickHeight+r){
        b.y=b.dy>0 ? block.y-r : block.y+brickHeight+r;
        b.dy*=-1;
      }else{
        b.x=b.dx>0 ? block.x-r : block.x+brickWidth+r;
        b.dx*=-1;
      }
      // A smaller ball can loop indefinitely between steel and the ceiling.
      if(b.ricochets>=5){
        b.ricochets=0;
        b.dx=(Math.sign(b.dx)||1)*(Math.abs(b.dx)>.6 ? .37 : .73);
        b.dy=Math.sign(b.dy)*Math.sqrt(1-b.dx*b.dx);
      }
    }
    return broken ? 'match' : 'place';
  }
}

function overlap(list,x,y,r){
  for(const b of list){
    if(x>b.x-r && x<b.x+brickWidth+r && y>b.y-r && y<b.y+brickHeight+r) return b;
  }
}

function contact(s,x,y,r){
  return overlap(s.walls,x,y,r) ?? overlap(s.blocks,x,y,r);
}

function equipment(s,dt,events){
  const floor=shipY(s);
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
    }else if(d.y>s.height+12) s.drops.splice(i,1);
  }
  s.cooldown=Math.max(0,s.cooldown-dt);
  shoot(s);
  for(let i=s.shots.length-1;i>=0;i--){
    const shot=s.shots[i];
    shot.y-=dt*465;
    const target=contact(s,shot.x,shot.y,0);
    if(target && target.kind!=='steel'){
      strike(s,target,events,'laser');
      effect='match';
    }
    if(target || shot.y<ceiling) s.shots.splice(i,1);
  }
  return effect;
}

function loseLife(s){
  s.lives--;
  s.shipLevel=s.ballLevel=0;
  s.cooldown=s.aim=s.ricochets=0;
  s.hold=false;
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
  // Keep a fresh pickup within reach even after a miss or an expired
  // power-up when no ordinary bricks remain to supply another weapon.
  if(s.blocks[0].kind==='prism' && s.blocks.every(b=>b.kind==='prism') && needsWeapon(s)){
    s.drops.push({x:s.paddle,y:ceiling+12,kind:'guns'});
  }
  const steps=Math.ceil(seconds*180),dt=seconds/steps;
  let effect;
  for(let i=0;i<steps;i++){
    effect=equipment(s,dt,events) ?? effect;
    if(!s.blocks.length) return 'match';
    // Process the main ball last, so a promoted survivor never moves twice.
    for(let j=s.extras.length-1;j>=-1;j--){
      const ball=j<0 ? s : s.extras[j];
      if(ball.hold) continue;
      const result=fly(s,ball,dt,events);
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
