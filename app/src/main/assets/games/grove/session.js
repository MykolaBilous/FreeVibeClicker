import {canvasSession,fit,sprite} from '../../shared/canvas-session.js';
import {actionIcons} from '../../shared/game-icons.js';
import {guideDiagram} from '../../shared/control-guide.js';
import {stamp} from '../../shared/scene.js';
import {star,fox,den} from './art.js';
import * as model from './model.js';
import {grove,label} from './catalog.js';

const swipe=label('Проведи пальцем у напрямку кроку','Swipe in the direction of a step');
const collect=label('Збери зірки й дістанься нірки','Collect the stars and reach the den');
const home=label('Час повертатися до нірки!','Head back to the den!');
const controls=[
  {label:'Правила',example:[guideDiagram(stamp(fox,32,38,52)+'<path stroke="#396755" fill="none" stroke-width="5" d="M63 38h36l-10-10m10 10L89 48"/>'+stamp(star,132,38,48)),swipe],
    rows:[[actionIcons.tap,label('Крок','Step'),label('Також можна торкнутися сусідньої клітинки або натиснути стрілку на клавіатурі. Зелені огорожі перекривають шлях.','You can also tap a neighboring cell or press an arrow key. Green hedges block the path.')],
      [guideDiagram(stamp(den,80,38,74)),label('Нірка','Den'),collect]]},
  {label:'Поради',rows:[
    [actionIcons.hint,'Підказка',label('Блакитна стежка покаже наступні кроки найкоротшого маршруту через решту зірок.','The blue trail shows the next steps on the shortest route via all remaining stars.')],
    [actionIcons.stars,'Три зірки',label('Зроби мінімум кроків. Лічильник враховує й повернення з тупиків.','Use the fewest possible steps. The target includes backtracking from dead ends.')]
  ]}
];

function view({canvas,canInteract,change}) {
  let s,board,gesture,hint=[];
  const tiles=document.createElement('canvas');
  const sprites=[fox,star,den].map(art=>sprite(art,draw));
  function resize() {
    const n=s.size;
    board=fit(canvas,n,n);
    tiles.width=tiles.height=Math.min(canvas.width,canvas.height);
    const ctx=tiles.getContext('2d');
    ctx.scale(tiles.width/n,tiles.height/n);
    ctx.fillStyle='#fff0bc';
    ctx.fillRect(0,0,n,n);
    ctx.lineCap='round';
    ctx.beginPath();
    s.paths.forEach((paths,i)=>{
      const x=i%n,y=Math.floor(i/n);
      ctx.fillStyle=(x+y)%2 ? '#ffdfa6' : '#ffebb9';
      ctx.fillRect(x,y,1,1);
      if(x===0 || !paths.includes(i-1)){ctx.moveTo(x,y);ctx.lineTo(x,y+1);}
      if(!paths.includes(i-n)){ctx.moveTo(x,y);ctx.lineTo(x+1,y);}
    });
    ctx.rect(0,0,n,n);
    for(const [width,color] of [[.19,'#185740'],[.13,'#479949'],[.05,'#98ce4c']]){
      ctx.lineWidth=width;
      ctx.strokeStyle=color;
      ctx.stroke();
    }
    draw();
  }
  function draw() {
    if(!board) return;
    const n=s.size,{ctx}=board;
    ctx.drawImage(tiles,0,0,n,n);
    function tile(index,i) {
      if(sprites[index].naturalWidth) ctx.drawImage(sprites[index],i%n+.06,Math.floor(i/n)+.06,.88,.88);
    }
    function trail(cells,color) {
      ctx.beginPath();
      for(const i of cells) ctx.lineTo(i%n+.5,Math.floor(i/n)+.5);
      ctx.lineWidth=.14;
      ctx.strokeStyle=color;
      ctx.lineJoin=ctx.lineCap='round';
      ctx.stroke();
    }
    trail(s.trail,'#da9a59');
    tile(2,s.exit);
    for(const i of s.stars) tile(1,i);
    trail([s.pos,...hint],'#1385d8');
    tile(0,s.pos);
  }
  function move(next) {
    const effect=model.step(s,next);
    if(effect){hint=[];change(effect);}
  }
  canvas.onpointerdown=e=>{
    if(!canInteract() || !e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    gesture=e;
  };
  canvas.onpointercancel=()=>{gesture=null;};
  canvas.onpointerup=e=>{
    if(!gesture || !canInteract() || e.pointerId!==gesture.pointerId) return;
    const dx=e.clientX-gesture.clientX, dy=e.clientY-gesture.clientY;
    gesture=null;
    if(Math.hypot(dx,dy)>12) return move(s.pos+(Math.abs(dx)>Math.abs(dy) ? Math.sign(dx) : Math.sign(dy)*s.size));
    const [x,y]=board.point(e);
    if(x>=0 && x<s.size && y>=0 && y<s.size) move(Math.floor(x)+Math.floor(y)*s.size);
  };
  function key(e) {
    if(!canInteract() || !s) return;
    const dir={ArrowLeft:-1,ArrowRight:1,ArrowUp:-s.size,ArrowDown:s.size}[e.key];
    if(dir){e.preventDefault();move(s.pos+dir);}
  }
  window.addEventListener('keydown',key);
  return {
    start(record){s=record;hint=[];gesture=null;resize();},resize,
    sync(){if(!canInteract()) gesture=null; draw();},
    status:()=>s.stars.length ? collect : home,
    hint(){hint=model.route(s).slice(0,4);},
    dispose(){window.removeEventListener('keydown',key);}
  };
}

export const createSession=context=>canvasSession(context,{
  ...grove,model,view,controls,sizeText:n=>n+'×'+n,
  sizeLabel:label('Розмір лабіринту','Maze size'),goal:label('Зірки та нірка','Stars and den'),
  rating:label('Кроки на ★★★','Steps for ★★★'),icon:'M3 21V3h18v18H9V9h6v6',
  win:label('Лисеня вдома!','The fox is home!')
});
