import {fit} from '../../shared/canvas-session.js';
import {bindGestures} from '../../shared/gestures.js';
import {language,translator} from '../../shared/locale.js';
import {label,resources} from './catalog.js';
import {patterns} from './patterns.js';
import {destinations,group,hint,play,progress,undo} from './model.js';
import {glint,layout,pointer,rounded,sparkles,stamp,trayFrame} from './art.js';

const pick=label('Торкнися камінця з білим краєм','Tap a white-rimmed gem');
const park=label('Торкнися вільного місця в лотку','Tap a free slot in the tray');
const fill=label('Торкнися гнізда того ж кольору','Tap a matching socket');
const freed=label('Знайди камінці для гнізд із «+»','Find gems for the + sockets');
const noRoom=label('Спершу звільни місце в лотку','Make room in the tray first');
const noMatch=label('Спершу звільни гніздо цього кольору','Free a matching socket first');
const follow=label('Торкнися місця під стрілкою','Tap the spot under the arrow');
const fixed=label('Цей камінець уже на місці','This gem is already in place');
const sample=label('Зразок · {name}','Preview · {name}');
const t=translator(resources);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const mix=(x,y,k)=>x+(y-x)*k;

export function view({canvas,get,change,canInteract,sound}){
  const back=get('mosaic-undo'),eye=get('mosaic-preview'),reset=get('mosaic-fit');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const still=document.createElement('canvas'), layer=still.getContext('2d');
  let s,screen,width,height,map,rect,slots;
  let zoom=1,dx=0,dy=0,preview=false,from,target,note,dragging,pressed,flight,frame;
  let selected=new Set(),options=new Set();

  function status(){
    const name=patterns[s.pattern][language];
    if(preview) return t(sample,{name});
    if(note) return t(note);
    if(target!=null) return t(follow);
    if(from!=null) return t([...options].some(i=>i<s.target.length) ? fill : park);
    const [done,total]=progress(s);
    return done===total ? name : t(s.cells.slice(s.target.length).some(Boolean) ? freed : pick);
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

  function caption(){
    const text=status();
    const y=map.caption;
    layer.font='700 '+Math.min(17,Math.max(13,width/23))+'px system-ui';
    const span=Math.min(width-42,layer.measureText(text).width);
    layer.beginPath();
    layer.moveTo((width-span)/2-1,y);
    layer.lineTo((width+span)/2+1,y);
    layer.lineCap='round';
    layer.lineWidth=30;
    layer.strokeStyle='#fffefaeb';
    layer.stroke();
    layer.fillStyle='#3b3266';
    layer.textBaseline='middle';
    layer.textAlign='center';
    layer.fillText(text,width/2,y,span+2);
  }

  function cell(i){
    const {x,y,w}=slots[i], color=s.target[i], inTray=i>=s.target.length;
    const gem=preview ? color : flight?.to.includes(i) ? null : s.cells[i];
    if(inTray) stamp(layer,null,'tray',x,y,w);
    else if(gem===color) return stamp(layer,color,'fixed',x,y,w+.65);
    else stamp(layer,color,'empty',x,y,w+.65);
    if(options.has(i) && !inTray){
      layer.beginPath();
      rounded(layer,x-w*.45,y-w*.45,w*.9,w*.9,w*.19);
      layer.strokeStyle='#fff';
      layer.lineWidth=Math.max(1.6,w*.09);
      layer.stroke();
    }
    if(gem && !selected.has(i)) stamp(layer,gem,'free',x,y,w*(inTray ? .95 : .81));
  }

  function paint(){
    if(!screen) return;
    const {clip,tray}=map;
    const n=s.target.length;
    layer.clearRect(0,0,width,height);
    sparkles(layer,width,height);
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
    for(const i of onScreen) cell(i);
    for(const i of selected) if(i<n && visible(i)) lifted(i);
    if(target!=null && target<n) pointer(layer,slots[target],clip.y);
    else if(s.level===1 && !s.moves && !preview && from==null && zoom===1) pointer(layer,slots[hint(s)[0]],clip.y);
    layer.restore();
    trayFrame(layer,tray,from!=null && from<n && [...options].some(i=>i>=n));
    for(let i=n;i<slots.length;i++) cell(i);
    for(const i of selected) if(i>=n) lifted(i);
    caption();
    if(target!=null && target>=n) pointer(layer,slots[target],0);
    draw();
  }

  function lifted(i){
    const {x,y,w}=slots[i];
    stamp(layer,s.cells[i],'picked',x,y-w*.16,w*1.08);
  }

  function draw(){
    const {ctx}=screen;
    ctx.clearRect(0,0,width,height);
    ctx.drawImage(still,0,0,width,height);
    if(dragging){
      const [x,y]=dragging;
      stamp(ctx,s.cells[from],'picked',x,y-23,38);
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
      stamp(ctx,color,landed ? 'fixed' : 'free',x,y,w*(1+arc*.27));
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
    eye.disabled=reset.disabled=!active;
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
    const [done,total]=progress(s);
    if(done===total){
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
    const [x,y]=screen.point(event,rect),{clip}=map;
    const overPicture=x>=clip.x && x<=clip.x+clip.w && y>=clip.y && y<=clip.y+clip.h;
    let best=-1,distance=Infinity;
    for(let i=0;i<slots.length;i++){
      if((i<s.target.length)!==overPicture || s.cells[i]==='.' || !visible(i)) continue;
      const p=slots[i],d=Math.max(Math.abs(x-p.x),Math.abs(y-p.y));
      // Give small legal targets some tolerance without stealing a direct hit.
      const actionable=options.has(i) || (s.cells[i] && s.cells[i]!==s.target[i]);
      if(!actionable && d<=p.w/2 && best===-1) best=i;
      if(actionable && d<=Math.max(p.w*.53,12) && d<distance){
        best=i;
        distance=d;
      }
    }
    return best;
  }

  function tap(event){
    const i=hit(event);
    if(preview || selected.has(i) || i<0) clear();
    else if(options.has(i)) return transfer(i);
    else if(from!=null && !s.cells[i]) sound('arrowBump');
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
      else sync();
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
    change(undo(s));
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
      const [a,b]=hint(s);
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
