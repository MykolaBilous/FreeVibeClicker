import {canvasSession,fit,bitmap} from '../../shared/canvas-session.js';
import {actionIcons} from '../../shared/game-icons.js';
import {guideDiagram} from '../../shared/control-guide.js';
import {stamp} from '../../shared/scene.js';
import {card,specimens} from './art.js';
import * as model from './model.js';
import {reef,label} from './catalog.js';

const pick=label('З’єднай пару · до 2 поворотів','Link a pair · up to 2 turns');
const fall=label('До 2 поворотів · карти падають ↓','Up to 2 turns · cards fall ↓');
const drift=label('До 2 поворотів · карти пливуть →','Up to 2 turns · cards drift →');
const blocked=label('Шлях перекритий. Звільни прохід','Path blocked. Clear a route');
const shuffled=label('Ходи скінчилися. Карти перемішано','No moves left. Cards reshuffled');
const controls=[
  {label:'Правила',example:[guideDiagram(stamp(card(0),26,48,45)+stamp(card(0),134,48,45)+
    '<path d="M26 25V8H134V25" fill="none" stroke="#008575" stroke-width="5" stroke-linejoin="round"/>'),pick],
    rows:[[actionIcons.tap,label('Однакові малюнки','Matching pictures'),label('Торкнися двох однакових карток. Лінія між ними проходить через порожні місця або навколо поля. Повторний дотик знімає вибір.','Tap two identical cards. The line can cross empty spaces or go around the outside. Tap again to deselect.')],
      [guideDiagram(stamp(card(1),50,20,34)+stamp(card(1),50,57,34)+'<path d="M98 10V64l-12-13m12 13 12-13" stroke="#007e80" stroke-width="6" fill="none"/>'),label('Течія','Current'),label('На рівнях зі стрілкою карти зсуваються в її бік після кожної пари. Якщо ходи скінчаться, решта карт перемішається.','On levels with an arrow, cards slide that way after each pair. If no moves remain, the remaining cards shuffle.')]]},
  {label:'Поради',rows:[
    [actionIcons.hint,'Підказка',label('Лампочка покаже вільний шлях. Спершу вибери картку, щоб перевірити її пару.','The bulb shows a clear path. Select a card first to look for its partner.')],
    [actionIcons.stars,'Три зірки',label('Підказка або спроба з’єднати перекриту пару коштує одного штрафного бала. Зміна вибору безкоштовна.','A hint or an attempt to link a blocked pair costs one penalty point. Changing your selection is free.')]
  ]}
];

function view({canvas,canInteract,change}){
  let s,board,rotated,w,h,timer,trace,message;
  const faces=bitmap(specimens.url,draw);
  const back=bitmap('games/reef/backs.webp',draw);
  const margin=.32;
  function resize(){
    rotated=canvas.clientWidth>canvas.clientHeight;
    w=(rotated ? s.rows : s.cols)+2*margin;
    h=(rotated ? s.cols : s.rows)+2*margin;
    board=fit(canvas,w,h);
    draw();
  }
  function center(x,y){
    const coord=v=>margin+.5+Math.max(-.7,v);
    return rotated ? [coord(Math.min(y,s.rows-.3)),coord(Math.min(x,s.cols-.3))] :
      [coord(Math.min(x,s.cols-.3)),coord(Math.min(y,s.rows-.3))];
  }
  function draw(){
    if(!board) return;
    const {ctx}=board;
    ctx.clearRect(0,0,w,h);
    const cards=trace?.cards ?? s.cards;
    cards.forEach((face,i)=>{
      const [x,y]=center(i%s.cols,Math.floor(i/s.cols));
      if(face===null){
        ctx.globalAlpha=.20;
        if(back.naturalWidth) ctx.drawImage(back,x-.45,y-.45,.9,.9);
        ctx.globalAlpha=1;
        return;
      }
      const marked=trace ? trace.pair.includes(i) : i===s.selected;
      ctx.fillStyle='#00313e';
      ctx.lineWidth=marked ? .067 : .02;
      ctx.strokeStyle=marked ? '#fff272' : '#d4ae72';
      ctx.beginPath();
      if(ctx.roundRect) ctx.roundRect(x-.454,y-.454,.908,.908,.09);
      else ctx.rect(x-.454,y-.454,.908,.908);
      ctx.fill();
      ctx.stroke();
      specimens.draw(ctx,faces,face,x-.408,y-.408,.816,.816);
    });
    if(!trace) return;
    ctx.beginPath();
    for(const [x,y] of trace.path) ctx.lineTo(...center(x,y));
    ctx.lineJoin=ctx.lineCap='round';
    for(const [width,color] of [[.135,'#04232c'],[.073,'#69ffe0']]){
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
    }
  }
  function sync(){
    draw();
    clearTimeout(timer);
    if(canInteract() && (trace || message)){
      timer=setTimeout(()=>{
        if(trace) trace=null;
        else message=null;
        change();
      },trace ? trace.hint ? 1300 : 300 : 1400);
    }
  }
  canvas.onpointerdown=e=>{
    if(!canInteract() || !e.isPrimary || trace) return;
    let [x,y]=board.point(e).map(v=>Math.floor(v-margin));
    if(rotated) [x,y]=[y,x];
    if(x<0 || x>=s.cols || y<0 || y>=s.rows) return;
    const i=y*s.cols+x, first=s.selected;
    const path=first===null ? null : model.link(s,first,i);
    if(path) trace={pair:[first,i],path,cards:s.cards.slice()};
    const before=s.shuffles;
    const effect=model.pick(s,i);
    if(!effect) return;
    message=effect==='arrowBump' ? blocked : s.shuffles!==before ? shuffled : null;
    change(effect);
  };
  return {
    start(record){s=record;trace=message=null;resize();},resize,sync,
    status:()=>message ?? (s.gravity ? rotated ? drift : fall : pick),
    hint(){
      if(trace) return false;
      const pair=model.hint(s);
      trace={pair,path:model.link(s,...pair),hint:true};
      message=null;
      s.selected=pair[0];
      s.hints++;s.moves++;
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
