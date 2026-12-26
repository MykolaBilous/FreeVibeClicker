import {fit} from '../../shared/canvas-session.js';
import {translator} from '../../shared/locale.js';
import {label,resources} from './catalog.js';
import {full,locked,play,pourSize,progress,solve,undo} from './model.js';
import {angleFor,surfaceAt} from './liquid.js';
import {wide,layout,arrow,bee,makeArt,shelves,sparkle,stream} from './art.js';

const pick=label('Торкнися флакона з нектаром','Tap a bottle of nectar');
const choose=label('На той самий колір або в порожній','Pick a match or an empty bottle');
const follow=label('Торкнися флакона зі стрілкою','Tap the bottle with the arrow');
const bud=label('Збери колір бутона, щоб відкрити флакон','Complete the bud’s color to unlock');
const mist=label('Перелий верхній шар, щоб розвіяти туман','Pour off the top layer to clear the mist');
const blocked=label('Спробуй скасувати попередній хід','Try undoing the previous move');
const done=label('Ця квітка вже розквітла','This flower is already in bloom');
const sealed=label('Квітка розквітла!','A flower bloomed!');
const opened=label('Бутон відкрито!','Bud unlocked!');
const align=label('Збери по чотири шари одного кольору','Collect four layers of each color');
const t=translator(resources);

const clamp=n=>Math.min(1,Math.max(0,n));
const ease=n=>n*n*(3-2*n);
const mix=(a,b,t)=>a+(b-a)*t;
function flyingBottle(width,height,from,to,amount,p){
  const dir=to.x>(width+(wide(width,height) ? 138 : 0))/2 ? 1 : -1;
  const approach=ease(clamp(p/.26)),leave=ease(clamp((p-.73)/.27));
  const flight=approach-leave;
  const startY=from.y-from.w*(.13*(1-leave));
  const lip=to.y-to.w*1.3;
  const room=dir===1 ? to.x : width-to.x;
  const w=from.w*mix(1,Math.min(.93,room/(2.1*from.w),lip/(1.37*from.w)),flight);
  const angle=dir*angleFor(amount)*flight;
  const x=to.x-dir*.24*w*Math.cos(angle)+.02*w*Math.sin(angle);
  const y=lip-.24*w*Math.abs(Math.sin(angle))-.02*w*Math.cos(angle);
  return {angle,lip,slot:{w,x:mix(from.x,x,flight),y:mix(startY,y+w,flight)-Math.sin(Math.PI*flight)*.48*w}};
}

function petals(ctx,slot,p){
  const {x,y,w}=slot;
  for(let i=0;i<14;i++){
    const a=2*Math.PI*i/14;
    const dx=w*(.27+p*(.61+i%3*.1))*Math.cos(a);
    const dy=w*(.33+p*.75)*Math.sin(a)+w*.7*p*p;
    sparkle(ctx,x+dx,y-w*.8+dy,w*.095*Math.sin(Math.PI*p),i%3 ? '#ffe288' : '#ffede5');
  }
}

function notice(ctx,text,width,height){
  if(!text) return;
  const landscape=wide(width,height),left=landscape ? 138 : 0;
  const x=(width+left)/2,y=height-(landscape ? 21 : 84);
  const max=width-left-18;
  let font=Math.max(13,Math.min(17,max/26));
  ctx.font='650 '+font+'px system-ui';
  const measured=ctx.measureText(text).width;
  const span=Math.min(max-26,measured);
  font*=span/measured;
  ctx.beginPath();
  ctx.lineCap='round';
  ctx.lineWidth=30;
  ctx.strokeStyle='#062b37eb';
  ctx.moveTo(x-span/2,y);
  ctx.lineTo(x+span/2,y);
  ctx.stroke();
  ctx.font='650 '+font+'px system-ui';
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.fillStyle='#fff6cf';
  ctx.fillText(text,x,y);
}

