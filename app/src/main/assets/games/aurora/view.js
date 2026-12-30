import {translator} from '../../shared/locale.js';
import {label,resources} from './catalog.js';
import {hint,play,SIZE} from './model.js';
import {icon} from './guide.js';
import {cellAt,renderer} from './renderer.js';
import {village} from './village.js';

const names={
  0:label('Серця','Hearts'),1:label('Краплі','Drops'),2:label('Листки','Leaves'),
  3:label('Зірочки','Stars'),4:label('Аметисти','Amethysts'),
  9:label('Ящики','Crates'),10:label('Ліхтарі','Lanterns'),11:label('Крига','Ice')
};
const remaining=label('Залишилося ходів','Moves left');
const moves=label('Ходи','Moves');
const hammerPrompt=label('Торкнися фішки або ящика','Tap a gem or crate');
const shuffled=label('Нове поле','Reshuffled');
const t=translator(resources);

function mission(get){
  const items=Object.keys(names).map(k=>`<span id="aurora-goal-${k}" hidden>${icon(k,'goal'+k)}<b></b></span>`);
  get('aurora-board').insertAdjacentHTML('beforebegin',`
    <div class="aurora-mission">
      <div class="aurora-fox" aria-hidden="true"></div>
      <div class="aurora-goals">${items.join('')}</div>
      <div class="aurora-moves"><small></small><b></b></div>
    </div>`);
  const counters=Object.keys(names).map(key=>{
    const el=get('aurora-goal-'+key);
    return {key,el,number:el.querySelector('b')};
  });
  const badge=get('aurora-area').querySelector('.aurora-moves');
  const tool=get('aurora-hammer');
  const count=tool.querySelector('b');
  function update(goals){
    for(const {key,el,number} of counters){
      const n=goals[key];
      el.hidden=n===undefined;
      if(!el.hidden){
        number.textContent=n || '✓';
        el.classList.toggle('done',n===0);
      }
    }
  }
  function sync(game,armed,busy){
    const left=game.limit-game.moves;
    badge.querySelector('small').textContent=t(moves);
    badge.querySelector('b').textContent=left;
    badge.classList.toggle('low',left<=3);
    count.textContent=game.hammer;
    tool.disabled=!game.hammer || busy;
    tool.setAttribute('aria-pressed',String(armed));
  }
  return {update,sync};
}

// Animate only snapshots. The saved board is already stable, even if the
// player leaves or rotates the device halfway through a cascade.
function timeline(before,frames){
  let time=0,combo=0;
  for(const step of frames){
    step.before=before;
    step.start=time;
    if(step.type==='clear'){
      step.cleared=new Set(step.removed);
      step.combo=++combo;
    }
    if(step.drops) step.dropping=new Set(step.drops.map(d=>d.to));
    const duration={swap:132,bounce:210,clear:step.fired?.length ? 245 : 175,fall:220,shuffle:360};
    time+=duration[step.type]/Math.min(1.65,1+Math.max(0,combo-1)*.13);
    step.end=time;
    before=step;
  }
  return {frames,duration:time};
}

