import {canvasSession,fit,bitmap} from '../../shared/canvas-session.js';
import {actionIcons} from '../../shared/game-icons.js';
import {guideDiagram} from '../../shared/control-guide.js';
import {stamp} from '../../shared/scene.js';
import {fox,den,plate,pieces,star} from './art.js';
import * as model from './model.js';
import {grove,label} from './catalog.js';

const collect=label('Збери всі зорі й повернися до нірки вдень','Collect every star and reach the den by day');
const phases=[label('День · збирай зорі ☀','Day · collect ☀ stars'),label('Ніч · збирай зорі ☾','Night · collect ☾ stars')];
const waitForNight=label('Ця зоря сяє вночі. Знайди плиту','Night star. Find a switch');
const waitForDay=label('Ця зоря сяє вдень. Знайди плиту','Day star. Find a switch');
const dawn=label('Увімкни день і йди до нірки','Switch to day and reach the den');
const home=label('До нірки, поки день!','Get home before nightfall!');
const locked=label('Брама закрита. Наступи на плиту ☀☾','Gate shut. Step onto a ☀☾ plate');
const controls=[
  {label:'Правила',example:[guideDiagram(stamp(fox,32,38,52)+'<path stroke="#396755" fill="none" stroke-width="5" d="M63 38h36l-10-10m10 10L89 48"/>'+stamp(plate,132,38,48)),label('Наступи на плиту, щоб змінити відкриті брами','Step on a plate to switch the open gates')],
    rows:[[actionIcons.tap,label('Крок','Step'),label('Проведи пальцем у напрямку кроку, торкнися сусідньої клітинки або натисни стрілку на клавіатурі.','Swipe in the direction of a step, tap a neighboring cell or press an arrow key.')],
      [guideDiagram(stamp(plate,80,38,70)),label('Сонце й Місяць','Sun and moon'),label('Кожен вхід на плиту перемикає фазу. Суцільна перекладина закриває прохід, розрив між стовпчиками відкриває його.','Each entry onto a plate switches the phase. A solid bar shuts the passage. A gap between the posts opens it.')],
      [guideDiagram(stamp(star,80,38,65)),label('Зорі','Stars'),label('Золоту зорю з ☀ можна забрати вдень, синю з ☾ — вночі. Тьмяна зоря лишиться на місці. Обирай, які зорі зібрати до наступної плити.','Pick up gold ☀ stars by day and blue ☾ stars at night. Dim stars stay put. Decide which stars to collect before the next switch.')],
      [guideDiagram(stamp(den,80,38,74)),label('Нірка','Den'),collect]]},
  {label:'Поради',rows:[
    [actionIcons.hint,'Підказка',label('Блакитна стежка покаже наступні кроки найкоротшого маршруту через решту зірок.','The blue trail shows the next steps on the shortest route via all remaining stars.')],
    [actionIcons.stars,'Три зірки',label('Зроби мінімум кроків. Лічильник враховує й повернення з тупиків.','Use the fewest possible steps. The target includes backtracking from dead ends.')]
  ]}
];