export function view({canvas,get,change,canInteract,sound}){
  let s,screen,slots,width,height,drawBottle;
  let selected,target,plan,message,motion,frame,previous,ending;
  const still=document.createElement('canvas');
  const layer=still.getContext('2d');
  const back=get('nectar-undo');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');

  function status(){
    if(progress(s)[0]===s.size) return '';
    if(message) return t(message);
    if(target!=null) return t(follow);
    if(selected!=null) return t(choose);
    const useful=s.bottles.some((b,i)=>s.bottles.some((dest,j)=>{
      const n=pourSize(s,i,j);
      return n && (dest.length || n<b.length);
    }));
    if(!useful) return t(blocked);
    if(s.locks.some((_,i)=>locked(s,i))) return t(bud);
    if(!s.moves && s.size>=4) return t(mist);
    return t(s.moves ? align : pick);
  }

  function resize(){
    width=canvas.clientWidth;
    height=canvas.clientHeight;
    if(!width || !height) return;
    screen=fit(canvas,width,height);
    still.width=canvas.width;
    still.height=canvas.height;
    layer.setTransform(screen.ctx.getTransform());
    slots=layout(width,height,s.bottles.length);
    drawBottle=makeArt(slots[0].w);
    prepare();
    draw();
  }

  function standing(ctx,i,lift=0,bump=0){
    const slot=slots[i], b=s.bottles[i];
    const chosen=selected===i;
    const accent=chosen ? '#82ffdb' : i===target ? '#ffdc57' :
      target==null && selected!=null && pourSize(s,selected,i) ? '#adf9c1' : undefined;
    drawBottle(ctx,{...slot,x:slot.x+bump,y:slot.y-slot.w*lift},b,{
      accent,lock:locked(s,i) ? s.locks[i] : 0,flower:full(b) ? 1 : 0
    });
    if(target===i) arrow(ctx,slot);
  }

  // The backdrop, status and idle flasks are rasterized once per action.
  function prepare(){
    if(!screen) return;
    layer.clearRect(0,0,width,height);
    shelves(layer,slots);
    for(let i=0;i<slots.length;i++){
      if(motion && (motion.from===i || motion.to===i || motion.open?.includes(i))) continue;
      standing(layer,i,i===selected ? .13 : 0);
    }
    notice(layer,status(),width,height);
  }

  function pour(ctx,m,p){
    const {from,to,before,n,open}=m;
    const source=before[from],dest=before[to],slot=slots[to];
    const flow=clamp((p-.26)/.47),transfer=ease(clamp((flow-.06)/.9));
    const amount=source.length-n*ease(flow);
    const received=dest.length+n*transfer;
    const fly=flyingBottle(width,height,slots[from],slot,amount,p);
    const finish=clamp((p-.73)/.27);
    const flower=full(s.bottles[to]) ? Math.sin(finish*Math.PI*.63)*1.09 : 0;
    drawBottle(ctx,slot,s.bottles[to],{amount:received,flower});
    if(flow>0 && flow<1) stream(ctx,source.at(-1),slot.x,fly.lip,
      slot.y-slot.w+surfaceAt(received,0)*slot.w/100,slot.w,flow);
    for(const i of open) drawBottle(ctx,slots[i],s.bottles[i],{lock:s.locks[i],unfold:ease(finish)});
    drawBottle(ctx,fly.slot,flow<1 ? source : s.bottles[from],{angle:fly.angle,amount});
    if(flower) petals(ctx,slot,finish);
    for(const i of open) bee(ctx,{...slot,y:slot.y-slot.w},slots[i],ease(clamp((p-.63)/.37)));
  }

  function draw(){
    if(!screen) return;
    const {ctx}=screen;
    ctx.clearRect(0,0,width,height);
    ctx.drawImage(still,0,0,width,height);
    if(motion){
      const p=motion.elapsed/motion.duration;
      if(motion.kind==='pour') pour(ctx,motion,p);
      else if(motion.kind==='guide') bee(ctx,slots[selected],slots[target],ease(p));
      else if(motion.kind==='lift') standing(ctx,motion.from,.13*ease(p));
      else standing(ctx,motion.from,0,Math.sin(4*Math.PI*p)*(1-p)*6);
    }
    if(ending>.62){
      for(const [i,slot] of slots.entries()){
        if(full(s.bottles[i])) petals(ctx,slot,clamp((ending-.62)/.38));
      }
    }
  }

  function stop(){
    cancelAnimationFrame(frame);
    frame=previous=undefined;
  }

  function tick(now){
    frame=undefined;
    motion.elapsed+=Math.max(0,now-previous);
    previous=now;
    if(motion.elapsed>=motion.duration){
      motion=null;
      prepare();
    }
    draw();
    if(motion) frame=requestAnimationFrame(tick);
  }

  function sync(){
    stop();
    back.disabled=!canInteract() || !s.moves;
    if(target==null) delete canvas.dataset.target;
    else canvas.dataset.target=target;
    if(reduced.matches) motion=null;
    if(motion && canInteract()){
      previous=performance.now();
      frame=requestAnimationFrame(tick);
    }
    prepare();
    draw();
  }

  function clear(){
    stop();
    message=selected=target=motion=null;
  }

  back.onclick=()=>{
    if(!canInteract() || !s.moves) return;
    clear();
    plan=null;
    change(undo(s));
  };

  canvas.onpointerdown=e=>{
    if(!canInteract() || !e.isPrimary || !screen) return;
    const [x,y]=screen.point(e);
    const index=slots.findIndex((a,i)=>Math.abs(x-a.x)<=a.w*.65 &&
      y>=a.y-a.w*(i===selected ? 1.23 : 1.08) && y<=a.y+a.w*1.06);
    const from=selected;
    clear();
    if(index<0 || index===from) return sync();
    const n=from!=null && pourSize(s,from,index);
    if(n){
      const before=s.bottles.slice();
      before[from]=before[from].slice();
      before[index]=before[index].slice();
      const effect=play(s,from,index);
      const open=s.locks.flatMap((color,i)=>color && locked({...s,bottles:before},i) && !locked(s,i) ? [i] : []);
      if(plan?.[0]?.[0]===from && plan[0][1]===index) plan.shift();
      else plan=null;
      if(open.length) message=opened;
      else if(effect==='match') message=sealed;
      motion={kind:'pour',from,to:index,n,before,open,duration:610+n*52,elapsed:0};
      return change(effect,open.length ? 'unlock' : effect);
    }
    if(!s.bottles[index].length || locked(s,index) || full(s.bottles[index])){
      message=locked(s,index) ? bud : full(s.bottles[index]) ? done : pick;
      motion={kind:'bump',from:index,duration:210,elapsed:0};
      return change('arrowBump');
    }
    selected=index;
    motion={kind:'lift',from:index,duration:135,elapsed:0};
    sound('lift');
    sync();
  };

  return {
    start(record){
      clear();
      s=record;
      ending=plan=null;
      resize();
    },
    resize,sync,status,
    hint(){
      if(target!=null) return false;
      clear();
      plan??=solve(s);
      if(!plan?.length){
        message=blocked;
        sync();
        return false;
      }
      [selected,target]=plan[0];
      motion={kind:'guide',duration:475,elapsed:0};
      s.hints++;
    },
    endFrame(p){
      ending=p;
      if(motion){
        motion.elapsed=p*1100;
        if(motion.elapsed>=motion.duration){
          motion=null;
          prepare();
        }
      }
      draw();
    },
    dispose(){
      stop();
      screen=null;
    }
  };
}
