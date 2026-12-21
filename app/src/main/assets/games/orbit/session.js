import {canvasSession,fit,bitmap} from '../../shared/canvas-session.js';
import {actionIcons} from '../../shared/game-icons.js';
import {guideDiagram} from '../../shared/control-guide.js';
import {stamp} from '../../shared/scene.js';
import {brick,ship,pieces} from './art.js';
import * as model from './model.js';
import {orbit,label} from './catalog.js';

const {width,height,floor,radius}=model;
const launch=label('Потягни, щоб прицілитись. Відпусти для запуску','Drag to aim. Release to launch');
const drag=label('Веди пальцем, щоб відбити м’яч','Drag to return the ball');
const resume=label('Торкнися, щоб продовжити','Tap to continue');
const powers={
  plasma:label('Плазма · пробиває наскрізь','Plasma · pierces blocks'),
  fire:label('Вогонь · удар по площі','Fire · area damage'),
  arc:label('Розряд · ще дві цілі','Arc · two more targets')
};
const symbols={armor:'◆',bomb:'✹',laser:'↔',plasma:'↑',fire:'✦',arc:'ϟ'};
const colors={plasma:'#4ff3ff',fire:'#ff9d42',arc:'#db9aff'};
function symbol(kind){
  return guideDiagram(stamp(brick(3),80,38,130)+`<circle cx="80" cy="38" r="23" fill="#101b33"/><text x="80" y="51" fill="#fff" font-size="39" text-anchor="middle">${symbols[kind]}</text>`);
}
const controls=[
  {label:'Правила',example:[guideDiagram(stamp(ship,79,60,98)+'<path stroke="#75529a" stroke-width="3" fill="none" d="M8 60h20M8 60l7-7m-7 7 7 7M152 60h-20m20 0-7-7m7 7-7 7M34 8l32 41 22-26"/><circle cx="66" cy="45" r="6" fill="#ea6157"/>'+stamp(brick(4),98,14,46)),drag],
    rows:[[actionIcons.tap,label('Запуск','Launch'),label('Перед запуском веди пальцем по горизонталі, щоб змінити кут. Відпусти й рухай корабель. Краї відбивають м’яч під більшим кутом. Три пропуски завершують гру.','Drag sideways to aim, release to launch, then move the ship. The edges give a wider bounce. Three misses end the game.')],
      [actionIcons.stars,label('Серія','Combo'),label('Розбий усі блоки. Кожен наступний блок до відбиття кораблем збільшує множник до ×5. Пропуск теж скидає серію.','Clear all blocks. Each block before the next paddle bounce raises the multiplier up to ×5. A miss also resets it.')]]},
  {label:label('Заряди','Powers'),rows:[
    [symbol('plasma'),label('Плазма','Plasma'),label('Влуч у ↑. Наступні 4 удари пробивають навіть броню без відскоку. Новий заряд замінює попередній.','Hit ↑. The next 4 hits pierce even armor without bouncing. A new power replaces the old one.')],
    [symbol('fire'),label('Вогонь','Fire'),label('Влуч у ✦. Наступні 3 удари пошкоджують усі сусідні блоки.','Hit ✦. The next 3 hits damage every neighboring block.')],
    [symbol('arc'),label('Розряд','Arc'),label('Влуч у ϟ. Наступні 3 удари зачіпають ще дві найближчі цілі. Пропуск забирає заряд.','Hit ϟ. The next 3 hits also strike the two nearest targets. A miss clears your power.')]
  ]},
  {label:label('Блоки','Blocks'),rows:[
    [symbol('armor'),label('Броня','Armor'),label('Два удари або один пробій плазмою. Дає 250 очок.','Two hits or one plasma strike. Worth 250 points.')],
    [symbol('bomb'),label('Бомба','Bomb'),label('Вибух пошкоджує сусідів і підриває інші бомби. Заряд м’яча дає лише пряме влучання у блок заряду.','Blasts damage neighbors and trigger other bombs. Only direct hits on power blocks charge the ball.')],
    [symbol('laser'),label('Лазер','Laser'),label('Пошкоджує весь ряд. Звичайний блок дає 100 очок, лазер, бомба й заряди — по 150.','Damages the whole row. Plain blocks give 100 points. Lasers, bombs and power blocks give 150 each.')]
  ]},
  {label:'Поради',rows:[
    [actionIcons.hint,'Підказка',label('Лампочка зупиняє час і показує шлях м’яча до наступного удару. Торкнися поля, щоб продовжити.','The bulb freezes time and shows the path to the next hit. Tap the field to resume.')],
    [actionIcons.stars,'Три зірки',label('Збережи всі три життя. Кожен пропущений м’яч коштує однієї зірки.','Keep all three lives. Each missed ball costs one star.')]
  ]}
];

