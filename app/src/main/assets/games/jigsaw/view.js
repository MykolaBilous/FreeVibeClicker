import {language,translator} from '../../shared/locale.js';
import {showDialog} from '../../shared/dialogs.js';
import {bindGestures} from '../../shared/gestures.js';
import {resources,titles} from './locales.js';
import {layout,pictures} from './art.js';
import {renderer} from './renderer.js';
import {cameraFor,dragPiece,square,drawZone} from './camera.js';
import {edges,hint,place,placedInZone,pool,rotate,setRotation,setZone,styleOf} from './model.js';

const t=translator(resources);
const plurals={uk:new Intl.PluralRules('uk'),en:new Intl.PluralRules('en')};
function zoneText(count,question=false){
  if(!count) return t('Пересунь рамку або потягни за кут');
  const form=plurals[language].select(count);
  const words=question
    ? {one:'Повернути в лоток {count} деталь?',few:'Повернути в лоток {count} деталі?',many:'Повернути в лоток {count} деталей?'}
    : {one:'У рамці вже {count} деталь',few:'У рамці вже {count} деталі',many:'У рамці вже {count} деталей'};
  return t(words[form] ?? words.many,{count});
}

export function view({canvas,get,canInteract,canReview,finishReview,change,sound,campaign}){
  const ctx=canvas.getContext('2d');
  const images=new Map();
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const styles=['painting','vector','original','glass'];
  const tools={};
  for(const key of ['difficulty','preview','rotate','zone','all','remaining','in','out','fit','finish',
    'play','resize','confirm','confirm-title','return','picker','note','measure','smaller','bigger','apply','cancel','styles',...styles]) tools[key]=get('jigsaw-'+key);
  const bulb=get('hint');
  get('level').after(tools.difficulty);
  const rotationText=tools.difficulty.querySelector('b');
  const menuText=document.createElement('span'),hintText=document.createElement('span');
  get('pause').append(menuText);
  bulb.append(hintText);
  get('replace-board').after(tools.confirm);
  const previewText=tools.preview.querySelector('span'),fitText=tools.fit.querySelector('span');
  const rating=get('rating-task').querySelector('.task-title');
  const announcement=get('game-announcement');
  // The zone editor and the preview controls take turns replacing the tray.
  const area=get('jigsaw-area');
  area.append(tools.picker,tools.styles);
  bulb.after(get('controls-help'));
  let state,grid,art,image,cut,failed,width,height,scale,rect,camera;
  let page,items,available,selected,showPicture,marked,gesture,effect,request,draft,placed;
  let lastSide,anchor,pending;

  function status(){
    if(failed) return 'Не вдалося відкрити картинку. Торкнися, щоб повторити.';
    if(!art) return 'Завантаження…';
    if(draft) return zoneText(placed);
    if(!state.tray.length || showPicture) return titles[state.picture];
    if(effect?.turn) return state.turns[effect.id] ? 'Поверни деталь' : 'Тепер постав деталь';
    if(effect && !effect.ok) return 'Спробуй інше місце.';
    if(marked) return 'Торкнися підсвіченого місця.';
    return selected==null ? 'Торкнися деталі або перетягни її на поле.' : 'Торкнися місця для деталі.';
  }

  function refreshPool(){
    items=pool(state);
    available=new Set(items);
    selected=null;
    marked=false;
    if(grid) page=Math.max(0,Math.min(page,Math.ceil(items.length/grid.slots.length)-1));
  }

  function sync(){
    const active=canInteract() && !!art;
    if(!active && gesture) gestures.clear();
    menuText.textContent=t('Меню');
    hintText.textContent=t('Підказка');
    tools.difficulty.disabled=!active || !!draft;
    tools.difficulty.setAttribute('aria-pressed',String(state.rotation));
    tools.difficulty.title=t(state.rotation?'Вирівняти деталі в лотку':'Увімкнути випадкові повороти деталей');
    rotationText.textContent=t(state.rotation?'Увімк.':'Вимк.');
    tools.rotate.title=state.rotation ? t('Повернути на 90°')+' (R)' : tools.difficulty.title;
    tools.play.hidden=!!draft || !state.tray.length;
    tools.finish.hidden=!!state.tray.length;
    tools.finish.disabled=!canReview();
    tools.resize.hidden=!draft;
    tools.preview.disabled=!active || !!draft;
    previewText.textContent=t(showPicture?'До гри':'Зразок');
    tools.preview.setAttribute('aria-pressed',String(showPicture));
    tools.styles.hidden=!showPicture;
    for(const name of styles){
      tools[name].disabled=!active;
      tools[name].setAttribute('aria-pressed',String(styleOf(state)===name));
    }
    tools.rotate.disabled=!active || !state.rotation || selected==null || showPicture || !!draft;
    tools.zone.disabled=!active;
    tools.zone.hidden=!!state.zone;
    tools.all.hidden=!state.zone;
    tools.all.disabled=!active;
    tools.remaining.textContent=String(items.length);
    tools.picker.hidden=!draft;
    bulb.disabled=!active || !!state.record || marked || !!draft;
    if(state.record) rating.textContent=t('Ліміт помилок');
    if(draft) updateEditor();
    announcement.textContent=t(status());
    draw();
  }

  function load(){
    failed=false;
    if(state.tray.length && styleOf(state)==='vector'){
      image=null;
      resize();
      return;
    }
    const {url}=pictures[state.picture];
    if(!images.has(url)){
      const img=new Image();
      images.set(url,img);
      img.onload=()=>{if(img===image) resize();};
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

  function rebuildArt(){
    art?.dispose();
    art=renderer(image,state,grid,cut,scale,styleOf(state));
  }

  function resize(){
    if(art && width===canvas.clientWidth && height===canvas.clientHeight && scale===Math.min(devicePixelRatio,2)) return;
    gestures.clear();
    rect=canvas.getBoundingClientRect();
    width=canvas.clientWidth;
    height=canvas.clientHeight;
    if(!width || !height) return;
    scale=Math.min(devicePixelRatio,2);
    canvas.width=Math.round(width*scale);
    canvas.height=Math.round(height*scale);
    ctx.setTransform(scale,0,0,scale,0,0);
    if(!state.tray.length){
      const dim=Math.max(1,Math.min(width,height)-26);
      grid={dim,step:dim/state.size,board:{x:(width-dim)/2,y:(height-dim)/2}};
      camera=cameraFor(grid,state.size,camera);
    }else layoutPuzzle();
    if(!image || image.naturalWidth){
      rebuildArt();
      canvas.setAttribute('aria-busy','false');
    }
    sync();
  }

  function layoutPuzzle(){
    const first=selected==null ? page*(grid?.slots.length ?? 0) : items.indexOf(selected);
    grid=layout(width,height,state.size);
    page=Math.max(0,Math.floor(first/grid.slots.length));
    const firstView=!camera;
    camera=cameraFor(grid,state.size,camera);
    if(firstView && state.zone) camera.zone(state.zone);
    const offset=grid.slots[0];
    for(const panel of [tools.picker,tools.styles]){
      panel.classList.toggle('side',grid.side);
      panel.style.inset=grid.side ? '0 0 0 '+(offset.x-grid.slotW/2)+'px' :
        (offset.y-grid.slotH/2)+'px 0 0';
    }
  }

  function schedule(){
    request??=requestAnimationFrame(draw);
  }

  function showCamera(){
    const {zoom,x,y}=camera;
    const caption=t(zoom===1 && state.zone ? 'До зони' : 'Усе поле');
    if(fitText.textContent!==caption) fitText.textContent=caption;
    if(canvas.dataset.zoom!==String(zoom)){
      canvas.dataset.zoom=zoom;
      tools.fit.title=Math.round(zoom*100)+'%';
    }
    if(canvas.dataset.panX!==String(x)) canvas.dataset.panX=x;
    if(canvas.dataset.panY!==String(y)) canvas.dataset.panY=y;
    const enabled=canZoom();
    tools.in.toggleAttribute('disabled',!enabled || zoom>=camera.max);
    tools.out.toggleAttribute('disabled',!enabled || zoom<=1);
    tools.fit.toggleAttribute('disabled',!enabled || (zoom<=1 && !state.zone));
  }

  function draw(now=performance.now()){
    cancelAnimationFrame(request);
    request=null;
    ctx.clearRect(0,0,width,height);
    showCamera();
    if(!art){
      ctx.font='600 14px system-ui';
      ctx.textAlign='center';
      ctx.fillStyle='#fff8dc';
      ctx.fillText(t(status()),width/2,height/2,width-12);
      return;
    }
    const won=!state.tray.length;
    art.drawBoard(ctx,camera,showPicture || won);
    if(won || showPicture) return;
    if(draft || state.zone){
      drawZone(ctx,grid,camera,draft ?? state.zone,!!draft,draft && placed ? available : null);
    }
    if(draft) return;
    art.drawTray(ctx,items,page,selected,gesture?.moving);
    if(marked) art.highlight(ctx,camera,selected,'#f38416','#ffed4999');
    if(effect?.turn){
      art.turnPrompt(ctx,camera,effect.id,t(status()));
    }else if(effect){
      const p=Math.max(0,Math.min(1,(now-effect.start)/380));
      ctx.globalAlpha=1-p;
      if(effect.ok) art.highlight(ctx,camera,effect.id,'#fffdd0','#fff79894');
      else art.highlight(ctx,camera,effect.id,'#b62531','#ff645892');
      ctx.globalAlpha=1;
      if(p<1 && canInteract() && !reduce.matches) schedule();
      else effect=null;
    }
    if(gesture?.moving){
      const {x,y,size,cell}=dragTarget(gesture);
      if(cell!=null) art.highlight(ctx,camera,cell,'#fffdd0','#fdfaed70');
      ctx.globalAlpha=.91;
      art.drawPiece(ctx,selected,x,y,size,gesture.touch);
      ctx.globalAlpha=1;
    }
  }

  function dragTarget(g){
    const piece=dragPiece(grid,camera,g);
    piece.cell=piece.onBoard ? target(piece.x,piece.y,true) : null;
    return piece;
  }

  // Project back into cell coordinates, then test just the target and its
  // four neighbors. The rotation in the tray never restricts placement.
  function target(x,y,dragging){
    if(!camera.inside(x,y)) return null;
    const p=camera.cell(x,y),n=state.size;
    if(dragging && Math.hypot(p.x-selected%n-.5,p.y-Math.floor(selected/n)-.5)<.64) return selected;
    const index=Math.floor(p.y)*n+Math.floor(p.x);
    for(const i of [index,index-1,index+1,index-n,index+n]){
      if(available.has(i) && art.contains(i,p.x-i%n-.5,p.y-Math.floor(i/n)-.5)) return i;
    }
    return null;
  }

  function drop(cell){
    if(cell==null) return sync();
    const zone=state.zone;
    const ok=place(state,selected,cell);
    if(!ok && selected===cell && state.turns[cell]){
      effect={turn:true,id:cell};
      return sync();
    }
    if(ok){
      if(!state.tray.length){
        refreshPool();
        area.classList.add('solved');
        art.dispose();
        art=camera=effect=null;
        load();
        change('match');
        return;
      }
      art.stamp(selected);
      if(zone && !state.zone){
        camera.fit();
        page=0;
      }
      refreshPool();
    }
    effect=reduce.matches && ok ? null : {ok,id:cell,start:performance.now()};
    change(ok?'match':'arrowBump');
  }

  function updateEditor(){
    placed=placedInZone(state,draft);
    const note=zoneText(placed);
    if(tools.note.textContent!==note) tools.note.textContent=note;
    tools.picker.classList.toggle('occupied',placed>0);
    if(placed) tools.apply.setAttribute('aria-haspopup','dialog');
    else tools.apply.removeAttribute('aria-haspopup');
    const measure=draft.size+'×'+draft.size;
    if(tools.measure.textContent!==measure) tools.measure.textContent=measure;
    tools.smaller.disabled=draft.size===2;
    tools.bigger.disabled=draft.size>=state.size-1;
    tools.apply.disabled=placed===null || !canInteract();
  }

  function positionSquare(x,y,side=draft.size){
    const next=square(state.size,side,x,y);
    if(draft && next.x===draft.x && next.y===draft.y && next.size===draft.size) return;
    draft=next;
    updateEditor();
    schedule();
  }

  function switchPool(zone,count=0){
    if(!canInteract() || !setZone(state,zone,count)) return;
    // Stamped pieces are cut out of the cached masks at both zoom levels.
    if(count) rebuildArt();
    gestures.clear();
    draft=effect=null;
    showPicture=false;
    if(zone) lastSide=zone.size;
    page=0;
    refreshPool();
    if(zone) camera.zone(zone);
    else camera.fit();
    change('place');
  }

  function turnPage(delta){
    const pages=Math.ceil(items.length/grid.slots.length);
    if(pages>1){
      page=(page+pages+delta)%pages;
      selected=null;
      marked=false;
      sound?.('turn');
    }
    sync();
  }

  const local=event=>({x:event.clientX-rect.left,y:event.clientY-rect.top});
  function begin(event){
    if(failed) return load();
    const {x,y}=local(event);
    effect=null;
    if(camera.inside(x,y)){
      gesture={board:true};
      if(draft){
        const p=camera.cell(x,y);
        anchor=null;
        // When the square is big enough to grab its corners, resize from
        // the opposite corner. A small square remains easy to move.
        const step=grid.step*camera.zoom;
        const right=p.x>=draft.x+draft.size/2,bottom=p.y>=draft.y+draft.size/2;
        const dx=p.x-draft.x-(right ? draft.size : 0),dy=p.y-draft.y-(bottom ? draft.size : 0);
        if(step*draft.size>=44 && Math.hypot(dx,dy)*step<=13){
          gesture.corner={right,bottom,x:draft.x+(right?0:draft.size),y:draft.y+(bottom?0:draft.size)};
        }
        if(p.x>=draft.x && p.x<draft.x+draft.size && p.y>=draft.y && p.y<draft.y+draft.size){
          gesture.dx=draft.x+draft.size/2-p.x;
          gesture.dy=draft.y+draft.size/2-p.y;
        }
      }
      return;
    }
    if(draft || showPicture || !state.tray.length) return;
    const {arrows,slots,slotW,slotH}=grid;
    const arrow=arrows.findIndex(p=>Math.abs(x-p.x)<22 && Math.abs(y-p.y)<25);
    if(arrow>=0 && items.length>slots.length){
      gesture={arrow};
      return;
    }
    const slot=slots.findIndex(p=>Math.abs(x-p.x)<slotW/2 && Math.abs(y-p.y)<slotH/2);
    if(slot<0) return;
    const id=items[page*slots.length+slot];
    if(id==null) return;
    gesture={id,x,y,startX:x,startY:y,repeat:id===selected,touch:event.pointerType==='touch'};
    if(id!==selected){
      marked=false;
      sound?.('pickup');
    }
    selected=id;
    sync();
  }

  function move(dx,dy,event){
    if(!gesture) return;
    const {x,y}=local(event);
    if(gesture.board){
      if(draft){
        const p=camera.cell(x,y);
        if(gesture.corner){
          const {x,y,right,bottom}=gesture.corner;
          const extent=Math.max(right?p.x-x:x-p.x,bottom?p.y-y:y-p.y);
          const side=Math.max(2,Math.min(state.size-1,Math.round(extent),right?state.size-x:x,bottom?state.size-y:y));
          positionSquare(x+(right?side:-side)/2,y+(bottom?side:-side)/2,side);
        }else positionSquare(p.x+(gesture.dx??0),p.y+(gesture.dy??0));
      }else camera.pan(dx,dy);
    }else if(gesture.id!=null){
      Object.assign(gesture,{moving:true,x,y});
    }
  }

  function finish(event,tap){
    if(!gesture) return;
    const g=gesture;
    gesture=null;
    const {x,y}=local(event);
    if(g.board){
      if(!tap) return draw();
      if(draft){
        const p=camera.cell(x,y);
        positionSquare(p.x,p.y);
      }else if(showPicture){
        showPicture=false;
        sync();
      }else if(selected!=null) drop(target(x,y,false));
    }else if(g.arrow!=null){
      if(tap) turnPage(g.arrow===1 ? 1 : -1);
    }else if(tap){
      if(g.repeat){
        selected=null;
        marked=false;
      }
      sync();
    }else {
      const along=grid.side ? y-g.startY : x-g.startX;
      const across=grid.side ? x-g.startX : y-g.startY;
      const {onBoard,cell}=dragTarget({x,y,touch:g.touch});
      if(!onBoard && Math.abs(along)>Math.max(40,Math.abs(across)*1.4)){
        return turnPage(along<0 ? 1 : -1);
      }
      drop(cell);
    }
  }

  const gestures=bindGestures(canvas,{
    canInteract:()=>(canInteract() || canReview()) && !tools.confirm.open && (!!art || failed),
    startDrag:begin,drag:move,drop:event=>finish(event,false),tap:event=>finish(event,true),
    cancel(){if(gesture){gesture=null;schedule();}},
    pan(dx,dy){camera.pan(dx,dy);},
    magnify(factor,clientX,clientY){
      const x=clientX-rect.left,y=clientY-rect.top;
      if(camera.inside(x,y)) camera.magnify(factor,x,y);
    },
    render:schedule
  });

  function button(name,action,allowed=()=>canInteract() && art){
    const node=tools[name];
    // WebView may suppress the first click after a pan or a pinch. Handle a
    // short touch on release, then ignore the compatibility click if it fires.
    let press;
    node.onpointerdown=e=>{if(e.button===0) press=e;};
    node.onpointercancel=()=>{press=null;};
    node.onpointerup=e=>{
      if(e.pointerType==='mouse' || press?.pointerId!==e.pointerId) return;
      const tap=Math.hypot(press.clientX-e.clientX,press.clientY-e.clientY)<15;
      press=null;
      if(tap) node.click();
    };
    node.onclick=e=>{
      const accept=!e.detail || press?.pointerType==='mouse';
      press=null;
      if(accept && allowed() && (!tools.confirm.open || name==='return')) action();
    };
  }
  button('preview',()=>{
    gestures.clear();
    effect=null;
    showPicture=!showPicture;
    sync();
  });
  for(const name of styles) button(name,()=>{
    if(!showPicture || name===styleOf(state)) return;
    gestures.clear();
    state.style=name;
    art.dispose();
    art=null;
    load();
    change('place');
  });
  button('difficulty',()=>{
    gestures.clear();
    if(!setRotation(state,!state.rotation)) return;
    campaign.rotation=state.rotation;
    effect=null;
    change('place');
  });
  button('rotate',()=>{
    if(rotate(state,selected)) change('place','turn');
  });
  function onKeyDown(e){
    // KeyR also covers the Ukrainian К on the same physical key.
    if(e.code!=='KeyR' && e.key!=='r' && e.key!=='R') return;
    if(e.defaultPrevented || e.repeat || e.isComposing || e.ctrlKey || e.altKey || e.metaKey) return;
    if(tools.rotate.disabled || !canInteract() || e.target.isContentEditable ||
        e.target.matches?.('input,textarea,select')) return;
    e.preventDefault();
    tools.rotate.click();
  }
  window.addEventListener('keydown',onKeyDown);
  button('zone',()=>{
    gestures.clear();
    effect=null;
    showPicture=false;
    const p=camera.cell(camera.center.x,camera.center.y);
    anchor=null;
    draft=square(state.size,lastSide,p.x,p.y);
    sync();
  });
  button('cancel',()=>{gestures.clear();draft=null;sync();});
  button('apply',()=>{
    if(!draft) return;
    if(!placed) return switchPool(draft);
    gestures.clear();
    pending={draft,placed};
    tools['confirm-title'].textContent=zoneText(placed,true);
    showDialog(tools.confirm);
  });
  // A backdrop click, Escape or Android Back only closes the dialog.
  // Accept just the frame and count that were actually shown.
  button('return',()=>{
    if(!tools.confirm.open || !pending) return;
    const snapshot=pending;
    tools.confirm.close();
    if(snapshot.draft===draft) switchPool(draft,snapshot.placed);
  });
  tools.confirm.onclose=()=>{if(!tools.confirm.open) pending=null;};
  button('all',()=>switchPool(null));
  for(const [name,delta] of [['smaller',-1],['bigger',1]]){
    button(name,()=>{
      anchor??={x:draft.x+draft.size/2,y:draft.y+draft.size/2};
      positionSquare(anchor.x,anchor.y,draft.size+delta);
    });
  }
  function zoomBy(factor){
    if(draft) camera.zone(draft,camera.zoom*factor);
    else camera.magnify(factor);
    draw();
  }
  const canZoom=()=>art && (canInteract() || canReview());
  button('in',()=>zoomBy(1.6),canZoom);
  button('out',()=>zoomBy(1/1.6),canZoom);
  button('fit',()=>{
    if(camera.zoom===1 && state.zone) camera.zone(state.zone);
    else camera.fit();
    draw();
  },canZoom);
  button('finish',finishReview,canReview);

  return {
    start(board){
      gestures.clear();
      art?.dispose();
      area.classList.remove('solved');
      grid=null;
      state=board;
      // Persist the player's preference between puzzles and leave manual
      // turns alone when resuming a board already in the same mode.
      setRotation(state,campaign.rotation);
      lastSide=state.zone?.size ?? Math.min(5,Math.max(2,Math.floor(state.size/2)));
      cut=edges(state.size,state.seed);
      camera=art=effect=draft=pending=null;
      page=0;
      showPicture=false;
      refreshPool();
      load();
    },
    hint(){
      if(!art || marked || draft) return false;
      selected??=items[page*grid.slots.length];
      if(!hint(state,selected)) return false;
      gestures.clear();
      effect=null;
      showPicture=false;
      marked=true;
      camera.reveal(selected);
      return true;
    },
    resize,sync,status,
    dispose(){
      window.removeEventListener('keydown',onKeyDown);
      gestures.dispose();
      cancelAnimationFrame(request);
      art?.dispose();
      for(const img of images.values()) img.onload=img.onerror=null;
      images.clear();
    }
  };
}
