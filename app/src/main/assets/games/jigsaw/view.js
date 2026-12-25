import {translator} from '../../shared/locale.js';
import {resources,titles} from './locales.js';
import {layout,pictures,artwork,frame,tray,drawPiece} from './art.js';
import {edges,hint,place} from './model.js';

const t=translator(resources);

export function view({canvas,get,canInteract,change}){
  const ctx=canvas.getContext('2d');
  const images=new Map();
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const preview=get('jigsaw-preview');
  const bulb=get('hint');
  const rating=get('rating-task').querySelector('.task-title');
  let state,grid,art,image,cut,failed,width,height,scale;
  let page,selected,showPicture,marked,gesture,effect,request;

  function status(){
    if(failed) return 'Не вдалося відкрити картинку. Торкнися, щоб повторити.';
    if(!art) return 'Завантаження…';
    if(!state.tray.length || showPicture) return titles[state.picture];
    if(effect && !effect.ok) return 'Спробуй інше місце.';
    if(marked) return 'Торкнися підсвіченого місця.';
    return selected==null ? 'Торкнися деталі або перетягни її на поле.' : 'Торкнися місця для деталі.';
  }

  function sync(){
    const active=canInteract() && !!art;
    if(!active) gesture=null;
    preview.disabled=!active;
    preview.setAttribute('aria-pressed',String(showPicture));
    bulb.disabled=!active || !!state.record || marked;
    if(state.record) rating.textContent=t('Ліміт помилок');
    get('game-announcement').textContent=t(status());
    draw();
  }

  function load(){
    failed=false;
    const {url}=pictures[state.picture];
    if(!images.has(url)){
      const img=new Image();
      images.set(url,img);
      img.onload=()=>{
        if(img===image) resize();
      };
      img.onerror=()=>{
        images.delete(url);
        if(img!==image) return;
        failed=true;
        canvas.setAttribute('aria-busy','false');
        sync();
      };
      img.src=url;
    }
    image=images.get(url);
    canvas.setAttribute('aria-busy','true');
    resize();
  }

  function resize(){
    if(art && width===canvas.clientWidth && height===canvas.clientHeight && scale===Math.min(devicePixelRatio,2)) return;
    gesture=null;
    width=canvas.clientWidth;
    height=canvas.clientHeight;
    if(!width || !height) return;
    scale=Math.min(devicePixelRatio,2);
    canvas.width=Math.round(width*scale);
    canvas.height=Math.round(height*scale);
    ctx.setTransform(scale,0,0,scale,0,0);
    const first=selected==null ? page*(grid?.slots.length ?? 0) : state.tray.indexOf(selected);
    grid=layout(width,height,state.size);
    page=Math.max(0,Math.floor(first/grid.slots.length));
    if(image.naturalWidth){
      art=artwork(image,state,grid,cut,scale);
      canvas.setAttribute('aria-busy','false');
    }
    sync();
  }

  function highlight(id,color,fill){
    const {x,y}=grid.cells[id];
    ctx.save();
    ctx.translate(x,y);
    ctx.lineWidth=Math.min(4,grid.step*.07);
    ctx.lineJoin='round';
    ctx.fillStyle=fill;
    ctx.strokeStyle=color;
    ctx.fill(art.paths[id]);
    ctx.stroke(art.paths[id]);
    ctx.restore();
  }

  function schedule(){
    request??=requestAnimationFrame(draw);
  }

  function draw(now=performance.now()){
    cancelAnimationFrame(request);
    request=null;
    ctx.clearRect(0,0,width,height);
    if(!art){
      ctx.font='600 14px system-ui';
      ctx.textAlign='center';
      ctx.fillStyle='#fff8dc';
      ctx.fillText(t(status()),width/2,height/2,width-12);
      return;
    }
    const won=!state.tray.length;
    frame(ctx,grid,showPicture || won ? art.full : art.board);
    if(won) return;
    tray(ctx,grid,art,state.tray,page,selected,gesture?.moving);
    if(showPicture) return;
    if(marked) highlight(selected,'#f38416','#ffed4999');
    if(effect){
      const p=Math.max(0,Math.min(1,(now-effect.start)/380));
      ctx.globalAlpha=1-p;
      if(effect.ok) highlight(effect.id,'#fffdd0','#fff79894');
      else highlight(effect.id,'#b62531','#ff645892');
      ctx.globalAlpha=1;
      if(p<1 && canInteract() && !reduce.matches) schedule();
      else effect=null;
    }
    if(gesture?.moving){
      const {x,y}=gesture;
      const cell=target(x,y,true);
      if(cell!=null) highlight(cell,'#fffdd0','#fdfaed70');
      ctx.globalAlpha=.91;
      drawPiece(ctx,art,selected,x,y,grid.step);
      ctx.globalAlpha=1;
    }
  }

  // Check the actual contour including tabs. On a drag, also accept a
  // near miss around the target so small pieces can snap under a finger.
  function target(x,y,dragging){
    const {board,dim,step,cells}=grid;
    const dx=x-board.x,dy=y-board.y;
    if(dragging){
      const p=cells[selected];
      if(Math.hypot(p.x-x,p.y-y)<step*.64) return selected;
    }
    if(dx<0 || dy<0 || dx>=dim || dy>=dim) return null;
    const n=state.size;
    const index=Math.floor(dy/step)*n+Math.floor(dx/step);
    for(const i of [index,index-1,index+1,index-n,index+n]){
      if(!state.tray.includes(i)) continue;
      const p=cells[i];
      if(ctx.isPointInPath(art.paths[i],(x-p.x)*scale,(y-p.y)*scale)) return i;
    }
    return null;
  }

  function drop(cell){
    if(cell==null) return sync();
    const ok=place(state,selected,cell);
    if(ok){
      art.stamp(selected);
      page=Math.max(0,Math.min(page,Math.ceil(state.tray.length/grid.slots.length)-1));
      selected=null;
      marked=false;
    }
    effect=reduce.matches && ok ? null : {ok,id:cell,start:performance.now()};
    change(ok?'match':'arrowBump');
  }

  function cancel(){
    gesture=null;
    draw();
  }
  canvas.onpointerdown=event=>{
    if(!canInteract() || gesture || event.button!==0) return;
    if(failed) return load();
    if(!art) return;
    const rect=canvas.getBoundingClientRect();
    const x=event.clientX-rect.left,y=event.clientY-rect.top;
    const {arrows,slots,slotW,slotH}=grid;
    const pages=Math.ceil(state.tray.length/slots.length);
    const arrow=arrows.findIndex(p=>Math.abs(x-p.x)<22 && Math.abs(y-p.y)<25);
    effect=null;
    if(arrow>=0 && pages>1){
      page=(page+(arrow===1?1:-1)+pages)%pages;
      selected=null;
      marked=false;
      return sync();
    }
    const slot=slots.findIndex(p=>Math.abs(x-p.x)<slotW/2 && Math.abs(y-p.y)<slotH/2);
    const id=slot<0 ? null : state.tray[page*slots.length+slot];
    if(showPicture && id==null){
      showPicture=false;
      return sync();
    }
    if(id==null && selected==null) return;
    gesture={pointer:event.pointerId,rect,id,x,y,startX:x,startY:y,repeat:id===selected};
    canvas.setPointerCapture(event.pointerId);
    if(id!=null){
      showPicture=false;
      if(id!==selected) marked=false;
      selected=id;
      sync();
    }
  };
  canvas.onpointermove=event=>{
    if(gesture?.pointer!==event.pointerId || gesture.id==null) return;
    gesture.x=event.clientX-gesture.rect.left;
    gesture.y=event.clientY-gesture.rect.top;
    if(Math.hypot(gesture.x-gesture.startX,gesture.y-gesture.startY)>5) gesture.moving=true;
    if(gesture.moving) schedule();
  };
  canvas.onpointerup=event=>{
    if(gesture?.pointer!==event.pointerId) return;
    const {rect,id,startX,startY,repeat}=gesture;
    gesture=null;
    if(!canInteract()) return;
    const x=event.clientX-rect.left,y=event.clientY-rect.top;
    if(id!=null && Math.hypot(x-startX,y-startY)<7){
      if(repeat){
        selected=null;
        marked=false;
      }
      return sync();
    }
    drop(target(x,y,id!=null));
  };
  canvas.onpointercancel=canvas.onlostpointercapture=event=>{
    if(gesture?.pointer===event.pointerId) cancel();
  };
  preview.onclick=()=>{
    if(!canInteract() || !art) return;
    gesture=effect=null;
    showPicture=!showPicture;
    sync();
  };
  return {
    start(board){
      state=board;
      cut=edges(state.size,state.seed);
      art=gesture=effect=selected=null;
      page=0;
      showPicture=marked=false;
      load();
    },
    hint(){
      if(!art || marked) return false;
      selected??=state.tray[page*grid.slots.length];
      if(!hint(state,selected)) return false;
      gesture=effect=null;
      showPicture=false;
      marked=true;
      return true;
    },
    resize,sync,status,
    dispose(){
      cancelAnimationFrame(request);
      for(const img of images.values()) img.onload=img.onerror=null;
      images.clear();
    }
  };
}
