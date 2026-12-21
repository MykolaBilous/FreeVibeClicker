import {seededRandom} from '../../random.js';
import {sizeRange} from '../../shared/campaign.js';

export const generator=2;
export const baseSeed = 71832;
export const range = sizeRange([2,3,4,5,6,7,8,9,10],8);
export const width=360, height=400, floor=354, radius=7;
export const clamp = (x,min,max) => Math.max(min,Math.min(max,x));

export function create(size,seed) {
  const random = seededRandom(seed);
  const blocks = [];
  for (let row=0;row<size;row++) {
    const gap = random(6);
    const shift = random(5);
    for (let col=0;col<8;col++) {
      if (Math.min(col,7-col)===gap) continue;
      blocks.push({x:9+43*col,y:30+22*row,color:(shift+Math.min(col,7-col))%5,
        kind:'plain',hp:1});
    }
  }
  // Spread pickups across the front and back so the first volley can reach one.
  const kinds=['plasma','bomb','fire','armor','arc','laser'];
  const pool=blocks.slice();
  const count=Math.min(blocks.length,6+Math.floor((size-2)*1.6));
  for(let i=0;i<count;i++){
    const front=pool.filter(b=>b.y===blocks.at(-1).y);
    const target=i===0 ? front[random(front.length)] : i===1 ? pool[random(6)] : pool[random(pool.length)];
    const index=pool.indexOf(target);
    const [block]=pool.splice(index,1);
    block.kind=kinds[i%kinds.length];
    if(block.kind==='armor') block.hp=2;
  }
  return {size,seed,generator,blocks,total:blocks.length,lives:3,moves:0,
    points:0,combo:0,power:null,charges:0,
    half:60-size*3,paddle:180,x:180,y:floor-radius,dx:random(2)?0.42:-0.42,dy:0,
    speed:188+size*13};
}

export function steer(s,x) {
  s.paddle = clamp(x,s.half,width-s.half);
  if (!s.dy) s.x=s.paddle;
}

export function launch(s) {
  if (s.dy || !s.lives || !s.blocks.length) return;
  s.moves++;
  s.dy=-Math.sqrt(1-s.dx*s.dx);
}

export function bounce(s) {
  s.combo=0;
  const dx = clamp((s.x-s.paddle)/s.half*0.88,-0.88,0.88);
  s.dx = Math.abs(dx)<0.1 ? Math.sign(s.dx)*0.1 : dx;
  s.dy = -Math.sqrt(1-s.dx*s.dx);
  s.y = floor-radius;
}

const charges={plasma:4,fire:3,arc:3};
const value={plain:100,armor:250,bomb:150,laser:150,plasma:150,fire:150,arc:150};
export function canResume(s){
  return Array.isArray(s.blocks) && s.blocks.every(b=>b && Object.hasOwn(value,b.kind)) &&
    [s.x,s.y,s.dx,s.dy,s.paddle,s.half,s.speed,s.lives,s.points,s.combo,s.charges].every(Number.isFinite) &&
    (s.power===null || Object.hasOwn(charges,s.power));
}
export const multiplier=s=>Math.max(1,Math.min(5,s.combo));

// Only a direct hit equips a power. Each blast can trigger more bombs or
// lasers, but each target is damaged at most once in the whole cascade.
export function strike(s,target,events){
  const power=s.power;
  const through=power==='plasma';
  if(power && --s.charges===0) s.power=null;
  const pending=new Set([target]);
  function blast(center){
    for(const other of s.blocks){
      if(Math.abs(other.x-center.x)<=43 && Math.abs(other.y-center.y)<=22) pending.add(other);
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
    if(block===target && charges[block.kind]){
      s.power=block.kind;
      s.charges=charges[block.kind];
    }
    s.combo++;
    const points=value[block.kind]*multiplier(s);
    s.points+=points;
    events?.push({type:'break',block,points});
  }
  s.blocks=s.blocks.filter(b=>b.hp>0);
  return through;
}

// At most half a radius per step. Resolve the contact on the entering axis.
export function advance(s,seconds,events) {
  if (!s.dy || !s.blocks.length) return;
  const steps = Math.ceil(s.speed*seconds/3);
  const distance = s.speed*seconds/steps;
  let effect;
  for (let i=0;i<steps;i++) {
    const oldY = s.y;
    s.x+=s.dx*distance;
    s.y+=s.dy*distance;
    if (s.x<radius || s.x>width-radius) {
      s.dx*=-1;
      s.x=clamp(s.x,radius,width-radius);
    }
    if (s.y<radius) {
      s.y=radius;
      s.dy=Math.abs(s.dy);
    }
    if (s.dy>0 && oldY<=floor-radius && s.y>=floor-radius && Math.abs(s.x-s.paddle)<=s.half+radius) {
      bounce(s);
      effect ??= 'place';
    }
    if (s.y>height+radius) {
      s.lives--;
      s.power=null;
      s.charges=s.combo=0;
      s.dy=0;
      s.dx=Math.sign(s.dx)*0.42;
      s.x=s.paddle;
      s.y=floor-radius;
      return 'arrowBump';
    }
    for (const b of s.blocks) {
      if (s.x<=b.x-radius || s.x>=b.x+40+radius || s.y<=b.y-radius || s.y>=b.y+18+radius) continue;
      const through=strike(s,b,events);
      effect='match';
      if(!s.blocks.length) return effect;
      if(through) break;
      if (oldY<=b.y-radius || oldY>=b.y+18+radius) {
        s.y=s.dy>0 ? b.y-radius : b.y+18+radius;
        s.dy*=-1;
      } else {
        s.x=s.dx>0 ? b.x-radius : b.x+40+radius;
        s.dx*=-1;
      }
      break;
    }
  }
  return effect;
}

export const progress = s => [s.total-s.blocks.length,s.total];
export const cost = s => 3-s.lives;
export const limit = () => 0;
export const score = s => s.lives;
