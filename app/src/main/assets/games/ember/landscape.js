import {seededRandom} from '../../random.js';
import {maps,terrain,tileSize} from './terrain.js';
import {outcrop} from './outcrops.js';

const tau=2*Math.PI,side=552,pad=14;
const palettes={
  wood: {tint:'#2d794f',light:'#c7e15a',rock:'#12201e',rim:'#77963f'},
  ruins:{tint:'#96734b',light:'#ffda7e',rock:'#2e2423',rim:'#bb9461'},
  frost:{tint:'#387cc2',light:'#99faff',rock:'#0b2340',rim:'#69bfdb'},
  forge:{tint:'#853837',light:'#ff7925',rock:'#210e1a',rim:'#e04d18'},
  fen:  {tint:'#207674',light:'#71e8a8',rock:'#031821',rim:'#418d74'},
  crypt:{tint:'#7645a4',light:'#d79aff',rock:'#1b1429',rim:'#9077aa'},
  dunes:{tint:'#c98434',light:'#ffcd72',rock:'#462421',rim:'#cc8339'},
  reef: {tint:'#087da8',light:'#5dfbe9',rock:'#071b34',rim:'#228d97'}
};

function surface(size){
  const c=document.createElement('canvas');
  c.width=c.height=size*1.5;
  const ctx=c.getContext('2d');
  ctx.scale(1.5,1.5);
  return ctx;
}
function stroke(ctx,width,color){
  ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
}
function lightPool(ctx,x,y,r,color){
  const wash=ctx.createRadialGradient(x,y,0,x,y,r);
  wash.addColorStop(0,color+'44');wash.addColorStop(1,color+'00');
  ctx.fillStyle=wash;ctx.fillRect(x-r,y-r,r*2,r*2);
}

function paving(ctx,rand,crypt){
  const w=side/8,h=side/(crypt?8:12);
  for(let y=0;y<side;y+=h){
    for(let x=crypt || y%(2*h)===0?0:-w/2;x<side;x+=w){
      ctx.beginPath();
      ctx.roundRect(x+1,y+1,w-2,h-2,[rand(10),3,rand(7),5]);
      ctx.fillStyle=rand(3)?'#0f0d1e38':'#bba68b18';ctx.fill();
      stroke(ctx,2.6,'#100c1c80');
      ctx.beginPath();ctx.moveTo(x+6,y+3);ctx.lineTo(x+w-6,y+3);
      stroke(ctx,1.5,'#fbdab337');
    }
  }
  if(!crypt) return;
  for(const c of [138,414]){
    for(const r of [37,50,58]){
      ctx.beginPath();ctx.arc(c,c,r,0,tau);
      stroke(ctx,3,'#190f2799');stroke(ctx,1,'#d49dff73');
    }
    for(let i=0;i<16;i++){
      const a=i*tau/16,x=Math.cos(a),y=Math.sin(a);
      ctx.beginPath();ctx.moveTo(c+x*40,c+y*40);ctx.lineTo(c+x*48,c+y*48);
      stroke(ctx,i%4?1.3:4,'#dda5fd61');
    }
  }
}

function fissures(ctx,rand,light,ice){
  for(let i=0;i<7;i++){
    let x=60+rand(side-120),y=60+rand(side-120);
    lightPool(ctx,x,y,60,light);
    const angle=rand(628)*.01;
    ctx.beginPath();ctx.moveTo(x,y);
    for(let j=0;j<7;j++){
      const a=angle+rand(20)*.1-1;
      x+=20*Math.cos(a);y+=20*Math.sin(a);
      if(x<24 || y<24 || x>side-24 || y>side-24) break;
      ctx.lineTo(x,y);
      if(!rand(3)){
        ctx.lineTo(x+rand(42)-21,y+rand(42)-21);ctx.moveTo(x,y);
      }
    }
    stroke(ctx,7,ice?'#0d385640':'#ff3c0917');
    stroke(ctx,2,'#0b1321a3');
    stroke(ctx,1,light+'b3');
  }
}

function pools(ctx,rand){
  for(let i=0;i<12;i++){
    const x=60+rand(side-120),y=32+rand(side-64);
    ctx.beginPath();ctx.ellipse(x,y,60,31,0,0,tau);
    ctx.fillStyle='#03233365';ctx.fill();
    for(let j=0;j<5;j++){
      const a=rand(60)*.1;
      ctx.beginPath();ctx.ellipse(x,y,20+j*9,7+j*5,0,a,a+1.5);
      stroke(ctx,1,'#79e7e950');
    }
    for(let j=0;j<3;j++){
      ctx.beginPath();ctx.ellipse(x+rand(54)-27,y+rand(24)-12,8,5,0,.3,tau);
      ctx.fillStyle='#326453';ctx.fill();stroke(ctx,.8,'#afde885e');
    }
  }
}

