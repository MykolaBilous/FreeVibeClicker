import {sprites} from './art.js';
import {SIZE} from './model.js';

const edge=20, tile=100, span=SIZE*tile, width=span+edge*2;
const x=i=>edge+(i%SIZE+.5)*tile;
const y=i=>edge+(Math.floor(i/SIZE)+.5)*tile;
const mix=(a,b,p)=>a+(b-a)*p;
const ink=['#ff647a','#64e9ff','#94ff62','#ffdf4c','#f695ff'];
const pixels=160;

// Rasterize all the vector pieces in a single pass and reuse across levels.
let pending;
function atlas(){
  return pending ??= new Promise((resolve,reject)=>{
    const sheet=document.createElement('canvas');
    sheet.width=pixels*5;
    sheet.height=pixels*Math.ceil(sprites.length/5);
    const art=sprites.map((art,i)=>`<g transform="translate(${i%5*100} ${Math.floor(i/5)*100})">${art}</g>`).join('');
    const img=new Image();
    img.onload=()=>{
      sheet.getContext('2d').drawImage(img,0,0);
      resolve(sheet);
    };
    img.onerror=reject;
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${sheet.width}" height="${sheet.height}" viewBox="0 0 500 ${sheet.height*100/pixels}">${art}</svg>`);
  });
}

function panel(ctx,left,top,w,h,r,color,line=0){
  ctx.beginPath();
  ctx.roundRect(left,top,w,h,r);
  if(line){
    ctx.strokeStyle=color;
    ctx.lineWidth=line;
    ctx.stroke();
  }else{
    ctx.fillStyle=color;
    ctx.fill();
  }
}

function backing(size){
  const layer=document.createElement('canvas');
  layer.width=layer.height=size;
  const ctx=layer.getContext('2d');
  ctx.scale(size/width,size/width);
  const metal=ctx.createLinearGradient(0,0,0,width);
  ['#fffdd0','#ffb348','#fff0a6','#a8571f','#ffda75'].forEach((c,i)=>metal.addColorStop(i/4,c));
  panel(ctx,1,1,width-2,width-2,37,'#101438');
  panel(ctx,5,4,width-10,width-12,32,metal);
  panel(ctx,11,11,width-22,width-24,26,'#13587f');
  panel(ctx,16,16,width-32,width-32,21,'#0b183e');
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(edge,edge,span,span,16);
  ctx.clip();
  for(let i=0;i<SIZE*SIZE;i++){
    ctx.fillStyle=(i+Math.floor(i/SIZE))%2 ? '#324f83' : '#273f70';
    ctx.fillRect(x(i)-50,y(i)-50,100,100);
    panel(ctx,x(i)-48,y(i)-48,96,96,13,'#6fa3cb1c',2);
  }
  ctx.restore();
  for(let k=0;k<4;k++){
    ctx.translate(width,0);
    ctx.rotate(Math.PI/2);
    ctx.fillStyle='#ffda7b';
    ctx.fill(new Path2D('M3 20 20 3 42 20 20 42Z'));
    ctx.fillStyle='#17dcca';
    ctx.fill(new Path2D('M10 20 20 10 32 20 20 32Z'));
    ctx.fillStyle='#e7ffff';
    ctx.fill(new Path2D('M10 20 20 10 20 19Z'));
  }
  return layer;
}

// For tests and pointer events the play surface is always a square.
export function cellCenter(i){return [x(i)/width,y(i)/width];}
export function cellAt(u,v){
  const col=Math.floor((u*width-edge)/tile),row=Math.floor((v*width-edge)/tile);
  return col>=0 && col<SIZE && row>=0 && row<SIZE ? row*SIZE+col : -1;
}

let star;
function scatter(ctx,index,kind,p){
  star ??= new Path2D('M0-1Q.13-.15 .85 0Q.13 .15 0 1Q-.13 .15-.85 0Q-.13-.15 0-1');
  const r=Math.sin(p*Math.PI)*14;
  const n=kind===9 ? 7 : 5;
  for(let j=0;j<n;j++){
    const a=j*2*Math.PI/n+index;
    const d=14+p*(45+17*(j%3));
    ctx.save();
    ctx.translate(x(index)+Math.cos(a)*d,y(index)+Math.sin(a)*d+35*p*p);
    ctx.scale(r,r);
    ctx.fillStyle=j%2 ? ink[kind] ?? '#ffd583' : '#fffde6';
    ctx.fill(star);
    ctx.restore();
  }
}

