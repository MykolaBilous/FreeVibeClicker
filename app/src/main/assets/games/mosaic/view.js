import {fit} from '../../shared/canvas-session.js';
import {bindGestures} from '../../shared/gestures.js';
import {language,translator} from '../../shared/locale.js';
import {label,resources} from './catalog.js';
import {patterns} from './patterns.js';
import {destinations,group,hint,play,undo} from './model.js';
import {box,glint,layout,numbers,pointer,rounded,stamp,trayFrame} from './art.js';

const pick=label('Вибери круглий камінець','Pick a round gem');
const first=label('Торкнися камінця «{n}»','Tap a gem marked {n}');
const take=label('Візьми «{n}» з лотка','Pick up {n} from the tray');
const park=label('Торкнися «+» у лотку','Tap + in the tray');
const open=label('Потім торкнися «+» у лотку.','Then tap + in the tray.');
const uncover=label('Під камінцями відкриються гнізда.','This uncovers sockets on the board.');
const find=label('Знайди однакові номери','Find matching numbers');
const pair=label('Постав його у квадрат «{n}».','Put it in a square marked {n}.');
const rule=label('Постав коло у відповідний квадрат.','Match a circle to a square.');
const fill=label('Заповни гніздо «{n}»','Fill a socket marked {n}');
const place=label('Торкнися виділеного квадрата.','Tap a highlighted square.');
const noRoom=label('Лоток повний. Заповни гніздо.','Tray full. Fill a socket first.');
const noMatch=label('Для цього номера ще немає гнізда.','No open socket for that number yet.');
const wrong=label('Номери мають збігатися.','The numbers must match.');
const fixed=label('Ця клітинка вже готова.','This tile is already complete.');
const round=label('Спершу вибери круглий камінець.','Choose a round gem first.');
const offscreen=label('Посунь малюнок або зменш масштаб.','Pan the picture or zoom out.');
const sample=label('Зразок · {name}','Preview · {name}');
const close=label('Торкнися поля, щоб повернутися.','Tap the board to return.');
const trayName=label('Лоток','Tray');
const free=label('Вільно {count} з {total}','{count} of {total} free');
const done=label('Усі камінці на місці!','All gems in place!');
const t=translator(resources);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const mix=(x,y,k)=>x+(y-x)*k;

