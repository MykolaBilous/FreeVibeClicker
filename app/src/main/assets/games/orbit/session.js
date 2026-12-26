import {canvasSession,fit,bitmap} from '../../shared/canvas-session.js';
import {pieces,fleet,fx,icons,steel} from './art.js';
import {brickWidth,brickHeight,unlock} from './formations.js';
import {controls,fireIcon} from './guide.js';
import * as model from './model.js';
import {orbit,label} from './catalog.js';

const {width,ceiling,ballRadius}=model;
const launch=label('Веди по смузі · торкнися для пуску','Slide to steer · tap to launch');
const keyboardLaunch=label('Пробіл · запуск','Space · launch');
const drag=label('Відбивай кулю й лови капсули','Return the ball and catch capsules');
const resume=label('Торкнися, щоб продовжити','Tap to continue');
const hold=label('Магніт · торкнися для пуску','Magnet · tap to release');
const keyboardHold=label('Магніт · натисни пробіл','Magnet · press Space');
const shoot=label('Лазери стріляють автоматично','Lasers fire automatically');
const fire=label('Вогняна куля · наскрізний удар','Fireball · piercing hits');
const needLaser=label('Злови капсулу лазерів або вогню','Catch lasers or fire');
const intro={
  [unlock.red]:label('Червоний блок — 2 удари','Red blocks take 2 hits'),
  [unlock.bomb]:label('Помаранчеві блоки вибухають','Orange blocks explode'),
  [unlock.green]:label('Зелений блок — 3 удари','Green blocks take 3 hits'),
  [unlock.gold]:label('Золотий блок — 4 удари','Gold blocks take 4 hits'),
  [unlock.prism]:label('Фіолетові — лише лазер або вогонь','Purple needs lasers or fire'),
  [unlock.steel]:label('Срібні блоки незламні','Silver blocks are indestructible')
};

function dot(ctx,x,y,r,color){
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.arc(x,y,r,0,Math.PI*2);
  ctx.fill();
}

// A blast or a multiball volley can produce many impacts in one frame.
const priority={hit:1,match:2,blast:3,shield:4,catch:5,hazard:6};
function impactCue(event){
  if(event.type==='catch') return model.hazards.includes(event.kind) ? 'hazard' : 'catch';
  if(event.type==='save') return 'shield';
  if(event.type==='hit') return 'hit';
  return event.block.kind==='bomb' ? 'blast' : 'match';
}

