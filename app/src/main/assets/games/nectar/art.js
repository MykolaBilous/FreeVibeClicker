import {surfaceAt,walls} from './liquid.js';

const tau=2*Math.PI;
const palette=[
  ['#bdc5df','#5f6a91','#3e4468'],
  ['#ff97ab','#ff336c','#af124a'],
  ['#73edff','#13baff','#1753d1'],
  ['#fff694','#ffcd25','#ed8510'],
  ['#9af47f','#49cb55','#16844f'],
  ['#d7a8ff','#ae55ff','#7030c9'],
  ['#ffbc70','#ff7526','#d54212'],
  ['#b5ffe0','#10ddbb','#038782'],
  ['#ffbbfb','#ff65d5','#ad287e'],
  ['#bacfff','#6676e6','#3747b0'],
  ['#ffe3c8','#c7865a','#8d4435']
];
const colors=c=>palette[c>0 ? c : 0];

function gradient(ctx,x1,y1,x2,y2,...colors){
  const fill=ctx.createLinearGradient(x1,y1,x2,y2);
  colors.forEach((c,i)=>fill.addColorStop(i/(colors.length-1),c));
  return fill;
}

function ellipse(ctx,x,y,w,h,color,r=0){
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.ellipse(x,y,w,h,r,0,tau);
  ctx.fill();
}

function shape(ctx,path,color,stroke,width=1){
  const p=typeof path==='string' ? new Path2D(path) : path;
  if(color){ctx.fillStyle=color;ctx.fill(p);}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(p);}
}

function bloom(ctx,x,y,r,color){
  const [pale,bright,deep]=colors(color);
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(r/24,r/24);
  shape(ctx,'M-7 16Q-36 22-39-2Q-17-4-7 16M8 16Q33 18 38-5Q20-5 8 16','#66d673','#166a53',2);
  for(let i=0;i<7;i++){
    ctx.rotate(tau/7);
    ellipse(ctx,0,-13,9,13,deep);
    ellipse(ctx,0,-13,7.6,11.8,bright);
    ellipse(ctx,1,-20,4,3,pale);
  }
  ellipse(ctx,0,0,11,11,'#ae612e');
  ellipse(ctx,0,-1,9,9,'#ffc332');
  ellipse(ctx,-2,-4,5,4,'#fff297');
  ctx.restore();
}

export function sparkle(ctx,x,y,r,ink){
  ctx.beginPath();
  ctx.moveTo(x,y-r);
  ctx.quadraticCurveTo(x,y,x+r*.77,y);
  ctx.quadraticCurveTo(x,y,x,y+r);
  ctx.quadraticCurveTo(x,y,x-r*.77,y);
  ctx.quadraticCurveTo(x,y,x,y-r);
  ctx.fillStyle=ink;
  ctx.fill();
}

// Each shelf is painted on the stationary layer for the whole pour.
export function shelves(ctx,slots){
  const rows=new Set(slots.map(slot=>slot.y));
  for(const row of rows){
    const line=slots.filter(slot=>slot.y===row);
    const {w,x}=line[0];
    const length=(line.at(-1).x-x)/w+1.3;
    ctx.save();
    ctx.translate(x-w*.65,row+w*.99);
    ctx.scale(w,w);
    const L=length;
    shape(ctx,`M0 0L.07 .19Q${L*.5} .26 ${L-.07} .19L${L} 0Z`,'#0319358c');
    shape(ctx,`M0 0L.06 .13Q${L*.5} .19 ${L-.06} .13L${L} 0Z`,
      gradient(ctx,0,0,0,.17,'#ffd77e','#be6e36','#7c422d'),'#683d2b',.016);
    shape(ctx,`M0 0L.12-.13H${L-.12}L${L} 0Q${L/2} .07 0 0Z`,
      gradient(ctx,0,0,0,-.13,'#ecad52','#a66b43'),'#ffe49d',.018);
    for(const slot of line) ellipse(ctx,(slot.x-x)/w+.65,-.013,.53,.057,'#39273eb0');
    for(let i=0;i<2;i++){
      ctx.save();
      ctx.translate(i ? L-.11 : .11,.06);
      if(i) ctx.scale(-1,1);
      ellipse(ctx,.14,.086,.16,.054,'#219157',.38);
      ellipse(ctx,-.01,.074,.125,.05,'#69ce66',1.12);
      bloom(ctx,.05,.036,.099,1);
      ctx.restore();
    }
    ctx.restore();
  }
}

