import {patterns} from './patterns.js';
import {boards} from './boards.js';

const ink='#242544';
const paints={
  R:['#ff1842','#e72255','#d53b3a','#ff546b'],
  O:['#ff9c21','#ff9949','#f79050','#ffb450'],
  Y:['#ffd53e','#ffe563','#ffcb32','#fff16b'],
  G:['#66cc58','#6ee397','#8bc83b','#48cb86'],
  T:['#27d2c8','#2bcab0','#0bc1c8','#54e0d3'],
  B:['#4c99ff','#6b79ef','#228dda','#709aff'],
  V:['#a46afb','#8851df','#b960dd','#8d74ec'],
  P:['#ff8cbe','#ff87db','#ff9c96','#ff7fa8'],
  W:['#ffeaca','#fff6e4','#ffe3a3','#ffead9'],
  C:['#ba653c','#ac644b','#ad5234','#c7774c']
};
export function pigment(key,variant){
  return paints[key]?.[variant] ?? key;
}

const paths=new Map();
export function path(d){
  if(!paths.has(d)) paths.set(d,new Path2D(d));
  return paths.get(d);
}

export function layout(width,height,s){
  const wide=width>height*1.13;
  const banner=height<385 ? 43 : 54;
  const n=s.target.length,rows=(s.cells.length-n)/s.trayCols;
  const short=wide ? height-banner : width,long=wide ? width : height-banner;
  const cell=Math.min(40,(short-36)/s.trayCols,long/(rows+11));
  const span=cell*s.trayCols;
  const rack=rows*cell;
  const w=(wide ? rack : span)+18,h=(wide ? span : rack)+18;
  const side=Math.min(short-10,long-(wide ? w : h)-23,660);
  const gap=Math.max(0,long-(wide ? w : h)-23-side);
  const center=6+side/2+gap*.36;
  const board={x:wide ? center : width/2,y:wide ? short/2 : banner+center,w:side,h:side};
  const tray={x:wide ? width-w/2-7-gap*.28 : board.x,y:wide ? board.y : height-h/2-7-gap*.28,w,h};
  const clip=wide ? {x:0,y:0,w:tray.x-w/2-5,h:short} :
    {x:0,y:banner,w:width,h:tray.y-h/2-banner-5};
  const slots=s.cells.map((_,i)=>{
    if(i<n) return {x:board.x+((i%s.cols+.5)/s.cols-.5)*side,
      y:board.y+((Math.floor(i/s.cols)+.5)/s.rows-.5)*side,w:side/s.cols};
    const a=((i-n)%s.trayCols+.5)*cell-span/2;
    const b=(Math.floor((i-n)/s.trayCols)+.5)*cell-rack/2;
    return {x:tray.x+(wide ? b : a),y:tray.y+(wide ? a : b),w:cell};
  });
  return {board,clip,tray,slots,banner,caption:wide ? height-banner/2 : banner/2};
}

export function box(ctx,x,y,w,h,r,fill,stroke,lineWidth=2){
  ctx.beginPath();
  if(ctx.roundRect) ctx.roundRect(x,y,w,h,r);
  else ctx.rect(x,y,w,h);
  ctx.fillStyle=fill;
  ctx.fill();
  if(stroke){
    ctx.lineWidth=lineWidth;
    ctx.strokeStyle=stroke;
    ctx.stroke();
  }
}
export function circle(c,x,y,r,fill){
  c.fillStyle=fill;
  c.beginPath();
  c.arc(x,y,r,0,Math.PI*2);
  c.fill();
}
export function sparkle(c,x,y,r,color){
  c.save();
  c.translate(x,y);
  c.scale(r/10,r/10);
  c.fillStyle=color;
  c.fill(path('M0-12Q1-1 10 0Q1 1 0 12Q-1 1-10 0Q-1-1 0-12'));
  c.restore();
}


// Tile the fixed artwork once on a transparent surface. The enamel outlines
// and small facial features stay sharp even when neighboring gems are moved.
function illustration(c,art,variant){
  c.lineJoin='round';
  c.lineCap='round';
  for(const [key,d] of art.layers){
    const plain=key.startsWith('!');
    const shape=path(d);
    c.fillStyle=pigment(plain ? key.slice(1) : key,variant);
    c.fill(shape);
    if(!plain){
      c.lineWidth=6;
      c.strokeStyle=ink;
      c.stroke(shape);
    }
  }
}

