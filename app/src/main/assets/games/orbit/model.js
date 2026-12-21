import {seededRandom} from '../../random.js';
import {sizeRange} from '../../shared/campaign.js';

export const generator=3, baseSeed=71832;
export const range=sizeRange([4,5,6,7,8,9,10,11,12],10);
export const width=360, height=400, floor=350, radius=7, ceiling=26;
export const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
export const capsules=['wide','shrink','split','magnet','guns','shield','heart','slow','fast','tiny','fire','arc'];
export const hazards=['shrink','fast','tiny'];
export const durations={wide:18,shrink:12,magnet:14,guns:10,slow:14,fast:10,tiny:10};
const charges={plasma:4,fire:3,arc:3};
const value={plain:100,armor:250,bomb:150,laser:150,plasma:150,fire:150,arc:150};
const wings=[30,48,68];
export const shipIndex=s=>s.timers.shrink ? 0 : s.timers.wide ? 2 : 1;
const smallRadius=4.5;
export const ballRadius=s=>s.timers.tiny ? smallRadius : radius;
export const multiplier=s=>clamp(s.combo,1,5);
const cruise=size=>192+size*9;

function formation(size,random){
  const blocks=[];
  // Four-bit masks describe one wing of a mirrored formation, outside in.
  const patterns=[
    [15,7,11,13,14,15], [9,15,6,15,9], [3,7,15,14,12,14,15,7],
    [14,11,13,7,13,11], [15,9,11,13,9,15], [6,15,9,6,9,15],
    [12,14,7,11,13,14,7,3], [15,10,5,15,5,10]
  ];
  const pattern=patterns[random(patterns.length)];
  const start=random(pattern.length), hue=random(8), step=1+random(3);
  for(let row=0;row<size;row++){
    const mask=pattern[(start+row)%pattern.length];
    for(let col=0;col<8;col++){
      const wing=Math.min(col,7-col);
      if(mask & (1<<wing)) blocks.push({
        x:9+43*col,y:40+23*row,color:(hue+row+step*wing)%8,kind:'plain',hp:1
      });
    }
  }
  const pool=blocks.slice();
  const take=items=>items.splice(random(items.length),1)[0];
  const deck=capsules.slice();
  const front=blocks.filter(b=>b.y===blocks.at(-1).y);
  const first=take(front);
  first.drop=['wide','guns','split'][random(3)];
  deck.splice(deck.indexOf(first.drop),1);
  pool.splice(pool.indexOf(first),1);
  // Never hide a special block under another symbol. Drops are rolled at
  // creation so that replays, predictions and restored games agree.
  const kinds=['bomb','armor','plasma','laser','armor','fire','arc'];
  const special=Math.floor(blocks.length*.28);
  for(let i=0;i<special;i++){
    const block=take(pool);
    block.kind=kinds[i%kinds.length];
    if(block.kind==='armor') block.hp=2;
  }
  const count=Math.ceil(blocks.length*.32);
  for(let i=1;i<count;i++){
    if(!deck.length) deck.push(...capsules);
    take(pool).drop=take(deck);
  }
  return {blocks,first};
}

export function create(size,seed){
  const random=seededRandom(seed),{blocks,first}=formation(size,random);
  // The default aim introduces a collectible even on a first-tap launch.
  const offset=first.x+20-width/2;
  const dx=offset/Math.hypot(offset,floor-radius-(first.y+18+radius));
  return {size,seed,generator,blocks,total:blocks.length,lives:3,moves:0,
    points:0,combo:0,power:null,charges:0,orbit:0,shield:false,
    timers:{},drops:[],shots:[],extras:[],cooldown:0,hold:0,
    half:wings[1],paddle:180,x:180,y:floor-radius,dx:clamp(dx,-.85,.85),dy:0,
    speed:cruise(size)};
}

