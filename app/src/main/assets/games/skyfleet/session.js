import {canvasSession} from '../../shared/canvas-session.js';
import {language,translator} from '../../shared/locale.js';
import {skyfleet,label} from './catalog.js';
import {controls,weaponNames} from './guide.js';
import {painter} from './view.js';
import * as model from './model.js';

const ready=label('Торкнися мосту для оборони','Tap the bridge to defend');
const resume=label('Торкнися мосту, щоб продовжити','Tap the bridge to resume');
const steer=label('Наведи приціл на орду','Aim at the horde');
const wave=label('Хвиля {n}','Wave {n}');
const incoming=label('Ближній бій!','Melee!');
const boss=label('Полководець','Warlord');
const cleared=label('Хвилю відбито!','Wave cleared!');
const aimWeapon=label('Зброя · Розбий бочку','Weapon · Break a barrel');
const casting=label('Зірви виклик!','Stop the ritual!');
const target=label('Розбий варту полководця','Break the warlord’s guard');
const warning=label('Вийди з кола!','Leave the circle!');
const rage=label('Друга хвиля варти','Guard reinforcements');
const spoils={
  power:label('Сила · Ранг {n}','Power · Rank {n}'),
  speed:label('Темп · Ранг {n}','Speed · Rank {n}'),
  pierce:label('Пробиття · Ранг {n}','Piercing · Rank {n}'),
  dodge:label('Вчасне ухилення · Залп ×2','Perfect dodge · Volley ×2'),
  summon:label('Нова варта!','Guards summoned!'),
  fire:label('Вогняні стріли · шкода ×3','Fire arrows · damage ×3'),
  double:label('Подвійний залп · темп ×2','Double volley · speed ×2'),
  shield:label('Щит на один удар','Shield for one hit'),
  block:label('Щит поглинув удар','Shield blocked a hit')
};
const duration={fall:25,spark:11,burst:54,strike:34,slash:16,damage:43,arrival:33,rage:48,miss:18,summon:36,dodge:32};

function view({canvas,get,canInteract,change,update}){
  const t=translator(skyfleet.resources);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const scene=painter(canvas,reduced,draw);
  let s,guide,drag,frame,previous,notice,until,ending=0,balance=0;
  const keys=new Set();
  const effects=[],events=[];
  let locale=language,names=weaponNames.map(name=>t(name));
  const phase=()=>guide!=null ? 'hint' : !s.moves ? 'ready' :
    !s.archers ? 'loss' : s.passed===s.size ? 'win' : model.fighting(s) ? 'boss' : 'battle';
  function status(){
    if(guide!=null) return resume;
    if(!s.moves) return ready;
    if(model.fighting(s) && model.threatened(s,s.x)) return warning;
    if(s.tick<until) return notice;
    if(model.fighting(s)){
      if(effects.some(e=>e.kind==='rage')) return rage;
      return target;
    }
    if(s.melee) return incoming;
    if(s.gifts.some(g=>!g.taken && model.weaponBarrel(g))) return aimWeapon;
    return s.units.some(u=>u.cast>0) ? casting : steer;
  }
  function draw(){
    if(!s) return;
    if(language!==locale){locale=language;names=weaponNames.map(name=>t(name));}
    const data=canvas.dataset;
    if(data.phase!==phase()) data.phase=phase();
    const x=String(Math.round(s.x*100));
    if(data.aim!==x) data.aim=x;
    if(data.archers!==String(s.archers)) data.archers=s.archers;
    const n=Math.min(s.size,s.passed+1);
    if(data.wave!==String(n)) data.wave=n;
    if(data.melee!==String(s.melee)) data.melee=s.melee;
    const message=guide!=null || !s.moves || (model.fighting(s) && model.threatened(s,s.x)) ? t(status()) : '';
    const call=message ? null : status();
    const bonus=message ? '' : call!==steer && call!==target ? t(call) :
      s.clear ? t(cleared) : s.waveAge<72 ? t(model.fighting(s) ? boss : wave,{n}) : '';
    scene.draw(s,effects,guide,message,ending,bonus,names);
  }
  function stop(){
    cancelAnimationFrame(frame);
    frame=previous=drag=null;
    keys.clear();
  }
  function sync(){
    draw();
    if(!canInteract() || !s.moves || guide!=null) return stop();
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
        notice=t(spoils[e.kind],{n:e.rank});
        until=s.tick+(e.rank ? 94 : 68);
        if(e.kind!=='summon') reward=true;
      }
      if(reduced.matches && ['spark','fall','arrival'].includes(e.kind)) continue;
      e.age=0;
      e.life=e.rank ? 39 : duration[e.kind] ?? 45;
      effects.push(e);
    }
    if(passed!==s.passed) until=0;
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
    if(!s || !canInteract() || drag || e.button!==0) return;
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
    if(!s || !canInteract() || e.altKey || e.ctrlKey || e.metaKey || e.repeat ||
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
  ...skyfleet,model,view,controls,live:true,
  newFree:label('Нова битва','New battle'),
  result:label('Очки {points} · Рекорд {best}','Score {points} · Best {best}'),
  sizeLabel:label('Кількість хвиль','Number of waves'),
  goal:label('Відбити хвилі','Repel waves'),
  rating:label('Зірки','Stars'),
  icon:'M12 2 3 6v5q0 6 9 11 9-5 9-11V6ZM8 12l3 3 5-6',
  win:label('Міст утримано!','Bridge secured!'),
  loss:label('Легіон поліг','Legion fallen')
});
