import {ink,suits} from './catalog.js';
import {rank,suit,HOME,CELL,STOCK,WASTE,DONE} from './model.js';

export const ranks=['','A','2','3','4','5','6','7','8','9','10','J','Q','K'];
export function layout(s,width,height){
  const cols=s.hidden.length;
  const gap=Math.max(2.5,Math.min(8,width/(cols===10 ? 135 : 100)));
  const w=Math.floor(Math.min(94,(width-gap*(cols+1))/cols,(height-52)/(s.id==='freecell' ? 5.6 : 4.5)));
  const tall=height>width;
  const h=Math.round(w*(tall && cols===10 ? 1.7 : 1.43));
  const left=(width-cols*w-(cols-1)*gap)/2;
  const x=i=>left+i*(w+gap);
  const top=tall ? Math.max(6,Math.min(30,height*.045)) : 5;
  const y=top+h+Math.max(12,Math.min(height*(tall ? .09 : .046),52));
  const space=height-y-h-32;
  const slots=[];
  const wasteStart=s.piles[WASTE].length-(s.wasteCount ?? 0);
  const slot=(i,col)=>slots[i]={x:x(col),y:top,w,h,step:0,back:0};
  if(s.id!=='freecell') slot(STOCK,0);
  if(s.id==='klondike') slot(WASTE,1);
  if(s.id==='freecell') for(let i=0;i<s.size;i++) slot(CELL+i,i);
  if(s.id!=='spider') for(let i=0;i<4;i++) slot(HOME+i,cols-4+i);
  for(let i=0;i<cols;i++){
    const down=s.hidden[i],up=Math.max(0,s.piles[i].length-down-1);
    const back=Math.max(0,Math.min(w*(tall ? .62 : .29),space/(down+up*2 || 1)));
    const step=Math.max(0,Math.min(w*(tall ? .91 : .66),(space-down*back)/Math.max(1,up)));
    slots[i]={x:x(i),y,w,h,back,step};
  }
  function rect(i,j=s.piles[i].length-1){
    const r=slots[i],down=s.hidden[i] ?? 0;
    if(i===WASTE) return {...r,x:r.x+Math.max(0,j-wasteStart)*w*.44};
    return {...r,y:r.y+Math.min(down,Math.max(0,j))*r.back+Math.max(0,j-down)*r.step};
  }
  function hit(px,py,drop=false){
    for(let i=0;i<slots.length;i++){
      if(!slots[i]) continue;
      const end=rect(i);
      const box=slots[i];
      if(px<box.x-gap/2 || px>end.x+w+gap/2 || py<box.y-4) continue;
      const table=i<cols;
      if(py>end.y+h+(table && drop ? h*.8 : 5)) continue;
      const pile=s.piles[i];
      let n=1;
      if(table) while(n<pile.length && py<rect(i,pile.length-n).y) n++;
      if(i===WASTE) while(n<pile.length-wasteStart && px<rect(i,pile.length-n).x) n++;
      return {i,n};
    }
  }
  // A finger can be below the lifted card. Allow the rest of a legal
  // column as a landing zone, including a completely empty lane.
  function target(px,py,options){
    const direct=hit(px,py,true)?.i;
    if(direct!=null && options.has(direct)) return direct;
    const col=Math.round((px-left-w/2)/(w+gap));
    if(col<0 || col>=cols || py<0 || py>height || Math.abs(px-x(col)-w/2)>w*.7) return;
    if(py>=y-4) return options.has(col) ? col : undefined;
    for(const i of options.keys()){
      const r=slots[i];
      if(i>=HOME && Math.abs(px-r.x-w/2)<=w*.55 && py<=top+1.6*h) return i;
    }
    if(py>=y-h*.28 && options.has(col)) return col;
  }
  return {slots,rect,hit,target,x,w,h,top,y,width,height,wasteStart};
}

export function box(ctx,x,y,w,h,r,fill,line,weight=1){
  ctx.beginPath();
  // Some supported Android WebViews predate roundRect.
  ctx.moveTo(x+r,y);
  ctx.arcTo(x+w,y,x+w,y+h,r);
  ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);
  ctx.arcTo(x,y,x+w,y,r);
  ctx.closePath();
  if(fill){ctx.fillStyle=fill;ctx.fill();}
  if(line){ctx.strokeStyle=line;ctx.lineWidth=weight;ctx.stroke();}
}

export function text(ctx,value,x,y,size,color,maxWidth=1000){
  ctx.font='bold '+size+'px Arial, sans-serif';
  ctx.fillStyle=color;
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.fillText(value,x,y,maxWidth);
}

const shapes=[];
function pip(ctx,i,x,y,w,color=ink[i%2]){
  ctx.save();
  ctx.translate(x-w/2,y-w/2);
  ctx.scale(w/100,w/100);
  ctx.fillStyle=color;
  ctx.fill(shapes[i]??=new Path2D(suits[i]));
  ctx.restore();
}