function view({canvas,get,canInteract,change,update,sound}){
  let s,board,frame,previous,dragging,guide,height,floor,ending=0;
  const keys=new Set();
  const desktop=matchMedia('(hover:hover) and (pointer:fine)');
  const button=get('orbit-fire');
  const pad=get('orbit-pad');
  const trail=[],effects=[];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const layer=document.createElement('canvas');
  const background=document.createElement('canvas');
  const bevels=steel.map(([color,path])=>[color,new Path2D(path)]);
  const blocks=bitmap(pieces.url,invalidate);
  const sky=bitmap('games/orbit/sky.webp',invalidate);
  const ships=bitmap(fleet.url,draw);
  const sprites=bitmap(fx.url,draw);
  const large=document.createElement('canvas');
  large.width=large.height=72;
  const badge=large.getContext('2d');
  dot(badge,36,36,35,'#fff');
  dot(badge,36,36,31,'#00965d');
  dot(badge,31,36,21,'#cefdff');
  dot(badge,26,29,7,'#fff');
  dot(badge,53,51,16,'#008a56');
  badge.fillStyle='white';
  badge.fillRect(42,48,22,6);badge.fillRect(50,40,6,22);

  function icon(ctx,kind,x,y,size){
    if(kind==='large') return ctx.drawImage(large,x-size/2,y-size/2,size,size);
    fx.draw(ctx,sprites,icons[kind],x-size/2,y-size/2,size,size);
  }
  // Keep a clean copy so even chain reactions only repaint affected tiles.
  function invalidate(){
    if(!board) return;
    const ctx=background.getContext('2d');
    ctx.setTransform(layer.width/width,0,0,layer.height/height,0,0);
    ctx.fillStyle='#2464cb';
    ctx.fillRect(0,0,width,height);
    if(sky.naturalWidth){
      const scale=Math.max(width/sky.naturalWidth,height/sky.naturalHeight);
      const w=sky.naturalWidth*scale,h=sky.naturalHeight*scale;
      ctx.drawImage(sky,(width-w)/2,(height-h)/2,w,h);
    }
    ctx.fillStyle='#162b9340';
    ctx.fillRect(0,0,width,height);
    ctx.strokeStyle='#b7f6ffb0';ctx.lineWidth=2;
    ctx.strokeRect(1,ceiling-1,width-2,height-ceiling);
    for(const wall of s.walls){
      ctx.save();
      ctx.translate(wall.x,wall.y);
      for(const [color,path] of bevels){
        ctx.fillStyle=color;
        ctx.fill(path);
      }
      ctx.restore();
    }
    const field=layer.getContext('2d');
    field.resetTransform();
    field.drawImage(background,0,0);
    field.setTransform(layer.width/width,0,0,layer.height/height,0,0);
    for(const b of s.blocks) pieces.draw(field,blocks,b.color,b.x,b.y,brickWidth,brickHeight);
    draw();
  }
  function repaint(b){
    const field=layer.getContext('2d');
    const sx=layer.width/width,sy=layer.height/height;
    const x=Math.floor(b.x*sx),y=Math.floor(b.y*sy);
    const w=Math.ceil((b.x+brickWidth)*sx)-x,h=Math.ceil((b.y+brickHeight)*sy)-y;
    field.save();
    field.resetTransform();
    field.drawImage(background,x,y,w,h,x,y,w,h);
    field.restore();
    if(b.hp) pieces.draw(field,blocks,b.color,b.x,b.y,brickWidth,brickHeight);
  }
  function hud(ctx){
    ctx.fillStyle='#163785ed';ctx.fillRect(0,0,width,ceiling);
    for(let i=0;i<3;i++){
      ctx.globalAlpha=i<s.lives ? 1 : .25;
      icon(ctx,'heart',11+i*16,13,15);
    }
    ctx.globalAlpha=1;
    ctx.textAlign='left';ctx.textBaseline='middle';ctx.font='bold 14px sans-serif';
    ctx.fillStyle='white';ctx.fillText(String(s.points).padStart(6,'0'),56,14);
    const ship=model.shipIndex(s);
    const span=19+ship*6;
    fleet.draw(ctx,ships,ship,136-span/2,7,span,12);
    ctx.fillStyle='#ffe682';
    ctx.fillText(s.shipLevel>0 ? '+'+s.shipLevel : String(s.shipLevel),161,14);
    icon(ctx,'ball',195,13,ballRadius(s)*2+4);
    ctx.fillText(s.ballLevel>0 ? '+'+s.ballLevel : String(s.ballLevel),208,14);
    if(s.extras.length) ctx.fillText('×'+(1+s.extras.length),237,14);
    let x=348;
    for(const kind in s.timers){
      icon(ctx,kind,x,11,17);
      ctx.fillStyle='#7d9ce9';ctx.fillRect(x-8,21,16,2);
      ctx.fillStyle='#fff';ctx.fillRect(x-8,21,16*s.timers[kind]/model.durations[kind],2);
      x-=20;
    }
  }
  function drawEffect(ctx,event){
    const {block,type}=event;
    const age=event.age+ending*2;
    if(age>=1) return;
    ctx.globalAlpha=1-age;
    if(type==='catch' || type==='save'){
      icon(ctx,event.kind ?? 'flash',event.x,event.y-age*44,26+age*10);
    }else{
      const x=block.x+brickWidth/2,y=block.y+brickHeight/2;
      const blast=block.kind==='bomb';
      icon(ctx,blast ? 'blast' : 'flash',x,y,18+age*(blast ? 90 : 36));
      if(event.points){
        ctx.fillStyle='#16286c';ctx.textAlign='center';ctx.font='bold 12px sans-serif';
        ctx.fillText('+'+event.points,x,y+age*23+1);
        ctx.fillStyle='white';ctx.fillText('+'+event.points,x,y+age*23);
      }
    }
  }
  function draw(){
    if(!board) return;
    const {ctx}=board;
    ctx.save();
    ctx.beginPath();ctx.rect(0,0,width,height);ctx.clip();
    ctx.drawImage(layer,0,0,width,height);
    hud(ctx);
    ctx.beginPath();ctx.rect(0,ceiling,width,height-ceiling);ctx.clip();
    const fade=Math.max(0,1-ending*3);
    ctx.globalAlpha=fade;
    if(s.shield){
      ctx.fillStyle='#37fbff';ctx.fillRect(0,floor+34,width,4);
      ctx.fillStyle='white';ctx.fillRect(0,floor+34,width,1);
    }
    for(const shot of s.shots){
      ctx.fillStyle='#ff931d';ctx.fillRect(shot.x-2,shot.y,4,16);
      ctx.fillStyle='#fffbd7';ctx.fillRect(shot.x-1,shot.y,2,13);
    }
    for(const event of effects) drawEffect(ctx,event);
    ctx.globalAlpha=fade;
    for(const drop of s.drops) icon(ctx,drop.kind,drop.x,drop.y,24);
    const ship=model.shipIndex(s);
    const h=[19,23,28,31,34][ship];
    ctx.save();
    ctx.globalAlpha=1;
    if(ending && s.lives){
      // Wait for the final impact, ignite the engines and climb out of the arena.
      const thrust=Math.max(0,(ending-.2)/.8);
      ctx.translate(0,-(height+80)*thrust*thrust);
      for(const x of [s.paddle-s.half*.5,s.paddle+s.half*.5]){
        const length=thrust*(145+16*Math.sin(thrust*50));
        for(const [w,color] of [[8,'#55eaffb3'],[4,'#fffbc5']]){
          ctx.fillStyle=color;
          ctx.beginPath();
          ctx.moveTo(x-w,floor+h*.6);
          ctx.lineTo(x,floor+h*.6+length*w/8);
          ctx.lineTo(x+w,floor+h*.6);
          ctx.fill();
        }
      }
    }else if(!s.lives){
      ctx.translate(s.paddle,floor+66*ending*ending);
      ctx.rotate(.42*ending);
      ctx.translate(-s.paddle,-floor);
    }
    fleet.draw(ctx,ships,ship,s.paddle-s.half,floor,s.half*2,h);
    ctx.fillStyle=s.timers.magnet ? '#fa99ff' : '#a9faff';
    ctx.beginPath();
    ctx.moveTo(s.paddle-s.half,floor+h*.46);
    ctx.lineTo(s.paddle-s.half+4,floor-1);
    ctx.lineTo(s.paddle+s.half-4,floor-1);
    ctx.lineTo(s.paddle+s.half,floor+h*.46);
    ctx.globalAlpha=.28;ctx.fill();ctx.globalAlpha=1;
    ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=1.6;ctx.stroke();
    ctx.restore();
    if(!s.lives || !fade){ctx.restore();return;}
    if(guide) for(const [x,y] of guide) dot(ctx,x,y,2,'#8cffff');
    const tint=s.timers.fire ? '#ffb221' : '#60efff';
    const r=ballRadius(s);
    if(s.dy && !reduced.matches) trail.forEach(([x,y],i)=>dot(ctx,x,y,(i+1)*r/8,tint+'99'));
    function ball(b){
      if(!b.dy && !guide){
        const rise=Math.sqrt(1-b.dx*b.dx);
        const steps=s.extras.length ? 5 : 9;
        for(let i=1;i<=steps;i++) dot(ctx,b.x+b.dx*i*10,b.y-rise*i*10,1.6,'#fff');
      }
      dot(ctx,b.x,b.y,r+1.25,'#123068');
      dot(ctx,b.x,b.y,r+.6,tint);
      icon(ctx,'ball',b.x,b.y,r*2);
    }
    for(const b of s.extras) ball(b);
    ball(s);
    ctx.restore();
  }
  function resize(){
    if(!canvas.clientWidth || !canvas.clientHeight) return;
    model.resizeField(s,width*canvas.clientHeight/canvas.clientWidth);
    height=s.height;
    floor=model.shipY(s);
    trail.length=effects.length=0;
    dragging=null;
    if(guide) hint();
    board=fit(canvas,width,height);
    const unit=Math.min(canvas.width/width,canvas.height/height);
    background.width=layer.width=Math.max(1,Math.round(width*unit));
    background.height=layer.height=Math.max(1,Math.round(height*unit));
    invalidate();
  }
  function schedule(){
    if(frame!=null || guide || !canInteract()) return;
    if(!keys.size && !model.moving(s) && !s.drops.length && !s.shots.length &&
        !effects.length && !Object.keys(s.timers).length){
      previous=null;
      return;
    }
    previous??=performance.now();
    frame=requestAnimationFrame(tick);
  }
  const pressed=(a,b)=>Number(keys.has(a) || keys.has(b));
  function keyboard(dt){
    const move=pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft');
    const turn=pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp');
    if(move) model.steer(s,s.paddle+move*dt*385);
    if(turn) model.aim(s,turn*dt*1.7);
  }
  function tick(now){
    frame=null;
    if(!canInteract() || guide) return;
    if(!reduced.matches && s.dy){
      trail.push([s.x,s.y]);
      if(trail.length>7) trail.shift();
    }
    const dt=model.clamp((now-previous)/1000,0,.05);
    previous=now;
    for(let i=effects.length-1;i>=0;i--){
      effects[i].age+=dt/.42;
      if(effects[i].age>=1) effects.splice(i,1);
    }
    if(keys.size) keyboard(dt);
    const start=effects.length, lives=s.lives, cooldown=s.cooldown;
    const effect=model.advance(s,dt,effects);
    let cue;
    for(let i=start;i<effects.length;i++){
      const event=effects[i];
      const impact=impactCue(event);
      if(!cue || priority[impact]>priority[cue]) cue=impact;
      if(event.block) repaint(event.block);
      event.age=0;
    }
    if(reduced.matches) effects.length=0;
    if(!effect && s.cooldown>cooldown) sound('laser');
    if(lives!==s.lives) change(effect,s.lives<lives ? 'arrowBump' : cue);
    else if(effect!==undefined) update(effect,cue);
    else {draw();schedule();}
  }
  function clearInput(){
    keys.clear();
    dragging=null;
  }
  function stop(){
    clearInput();
    trail.length=0;
    cancelAnimationFrame(frame);
    frame=null;
    previous=null;
  }
  function sync(){
    if(!s.dy) trail.length=0;
    if(!s.dy && !s.hold && s.blocks.length) effects.length=0;
    draw();
    if(!canInteract() || guide) return stop();
    schedule();
  }
  function trigger(){
    if(!s || !canInteract()) return;
    const resume=!!guide;
    guide=null;
    const launched=model.launch(s);
    if(launched || resume) change('place',launched ? 'launch' : null);
  }
  const bindings=['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'];
  function keyDown(e){
    if(!s || !canInteract() || e.altKey || e.ctrlKey || e.metaKey ||
        !bindings.includes(e.code) || e.target.closest?.('input,select,textarea,[contenteditable]')) return;
    e.preventDefault();
    if(e.repeat || keys.has(e.code) || (guide && e.code!=='Space')) return;
    keys.add(e.code);
    if(e.code==='Space') trigger();
    else {keyboard(1/60);draw();schedule();}
  }
  function keyUp(e){keys.delete(e.code);}
  window.addEventListener('keydown',keyDown);
  window.addEventListener('keyup',keyUp);
  window.addEventListener('blur',clearInput);
  button.onpointerdown=e=>{
    if(e.pointerType==='mouse' || !canInteract()) return;
    e.preventDefault();
    trigger();
  };
  function pointerDown(e){
    if(!canInteract() || e.button!==0) return;
    const touch=e.pointerType!=='mouse';
    if(dragging){
      if(touch && dragging.touch && dragging.id!==e.pointerId){
        dragging.canTap=false;
        trigger();
      }
      return;
    }
    const surface=e.currentTarget;
    surface.setPointerCapture(e.pointerId);
    const rect=surface.getBoundingClientRect();
    const {clientX:x,clientY:y}=e;
    // Relative steering lets a thumb lift and re-grip anywhere. Saturate
    // at the ship's current edge so reversing never has a dead zone.
    const gain=width/model.clamp(rect.width*.72,165,240);
    dragging={id:e.pointerId,rect,touch,gain,x,y,lastX:x,lastY:y,moved:false,
      canTap:touch && model.ready(s) && !guide};
    if(guide){
      guide=null;
      sync();
    }else if(!touch && s.dy) model.steer(s,board.point(e,rect)[0]);
  }
  function pointerMove(e){
    const d=dragging;
    if(d?.id!==e.pointerId || !canInteract()) return;
    const {clientX:x,clientY:y}=e;
    if(!d.moved && Math.hypot(x-d.x,y-d.y)<(d.touch ? 5 : 1)) return;
    d.moved=true;
    model.steer(s,d.touch ? s.paddle+(x-d.lastX)*d.gain : board.point(e,d.rect)[0]);
    if(model.ready(s)){
      // Ignore vertical thumb drift while tracking a ball sideways.
      if(!d.touch || d.aiming || (Math.abs(y-d.y)>12 && Math.abs(y-d.y)>Math.abs(x-d.x))){
        d.aiming=true;
        model.aim(s,(y-d.lastY)/110);
      }
    }
    d.lastX=x;
    d.lastY=y;
    if(frame==null) draw();
  }
  function pointerEnd(e){
    if(dragging?.id!==e.pointerId) return;
    const tap=e.type==='pointerup' && dragging.canTap && !dragging.moved;
    dragging=null;
    if(tap) trigger();
  }
  for(const surface of [canvas,pad]){
    surface.onpointerdown=pointerDown;
    surface.onpointermove=pointerMove;
    surface.onpointerup=surface.onlostpointercapture=surface.onpointercancel=pointerEnd;
  }
  function hint(){
    const copy=JSON.parse(JSON.stringify(s));
    model.launch(copy);
    guide=[];
    for(let i=0;i<120;i++){
      const dx=copy.dx,dy=copy.dy;
      model.advance(copy,10/copy.speed);
      guide.push([copy.x,copy.y]);
      if(!copy.blocks.length || copy.dx!==dx || copy.dy!==dy || copy.y>=floor-ballRadius(copy)) break;
    }
  }
  return {
    start(record){stop();ending=0;effects.length=0;s=record;guide=null;resize();},resize,sync,
    endFrame(progress){ending=progress;draw();},
    status(){
      if(guide) return resume;
      if(s.hold || s.extras.some(b=>b.hold)) return desktop.matches ? keyboardHold : hold;
      if(!s.dy) return (!s.moves && intro[s.level]) || (desktop.matches ? keyboardLaunch : launch);
      if(s.timers.guns) return shoot;
      if(s.timers.fire) return fire;
      if(!s.timers.guns && s.blocks.length && s.blocks.every(b=>b.kind==='prism')) return needLaser;
      return drag;
    },
    hint,
    dispose(){
      stop();
      window.removeEventListener('keydown',keyDown);
      window.removeEventListener('keyup',keyUp);
      window.removeEventListener('blur',clearInput);
    }
  };
}

export const createSession=context=>canvasSession(context,{
  ...orbit,model,view,controls,live:true,
  actions:`<div id="orbit-pad" aria-hidden="true"><i></i></div>
    <button id="orbit-fire" type="button">${fireIcon}${label('Пуск','Launch')}</button>`,
  result:label('Очки {points} · Рекорд {best}','Score {points} · Best {best}'),
  sizeLabel:label('Ряди блоків','Block rows'),goal:label('Розбити кристали','Break crystals'),
  rating:label('Втрати на ★★★','Misses for ★★★'),icon:'M2 5h20v14H2zM2 12h20M12 5v7m-5 0v7m10-7v7',
  win:label('Орбіту очищено!','Orbit cleared!'),loss:label('Життя закінчилися','Out of lives')
});
