import {canvasSession,fit,bitmap} from '../../shared/canvas-session.js';
import {pieces,fleet,fx,icons,symbols,colors} from './art.js';
import {controls} from './guide.js';
import * as model from './model.js';
import {orbit,label} from './catalog.js';

const {width,height,floor,ceiling,ballRadius}=model;
const launch=label('Прицілься й відпусти','Aim and release');
const drag=label('Відбивай кулю й лови капсули','Return the ball and catch capsules');
const resume=label('Торкнися, щоб продовжити','Tap to continue');
const hold=label('Магніт · прицілься й відпусти','Magnet · aim and release');
const powers={
  plasma:label('Плазма · наскрізний удар','Plasma · piercing hits'),
  fire:label('Вогонь · удар по площі','Fire · area damage'),
  arc:label('Розряд · ще дві цілі','Arc · two more targets')
};

function dot(ctx,x,y,r,color){
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.arc(x,y,r,0,Math.PI*2);
  ctx.fill();
}

function view({canvas,canInteract,change}){
  let s,board,frame,previous,dragging,guide,backdrop;
  const trail=[],effects=[];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const layer=document.createElement('canvas');
  const blocks=bitmap(pieces.url,invalidate);
  const sky=bitmap('games/orbit/sky.webp',invalidate);
  const ships=bitmap(fleet.url,draw);
  const sprites=bitmap(fx.url,invalidate);

  function icon(ctx,kind,x,y,size){
    fx.draw(ctx,sprites,icons[kind],x-size/2,y-size/2,size,size);
  }
  function invalidate(){
    backdrop=null;
    draw();
  }
  // The model replaces its block array on every strike, including armor hits.
  function paintField(){
    const ctx=layer.getContext('2d');
    ctx.setTransform(layer.width/width,0,0,layer.height/height,0,0);
    ctx.fillStyle='#2464cb';
    ctx.fillRect(0,0,width,height);
    if(sky.naturalWidth) ctx.drawImage(sky,0,0,width,height);
    ctx.fillStyle='#162b9340';
    ctx.fillRect(0,0,width,height);
    ctx.strokeStyle='#b7f6ffb0';ctx.lineWidth=2;
    ctx.strokeRect(1,ceiling-1,width-2,height-ceiling);
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.font='bold 15px sans-serif';
    for(const b of s.blocks){
      pieces.draw(ctx,blocks,b.color,b.x,b.y,40,18);
      if(b.kind==='armor' && b.hp===1){
        ctx.strokeStyle='#2c3774';ctx.lineWidth=2;
        ctx.beginPath();ctx.moveTo(b.x+15,b.y);ctx.lineTo(b.x+22,b.y+7);
        ctx.lineTo(b.x+17,b.y+10);ctx.lineTo(b.x+23,b.y+18);ctx.stroke();
      }else if(symbols[b.kind]){
        dot(ctx,b.x+20,b.y+9,9,colors[b.kind]);
        dot(ctx,b.x+20,b.y+9,8,'#192e70');
        ctx.fillStyle='white';ctx.fillText(symbols[b.kind],b.x+20,b.y+10);
      }else if(b.kind!=='plain') icon(ctx,b.kind,b.x+20,b.y+9,17);
      if(b.drop) icon(ctx,'star',b.x+33,b.y+5,9);
    }
    backdrop=s.blocks;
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
    ctx.fillStyle='#ffe682';ctx.fillText('×'+model.multiplier(s),114,14);
    for(let i=0;i<5;i++){
      if(i<s.orbit) icon(ctx,'star',145+i*11,13,13);
      else dot(ctx,145+i*11,13,3,'#648ad9');
    }
    let x=348;
    for(const kind in s.timers){
      icon(ctx,kind,x,11,17);
      ctx.fillStyle='#7d9ce9';ctx.fillRect(x-8,21,16,2);
      ctx.fillStyle='#fff';ctx.fillRect(x-8,21,16*s.timers[kind]/model.durations[kind],2);
      x-=20;
    }
    if(s.power){
      if(s.power==='plasma'){
        ctx.fillStyle=colors.plasma;ctx.fillText('↑',x-5,11);
      }else icon(ctx,s.power,x,11,17);
      for(let i=0;i<s.charges;i++) dot(ctx,x-6+i*4,22,1.6,colors[s.power]);
    }
  }
  function drawEffect(ctx,event){
    const {block,type,age}=event;
    ctx.globalAlpha=1-age;
    if(type==='arc' || type==='orbit'){
      const x=type==='arc' ? event.from.x+20 : event.x;
      const y=type==='arc' ? event.from.y+9 : floor;
      ctx.lineWidth=3;ctx.strokeStyle=type==='arc'?colors.arc:'#ffe429';
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo((x+event.to.x)/2+17,(y+event.to.y)/2);
      ctx.lineTo(event.to.x+20,event.to.y+9);ctx.stroke();
    }else if(type==='catch' || type==='save'){
      icon(ctx,event.kind ?? 'flash',event.x,event.y-age*44,26+age*10);
    }else{
      const x=block.x+20,y=block.y+9;
      if(block.kind==='laser'){
        ctx.fillStyle='#fff580';ctx.fillRect(0,y-2,width,4);
      }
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
    if(backdrop!==s.blocks) paintField();
    ctx.save();
    ctx.beginPath();ctx.rect(0,0,width,height);ctx.clip();
    ctx.drawImage(layer,0,0,width,height);
    hud(ctx);
    ctx.beginPath();ctx.rect(0,ceiling,width,height-ceiling);ctx.clip();
    if(s.shield){
      ctx.fillStyle='#37fbff';ctx.fillRect(0,floor+34,width,4);
      ctx.fillStyle='white';ctx.fillRect(0,floor+34,width,1);
    }
    for(const shot of s.shots){
      ctx.fillStyle='#ff931d';ctx.fillRect(shot.x-2,shot.y,4,16);
      ctx.fillStyle='#fffbd7';ctx.fillRect(shot.x-1,shot.y,2,13);
    }
    for(const event of effects) drawEffect(ctx,event);
    ctx.globalAlpha=1;
    for(const drop of s.drops) icon(ctx,drop.kind,drop.x,drop.y,24);
    const ship=model.shipIndex(s);
    const h=[23,28,34][ship];
    fleet.draw(ctx,ships,ship,s.paddle-s.half,floor,s.half*2,h);
    ctx.fillStyle=s.timers.magnet ? '#fa99ff' : '#a9faff';
    ctx.beginPath();
    ctx.moveTo(s.paddle-s.half,floor+h*.46);
    ctx.lineTo(s.paddle-s.half+4,floor-1);
    ctx.lineTo(s.paddle+s.half-4,floor-1);
    ctx.lineTo(s.paddle+s.half,floor+h*.46);
    ctx.globalAlpha=.28;ctx.fill();ctx.globalAlpha=1;
    ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=1.6;ctx.stroke();
    if(s.hold) ctx.fillRect(s.paddle-s.half,floor+30,s.half*s.hold,2);
    if(!s.dy && !guide){
      const rise=Math.sqrt(1-s.dx*s.dx);
      for(let i=1;i<=9;i++) dot(ctx,s.x+s.dx*i*10,s.y-rise*i*10,1.8,'#fff');
    }
    if(guide) for(const [x,y] of guide) dot(ctx,x,y,2,'#8cffff');
    const tint=colors[s.power] ?? '#60efff';
    const r=ballRadius(s);
    if(s.dy && !reduced.matches) trail.forEach(([x,y],i)=>dot(ctx,x,y,(i+1)*r/8,tint+'99'));
    function ball(b){
      dot(ctx,b.x,b.y,r+2,'#123068');
      dot(ctx,b.x,b.y,r+1,tint);
      icon(ctx,'ball',b.x,b.y,r*2);
    }
    for(const b of s.extras) ball(b);
    ball(s);
    ctx.restore();
  }
  function resize(){
    board=fit(canvas,width,height);
    const unit=Math.min(canvas.width/width,canvas.height/height);
    layer.width=Math.max(1,Math.round(width*unit));
    layer.height=Math.max(1,Math.round(height*unit));
    invalidate();
  }
  function tick(now){
    frame=null;
    if(!canInteract() || guide) return;
    if(!reduced.matches && s.dy){
      trail.push([s.x,s.y]);
      if(trail.length>7) trail.shift();
    }
    const dt=Math.min((now-previous)/1000,.05);
    previous=now;
    for(let i=effects.length-1;i>=0;i--){
      effects[i].age+=dt/.42;
      if(effects[i].age>=1) effects.splice(i,1);
    }
    const effect=model.advance(s,dt,reduced.matches ? undefined : effects);
    for(const event of effects) event.age ??= 0;
    if(effect!==undefined) change(effect);
    else {draw();frame=requestAnimationFrame(tick);}
  }
  function stop(){
    trail.length=0;
    cancelAnimationFrame(frame);
    frame=null;
    dragging=null;
  }
  function sync(){
    if(!s.dy && !s.hold) effects.length=0;
    draw();
    if(!canInteract() || (!s.dy && !s.hold) || guide) return stop();
    if(frame==null){previous=performance.now();frame=requestAnimationFrame(tick);}
  }
  canvas.onpointerdown=e=>{
    if(!canInteract() || !e.isPrimary) return;
    if(e.pointerType==='mouse' && e.buttons) canvas.setPointerCapture(e.pointerId);
    dragging={id:e.pointerId,rect:canvas.getBoundingClientRect()};
    if(guide){
      guide=null;
      if(!s.dy) model.launch(s);
      change('place');
      return;
    }
    if(s.dy) model.steer(s,board.point(e,dragging.rect)[0]);
  };
  canvas.onpointermove=e=>{
    if(dragging?.id!==e.pointerId || !canInteract()) return;
    const x=board.point(e,dragging.rect)[0];
    if(s.dy) model.steer(s,x);
    else{
      const dx=model.clamp((x-s.paddle)/150,-.85,.85);
      s.dx=Math.abs(dx)<.08 ? (Math.sign(s.dx)||1)*.08 : dx;
      draw();
    }
  };
  canvas.onpointerup=e=>{
    if(dragging?.id!==e.pointerId) return;
    dragging=null;
    if(canInteract() && !s.dy){
      model.launch(s);
      change('place');
    }
  };
  canvas.onpointercancel=()=>{dragging=null;};
  return {
    start(record){stop();effects.length=0;s=record;guide=null;resize();},resize,sync,
    status:()=>guide ? resume : s.hold ? hold : s.dy ? powers[s.power] ?? drag : launch,
    hint(){
      const copy=JSON.parse(JSON.stringify(s));
      model.launch(copy);
      guide=[];
      for(let i=0;i<120;i++){
        const dx=copy.dx,dy=copy.dy;
        model.advance(copy,10/copy.speed);
        guide.push([copy.x,copy.y]);
        if(!copy.blocks.length || copy.dx!==dx || copy.dy!==dy || copy.y>=floor-ballRadius(copy)) break;
      }
    },
    dispose:stop
  };
}

export const createSession=context=>canvasSession(context,{
  ...orbit,model,view,controls,
  result:label('Очки {points} · Рекорд {best}','Score {points} · Best {best}'),
  sizeLabel:label('Ряди блоків','Block rows'),goal:label('Розбити блоки','Break blocks'),
  rating:label('Втрати на ★★★','Misses for ★★★'),icon:'M2 5h20v14H2zM2 12h20M12 5v7m-5 0v7m10-7v7',
  win:label('Орбіту очищено!','Orbit cleared!'),loss:label('Життя закінчилися','Out of lives')
});
