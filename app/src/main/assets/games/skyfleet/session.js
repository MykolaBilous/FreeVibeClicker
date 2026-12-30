import {canvasSession} from '../../shared/canvas-session.js';
import {language,translator} from '../../shared/locale.js';
import {skyfleet,label} from './catalog.js';
import {controls,weaponNames} from './guide.js';
import {painter} from './view.js';
import * as model from './model.js';

const ready=label('Збери 28 зліва й веди в центр','Get 28 on the left, then center');
const resume=label('Торкнися мосту, щоб продовжити','Tap the bridge to resume');
const steer=label('Стримуй орду в центрі','Hold the center');
const returnToCenter=label('Повернись у центр!','Return to the center!');
const wave=label('Хвиля {n}','Wave {n}');
const incoming=label('Ближній бій!','Melee!');
const boss=label('Полководець','Warlord');
const rally=label('Збери легіон','Gather your legion');
const sides=label('Розбий бочку','Break a barrel');
const aimWeapon=label('Обери зброю','Pick a weapon');
const casting=label('Зірви виклик!','Stop the ritual!');
const target=label('Цілься в полководця','Aim at the warlord');
const guards=label('Добий варту!','Clear guards!');
const warning=label('Замах! Тримай центр!','Melee! Hold the center!');
const win=label('Міст утримано!','Bridge secured!');
const loss=label('Легіон поліг','Legion fallen');
const spoils={
  power:label('Скорпіон · Ранг {n}','Scorpion · Rank {n}'),
  speed:label('Самостріл · Ранг {n}','Repeater · Rank {n}'),
  pierce:label('Баліста · Ранг {n}','Ballista · Rank {n}'),
  join:label('Лучники · +{n}','Archers · +{n}'),
  summon:label('Підмога орді!','More undead!'),
  fire:label('Вогонь · Шкода ×3','Fire · Damage ×3'),
  double:label('Залп · Темп ×2','Volley · Speed ×2'),
  shield:label('Щитоносці · Блок','Guards · Block'),
  block:label('Щит спрацював','Hit blocked'),
  horn:label('Сурма · Відсіч','Horn · Knockback'),
  rage:label('Полководець · Лють','Warlord · Enraged')
};
const duration={fall:25,guard:16,spark:11,burst:54,blast:19,strike:34,slash:16,damage:43,arrival:33,rage:48,miss:18,summon:36,horn:40};