export function view({canvas,get,change,canInteract,sound}){
  const back=get('mosaic-undo'),eye=get('mosaic-preview'),reset=get('mosaic-fit'),zoomIn=get('mosaic-zoom');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const still=document.createElement('canvas'), layer=still.getContext('2d');
  let s,screen,width,height,map,rect,slots;
  let zoom=1,dx=0,dy=0,preview=false,from,target,note,dragging,pressed,flight,frame;
  let selected=new Set(),options=new Set();
  let digits,plan,arrow;

  // This is a demonstration, not an automatic move. Recompute from the
  // actual board after any legal choice, including a detour through the tray.
  function prompt(){
    const name=patterns[s.pattern][language];
    if(preview) return {title:t(sample,{name}),detail:t(close)};
    if(!plan) return {title:name,detail:t(done)};
    const tutorial=s.level===1,choosing=from==null;
    const source=from ?? plan[0];
    const color=s.cells[source],n=digits[color];
    const destination=choosing || selected.has(plan[0]) ? plan[1] : options.values().next().value;
    const parking=destination>=s.target.length;
    const guide=target ?? (tutorial ? (choosing ? source : destination) : null);
    let instruction=parking ? park : fill;
    let detail=parking ? uncover : place;
    if(choosing){
      instruction=parking ? pick : find;
      detail=parking ? open : rule;
      if(tutorial){
        instruction=source>=s.target.length ? take : first;
        if(!parking) detail=pair;
      }
    }
    if(note) detail=note;
    if(zoom>1 && ((guide!=null && !visible(guide)) ||
        (from!=null && !parking && ![...options].some(i=>i<s.target.length && visible(i))))) detail=offscreen;
    return {title:t(instruction,{n}),detail:t(detail,{n}),guide,color,n,parking};
  }

  function status(){
    const {title,detail}=prompt();
    return title+' · '+detail;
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
    reset.hidden=zoom===1;
    zoomIn.hidden=!reset.hidden;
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
    map=layout(width,height,s);
    home();
    camera();
    paint();
  }

  function visible(i){
    if(i>=s.target.length) return true;
    const {clip}=map, {x,y,w}=slots[i];
    return x+w/2>clip.x && x-w/2<clip.x+clip.w && y+w/2>clip.y && y-w/2<clip.y+clip.h;
  }

  function caption({title,detail,color,n,parking}){
    const y=map.caption,h=map.banner-4,w=Math.min(width-20,480),left=(width-w)/2;
    const top=y-h/2;
    box(layer,left,top,w,h,15,'#1d3552');
    const size=Math.min(h-14,w*.105);
    const gutter=color ? size*2+39 : 0;
    if(color){
      const x=left+10+size/2;
      stamp(layer,color,'free',x,y,size,n);
      layer.beginPath();
      layer.moveTo(x+size/2+4,y);
      layer.lineTo(x+size/2+18,y);
      layer.lineTo(x+size/2+12,y-6);
      layer.moveTo(x+size/2+18,y);
      layer.lineTo(x+size/2+12,y+6);
      layer.lineWidth=2.5;
      layer.lineCap='round';
      layer.lineJoin='round';
      layer.strokeStyle='#fff';
      layer.stroke();
      stamp(layer,color,parking ? 'slot' : 'empty',x+size+22,y,size,n);
    }
    layer.textAlign=color ? 'left' : 'center';
    layer.textBaseline='middle';
    layer.fillStyle='#fff';
    layer.font='800 '+(w<340 ? 15 : 17)+'px system-ui';
    layer.fillText(title,color ? left+gutter : width/2,y-9,w-gutter-10);
    layer.fillStyle=note ? '#ffe188' : '#d6e7f6';
    layer.font='550 '+(w<340 ? 12 : 13)+'px system-ui';
    layer.fillText(detail,color ? left+gutter : width/2,y+10,w-gutter-10);
  }

  function cell(i,parking){
    const {x,y,w}=slots[i], color=s.target[i], inTray=i>=s.target.length;
    const gem=preview ? color : flight?.to.includes(i) ? null : s.cells[i];
    if(inTray){
      stamp(layer,null,parking && options.has(i) ? 'slot' : 'tray',x,y,w);
    }else if(gem===color){
      return stamp(layer,color,preview || !plan ? 'jewel' : 'fixed',x,y,w+.6);
    }else if(!gem){
      const match=options.has(i);
      stamp(layer,color,match ? 'match' : 'empty',x,y,w,digits[color]);
      return;
    }else{
      // The color beneath a loose piece is deliberately hidden until lifted.
      layer.fillStyle='#273750';
      layer.fillRect(x-w/2,y-w/2,w+.5,w+.5);
    }
    if(gem && !selected.has(i)) stamp(layer,gem,'free',x,y,w*.96,digits[gem]);
  }

  function outline(i){
    const {x,y,w}=slots[i],pad=w*.5;
    layer.beginPath();
    for(const [a,b,dx,dy,j] of [[-1,-1,2,0,i-s.cols],[1,1,-2,0,i+s.cols],[-1,1,0,-2,i-1],[1,-1,0,2,i+1]]){
      if(j>=0 && j<s.target.length && options.has(j) &&
        (dy===0 || Math.floor(i/s.cols)===Math.floor(j/s.cols))) continue;
      layer.moveTo(x+a*pad,y+b*pad);
      layer.lineTo(x+(a+dx)*pad,y+(b+dy)*pad);
    }
    layer.lineCap='round';
    layer.lineWidth=4;
    layer.strokeStyle='#15283e';
    layer.stroke();
    layer.lineWidth=2;
    layer.strokeStyle='#ffde4e';
    layer.stroke();
  }

  function paint(){
    if(!screen) return;
    const {clip,tray}=map;
    const n=s.target.length;
    layer.clearRect(0,0,width,height);
    const cue=prompt();
    const parking=from!=null && cue.parking;
    arrow=null;
    layer.save();
    layer.beginPath();
    layer.rect(clip.x,clip.y,clip.w,clip.h);
    layer.clip();
    const onScreen=[];
    for(let i=0;i<n;i++) if(s.target[i]!=='.' && visible(i)) onScreen.push(i);
    // Stamp a continuous white edge under the stepped silhouette.
    for(const [offset,color] of [[4,'#57589252'],[0,'#fff']]){
      layer.fillStyle=color;
      layer.beginPath();
      for(const i of onScreen){
        const {x,y,w}=slots[i],r=w/2+4;
        rounded(layer,x-r,y-r+offset,2*r,2*r,5);
      }
      layer.fill();
    }
    for(const i of onScreen) cell(i,parking);
    if(from!=null){
      layer.fillStyle='#eef5f882';
      layer.fillRect(clip.x,clip.y,clip.w,clip.h);
      for(const i of options) if(i<n && visible(i)) cell(i,parking);
      for(const i of selected) if(i<n && visible(i)) lifted(i);
      for(const i of options) if(i<n && visible(i)) outline(i);
    }
    if(cue.guide!=null && cue.guide<n && visible(cue.guide)){
      arrow=pointer(layer,slots[cue.guide],clip);
    }
    layer.restore();
    const total=slots.length-n;
    const count=preview ? total : s.cells.slice(n).filter(c=>!c).length;
    trayFrame(layer,tray,parking,t(trayName),t(free,{count,total}));
    for(let i=n;i<slots.length;i++) cell(i,parking);
    for(const i of selected) if(i>=n) lifted(i);
    caption(cue);
    if(cue.guide>=n){
      const p=slots[cue.guide];
      const leftmost=p.x-p.w/2<tray.x-tray.w/2+10;
      arrow=pointer(layer,p,{x:0,y:tray.y-tray.h/2+20,w:width},leftmost);
    }
    if(arrow) arrow.index=cue.guide;
    draw();
  }

  function lifted(i){
    const {x,y,w}=slots[i];
    if(i<s.target.length){
      layer.fillStyle='#273750';
      layer.fillRect(x-w/2,y-w/2,w+.5,w+.5);
    }
    stamp(layer,s.cells[i],'picked',x,y-w*.07,w*1.02,digits[s.cells[i]]);
  }

  function draw(){
    const {ctx}=screen;
    ctx.clearRect(0,0,width,height);
    ctx.drawImage(still,0,0,width,height);
    if(dragging){
      const [x,y]=dragging;
      stamp(ctx,s.cells[from],'picked',x,y-23,38,digits[s.cells[from]]);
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
      stamp(ctx,color,landed ? 'fixed' : 'free',x,y,w*(1+arc*.27),landed ? '' : digits[color]);
      if(landed) glint(ctx,x-w*.2,y-w*.24,w*.34);
    }
  }

  function advance(ms){
    flight.elapsed=ms;
    if(ms<flight.duration) return draw();
    flight=null;
    paint();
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
    const active=canInteract();
    if(!active) controls.clear();
    back.disabled=!active || !s.moves;
    eye.disabled=reset.disabled=zoomIn.disabled=!active;
    const {guide}=prompt();
    if(guide==null) delete canvas.dataset.guideIndex;
    else canvas.dataset.guideIndex=guide;
    eye.setAttribute('aria-pressed',String(preview));
    if(target!=null) canvas.dataset.target=target;
    else delete canvas.dataset.target;
    get('game-announcement').textContent=status();
    if(flight && active){
      flight.last=performance.now();
      frame=requestAnimationFrame(animate);
    }
    paint();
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
      flight={...move,delay,elapsed:0,duration:375+delay*(move.from.length-1)};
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
    if(arrow && Math.hypot(x-arrow.x,y-arrow.y)<arrow.r*.93) return arrow.index;
    if(best<0 && from!=null && Math.abs(x-tray.x)<tray.w/2 && Math.abs(y-tray.y)<tray.h/2) return [...options].find(i=>i>=s.target.length) ?? -1;
    return best;
  }

  function tap(event){
    const i=hit(event);
    if(preview || selected.has(i) || i<0) clear();
    else if(options.has(i)) return transfer(i);
    else if(!s.cells[i] || s.cells[i]===s.target[i]){
      note=s.cells[i] ? fixed : from==null ? round : wrong;
      sound('arrowBump');
    }
    else{
      choose(i);
      sound(from==null ? 'lockTick' : 'shift');
    }
    sync();
  }

  const controls=bindGestures(canvas,{
    canInteract:()=>screen && canInteract(),
    startDrag(e){pressed=hit(e);},
    drag(mx,my,e){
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
  zoomIn.onclick=()=>{
    if(!canInteract()) return;
    const guide=prompt().guide ?? options.values().next().value ?? from;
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
      s=record;
      digits=numbers(s.target);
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
      s.hints++;
    },
    endFrame(p){
      if(flight) advance(p*1100);
      else draw();
      if(p>.45){
        const {x,y,w,h}=map.board;
        for(let j=0;j<15;j++){
          const k=clamp((p-.45-(j%5)*.05)/.34,0,1);
          glint(screen.ctx,x+Math.sin(j*2.4)*w*.45,y+Math.cos(j*2.4)*h*.45-15*k,Math.sin(k*Math.PI)*16);
        }
      }
    },
    dispose(){
      controls.dispose();
      clear();
      screen=null;
    }
  };
}