const vessel='M-28 4V17Q-28 20-37 24Q-49 28-49 45V171Q-49 198-23 198H23Q49 198 49 171V45Q49 28 37 24Q28 20 28 17V4Z';
const marks=[
  '', 'M0-10L8 0 0 10-8 0Z','M0-9A9 9 0 1 0 .01-9Z',
  'M0-9L10 8H-10Z','M-9 0Q-9-9 9-9Q9 9 0 9Q-9 9-9 0M-4 4L4-4',
  'M0-11L3-4 11-3 5 2 7 10 0 6-7 10-5 2-11-3-3-4Z',
  'M-8-8H8V8H-8Z','M-10-4Q-5-9 0-4T10-4M-10 5Q-5 0 0 5T10 5',
  'M0 9L-9 0C-15-8-5-13 0-5C5-13 15-8 9 0Z',
  'M-8-8L8 8M-8 8L8-8','M0-9V9M-9 0H9'
];
function decal(ctx,paths,color,x,y){
  ctx.save();
  ctx.translate(x,y);
  ctx.lineWidth=3.6;
  ctx.lineJoin=ctx.lineCap='round';
  ctx.strokeStyle=colors(color)[2];
  if(color<0){
    ctx.font='bold 29px system-ui';
    ctx.textAlign='center';
    ctx.fillStyle='#ffffff';
    ctx.fillText('?',0,10);
  } else {
    ctx.stroke(paths[color]);
    ctx.lineWidth=2.4;
    ctx.strokeStyle='#fffce4df';
    ctx.stroke(paths[color]);
  }
  ctx.restore();
}

export function makeArt(w){
  const body=new Path2D(vessel), paths=marks.map(d=>new Path2D(d));
  const inside=new Path2D();
  for(const [x,y] of walls) inside.lineTo(x,y);
  inside.closePath();
  const glass=document.createElement('canvas');
  const unit=Math.max(1,Math.min(3,devicePixelRatio*w/100));
  glass.width=Math.ceil(110*unit);
  glass.height=Math.ceil(216*unit);
  const g=glass.getContext('2d');
  g.setTransform(unit,0,0,unit,55*unit,10*unit);
  g.lineCap='round';
  shape(g,body,gradient(g,-49,0,49,0,'#baf6ff99','#f9ffff22','#ffffff00','#ddfffa11','#306b984d','#d7ffffa1'),
    '#cff9ff',3);
  shape(g,'M-31 32Q-39 36-39 51V144M-39 155V163M-30 183Q-25 188-11 188',
    null,'#ffffff90',5);
  shape(g,'M36 56V97M35 158V173',null,'#f7faff82',3);
  shape(g,'M-32 3Q-33-4 0-5Q33-4 32 3V9Q32 15 0 15Q-32 14-32 9Z',
    gradient(g,-32,0,32,0,'#b96f32','#fffeb7','#e79d36','#ffc349','#ba752b'),'#ffebad',2);
  ellipse(g,0,1,30,5,'#ffedba');
  ellipse(g,0,1,23,3.7,'#1e4650');
  ellipse(g,-13,-.5,8,1.8,'#fffff3');

  function contents(ctx,b,amount,angle){
    ctx.save();
    ctx.clip(inside);
    // Undo the bottle's rotation within the clip. All free surfaces stay
    // horizontal while the cut height changes to conserve each layer.
    ctx.rotate(-angle);
    let bottom=200;
    for(let i=0;i<amount;i++){
      const c=b[i], [light,mid,dark]=colors(c);
      const top=surfaceAt(Math.min(i+1,amount),angle);
      ctx.fillStyle=gradient(ctx,0,top,0,bottom,light,mid,mid,dark);
      ctx.fillRect(-210,top,420,bottom-top+1);
      if(!angle){
        ellipse(ctx,0,top,43,4.7,light);
        ellipse(ctx,0,top+1,39,3.1,mid);
        if(bottom-top>27) decal(ctx,paths,c,0,(bottom+top)/2);
      }
      bottom=top;
    }
    ctx.restore();
  }

  function bud(ctx,color){
    shape(ctx,body,gradient(ctx,-49,0,49,0,'#144749','#338159','#173543'));
    for(let i=0;i<6;i++){
      const side=i%2===0 ? 1 : -1;
      ellipse(ctx,side*10,45+i*24,44,18,i%2 ? '#179268' : '#5dbb67',side*.6);
      ellipse(ctx,side*12,42+i*24,36,2,'#ccf98288',side*.6);
    }
    bloom(ctx,0,95,37,color);
    ellipse(ctx,0,95,19,19,colors(color)[2]);
    decal(ctx,paths,color,0,95);
    shape(ctx,'M-10 156V148A10 10 0 1 1 10 148V156',null,'#fff5c1',6);
    shape(ctx,'M-17 154H17V177H-17Z','#ffcb61','#7f452b',2);
    ellipse(ctx,0,165,4,6,'#71402c');
  }

  return function bottle(ctx,{x,y,w},b,{amount=b.length,angle=0,lock=0,accent,flower=0,unfold=0}={}){
    ctx.save();
    ctx.translate(x,y-w);
    ctx.scale(w/100,w/100);
    ctx.rotate(angle);
    if(accent) shape(ctx,body,null,accent,12);
    shape(ctx,body,'#0a2845a6','#07243cb0',6);
    if(amount && (!lock || unfold>0)) contents(ctx,b,amount,angle);
    ctx.drawImage(glass,-55,-10,110,216);
    if(lock){
      ctx.save();
      ctx.globalAlpha=1-unfold;
      ctx.translate(0,-30*unfold);
      bud(ctx,lock);
      ctx.restore();
    }
    if(flower){
      shape(ctx,'M-22 0L-24-13H24L22 0Z','#c48b45','#ffe498',2);
      bloom(ctx,0,-10,flower*27,b[0]);
    }
    ctx.restore();
  };
}

