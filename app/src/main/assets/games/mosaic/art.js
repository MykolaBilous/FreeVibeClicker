// A fixed tray below the picture, or a vertical rack beside it on short screens.
export function layout(width,height,s){
  const wide=width>height*1.13;
  const banner=height<400 ? 50 : 60;
  const top=wide ? 0 : banner;
  const n=s.target.length,rows=(s.cells.length-n)/s.trayCols;
  const across=wide ? height-banner : width, along=wide ? width : height-banner;
  const cell=Math.min(46,(across-(wide ? 49 : 38))/s.trayCols,along/(rows+11));
  const span=cell*s.trayCols,rack=rows*cell;
  const w=(wide ? rack : span)+16,h=(wide ? span : rack)+38;
  const spare=along-(wide ? w : h)-36;
  const side=Math.max(1,Math.min((across-24)/(wide ? s.rows : s.cols),
    spare/(wide ? s.cols : s.rows),54));
  const gap=Math.max(0,spare-side*(wide ? s.cols : s.rows));
  const center=13+(spare-gap*.3)/2;
  const x=wide ? center : width/2,y=wide ? across/2 : top+center;
  const tray={x:wide ? width-w/2-10-gap*.23 : x,y:wide ? y : height-h/2-7-gap*.23,w,h};
  const board={x,y,w:s.cols*side,h:s.rows*side};
  const clip=wide ? {x:0,y:0,w:tray.x-w/2-4,h:across} :
    {x:0,y:top,w:width,h:tray.y-h/2-top-4};
  const slots=s.cells.map((_,i)=>{
    if(i<n) return {x:x+(i%s.cols+.5-s.cols/2)*side,y:y+(Math.floor(i/s.cols)+.5-s.rows/2)*side,w:side};
    const a=((i-n)%s.trayCols+.5)*cell-span/2;
    const b=(Math.floor((i-n)/s.trayCols)+.5)*cell-rack/2;
    return {x:tray.x+(wide ? b : a),y:tray.y+11+(wide ? a : b),w:cell};
  });
  return {board,clip,tray,slots,banner,caption:wide ? height-banner/2 : banner/2};
}

// The picture uses quiet, satin tiles. Only loose pieces have a round face,
// strong edge and number. Every socket repeats the same number in outline.
const palette={
  R:['#f45963','#df173e','#940a30','#fff'],
  W:['#fff3d5','#fff0be','#936327','#443022'],
  G:['#58c791','#00975f','#005137','#fff'],
  B:['#589cf7','#1269dc','#093875','#fff'],
  Y:['#ffdc6b','#ffd337','#976300','#462a05'],
  V:['#975dda','#8035ce','#501683','#fff'],
  T:['#6be1d6','#22d7d3','#086674','#033f46'],
  O:['#ff9862','#ff8937','#9d3910','#40200a'],
  P:['#f59bc3','#f763ad','#98205a','#450c31'],
  L:['#c2adf5','#c7a3ff','#703cae','#381264'],
  C:['#b57c59','#965231','#592b1a','#fff'],
  K:['#344365','#27334c','#132139','#fff']
};

// Number only the colors in this picture, in the same order across retries.
export function numbers(target){
  const used=new Set(target);
  return Object.fromEntries(Object.keys(palette).filter(c=>used.has(c)).map((c,i)=>[c,i+1]));
}

export function rounded(ctx,x,y,w,h,r){
  if(ctx.roundRect) ctx.roundRect(x,y,w,h,r);
  else ctx.rect(x,y,w,h);
}

export function box(ctx,x,y,w,h,r,color){
  ctx.beginPath();
  rounded(ctx,x,y,w,h,r);
  ctx.fillStyle=color;
  ctx.fill();
}

function circle(ctx,x,y,r,color){
  ctx.beginPath();
  ctx.arc(x,y,r,0,2*Math.PI);
  ctx.fillStyle=color;
  ctx.fill();
}

export function glint(ctx,x,y,r,color='#fff'){
  ctx.beginPath();
  ctx.moveTo(x,y-r);
  ctx.quadraticCurveTo(x+r*.12,y-r*.12,x+r*.8,y);
  ctx.quadraticCurveTo(x+r*.12,y+r*.12,x,y+r);
  ctx.quadraticCurveTo(x-r*.12,y+r*.12,x-r*.8,y);
  ctx.quadraticCurveTo(x-r*.12,y-r*.12,x,y-r);
  ctx.fillStyle=color;
  ctx.fill();
}

// The full gemstone finish is reserved for the preview and completed picture.
function jewel(c,tile,dark){
  c.fillStyle=dark;
  c.fillRect(0,0,100,100);
  const ring=[[25,2],[75,2],[98,25],[98,75],[75,98],[25,98],[2,75],[2,25]];
  const inner=ring.map(p=>p.map(v=>50+(v-50)*.63));
  const facets=['#ffffff66','#ffffff26','#16244933','#16244955','#16244933','#ffffff28','#16244922','#ffffff88'];
  c.beginPath();
  for(const [x,y] of ring) c.lineTo(x,y);
  c.fillStyle=tile;
  c.fill();
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    c.beginPath();
    for(const [x,y] of [ring[i],ring[j],inner[j],inner[i]]) c.lineTo(x,y);
    c.fillStyle=facets[i];
    c.fill();
  }
  glint(c,22,21,12,'#ffffffbd');
}

