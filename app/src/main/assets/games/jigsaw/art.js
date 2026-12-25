// Each painting fills a square in one of three local atlases.
const sheet=(name,columns)=>Array.from({length:columns*2},(_,i)=>({
  url:'games/jigsaw/'+name+'.webp',columns,col:i%columns,row:Math.floor(i/columns)
}));
export const pictures=[...sheet('woodland',2),...sheet('voyage',2),...sheet('wonders',3)];

// The tray follows the long axis of the available area. Rotate the layout
// in landscape, keeping the artwork and individual pieces upright.
export function layout(width,height,size){
  const side=width>height;
  const length=Math.max(height,width), breadth=Math.min(height,width);
  const span=Math.min(breadth-12,720);
  const columns=Math.max(3,Math.min(6,Math.floor((span-84)/(size>=5 ? 70 : 88))));
  const across=(span-84)/columns;
  const rows=length<455 ? 1 : 2;
  const space=Math.min(rows*across,Math.max(rows*62,(length-44)*.32));
  const dim=Math.max(1,Math.floor(Math.min(span-14,length-space-44)));
  const depth=Math.min(rows*116,length-dim-44), along=depth/rows;
  const start=(length-dim-depth-16)/2, offset=(breadth-dim)/2;
  const pos=(u,v)=>side ? {x:v,y:u} : {x:u,y:v};
  const board=pos(offset,start), step=dim/size;
  const cells=Array.from({length:size*size},(_,id)=>({
    x:board.x+(id%size+.5)*step, y:board.y+(Math.floor(id/size)+.5)*step
  }));
  const edge=(breadth-span)/2, top=start+dim+20;
  const slots=Array.from({length:rows*columns},(_,i)=>
    pos(edge+42+(i%columns+.5)*across,top+(Math.floor(i/columns)+.5)*along));
  const arrows=[edge+21,breadth-edge-21].map(u=>pos(u,top+depth/2));
  return {side,board,dim,step,cells,slots,arrows,slotW:side?along:across,slotH:side?across:along};
}

// Trace clockwise. The same symmetric curve, traced in reverse with the
// opposite sign, is the adjacent piece's socket. Coordinates are in cells.
function outline(edges,step){
  const path=new Path2D();
  const corners=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]];
  path.moveTo(-step/2,-step/2);
  edges.forEach((sign,i)=>{
    const [x,y]=corners[i], [a,b]=corners[(i+1)%4];
    const point=(u,v=0)=>[(x+(a-x)*u+(b-y)*v*sign)*step,(y+(b-y)*u-(a-x)*v*sign)*step];
    if(sign){
      path.lineTo(...point(.34));
      path.bezierCurveTo(...point(.52),...point(.29,.23),...point(.5,.23));
      path.bezierCurveTo(...point(.71,.23),...point(.48),...point(.66));
    }
    path.lineTo(...point(1));
  });
  path.closePath();
  return path;
}

function buffer(size,scale){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=Math.ceil(size*scale);
  const ctx=canvas.getContext('2d');
  ctx.scale(canvas.width/size,canvas.width/size);
  return ctx;
}