export function arrow(ctx,{x,y,w}){
  ctx.save();
  ctx.translate(x,y-w*1.28);
  ctx.scale(w/100,w/100);
  shape(ctx,'M-8-19H8V-6H20L0 14-20-6H-8Z','#ffe471','#774d1e',3);
  ctx.restore();
}

export function bee(ctx,from,to,p){
  const dir=Math.sign(to.x-from.x) || 1;
  const r=Math.max(13,Math.min(from.w*.31,24));
  const x=from.x+(to.x-from.x)*p;
  const y=from.y+(to.y-from.y)*p-from.w*.56*Math.sin(Math.PI*p);
  const size=r/20*Math.min(1,p*7,(1-p)*7);
  if(size<=0) return;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(dir*size,size);
  ctx.rotate(.19*Math.cos(Math.PI*p));
  const wing=9+4*Math.cos(16*Math.PI*p);
  ellipse(ctx,1,-10,6,wing,'#d5ffffeb',.3);
  ellipse(ctx,-8,-10,7,wing,'#f7fffce0',-.93);
  ellipse(ctx,-4,1,16,12,'#442b2e');
  ellipse(ctx,-4,1,14,10,'#ffbf25');
  shape(ctx,'M-6-9Q-10 0-6 11M2-8Q-2 0 2 10',null,'#4d3035',4);
  ellipse(ctx,9,0,10,10,'#462e2d');
  ellipse(ctx,12,-3,3,3,'#fffdec');
  ellipse(ctx,8,4,3,2,'#ec816c');
  sparkle(ctx,-29,3,6,'#ffe669');
  ctx.restore();
}

export function stream(ctx,color,x,top,end,w,p){
  const [light,mid,dark]=colors(color);
  const a=Math.min(1,p*7),b=Math.max(0,(p-.84)/.16);
  const y1=top+b*(end-top),y2=top+a*(end-top);
  const thick=w*.135*Math.min(1,p*16,(1-p)*14);
  if(thick<=0) return;
  ctx.save();
  ctx.lineCap='round';
  ctx.strokeStyle=gradient(ctx,x-thick/2,0,x+thick/2,0,dark,light,mid,dark);
  ctx.lineWidth=thick;
  ctx.beginPath();
  ctx.moveTo(x,y1);
  ctx.lineTo(x,y2);
  ctx.stroke();
  if(a===1){
    ellipse(ctx,x,end,w*.18,w*.04,light);
    for(let i=0;i<5;i++){
      const t=(p*3+i*.2)%1;
      ellipse(ctx,x+Math.sin(i*2.5)*w*t*.32,end-w*t*(1-t),w*.031,w*.042,light);
    }
  }
  ctx.restore();
}

export const wide=(width,height)=>width>height;

// Coordinates are in CSS pixels. Leave a rail for the shell in landscape
// and reserve enough space above the top shelf for the moving bottle.
export function layout(width,height,count){
  const landscape=wide(width,height);
  const left=landscape ? 138 : 0;
  const room=width-left;
  const top=landscape ? 50 : 130;
  const space=height-top-(landscape ? 43 : 106);
  let w=0,rows=1;
  for(let r=1;r<=3;r++){
    const fit=Math.min(134,(room-16)*.74/Math.ceil(count/r),space/(r*2.68));
    if(fit>w){w=fit;rows=r;}
  }
  w=Math.max(1,w);
  const dx=Math.min(w*1.44,(room-14)/Math.ceil(count/rows));
  const dy=Math.min(w*3.24,space/rows);
  const slots=[];
  for(let r=0;r<rows;r++){
    const n=Math.ceil((count-slots.length)/(rows-r));
    const y=top+space/2+(r-(rows-1)/2)*dy;
    for(let i=0;i<n;i++){
      const x=left+room/2+(i-(n-1)/2)*dx;
      slots.push({x,y,w,h:w*2});
    }
  }
  return slots;
}
