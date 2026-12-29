import {seededRandom} from '../../random.js';

export const maps=['wood','ruins','frost','forge','fen','crypt','dunes','reef'];
// Four one-time chests, one per ring. Further loot comes from fighting.
const chestRadii=[540,1120,1830,2650];
export const siteCount=chestRadii.length;
export const tileSize=96;
export const heroRadius=12;
const half=32,width=2*half+1,count=width*width;
export const edge=tileSize*width/2;
const cell=v=>Math.max(0,Math.min(width-1,Math.floor((v+edge)/tileSize)));
const center=i=>(i-half)*tileSize;
const index=(x,y)=>cell(x)+width*cell(y);
const tau=Math.PI*2;
export function random(s){
  s.random=(Math.imul(1664525,s.random)+1013904223)>>>0;
  return s.random/4294967296;
}

// Recreate the original pickup sites from the seed, even after the player
// has collected them. Neither the walls nor the combat RNG change on resume.
export function skillSites(seed,total=siteCount){
  const shift=random({random:seed})*tau;
  if(total===siteCount) return chestRadii.map((r,i)=>{
    const a=shift+i*2.4;
    return {x:r*Math.cos(a),y:r*Math.sin(a)};
  });
  // Saved games with 16 or 22 cleared sites must keep their original walls.
  const sites=[];
  for(let i=0;i<total;i++){
    const a=shift+(i<4?i*2.4:i<8?(i-3.5)*tau/4:(i-8)*tau/(total-8));
    const x=Math.cos(a),y=Math.sin(a);
    const r=i<4?350+i*208:i<8?edge*.54:edge*.86/Math.max(Math.abs(x),Math.abs(y));
    sites.push({x:r*x,y:r*y});
  }
  return sites;
}

function layout(map,rand,solid){
  // Leave a navigable outer rim and an arena for the opening pack.
  function wall(x,y){
    const ring=Math.max(Math.abs(x),Math.abs(y));
    if(ring>=3 && ring<half) solid[x+half+(y+half)*width]=1;
  }
  if(map==='wood'){
    // Sparse groves with broad gaps for the first campaign encounters.
    for(let y=-32;y<=32;y+=4) for(let x=-32;x<=32;x+=4){
      const a=x+rand(3)-1,b=y+rand(3)-1;
      wall(a,b);
      if(rand(2)) wall(a+1,b);
      if(!rand(3)) wall(a,b+1);
    }
    wall(-1,3);wall(1,-3);wall(-3,-1);wall(3,1);
  }else if(map==='ruins'){
    // Walled courts with offset doors on all four sides.
    for(let y=-27;y<=27;y+=9) for(let x=-27;x<=27;x+=9){
      for(const sign of [-1,1]){
        const a=rand(4)-2,b=rand(4)-2;
        for(let n=-3;n<=3;n++){
          if(n!==a && n!==a+1) wall(x+n,y+3*sign);
          if(n!==b && n!==b+1) wall(x+3*sign,y+n);
        }
      }
    }
  }else if(map==='frost'){
    // Parallel diagonal ice ridges broken into short staircases.
    const sign=rand(2)?1:-1;
    for(let d=-60;d<=60;d+=8) for(let y=-33;y<=33;y+=6){
      const start=y+rand(2);
      for(let i=start;i<start+3;i++){
        wall(d+sign*i,i);wall(d+sign*(i+1),i);
      }
    }
    wall(-sign,-3);wall(-2*sign,-3);wall(2*sign,3);wall(sign,3);
  }else if(map==='forge'){
    // Long lava beds crossed by staggered two-tile bridges.
    for(let y=-32;y<=31;y+=5){
      const offset=rand(8);
      for(let x=-31;x<=31;x++){
        if((x+32+offset)%8>=2){wall(x,y);wall(x,y+1);}
      }
    }
  }else if(map==='fen'){
    // Irregular pools alternate between the two banks of a winding channel.
    for(let y=-30;y<=30;y+=6) for(let x=-30;x<=30;x+=6){
      const a=x+rand(3)-1,b=y+rand(3)-1;
      for(let i=-2;i<=2;i++) for(let j=-1;j<=1;j++){
        if(Math.abs(i)+Math.abs(j)<=1+rand(3)) wall(a+i,b+j);
      }
    }
    wall(1,-3);wall(2,-3);wall(2,-4);wall(-1,3);wall(-2,3);wall(-2,4);
  }else if(map==='crypt'){
    // Concentric galleries. Move along a ring to find the next arch.
    for(let r=3;r<half;r+=4) for(const sign of [-1,1]){
      const a=rand(7),b=rand(7);
      for(let n=-r;n<=r;n++){
        if((n+r+a)%7>=2) wall(n,sign*r);
        if((n+r+b)%7>=2) wall(sign*r,n);
      }
    }
  }else if(map==='dunes'){
    // Staggered crescents open downwind. The gaps between the horns
    // form long, sweeping lanes rather than walled rooms.
    const wind=rand(2)?1:-1;
    for(let row=0;row<9;row++) for(let x=-31;x<=31;x+=11){
      const a=x+(row%2)*5+rand(3),b=-29+row*7+rand(3);
      for(let i=-3;i<=3;i++){
        const rise=Math.max(0,Math.abs(i)-1);
        wall(a+i,b+rise*wind);
        if(rise || !rand(3)) wall(a+i,b+(rise-1)*wind);
      }
    }
    wall(-1,3);wall(0,3);wall(1,3);wall(2,3+wind);
  }else if(map==='reef'){
    // On the reef, short branches jut from a chain of coral outcrops.
    // Each one leaves a protected pocket and a choice of exits.
    for(let y=-30;y<=30;y+=7) for(let x=-30;x<=30;x+=7){
      const a=x+rand(4),b=y+rand(4),dx=rand(2)?1:-1,dy=rand(2)?1:-1;
      for(let i=-1;i<=2;i++) wall(a,b+i*dy);
      wall(a+dx,b);wall(a+2*dx,b);wall(a+2*dx,b-dy);
      wall(a-dx,b+2*dy);
      if(rand(2)) wall(a-dx,b+dy);
    }
    wall(-1,-3);wall(-2,-3);wall(-2,-4);wall(1,3);wall(1,4);
  }
}

