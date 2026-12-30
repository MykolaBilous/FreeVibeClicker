import {fit} from '../../shared/canvas-session.js';
import {bindGestures} from '../../shared/gestures.js';
import {language,translator} from '../../shared/locale.js';
import {label,resources} from './catalog.js';
import {patterns} from './patterns.js';
import {current,colorOf,left,paint,undo} from './model.js';
import {box,hand,labels,layout,palette,path,picture,position,sparkle} from './art.js';

const heart=label('Торкнися «1» на серці','Tap 1 on the heart');
const ears=label('Торкнися «2» на вушках','Tap 2 on the ears');
const paws=label('Торкнися «3» на лапках','Tap 3 on the paws');
const tap=label('Торкнися «{n}» на малюнку','Tap {n} in the picture');
const again=label('Знайди ще «{n}»','Find another {n}');
const previewText=label('Зразок · {name}','Preview · {name}');
const close=label('Торкнися, щоб повернутися','Tap to return');
const goal=label('Розфарбуй усі цифри','Color all the numbers');
const bonus=label('Фарбуй однакові цифри поспіль','Color matching numbers in a row');
const ready=label('Малюнок готовий!','Picture complete!');
const next=label('Далі','Continue');
const t=translator(resources);
const clamp=(v,a,b)=>Math.min(b,Math.max(v,a));

