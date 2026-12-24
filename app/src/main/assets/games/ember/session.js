import {canvasSession,fit} from '../../shared/canvas-session.js';
import {translator} from '../../shared/locale.js';
import {ember,label} from './catalog.js';
import {actions,controls,relicInfo,packTitle,burst} from './markup.js';
import {layout,painter} from './art.js';
import * as model from './model.js';

const rooms=[label('Склеп','Crypt'),label('Сад','Grove'),label('Руїни','Ruins')];
const throne=label('Трон','Throne');
const start=label('Змахни вгору до скрині','Swipe up towards the chest');
const chest=label('Ще крок угору до скрині','One more step up to the chest');
const key=label('Знайди золотий ключ','Find the golden key');
const exit=label('Брама відкрита! Іди на сходи','Gate open! Reach the stairs');
const danger=label('Ухились або зупини атаку!','Dodge or stop the attack!');
const pick=label('Обери реліквію','Choose a relic');
const king=label('Король попелу · {hp} / {max}','Ash King · {hp} / {max}');
const rage=label('Лють короля · {hp} / {max}','King’s fury · {hp} / {max}');
const duration=label('Діє до кінця забігу','Lasts until the end of this run');
const closePack=label('Закрий наплічник, щоб іти далі','Close your pack to continue');
const empty=label('Знайди скриню з реліквіями.','Find a chest to collect relics.');
const hint=label('Іди за стрілкою','Follow the arrow');
const shut=label('Спочатку підбери ключ','Pick up the key first');
const blocked=label('Шлях закрито','Path blocked');
const charge=label('Крок або удар дає 1 заряд','Step or strike to gain 1 charge');
const near=label('Підійди на 2 клітинки до ворога','Get within 2 tiles of a foe');
const flare=label('Спалах готовий!','Flare ready!');
const summary=label('Удар {power} · Спалах {fire} · Переможено {kills}','Strike {power} · Flare {fire} · Kills {kills}');
const win=label('Короля попелу здолано!','Ash King defeated!');
const loss=label('Жарина згасла','The ember faded');
const t=translator(ember.resources);

function element(root,name,id) {
  const el=document.createElement(name);
  if(id) el.id=id;
  root.append(el);
  return el;
}

