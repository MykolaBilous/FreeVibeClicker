import {canvasSession} from '../../shared/canvas-session.js';
import {translator} from '../../shared/locale.js';
import {tide,label,resources} from './catalog.js';
import {controls} from './guide.js';
import * as model from './model.js';
import {renderer} from './view.js';
import {heraldry} from './art.js';

const drag=label('Проведи від синього порту до сусіднього','Drag from a blue port to a neighbor');
const aim=label('Обери сусіда · Флот {n}','Pick a neighbor · Fleet {n}');
const ready=label('Кораблів до цілі · {n}','Ships to send · {n}');
const blocked=label('Немає прямого шляху','No direct route');
const wait=label('Зачекай на поповнення','Wait for more ships');
const underway=label('Флот у дорозі','Fleet underway');
const battling=label('Зустрічний бій на морі','Fleets are fighting at sea');
const objective=label('Захопи порти суперників','Take the rival ports');
const suggested=label('Слідуй за стрілкою','Follow the arrow');
const portion=label('Відправити {n}% флоту','Send {n}% of the fleet');
const total=label('Сили флотів','Fleet strength');
const t=translator(resources);
// Scale only elapsed play time. Saved voyages and orders stay in game seconds.
const gameSecondsPerSecond=.5;

function view({canvas,get,change,update,canInteract,sound}){
  const board=renderer(canvas);
  const send=get('tide-send'), info=get('tide-info'), strength=get('tide-strength');
  const counts=[...strength.children];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let s, selected=[], target=-1, gesture, tip, owners, ripples=[], outcomes=[];
  let fraction=1, frame, timer, previous, savedAt;

  function status(){
    if(selected.length){
      const aiming=target>=0 && (selected.length>1 || target!==selected[0]);
      const sources=aiming ? selected.filter(i=>model.neighbors(s,i).includes(target)) : selected;
      if(!sources.length)return t(blocked);
      const n=sources.reduce((sum,i)=>sum+Math.floor(s.islands[i].units*fraction),0);
      return n ? t(aiming ? ready : aim,{n}) : t(wait);
    }
    if(!s.moves)return t(drag);
    if(tip)return t(suggested);
    if(s.fleets.some(f=>f.battleUntil))return t(battling);
    return t(s.fleets.some(f=>f.owner===1)?underway:objective);
  }
  function hud(){
    const text=status();
    if(info.textContent!==text)info.textContent=text;
    info.hidden=s.moves>0 && !tip && !selected.length;
    strength.hidden=!info.hidden;
    if(strength.hidden)return;
    const forces=[0,0,0,0,0];
    for(const p of s.islands)forces[p.owner]+=p.units;
    for(const f of s.fleets)forces[f.owner]+=f.units;
    counts.forEach((el,i)=>{
      el.hidden=i>s.enemies;
      const text=String(forces[i+1]);
      if(el.textContent!==text) el.textContent=text;
    });
  }
  function draw(){
    board.draw(selected,target,tip,ripples,outcomes,reduced.matches);
  }
  function resetInput(){
    gesture=null;
    selected=[];
    target=-1;
  }
  function stop(){
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    frame=timer=previous=null;
    resetInput();
  }
  function schedule(){
    if(!s.moves || frame!=null || timer!=null)return;
    previous??=performance.now();
    if(s.fleets.length || ripples.length || outcomes.length)frame=requestAnimationFrame(tick);
    else timer=setTimeout(()=>tick(performance.now()),200);
  }
  function tick(now){
    frame=timer=null;
    if(!canInteract())return stop();
    const dt=Math.min(.25,(now-previous)/1000)*gameSecondsPerSecond;
    previous=now;
    const sailing=s.fleets.length;
    const before=outcomes.length;
    model.advance(s,dt,outcomes);
    const settled=outcomes.length>before;
    for(let i=outcomes.length-1;i>=0;i--){
      if(s.time-outcomes[i].time>=model.battleDuration)outcomes.splice(i,1);
    }
    let cue;
    if(ripples.length)ripples=ripples.filter(r=>s.time-r.time<.58);
    for(let i=0;i<owners.length;i++){
      const owner=s.islands[i].owner;
      if(owners[i]===owner)continue;
      if(!reduced.matches)ripples.push({id:i,time:s.time});
      if(owner===1)cue='match';
      else if(owners[i]===1)cue='arrowBump';
      owners[i]=owner;
      if(selected.includes(i))selected=selected.filter(n=>n!==i);
      if(tip && (tip.from===i || tip.to===i))tip=null;
    }
    const [defeated,enemies]=model.progress(s);
    const impact=s.fleets.some(f=>f.battleUntil && f.battleUntil-model.battleDuration>s.time-dt+1e-9);
    if(cue || impact || settled || model.lost(s) || defeated===enemies || s.time-savedAt>=gameSecondsPerSecond){
      savedAt=s.time;
      update(cue || (impact ? 'arrowBump' : undefined));
    }else{
      if(!sailing || s.fleets.length!==sailing || Math.trunc(s.time*10)!==Math.trunc((s.time-dt)*10))hud();
      draw();
      schedule();
    }
  }
  function sync(){
    const active=canInteract();
    send.disabled=!active;
    if(!active)stop();
    send.setAttribute('aria-label',t(portion,{n:fraction*100}));
    hud();draw();
    if(active)schedule();
  }
  // Before the first order there is no animation loop to repaint a restored
  // surface. Keep the current level and its clock across a graphics reset.
  canvas.oncontextlost=stop;
  canvas.oncontextrestored=()=>{
    if(!s)return;
    board.start(s);
    sync();
  };
  function setFraction(n){
    fraction=n;
    get('tide-percent').textContent=n*100+'%';
    send.setAttribute('aria-pressed',String(n===.5));
    send.setAttribute('aria-label',t(portion,{n:n*100}));
  }
  send.onclick=()=>{
    if(!canInteract())return;
    setFraction(fraction===1 ? .5 : 1);
    sound('place');
    hud();
  };
  function point(event){
    return {x:event.clientX-gesture.rect.left,y:event.clientY-gesture.rect.top};
  }
  canvas.onpointerdown=e=>{
    if(!canInteract() || e.button!==0 || gesture)return;
    canvas.setPointerCapture(e.pointerId);
    gesture={id:e.pointerId,rect:canvas.getBoundingClientRect(),moved:false};
    const origin=gesture.origin=point(e);
    const i=gesture.start=board.hit(origin.x,origin.y);
    gesture.armed=selected.length>0;
    tip=null;
    if(!gesture.armed && s.islands[i]?.owner===1)selected=[i];
    target=gesture.armed && !selected.includes(i) ? i : -1;
    hud();draw();
  };
  canvas.onpointermove=e=>{
    if(gesture?.id!==e.pointerId || !canInteract())return;
    const pos=point(e);
    if(!gesture.moved && Math.hypot(pos.x-gesture.origin.x,pos.y-gesture.origin.y)<6)return;
    const moved=gesture.moved;
    gesture.moved=true;
    if(!selected.length)return;
    const next=board.hit(pos.x,pos.y);
    if(moved && target===next)return;
    target=next;
    if(s.islands[target]?.owner===1 && !selected.includes(target))selected.push(target);
    hud();
    if(frame==null)draw();
  };
  canvas.onpointerup=e=>{
    if(gesture?.id!==e.pointerId || !canInteract())return;
    const {x,y}=point(e);
    const to=board.hit(x,y);
    const keep=!gesture.moved && !gesture.armed && selected[0]===to;
    const sources=selected;
    resetInput();
    if(keep)selected=sources;
    else if(sources.length && model.dispatch(s,sources,to,fraction)){
      // A new order wakes the idle timer immediately for the first ship.
      clearTimeout(timer);timer=null;
      if(frame==null)previous=performance.now();
      return change('place');
    }else if(to>=0 && sources.length && !sources.some(i=>model.neighbors(s,i).includes(to))){
      // Leave the legal destinations lit so the player can correct a missed order.
      selected=sources.filter(i=>i!==to);
      if(selected.length)target=to;
    }
    hud();draw();
  };
  canvas.onlostpointercapture=canvas.onpointercancel=e=>{
    if(gesture?.id!==e.pointerId)return;
    resetInput();hud();draw();
  };
  return {
    start(record){
      stop();s=record;
      owners=s.islands.map(p=>p.owner);
      ripples=[];outcomes=[];savedAt=s.time;
      tip=!s.moves && s.level<=2?model.suggestion(s):null;
      setFraction(1);
      board.start(s);
    },
    resize(){
      if(!board.resize())return;
      resetInput();hud();draw();
    },
    hint(){
      resetInput();
      tip=model.suggestion(s);
      if(!tip){hud();draw();return false;}
    },
    sync,status,dispose:stop
  };
}

export const createSession=context=>canvasSession(context,{
  ...tide,model,view,controls,live:true,
  actions:`<div class="tide-readout">
      <span id="tide-info"></span>
      <div id="tide-strength" aria-label="${total}" hidden>${heraldry.slice(1).map(([light,main])=>
        `<span style="--flag:${main};--trim:${light}"></span>`).join('')}</div>
    </div>
    <button type="button" id="tide-send">
      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M2 17h20l-5 5H6zm10-2H2L12 2zm3 0V5l7 10Z" fill="currentColor"/></svg>
      <span id="tide-percent"></span>
    </button>`,
  sizeLabel:label('Кількість островів','Island count'),
  goal:label('Здолати суперників','Defeat rivals'),
  rating:label('Накази ★★★','Orders ★★★'),
  icon:'M4 22V3m0 1q4-3 8 0t8 0v10q-4 3-8 0t-8 0',
  newFree:label('Новий архіпелаг','New archipelago'),
  win:label('Архіпелаг твій!','The islands are yours!'),
  loss:label('Флот розбито','Fleet defeated')
});
