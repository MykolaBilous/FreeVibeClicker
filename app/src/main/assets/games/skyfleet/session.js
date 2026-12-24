import {canvasSession} from '../../shared/canvas-session.js';
import {translator} from '../../shared/locale.js';
import {skyfleet,label} from './catalog.js';
import {controls} from './guide.js';
import {painter} from './view.js';
import * as model from './model.js';

const ready=label('Торкнися смуги, щоб злетіти','Tap a lane to take off');
const resume=label('Торкнися смуги, щоб продовжити','Tap a lane to continue');
const steer=label('Вибери браму й веди ескадру','Pick a gate and steer your fleet');
const target=label('Стріляй по дредноуту','Line up with the dreadnought');
const warning=label('Виходь із червоної смуги!','Leave the red lane!');

function view({canvas,canInteract,change,update}){
  const t=translator(skyfleet.resources);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const scene=painter(canvas,reduced);
  let s,guide,drag,frame,previous,ending=0,balance=0;
  const effects=[],events=[];
  const phase=()=>guide!=null ? 'hint' : !s.moves ? 'ready' :
    !s.ships ? 'loss' : s.passed===s.size ? 'win' : model.fighting(s) ? 'boss' : 'flight';
  function status(){
    if(guide!=null) return resume;
    if(!s.moves) return ready;
    if(model.fighting(s)) return s.boss.mask ? warning : target;
    return steer;
  }
  function draw(){
    const data=canvas.dataset;
    if(data.phase!==phase()) data.phase=phase();
    if(data.lane!==String(model.lane(s))) data.lane=model.lane(s);
    if(data.ships!==String(s.ships)) data.ships=s.ships;
    const message=guide!=null || !s.moves || (model.fighting(s) && s.ships) ? t(status()) : '';
    scene.draw(s,effects,guide,message,ending);
  }
  function stop(){
    cancelAnimationFrame(frame);
    frame=previous=drag=null;
  }
  function sync(){
    draw();
    if(!canInteract() || !s.moves || guide!=null) return stop();
    if(frame==null){
      previous??=performance.now();
      frame=requestAnimationFrame(tick);
    }
  }
  function tick(now){
    frame=null;
    if(!canInteract() || guide!=null) return stop();
    balance+=model.clamp(now-previous,0,100)*.06;
    previous=now;
    const last=s.tick,passed=s.passed,hits=s.hits,warning=s.boss.mask;
    events.length=0;
    while(balance>=1){
      model.step(s,events);
      balance--;
    }
    for(let i=effects.length-1;i>=0;i--){
      const e=effects[i];
      e.age+=s.tick-last;
      if(e.age>=e.life) effects.splice(i,1);
    }
    for(const e of events){
      if(e.kind==='arrival' || e.kind==='warning' || (reduced.matches && e.kind!=='beam')) continue;
      e.age=0;
      e.life=e.kind==='spark' ? 8 : e.kind==='beam' ? 14 : 32;
      effects.push(e);
    }
    if(passed!==s.passed || hits!==s.hits) change(hits===s.hits ? 'match' : 'place');
    else if(warning!==s.boss.mask || Math.floor(last/60)!==Math.floor(s.tick/60)) update();
    else sync();
  }
  function select(n){
    const launch=!s.moves || guide!=null;
    guide=null;
    model.steer(s,n);
    if(launch) change('place');
  }
  canvas.onpointerdown=e=>{
    if(!s || !canInteract() || drag || e.button!==0) return;
    const rect=canvas.getBoundingClientRect();
    drag={id:e.pointerId,left:rect.left};
    canvas.setPointerCapture(e.pointerId);
    select(scene.pointerLane(e.clientX-drag.left));
  };
  canvas.onpointermove=e=>{
    if(drag?.id===e.pointerId && canInteract()) select(scene.pointerLane(e.clientX-drag.left));
  };
  canvas.onpointercancel=canvas.onpointerup=canvas.onlostpointercapture=e=>{
    if(drag?.id===e.pointerId) drag=null;
  };
  function keydown(e){
    if(!s || !canInteract() || e.altKey || e.ctrlKey || e.metaKey || e.repeat ||
      e.target.closest?.('input,select,textarea,[contenteditable]')) return;
    const move={ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1,Space:0}[e.code];
    if(move==null) return;
    e.preventDefault();
    select(s.target+move);
  }
  window.addEventListener('keydown',keydown);
  function resize(){
    drag=null;
    scene.resize();
    draw();
  }
  return {
    start(record){
      stop();
      s=record;
      guide=null;
      balance=ending=effects.length=0;
      resize();
    },
    resize,sync,status,
    endFrame(progress){ending=progress;draw();},
    hint(){guide=model.hint(s);},
    dispose(){
      stop();
      window.removeEventListener('keydown',keydown);
    }
  };
}

export const createSession=context=>canvasSession(context,{
  ...skyfleet,model,view,controls,live:true,
  newFree:label('Новий політ','New flight'),
  result:label('Очки {points} · Рекорд {best}','Score {points} · Best {best}'),
  sizeLabel:label('Кількість хвиль','Number of waves'),
  goal:label('Пройти хвилі','Clear waves'),
  rating:label('Зірки','Stars'),
  icon:'M2 18L12 3l10 15-10-5Z',
  win:label('Дредноут збито!','Dreadnought down!'),
  loss:label('Ескадру втрачено','Fleet lost')
});