function view({canvas,get,canInteract,change}){
  const art=painter();
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const bag=get('ember-pack'),wait=get('ember-wait'),flareButton=get('ember-flare');
  const pane=element(canvas.parentElement,'section','ember-pane');
  pane.setAttribute('aria-labelledby','ember-title');
  const header=element(pane,'h2','ember-title');
  const stats=element(pane,'p');
  const list=element(pane,'div','ember-relics');
  // A touch that opens the chest can dispatch a delayed click on the
  // newly exposed relic. Require a separate press to accept the offer.
  let pressed;
  list.onpointerdown=e=>{pressed=e.target.closest('button');};
  list.onpointercancel=()=>{pressed=null;};
  const rows=model.relics.map((id,i)=>{
    const item=element(list,'button','ember-choice-'+i);
    item.type='button';
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
    const path=document.createElementNS(svg.namespaceURI,'path');
    svg.append(path);item.append(svg);
    const words=element(item,'span'),name=element(words,'strong'),desc=element(words,'small');
    item.onclick=event=>{
      const accept=!event.detail || pressed===item;
      pressed=null;
      if(!accept) return;
      if(!canInteract() || !model.choose(s,s.offer[i])) return;
      animate({spark:true});
      change('match');
    };
    return {item,path,name,desc};
  });
  let s,board,grid,frame,motion,ending,mark,message,pack,down;
  const over=()=>s.won || model.lost(s);
  const playing=()=>canInteract() && !s.offer.length && !pack;
  function status(){
    if(over()) return t(s.won ? win : loss);
    if(pack) return t(closePack);
    if(s.offer.length) return t(duration);
    if(message) return t(message);
    if(mark!=null) return t(mark==='flare'?burst:hint);
    if(model.danger(s,s.pos)) return t(danger);
    const boss=s.enemies.find(e=>e.kind==='king');
    if(boss) return t(boss.rage ? rage : king,boss);
    if(!s.moves) return t(start);
    if(s.moves===1 && s.pos-model.width===s.chest) return t(chest);
    if(ready() && s.enemies.some(e=>model.inReach(s,e.pos))) return t(flare);
    return t(s.key>=0 ? key : exit);
  }
  function ready(){return s.charge===model.capacity(s);}
  function draw(){
    if(!board) return;
    const room=t(s.floor===s.size ? throne : rooms[s.theme])+'  '+s.floor+'/'+s.size;
    const p=motion ? Math.min(1,ending==null ? (performance.now()-motion.time)/420 : ending*(s.won ? 2.6 : 1.25)) : 1;
    art.draw(board.ctx,s,grid,status(),room,mark,motion,p,ending);
  }
  function stop(){
    cancelAnimationFrame(frame);
    motion=null;
  }
  function tick(){
    if(performance.now()-motion.time>=420) motion=null;
    draw();
    if(motion) frame=requestAnimationFrame(tick);
  }
  function animate(values){
    stop();
    if(reduce.matches) return;
    motion={from:s.pos,enemies:[],...values,time:performance.now()};
    frame=requestAnimationFrame(tick);
  }
  function resize(){
    down=null;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w || !h) return;
    grid=layout(w,h);
    board=fit(canvas,w,h);
    art.build(s,grid);
    draw();
  }
  function showPanel(){
    pane.hidden=!s.offer.length && !pack;
    if(pane.hidden){pressed=null;return;}
    pane.dataset.mode=pack?'pack':'offer';
    header.textContent=t(pack ? packTitle : pick);
    stats.hidden=!pack;
    stats.textContent=t(s.relics.length ? summary : empty,{power:model.power(s),fire:model.fire(s),kills:s.kills});
    const items=pack ? s.relics : s.offer;
    rows.forEach(({item,path,name,desc},i)=>{
      item.hidden=i>=items.length;
      if(item.hidden) return;
      item.disabled=pack || !canInteract();
      const [color,d,title,info]=relicInfo[items[i]];
      path.setAttribute('d',d);
      path.setAttribute('stroke',color);
      name.style.color=color;
      name.textContent=t(title);desc.textContent=t(info);
    });
  }
  function sync(){
    if(!canInteract()) down=null;
    if(over() && !reduce.matches){
      cancelAnimationFrame(frame);
      ending??=0;
    }else if(!canInteract() || s.offer.length || reduce.matches) stop();
    canvas.dataset.turn=s.moves;
    canvas.dataset.phase=s.won?'won':model.lost(s)?'lost':pack?'pack':s.offer.length?'offer':'play';
    canvas.setAttribute('aria-label',t(ember.title)+' · '+status());
    wait.disabled=flareButton.disabled=!playing();
    bag.disabled=!canInteract() || !!s.offer.length;
    bag.setAttribute('aria-pressed',String(pack));
    get('ember-count').textContent=pack?'×':s.relics.length;
    get('hint').disabled=!playing();
    flareButton.dataset.ready=ready();
    flareButton.dataset.hint=mark==='flare';
    showPanel();
    draw();
  }
  function act(action){
    if(!playing()) return;
    mark=message=null;
    const {pos:from,floor,hp,shield,key:oldKey}=s;
    const enemies=s.enemies.map(e=>({ref:e,pos:e.pos,hp:e.hp,aim:e.aim}));
    const effect=model.play(s,action);
    if(!effect){
      message=action==='flare' ? (ready() ? near : charge) : action===s.gate && s.key>=0 ? shut : blocked;
      stop();
      return change('arrowBump');
    }
    if(s.floor!==floor){
      art.build(s,grid);
      animate({floor:true});
    } else animate({from,enemies,attack:enemies.some(e=>e.pos===action),target:action,
      flash:action==='flare',spark:s.hp>hp || s.key!==oldKey,
      hurt:s.hp<hp || s.shield<shield});
    change(effect);
  }
  bag.onclick=()=>{
    if(!canInteract() || s.offer.length) return;
    pack=!pack;
    down=mark=message=null;
    pane.scrollTop=0;
    sync();
  };
  wait.onclick=()=>act('wait');
  flareButton.onclick=()=>act('flare');
  canvas.onpointerdown=e=>{
    if(!playing() || !board || !e.isPrimary || e.button!==0) return;
    canvas.setPointerCapture(e.pointerId);
    down={id:e.pointerId,start:board.point(e)};
  };
  canvas.onpointercancel=()=>{down=null;};
  canvas.onpointerup=e=>{
    if(e.pointerId!==down?.id) return;
    const [x,y]=board.point(e);
    const dx=x-down.start[0],dy=y-down.start[1];
    down=null;
    if(Math.max(Math.abs(dx),Math.abs(dy))>Math.min(24,grid.step*.48)){
      return act(s.pos+Math.sign(Math.abs(dx)>Math.abs(dy)?dx:dy)*(Math.abs(dx)>Math.abs(dy)?1:model.width));
    }
    const target=grid.cell(x,y);
    if(target==null || target===s.pos) return;
    act(model.stepTo(s,target) ?? target);
  };
  function keydown(e){
    if(!canInteract() || e.altKey || e.metaKey || e.ctrlKey) return;
    if(s.offer.length){
      if(['1','2','3'].includes(e.key)) rows[Number(e.key)-1].item.click();
      return;
    }
    if(!playing()) return;
    const direction={ArrowUp:-model.width,ArrowDown:model.width,ArrowLeft:-1,ArrowRight:1}[e.key];
    const action=direction ? s.pos+direction : e.key==='f'?'flare':e.key==='.'?'wait':null;
    if(action!=null){e.preventDefault();act(action);}
  }
  document.addEventListener('keydown',keydown);
  return {
    start(record){s=record;ending=mark=message=down=null;pack=false;stop();resize();},
    sync,resize,status,
    hint(){
      if(!playing() || mark!=null) return false;
      message=null;
      mark=model.hint(s);
      if(mark==null) return false;
      s.hints++;
    },
    endFrame(progress){ending=progress;draw();},
    dispose(){stop();document.removeEventListener('keydown',keydown);board=null;}
  };
}

export const createSession=context=>canvasSession(context,{
  ...ember,model,view,controls,actions,win,loss,
  newFree:label('Новий забіг','New run'),
  sizeLabel:label('Кількість поверхів','Number of floors'),
  goal:label('Пройти поверхи','Clear floors'),
  rating:label('Рани й підказки','Wounds + hints'),
  icon:'M3 21h18V3h-6v6H9v6H3z'
});