// The two covered cards in a draw-three packet expose only their left edge.
// Cache a narrow face with the suit below the rank so both remain legible.
export function cardArt(id){
  const cache=new Map();
  return function sprite(card,edge=false){
    const key=edge ? card+52 : card;
    if(cache.has(key)) return cache.get(key);
    const canvas=document.createElement('canvas');
    canvas.width=edge ? 100 : 200;
    canvas.height=286;
    const ctx=canvas.getContext('2d');
    ctx.scale(2,2);
    const paper=ctx.createLinearGradient(0,0,0,142);
    paper.addColorStop(0,'#ffffff');
    paper.addColorStop(1,'#faf3df');
    box(ctx,1,1,98,141,9,paper,'#bbb9ac',1.8);
    if(edge){
      const i=suit(card);
      text(ctx,ranks[rank(card)],22,26,45,ink[i%2],38);
      pip(ctx,i,22,64,35);
    }else if(card==='back'){
      const navy={klondike:'#184897',freecell:'#176694',spider:'#713584'}[id];
      box(ctx,5,5,90,133,6,navy,'#d8bd78',1.5);
      ctx.save();
      ctx.clip();
      ctx.strokeStyle='#ffffff3b';
      ctx.lineWidth=2;
      for(let i=-150;i<250;i+=16){
        ctx.beginPath();
        ctx.moveTo(i,0);ctx.lineTo(i+116,143);
        ctx.moveTo(i,0);ctx.lineTo(i-116,143);
        ctx.stroke();
      }
      ctx.restore();
      box(ctx,11,11,78,121,4,null,'#ffe8a6',2);
      ctx.save();
      ctx.translate(50,71);
      ctx.rotate(Math.PI/4);
      box(ctx,-25,-25,50,50,5,navy,'#ffe9a3',3);
      ctx.restore();
      pip(ctx,id==='freecell' ? 3 : 0,50,71,36,'#ffecab');
    }else{
      const r=rank(card),i=suit(card),color=ink[i%2];
      text(ctx,ranks[r],26,25,49,color,46);
      pip(ctx,i,73,24,39);
      if(r>10){
        // Three different coronets for jack, queen and king.
        const gold='#edab31';
        ctx.save();ctx.translate(50,93);
        ctx.fillStyle=gold;ctx.strokeStyle='#aa6a18';ctx.lineWidth=2;
        const crown=new Path2D(r===13 ? 'M-27 12L-34-24 -14-9 0-34 14-9 34-24 27 12Z' :
          r===12 ? 'M-26 12L-33-23 -17-2 -11-26 0-6 11-26 17-2 33-23 26 12Z' :
          'M-26 12Q-26-27 0-27T26 12Z');
        ctx.fill(crown);ctx.stroke(crown);
        box(ctx,-28,11,56,9,3,'#fac753','#aa6a18',1.5);
        pip(ctx,i,0,0,21);
        ctx.restore();
      }else if(r===1) pip(ctx,i,50,91,72);
      else{
        const rows=Math.ceil(r/2);
        const size=Math.min(30,78/rows);
        for(let j=0;j<rows;j++){
          const y=92+(j-(rows-1)/2)*size*1.02;
          if(r%2 && j===Math.floor(rows/2)) pip(ctx,i,50,y,size);
          else for(const x of [27,73]) pip(ctx,i,x,y,size);
        }
      }
    }
    cache.set(key,canvas);
    return canvas;
  };
}

export function paintCard(ctx,sprite,value,{x,y,w,h},step=h,edge=false){
  const image=sprite(value,edge);
  // Keep the index visible in tightly packed landscape columns.
  if(value!=='back' && step<h*.35) ctx.drawImage(image,0,0,200,96,x,y,w,step+1);
  else ctx.drawImage(image,x,y,edge ? w/2 : w,h);
}

export function background(ctx,s,board,sprite){
  const {x,w,h,top,y,width,height,slots}=board;
  ctx.clearRect(0,0,width,height);
  const gold='#ffdc90';
  box(ctx,x(0),y-(y-h-top)/2,width-2*x(0),1,0,'#fff2b559');
  function well(r){
    box(ctx,r.x,r.y,w,h,w*.095,'#00132633','#e0fff270',1.3);
  }
  slots.forEach((r,i)=>{
    well(r);
    const cx=r.x+w/2,cy=r.y+h/2;
    if(i>=HOME && i<CELL) pip(ctx,i-HOME,cx,cy,w*.66,'#fff5cc99');
    else if(i>=CELL && i<STOCK) text(ctx,'+',cx,cy,w*.65,'#dbffff99');
    else if(i===STOCK){
      if(s.piles[STOCK].length){
        ctx.drawImage(sprite('back'),r.x,r.y,w,h);
        box(ctx,cx-w*.37,cy-w*.25,w*.74,w*.5,w*.11,'#071c3d',gold,1);
        text(ctx,s.piles[STOCK].length/(s.id==='spider' ? 10 : 1),cx,cy+1,w*.4,gold);
      }else if(s.piles[WASTE].length){
        ctx.strokeStyle=gold;ctx.lineWidth=2.5;
        ctx.beginPath();ctx.arc(cx,cy,w*.26,-.5,Math.PI*1.45);ctx.stroke();
        ctx.beginPath();ctx.moveTo(cx+w*.04,cy-w*.4);ctx.lineTo(cx+w*.06,cy-w*.23);ctx.lineTo(cx-w*.1,cy-w*.14);ctx.stroke();
      }
    }else if(i<s.hidden.length && s.id==='klondike') text(ctx,'K',cx,cy,w*.52,'#efffec55');
  });
  if(s.id==='spider'){
    for(let i=0;i<8;i++){
      well({x:x(i+2),y:top});
      const card=s.piles[DONE][i*13];
      if(card!=null) ctx.drawImage(sprite(card),x(i+2),top,w,h);
      else pip(ctx,i%s.size,x(i+2)+w/2,top+h/2,w*.65,'#eed8ff88');
    }
  }
}