export function view({canvas,get,change,canInteract,canReview,finishReview,sound}){
  const undoButton=get('mosaic-undo'),eye=get('mosaic-preview'),reset=get('mosaic-fit'),zoomIn=get('mosaic-zoom');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const still=document.createElement('canvas'),layer=still.getContext('2d');
  let s,art,width,height,screen,rect,map,board,empty,active,guide,preview;
  let zoom=1,dx=0,dy=0,press,brush,burst,frame;

  function caption(){
    const name=art[language];
    if(preview) return [t(previewText,{name}),t(close)];
    if(!active) return [t(ready),name];
    const n=s.colors.indexOf(active)+1;
    const action=s.level===1 ? [heart,ears,paws][n-1] :
      s.history.some(i=>colorOf(s,i)===active) ? again : tap;
    return [t(action,{n}),t(s.level===1 ? goal : bonus)];
  }

  function status(){
    return caption().join(' · ');
  }

  function home(){
    zoom=1;
    dx=dy=0;
  }

  function camera(){
    const {board:base,clip}=map;
    const w=base.w*zoom;
    const maxX=Math.max(0,(w-clip.w)/2+12),maxY=Math.max(0,(w-clip.h)/2+12);
    dx=clamp(dx,-maxX,maxX);
    dy=clamp(dy,-maxY,maxY);
    board={x:base.x+dx,y:base.y+dy,w};
    reset.hidden=zoom===1;
    zoomIn.hidden=zoom!==1;
  }

  function centerOn(i){
    if(i==null || zoom===1) return;
    const p=position(map.board,art.layers[i]);
    dx=(map.board.x-p.x)*zoom;
    dy=(map.board.y-p.y)*zoom;
    camera();
  }

  function pan(x,y){
    if(zoom===1) return;
    dx+=x;
    dy+=y;
    camera();
    render();
  }

  function magnify(factor,x,y){
    const base=map.board,next=clamp(zoom*factor,1,3.5);
    dx+=(x-rect.left-base.x-dx)*(1-next/zoom);
    dy+=(y-rect.top-base.y-dy)*(1-next/zoom);
    zoom=next;
    if(zoom===1) home();
    camera();
    render();
  }

  function resize(){
    gestures.clear();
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
    render();
  }

  function header(){
    const [title,detail]=caption();
    const {clip,header:h}=map;
    const x=clip.w/2,w=Math.min(clip.w-14,370);
    layer.textAlign='center';
    layer.textBaseline='middle';
    layer.fillStyle='#30214f';
    layer.font='800 '+(w<300 ? 17 : 20)+'px system-ui';
    layer.fillText(title,x,h*.32,w-6);
    layer.font='600 '+(h<50 ? 12 : 13)+'px system-ui';
    layer.fillStyle='#66547e';
    layer.fillText(detail,x,h*.78,w-6);
  }

  function render(){
    if(!screen) return;
    const {clip}=map;
    layer.clearRect(0,0,width,height);
    header();
    layer.save();
    layer.beginPath();
    layer.rect(clip.x,clip.y,clip.w,clip.h);
    layer.clip();
    if(zoom===1){
      for(const [x,y,r,tint] of [[.12,.15,11,'#ffbf32'],[.84,.08,8,'#b394ff'],[.86,.83,12,'#ffbe38'],[.10,.74,8,'#f694bc'],[.92,.34,6,'#a599ee']]){
        sparkle(layer,clip.w*x,clip.y+clip.h*y,r,tint);
      }
    }
    picture(layer,board,art,s.variant,preview ? new Set() : empty,active);
    if(!preview){
      labels(layer,s,board,clip,empty,active);
      if(guide!=null){
        const {x,y}=position(board,art.layers[guide]);
        const r=Math.min(20,Math.max(10,board.w*.046));
        const sign=x>clip.w*.70 ? -1 : 1;
        const size=Math.min(49,clip.h*.135);
        hand(layer,x+sign*r*.62,y+r*.57,size,sign);
      }
    }
    layer.restore();
    if(preview || !active){
      const {rack}=map;
      const w=map.wide ? rack.w-6 : Math.min(width-32,220);
      box(layer,rack.x-w/2,rack.y-21,w,48,21,preview ? '#dcd0f2' : '#472986');
      box(layer,rack.x-w/2,rack.y-25,w,48,21,preview ? '#fff' : '#7041cb',preview ? '#dcd0f2' : '#5527a0');
      layer.fillStyle=preview ? '#463365' : '#fff';
      layer.font='750 17px system-ui';
      const text=preview ? (map.wide ? '↩' : t(close)) : t(next)+(map.wide ? '' : '  →');
      layer.fillText(text,rack.x,rack.y-2,w-10);
    }else palette(layer,s,map,active);
    draw();
  }

  function draw(k=0){
    const {ctx}=screen;
    ctx.clearRect(0,0,width,height);
    ctx.drawImage(still,0,0,width,height);
    if(!burst || k>=1) return;
    const {x,y}=position(board,art.layers[burst.i]);
    ctx.save();
    ctx.globalAlpha=1-k;
    const {clip}=map;
    ctx.beginPath();
    ctx.rect(clip.x,clip.y,clip.w,clip.h);
    ctx.clip();
    for(let i=0;i<9;i++){
      const angle=i*2*Math.PI/9,d=(i%2 ? 55 : 41)*(1-(1-k)**3);
      sparkle(ctx,x+Math.cos(angle)*d,y+Math.sin(angle)*d-15*k,7-k*4,i%3===0 ? '#fff' : '#ffcb32');
    }
    ctx.restore();
  }

  function animate(now){
    const k=clamp((now-burst.start)/440,0,1);
    draw(k);
    if(k<1) frame=requestAnimationFrame(animate);
    else burst=null;
  }

  function sync(){
    cancelAnimationFrame(frame);
    const enabled=canInteract() || canReview();
    if(!enabled) gestures.clear();
    undoButton.disabled=!canInteract() || !s.moves;
    eye.disabled=!canInteract();
    zoomIn.disabled=reset.disabled=!enabled;
    eye.setAttribute('aria-pressed',String(preview));
    if(guide!=null && !preview) canvas.dataset.target=guide;
    else delete canvas.dataset.target;
    get('game-announcement').textContent=status();
    render();
    if(enabled && burst) frame=requestAnimationFrame(animate);
  }

  function select(color,show=false){
    active=color;
    guide=active && (show || s.level===1) ? left(s,color)[0] : null;
    if(!color) home();
    camera();
    if(zoom>1 && color){
      const next=left(s,color);
      const visible=next.some(i=>{
        const p=position(board,art.layers[i]);
        return inside(p.x,p.y,12);
      });
      if(!visible || show) centerOn(next[0]);
    }
  }

  function fill(i){
    if(!paint(s,i)) return;
    empty.delete(i);
    burst=reduced.matches ? null : {i,start:performance.now()};
    select(current(s));
    change('match');
  }

  function inside(x,y,margin=0){
    const {clip}=map;
    return x>=margin && x<=clip.w-margin && y>=clip.y+margin && y<=clip.y+clip.h-margin;
  }

  function hit(event){
    const [x,y]=screen.point(event,rect);
    if(!inside(x,y)){
      const swatch=map.swatches.find(p=>Math.abs(x-p.x)<p.w/2 && Math.abs(y-p.y)<p.w/2);
      return swatch ? {color:swatch.color} : {};
    }
    // Give the printed digits a generous tap area, including on a small phone.
    const radius=Math.max(17,Math.min(24,board.w*.057));
    let best=radius,index;
    for(const i of empty){
      const p=position(board,art.layers[i]);
      if(!inside(p.x,p.y)) continue;
      const d=Math.hypot(x-p.x,y-p.y);
      if(d<best){index=i;best=d;}
    }
    if(index!=null) return {index};
    const a=200+(x-board.x)*400/board.w,b=200+(y-board.y)*400/board.w;
    if(a<0 || b<0 || a>400 || b>400) return {};
    const {ctx}=screen;
    ctx.save();
    ctx.resetTransform();
    for(let i=art.layers.length-1;i>=0;i--){
      const [key,d]=art.layers[i];
      if(key[0]==='!' || !ctx.isPointInPath(path(d),a,b)) continue;
      if(empty.has(i)) index=i;
      break;
    }
    ctx.restore();
    if(index==null && guide!=null){
      const p=position(board,art.layers[guide]);
      if(Math.hypot(x-p.x,y-p.y)<52) index=guide;
    }
    return {index};
  }

  function guideNext(){
    if(preview) preview=false;
    burst=null;
    select(active,true);
    sync();
  }

  function choose(color){
    if(!left(s,color).length) return guideNext();
    burst=null;
    select(color,true);
    sound('shift');
    sync();
  }

  function tapAt(event){
    if(canReview()) return finishReview();
    if(preview) return eye.onclick();
    const {color,index}=hit(event);
    if(color) choose(color);
    else if(index!=null) fill(index);
    else guideNext();
  }

  // A swipe colors matching numbers only. Crossing a different color
  // never breaks the player's streak by accident.
  function stroke(event){
    const {index}=hit(event);
    if(index!=null && colorOf(s,index)===brush) fill(index);
  }

  const gestures=bindGestures(canvas,{
    canInteract:()=>screen && (canInteract() || canReview()),tap:tapAt,pan,magnify,
    startDrag(event){
      press=hit(event);
      brush=null;
    },
    drag(dx,dy,event){
      if(canReview() || preview || (!press.color && press.index==null)) return pan(dx,dy);
      if(!brush){
        brush=press.color ?? colorOf(s,press.index);
        if(press.color) choose(press.color);
        else fill(press.index);
      }
      if(canInteract()) stroke(event);
    },
    drop(event){if(brush) stroke(event);brush=null;},
    cancel(){brush=null;}
  });

  undoButton.onclick=()=>{
    if(!canInteract() || !s.moves) return;
    preview=false;
    burst=null;
    const i=undo(s);
    empty.add(i);
    select(colorOf(s,i),true);
    change('undo');
  };
  eye.onclick=()=>{
    if(!canInteract()) return;
    preview=!preview;
    burst=null;
    home();
    camera();
    sync();
  };
  zoomIn.onclick=()=>{
    if(!canInteract() && !canReview()) return;
    zoom=1.95;
    camera();
    if(!preview) centerOn(guide ?? left(s,active)[0]);
    sync();
  };
  reset.onclick=()=>{
    home();
    camera();
    sync();
  };

  return {
    start(record){
      gestures.clear();
      s=record;
      art=patterns[s.pattern];
      empty=new Set(s.zones.filter(i=>!s.history.includes(i)));
      preview=false;
      burst=null;
      active=current(s);
      guide=s.level===1 ? left(s,active)[0] : null;
      resize();
    },
    resize,sync,status,
    hint(){guideNext();return false;},
    endFrame(k){draw(Math.min(1,k*2));},
    dispose(){
      gestures.dispose();
      cancelAnimationFrame(frame);
      screen=null;
    }
  };
}
