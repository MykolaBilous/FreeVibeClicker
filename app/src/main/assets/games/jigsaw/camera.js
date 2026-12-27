const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

// The tray sits below the picture or to its right. Lift away from it, then
// ease the piece towards the frame so the finger can stay on the screen.
export function dragPiece({board,dim,step,side,trayStart},camera,{x,y,touch}){
  const unit=step*camera.zoom;
  const size=Math.max(34,touch ? Math.min(unit,dim*.4) : unit);
  if(!touch) return {x,y,size,onBoard:camera.inside(x,y)};

  const lift=size*.73+28; // half a cell, its tab and fingertip clearance
  const half=Math.min(unit,size)/2;
  const band=Math.min(104,dim/5);
  function near(distance){
    const t=clamp(1-distance/band,0,1);
    return t*t*(3-2*t);
  }
  function project(p,start,image,lifted){
    const end=start+dim;
    // Align to outer cell centres, but keep partly visible cells reachable
    // when zoomed and panned. The frame's far boundary is exclusive.
    const first=Math.max(start+.5,image+half);
    const last=Math.min(end-.5,image+dim*camera.zoom-half);
    if(lifted && p>end) return Math.max(last,p-lift);
    const offset=lifted
      ? -lift+(lift-(end-last))*near(end-p)
      : Math.min(28,band/3)*(near(end-p)-near(p-start));
    return clamp(p+offset,first,last);
  }
  // The gap before the tray gives the finger extra room at the last row.
  // A swipe in the tray must never place a piece, even if it overlaps the board.
  const onBoard=x>=board.x && x<(side?trayStart:board.x+dim) &&
    y>=board.y && y<(side?board.y+dim:trayStart);
  return {x:project(x,board.x,camera.x,side),y:project(y,board.y,camera.y,!side),size,onBoard};
}

// Only the image moves. The frame and the tray always use canvas CSS pixels.
export function cameraFor(grid,size,previous){
  const {board,dim}=grid;
  const max=Math.max(4,size/2.5);
  const center={x:board.x+dim/2,y:board.y+dim/2};
  const view={zoom:1,x:board.x,y:board.y,max,center};
  function move(x,y,zoom){
    const overflow=dim*(zoom-1);
    view.zoom=zoom;
    view.x=clamp(x,board.x-overflow,board.x);
    view.y=clamp(y,board.y-overflow,board.y);
  }
  function focus(x,y,value){
    const zoom=clamp(value,1,max);
    move(center.x-x*zoom*grid.step,center.y-y*zoom*grid.step,zoom);
  }
  function cell(x,y){
    const step=grid.step*view.zoom;
    return {x:(x-view.x)/step,y:(y-view.y)/step};
  }
  if(previous){
    const p=previous.cell(previous.center.x,previous.center.y);
    focus(p.x,p.y,previous.zoom);
  }
  return Object.assign(view,{
    cell,
    inside:(x,y)=>x>=board.x && x<board.x+dim && y>=board.y && y<board.y+dim,
    pan:(dx,dy)=>move(view.x+dx,view.y+dy,view.zoom),
    magnify(factor,x=center.x,y=center.y){
      const zoom=clamp(view.zoom*factor,1,max);
      move(x-(x-view.x)*zoom/view.zoom,y-(y-view.y)*zoom/view.zoom,zoom);
    },
    fit:()=>move(board.x,board.y,1),
    zone:(z,zoom=size/(z.size+.75))=>focus(z.x+z.size/2,z.y+z.size/2,zoom),
    reveal(id){
      const x=id%size+.5,y=Math.floor(id/size)+.5;
      const step=grid.step*view.zoom;
      const dx=Math.abs(view.x+x*step-center.x),dy=Math.abs(view.y+y*step-center.y);
      if(step<32 || Math.max(dx,dy)+step*.65>dim/2) focus(x,y,Math.max(view.zoom,44/grid.step));
    }
  });
}

export function square(n,side,x,y){
  const size=clamp(side,2,n-1);
  return {size,x:clamp(Math.round(x-size/2),0,n-size),y:clamp(Math.round(y-size/2),0,n-size)};
}

// Dim everything outside the square. Clip during panning so even a large
// offscreen selection can never cover the tray or the HUD.
export function drawZone(ctx,grid,camera,zone,editing,loose){
  const {board,dim}=grid;
  const step=grid.step*camera.zoom;
  const x=camera.x+zone.x*step, y=camera.y+zone.y*step, w=zone.size*step;
  ctx.save();
  ctx.beginPath();
  ctx.rect(board.x,board.y,dim,dim);
  ctx.clip();
  ctx.beginPath();
  ctx.rect(board.x,board.y,dim,dim);
  ctx.rect(x,y,w,w);
  ctx.fillStyle=editing ? '#0624359c' : '#082c4078';
  ctx.fill('evenodd');
  if(loose){
    // Mark only the pieces that will be lifted. At overview scale a small
    // solid square reads better than a pile of overlapping minus signs.
    const n=Math.round(dim/grid.step);
    const x0=Math.max(0,Math.floor((board.x-x)/step)),y0=Math.max(0,Math.floor((board.y-y)/step));
    const x1=Math.min(zone.size,Math.ceil((board.x+dim-x)/step));
    const y1=Math.min(zone.size,Math.ceil((board.y+dim-y)/step));
    const r=Math.min(11,step*.31);
    ctx.fillStyle='#b83616';
    const badges=new Path2D(),marks=new Path2D();
    for(let j=y0;j<y1;j++) for(let i=x0;i<x1;i++){
      if(loose.has((zone.y+j)*n+zone.x+i)) continue;
      const cx=x+(i+.5)*step,cy=y+(j+.5)*step;
      if(r<5) ctx.fillRect(cx-r,cy-r,2*r,2*r);
      else{
        badges.moveTo(cx+r,cy);
        badges.arc(cx,cy,r,0,Math.PI*2);
        marks.rect(cx-r*.58,cy-1,r*1.16,2);
      }
    }
    if(r>=5){
      ctx.fill(badges);
      ctx.strokeStyle=ctx.fillStyle='#fff7df';
      ctx.lineWidth=1.5;
      ctx.stroke(badges);
      ctx.fill(marks);
    }
  }
  ctx.strokeStyle='#102936b8';
  ctx.lineWidth=5;
  ctx.strokeRect(x,y,w,w);
  ctx.strokeStyle=editing ? loose ? '#ff914f' : '#70ffae' : '#ffe080';
  ctx.lineWidth=2.5;
  ctx.strokeRect(x,y,w,w);
  if(editing){
    ctx.fillStyle=ctx.strokeStyle;
    for(const a of [x,x+w]) for(const b of [y,y+w]) ctx.fillRect(a-3.5,b-3.5,7,7);
  }
  ctx.restore();
}
