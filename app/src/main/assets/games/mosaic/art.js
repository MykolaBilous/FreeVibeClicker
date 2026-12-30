// Tray and picture use the same cell indices as the model, even when the
// tray turns into a vertical tool rack on short screens.
export function layout(width,height,s){
  const wide=width>height*1.13;
  const n=s.target.length, count=s.cells.length-n;
  const across=wide ? height-36 : width, along=wide ? width : height-36;
  const rows=count/s.trayCols;
  const cell=Math.min(48,(across-42)/s.trayCols,along/(rows+10.3));
  const rack=rows*cell, span=cell*s.trayCols;
  const spare=Math.max(0,along-rack-48);
  const side=Math.min((across-26)/(wide ? s.rows : s.cols),
    spare/(wide ? s.cols : s.rows),54);
  const gap=Math.max(0,spare-side*(wide ? s.cols : s.rows));
  const center=(along-rack-30-gap*.24)/2;
  const x=wide ? 4+center : width/2, y=wide ? across/2 : 40+center;
  const trayPos=along-rack/2-16-gap*.27;
  const tray={x:wide ? trayPos : x,y:wide ? y : trayPos+36,
    w:(wide ? rack : span)+22,h:(wide ? span : rack)+22};
  const board={x,y,w:s.cols*side,h:s.rows*side};
  const clip=wide ? {x:0,y:0,w:tray.x-tray.w/2-4,h:across} :
    {x:0,y:36,w:width,h:tray.y-tray.h/2-40};
  const slots=s.cells.map((_,i)=>{
    if(i<n) return {x:x+(i%s.cols+.5-s.cols/2)*side,y:y+(Math.floor(i/s.cols)+.5-s.rows/2)*side,w:side};
    const a=((i-n)%s.trayCols+.5)*cell-span/2;
    const b=(Math.floor((i-n)/s.trayCols)+.5)*cell-rack/2;
    return {x:tray.x+(wide ? b : a),y:tray.y+(wide ? a : b),w:cell};
  });
  return {board,clip,tray,slots,caption:wide ? height-18 : 18};
}

// Base, shadow, light. Warm whites and cool darks stay distinct on the sky.
const colors={
  K:['#334366','#131334','#818bbe'], W:['#fff1cb','#cd8f75','#ffffff'],
  R:['#fa274a','#a1083d','#ff9c88'], P:['#ff72ae','#ce277e','#ffd5de'],
  O:['#ff8427','#c13d0f','#ffde73'], Y:['#ffcf24','#d88004','#fff996'],
  G:['#1fcb7a','#007960','#a5ff79'], T:['#1ee1e8','#087caa','#c3fffc'],
  B:['#3182ff','#2831af','#7edcff'], V:['#9551ef','#5d1ca4','#f4a1ff'],
  L:['#c3a2fe','#7750c3','#f8eaff'], C:['#ab6344','#5d2835','#ffb975']
};

function fill(ctx,color){
  ctx.fillStyle=color;
  ctx.fill();
}

export function rounded(ctx,x,y,w,h,r){
  if(ctx.roundRect) ctx.roundRect(x,y,w,h,r);
  else ctx.rect(x,y,w,h);
}

function box(ctx,x,y,w,h,r,color){
  ctx.beginPath();
  rounded(ctx,x,y,w,h,r);
  fill(ctx,color);
}

function gradient(ctx,top,bottom,...stops){
  const g=ctx.createLinearGradient(0,top,0,bottom);
  stops.forEach((c,i)=>g.addColorStop(i/(stops.length-1),c));
  return g;
}

export function glint(ctx,x,y,r,color='#fff'){
  ctx.beginPath();
  ctx.moveTo(x,y-r);
  ctx.quadraticCurveTo(x+r*.12,y-r*.12,x+r*.8,y);
  ctx.quadraticCurveTo(x+r*.12,y+r*.12,x,y+r);
  ctx.quadraticCurveTo(x-r*.12,y+r*.12,x-r*.8,y);
  ctx.quadraticCurveTo(x-r*.12,y-r*.12,x,y-r);
  fill(ctx,color);
}

function polygon(ctx,points,color){
  ctx.beginPath();
  for(const [x,y] of points) ctx.lineTo(x,y);
  ctx.closePath();
  fill(ctx,color);
}

function facets(ctx,[base,dark,light]){
  // Alternating trapezoid cuts around a softly lit table.
  const ring=[[19,0],[55,0],[74,19],[74,55],[55,74],[19,74],[0,55],[0,19]];
  const inner=ring.map(p=>p.map(a=>37+(a-37)*.64));
  polygon(ctx,ring,dark);
  const shades=[light,base,dark,base,light,base,dark,light];
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    polygon(ctx,[ring[i],ring[j],inner[j],inner[i]],shades[i]);
  }
  polygon(ctx,inner,gradient(ctx,5,85,light,base,base,dark));
  polygon(ctx,[[0,20],[19,0],[44,0],[7,38]],'#ffffff44');
  polygon(ctx,[[0,19],[19,0],[25,0],[0,26]],'#ffffffdb');
  polygon(ctx,[[17,17],[28,13],[34,14],[21,23],[14,25]],'#ffffffac');
  polygon(ctx,[[55,74],[74,55],[74,62],[62,74]],'#ffffff70');
}