export function canResume(s){
  const finite=(obj,keys)=>keys.every(k=>Number.isFinite(obj?.[k]));
  const position=p=>finite(p,['x','y']);
  return finite(s,['dx','dy','paddle','half','speed','lives','points','combo','charges','orbit','hold','cooldown','total','moves']) &&
    position(s) && s.speed>0 && s.timers && Object.entries(s.timers).every(([k,v])=>Object.hasOwn(durations,k) && Number.isFinite(v) && v>0) &&
    s.half===wings[shipIndex(s)] && typeof s.shield==='boolean' &&
    Array.isArray(s.blocks) && s.blocks.every(b=>position(b) && Object.hasOwn(value,b.kind) && b.hp>0 &&
      Number.isInteger(b.color) && b.color>=0 && b.color<8 && (!b.drop || capsules.includes(b.drop))) &&
    Array.isArray(s.drops) && s.drops.every(d=>position(d) && capsules.includes(d.kind)) &&
    Array.isArray(s.shots) && s.shots.every(position) &&
    Array.isArray(s.extras) && s.extras.every(b=>position(b) && finite(b,['dx','dy'])) &&
    (s.power===null || Object.hasOwn(charges,s.power));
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
  s.combo=0;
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

function charge(s,kind){
  s.power=kind;
  s.charges=charges[kind];
}

export function collect(s,kind){
  if(durations[kind]){
    if(kind==='wide' || kind==='shrink') {delete s.timers.wide;delete s.timers.shrink;}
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
  }else if(charges[kind]) charge(s,kind);
}

// A cascade damages each block once. Only ball hits spend or equip charges.
export function strike(s,target,events,direct=true){
  const power=direct && s.power;
  const through=power==='plasma';
  if(power && --s.charges===0) s.power=null;
  const pending=new Set([target]);
  function blast(center){
    for(const other of s.blocks){
      if(Math.abs(other.x-center.x)<=43 && Math.abs(other.y-center.y)<=23) pending.add(other);
    }
  }
  if(power==='fire') blast(target);
  if(power==='arc'){
    const distance=b=>(b.x-target.x)**2+(b.y-target.y)**2;
    const closest=s.blocks.filter(b=>b!==target).sort((a,b)=>distance(a)-distance(b)).slice(0,2);
    for(const other of closest){
      pending.add(other);
      events?.push({type:'arc',from:target,to:other});
    }
  }
  for(const block of pending){
    if(block===target && through) block.hp=0;
    else block.hp--;
    if(block.hp>0){
      events?.push({type:'crack',block});
      continue;
    }
    if(block.kind==='bomb') blast(block);
    if(block.kind==='laser'){
      for(const other of s.blocks) if(other.y===block.y) pending.add(other);
    }
    if(direct && block===target && charges[block.kind]) charge(s,block.kind);
    if(block.drop) s.drops.push({x:block.x+20,y:block.y+9,kind:block.drop});
    s.combo++;
    const points=value[block.kind]*multiplier(s);
    s.points+=points;
    events?.push({type:'break',block,points});
  }
  s.blocks=s.blocks.filter(b=>b.hp>0);
  return through;
}

function returnBall(s,ball,events){
  bounce(s,ball);
  s.speed=Math.min(cruise(s.size)+60,s.speed+3);
  if(s.timers.magnet && !s.extras.length){
    s.hold=2;
    s.dy=0;
    s.x=s.paddle;
  }
  if(++s.orbit===5){
    s.orbit=0;
    const target=s.blocks.reduce((a,b)=>Math.abs(a.x+20-s.paddle)<Math.abs(b.x+20-s.paddle)?a:b);
    events?.push({type:'orbit',x:s.paddle,to:target});
    strike(s,target,events,false);
    return 'match';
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
    return returnBall(s,b,events);
  }
  if(b.y>=floor+34-r && s.shield && b.dy>0){
    s.shield=false;
    b.dy=-b.dy;
    events?.push({type:'save',x:b.x,y:b.y});
    return 'place';
  }
  if(b.y>height+r) return 'miss';
  for(const block of s.blocks){
    if(b.x<=block.x-r || b.x>=block.x+40+r || b.y<=block.y-r || b.y>=block.y+18+r) continue;
    if(!strike(s,block,events)){
      if(oldY<=block.y-r || oldY>=block.y+18+r){
        b.y=b.dy>0 ? block.y-r : block.y+18+r;
        b.dy*=-1;
      }else{
        b.x=b.dx>0 ? block.x-r : block.x+40+r;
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
    const target=s.blocks.find(b=>shot.x>=b.x && shot.x<=b.x+40 && shot.y>=b.y && shot.y<=b.y+18);
    if(target){
      strike(s,target,events,false);
      effect='match';
    }
    if(target || shot.y<ceiling) s.shots.splice(i,1);
  }
  return effect;
}

function loseLife(s){
  s.lives--;
  s.power=null;
  s.charges=s.combo=s.orbit=s.cooldown=s.hold=0;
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
