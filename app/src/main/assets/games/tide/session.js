import {canvasSession} from '../../shared/canvas-session.js';
import {translator} from '../../shared/locale.js';
import {tide,label,resources} from './catalog.js';
import {controls} from './guide.js';
import * as model from './model.js';
import {renderer} from './view.js';
import {heraldry} from './art.js';

const drag=label('Проведи від синього порту до цілі','Drag from your blue port to a target');
const aim=label('Обери ціль · Флот {n}','Choose a target · Fleet {n}');
const wait=label('Зачекай на поповнення','Wait for more ships');
const underway=label('Флот у дорозі','Fleet underway');
const battling=label('Зустрічний бій на морі','Fleets are fighting at sea');
const objective=label('Захопи порти суперників','Take the rival ports');
const suggested=label('Слідуй за стрілкою','Follow the arrow');
const portion=label('Відправити {n}% флоту','Send {n}% of the fleet');
const total=label('Сили флотів','Fleet strength');
const t=translator(resources);

function view({canvas,get,change,update,canInteract,sound}){
  const board=renderer(canvas);
  const send=get('tide-send'), info=get('tide-info'), strength=get('tide-strength');
  const counts=[...strength.children];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let s, selected=[], target=-1, pointer, gesture, tip, owners, ripples=[], outcomes=[];
  let fraction=1, frame, timer, previous, savedAt;

  function status(){
    if(selected.length){
      const n=selected.reduce((sum,i)=>sum+(i===target ? 0 : Math.floor(s.islands[i].units*fraction)),0);
      return n ? t(aim,{n}) : t(wait);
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
    board.draw(selected,target,pointer,tip,ripples,outcomes,reduced.matches);
  }
  function resetInput(){
    gesture=pointer=null;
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
    const dt=Math.min(.25,(now-previous)/1000);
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
    if(cue || impact || settled || model.lost(s) || defeated===enemies || s.time-savedAt>=1){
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
    if(gesture.armed && !selected.includes(i))target=i;
    hud();draw();
  };
  canvas.onpointermove=e=>{
    if(gesture?.id!==e.pointerId || !canInteract())return;
    const pos=point(e);
    if(!gesture.moved && Math.hypot(pos.x-gesture.origin.x,pos.y-gesture.origin.y)<6)return;
    gesture.moved=true;
    if(!selected.length)return;
    pointer=pos;
    target=board.hit(pos.x,pos.y);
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
    resize(){resetInput();board.resize();hud();draw();},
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
