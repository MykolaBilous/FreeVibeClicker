import {canvasSession,fit,sprite} from '../../shared/canvas-session.js';
import {actionIcons} from '../../shared/game-icons.js';
import {guideDiagram} from '../../shared/control-guide.js';
import {stamp} from '../../shared/scene.js';
import {brick,ship} from './art.js';
import * as model from './model.js';
import {orbit,label} from './catalog.js';

const {width,height,floor,radius}=model;
const launch=label('Торкнися поля для запуску','Tap the field to launch');
const drag=label('Веди пальцем, щоб відбити м’яч','Drag to return the ball');
const resume=label('Торкнися, щоб продовжити','Tap to continue');
const controls=[
  {label:'Правила',example:[guideDiagram(stamp(ship,79,60,98)+'<path stroke="#75529a" stroke-width="3" fill="none" d="M8 60h20M8 60l7-7m-7 7 7 7M152 60h-20m20 0-7-7m7 7-7 7M34 8l32 41 22-26"/><circle cx="66" cy="45" r="6" fill="#ea6157"/>'+stamp(brick(4),98,14,46)),drag],
    rows:[[actionIcons.tap,label('Запуск','Launch'),label('Торкнися поля й рухай платформу. Край відбиває м’яч під більшим кутом. Три пропуски завершують гру.','Tap the field and move the paddle. The edges give a wider bounce. Three misses end the game.')],
      [actionIcons.stars,label('Блоки','Blocks'),label('Розбий усі блоки. Блок із ромбом витримує два удари.','Clear every block. Blocks with a diamond take two hits.')]]},
  {label:'Поради',rows:[
    [actionIcons.hint,'Підказка',label('Лампочка зупиняє час і показує шлях м’яча до наступного удару. Торкнися поля, щоб продовжити.','The bulb freezes time and shows the path to the next hit. Tap the field to resume.')],
    [actionIcons.stars,'Три зірки',label('Збережи всі три життя. Кожен пропущений м’яч коштує однієї зірки.','Keep all three lives. Each missed ball costs one star.')]
  ]}
];

function view({canvas,canInteract,change}) {
  let s,board,frame,previous,dragging,guide;
  const trail=[];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const blocks=Array.from({length:5},(_,i)=>sprite(brick(i),draw));
  const paddle=sprite(ship,draw);
  const sky=document.createElement('canvas');
  sky.width=width*2;
  sky.height=height*2;
  const bg=sky.getContext('2d');
  bg.scale(2,2);
  const gradient=bg.createLinearGradient(0,0,width,height);
  gradient.addColorStop(0,'#080f31');
  gradient.addColorStop(.6,'#282457');
  gradient.addColorStop(1,'#471e65');
  bg.fillStyle=gradient;
  bg.fillRect(0,0,width,height);
  bg.fillStyle='#8773ee36';
  bg.beginPath();
  bg.arc(305,286,65,0,Math.PI*2);
  bg.fill();
  bg.strokeStyle='#baaaff44';
  bg.lineWidth=6;
  bg.beginPath();
  bg.ellipse(305,286,108,17,-.5,0,Math.PI*2);
  bg.stroke();
  for(let i=1;i<150;i++){
    bg.fillStyle=i%4 ? '#fff6' : '#fff';
    bg.fillRect(i*71%width,i*i*37%height,i%3+1,1.5);
  }
  bg.strokeStyle='#9dbeff';
  bg.lineWidth=3;
  bg.strokeRect(0,0,width,height);

  function dot(ctx,x,y,r,color) {
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fill();
  }
  function draw() {
    if(!board) return;
    const {ctx}=board;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0,0,width,height);
    ctx.clip();
    ctx.drawImage(sky,0,0,width,height);
    for(const b of s.blocks) {
      const image=blocks[b.color];
      if(image.naturalWidth) ctx.drawImage(image,b.x,b.y-11,40,40);
      if(b.hp===2){
        ctx.fillStyle='#362955';
        ctx.beginPath();
        ctx.moveTo(b.x+20,b.y+3);
        ctx.lineTo(b.x+26,b.y+9);
        ctx.lineTo(b.x+20,b.y+15);
        ctx.lineTo(b.x+14,b.y+9);
        ctx.fill();
      }
    }
    for(let i=0;i<3;i++) dot(ctx,15+i*14,12,4,i<s.lives?'#ff8596':'#555471');
    if(paddle.naturalWidth) ctx.drawImage(paddle,s.paddle-s.half,floor-s.half*.84,s.half*2,s.half*2);
    if(guide) for(const [x,y] of guide) dot(ctx,x,y,2,'#7cfbff');
    if(s.dy && !reduced.matches) trail.forEach(([x,y],i)=>dot(ctx,x,y,i*.7+1,'#78fcff50'));
    dot(ctx,s.x,s.y,12,'#6bfbff66');
    dot(ctx,s.x,s.y,radius,'#fffddc');
    ctx.restore();
  }
  function resize(){board=fit(canvas,width,height);draw();}
  function tick(now) {
    frame=null;
    if(!canInteract() || guide) return;
    if(!reduced.matches) {
      trail.push([s.x,s.y]);
      if(trail.length>7) trail.shift();
    }
    const effect=model.advance(s,Math.min((now-previous)/1000,.05));
    previous=now;
    if(effect) change(effect);
    else {draw();frame=requestAnimationFrame(tick);}
  }
  function stop(){
    trail.length=0;
    cancelAnimationFrame(frame);
    frame=null;
    dragging=null;
  }
  function sync(){
    draw();
    if(!canInteract() || !s.dy || guide) return stop();
    if(frame==null){previous=performance.now();frame=requestAnimationFrame(tick);}
  }
  canvas.onpointerdown=e=>{
    if(!canInteract() || !e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    dragging={id:e.pointerId,rect:canvas.getBoundingClientRect()};
    if(!guide) model.steer(s,board.point(e,dragging.rect)[0]);
    guide=null;
    if(!s.dy){model.launch(s);change('place');}
    else sync();
  };
  canvas.onpointermove=e=>{
    if(dragging?.id===e.pointerId && canInteract()) model.steer(s,board.point(e,dragging.rect)[0]);
  };
  canvas.onpointerup=canvas.onpointercancel=()=>{dragging=null;};
  return {
    start(record){stop();s=record;guide=null;resize();},resize,sync,
    status:()=>guide ? resume : s.dy ? drag : launch,
    hint(){
      const copy={...s,blocks:s.blocks.map(b=>({...b}))};
      model.launch(copy);
      guide=[];
      for(let i=0;i<120;i++){
        const effect=model.advance(copy,10/copy.speed);
        guide.push([copy.x,copy.y]);
        if(effect || copy.y>=floor-radius) break;
      }
    },
    dispose:stop
  };
}

export const createSession=context=>canvasSession(context,{
  ...orbit,model,view,controls,
  sizeLabel:label('Ряди блоків','Block rows'),goal:label('Розбити блоки','Break blocks'),
  rating:label('Втрати на ★★★','Misses for ★★★'),icon:'M2 5h20v14H2zM2 12h20M12 5v7m-5 0v7m10-7v7',
  win:label('Орбіту очищено!','Orbit cleared!'),loss:label('Життя закінчилися','Out of lives')
});
