import {seededRandom} from '../../random.js';
import {sizeRange} from '../../shared/campaign.js';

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
      blocks.push({x:9+43*col,y:24+22*row,color:(shift+Math.min(col,7-col))%5,
        hp:row<size-3 && !random(3) ? 2 : 1});
    }
  }
  return {size,seed,generator:1,blocks,total:blocks.length,lives:3,moves:0,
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
  const dx = clamp((s.x-s.paddle)/s.half*0.88,-0.88,0.88);
  s.dx = Math.abs(dx)<0.1 ? Math.sign(s.dx)*0.1 : dx;
  s.dy = -Math.sqrt(1-s.dx*s.dx);
  s.y = floor-radius;
}

// At most half a radius per step. Resolve the contact on the entering axis.
export function advance(s,seconds) {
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
      s.dy=0;
      s.dx=Math.sign(s.dx)*0.42;
      s.x=s.paddle;
      s.y=floor-radius;
      return 'arrowBump';
    }
    for (const b of s.blocks) {
      if (s.x<=b.x-radius || s.x>=b.x+40+radius || s.y<=b.y-radius || s.y>=b.y+18+radius) continue;
      if (oldY<=b.y-radius || oldY>=b.y+18+radius) {
        s.y=s.dy>0 ? b.y-radius : b.y+18+radius;
        s.dy*=-1;
      } else {
        s.x=s.dx>0 ? b.x-radius : b.x+40+radius;
        s.dx*=-1;
      }
      if (!--b.hp) s.blocks.splice(s.blocks.indexOf(b),1);
      effect='match';
      if (!s.blocks.length) return effect;
      break;
    }
  }
  return effect;
}

export const progress = s => [s.total-s.blocks.length,s.total];
export const cost = s => 3-s.lives;
export const limit = () => 0;
export const score = s => s.lives;
