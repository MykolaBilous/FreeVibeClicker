import {atlas} from '../../shared/scene.js';
import {depth} from './model.js';

export const specimens=atlas('reef','specimens',4,4);
export const backUrl='games/reef/backs.webp';
const faces=[null,0,2,3,1,11,4,12,8,5,15];
const ratio=1.43;

// Keep the stack positions fixed as cards leave. Only the fully exposed
// card in each stack and the two tools in the bottom row receive input.
export function layout(s,width,height){
  const cols=s.piles.length, rows=depth(s);
  const span=cols+(cols-1)*.1;
  const room=height-76;
  const w=Math.min((width-10)/span,room/(ratio*2.1+.46*(rows-1)),132);
  const step=Math.min(w*.5,(room-w*ratio*2.1)/(rows-1));
  const stackH=(rows-1)*step+w*ratio;
  const toolW=Math.min(w*1.38,(width-24)/3.6,(room-stackH)/ratio);
  const gap=height-stackH-toolW*ratio-22;
  const y=Math.max(4,(gap-50)*.3);
  const mid=width/2;
  const toolY=height-toolW*ratio-22-y;
  const offset=Math.min((width-toolW)/2-7,toolW*1.37);
  const rect=(cx,y,w)=>({x:cx-w/2,y,w,h:w*ratio});
  return {
    stack:(i,row=s.piles[i].length-1)=>rect(mid+(i-(cols-1)/2)*w*1.1,y+step*Math.max(0,row),w),
    statusY:(y+stackH+toolY)/2,
    stock:rect(mid-offset,toolY+toolW*.07,toolW*.9),
    top:rect(mid,toolY,toolW),
    pearl:rect(mid+offset,toolY+toolW*.07,toolW*.9),
    labelY:toolY+toolW*ratio+11
  };
}

export function box(ctx,x,y,w,h,r,fill,stroke,line=1){
  ctx.beginPath();
  ctx.moveTo(x+r,y);
  ctx.arcTo(x+w,y,x+w,y+h,r);
  ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);
  ctx.arcTo(x,y,x+w,y,r);
  ctx.closePath();
  if(fill){ctx.fillStyle=fill;ctx.fill();}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke();}
}

export function dot(ctx,x,y,r,color){
  ctx.beginPath();
  ctx.arc(x,y,r,0,Math.PI*2);
  ctx.fillStyle=color;
  ctx.fill();
}

export function caption(ctx,text,x,y,size,color='#fff6d0',font='system-ui'){
  ctx.font='bold '+size+'px '+font;
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.fillStyle=color;
  ctx.fillText(text,x,y);
}

// The cards use the original natural-history atlas. Paint the gilded
// borders, rank bands, shell and shaded variants only once per session.
export function makeCards(facesImage,back){
  const cache=new Map();
  return function sprite(rank,covered=false){
    const key=rank+(covered ? '-covered' : '');
    if(cache.has(key)) return cache.get(key);
    const card=document.createElement('canvas');
    card.width=200;
    card.height=286;
    const ctx=card.getContext('2d');
    ctx.scale(2,2);
    const gold=ctx.createLinearGradient(0,0,85,143);
    for(const [p,color] of [[0,'#fff4b2'],[.31,'#c28032'],[.54,'#ffdf83'],[.86,'#ad7128'],[1,'#ffeda4']]){
      gold.addColorStop(p,color);
    }
    box(ctx,1.5,1.5,97,140,10,'#013040',gold,3);
    if(rank==='stock'){
      if(back.naturalWidth) ctx.drawImage(back,4,5,92,133);
      box(ctx,26,45,48,53,23,'#073b3a',gold,2);
    }else{
      box(ctx,4.5,4.5,91,134,7,null,'#f0c477',1);
      box(ctx,4,4,92,38,6,covered ? '#124957' : '#fff0c7',gold,1.5);
      caption(ctx,rank,29,20,35,covered ? '#f9e8b6' : '#053948','Georgia, serif');
      // Fan shell on each index strip.
      ctx.strokeStyle=covered ? '#b3ac83' : '#a36628';
      ctx.lineWidth=1.7;
      ctx.beginPath();
      for(let i=-3;i<=3;i++){
        ctx.moveTo(72+i,32);
        ctx.lineTo(72+4*i,13+i*i*.9);
      }
      ctx.stroke();
      if(!covered){
        specimens.draw(ctx,facesImage,faces[rank],6,46,88,88);
        dot(ctx,50,138,2.6,'#ffdc80');
      }
    }
    if(facesImage.naturalWidth && back.naturalWidth) cache.set(key,card);
    return card;
  };
}

export function guideCard(rank){
  return `<g transform="translate(16 1)">
    <rect width="68" height="98" fill="#013040" stroke="#c89345" stroke-width="3" rx="6"/>
    <rect x="3" y="3" width="62" height="30" rx="4" fill="#fff0c7"/>
    <text x="34" y="28" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="32" fill="#073747">${rank}</text>
    <g transform="translate(4 35) scale(.6)">${specimens.icon(faces[rank])}</g></g>`;
}