// Cache both the board and the loose cutouts. Dragging only needs to blit
// the assembled surface and the currently visible tray, even on an 8×8 cut.
export function artwork(image,state,grid,edges,scale){
  const {dim,step}=grid;
  const {columns,col,row}=pictures[state.picture];
  const w=image.naturalWidth/columns,h=image.naturalHeight/2;
  const full=buffer(dim,scale), board=buffer(dim,scale);
  full.drawImage(image,col*w+4,row*h+4,w-8,h-8,0,0,dim,dim);
  const paths=edges.map(e=>outline(e,step));
  const sprites=[];
  const slots=edges.map(sides=>{
    // Center the visible silhouette, including asymmetric corner and edge tabs.
    const [top,right,bottom,left]=sides.map(e=>e>0 ? .23 : 0);
    const size=Math.min((grid.slotW-14)/(1+left+right),(grid.slotH-14)/(1+top+bottom));
    return {size,dx:(left-right)*size/2,dy:(top-bottom)*size/2-1};
  });
  const x=id=>(id%state.size+.5)*step, y=id=>(Math.floor(id/state.size)+.5)*step;
  const stroke=Math.min(2,Math.max(1.15,step*.018));
  function stamp(id){
    board.save();
    board.translate(x(id),y(id));
    board.clip(paths[id]);
    board.drawImage(full.canvas,-x(id),-y(id),dim,dim);
    board.strokeStyle='#fffadaaa';
    board.lineWidth=stroke;
    board.stroke(paths[id]);
    board.restore();
  }
  board.fillStyle='#ffefd1';
  board.fillRect(0,0,dim,dim);
  board.globalAlpha=state.record ? .18 : .38;
  board.drawImage(full.canvas,0,0,dim,dim);
  board.globalAlpha=1;
  paths.forEach((path,id)=>{
    board.save();
    board.translate(x(id),y(id));
    board.lineWidth=stroke;
    board.strokeStyle='#6a4023a8';
    board.stroke(path);
    board.restore();
  });
  for(let id=0;id<paths.length;id++) if(!state.tray.includes(id)) stamp(id);
  function sprite(id){
    if(sprites[id]) return sprites[id];
    const tile=buffer(step*1.65,scale*Math.max(1,slots[id].size/step));
    tile.translate(step*.825,step*.825);
    tile.lineJoin='round';
    tile.lineWidth=step*.05;
    tile.translate(0,step*.035);
    tile.strokeStyle='#091e27a6';
    tile.stroke(paths[id]);
    tile.translate(0,-step*.035);
    tile.strokeStyle='#fff8dc';
    tile.stroke(paths[id]);
    tile.clip(paths[id]);
    tile.drawImage(full.canvas,-x(id),-y(id),dim,dim);
    return sprites[id]=tile.canvas;
  }
  return {paths,slots,stamp,sprite,board:board.canvas,full:full.canvas};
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

export function frame(ctx,{board:{x,y},dim},picture){
  box(ctx,x-9,y-5,dim+18,dim+18,9,'#09272d88');
  box(ctx,x-9,y-9,dim+18,dim+18,9,'#d4944d','#75472a');
  box(ctx,x-8,y-9,dim+16,dim+16,8,'#ffe1a1','#fff2c2');
  box(ctx,x-3,y-3,dim+6,dim+6,3,'#884e27','#dda35e');
  ctx.drawImage(picture,x,y,dim,dim);
}

export function drawPiece(ctx,art,id,x,y,size){
  const width=size*1.65;
  ctx.drawImage(art.sprite(id),x-width/2,y-width/2,width,width);
}

export function tray(ctx,grid,art,items,page,selected,dragging){
  const {slots,slotW,slotH,arrows,side}=grid;
  const pages=Math.ceil(items.length/slots.length);
  slots.forEach(({x,y},i)=>{
    const id=items[page*slots.length+i];
    if(id===undefined) return;
    const active=id===selected;
    box(ctx,x-slotW/2+2,y-slotH/2+2,slotW-4,slotH-4,12,
      active?'#287e79':'#092c3f77',active?'#ffda73':'#bcfff427');
    if(dragging && active) return;
    const {dx,dy,size}=art.slots[id];
    drawPiece(ctx,art,id,x+dx,y+dy,size);
  });
  if(pages<2) return;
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
  for(let i=0;i<pages;i++){
    const p=center+(i-(pages-1)/2)*9;
    const x=side ? end.x+slotW/2+5 : p;
    const y=side ? p : end.y+slotH/2+5;
    ctx.beginPath();
    ctx.arc(x,y,i===page?3:2,0,Math.PI*2);
    ctx.fillStyle=i===page?'#ffdd80':'#cefff780';
    ctx.fill();
  }
}
