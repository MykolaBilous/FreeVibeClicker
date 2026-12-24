import {canvasSession} from '../../shared/canvas-session.js';
import {language,translator} from '../../shared/locale.js';
import {skyfleet,label} from './catalog.js';
import {controls,actions} from './guide.js';
import {painter} from './view.js';
import * as model from './model.js';

const ready=label('Торкнися мосту для оборони','Tap the bridge to defend');
const resume=label('Торкнися мосту, щоб продовжити','Tap the bridge to resume');
const steer=label('Наведи приціл на орду','Aim at the horde');
const wave=label('Хвиля {n}','Wave {n}');
const incoming=label('Ближній бій!','Melee!');
const boss=label('Полководець','Warlord');
const cleared=label('Хвилю відбито!','Wave cleared!');
const upgrade=label('Покращення зброї','Upgrade your bow');
const speedChange=label('{before} с → {after} с','{before} s → {after} s');
const speedLimit=label('Залп кожні 0,20 с','Volley every 0.20 s');
const target=label('Розбий варту полководця','Break the warlord’s guard');
const warning=label('Вийди з кола!','Leave the circle!');
const rage=label('Друга хвиля варти','Guard reinforcements');
const spoils={
  fire:label('Вогняні стріли · шкода ×3','Fire arrows · damage ×3'),
  double:label('Подвійний залп · темп ×2','Double volley · speed ×2'),
  shield:label('Щит на один удар','Shield for one hit'),
  block:label('Щит поглинув удар','Shield blocked a hit')
};
const duration={fall:25,spark:11,burst:54,strike:34,slash:16,damage:43,arrival:33,rage:48};

