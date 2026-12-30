import {patterns} from './patterns.js';
import {colorOf,left} from './model.js';

const ink='#242544';
const paints={
  R:['#ff405d','#e72255','#d53b3a','#ff546b'],
  O:['#ffa438','#ff9949','#f79050','#ffb450'],
  Y:['#ffd53e','#ffe563','#ffcb32','#fff16b'],
  G:['#66cc58','#6ee397','#8bc83b','#48cb86'],
  T:['#27d2c8','#2bcab0','#0bc1c8','#54e0d3'],
  B:['#4c99ff','#6b79ef','#228dda','#709aff'],
  V:['#a46afb','#8851df','#b960dd','#8d74ec'],
  P:['#ff8cbe','#ff87db','#ff9c96','#ff7fa8'],
  W:['#ffebc6','#fff6e4','#ffe3a3','#ffead9'],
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
  const count=s.colors.length;
  const step=Math.min(74,((wide ? height : width)-34)/count,(wide ? width : height)*.165);
  const bar=step+16;
  const header=height<390 ? 42 : 54;
  const w=width-(wide ? bar+12 : 0);
  const h=height-header-(wide ? 0 : bar+10);
  const side=Math.min(w-4,h-4,680);
  const board={x:w/2,y:header+h/2,w:side};
  const clip={x:0,y:header,w,h};
  const rack={x:wide ? width-bar/2-6 : w/2,y:wide ? height/2 : height-bar/2-6,
    w:wide ? bar : step*count+16,h:wide ? step*count+16 : bar};
  const swatches=s.colors.map((color,i)=>{
    const d=(i+.5-count/2)*step;
    return {color,x:rack.x+(wide ? 0 : d),y:rack.y+(wide ? d : 0),w:step};
  });
  return {board,clip,rack,swatches,header,wide};
}

export function position(board,layer){
  const [, ,x,y]=layer;
  return {x:board.x+(x-200)*board.w/400,y:board.y+(y-200)*board.w/400};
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

function polish(c,shape,x,y){
  c.save();
  c.clip(shape);
  c.translate(x,y);
  c.fillStyle='#ffffff27';
  c.fill(path('M-200-100H60L-95 50H-200ZM-8 38L100-68V-30L30 38Z'));
  c.fillStyle='#4c174817';
  c.fill(path('M-130 75L14 22L96 47L97 124H-130Z'));
  c.restore();
}

// Render the original vector silhouette behind the ink as a die-cut sticker.
export function illustration(c,art,variant=0,empty=new Set(),active){
  c.save();
  c.lineJoin='round';
  c.lineCap='round';
  for(const [offset,shade] of [[5,'#dacdec'],[0,'#fff']]){
    c.save();
    c.translate(0,offset);
    c.strokeStyle=shade;
    c.lineWidth=19;
    for(const [fill,d] of art.layers) if(fill[0]!=='!') c.stroke(path(d));
    c.restore();
  }
  for(const [i,[key,d,x,y]] of art.layers.entries()){
    const plain=key[0]==='!';
    const shape=path(d);
    const tint=pigment(plain ? key.slice(1) : key,variant);
    const open=empty.has(i),focus=open && key===active;
    c.fillStyle=open ? '#fffefe' : tint;
    c.fill(shape);
    if(focus){
      c.fillStyle=tint+'63';
      c.fill(shape);
      c.save();
      c.clip(shape);
      c.lineWidth=18;
      c.strokeStyle=tint;
      c.stroke(shape);
      c.restore();
    }else if(!open && x!=null){
      polish(c,shape,x,y);
    }
    if(!plain){
      c.lineWidth=5;
      c.strokeStyle=ink;
      c.stroke(shape);
    }
  }
  c.restore();
}

export function picture(c,board,art,variant,empty,active){
  c.save();
  c.translate(board.x-board.w/2,board.y-board.w/2);
  c.scale(board.w/400,board.w/400);
  illustration(c,art,variant,empty,active);
  c.restore();
}

export function thumbnail(canvas,art){
  const c=canvas.getContext('2d');
  c.setTransform(canvas.width/400,0,0,canvas.height/400,0,0);
  illustration(c,art);
}

const gems=new Map();
function gem(c,key,variant,x,y,size){
  const id=key+variant;
  if(!gems.has(id)){
    const image=document.createElement('canvas');
    image.width=image.height=140;
    const g=image.getContext('2d');
    g.translate(70,70);
    const outer=path('M-26-58H26L58-26V26L26 58H-26L-58 26V-26Z');
    g.lineJoin='round';
    g.lineWidth=9;
    g.strokeStyle=ink;
    g.stroke(outer);
    g.fillStyle=pigment(key,variant);
    g.fill(outer);
    for(const shade of ['#ffffff96','#ffffff45','#27123420','#27123455','#27123450','#2712342b','#ffffff55','#ffffffbf']){
      g.fillStyle=shade;
      g.fill(path('M-25-58H25L16-38H-16Z'));
      g.rotate(Math.PI/4);
    }
    sparkle(g,-34,-35,12,'#fff');
    gems.set(id,image);
  }
  c.drawImage(gems.get(id),x-size/2,y-size/2,size,size);
}

function digit(c,x,y,n,r,priority){
  circle(c,x,y+1,r+1,'#252445');
  circle(c,x,y,r,priority ? '#292844' : '#76758c');
  circle(c,x,y,r-2,'#fff');
  c.textBaseline='middle';
  c.textAlign='center';
  c.fillStyle=priority ? ink : '#585875';
  c.font='800 '+Math.round(r*1.32)+'px system-ui';
  c.fillText(n,x,y-r*.05);
}

export function labels(c,s,board,clip,empty,active){
  const r=Math.min(20,Math.max(10,board.w*.046));
  const layers=patterns[s.pattern].layers;
  for(const i of empty){
    const {x,y}=position(board,layers[i]);
    if(x+r<0 || x-r>clip.w || y+r<clip.y || y-r>clip.y+clip.h) continue;
    const key=colorOf(s,i);
    const focus=active===key;
    if(focus) circle(c,x,y,r+4,'#ffe351');
    digit(c,x,y,s.colors.indexOf(key)+1,focus ? r : r*.85,focus);
  }
}

export function palette(c,s,{rack,swatches},active){
  const {x,y,w,h}=rack;
  box(c,x-w/2,y-h/2+3,w,h,25,'#d3c4e9');
  box(c,x-w/2,y-h/2,w,h,25,'#fff','#e4dbef',1.5);
  swatches.forEach(({x,y,w,color},i)=>{
    const on=color===active,done=!left(s,color).length;
    const size=w*(on ? .91 : .78);
    if(on) box(c,x-w*.5,y-w*.5,w,w,w*.29,'#fff3b5','#edac29',2.5);
    gem(c,color,s.variant,x,y,size);
    if(done){
      circle(c,x,y,w*.21,ink);
      c.save();
      c.translate(x,y);
      c.scale(w/62,w/62);
      c.strokeStyle='#fff';
      c.lineCap='round';
      c.lineWidth=3.3;
      c.stroke(path('M-6 0L-1 5L7-5'));
      c.restore();
    }else digit(c,x,y,i+1,size*.218,true);
  });
}

// Printed glove next to a target, drawn last so the finger never hides its number.
export function hand(c,x,y,size,direction){
  c.save();
  c.translate(x,y);
  c.scale(direction*size/52,size/52);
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