export function view(options){
  const {canvas,get,canInteract,change,sound}=options;
  const town=village(options);
  const hud=mission(get);
  const board=renderer(canvas,draw);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const tool=get('aurora-hammer');
  const notice=document.createElement('span');
  notice.className='aurora-notice';
  const goals=get('aurora-area').querySelector('.aurora-goals');
  goals.after(notice);
  let game,selected=-1,suggestion,armed=false,drag,motion,request,disposed=false;
  function draw(){
    if(!game || disposed) return;
    if(motion) board.draw(motion.step.before,-1,null,motion.step,motion.progress);
    else board.draw(game,selected,suggestion);
  }
  function resize(){
    drag=null;
    board.resize();
    draw();
  }
  function syncTools(){
    const busy=!!motion || !canInteract();
    hud.sync(game,armed,busy);
    get('hint').disabled=busy;
    notice.textContent=armed ? t(hammerPrompt) : motion?.step.type==='shuffle' ? t(shuffled) : '';
    notice.hidden=!notice.textContent;
    goals.hidden=!notice.hidden;
    canvas.setAttribute('aria-busy',String(!!motion));
  }
  function sync(){
    town.sync(game);
    if(!canInteract()){
      drag=null;
      cancelAnimationFrame(request);
      request=undefined;
      if(motion) motion.last=undefined;
    }else if(motion && request===undefined) request=requestAnimationFrame(tick);
    hud.update(motion?.step.before.goals ?? game.goals);
    syncTools();
    draw();
  }
  function advance(time){
    const step=motion.frames.find(s=>time<s.end);
    if(!step){
      motion=null;
      hud.update(game.goals);
      syncTools();
    }else{
      if(step!==motion.step){
        if(step.combo>1) sound('match');
        motion.step=step;
        hud.update(step.before.goals);
        syncTools();
      }
      motion.progress=(time-step.start)/(step.end-step.start);
    }
    draw();
  }
  function tick(now){
    request=undefined;
    if(!motion || !canInteract()) return;
    motion.time+=Math.max(0,now-(motion.last ?? now));
    motion.last=now;
    advance(motion.time);
    if(motion) request=requestAnimationFrame(tick);
  }
  function animate(before,frames){
    if(reduce.matches) return;
    motion={...timeline(before,frames),time:0,step:frames[0],progress:0};
  }
  function start(state){
    cancelAnimationFrame(request);
    request=motion=drag=undefined;
    armed=false;
    selected=-1;
    game=state;
    suggestion=game.level===1 && !game.moves && game.hammer ? hint(game) : null;
    resize();
  }
  function act(a,b){
    const result=play(game,a,b,armed);
    selected=-1;
    suggestion=null;
    if(result){
      animate({...game},result.frames);
      Object.assign(game,result.game);
      armed=false;
      change('match');
    }else{
      sound('arrowBump');
      if(a!==b && game.board[a]!==9 && game.board[b]!==9)
        animate(game,[{type:'bounce',from:a,to:b}]);
      sync();
    }
  }
  function tap(i){
    const kind=game.board[i];
    if(armed) return act(i,i);
    if(selected!==-1 && Math.abs(i%SIZE-selected%SIZE)+Math.abs(Math.floor(i/SIZE)-Math.floor(selected/SIZE))===1)
      return act(selected,i);
    if(kind>=5 && kind<=8) return act(i,i);
    suggestion=null;
    selected=selected===i || kind===9 ? -1 : i;
    if(kind===9) sound('arrowBump');
    draw();
  }

  canvas.onpointerdown=e=>{
    if(!canInteract() || motion || drag || e.button!==0) return;
    const box=canvas.getBoundingClientRect();
    const i=cellAt((e.clientX-box.left)/box.width,(e.clientY-box.top)/box.height);
    if(i<0) return;
    drag={i,id:e.pointerId,x:e.clientX,y:e.clientY,threshold:box.width*.039};
    canvas.setPointerCapture(e.pointerId);
  };
  function swipe(e){
    if(drag?.id!==e.pointerId || !canInteract() || motion || armed) return;
    const {i,x,y,threshold}=drag;
    const dx=e.clientX-x,dy=e.clientY-y;
    if(Math.max(Math.abs(dx),Math.abs(dy))<threshold) return;
    drag=null;
    const horizontal=Math.abs(dx)>Math.abs(dy);
    const to=i+(horizontal ? Math.sign(dx) : Math.sign(dy)*SIZE);
    if(to<0 || to>=SIZE*SIZE || (horizontal && Math.abs(i%SIZE-to%SIZE)>1)) return;
    act(i,to);
  }
  canvas.onpointermove=swipe;
  canvas.onpointerup=e=>{
    swipe(e);
    if(drag?.id!==e.pointerId) return;
    const {i}=drag;
    drag=null;
    if(!motion && canInteract()) tap(i);
  };
  canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(drag?.id===e.pointerId) drag=null;};
  tool.onclick=()=>{
    if(!canInteract() || motion || !game.hammer) return;
    drag=suggestion=null;
    selected=-1;
    armed=!armed;
    syncTools();
    draw();
  };
  return {
    start,resize,sync,
    status(){
      const goals=Object.entries(game.goals).map(([k,n])=>t(names[k])+' '+n);
      return [t(remaining)+' '+(game.limit-game.moves),...goals].join(' · ');
    },
    hint(){
      if(motion) return false;
      drag=null;
      armed=false;
      selected=-1;
      suggestion=hint(game);
      if(!suggestion) return false;
      game.hints++;
    },
    // The shared win/loss clock pauses with the WebView.
    endFrame(p){if(motion) advance(p*motion.duration);},
    dispose(){
      disposed=true;
      cancelAnimationFrame(request);
      town.dispose();
    }
  };
}
