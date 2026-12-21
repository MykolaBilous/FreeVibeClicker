import {canvasSession,fit,sprite} from '../../shared/canvas-session.js';
import {actionIcons} from '../../shared/game-icons.js';
import {guideDiagram} from '../../shared/control-guide.js';
import {stamp} from '../../shared/scene.js';
import {card} from './art.js';
import * as model from './model.js';
import {reef,label} from './catalog.js';

const pick=label('Відкрий дві однакові картки','Turn over two matching cards');
const again=label('Запам’ятай ці картки','Remember these cards');
const peek=label('Знайди підсвічену пару','Find the highlighted pair');
const controls=[
  {label:'Правила',example:[guideDiagram(stamp(card(2),40,38,68,-6)+stamp(card(2),120,38,68,6)),pick],
    rows:[[actionIcons.tap,label('Знайди пару','Match a pair'),label('Торкнися двох карток по черзі. Однакові залишаться відкритими, різні знову сховаються.','Tap two cards in turn. Matching cards stay face up. Different cards turn back over.')]]},
  {label:'Поради',rows:[
    [actionIcons.hint,'Підказка',label('Лампочка ненадовго відкриває пару. Спершу обери картку, щоб знайти саме її пару.','The bulb briefly reveals a pair. Pick a card first to find its partner.')],
    [actionIcons.stars,'Три зірки',label('Кожна невдала спроба й підказка додає одне очко штрафу. Вкладися в межу на панелі задач.','Each miss and hint costs one point. Stay within the limit on the task panel.')]
  ]}
];

function view({canvas,canInteract,change}) {
  let s,board,cols,rows,timer,shown=[];
  const sprites=Array.from({length:21},(_,i)=>sprite(card(i-1),draw));
  function resize() {
    const ratio=canvas.clientWidth/canvas.clientHeight;
    const count=s.cards.length;
    let best=0;
    for(let n=2;n<=count;n++) {
      const height=Math.ceil(count/n);
      const scale=Math.min(ratio/n,1/height);
      if(scale>best){best=scale; cols=n; rows=height;}
    }
    board=fit(canvas,cols,rows);
    draw();
  }
  const offset=row=>row===rows-1 ? (cols*rows-s.cards.length)/2 : 0;
  function draw() {
    if(!board) return;
    const {ctx}=board;
    ctx.clearRect(0,0,cols,rows);
    s.cards.forEach((face,i)=>{
      const row=Math.floor(i/cols), x=i%cols+offset(row);
      const done=s.found.includes(face);
      const visible=done || s.open.includes(i) || shown.includes(i);
      const image=sprites[visible ? face+1 : 0];
      if(!image.naturalWidth) return;
      ctx.globalAlpha=done ? .54 : 1;
      ctx.drawImage(image,x,row,1,1);
      ctx.globalAlpha=1;
      if(visible) {
        ctx.strokeStyle=done ? '#84ffbb' : '#ffd53c';
        ctx.lineWidth=.045;
        ctx.beginPath();
        ctx.roundRect(x+.04,row+.03,.92,.91,.16);
        ctx.stroke();
      }
    });
  }

  canvas.onpointerdown=e=>{
    if(!canInteract() || shown.length) return;
    const [x,y]=board.point(e);
    const row=Math.floor(y), col=Math.floor(x-offset(row));
    if(col<0 || col>=cols) return;
    const effect=model.flip(s,row*cols+col);
    if(effect) change(effect);
  };
  function sync() {
    draw();
    clearTimeout(timer);
    if(!canInteract() || (!shown.length && s.open.length<2)) return;
    timer=setTimeout(()=>{
      if(shown.length) shown=[];
      else s.open=[];
      change();
    },shown.length ? 1200 : 850);
  }
  return {
    start(record){s=record;shown=[];resize();},resize,sync,
    status:()=>shown.length ? peek : s.open.length===2 ? again : pick,
    hint(){
      if(shown.length || s.open.length===2) return false;
      shown=model.hint(s);
      s.hints++;
      s.moves++;
    },
    dispose(){clearTimeout(timer);}
  };
}

export const createSession=context=>canvasSession(context,{
  ...reef,model,view,controls,
  sizeLabel:label('Кількість пар','Number of pairs'),goal:label('Знайти пари','Find pairs'),
  rating:label('Штраф на ★★★','Penalty for ★★★'),icon:'M3 4h7v16H3zM14 4h7v16h-7z',
  win:label('Усі пари знайдено!','All pairs found!')
});
