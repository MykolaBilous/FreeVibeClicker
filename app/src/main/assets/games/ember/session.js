import {freshSeed} from '../../random.js';
import {canvasSession} from '../../shared/canvas-session.js';
import {language,translator} from '../../shared/locale.js';
import {showDialog} from '../../shared/dialogs.js';
import {bindCollection,relics,summaries} from './relics.js';
import {bindRoster,bossNames,freeFields,loadout,readFreeOptions,unlockNotice} from './roster.js';
import {ember,label} from './catalog.js';
import {controls,choices,dashButton,fusionText} from './markup.js';
import {recipes} from './powers.js';
import {painter} from './art.js';
import {effectLife,limitEffects} from './effects.js';
import * as model from './model.js';

const ready=label('Веди пальцем, щоб почати рух','Drag to move and start hunting');
const hunt=label('Збирай блакитні кристали','Collect blue crystals');
const guide=label('Торкнися поля, щоб продовжити','Tap the field to continue');
const upgrade=label('Обери підсилення','Choose an upgrade');
const bossSlain=label('Боса здолано · Бій триває','Boss defeated · Keep fighting');
const survive=label('До боса {time}','Boss in {time}');
const wave=label('Хвиля {n} / {max}','Wave {n} / {max}');
const shrine=label('Святиня · Зцілення й тяжіння','Shrine · Healing and attraction');
const warning=label('Наближається бос','A boss approaches');
const found=label('У колекції · {name}','Unlocked · {name}');
const reborn=label('Серце фенікса · +30','Phoenix heart · +30');
const fury=label('{name} · Фаза {n}','{name} · Phase {n}');
const fire=label('Жарина · 6 залпів','Ember · 6 volleys');
const collect=label('Підбери жарину!','Grab the ember!');
const wardens={
  maul:label('Вартовий · Вогняний лицар','Warden · Flame knight'),
  reaper:label('Вартовий · Жнець','Warden · Reaper'),
  oracle:label('Вартовий · Оракул','Warden · Oracle')
};
const dodge=label('Вогняна відповідь','Fire counter');
const win=label('Ніч пережито!','Night survived!');
const loss=label('Жарина згасла','The ember faded');
const spells={chain:'chain',frostRay:'ice',lance:'chain',frost:'ice',
  tide:'nova',prism:'ice',bell:'ward',raven:'shot',lotus:'nova',comet:'nova',scythe:'shot',swarm:'chain',
  fan:'shot',quake:'nova',vine:'chain',sun:'nova',void:'nova',spirit:'chain',
  nova:'nova',meteor:'nova',radiance:'nova',sweep:'nova',volley:'nova',blast:'nova'};
const notices={arrival:'boss',phase:'boss',warden:'boss',victory:'match',blaze:'match',ward:'ward'};

