import {fit} from '../../shared/canvas-session.js';
import {bindGestures} from '../../shared/gestures.js';
import {language,translator} from '../../shared/locale.js';
import {label,resources} from './catalog.js';
import {patterns} from './patterns.js';
import {destinations,group,hint,play,undo} from './model.js';
import {artwork,box,circle,hand,layout,pigment,sparkle,stamp,trayFrame} from './art.js';

const pick=label('Вибери групу камінців','Pick a group of gems');
const red=label('Торкнися червоної групи','Tap the red group');
const orange=label('Візьми помаранчеві камінці','Pick up the orange gems');
const take=label('Візьми камінці з лотка','Pick up gems from the tray');
const park=label('Торкнися лотка','Tap the tray');
const open=label('Перенеси групу в лоток.','Move the group to the tray.');
const uncover=label('Так відкриються кольорові гнізда.','This uncovers colored sockets.');
const find=label('Знайди камінці такого ж кольору','Find gems of the same color');
const pair=label('Постав їх у гнізда того ж кольору.','Fill the matching sockets.');
const fill=label('Торкнися підсвічених гнізд','Tap the highlighted sockets');
const place=label('Група переміститься разом.','The group will move together.');
const noRoom=label('Лоток повний. Заповни гнізда.','Tray full. Fill a socket first.');
const noMatch=label('Спочатку відкрий гнізда цього кольору.','Uncover matching sockets first.');
const wrong=label('Потрібні гнізда того ж кольору.','Choose sockets of the same color.');
const fixed=label('Ці камінці вже на місці.','These gems are already in place.');
const loose=label('Вибери групу з білим краєм.','Choose a group with a white rim.');
const offscreen=label('Посунь малюнок або зменш масштаб.','Pan the picture or zoom out.');
const sample=label('Зразок · {name}','Preview · {name}');
const close=label('Торкнися поля, щоб повернутися.','Tap the picture to return.');
const done=label('Усі самоцвіти на місці!','All jewels in place!');
const t=translator(resources);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const mix=(x,y,k)=>x+(y-x)*k;