// Short dune crests, arranged in fans with windward highlights.
function sand(ctx,rand){
  for(let i=0;i<20;i++){
    const x=68+(i%4)*138+rand(24)-12,y=40+Math.floor(i/4)*110+rand(36);
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(-.42+rand(13)*.03);
    const crest=ctx.createLinearGradient(-51,0,51,0);
    crest.addColorStop(0,'#ffd88600');crest.addColorStop(.52,'#ffd8866a');crest.addColorStop(1,'#ffd88600');
    const count=3+rand(4),bend=4+rand(15);
    let v=-15;
    for(let j=0;j<count;j++){
      const w=37+rand(14);
      ctx.beginPath();ctx.moveTo(-w,v);ctx.bezierCurveTo(-5,v+bend,9,v-bend,w,v-3);
      stroke(ctx,5,'#38132727');stroke(ctx,1+rand(4)*.3,crest);
      v+=4+rand(6);
    }
    ctx.restore();
  }
  for(let i=0;i<1650;i++){
    ctx.fillStyle=i%3?'#200d203f':'#ffd7876b';
    ctx.fillRect(rand(side),rand(side),1.8,.95);
  }
}

function shallows(ctx,rand){
  // Matching nodes on opposite edges let the ripples continue into the
  // neighbouring tile. Bake the glints into the floor instead of the HUD.
  const n=8,w=side/n;
  const points=Array.from({length:n*n},(_,i)=>({
    x:i%n ? rand(38)-19 : 0,y:i>=n ? rand(38)-19 : 0
  }));
  const node=(i,j)=>{
    const p=points[i%n+j%n*n];
    return {x:i*w+p.x,y:j*w+p.y};
  };
  for(let j=0;j<n;j++) for(let i=0;i<n;i++){
    const p=node(i,j);
    for(const q of [node(i+1,j),node(i,j+1)]){
      if(p.x===q.x && p.x===0 || p.y===q.y && p.y===0) continue;
      ctx.beginPath();ctx.moveTo(p.x,p.y);
      ctx.quadraticCurveTo((p.x+q.x)*.5+rand(28)-14,(p.y+q.y)*.5+rand(28)-14,q.x,q.y);
      stroke(ctx,8,'#55ebec0d');stroke(ctx,3,'#92fcfc17');
      if(!rand(4)) stroke(ctx,1,'#c5fbff42');
    }
    if(i && j && !rand(3)) lightPool(ctx,p.x,p.y,20,'#69edff');
  }
}

function ferns(ctx,rand){
  for(let i=0;i<26;i++){
    const x=28+rand(side-56),y=28+rand(side-56),a=rand(629)*.01;
    ctx.save();ctx.translate(x,y);ctx.rotate(a);
    for(let j=0;j<7;j++){
      ctx.rotate(tau/7);
      const len=10+rand(15);
      ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-7,len*.68,0,len);
      ctx.quadraticCurveTo(6,len*.53,0,0);
      ctx.fillStyle=j%2?'#619e4659':'#234a39aa';ctx.fill();
      stroke(ctx,1,'#11283376');
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,len-3);stroke(ctx,.8,'#b7d77469');
    }
    ctx.restore();
  }
}

// Each theme reuses the painted base texture. Bake its lighting, weather
// and surface detail just once, independently of the combat random stream.
function floor(base,map,index){
  const ctx=surface(side),rand=seededRandom(906+index);
  const {tint,light}=palettes[map];
  ctx.drawImage(base,0,0,side,side);
  ctx.globalCompositeOperation='color';
  const vivid=map==='reef' || map==='dunes';
  ctx.fillStyle=tint+(vivid?'e7':'98');ctx.fillRect(0,0,side,side);
  ctx.globalCompositeOperation='screen';
  ctx.fillStyle=tint+(map==='frost'?'40':vivid?'33':'19');ctx.fillRect(0,0,side,side);
  ctx.globalCompositeOperation='source-over';
  if(map==='ruins' || map==='crypt') paving(ctx,rand,map==='crypt');
  if(map==='frost' || map==='forge') fissures(ctx,rand,light,map==='frost');
  if(map==='fen') pools(ctx,rand);
  if(map==='dunes') sand(ctx,rand);
  if(map==='reef') shallows(ctx,rand);
  if(map==='wood') ferns(ctx,rand);
  for(let i=0;i<11;i++){
    const r=40+rand(52),x=r+rand(side-2*r),y=r+rand(side-2*r);
    lightPool(ctx,x,y,r,i%3?'#020b22':light);
    for(let j=0;j<17;j++){
      const a=rand(629)*.01,d=rand(r-6);
      ctx.beginPath();
      ctx.ellipse(x+d*Math.cos(a),y+d*Math.sin(a),map==='wood'?4:1.6,map==='wood'?1.6:.8,a,0,tau);
      ctx.fillStyle=(j%3?light:'#0d1322')+(j%4?'45':'85');ctx.fill();
    }
  }
  return ctx.canvas;
}