function view({canvas,get,canInteract,change,update,sound}){
  const t=translator(skyfleet.resources);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const scene=painter(canvas,reduced,draw);
  let s,guide,drag,frame,previous,notice,until,ending=0,balance=0;
  let nextVolley,nextImpact,nextSummon,nextRecruit;
  const keys=new Set();
  const effects=[],events=[];
  function translateNames(){
    return Object.fromEntries(Object.entries(weaponNames).map(([id,name])=>[id,t(name)]));
  }
  let locale=language,names=translateNames();
  const phase=()=>guide!=null ? 'hint' : !s.moves ? 'ready' :
    !s.archers ? 'loss' : s.passed===s.size ? 'win' : model.fighting(s) ? 'boss' : 'battle';
  function instruction(){
    if(guide!=null) return resume;
    if(!s.moves) return s.gifts.some(model.standards) ? ready : sides;
    if(!s.archers || s.passed===s.size) return '';
    if(model.fighting(s) && s.boss.attack>0) return warning;
    const side=model.lane(s.x);
    if(side && (s.melee || !s.gifts.some(g=>!g.taken && model.lane(g.x)===side))) return returnToCenter;
    return '';
  }
  function banner(){
    if(guide!=null || !s.archers || s.passed===s.size) return '';
    if(!s.moves) return t(s.gifts.some(model.standards) ? rally : sides);
    if(model.fighting(s) && s.units.length && s.waveAge<100) return t(guards);
    if(s.tick<until) return t(spoils[notice.kind],{n:notice.rank ?? notice.value});
    if(s.melee) return t(incoming);
    if(s.waveAge<72){
      if(model.fighting(s)) return t(boss);
      if(s.gifts.some(g=>!g.taken && model.weaponBarrel(g))) return t(aimWeapon);
      return t(wave,{n:s.passed+1});
    }
    return s.units.some(u=>u.cast>0) ? t(casting) : '';
  }
  function status(){
    if(!s.archers) return loss;
    if(s.passed===s.size) return win;
    return instruction() || banner() || (model.fighting(s) ? target : steer);
  }
  function draw(){
    if(!s) return;
    if(language!==locale){locale=language;names=translateNames();}
    const data=canvas.dataset;
    const current=phase(),side=String(model.lane(s.x));
    if(data.phase!==current) data.phase=current;
    if(data.lane!==side) data.lane=side;
    if(data.armament!==s.armament) data.armament=s.armament;
    const x=String(Math.round(s.x*100));
    if(data.aim!==x) data.aim=x;
    if(data.archers!==String(s.archers)) data.archers=s.archers;
    const n=Math.min(s.size,s.passed+1);
    if(data.wave!==String(n)) data.wave=n;
    if(data.melee!==String(s.melee)) data.melee=s.melee;
    scene.draw(s,effects,guide,t(instruction()),ending,banner(),names);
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
    const last=s.tick,passed=s.passed,hits=s.hits,previousCue=instruction();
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
    let reward=false,impact;
    for(const e of events){
      if(e.kind==='volley'){
        if(s.tick>=nextVolley){sound('volley');nextVolley=s.tick+8;}
        continue;
      }
      // One impact for a cluster of arrows, with priority for explosive bolts.
      if(e.kind==='blast') impact='blast';
      else if(e.kind==='spark' || e.kind==='fall' || e.kind==='guard') impact??='hit';
      // The counter and the joining archer update on every pickup. Group
      // the confirmation sound and save writes during a continuous run.
      if(e.standard && e.kind==='join'){
        if(s.tick>=nextRecruit || !s.gifts.some(g=>model.standards(g) && !g.taken)){
          reward=true;
          nextRecruit=s.tick+model.standardTicks*5;
        }
        if(!reduced.matches){
          e.age=0;
          e.life=model.standardTicks;
          effects.push(e);
        }
        continue;
      }
      if(spoils[e.kind]){
        notice=e;
        until=s.tick+(e.rank ? 94 : 68);
        if(e.kind!=='summon' && e.kind!=='rage') reward=true;
        else if(s.tick>=nextSummon){sound('boss');nextSummon=s.tick+60;}
      }
      if(reduced.matches && ['spark','fall','arrival'].includes(e.kind)) continue;
      e.age=0;
      e.life=e.rank ? 39 : duration[e.kind] ?? 45;
      effects.push(e);
    }
    if(hits!==s.hits) return change('place','damage');
    if(passed!==s.passed) return change('match',model.fighting(s) ? 'boss' : 'match');
    if(reward) return update('match');
    if(impact && s.tick>=nextImpact){sound(impact);nextImpact=s.tick+9;}
    if(previousCue!==instruction() || Math.floor(last/60)!==Math.floor(s.tick/60)) update();
    else sync();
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
    drag={id:e.pointerId,left:rect.left,top:rect.top};
    canvas.setPointerCapture(e.pointerId);
    select(scene.aim(e.clientX-drag.left,e.clientY-drag.top));
  };
  canvas.onpointermove=e=>{
    if(drag?.id===e.pointerId && canInteract()) select(scene.aim(e.clientX-drag.left,e.clientY-drag.top));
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
      nextVolley=nextImpact=nextSummon=nextRecruit=0;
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
  goal:label('Хвилі й фінал','Waves and finale'),
  rating:label('Зірки','Stars'),
  icon:'M12 2 3 6v5q0 6 9 11 9-5 9-11V6ZM8 12l3 3 5-6',
  win,loss
});