function view({canvas,canInteract,change}) {
  let s,board,frame,previous,dragging,guide;
  const trail=[], effects=[];
  const badges=new Map();
  for(const [kind,sign] of Object.entries(symbols)){
    const badge=document.createElement('canvas');
    badge.width=badge.height=64;
    const ctx=badge.getContext('2d');
    dot(ctx,32,32,31,colors[kind] ?? '#ffe4a4');
    dot(ctx,32,32,27,'#10162c');
    ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold 48px sans-serif';ctx.fillText(sign,32,33);
    badges.set(kind,badge);
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const sprites=bitmap(pieces.url,draw);
  const sky=bitmap('games/orbit/sky.webp',draw);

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
    ctx.fillStyle="#111a36";
    ctx.fillRect(0,0,width,height);
    if(sky.naturalWidth) ctx.drawImage(sky,0,0,width,height);
    for(const b of s.blocks) {
      pieces.draw(ctx,sprites,b.color,b.x,b.y,40,18);
      if(b.kind==='armor' && b.hp===1){
        ctx.strokeStyle='#fff';ctx.lineWidth=1.7;
        ctx.beginPath();ctx.moveTo(b.x+15,b.y);ctx.lineTo(b.x+22,b.y+7);
        ctx.lineTo(b.x+17,b.y+10);ctx.lineTo(b.x+23,b.y+18);ctx.stroke();
      }else if(badges.has(b.kind)){
        ctx.drawImage(badges.get(b.kind),b.x+11,b.y,18,18);
      }
    }
    ctx.fillStyle='#070e22da';ctx.fillRect(0,0,width,25);
    for(let i=0;i<3;i++) dot(ctx,13+i*13,12,4,i<s.lives?'#ff8596':'#555471');
    ctx.textAlign='left';ctx.textBaseline='middle';ctx.font='bold 15px sans-serif';
    ctx.fillStyle='#fff6df';ctx.fillText(String(s.points).padStart(6,'0'),58,13);
    ctx.fillStyle='#ffca67';ctx.fillText('×'+model.multiplier(s),128,13);
    if(colors[s.power]){
      ctx.drawImage(badges.get(s.power),237,3,19,19);
      for(let i=0;i<s.charges;i++){
        ctx.fillStyle=colors[s.power];ctx.fillRect(262+i*22,8,18,9);
      }
    }
    for(const event of effects){
      const {block,type,age}=event;
      ctx.globalAlpha=1-age;
      if(type==='arc'){
        ctx.lineWidth=2.5;ctx.strokeStyle=colors.arc;
        ctx.beginPath();ctx.moveTo(event.from.x+20,event.from.y+9);
        ctx.lineTo((event.from.x+event.to.x)/2+24,(event.from.y+event.to.y)/2+3);
        ctx.lineTo(event.to.x+20,event.to.y+9);ctx.stroke();
      }else{
        const x=block.x+20,y=block.y+9;
        if(block.kind==='laser'){
          ctx.fillStyle='#ff697e';ctx.fillRect(0,y-2,width,4);
        }
        ctx.strokeStyle=colors[block.kind] ?? '#ffd371';ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(x,y,4+age*(block.kind==='bomb' ? 52 : 15),0,2*Math.PI);ctx.stroke();
        ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='bold 12px sans-serif';
        ctx.fillText(event.points ? '+'+event.points : '◆',x,y+age*21);
      }
    }
    ctx.globalAlpha=1;
    pieces.draw(ctx,sprites,5,s.paddle-s.half,floor-2,s.half*2,23);
    if(!s.dy && !guide){
      const rise=Math.sqrt(1-s.dx*s.dx);
      for(let step=1;step<=9;step++) dot(ctx,s.x+s.dx*step*10,s.y-rise*step*10,1.8,'#e9fcffaf');
    }
    if(guide) for(const [x,y] of guide) dot(ctx,x,y,2,'#7cfbff');
    const tint=colors[s.power] ?? '#78fcff';
    if(s.dy && !reduced.matches) trail.forEach(([x,y],i)=>dot(ctx,x,y,i*.7+1,tint+'77'));
    dot(ctx,s.x,s.y,12,tint+'70');
    dot(ctx,s.x,s.y,9,tint);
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
    const dt=Math.min((now-previous)/1000,.05);
    for(let i=effects.length-1;i>=0;i--){
      effects[i].age+=dt/.42;
      if(effects[i].age>=1) effects.splice(i,1);
    }
    const effect=model.advance(s,dt,reduced.matches ? undefined : effects);
    for(const event of effects) event.age ??= 0;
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
    if(!canInteract() || !s.dy || guide){
      if(!s.dy) effects.length=0;
      return stop();
    }
    if(frame==null){previous=performance.now();frame=requestAnimationFrame(tick);}
  }
  canvas.onpointerdown=e=>{
    if(!canInteract() || !e.isPrimary) return;
    // Touch pointers already have implicit capture in WebView.
    if(e.pointerType==='mouse' && e.buttons) canvas.setPointerCapture(e.pointerId);
    dragging={id:e.pointerId,rect:canvas.getBoundingClientRect()};
    if(guide){
      guide=null;
      if(!s.dy){model.launch(s);change('place');}
      else sync();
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
      s.dx=Math.abs(dx)<.08 ? Math.sign(s.dx)*.08 : dx;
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
    status:()=>guide ? resume : s.dy ? powers[s.power] ?? drag : launch,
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
  result:label('Очки {points} · Рекорд {best}','Score {points} · Best {best}'),
  sizeLabel:label('Ряди блоків','Block rows'),goal:label('Розбити блоки','Break blocks'),
  rating:label('Втрати на ★★★','Misses for ★★★'),icon:'M2 5h20v14H2zM2 12h20M12 5v7m-5 0v7m10-7v7',
  win:label('Орбіту очищено!','Orbit cleared!'),loss:label('Життя закінчилися','Out of lives')
});