function flash(ctx,{index,kind},p){
  ctx.save();
  ctx.globalAlpha=.86*Math.sin(Math.PI*p);
  ctx.translate(x(index),y(index));
  ctx.lineWidth=12;
  ctx.strokeStyle=kind===8 ? '#8effe9' : '#fff192';
  if(kind===5 || kind===6){
    if(kind===6) ctx.rotate(Math.PI/2);
    ctx.fillStyle='#ff8f44';
    ctx.fillRect(-span,-22,2*span,44);
    ctx.fillStyle='#fffad3';
    ctx.fillRect(-span,-11,2*span,22);
  }else{
    ctx.beginPath();
    ctx.arc(0,0,20+(kind===7 ? 142 : 380)*p,0,Math.PI*2);
    ctx.stroke();
  }
  ctx.restore();
}

export function renderer(canvas,redraw){
  const ctx=canvas.getContext('2d');
  let sheet,back;
  atlas().then(image=>{sheet=image;redraw();});
  function resize(){
    const side=Math.max(1,Math.round(canvas.clientWidth*Math.min(2,devicePixelRatio)));
    if(back?.width===side) return;
    canvas.width=canvas.height=side;
    back=backing(side);
    ctx.setTransform(side/width,0,0,side/width,0,0);
  }
  function piece(kind,cx,cy,size=100){
    if(kind<0 || size<=0 || cy+size/2<edge || cy-size/2>edge+span) return;
    ctx.drawImage(sheet,kind%5*pixels,Math.floor(kind/5)*pixels,pixels,pixels,cx-size/2,cy-size/2,size,size);
  }
  function highlight(i,color){
    panel(ctx,x(i)-48,y(i)-48,96,96,18,color+'40');
    panel(ctx,x(i)-46,y(i)-46,92,92,17,color,6);
  }
  function arrow([a,b]){
    if(a===b) return;
    ctx.save();
    ctx.translate((x(a)+x(b))/2,(y(a)+y(b))/2);
    ctx.rotate(Math.atan2(y(b)-y(a),x(b)-x(a)));
    ctx.lineJoin='round';
    const shape=new Path2D('M-28-7H4V-20L29 0 4 20V7H-28Z');
    ctx.strokeStyle='#432550';
    ctx.lineWidth=8;
    ctx.stroke(shape);
    ctx.fillStyle='#fffad9';
    ctx.fill(shape);
    ctx.restore();
  }

  function draw(state,selected,suggestion,frame,p=0){
    if(!sheet || !back) return;
    ctx.clearRect(0,0,width,width);
    ctx.drawImage(back,0,0,width,width);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(edge,edge,span,span,15);
    ctx.clip();
    const {board,frost}=state;
    const swapping=frame?.type==='swap' || frame?.type==='bounce';
    const easing=frame?.type==='bounce' ? Math.sin(p*Math.PI)*.72 : p*p*(3-2*p);
    for(let i=0;i<board.length;i++){
      if(frost[i]) piece(11,x(i),y(i));
      if(i===selected) highlight(i,'#62ffea');
      else if(suggestion?.includes(i)) highlight(i,'#fff285');
      if(frame?.dropping?.has(i)) continue;
      if(swapping && (i===frame.from || i===frame.to)){
        const j=i===frame.from ? frame.to : frame.from;
        piece(board[i],mix(x(i),x(j),easing),mix(y(i),y(j),easing)-Math.sin(p*Math.PI)*(i===frame.from ? 13 : -13));
      }else if(frame?.cleared?.has(i)){
        piece(board[i],x(i),y(i),100*Math.max(0,1-p*p*1.6)+14*Math.sin(p*Math.PI));
        if(frame.board[i]>=0) piece(frame.board[i],x(i),y(i),100*easing);
      }else if(frame?.type==='shuffle'){
        piece(p<.5 ? board[i] : frame.board[i],x(i),y(i),100*Math.abs(1-2*p));
      }else piece(board[i],x(i),y(i),i===selected ? 108 : 100);
    }
    if(frame?.drops){
      const fall=p<.82 ? (p/.82)**2 : 1;
      const bounce=p<.82 ? 0 : Math.sin((p-.82)/.18*Math.PI)*6;
      for(const {from,to,top} of frame.drops){
        const start=y(from)+(top ?? 0)*tile;
        const cy=mix(start,y(to),fall)-bounce;
        if(top && cy<edge+top*tile+50){
          if(cy<edge+top*tile-50) continue;
          ctx.save();
          ctx.beginPath();
          ctx.rect(edge,edge+top*tile,span,span);
          ctx.clip();
          piece(frame.board[to],x(to),cy);
          ctx.restore();
        }else piece(frame.board[to],x(to),cy);
      }
    }
    if(frame?.removed){
      for(const effect of frame.fired) flash(ctx,effect,p);
      for(const i of frame.removed) scatter(ctx,i,board[i],p);
    }
    if(suggestion) arrow(suggestion);
    ctx.restore();
  }
  return {draw,resize};
}