// Chip the exposed rock edges, but extend each joined edge into the
// neighbour so bevels and shadows never form seams inside a wall.
function ledge(mask,{rock,rim}){
  const ctx=surface(tileSize+2*pad),rand=seededRandom(91+mask);
  const r=tileSize/2,end=r+pad;
  ctx.translate(end,end);
  const clip=bit=>mask&bit?r+.6:end;
  ctx.beginPath();
  ctx.rect(-clip(8),-clip(1),clip(8)+clip(2),clip(1)+clip(4));ctx.clip();
  ctx.beginPath();
  for(let i=0;i<4;i++){
    const before=mask&(1<<((i+3)%4)),after=mask&(1<<((i+1)%4));
    const depth=mask&(1<<i)?end:r-2,corner=depth===end?r-2:r-10;
    ctx.lineTo(before?-end:-corner,-depth);
    if(depth!==end){
      if(before) ctx.lineTo(-r,-depth);
      for(let x=10-r;x<r-6;x+=7) ctx.lineTo(x+rand(4),rand(7)-depth-2);
      if(after) ctx.lineTo(r,-depth);
    }
    ctx.lineTo(after?end:corner,-depth);
    ctx.rotate(Math.PI/2);
  }
  ctx.closePath();
  ctx.lineJoin='round';
  stroke(ctx,16,'#0406112b');stroke(ctx,9,'#04061158');stroke(ctx,5,'#040611be');
  ctx.fillStyle=rock;ctx.fill();
  stroke(ctx,2,rim+'c0');
  ctx.clip();
  for(let i=0;i<170;i++){
    const x=rand(tileSize)-r,y=rand(tileSize)-r,w=2+rand(10);
    ctx.beginPath();ctx.moveTo(x-w,y+1);ctx.lineTo(x-w*.25,y-w*.45);
    ctx.lineTo(x+w,y-rand(5));ctx.lineTo(x+w*.4,y+rand(7));ctx.closePath();
    ctx.fillStyle=i%2?rim+'44':'#03081477';ctx.fill();
    stroke(ctx,.6,'#06080e83');
  }
  return ctx.canvas;
}

// Vary the silhouettes in long walls. Each cluster is composed once,
// regardless of how many times it comes back into view.
function cluster(cache,map,index,variant){
  const right=outcrop(cache,map,index,false),left=outcrop(cache,map,index,true);
  if(!right || map==='wood' && variant===3 && !cache.foe7) return;
  const ctx=surface(tileSize+2*pad);
  ctx.translate(tileSize/2+pad,tileSize/2+pad);
  function place(sprite,x,y,size){
    ctx.drawImage(sprite,x-size/2,y-size/2,size,size);
  }
  if(variant===0) place(right,0,-4,114);
  if(variant===1){
    place(left,-9,-5,101);
    place(right,26,22,56);
  }
  if(variant===2){
    place(right,18,-17,75);
    place(left,-15,11,88);
  }
  if(variant===3){
    place(map==='wood'?cache.foe7:left,0,-7,106);
    place(right,-27,20,55);
  }
  return ctx.canvas;
}

export function landscape(s,cache){
  const map=s.map,index=maps.indexOf(map),layout=index>=0?terrain(s):null;
  const banks=[],props=[],span=tileSize+2*pad;
  const offset=index<0?0:side/2;
  let ground,ctx;
  function obstacle({x,y,mask,variant}){
    // Alternate between two sets so adjacent tiles never repeat a sprite.
    const style=(variant&2)|((x+y)/tileSize&1);
    const bank=banks[mask]??=ledge(mask,palettes[map]);
    const sprite=props[style]??=cluster(cache,map,index,style);
    ctx.drawImage(bank,x-span/2,y-span/2,span,span);
    if(sprite) ctx.drawImage(sprite,x-span/2,y-span/2,span,span);
  }
  const start=n=>Math.floor((n+offset)/side)*side-offset;
  return (context,left,top,right,bottom)=>{
    ctx=context;
    if(!ground && cache.ground) ground=index<0?cache.ground:floor(cache.ground,map,index);
    if(!ground){ctx.fillStyle='#162731';ctx.fillRect(left,top,right-left,bottom-top);}
    else for(let x=start(left);x<right;x+=side){
      for(let y=start(top);y<bottom;y+=side){
        ctx.drawImage(ground,x,y,side+.65,side+.65);
      }
    }
    layout?.visit(left-16,top-16,right+16,bottom+16,obstacle);
  };
}
