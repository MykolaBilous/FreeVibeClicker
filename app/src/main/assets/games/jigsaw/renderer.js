import {pictures} from './art.js';
import {glass} from './glass.js';
import {vector} from './vector.js';
import {painting} from './painting.js';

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

export function renderer(image,state,grid,edges,scale,style){
  const {dim,board,step,slots,slotW,slotH}=grid;
  const {size:n}=state;
  const {columns,col,row}=pictures[state.picture];
  const w=image ? image.naturalWidth/columns : 0,h=image ? image.naturalHeight/2 : 0;
  const sx=col*w+4,sy=row*h+4,cw=(w-8)/n,ch=(h-8)/n;
  function drawOriginal(ctx,camera){
    const {x,y}=board,unit=step*camera.zoom;
    frame(ctx,grid);
    ctx.drawImage(image,sx+(x-camera.x)/unit*cw,sy+(y-camera.y)/unit*ch,
      n/camera.zoom*cw,n/camera.zoom*ch,x,y,dim,dim);
  }
  // The finished picture only needs the atlas, even for a 2,500-piece board.
  if(!state.tray.length) return {drawBoard:drawOriginal,dispose(){}};
  const artwork=style==='vector' ? vector(state.picture,n) :
    style==='painting' ? painting(image,sx,sy,w-8,h-8,n) :
    style==='glass' ? glass(image,state.picture,n) : null;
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

  // The painting stays intact under a removable layer of tint and seams.
  // Raster pictures can be sampled straight from the original atlas.
  function surface(pixels){
    return {base:artwork ? buffer(pixels) : null,mask:buffer(pixels)};
  }
  // Keep enough samples across the visible crop even on wide screens.
  const vectorArt=style==='vector';
  const overview=surface(Math.min(vectorArt?1760:1280,Math.max(w,h,18*n,dim*scale*1.6)));
  const overviewZoom=artwork ? Math.max(1.25,overview.mask.canvas.width/(dim*scale)) : 2;
  let detail;
  const stroke=unit=>Math.min(.07,2/unit,Math.max(1.15/unit,.018));
  function cell(ctx,id){
    ctx.save();
    ctx.translate(id%n+.5,Math.floor(id/n)+.5);
    const {path}=shape(id);
    if(loose[id]) ctx.strokeStyle='#6a4023a8';
    else {
      ctx.globalCompositeOperation='destination-out';
      ctx.fill(path);
      ctx.globalCompositeOperation='source-over';
      ctx.clip(path);
      ctx.strokeStyle='#fffadaaa';
    }
    ctx.stroke(path);
    ctx.restore();
  }
  function beginSurface(ctx,{left,top,span}){
    const unit=ctx.canvas.width/span;
    ctx.save();
    ctx.setTransform(unit,0,0,unit,-left*unit,-top*unit);
    ctx.lineWidth=stroke(dim/span);
  }
  function paint(layer,left,top,span){
    Object.assign(layer,{left,top,span});
    const {base,mask}=layer;
    const pixels=mask.canvas.width;
    if(base){
      base.clearRect(0,0,pixels,pixels);
      beginSurface(base,layer);
      artwork.draw(base,left,top,span);
      base.restore();
    }
    mask.clearRect(0,0,pixels,pixels);
    mask.save();
    mask.fillStyle='#ffefd1';
    mask.globalAlpha=state.record ? .82 : artwork ? .5 : .62;
    mask.fillRect(0,0,pixels,pixels);
    mask.restore();
    beginSurface(mask,layer);
    const x0=Math.max(0,Math.floor(left-tab)),x1=Math.min(n,Math.ceil(left+span+tab));
    const y0=Math.max(0,Math.floor(top-tab)),y1=Math.min(n,Math.ceil(top+span+tab));
    // Stamp after the dark seams so a resumed puzzle looks like a live one.
    for(let empty=1;empty>=0;empty--){
      for(let y=y0;y<y1;y++) for(let x=x0;x<x1;x++){
        const id=y*n+x;
        if(loose[id]===empty) cell(mask,id);
      }
    }
    mask.restore();
  }
  paint(overview,0,0,n);
  function stamp(id){
    loose[id]=0;
    const col=id%n,row=Math.floor(id/n);
    for(const layer of [overview,detail]){
      if(!layer) continue;
      const {left,top,span,mask}=layer;
      if(col+1+tab<left || row+1+tab<top || col-tab>left+span || row-tab>top+span) continue;
      beginSurface(mask,layer);
      cell(mask,id);
      mask.restore();
    }
  }

  function drawBoard(ctx,camera,preview){
    const {x,y}=board;
    const span=n/camera.zoom;
    const left=(x-camera.x)/(step*camera.zoom),top=(y-camera.y)/(step*camera.zoom);
    if(!artwork){
      drawOriginal(ctx,camera);
      if(preview) return;
    }else frame(ctx,grid);
    // Rasterize a small margin around the viewport to reuse the same
    // painting during pans, pinch gestures, drags and preview toggles.
    let layer=overview;
    if(camera.zoom>overviewZoom){
      detail??=surface(vectorArt ? Math.min(1920,dim*scale*1.5) : Math.min(1440,dim*scale*1.25));
      layer=detail;
      // Allow rounding at the clamped right and bottom edges.
      const epsilon=1e-7;
      if(!detail.span || detail.span>span*1.5 || left+epsilon<detail.left || top+epsilon<detail.top ||
          left+span>detail.left+detail.span+epsilon || top+span>detail.top+detail.span+epsilon){
        const extent=span*1.25;
        const start=p=>Math.min(n-extent,Math.max(0,p-span*.125));
        paint(detail,start(left),start(top),extent);
      }
    }
    const unit=layer.mask.canvas.width/layer.span;
    const u=(left-layer.left)*unit,v=(top-layer.top)*unit,len=span*unit;
    if(layer.base) ctx.drawImage(layer.base.canvas,u,v,len,len,x,y,dim,dim);
    if(!preview) ctx.drawImage(layer.mask.canvas,u,v,len,len,x,y,dim,dim);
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

  function turnPrompt(ctx,camera,id,message){
    const upright=!state.turns[id];
    const color=upright ? '#a4ffce' : '#ffe099';
    highlight(ctx,camera,id,color,upright?'#45ca8644':'#f3841644');
    // Keep the instruction on the opposite side of the board from the target.
    const x=board.x+dim/2;
    const below=camera.y+(Math.floor(id/n)+.5)*step*camera.zoom<board.y+dim/2;
    const y=board.y+(below ? dim-26 : 26);
    ctx.save();
    ctx.font='bold 14px system-ui';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    const width=Math.min(dim-8,ctx.measureText(message).width+32);
    box(ctx,x-width/2,y-17,width,34,15,'#09323e',color);
    ctx.fillStyle=color;
    ctx.fillText(message,x,y,width-12);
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
    tile.clip(path);
    if(artwork){
      // Keep one cell at exactly tile.width / padding pixels, including
      // edge pieces whose padded bounds extend outside the artwork.
      const x=id%n+.5,y=Math.floor(id/n)+.5;
      tile.translate(-x,-y);
      artwork.draw(tile,x-padding/2,y-padding/2,padding);
    }else{
      tile.drawImage(image,sx+(id%n-.25)*cw,sy+(Math.floor(id/n)-.25)*ch,
        1.5*cw,1.5*ch,-.75,-.75,1.5,1.5);
    }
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
  function drawSprite(ctx,sprite,id,x,y,size,alignCell=false){
    const width=size*padding;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(state.turns[id]*Math.PI/2);
    // A lifted touch piece lines up with the cell even with a tab on just
    // one side. Tray sprites are centred by their full outline instead.
    if(!alignCell){
      const {dx,dy}=shape(id);
      ctx.translate(dx*size,dy*size);
    }
    ctx.drawImage(sprite,-width/2,-width/2,width,width);
    ctx.restore();
  }
  function drawPiece(ctx,id,x,y,size,alignCell){
    // A piece first lifted at fit-to-screen may be picked up again at 20×.
    const pixels=Math.min(768,Math.ceil(Math.max(192,size)*padding*scale));
    if(!lifted || lifted.canvas.width<pixels){
      if(lifted) lifted.canvas.width=0;
      lifted=buffer(pixels);
      liftedId=null;
    }
    if(id!==liftedId) cut(lifted,id);
    liftedId=id;
    drawSprite(ctx,lifted.canvas,id,x,y,size,alignCell);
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
    artwork?.dispose();
    for(const layer of [overview,detail]){
      if(!layer) continue;
      layer.mask.canvas.width=0;
      if(layer.base) layer.base.canvas.width=0;
    }
    if(lifted) lifted.canvas.width=0;
    for(const tile of sprites.values()) tile.canvas.width=0;
    sprites.clear();
    shapes.length=0;
  }
  return {drawBoard,drawTray,drawPiece,highlight,turnPrompt,stamp,dispose,
    contains:(id,dx,dy)=>overview.mask.isPointInPath(shape(id).path,dx,dy)};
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
  // The layout leaves at least 20 CSS pixels beyond the tray in both orientations.
  ctx.translate(side ? end.x+slotW/2+10 : center,side ? center : end.y+slotH/2+10);
  if(side) ctx.rotate(Math.PI/2);
  const dot=6,marker=16,gap=8,padding=7;
  const width=pages>10 ? (pages>99?80:64) : (pages-1)*(dot+gap)+marker+2*padding;
  box(ctx,-width/2,-8,width,16,8,'#092e3e','#78c5b677');
  if(pages>10){
    ctx.fillStyle='#ffe193';
    ctx.textBaseline='middle';
    ctx.textAlign='center';
    ctx.font='bold 13px system-ui';
    ctx.fillText((page+1)+' / '+pages,0,0);
  }else{
    let x=-width/2+padding;
    for(let i=0;i<pages;i++){
      if(i===page) box(ctx,x,-4,marker,8,4,'#ffda70');
      else box(ctx,x,-dot/2,dot,dot,dot/2,'#a1d7cd');
      x+=(i===page?marker:dot)+gap;
    }
  }
  ctx.restore();
}
