import {canvasSession} from '../../shared/canvas-session.js';
import {translator} from '../../shared/locale.js';
import {prism,label} from './catalog.js';
import {controls} from './guide.js';
import {renderer} from './renderer.js';
import * as model from './model.js';

const launch=label('Утримуй для злету','Hold to launch');
const keyboard=label('Затисни пробіл для злету','Hold Space to launch');
const resume=label('Утримуй, щоб продовжити','Hold to continue');
const retry=label('Ще раз · утримуй для злету','Retry · hold to launch');
const checkpoint=label('Маяк · утримуй для злету','Beacon · hold to launch');
const fly=label('Тримай ↗   Відпусти ↘','Hold ↗   Release ↘');
const guided=label('Повільний політ · слідуй за лінією','Slow flight · follow the line');
const boosted=label('Прискорення','Speed boost');
const finish=label('Фініш!','Finish!');
const lost=label('Зіткнення','Crash');

function view({canvas,get,canInteract,change,update,sound}){
  const t=translator(prism.resources);
  const statusText=get('prism-status'),count=get('rating-count');
  const desktop=matchMedia('(hover:hover) and (pointer:fine)');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const scene=renderer(canvas,draw);
  const trail=[],bursts=[];
  let s,track,frame,previous,running,pointer,space,impact,ending;
  function status(){
    if(s.lost) return lost;
    if(s.x>=s.finish) return finish;
    if(!running){
      if(s.x>s.checkpoint) return resume;
      if(s.crashes) return s.checkpoint ? checkpoint : retry;
      return desktop.matches ? keyboard : launch;
    }
    return s.slow ? guided : s.boost ? boosted : fly;
  }
  function draw(){
    if(s) scene.draw(impact ?? s,trail,bursts,ending);
  }
  function resize(){
    scene.resize(s,track);
    draw();
  }
  function resetTrail(){
    trail.length=0;
    if(!s.x) trail.push({x:-160,y:s.y},{x:-94,y:s.y-66},{x:-40,y:s.y+40});
    trail.push({x:s.x,y:s.y});
  }
  function stop(){
    cancelAnimationFrame(frame);
    frame=previous=pointer=impact=null;
    running=space=false;
    bursts.length=0;
  }
  function schedule(){
    if(frame!=null || (!running && !impact) || !canInteract()) return;
    previous??=performance.now();
    frame=requestAnimationFrame(tick);
  }
  function sync(){
    if(!canInteract()){
      if(impact) resetTrail();
      stop();
    }
    const text=t(status());
    if(statusText.textContent!==text) statusText.textContent=text;
    const rating=s.coins+' / '+s.target;
    if(count.textContent!==rating) count.textContent=rating;
    get('hint').disabled=!canInteract() || s.slow>0;
    draw();
    schedule();
  }
  let cue;
  function event(type,x,y){
    if(type==='crash'){
      running=false;
      pointer=null;
      space=false;
      cue='arrowBump';
      bursts.length=0;
      if(!reduced.matches && !s.lost) impact={...s,x,y,lost:true,age:0};
      else if(!s.lost) resetTrail();
    }else if(type==='coin') cue='lockTick';
    else if(type==='beacon') cue='match';
    else if(type==='boost') cue='arrowRelease';
    if(!reduced.matches) bursts.push({x,y,age:0,
      color:type==='coin' ? '#ffde64' : type==='crash' ? '#ff627b' : '#76fffb'});
  }
  function tick(now){
    frame=null;
    if(!canInteract()) return stop();
    const dt=Math.max(0,Math.min(.06,(now-previous)/1000));
    previous=now;
    for(let i=bursts.length-1;i>=0;i--){
      if((bursts[i].age+=dt/.32)>=1) bursts.splice(i,1);
    }
    if(impact){
      if((impact.age+=dt)>=.28){
        impact=previous=null;
        resetTrail();
      }
      draw();schedule();
      return;
    }
    cue=null;
    const percent=model.progress(s)[0],slow=!!s.slow,boost=!!s.boost;
    const up=space || pointer!=null;
    if(up!==s.up) trail.push({x:s.x,y:s.y});
    while(trail.length>1 && trail[1].x<s.x-360) trail.shift();
    model.advance(s,track,dt,up,event);
    if(!running || s.x>=s.finish) change(cue);
    else if(cue || percent!==model.progress(s)[0] || slow!==!!s.slow || boost!==!!s.boost) update(cue);
    else {draw();schedule();}
  }
  function press(){
    s.moves++;
    if(running) return;
    if(impact) resetTrail();
    impact=null;
    previous=performance.now();
    running=true;
    sound('arrowRelease');
    update();
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0 || pointer!=null || !canInteract()) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    pointer=e.pointerId;
    press();
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if(pointer===e.pointerId) pointer=null;
  };
  function keyDown(e){
    if(e.code!=='Space' || e.ctrlKey || e.metaKey || e.altKey || !s || !canInteract()) return;
    e.preventDefault();
    if(!e.repeat && !space){space=true;press();}
  }
  function keyUp(e){if(e.code==='Space') space=false;}
  function blur(){
    if(running || impact){stop();sync();}
  }
  window.addEventListener('keydown',keyDown);
  window.addEventListener('keyup',keyUp);
  window.addEventListener('blur',blur);
  return {
    start(state){
      stop();
      s=state;
      track=model.course(s);
      ending=0;
      resetTrail();
      resize();
    },
    hint:()=>model.hint(s),resize,sync,status,
    endFrame(progress){ending=progress;draw();},
    dispose(){
      stop();
      s=null;
      window.removeEventListener('keydown',keyDown);
      window.removeEventListener('keyup',keyUp);
      window.removeEventListener('blur',blur);
    }
  };
}

export const createSession=context=>canvasSession(context,{
  ...prism,model,view,controls,live:true,
  actions:'<span id="prism-status" aria-hidden="true"></span>',
  goal:label('Пройдено, %','Course, %'),
  rating:label('Монети для ★','Coins for ★'),
  icon:'M4 21V3h16l-3 5 3 5H4M9 3v10m5-10v10M4 8h13',
  sizeLabel:label('Кількість ділянок','Sections'),
  newFree:label('Нова траса','New course'),
  win:label('Трасу пройдено!','Course cleared!'),loss:lost
});