function view({canvas,get,canInteract,change,update}){
  const t=translator(skyfleet.resources);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const scene=painter(canvas,reduced,draw);
  let s,guide,drag,frame,previous,notice,until,ending=0,balance=0;
  const keys=new Set();
  const effects=[],events=[];
  const panel=get('legion-upgrade');
  for(const kind of model.perks) get('legion-'+kind).onclick=()=>{
    if(!canInteract() || !model.choose(s,kind)) return;
    until=effects.length=balance=0;
    change('match');
    canvas.focus({preventScroll:true});
  };
  canvas.tabIndex=-1;
  function showChoice(){
    panel.hidden=!s.upgrade || !canInteract();
    if(panel.hidden) return;
    get('hint').disabled=true;
    for(const kind of model.perks){
      const button=get('legion-'+kind);
      const rank=s.weapon[kind];
      button.disabled=rank>=model.maxRank;
      button.querySelector('strong').textContent=button.disabled ? 'MAX' : rank+' → '+(rank+1);
      if(kind==='speed'){
        const seconds=n=>(model.volleyTicks(n)/60).toFixed(2).replace('.',language==='uk' ? ',' : '.');
        button.querySelector('small').textContent=button.disabled ? t(speedLimit) :
          t(speedChange,{before:seconds(rank),after:seconds(rank+1)});
      }
    }
  }
  const phase=()=>s.upgrade ? 'upgrade' : guide!=null ? 'hint' : !s.moves ? 'ready' :
    !s.archers ? 'loss' : s.passed===s.size ? 'win' : model.fighting(s) ? 'boss' : 'battle';
  function status(){
    if(s.upgrade) return upgrade;
    if(guide!=null) return resume;
    if(!s.moves) return ready;
    if(model.fighting(s)){
      if(model.threatened(s,s.x)) return warning;
      if(effects.some(e=>e.kind==='rage')) return rage;
      return target;
    }
    return s.tick<until ? notice : s.melee ? incoming : steer;
  }
  function draw(){
    if(!s) return;
    const data=canvas.dataset;
    if(data.phase!==phase()) data.phase=phase();
    const x=String(Math.round(s.x*100));
    if(data.aim!==x) data.aim=x;
    if(data.archers!==String(s.archers)) data.archers=s.archers;
    const n=Math.min(s.size,s.passed+(s.upgrade ? 0 : 1));
    if(data.wave!==String(n)) data.wave=n;
    if(data.melee!==String(s.melee)) data.melee=s.melee;
    const message=guide!=null || !s.moves || (model.fighting(s) && model.threatened(s,s.x)) ? t(status()) : '';
    const bonus=message || s.upgrade ? '' : s.melee ? t(incoming) :
      s.tick<until ? t(notice) : s.clear && s.waveAge>222 ? t(cleared) :
      s.waveAge<72 ? t(model.fighting(s) ? boss : wave,{n}) : '';
    scene.draw(s,effects,guide,message,ending,bonus);
  }
  function stop(){
    cancelAnimationFrame(frame);
    frame=previous=drag=null;
    keys.clear();
  }
  function sync(){
    draw();
    if(s.upgrade || !panel.hidden) showChoice();
    if(!canInteract() || !s.moves || guide!=null || s.upgrade) return stop();
    if(frame==null){
      previous??=performance.now();
      frame=requestAnimationFrame(tick);
    }
  }
  const pressed=(a,b)=>Number(keys.has(a)||keys.has(b));
  function tick(now){
    frame=null;
    if(!canInteract() || guide!=null) return stop();
    balance+=model.clamp(now-previous,0,100)*.06;
    previous=now;
    const last=s.tick,passed=s.passed,hits=s.hits,threat=model.threatened(s,s.x);
    const move=pressed('ArrowRight','KeyD')-pressed('ArrowLeft','KeyA');
    events.length=0;
    while(balance>=1){
      if(move) model.steer(s,s.x+move*.022);
      model.step(s,events);
      balance--;
    }
    let active=0;
    for(const e of effects){
      e.age+=s.tick-last;
      if(e.age<e.life) effects[active++]=e;
    }
    effects.length=active;
    let reward=false;
    for(const e of events){
      if(e.kind==='warning') continue;
      if(spoils[e.kind]){
        notice=spoils[e.kind];
        until=s.tick+79;
        reward=true;
      }
      if(reduced.matches && ['spark','fall','arrival'].includes(e.kind)) continue;
      e.age=0;
      e.life=duration[e.kind] ?? 45;
      effects.push(e);
    }
    if(passed!==s.passed || hits!==s.hits) change(hits===s.hits ? 'match' : 'place');
    else if(reward || threat!==model.threatened(s,s.x) || Math.floor(last/60)!==Math.floor(s.tick/60)){
      update(reward ? 'match' : undefined);
    }else sync();
  }
  function select(x){
    const first=!s.moves;
    const launch=first || guide!=null;
    guide=null;
    model.steer(s,x);
    if(launch) change('place');
  }
  canvas.onpointerdown=e=>{
    if(!s || s.upgrade || !canInteract() || drag || e.button!==0) return;
    const rect=canvas.getBoundingClientRect();
    drag={id:e.pointerId,left:rect.left};
    canvas.setPointerCapture(e.pointerId);
    select(scene.aim(e.clientX-drag.left));
  };
  canvas.onpointermove=e=>{
    if(drag?.id===e.pointerId && canInteract()) select(scene.aim(e.clientX-drag.left));
  };
  canvas.onpointercancel=canvas.onpointerup=canvas.onlostpointercapture=e=>{
    if(drag?.id===e.pointerId) drag=null;
  };
  function keydown(e){
    if(!s || s.upgrade || !canInteract() || e.altKey || e.ctrlKey || e.metaKey || e.repeat ||
      e.target.closest?.('input,select,textarea,[contenteditable]')) return;
    const move={ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1,Space:0}[e.code];
    if(move==null) return;
    e.preventDefault();
    keys.add(e.code);
    select(s.x+move*.035);
  }
  const keyup=e=>keys.delete(e.code);
  const blur=()=>keys.clear();
  window.addEventListener('keydown',keydown);
  window.addEventListener('keyup',keyup);
  window.addEventListener('blur',blur);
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
      if(get('level-tasks-toggle').getAttribute('aria-expanded')==='true') get('level-tasks-toggle').click();
      until=balance=ending=effects.length=0;
      resize();
    },
    resize,sync,status,
    endFrame(progress){ending=progress;draw();},
    hint(){guide=model.hint(s);},
    dispose(){
      stop();
      window.removeEventListener('keydown',keydown);
      window.removeEventListener('keyup',keyup);
      window.removeEventListener('blur',blur);
    }
  };
}

export const createSession=context=>canvasSession(context,{
  ...skyfleet,model,view,controls,actions,live:true,
  newFree:label('Нова битва','New battle'),
  result:label('Очки {points} · Рекорд {best}','Score {points} · Best {best}'),
  sizeLabel:label('Кількість хвиль','Number of waves'),
  goal:label('Відбити хвилі','Repel waves'),
  rating:label('Зірки','Stars'),
  icon:'M12 2 3 6v5q0 6 9 11 9-5 9-11V6ZM8 12l3 3 5-6',
  win:label('Міст утримано!','Bridge secured!'),
  loss:label('Легіон поліг','Legion fallen')
});