// A small, fixed set of reusable transparent stamps. Neither zoom nor frame
// animation allocates a new sprite, including when moving between pictures.
const stamps=new Map();
export function stamp(ctx,color,kind,x,y,w){
  const key=color+kind;
  let image=stamps.get(key);
  if(!image){
    image=document.createElement('canvas');
    image.width=image.height=100;
    const c=image.getContext('2d');
    const palette=colors[color];
    if(kind==='tray'){
      box(c,7,8,86,86,27,'#fff');
      box(c,7,4,86,85,26,gradient(c,5,77,'#8478b8','#c6c5eb','#e2e2fa'));
      box(c,12,15,76,73,21,'#dfdef6');
    }else if(kind==='empty'){
      const [base,dark,light]=palette;
      c.fillStyle=dark;
      c.fillRect(0,0,100,100);
      box(c,2,2,96,96,9,gradient(c,0,87,base,light));
      box(c,10,9,80,82,23,gradient(c,8,88,dark,base));
      box(c,14,19,72,67,19,'#ffffff2a');
      box(c,32,45,36,10,4,dark);
      box(c,45,32,10,36,4,dark);
    }else{
      if(kind==='fixed'){
        c.fillStyle=palette[1];
        c.fillRect(0,0,100,100);
        c.translate(2,2);
        c.scale(96/74,96/74);
      }else{
        box(c,2,6,96,94,29,'#221943a3');
        box(c,2,0,96,94,29,kind==='picked' ? '#ffdf3e' : '#fff');
        c.translate(11,8);
        c.scale(78/74,78/74);
      }
      facets(c,palette);
      if(kind==='fixed'){
        c.fillStyle=palette[0]+'47';
        c.fillRect(0,0,74,74);
      }else glint(c,14,14,10);
    }
    stamps.set(key,image);
  }
  ctx.drawImage(image,x-w/2,y-w/2,w,w);
}

export function trayFrame(ctx,{x,y,w,h},active){
  const left=x-w/2,top=y-h/2,r=21;
  box(ctx,left,top+5,w,h,r,'#695c9f4d');
  box(ctx,left,top+3,w,h,r,active ? '#00869b' : '#8078bc');
  box(ctx,left-1,top-2,w+2,h+2,r+1,active ? '#1cdab2' : '#b1abe3');
  box(ctx,left,top-2,w,h,r,'#fff');
  box(ctx,left+2,top+1,w-4,h-4,r-2,gradient(ctx,top,top+h,'#fafbff','#e9e7ff','#d2ccf7'));
  if(active){
    ctx.lineWidth=3;
    ctx.strokeStyle='#11c6b2';
    ctx.stroke();
  }
}

export function pointer(ctx,{x,y,w},top){
  const r=Math.min(17,Math.max(10,w*.58));
  const below=y-w*.34-2*r<top;
  ctx.save();
  ctx.translate(x,y+(below ? 1 : -1)*w*.34);
  ctx.scale(r/15,below ? -r/15 : r/15);
  ctx.lineJoin='round';
  polygon(ctx,[[-7,-25],[7,-25],[7,-15],[15,-15],[0,0],[-15,-15],[-7,-15]],'#ffb524');
  ctx.strokeStyle='#492357';
  ctx.lineWidth=4;
  ctx.stroke();
  polygon(ctx,[[-4,-22],[4,-22],[4,-12],[9,-12],[0,-5],[-9,-12],[-4,-12]],'#fff478');
  ctx.restore();
}

export function sparkles(ctx,width,height){
  for(let i=0;i<44;i++){
    const x=((i*89+2)%101)*width/101,y=((i*37+3)%97)*height/97;
    if(i%3===0) glint(ctx,x,y,4+i%8,'#ffffffc4');
    else{
      ctx.beginPath();
      ctx.arc(x,y,i%4+1,0,Math.PI*2);
      fill(ctx,'#ffffff80');
    }
  }
}

export function thumbnail(canvas,{rows}){
  const ctx=canvas.getContext('2d');
  const side=Math.floor(canvas.width/Math.max(rows.length,rows[0].length));
  rows.forEach((row,y)=>[...row].forEach((c,x)=>{
    if(c!=='.') stamp(ctx,c,'fixed',canvas.width/2+(x+.5-row.length/2)*side,
      canvas.height/2+(y+.5-rows.length/2)*side,side);
  }));
}