function cut(c){
  const outside=path('M25 2H75L98 25V75L75 98H25L2 75V25Z');
  c.fillStyle='#24153658';
  c.fill(new Path2D('M0 0H100V100H0ZM25 2H75L98 25V75L75 98H25L2 75V25Z'),'evenodd');
  c.strokeStyle='#290f434a';
  c.lineWidth=3;
  c.stroke(outside);
  c.save();
  c.translate(50,50);
  for(const color of ['#ffffff8c','#fff4ff50','#240f4025','#370d464f','#21103e48','#33063524','#ffeefc33','#ffffffad']){
    c.fillStyle=color;
    c.fill(path('M-25-48H25L15-30H-15Z'));
    c.rotate(Math.PI/4);
  }
  c.restore();
  c.fillStyle='#ffffff83';
  c.fill(path('M13 34L32 14L50 13L17 46Z'));
}

const stamps=new Map();
function tile(kind,color,variant){
  const key=kind+color+variant;
  if(stamps.has(key)) return stamps.get(key);
  const surface=document.createElement('canvas');
  surface.width=surface.height=100;
  const c=surface.getContext('2d');
  if(kind==='texture'){
    cut(c);
  }else if(kind==='tray' || kind==='hole'){
    const slot=kind==='tray';
    const tint=slot ? '#d7ccde' : pigment(color,variant);
    box(c,3,5,94,94,27,slot ? '#fff' : tint);
    box(c,5,3,90,90,26,slot ? '#927d9e' : '#321b43');
    box(c,10,13,80,77,23,tint);
    box(c,10,13,80,77,23,slot ? '#401c6416' : '#38184338');
    box(c,15,22,70,66,20,slot ? '#e8deed' : tint+'a0');
  }else{
    const picked=kind==='picked';
    const outer=path('M26 3H74L97 26V74L74 97H26L3 74V26Z');
    c.fillStyle=ink;
    c.fill(outer);
    c.save();
    c.clip(outer);
    c.fillStyle=pigment(color,variant);
    c.fillRect(0,0,100,100);
    cut(c);
    c.fillStyle='#ffffff25';
    c.fill(path('M8 70L70 8H97L16 89Z'));
    c.restore();
    c.strokeStyle=picked ? '#ffea67' : '#300e4455';
    c.lineWidth=picked ? 7 : 3;
    c.stroke(outer);
    sparkle(c,23,21,12,'#fff');
  }
  stamps.set(key,surface);
  return surface;
}

export function stamp(c,color,kind,x,y,w,variant=0){
  c.drawImage(tile(kind,color,variant),x-w/2,y-w/2,w,w);
}

// Rasterize from paths at the current screen scale, never from a thumbnail.
// Cache one board per active session. Only its viewport changes while panning.
export function artwork(index,variant,size){
  const art=patterns[index],grid=boards[index];
  const side=Math.ceil(size/grid.length)*grid.length;
  const cell=side/grid.length;
  const surface=document.createElement('canvas');
  surface.width=surface.height=side;
  const c=surface.getContext('2d');
  c.scale(side/400,side/400);
  illustration(c,art,variant);
  c.resetTransform();
  c.globalCompositeOperation='source-atop';
  c.globalAlpha=.52;
  const crystal=tile('texture','',0);
  for(let y=0;y<side;y+=cell) for(let x=0;x<side;x+=cell) c.drawImage(crystal,x,y,cell,cell);
  c.globalAlpha=1;
  c.globalCompositeOperation='destination-over';
  c.scale(side/400,side/400);
  for(const [offset,shade] of [[0,'#fff'],[4,'#b19cce']] ){
    c.save();
    c.translate(0,offset);
    c.strokeStyle=shade;
    c.lineWidth=17;
    for(const [fill,d] of art.layers) if(!fill.startsWith('!')) c.stroke(path(d));
    c.restore();
  }
  return surface;
}

export function thumbnail(canvas,art){
  const c=canvas.getContext('2d');
  c.drawImage(artwork(patterns.indexOf(art),0,216),0,0,canvas.width,canvas.height);
}

export function trayFrame(c,{x,y,w,h},active){
  const a=x-w/2,b=y-h/2;
  box(c,a,b+4,w,h,16,active ? '#8052ab' : '#b19bc4');
  box(c,a,b,w,h,16,active ? '#ffeb91' : '#fff6e9',active ? '#7a448a' : '#d6bfd3');
  box(c,a+5,b+5,w-10,h-10,12,active ? '#fff8c3' : '#fff');
}

// A small glove points at the edge of the recommended group.
export function hand(c,x,y,size,direction,vertical){
  c.save();
  c.translate(x,y);
  c.scale(direction*size/52,vertical*size/52);
  c.rotate(-.33);
  const glove=path('M0 28V5C0-3 11-3 11 5V17C12 12 21 12 22 19C24 15 31 16 32 21C36 19 42 20 42 27V36Q42 45 35 53H9L-10 34C-15 28-9 22-4 26L0 30Z');
  c.fillStyle='#fff';
  c.strokeStyle=ink;
  c.lineJoin='round';
  c.lineWidth=3.5;
  c.fill(glove);
  c.stroke(glove);
  box(c,7,48,32,9,3,'#ffbf37',ink,3);
  c.restore();
}