function face(c,color,kind,digit){
  if(kind==='tray' || kind==='slot'){
    const ready=kind==='slot';
    circle(c,50,52,43,ready ? '#85efc8' : '#fff');
    circle(c,50,49,43,ready ? '#007358' : '#c8d7df');
    circle(c,50,52,38,ready ? '#effff8' : '#e2ecf0');
    if(ready){
      box(c,26,47,48,10,4,'#007358');
      box(c,45,28,10,48,4,'#007358');
    }
    return;
  }
  const [tile,base,dark,ink]=palette[color];
  if(kind==='jewel') return jewel(c,tile,dark);
  if(kind==='fixed'){
    c.fillStyle=tile;
    c.fillRect(0,0,100,100);
    c.fillStyle='#ffffff2a';
    c.fillRect(0,0,100,5);
    c.fillStyle='#0a1f3a16';
    c.fillRect(0,95,100,5);
    c.fillRect(95,0,5,95);
    return;
  }
  const socket=kind==='empty' || kind==='match';
  if(socket){
    box(c,0,0,100,100,10,kind==='match' ? '#ffe074' : '#e7edf1');
    box(c,6,6,88,88,16,'#fff');
    c.beginPath();
    rounded(c,10,10,80,80,14);
    c.strokeStyle=dark;
    c.lineWidth=8;
    c.setLineDash([15,8]);
    c.stroke();
  }else{
    circle(c,50,52,48,'#13203e');
    circle(c,50,48,48,kind==='picked' ? '#ffe05f' : '#fff');
    circle(c,50,48,42,dark);
    circle(c,50,45,39,base);
    c.beginPath();
    c.arc(50,46,34,3.63,4.5);
    c.lineWidth=5;
    c.lineCap='round';
    c.strokeStyle='#ffffff87';
    c.stroke();
  }
  c.fillStyle=socket ? dark : ink;
  c.font='900 '+(digit>9 ? 46 : 63)+'px Arial, sans-serif';
  c.textAlign='center';
  c.textBaseline='alphabetic';
  c.fillText(digit,50,(socket ? 50 : 46)+(digit>9 ? 16 : 22),66);
}

// Stamps are shared by the board, movement, tutorial and picture picker.
const stamps=new Map();
export function stamp(ctx,color,kind,x,y,w,digit=''){
  const key=color+kind+digit;
  let image=stamps.get(key);
  if(!image){
    image=document.createElement('canvas');
    image.width=image.height=100;
    face(image.getContext('2d'),color,kind,digit);
    stamps.set(key,image);
  }
  ctx.drawImage(image,x-w/2,y-w/2,w,w);
}

export function trayFrame(ctx,{x,y,w,h},active,title,count){
  const left=x-w/2,top=y-h/2;
  box(ctx,left,top+3,w,h,17,active ? '#005d48' : '#afc5d1');
  box(ctx,left,top,w,h,17,active ? '#c6f9e3' : '#fff');
  ctx.strokeStyle=active ? '#008060' : '#c6d9e0';
  ctx.lineWidth=active ? 2.5 : 1.5;
  ctx.stroke();
  ctx.fillStyle=active ? '#005841' : '#334660';
  ctx.textBaseline='middle';
  ctx.font='800 14px system-ui';
  ctx.textAlign=w<155 ? 'center' : 'left';
  ctx.fillText(title,w<155 ? x : left+14,top+15,w-10);
  if(w>=155){
    ctx.textAlign='right';
    ctx.font='650 12px system-ui';
    ctx.fillText(count,left+w-14,top+15,w-85);
  }
}

// Draw toward the target from whichever side has room. Return a hit box
// so tapping the tutorial arrow also works on a small phone.
export function pointer(ctx,p,bounds,fromLeft=false){
  const r=Math.min(16,Math.max(11,p.w*.54),fromLeft ? (p.x-p.w*.4-2)*.55 : Infinity);
  const sign=p.y-p.w*.4-2*r<bounds.y ? -1 : 1;
  const x=fromLeft ? p.x-p.w*.4 : clamp(p.x,bounds.x+r,bounds.x+bounds.w-r);
  const y=fromLeft ? p.y : p.y-sign*p.w*.4;
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(fromLeft ? -Math.PI/2 : sign===1 ? 0 : Math.PI);
  ctx.scale(r/15,r/15);
  ctx.lineJoin='round';
  ctx.beginPath();
  for(const [a,b] of [[-7,-25],[7,-25],[7,-15],[15,-15],[0,0],[-15,-15],[-7,-15]])ctx.lineTo(a,b);
  ctx.closePath();
  ctx.lineWidth=4;
  ctx.strokeStyle='#1d293f';
  ctx.stroke();
  ctx.fillStyle='#ffcf34';
  ctx.fill();
  ctx.restore();
  return fromLeft ? {x:x-r,y,r} : {x,y:y-sign*r,r};
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

export function thumbnail(canvas,{rows}){
  const ctx=canvas.getContext('2d');
  const side=Math.floor(canvas.width/Math.max(rows.length,rows[0].length));
  rows.forEach((row,y)=>[...row].forEach((c,x)=>{
    if(c!=='.') stamp(ctx,c,'fixed',canvas.width/2+(x+.5-row.length/2)*side,
      canvas.height/2+(y+.5-rows.length/2)*side,side);
  }));
}
