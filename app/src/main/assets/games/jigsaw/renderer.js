import {pictures} from './art.js';

// Trace clockwise in cell units, centered on the destination square. The
// adjacent piece traces the same curve in reverse with the opposite sign.
const tab=.23;
function outline(edges){
  const path=new Path2D();
  const corners=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]];
  path.moveTo(-.5,-.5);
  edges.forEach((sign,i)=>{
    const [x,y]=corners[i], [a,b]=corners[(i+1)%4];
    const point=(u,v=0)=>[x+(a-x)*u+(b-y)*v*sign,y+(b-y)*u-(a-x)*v*sign];
    if(sign){
      path.lineTo(...point(.34));
      path.bezierCurveTo(...point(.52),...point(.29,tab),...point(.5,tab));
      path.bezierCurveTo(...point(.71,tab),...point(.48),...point(.66));
    }
    path.lineTo(...point(1));
  });
  path.closePath();
  return path;
}

function buffer(pixels){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=Math.ceil(pixels);
  return canvas.getContext('2d');
}

function box(ctx,x,y,w,h,r,fill,line){
  ctx.beginPath();
  if(ctx.roundRect) ctx.roundRect(x,y,w,h,r);
  else ctx.rect(x,y,w,h);
  ctx.fillStyle=fill;
  ctx.fill();
  if(line){
    ctx.lineWidth=1.5;
    ctx.strokeStyle=line;
    ctx.stroke();
  }
}

function frame(ctx,{board:{x,y},dim}){
  box(ctx,x-9,y-5,dim+18,dim+18,9,'#09272d88');
  box(ctx,x-9,y-9,dim+18,dim+18,9,'#d4944d','#75472a');
  box(ctx,x-8,y-9,dim+16,dim+16,8,'#ffe1a1','#fff2c2');
  box(ctx,x-3,y-3,dim+6,dim+6,3,'#884e27','#dda35e');
}

