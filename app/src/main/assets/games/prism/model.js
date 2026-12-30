import {sizeRange} from '../../shared/campaign.js';
import {seededRandom} from '../../random.js';

export const baseSeed=0x5c17ef, generator=1;
export const range=sizeRange([2,3,4,5,6,7,8,9,10],8);
export const height=360, middle=height/2;
export const progress=s=>[Math.floor(100*s.x/s.finish),100];
export const cost=s=>s.coins;
export const limit=s=>s.target;
export const score=s=>1+Number(s.coins>=s.target)+Number(!s.hints);
export const lost=s=>s.lost;

// Each section joins the next at the centre, flying upwards. The distances
// between turns give a continuous, playable 45-degree line through every seed.
// Geometry is regenerated on load so only the flight itself goes into storage.
export function course({seed,size,level,record}){
  const random=seededRandom(seed);
  const difficulty=level ? (level-1)/83 : (size-2)/6;
  const nodes=[{x:0,y:middle,top:12,bottom:height-12}];
  const coins=[],saws=[],gates=[],beacons=[];
  const speed=155+Math.round(95*difficulty);
  const first=level===1;
  let x=0,y=middle;
  for(let section=0;section<size;section++){
    const turns=first ? 4 : 6;
    // Alternate broad arcs, climbing steps, dives and short slaloms.
    const pattern=first ? section : random(4);
    for(let i=0;i<turns;i++){
      const sign=i%2 ? 1 : -1;
      const bias=pattern===1 ? -25 : pattern===2 ? 25 : 0;
      const span=(pattern===3 ? 46 : 61)+random(27);
      const next=middle+sign*span+bias;
      const dx=Math.abs(next-y);
      if(!i || i%2 || random(2)) {
        const shift=Math.round(dx*(i===0 ? .79 : .64));
        coins.push({x:x+shift,y:y+sign*shift});
      }
      x+=dx;
      y=next;
      const clearance=94-Math.round(45*difficulty)+random(20);
      const inner=clearance+(first ? 29 : 4)+random(37);
      const top=Math.max(10,y-(sign<0 ? clearance : inner));
      const bottom=Math.min(height-10,y+(sign>0 ? clearance : inner));
      const node={x,y,top,bottom};
      const sawAllowed=!level || level>=2 || section>0;
      if(sawAllowed && i>0 && (i===2 || random(100)<18+difficulty*36)){
        const radius=18+random(8);
        // Open a second lane on some turns so players can cut around a rotor.
        const split=(!level || level>=4) && i===2 && pattern!==3;
        if(split) node.bottom=height-10;
        saws.push({x,y:split ? middle+25 : y-sign*(inner+radius*.15),radius});
      }else if((!level || level>=3) && i===turns-2 && (section%2===0 || random(2))){
        gates.push({x,y});
      }
      nodes.push(node);
    }
    x+=y-middle;
    y=middle;
    nodes.push({x,y,top:12,bottom:height-12});
    if(section<size-1 && !record) beacons.push(x);
  }
  return {nodes,coins,saws,gates,beacons,speed,finish:x};
}

export function create(size,seed,level=0,record=false){
  if(!range.allows(size)) throw new RangeError('Invalid section count');
  const s={generator,size,seed,level,record};
  const track=course(s);
  return {...s,x:0,y:middle,up:true,finish:track.finish,moves:0,hints:0,crashes:0,lost:false,
    coins:0,taken:[],target:Math.ceil(track.coins.length/2),checkpoint:0,boost:0,slow:0};
}
export const recordBoard=run=>create(run.size,run.seed,0,true);

export function hint(s){
  if(s.slow || s.lost || s.x>=s.finish) return false;
  s.hints++;
  s.slow=420;
  return true;
}

function crash(s,track){
  s.crashes++;
  if(s.record){
    s.lost=true;
    return;
  }
  s.x=s.checkpoint;
  s.y=middle;
  s.up=true;
  s.boost=s.slow=0;
  s.taken=s.taken.filter(i=>track.coins[i].x<s.x);
  s.coins=s.taken.length;
}

// Binary search keeps the cost independent of the number of past sections.
export function lowerBound(items,x){
  let lo=0,hi=items.length;
  while(lo<hi){
    const mid=(lo+hi)>>>1;
    if(items[mid].x<x) lo=mid+1;
    else hi=mid;
  }
  return lo;
}

function collision(track,x,y){
  const right=Math.max(1,lowerBound(track.nodes,x));
  const a=track.nodes[right-1],b=track.nodes[right];
  const t=(x-a.x)/(b.x-a.x);
  if(y<=a.top+(b.top-a.top)*t+8 || y>=a.bottom+(b.bottom-a.bottom)*t-8) return true;
  for(let i=lowerBound(track.saws,x-32);i<track.saws.length;i++){
    const blade=track.saws[i];
    if(blade.x>x+32) break;
    if((x-blade.x)**2+(y-blade.y)**2<=(blade.radius+5)**2) return true;
  }
  return false;
}

// Step by distance, splitting long frames so thin obstacles and pickups
// cannot be skipped. A crash ends this frame even when it rewinds the ship.
export function advance(s,track,seconds,up,emit=()=>{}){
  if(s.lost || s.x>=s.finish) return;
  s.up=up;
  while(seconds>0){
    const speed=track.speed*(s.boost ? 1.32 : 1)*(s.slow ? .5 : 1);
    const dx=Math.min(seconds*speed,3,s.finish-s.x);
    seconds-=dx/speed;
    const from=s.x;
    s.x+=dx;
    s.y+=up ? -dx : dx;
    s.boost=Math.max(0,s.boost-dx);
    s.slow=Math.max(0,s.slow-dx);
    if(collision(track,s.x,s.y)){
      const x=s.x,y=s.y;
      crash(s,track);
      emit('crash',x,y);
      return;
    }
    for(let i=lowerBound(track.coins,s.x-24);i<track.coins.length;i++){
      const coin=track.coins[i];
      if(coin.x>s.x+24) break;
      if((s.x-coin.x)**2+(s.y-coin.y)**2<=24**2 && !s.taken.includes(i)){
        s.taken.push(i);
        s.coins++;
        emit('coin',coin.x,coin.y);
      }
    }
    const gate=track.gates[lowerBound(track.gates,from)];
    if(gate && from<=gate.x && s.x>gate.x && Math.abs(gate.y-s.y)<46){
      s.boost=250;
      emit('boost',gate.x,gate.y);
    }
    for(const x of track.beacons){
      if(from<x && s.x>=x){
        s.checkpoint=x;
        emit('beacon',x,s.y);
      }
    }
    if(s.x>=s.finish){
      emit('finish',s.x,s.y);
      return;
    }
  }
}