const fields=new WeakMap();
export function terrain(s){
  let field=fields.get(s);
  if(!field || field.map!==s.map || field.seed!==s.seed){
    // Saves from before siteCount was recorded cleared 16 pickup sites.
    field=build(s.map,s.seed,s.siteCount??16);
    fields.set(s,field);
  }
  return field;
}

function build(map,seed,siteCount){
  const rand=seededRandom(seed);
  const solid=new Uint8Array(count),tiles=new Array(count);
  layout(map,rand,solid);
  for(const {x,y} of skillSites(seed,siteCount)){
    for(let row=cell(y-35);row<=cell(y+35);row++){
      for(let col=cell(x-35);col<=cell(x+35);col++) solid[row*width+col]=0;
    }
  }
  // One flow field for the whole horde, recomputed only when the player
  // changes cells. The square cells fit even a boss with room to turn.
  const next=new Int16Array(count),queue=new Int16Array(count);
  let goal;
  function routes(target){
    goal=target;
    next.fill(-1);
    next[target]=queue[0]=target;
    let end=1;
    function link(i,from){
      if(!solid[i] && next[i]===-1){
        next[i]=from;
        queue[end++]=i;
      }
    }
    for(let n=0;n<end;n++){
      const i=queue[n];
      if(i%width) link(i-1,i);
      if(i%width<width-1) link(i+1,i);
      link(i-width,i);link(i+width,i);
    }
  }
  // Break through to any pocket cut off by adjoining pools or ridges.
  routes(index(0,0));
  for(let i=0;i<count;i++) if(!solid[i] && next[i]===-1){
    let x=i%width,y=Math.floor(i/width);
    while(next[x+y*width]===-1){
      solid[x+y*width]=0;
      if(x!==half) x+=Math.sign(half-x);
      else y+=Math.sign(half-y);
    }
    routes(goal);
  }
  for(let i=0;i<count;i++){
    if(!solid[i]) continue;
    const mask=solid[i-width]+2*solid[i+1]+4*solid[i+width]+8*solid[i-1];
    tiles[i]={x:center(i%width),y:center(Math.floor(i/width)),mask,variant:rand(4)};
  }
  function visit(left,top,right,bottom,draw){
    const a=cell(left),b=cell(right),end=cell(bottom);
    for(let row=cell(top);row<=end;row++) for(let x=a;x<=b;x++){
      const tile=tiles[row*width+x];
      if(tile) draw(tile);
    }
  }
  // All bodies are narrower than a tile. Resolve one axis at a time to
  // slide along walls, including the larger dash and knockback steps.
  function blocked(x,y,r=0){
    const span=Math.max(0,r-1e-6); // touching an edge is legal
    const a=cell(x-span),b=cell(x+span),c=width*cell(y-span),d=width*cell(y+span);
    return !!(solid[a+c] || solid[b+c] || solid[a+d] || solid[b+d]);
  }
  function move(p,dx,dy,r){
    // Hits, gusts and pulls can move a flying bat above solid terrain.
    if(p.flight){p.x+=dx;p.y+=dy;return;}
    const span=r-1e-6;
    if(dx){
      const x=Math.max(-edge,Math.min(edge,p.x+dx));
      const col=cell(x+Math.sign(dx)*span);
      if(solid[col+width*cell(p.y-span)] || solid[col+width*cell(p.y+span)]){
        p.x=center(col)-Math.sign(dx)*(tileSize/2+r);
      }else p.x=x;
    }
    if(dy){
      const y=Math.max(-edge,Math.min(edge,p.y+dy));
      const row=cell(y+Math.sign(dy)*span);
      if(solid[width*row+cell(p.x-span)] || solid[width*row+cell(p.x+span)]){
        p.y=center(row)-Math.sign(dy)*(tileSize/2+r);
      }else p.y=y;
    }
  }
  // Keep the direct chase in clear space. Otherwise follow a shortest
  // route around the obstruction without allocating a path per enemy.
  const waypoint={x:0,y:0};
  function target(e,s,r){
    const a=cell(Math.min(s.x,e.x)-r),b=cell(Math.max(s.x,e.x)+r);
    const end=cell(Math.max(s.y,e.y)+r);
    for(let row=cell(Math.min(s.y,e.y)-r);row<=end;row++) for(let x=a;x<=b;x++){
      if(!solid[row*width+x]) continue;
      const dest=index(s.x,s.y);
      if(goal!==dest) routes(dest);
      const current=index(e.x,e.y),i=next[current];
      if(current===dest || i<0) return s;
      waypoint.x=center(i%width);
      waypoint.y=center(Math.floor(i/width));
      return waypoint;
    }
    return s;
  }
  // Only requested while a hint has stopped the simulation. Trace the
  // horde's existing route backwards, skipping corners the hero can cut.
  function route(s,to){
    function clear(a,b){
      const dx=b.x-a.x,dy=b.y-a.y,r=heroRadius+2;
      const margin=(tileSize/2+r)*(Math.abs(dx)+Math.abs(dy));
      let free=true;
      // The bounding box already tests x and y. Project the expanded
      // tiles onto the perpendicular to check the diagonal as well.
      visit(Math.min(a.x,b.x)-r,Math.min(a.y,b.y)-r,Math.max(a.x,b.x)+r,Math.max(a.y,b.y)+r,t=>{
        if(Math.abs((t.x-a.x)*dy-(t.y-a.y)*dx)<margin) free=false;
      });
      return free;
    }
    if(clear(s,to)) return [to];
    const origin=index(s.x,s.y),end=index(to.x,to.y);
    if(goal!==origin) routes(origin);
    if(next[end]===-1) return [to];
    const cells=[];
    for(let i=end;;i=next[i]){
      cells.push({x:center(i%width),y:center(Math.floor(i/width))});
      if(i===origin) break;
    }
    cells.reverse();
    cells.push(to);
    const path=[];
    let from=s;
    for(let i=1;i<cells.length;i++){
      if(clear(from,cells[i])) continue;
      from=cells[i-1];
      path.push(from);
    }
    path.push(to);
    return path;
  }
  return {map,seed,visit,blocked,move,target,route};
}