export function renderer(image,state,grid,edges,scale){
  const {dim,board,step,slots,slotW,slotH}=grid;
  const {size:n}=state;
  const {columns,col,row}=pictures[state.picture];
  const w=image.naturalWidth/columns,h=image.naturalHeight/2;
  const sx=col*w+4,sy=row*h+4,cw=(w-8)/n,ch=(h-8)/n;
  const loose=new Uint8Array(n*n);
  for(const id of state.tray) loose[id]=1;

  // Four sides with three possibilities each. Reuse these 81 shapes for
  // drawing, tapping the board and fitting rotated pieces into the tray.
  const shapes=[];
  function shape(id){
    const sides=edges[id];
    const [top,right,bottom,left]=sides;
    const key=40+top*27+right*9+bottom*3+left;
    if(!shapes[key]){
      const [t,r,b,l]=sides.map(sign=>sign>0 ? tab : 0);
      shapes[key]={path:outline(sides),dx:(l-r)/2,dy:(t-b)/2,w:1+l+r,h:1+t+b};
    }
    return shapes[key];
  }

  // Read the original painting for each cut, even if a cell on the board is
  // only a handful of screen pixels. The clip keeps the tabs inside the cut.
  function paintPiece(ctx,id){
    ctx.clip(shape(id).path);
    ctx.drawImage(image,sx+(id%n-.25)*cw,sy+(Math.floor(id/n)-.25)*ch,
      1.5*cw,1.5*ch,-.75,-.75,1.5,1.5);
  }

  // The overview always covers the whole picture. At higher zoom, rasterize
  // just the visible region plus a small margin so nearby pans reuse it.
  // Coordinates within both caches are measured in cells, never screen pixels.
  const overview=buffer(Math.min(1280,Math.max(w,h,18*n,dim*scale*1.6)));
  let detail,region;
  const stroke=unit=>Math.min(.07,2/unit,Math.max(1.15/unit,.018));
  function cell(ctx,id){
    ctx.save();
    ctx.translate(id%n+.5,Math.floor(id/n)+.5);
    if(loose[id]) ctx.strokeStyle='#6a4023a8';
    else {
      paintPiece(ctx,id);
      ctx.strokeStyle='#fffadaaa';
    }
    ctx.stroke(shape(id).path);
    ctx.restore();
  }
  function beginSurface(ctx,left,top,span){
    const unit=ctx.canvas.width/span;
    ctx.save();
    ctx.setTransform(unit,0,0,unit,-left*unit,-top*unit);
    ctx.lineWidth=stroke(dim/span);
  }
  function paint(ctx,left,top,span){
    beginSurface(ctx,left,top,span);
    ctx.fillStyle='#ffefd1';
    ctx.fillRect(0,0,n,n);
    ctx.globalAlpha=state.record ? .18 : .38;
    ctx.drawImage(image,sx,sy,w-8,h-8,0,0,n,n);
    ctx.globalAlpha=1;
    const x0=Math.max(0,Math.floor(left-tab)),x1=Math.min(n,Math.ceil(left+span+tab));
    const y0=Math.max(0,Math.floor(top-tab)),y1=Math.min(n,Math.ceil(top+span+tab));
    // Stamp after the dark seams so a resumed puzzle looks like a live one.
    for(let empty=1;empty>=0;empty--){
      for(let y=y0;y<y1;y++) for(let x=x0;x<x1;x++){
        const id=y*n+x;
        if(loose[id]===empty) cell(ctx,id);
      }
    }
    ctx.restore();
  }
  paint(overview,0,0,n);
  function stamp(id){
    loose[id]=0;
    beginSurface(overview,0,0,n);
    cell(overview,id);
    overview.restore();
    if(!region) return;
    const {x,y,span}=region;
    const col=id%n,row=Math.floor(id/n);
    if(col+1+tab<x || row+1+tab<y || col-tab>x+span || row-tab>y+span) return;
    beginSurface(detail,x,y,span);
    cell(detail,id);
    detail.restore();
  }

  function drawBoard(ctx,camera,preview){
    const {x,y}=board;
    const span=n/camera.zoom;
    const left=(x-camera.x)/(step*camera.zoom),top=(y-camera.y)/(step*camera.zoom);
    frame(ctx,grid);
    // Source rectangles restrict every blit to the fixed square inside the rim.
    if(preview){
      ctx.drawImage(image,sx+left*cw,sy+top*ch,span*cw,span*ch,x,y,dim,dim);
    }else if(camera.zoom<=2){
      const unit=overview.canvas.width/n;
      ctx.drawImage(overview.canvas,left*unit,top*unit,span*unit,span*unit,x,y,dim,dim);
    }else{
      detail??=buffer(Math.min(1440,dim*scale*1.25));
      // Allow rounding at the clamped right and bottom edges.
      const epsilon=1e-7;
      if(!region || region.span>span*1.5 || left+epsilon<region.x || top+epsilon<region.y ||
          left+span>region.x+region.span+epsilon || top+span>region.y+region.span+epsilon){
        const extent=span*1.25;
        const start=p=>Math.min(n-extent,Math.max(0,p-span*.125));
        region={x:start(left),y:start(top),span:extent};
        paint(detail,region.x,region.y,extent);
      }
      const unit=detail.canvas.width/region.span;
      ctx.drawImage(detail.canvas,(left-region.x)*unit,(top-region.y)*unit,span*unit,span*unit,x,y,dim,dim);
    }
  }

  function highlight(ctx,camera,id,color,fill){
    const unit=step*camera.zoom;
    const x=camera.x+(id%n+.5)*unit,y=camera.y+(Math.floor(id/n)+.5)*unit;
    const reach=.8*unit;
    if(x+reach<board.x || x-reach>board.x+dim || y+reach<board.y || y-reach>board.y+dim) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(board.x,board.y,dim,dim);
    ctx.clip();
    ctx.translate(x,y);
    ctx.scale(unit,unit);
    ctx.lineWidth=Math.min(4/unit,.07);
    ctx.lineJoin='round';
    ctx.fillStyle=fill;
    ctx.strokeStyle=color;
    const {path}=shape(id);
    ctx.fill(path);
    ctx.stroke(path);
    ctx.restore();
  }

  // Recycle one tray page of small cutouts and one larger drag sprite. A
  // full sweep of the 50×50 tray never allocates a bitmap for every piece.
  const sprites=new Map(),padding=1.65;
  const traySize=Math.max(1,Math.min(slotW,slotH)-14);
  let lifted,liftedId;
  function cut(tile,id){
    const unit=tile.canvas.width/padding;
    tile.clearRect(0,0,tile.canvas.width,tile.canvas.height);
    tile.save();
    tile.translate(tile.canvas.width/2,tile.canvas.height/2);
    tile.scale(unit,unit);
    tile.lineJoin='round';
    tile.lineWidth=.05;
    const {path}=shape(id);
    tile.translate(0,.035);
    tile.strokeStyle='#091e27a6';
    tile.stroke(path);
    tile.translate(0,-.035);
    tile.strokeStyle='#fff8dc';
    tile.stroke(path);
    paintPiece(tile,id);
    tile.restore();
  }
  function traySprite(id){
    let tile=sprites.get(id);
    if(tile) sprites.delete(id);
    else {
      if(sprites.size>=slots.length){
        const oldest=sprites.keys().next().value;
        tile=sprites.get(oldest);
        sprites.delete(oldest);
      }else tile=buffer(Math.min(384,traySize*padding*scale));
      cut(tile,id);
    }
    sprites.set(id,tile);
    return tile.canvas;
  }
  function drawSprite(ctx,sprite,id,x,y,size){
    const {dx,dy}=shape(id);
    const width=size*padding;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(state.turns[id]*Math.PI/2);
    ctx.drawImage(sprite,dx*size-width/2,dy*size-width/2,width,width);
    ctx.restore();
  }
  function drawPiece(ctx,id,x,y,size){
    lifted??=buffer(Math.min(768,Math.max(step,192)*padding*scale));
    if(id!==liftedId) cut(lifted,id);
    liftedId=id;
    drawSprite(ctx,lifted.canvas,id,x,y,size);
  }
  function drawTray(ctx,items,page,selected,dragging){
    slots.forEach(({x,y},i)=>{
      const id=items[page*slots.length+i];
      if(id===undefined) return;
      const active=id===selected;
      box(ctx,x-slotW/2+2,y-slotH/2+2,slotW-4,slotH-4,12,
        active?'#287e79':'#092c3f77',active?'#ffda73':'#bcfff427');
      if(dragging && active) return;
      const {w,h}=shape(id),sideways=state.turns[id]%2;
      const size=Math.min((slotW-14)/(sideways?h:w),(slotH-14)/(sideways?w:h));
      drawSprite(ctx,traySprite(id),id,x,y-1,size);
    });
    const pages=Math.ceil(items.length/slots.length);
    if(pages>1) navigation(ctx,grid,page,pages);
  }
  function dispose(){
    overview.canvas.width=0;
    if(detail) detail.canvas.width=0;
    if(lifted) lifted.canvas.width=0;
    for(const tile of sprites.values()) tile.canvas.width=0;
    sprites.clear();
    shapes.length=0;
  }
  return {drawBoard,drawTray,drawPiece,highlight,stamp,dispose,
    contains:(id,dx,dy)=>overview.isPointInPath(shape(id).path,dx,dy)};
}