function view({canvas,canInteract,change}) {
  let s,board,gesture,bumped,from,ending=0,hint=[];
  const tiles=document.createElement('canvas');
  const sprites=bitmap(pieces.url,draw);
  const ground=bitmap('games/grove/ground.webp',()=>{if(s) resize();});
  function resize() {
    const n=s.size;
    board=fit(canvas,n,n);
    tiles.width=tiles.height=Math.min(canvas.width,canvas.height);
    const ctx=tiles.getContext('2d');
    ctx.scale(tiles.width/n,tiles.height/n);
    ctx.fillStyle='#e9cc8d';
    ctx.fillRect(0,0,n,n);
    if(ground.naturalWidth) ctx.drawImage(ground,0,0,n,n);
    // Keep each swipe's destination visible even in open junctions.
    ctx.fillStyle='#71452245';
    for(let i=1;i<n;i++){
      ctx.fillRect(i-.009,0,.018,n);
      ctx.fillRect(0,i-.009,n,.018);
    }
    ctx.lineCap='round';
    ctx.beginPath();
    s.paths.forEach((paths,i)=>{
      const x=i%n,y=Math.floor(i/n);
      if(x===0 || !paths.includes(i-1)){ctx.moveTo(x,y);ctx.lineTo(x,y+1);}
      if(!paths.includes(i-n)){ctx.moveTo(x,y);ctx.lineTo(x+1,y);}
    });
    ctx.rect(0,0,n,n);
    for(const [width,color] of [[.20,'#333c29'],[.14,'#60633c'],[.05,'#a9aa69']]){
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
    if(s.phase){
      ctx.fillStyle='#1a2b6580';
      ctx.fillRect(0,0,n,n);
    }
    function tile(index,i,side=.84) {
      const margin=(1-side)/2;
      pieces.draw(ctx,sprites,index,i%n+margin,Math.floor(i/n)+margin,side,side);
    }
    function badge(i,phase){
      const x=i%n+.67,y=Math.floor(i/n)+.66;
      ctx.fillStyle=phase ? '#17387c' : '#6b360b';
      ctx.strokeStyle=phase ? '#b7efff' : '#ffdb73';
      ctx.lineWidth=.035;
      ctx.beginPath();ctx.arc(x,y,.187,0,2*Math.PI);ctx.fill();ctx.stroke();
      ctx.font='bold .34px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillStyle='#fff';
      ctx.fillText(phase ? '☾' : '☀',x,y+.01);
    }
    function trail(cells,color) {
      ctx.beginPath();
      for(const i of cells) ctx.lineTo(i%n+.5,Math.floor(i/n)+.5);
      ctx.lineWidth=.14;
      ctx.strokeStyle=color;
      ctx.lineJoin=ctx.lineCap='round';
      ctx.stroke();
    }
    trail(s.trail,'#9b592e88');
    for(const i of s.plates) tile(3,i);
    for(const {a,b,phase} of s.gates){
      const x=((a%n)+(b%n)+1)/2, y=(Math.floor(a/n)+Math.floor(b/n)+1)/2;
      const vertical=Math.abs(a-b)===1;
      const open=phase===s.phase;
      ctx.save();
      ctx.translate(x,y);
      if(!vertical) ctx.rotate(Math.PI/2);
      ctx.lineCap='round';
      for(const [thickness,color] of [[.17,'#312d32'],[.09,phase ? '#b4e0ff' : '#ffd560']]){
        ctx.lineWidth=thickness;
        ctx.strokeStyle=color;
        ctx.beginPath();
        ctx.moveTo(0,-.42);ctx.lineTo(0,open ? -.27 : .42);
        if(open){ctx.moveTo(0,.27);ctx.lineTo(0,.42);}
        ctx.stroke();
      }
      ctx.translate(0,open ? -.34 : 0);
      if(!vertical) ctx.rotate(-Math.PI/2);
      ctx.fillStyle=phase ? '#243362' : '#644019';
      ctx.beginPath();ctx.arc(0,0,.17,0,2*Math.PI);ctx.fill();
      ctx.fillStyle='#fff3c6';ctx.font='bold .28px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(phase ? '☾' : '☀',0,.012);
      ctx.restore();
    }
    tile(2,s.exit);
    badge(s.exit,0);
    for(const i of s.stars){
      const phase=s.starPhase[i], active=phase===s.phase;
      ctx.fillStyle=phase ? '#2761b0' : '#a56613';
      ctx.beginPath();ctx.arc(i%n+.5,Math.floor(i/n)+.5,.375,0,2*Math.PI);ctx.fill();
      ctx.globalAlpha=active ? 1 : .48;
      tile(1,i,active ? .79 : .58);
      ctx.globalAlpha=1;
      badge(i,phase);
    }
    trail([s.pos,...hint],'#1385d8');
    if(from==null) tile(0,s.pos);
    else {
      // Hop through the door, then let the collected stars rise over the den.
      const hop=Math.min(1,ending*2.5),shrink=Math.min(1,Math.max(0,(ending-.32)*4));
      const x=n-.5+(from%n-n+1)*(1-hop);
      const y=n-.5+(Math.floor(from/n)-n+1)*(1-hop)-.38*Math.sin(hop*Math.PI);
      const side=.84*(1-shrink);
      if(side>0) pieces.draw(ctx,sprites,0,x-side/2,y-side/2,side,side);
      for(let i=0;i<s.total;i++){
        const p=Math.min(1,Math.max(0,(ending-.38-i*.055)*2.8));
        if(!p) continue;
        const angle=(i+.5)*Math.PI/(s.total*2);
        const r=(1-(1-p)**3)*1.65,w=.54*(p+.37*Math.sin(p*Math.PI));
        pieces.draw(ctx,sprites,1,n-.5-Math.cos(angle)*r-w/2,n-.5-Math.sin(angle)*r-w/2,w,w);
      }
    }
    if(s.stars.includes(s.pos)) badge(s.pos,s.starPhase[s.pos]);
  }
  function move(next) {
    bumped=model.blocked(s,s.pos,next);
    if(bumped){change('arrowBump');return;}
    const old=s.pos,phase=s.phase;
    const effect=model.step(s,next);
    if(s.pos===s.exit && !s.stars.length && !s.phase && !matchMedia('(prefers-reduced-motion: reduce)').matches) from=old;
    if(effect){
      hint=[];
      change(effect,phase===s.phase ? effect : s.phase ? 'night' : 'day');
    }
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
    start(record){s=record;from=null;ending=0;bumped=false;hint=[];gesture=null;resize();},resize,
    endFrame(progress){ending=progress;draw();},
    sync(){if(!canInteract()) gesture=null; draw();},
    status(){
      if(bumped) return locked;
      if(!s.stars.length) return s.phase ? dawn : home;
      if(s.stars.includes(s.pos)) return s.phase ? waitForDay : waitForNight;
      return phases[s.phase];
    },
    hint(){bumped=false;hint=model.route(s).slice(0,4);},
    dispose(){window.removeEventListener('keydown',key);}
  };
}

export const createSession=context=>canvasSession(context,{
  ...grove,model,view,controls,sizeText:n=>n+'×'+n,
  sizeLabel:label('Розмір лабіринту','Maze size'),goal:label('Зірки та нірка','Stars and den'),
  rating:label('Кроки на ★★★','Steps for ★★★'),icon:'M3 21V3h18v18H9V9h6v6',
  win:label('Лисеня вдома!','The fox is home!')
});