function view(options){
  const {canvas,get,canInteract,change,update,campaign,sound}=options;
  const t=translator(ember.resources);
  const refresh=bindCollection(options,t,showDialog,()=>s);
  const refreshRoster=bindRoster(options,t);
  let linkLanguage=language;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const art=painter(canvas,()=>{if(s) draw();},reduced);
  const panel=choices(canvas,t,accept);
  const dashControl=dashButton(canvas,t,triggerDash);
  const keys=new Set(),effects=[],events=[];
  let s,stick,frame,previous,balance,ending,marked,toast,until,lift;
  let nextAttack,nextImpact,previousLevel,relicUntil;
  const axis=(a,b)=>Number(keys.has(a)||keys.has(b));
  const inputX=()=>stick ? stick.dx : axis('KeyD','ArrowRight')-axis('KeyA','ArrowLeft');
  const inputY=()=>stick ? stick.dy : axis('KeyS','ArrowDown')-axis('KeyW','ArrowUp');
  function showEffect(e){
    e.age=0;
    e.life=effectLife(e);
    effects.push(e);
  }
  function track(){
    const earned=model.achievements(s,campaign.collection);
    if(!earned.length) return false;
    refresh();
    toast=t(found,{name:t(relics[earned[0]][0])});until=s.tick+108;
    return true;
  }
  function pickup(){
    relicUntil=s.tick+174;
    showEffect({kind:'upgrade',x:s.x,y:s.y,r:72});
  }
  const phase=()=>s.won?'win':model.lost(s)?'loss':s.offer.length?'offer':marked?'hint':
    !s.moves?'ready':s.boss?'boss':'run';
  const toBoss=()=>s.endless ? model.bossInterval-s.tick%model.bossInterval : model.bossTime(s)-s.tick;
  function status(){
    if(s.won || model.lost(s)) return t(s.won?win:loss);
    if(s.offer.length) return t(upgrade);
    if(marked) return t(guide);
    if(!s.moves) return loadout(s,t)+'\n'+t(ready);
    if(s.tick<relicUntil){
      const id=s.relics.at(-1);
      return '+ '+t(relics[id][0])+'\n'+t(summaries[id]);
    }
    if(s.tick<until) return t(toast);
    if(s.boss) return t(bossNames[s.enemies.find(e=>e.kind==='boss').form??'demon']);
    if(toBoss()<=150) return t(warning);
    if(s.tick<115) return t(hunt);
    if(s.endless){
      const seconds=Math.ceil(toBoss()/60);
      return t(survive,{time:Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')});
    }
    return t(wave,{n:model.wave(s),max:s.size});
  }
  function draw(){
    const data=canvas.dataset;
    if(data.phase!==phase()) data.phase=phase();
    if(data.stick!==String(!!stick)) data.stick=String(!!stick);
    dashControl(!s.offer.length && !s.won && !model.lost(s) && !marked,
      Math.ceil(Math.max(s.dashCooldown,s.dashTicks)/60),language);
    const prompt=!s.moves || marked || s.tick<until || s.tick<relicUntil || s.tick<100 ||
      s.tick%model.period(s)<82 || !s.boss && toBoss()<=150;
    art.draw(s,effects,stick,marked,prompt && !s.offer.length && !ending ? status() : '',ending);
  }
  function stop(keepDirection=false){
    cancelAnimationFrame(frame);
    frame=previous=lift=null;
    if(!keepDirection) release();
  }
  function animate(){
    draw();
    if(frame==null && canInteract() && s.moves && !s.offer.length && !marked){
      previous??=performance.now();
      frame=requestAnimationFrame(tick);
    }
  }
  function sync(){
    if(linkLanguage!==language){linkLanguage=language;refresh();refreshRoster();}
    if(s.won && campaign.completed>previousLevel){
      const notice=unlockNotice(campaign.completed,t);
      if(notice) get('game-result').append(document.createElement('br'),notice);
    }
    const active=canInteract();
    if(!active || s.offer.length || marked) stop(active && !!s.offer.length);
    get('hint').disabled=!active || !!s.offer.length || marked;
    panel(s,active);
    animate();
  }
  function tick(now){
    frame=null;
    if(!canInteract() || s.offer.length || marked) return stop();
    const dx=inputX(),dy=inputY();
    const before=s.tick,guard=s.guard,hits=s.hits,held=s.relics.length;
    balance+=model.clamp(now-previous,0,100)*.06;
    // A queued frame may be timestamped before the card was released.
    previous=Math.max(previous,now);
    events.length=0;
    while(balance>=1){
      balance--;
      model.step(s,dx,dy,events);
      art.follow(s);
      if(s.won || model.lost(s) || s.offer.length){balance=0;break;}
    }
    for(let i=effects.length-1;i>=0;i--){
      const e=effects[i];
      e.age+=s.tick-before;
      if(e.age>=e.life) effects.splice(i,1);
    }
    // A single spell may strike dozens of enemies or pull in a trail of gems.
    let notice,attack,impact;
    for(const e of events){
      if(e.kind==='shot'){attack??='shot';continue;}
      attack=spells[e.kind] ?? attack;
      notice=notices[e.kind] ?? notice;
      // The splash confirms a kill without stacking impact sounds.
      if(e.kind==='hit' && !e.fatal) impact??='hit';
      if(e.kind==='xp') impact='xp';
      if(e.kind==='warden'){toast=wardens[e.form];until=s.tick+115;continue;}
      if(e.kind==='arrival'){toast=bossNames[e.form];until=s.tick+125;continue;}
      if(e.kind==='victory'){toast=bossSlain;until=s.tick+106;}
      if(e.kind==='counter'){toast=dodge;until=s.tick+50;}
      if(e.kind==='ember'){toast=collect;until=s.tick+110;}
      if(e.kind==='blaze'){toast=fire;until=s.tick+95;}
      if(e.kind==='ward' && e.r>100){toast=shrine;until=s.tick+80;}
      if(e.kind==='rebirth'){toast=reborn;until=s.tick+110;}
      if(e.kind==='phase'){toast=t(fury,{name:t(bossNames[e.form??'demon']),n:e.phase});until=s.tick+65;}
      if(reduced.matches && e.kind==='xp') continue;
      showEffect(e);
    }
    const picked=s.relics.length>held;
    if(picked) pickup();
    limitEffects(effects);
    const earned=(s.offer.length || s.won || model.lost(s) || Math.floor(before/15)!==Math.floor(s.tick/15)) && track();
    if(s.offer.length) return change('match',s.reward==='chest'?'chest':'match');
    if(s.won || model.lost(s)) return change();
    if(picked || earned) return change('match','ward');
    if(s.hits!==hits || s.guard>guard && s.guard>10) return change('arrowBump',s.hits!==hits?'arrowBump':'ward');
    if(notice) sound(notice);
    else {
      if(attack && s.tick>=nextAttack){
        sound(attack);
        nextAttack=s.tick+(attack==='shot'?6:10);
      }
      if(impact && s.tick>=nextImpact){sound(impact);nextImpact=s.tick+18;}
    }
    if(Math.floor(before/30)!==Math.floor(s.tick/30)) update();
    else animate();
  }
  function accept(index){
    if(!canInteract() || !s.offer.length) return;
    const id=s.offer[index],tier=s.chestSize,lastPick=s.chestLeft===1,held=s.relics.length;
    if(!model.choose(s,id,!inputX() && !inputY())) return;
    if(s.relics.length>held) pickup();
    const fusion=recipes.has(id);
    if(fusion || !tier) showEffect({kind:fusion?'fusion':'upgrade',x:s.x,y:s.y,r:fusion?118:66});
    if(lastPick) showEffect({kind:'treasure',tier,x:s.x,y:s.y,r:110});
    limitEffects(effects);
    if(!s.offer.length && (inputX() || inputY())){
      // Move on the first frame after the last card. Credit that step
      // against the next frame so the clock still runs at 60 ticks/s.
      balance=1;
      previous=performance.now()+1000/60;
    }
    track();
    if(fusion){toast=fusionText(id,t).name;until=s.tick+110;}
    const opening=s.reward==='chest' && s.chestLeft===s.chestSize;
    change('match',opening?'chest':fusion?'fusion':'pick');
  }
  function run(){
    if(!s.moves || marked){
      marked=false;
      model.start(s,campaign.collection);
      change('place');
    }else animate();
  }
  function triggerDash(dx=inputX(),dy=inputY()){
    if(!s || !canInteract() || s.offer.length || marked) return;
    if(!s.moves) model.start(s,campaign.collection);
    if(model.dash(s,dx,dy)) change('place','dash');
  }
  function positionStick(){
    const rect=canvas.getBoundingClientRect();
    stick.x=stick.startX-rect.left;
    stick.y=stick.startY-rect.top;
    stick.r=Math.min(49,Math.min(rect.width,rect.height)*.125);
  }
  canvas.onpointerdown=e=>{
    // Either thumb can take the free stick, even before the other one
    // releases an upgrade card. The draft still freezes simulation time.
    if(!s || !canInteract() || stick || e.button!==0) return;
    stick={id:e.pointerId,startX:e.clientX,startY:e.clientY,dx:0,dy:0};
    positionStick();
    canvas.setPointerCapture(e.pointerId);
    const tap=lift;
    lift=null;
    if(s.offer.length) return draw();
    if(tap && e.timeStamp-tap.time<230 && Math.hypot(tap.x-e.clientX,tap.y-e.clientY)<32){
      triggerDash(tap.dx,tap.dy);
    }else run();
  };
  canvas.onpointermove=e=>{
    if(stick?.id!==e.pointerId || !canInteract()) return;
    const dx=e.clientX-stick.startX,dy=e.clientY-stick.startY;
    const len=Math.max(stick.r,Math.hypot(dx,dy));
    stick.dx=dx/len;stick.dy=dy/len;
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if(stick?.id!==e.pointerId) return;
    if(e.type==='pointerup' && !s.offer.length && Math.hypot(stick.dx,stick.dy)>.3){
      lift={x:e.clientX,y:e.clientY,time:e.timeStamp,dx:stick.dx,dy:stick.dy};
    }
    stick=null;draw();
  };
  const movement=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
  function keydown(e){
    if(!s || !canInteract() || e.repeat || e.altKey || e.metaKey || e.ctrlKey) return;
    if(movement.includes(e.code)){
      e.preventDefault();
      keys.add(e.code);
      if(!s.offer.length) run();
    }else if(s.offer.length){
      if(['1','2','3'].includes(e.key)) accept(Number(e.key)-1);
    }else if(e.code==='Space'){
      e.preventDefault();
      triggerDash();
    }
  }
  const keyup=e=>keys.delete(e.code);
  const release=()=>{
    if(stick && canvas.hasPointerCapture(stick.id)) canvas.releasePointerCapture(stick.id);
    keys.clear();stick=lift=null;
  };
  window.addEventListener('keydown',keydown);
  window.addEventListener('keyup',keyup);
  window.addEventListener('blur',release);
  return {
    start(record){
      stop();
      s=record;
      previousLevel=campaign.completed;
      // Campaign stages have fixed maps, but a new attempt gets a fresh draw.
      // Explicit free-run seeds and resumed games retain their exact sequence.
      if(!s.moves && campaign.preferredMode!=='record' && !s.endless) s.random=freshSeed(s.random);
      marked=false;
      ending=balance=effects.length=until=relicUntil=0;
      nextAttack=nextImpact=0;
      art.reset(s);
      if(!s.endless && get('level-tasks-toggle').getAttribute('aria-expanded')==='true') get('level-tasks-toggle').click();
    },
    sync,status,
    resize(){if(stick) positionStick();art.resize();draw();},
    endFrame(progress){ending=progress;draw();},
    hint(){
      if(marked || s.offer.length) return false;
      s.hints++;
      marked=true;
    },
    dispose(){
      stop();art.dispose();s=null;
      window.removeEventListener('keydown',keydown);
      window.removeEventListener('keyup',keyup);
      window.removeEventListener('blur',release);
    }
  };
}

export const createSession=context=>canvasSession(context,{
  ...ember,model,view,controls,win,loss,live:true,
  endlessRecord:{
    description:label('Набери якомога більше очок за один забіг. Кожні 10 хвилин приходить бос. Після перемоги бій триває з усім спорядженням до поразки.','Score as many points as you can in one run. A boss arrives every 10 minutes. Keep your gear and fight on until you fall.'),
    score:label('Очки {points}','Score {points}'),unit:label('{points} оч.','{points} pts')
  },
  freeFields,readFreeOptions:()=>readFreeOptions(context.root),
  newFree:label('Новий забіг','New run'),
  result:label('Очки {points} · Рекорд {best}','Score {points} · Best {best}'),
  sizeLabel:label('Хвилі до боса','Waves before the boss'),
  goal:label('Хвилі й бос','Waves + boss'),
  rating:label('Удари й підказки','Hits + hints'),
  icon:'M3 3l5 1 12 12-4 4L4 8zM12 19l7-7m-2 5 5 5'
});