function navigation(ctx,{arrows,side,slots,slotW,slotH},page,pages){
  arrows.forEach(({x,y},i)=>{
    ctx.save();
    ctx.translate(x,y);
    box(ctx,-17,-22,34,44,15,'#145058','#8ed6be');
    ctx.rotate((side?Math.PI/2:0)+(i?0:Math.PI));
    ctx.beginPath();
    ctx.moveTo(-3,-7);
    ctx.lineTo(4,0);
    ctx.lineTo(-3,7);
    ctx.strokeStyle='#fff4c5';
    ctx.lineWidth=3;
    ctx.lineCap=ctx.lineJoin='round';
    ctx.stroke();
    ctx.restore();
  });
  const end=slots.at(-1);
  const axis=side ? 'y' : 'x';
  const center=(arrows[0][axis]+arrows[1][axis])/2;
  ctx.save();
  const gap=pages>10?8:5;
  ctx.translate(side ? end.x+slotW/2+gap : center,side ? center : end.y+slotH/2+gap);
  if(side) ctx.rotate(Math.PI/2);
  if(pages>10){
    ctx.fillStyle='#ffedb6';
    ctx.textBaseline='middle';
    ctx.textAlign='center';
    ctx.font='bold 12px system-ui';
    ctx.fillText((page+1)+' / '+pages,0,0);
  }else for(let i=0;i<pages;i++){
    ctx.beginPath();
    ctx.arc((i-(pages-1)/2)*9,0,i===page?3:2,0,Math.PI*2);
    ctx.fillStyle=i===page?'#ffdd80':'#cefff780';
    ctx.fill();
  }
  ctx.restore();
}