export function view({canvas,get,change,canInteract,canReview,finishReview,sound}){
  const back=get('mosaic-undo'),eye=get('mosaic-preview'),reset=get('mosaic-fit'),zoomIn=get('mosaic-zoom');
  const area=get('mosaic-area'),finish=get('mosaic-finish'),zoomOut=get('mosaic-out');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const still=document.createElement('canvas'),layer=still.getContext('2d');
  let s,screen,width,height,map,rect,slots,art;
  let zoom=1,dx=0,dy=0,preview=false,from,target,note,dragging,pressed,flight,frame;
  let selected=new Set(),options=new Set();
  let plan,finger;

  function prompt(){
    const name=patterns[s.pattern][language];
    if(preview) return {title:t(sample,{name}),detail:t(close)};
    if(!plan) return {title:t(done),detail:name};
    const tutorial=s.level===1,choosing=from==null;
    const source=from ?? plan[0];
    const color=s.cells[source];
    const destination=choosing || selected.has(plan[0]) ? plan[1] : options.values().next().value;
    const parking=destination>=s.target.length;
    const guide=target ?? (tutorial ? (choosing ? source : destination) : null);
    let title=parking ? park : fill;
    let detail=parking ? uncover : place;
    if(choosing){
      title=parking ? pick : find;
      detail=parking ? open : pair;
      if(source>=s.target.length) title=take;
      else if(tutorial) title=color==='R' ? red : orange;
    }
    if(note) detail=note;
    if(zoom>1 && ((guide!=null && !visible(guide)) ||
        (!choosing && !parking && ![...options].some(i=>i<s.target.length && visible(i))))) detail=offscreen;
    return {title:t(title),detail:t(detail),guide,color,parking};
  }

  function status(){
    const {title,detail}=prompt();
    return plan ? title+' · '+detail : detail;
  }

  function home(){
    zoom=1;
    dx=dy=0;
  }

  // Cache screen positions after camera changes. Tray slots never zoom or pan.
  function camera(){
    const {board,clip}=map;
    const limitX=Math.max(0,(board.w*zoom-clip.w)/2+14);
    const limitY=Math.max(0,(board.h*zoom-clip.h)/2+14);
    dx=clamp(dx,-limitX,limitX);
    dy=clamp(dy,-limitY,limitY);
    slots=map.slots.map((p,i)=>i>=s.target.length ? p : {
      x:board.x+dx+(p.x-board.x)*zoom,y:board.y+dy+(p.y-board.y)*zoom,w:p.w*zoom
    });
    zoomButtons();
  }

  function zoomButtons(){
    const solved=!plan && !flight;
    const active=solved ? canReview() : canInteract();
    zoomOut.hidden=!solved;
    reset.hidden=!solved && zoom===1;
    zoomIn.hidden=!solved && zoom>1;
    zoomOut.disabled=reset.disabled=!active || zoom===1;
    zoomIn.disabled=!active || zoom>=3.5;
  }

  function pan(mx,my){
    if(zoom===1) return;
    dx+=mx;
    dy+=my;
    camera();
    paint();
  }

  function magnify(factor,x,y){
    const {board}=map;
    const next=clamp(zoom*factor,1,3.5);
    dx+=(x-rect.left-board.x-dx)*(1-next/zoom);
    dy+=(y-rect.top-board.y-dy)*(1-next/zoom);
    zoom=next;
    if(zoom===1) home();
    camera();
    paint();
  }

  function resize(){
    controls.clear();
    width=canvas.clientWidth;
    height=canvas.clientHeight;
    if(!width || !height) return;
    screen=fit(canvas,width,height);
    rect=canvas.getBoundingClientRect();
    still.width=canvas.width;
    still.height=canvas.height;
    layer.setTransform(screen.ctx.getTransform());
    if(!plan && !flight){
      const side=Math.min(width,height)-10;
      map={board:{x:width/2,y:height/2,w:side,h:side},clip:{x:0,y:0,w:width,h:height},slots:[]};
    }else map=layout(width,height,s);
    // Build one high-resolution picture for the current puzzle and reuse it during pan.
    const size=Math.min(1800,Math.ceil(map.board.w*screen.ctx.getTransform().a*2));
    if(!art || art.width<size) art=artwork(s.pattern,s.variant,size);
    home();
    camera();
    paint();
  }

  function visible(i){
    if(i>=s.target.length) return true;
    const {clip}=map, {x,y,w}=slots[i];
    return x+w/2>clip.x && x-w/2<clip.x+clip.w && y+w/2>clip.y && y-w/2<clip.y+clip.h;
  }

  function caption({title,detail,color}){
    const y=map.caption,small=map.banner<50,w=Math.min(430,width-16);
    const x=(width-w)/2;
    const offset=color ? 53 : 0;
    const center=width/2+offset/2;
    const h=map.banner-4;
    box(layer,x,y-h/2,w,h,17,'#fffcff','#d5c6ec',1.5);
    if(color) stamp(layer,color,'free',x+29,y,h*.83,s.variant);
    layer.textAlign='center';
    layer.textBaseline='middle';
    layer.font='800 '+(small ? 15 : 17)+'px system-ui';
    layer.fillStyle='#30214f';
    layer.fillText(title,center,y-8,w-offset-16);
    layer.font='600 '+(small ? 11 : 12)+'px system-ui';
    layer.fillStyle=note ? '#a03930' : '#66547e';
    layer.fillText(detail,center,y+10,w-offset-16);
  }

  // Draw a common contour around a patch instead of a label on every chip.
  function outline(i,group,color,thickness){
    const {x,y,w}=slots[i],r=w/2;
    layer.beginPath();
    for(const [a,b,dx,dy,j] of [[-1,-1,2,0,i-s.cols],[1,1,-2,0,i+s.cols],[-1,1,0,-2,i-1],[1,-1,0,2,i+1]]){
      if(group.has(j) && (dy===0 || Math.floor(i/s.cols)===Math.floor(j/s.cols))) continue;
      layer.moveTo(x+a*r,y+b*r);
      layer.lineTo(x+(a+dx)*r,y+(b+dy)*r);
    }
    layer.lineCap='round';
    layer.lineWidth=thickness+1.7;
    layer.strokeStyle='#38274e';
    layer.stroke();
    layer.lineWidth=thickness;
    layer.strokeStyle=color;
    layer.stroke();
  }

  function cell(i,focus){
    const {x,y,w}=slots[i];
    const tint=s.target[i];
    const gem=flight?.landing.has(i) ? null : s.cells[i];
    const picked=selected.has(i);
    if(!gem){
      layer.fillStyle=pigment(tint,s.variant);
      layer.fillRect(x-w/2,y-w/2,w+.5,w+.5);
      stamp(layer,tint,'hole',x,y,w,s.variant);
      if(focus) circle(layer,x,y,w*.18,'#fff9df');
    }else{
      layer.fillStyle=picked ? '#ffe365' : '#322548';
      layer.fillRect(x-w/2,y-w/2,w+.5,w+.5);
      stamp(layer,gem,picked ? 'picked' : 'free',x,y-(picked ? w*.18 : 0),w*(picked ? 1.08 : .97),s.variant);
    }
  }

  function paint(){
    if(!screen) return;
    const {clip,tray,board}=map,n=s.target.length,cue=prompt();
    const parking=from!=null && cue.parking;
    layer.clearRect(0,0,width,height);
    layer.save();
    layer.beginPath();
    layer.rect(clip.x,clip.y,clip.w,clip.h);
    layer.clip();
    const side=board.w*zoom;
    if(zoom===1){
      for(const [a,b,r,color] of [[.07,.12,9,'#ffbe37'],[.94,.9,9,'#ec91ba'],[.89,.07,6,'#9974dc'],[.12,.84,6,'#a594ff']]){
        sparkle(layer,clip.w*a,clip.y+clip.h*b,r,color);
      }
    }
    if(from!=null) layer.globalAlpha=.48;
    layer.drawImage(art,board.x+dx-side/2,board.y+dy-side/2,side,side);
    if(!preview && (plan || flight)){
      const looseGems=new Set();
      for(let i=0;i<n;i++){
        if(s.cells[i]===s.target[i] && !flight?.landing.has(i)) continue;
        if(!visible(i)) continue;
        if(s.cells[i] && s.cells[i]!==s.target[i]) looseGems.add(i);
        if(!selected.has(i) && !options.has(i)) cell(i,false);
      }
      if(from!=null){
        layer.globalAlpha=1;
        for(const i of options) if(i<n && visible(i)) cell(i,true);
        for(const i of selected) if(i<n && visible(i)) cell(i,true);
        for(const i of selected) if(i<n && visible(i)) outline(i,selected,'#ffeb77',2);
        for(const i of options) if(i<n && visible(i)) outline(i,options,'#ffeb55',3);
      }else{
        for(const i of looseGems) outline(i,looseGems,'#fff',1.6);
      }
    }
    layer.restore();
    if(plan && !preview){
      trayFrame(layer,tray,parking);
      for(let i=n;i<slots.length;i++){
        const {x,y,w}=slots[i];
        const color=flight?.landing.has(i) ? null : s.cells[i];
        stamp(layer,'','tray',x,y,w*.92);
        if(color){
          const picked=selected.has(i);
          stamp(layer,color,picked ? 'picked' : 'free',x,y-(picked ? w*.14 : 0),w*(picked ? 1 : .87),s.variant);
        }else if(parking){
          box(layer,x-w*.34,y-w*.34,w*.68,w*.68,w*.2,'#fff9c8','#efa833',1.2);
        }
      }
    }
    if(plan || flight) caption(cue);
    finger=null;
    if(cue.guide!=null && visible(cue.guide)){
      const {x,y,w}=slots[cue.guide];
      const d=x>width*.67 ? -1 : 1;
      const size=clamp(board.w*.125,30,48);
      const vertical=cue.guide<n && y<board.y && y>clip.y+size*1.3 ? -1 : 1;
      const tipX=x+d*w*.24,tipY=y+vertical*w*.14;
      circle(layer,x,y,Math.min(w*.77,14),'#ffdc4a50');
      layer.strokeStyle='#ffec68';
      layer.lineWidth=2.3;
      layer.stroke();
      hand(layer,tipX,tipY,size,d,vertical);
      finger={index:cue.guide,x:tipX+d*size*.42,y:tipY+vertical*size*.5,r:size*.46};
    }
    draw();
  }

  function draw(){
    const {ctx}=screen;
    ctx.clearRect(0,0,width,height);
    ctx.drawImage(still,0,0,width,height);
    if(dragging){
      const [x,y]=dragging;
      stamp(ctx,s.cells[from],'picked',x,y-23,38,s.variant);
    }
    if(!flight) return;
    const {color,elapsed,delay}=flight;
    for(const [j,i] of flight.to.entries()){
      const a=slots[flight.from[j]],b=slots[i];
      const k=clamp((elapsed-delay*j)/275,0,1),p=k*k*(3-2*k);
      const arc=Math.sin(k*Math.PI);
      const x=mix(a.x,b.x,p),y=mix(a.y,b.y,p)-arc*Math.min(42,a.w*1.6);
      const w=mix(a.w,b.w,p);
      if(x+w<0 || y+w<0 || x-w>width || y-w>height) continue;
      const landed=k===1 && i<s.target.length;
      stamp(ctx,color,'free',x,y,w*(1+arc*.52),s.variant);
      if(landed) sparkle(ctx,x-w*.2,y-w*.24,w*.46,'#fff');
    }
  }

  function advance(ms){
    flight.elapsed=ms;
    if(ms<flight.duration) return draw();
    flight=null;
    // Keep the tray coordinates until the last gem lands, then expand the picture.
    if(!plan) sync();
    else paint();
  }

  function animate(now){
    const dt=Math.max(0,now-flight.last);
    flight.last=now;
    advance(flight.elapsed+dt);
    if(flight) frame=requestAnimationFrame(animate);
  }

  function clear(){
    cancelAnimationFrame(frame);
    note=from=target=flight=dragging=null;
    selected.clear();
    options.clear();
    preview=false;
  }

  function sync(){
    cancelAnimationFrame(frame);
    const solved=!plan && !flight;
    const expand=solved && !area.classList.contains('solved');
    area.classList.toggle('solved',solved);
    finish.hidden=!solved;
    finish.disabled=!canReview();
    eye.hidden=back.hidden=solved;
    if(!canInteract()) controls.clear();
    back.disabled=!canInteract() || !s.moves;
    eye.disabled=!canInteract();
    zoomButtons();
    const {guide}=prompt();
    if(guide==null) delete canvas.dataset.guideIndex;
    else canvas.dataset.guideIndex=guide;
    eye.setAttribute('aria-pressed',String(preview));
    if(target!=null) canvas.dataset.target=target;
    else delete canvas.dataset.target;
    get('game-announcement').textContent=status();
    if(flight && (canInteract() || canReview())){
      flight.last=performance.now();
      frame=requestAnimationFrame(animate);
    }
    if(expand) resize();
    else paint();
  }

  function choose(i){
    clear();
    selected=new Set(group(s,i));
    if(!selected.size){
      if(s.cells[i] && s.cells[i]!=='.') note=fixed;
      return;
    }
    options=new Set(destinations(s,i));
    if(!options.size){
      selected.clear();
      note=i>=s.target.length ? noMatch : noRoom;
      return;
    }
    from=i;
  }

  function transfer(i){
    const move=play(s,from,i);
    if(!move) return;
    clear();
    plan=hint(s);
    if(!plan){
      home();
      camera();
    }
    if(!reduced.matches){
      const delay=Math.min(37,265/move.from.length);
      flight={...move,landing:new Set(move.to),delay,elapsed:0,duration:375+delay*(move.from.length-1)};
    }
    change(i<s.target.length ? 'match' : 'place');
  }

  function hit(event){
    const [x,y]=screen.point(event,rect),{clip,tray}=map;
    const overPicture=x>=clip.x && x<=clip.x+clip.w && y>=clip.y && y<=clip.y+clip.h;
    let best=-1,distance=Infinity;
    for(let i=0;i<slots.length;i++){
      if((i<s.target.length)!==overPicture || s.cells[i]==='.' || !visible(i)) continue;
      const p=slots[i],d=Math.max(Math.abs(x-p.x),Math.abs(y-p.y));
      // Give small legal targets some tolerance without stealing a direct hit.
      const actionable=options.has(i) || (s.cells[i] && s.cells[i]!==s.target[i]);
      if(actionable && d<=p.w/2) return i;
      if(!actionable && d<=p.w/2 && best===-1) best=i;
      if(actionable && d<=Math.max(p.w*.53,12) && d<distance){
        best=i;
        distance=d;
      }
    }
    if(finger && Math.hypot(x-finger.x,y-finger.y)<finger.r) return finger.index;
    if(best<0 && from!=null && Math.abs(x-tray.x)<tray.w/2 && Math.abs(y-tray.y)<tray.h/2) return [...options].find(i=>i>=s.target.length) ?? -1;
    return best;
  }

  function tap(event){
    if(canReview()) return;
    const i=hit(event);
    if(preview || selected.has(i) || i<0) clear();
    else if(options.has(i)) return transfer(i);
    else if(!s.cells[i] || s.cells[i]===s.target[i]){
      note=s.cells[i] ? fixed : from==null ? loose : wrong;
      sound('arrowBump');
    }
    else{
      choose(i);
      sound(from==null ? 'lockTick' : 'shift');
    }
    sync();
  }

  const controls=bindGestures(canvas,{
    canInteract:()=>screen && (canInteract() || (canReview() && !flight)),
    startDrag(e){if(plan) pressed=hit(e);},
    drag(mx,my,e){
      if(!plan) return pan(mx,my);
      if(!dragging){
        if(preview || !group(s,pressed).length) return pan(mx,my);
        choose(pressed);
        sync();
        if(from==null) return;
      }
      dragging=screen.point(e,rect);
      draw();
    },
    drop(e){
      if(!dragging) return;
      dragging=null;
      const i=hit(e);
      if(options.has(i)) transfer(i);
      else{
        if(i>=0 && !selected.has(i)) note=wrong;
        sync();
      }
    },
    cancel(){
      if(dragging){
        dragging=null;
        draw();
      }
    },
    tap,pan,magnify
  });

  finish.onclick=finishReview;
  back.onclick=()=>{
    if(!canInteract() || !s.moves) return;
    clear();
    const effect=undo(s);
    plan=hint(s);
    change(effect);
  };
  eye.onclick=()=>{
    if(!canInteract()) return;
    const show=!preview;
    clear();
    preview=show;
    home();
    camera();
    sync();
  };
  function reviewZoom(factor){
    if(canReview() && !flight) magnify(factor,rect.left+map.board.x,rect.top+map.board.y);
  }
  zoomOut.onclick=()=>reviewZoom(1/1.6);
  zoomIn.onclick=()=>{
    if(!canInteract()) return reviewZoom(1.6);
    const guide=prompt().guide ?? options.values().next().value ?? from ?? plan?.[0];
    const anchor=guide!=null && guide<s.target.length ? slots[guide] : map.board;
    zoom=clamp(26/slots[0].w,2.1,3.5);
    dx=(map.board.x-anchor.x)*zoom;
    dy=(map.board.y-anchor.y)*zoom;
    camera();
    paint();
  };
  reset.onclick=()=>{
    home();
    camera();
    sync();
  };

  return {
    start(record){
      controls.clear();
      clear();
      area.classList.remove('solved');
      s=record;
      art=null;
      plan=hint(s);
      resize();
    },
    resize,sync,status,
    hint(){
      home();
      camera();
      if(target!=null){
        paint();
        return false;
      }
      const [a,b]=plan;
      choose(a);
      target=b;
      sync();
      return false;
    },
    dispose(){
      controls.dispose();
      clear();
      screen=null;
    }
  };
}
