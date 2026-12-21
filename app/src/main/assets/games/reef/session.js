import {canvasSession,fit,bitmap} from '../../shared/canvas-session.js';
import {actionIcons} from '../../shared/game-icons.js';
import {guideDiagram} from '../../shared/control-guide.js';
import {stamp} from '../../shared/scene.js';
import {backs,clueCard,inks,marks,specimens} from './art.js';
import * as model from './model.js';
import {reef,label} from './catalog.js';

const sums={},gaps={};
for(let n=9;n<=11;n++) sums[n]=label('Один знак · сума '+n,'Same mark · sum '+n);
for(let n=5;n<=7;n++) gaps[n]=label('Один знак · різниця '+n,'Same mark · difference '+n);
const inspect=label('Стос зліва направо: від верхньої картки до дна','Stack from left to right: top card to bottom');
const again=label('Перевір знак і числа','Check the marks and numbers');
const peek=label('Цю пару можна зняти','This pair is available');
const controls=[
  {label:'Правила',example:[guideDiagram(stamp(clueCard(0,2),40,38,66,-5)+stamp(clueCard(0,7),119,38,66,5)),
    label('Сума 9: ◆2 і ◆7 утворюють пару','Sum 9: ◆2 and ◆7 make a pair')],
    rows:[[actionIcons.tap,label('Прочитай сорочки','Read the card backs'),label('Шукай однакові знаки. Числа мають дати вказану внизу суму або різницю. Обери дві картки, щоб відкрити мешканця рифу.','Find two matching marks. Their numbers must give the sum or difference shown below the board. Tap both cards to reveal a reef creature.')],
      [guideDiagram(stamp(clueCard(1,3),72,32,58)+stamp(clueCard(0,2),87,43,58)),label('Стоси','Stacks'),label('Доступні лише верхні картки. Якщо потрібна картка ще під іншою, зніми іншу пару. Утримуй стос для огляду. Повторний дотик скасовує вибір.','Only the top cards are available. If the card you need is buried, remove another pair first. Hold a stack to inspect it. Tap your selected card again to release it.')]]},
  {label:label('Течія','Current'),rows:[
    [actionIcons.tap,label('Огляд стосу','Inspect a stack'),label('Утримуй стос, щоб прочитати всі його картки зліва направо. Огляд безкоштовний: порівняй нижні картки перед вибором пари.','Hold a stack to read every card from left to right. Inspection is free. Compare the buried cards before choosing a pair.')],
    [guideDiagram(stamp(clueCard(0,2),80,38,67)),label('Продовжуй занурення','Continue a dive'),label('Після пари стоси під нею позначено стрілкою ↧. Візьми хоча б одну наступну картку з такого стосу, щоб продовжити занурення. Пара з двох інших стосів починає нове.','After a match, look for ↧ on the stacks beneath it. Use at least one of those stacks in the next pair to continue your dive. Matching two other stacks starts a new dive.')]
  ]},
  {label:'Поради',rows:[
    [actionIcons.hint,'Підказка',label('Лампочка підсвітить доступну пару. Коли друга картка схована під іншою, підказка покаже інший хід.','The bulb highlights an available pair. If your partner is buried it shows a different move.')],
    [actionIcons.stars,'Три зірки',label('Розбери стоси за мінімальну кількість занурень. Кожна помилка й підказка додає одиницю до витрат. Скасування вибору безкоштовне.','Use the fewest dives possible. Each mistake and hint adds one to your cost. Releasing a selected card is free.')]
  ]}
];

function view({canvas,canInteract,change}) {
  let s,board,cols,rows,timer,hold,pressed,preview,shown=[],matched=[];
  const faces=bitmap(specimens.url,draw), back=bitmap(backs,draw);
  function resize() {
    const ratio=canvas.clientWidth/canvas.clientHeight, count=s.piles.length;
    let best=0;
    for(let n=2;n<=count;n++) {
      const height=Math.ceil(count/n);
      const scale=Math.min(ratio/n,1/height);
      if(scale>best){best=scale;cols=n;rows=height;}
    }
    board=fit(canvas,cols,rows);
    draw();
  }
  const offset=row=>row===rows-1 ? (cols*rows-s.piles.length)/2 : 0;
  function draw(){
    if(!board) return;
    const {ctx}=board;
    ctx.clearRect(0,0,cols,rows);
    const top=model.tops(s), current=model.currentPiles(s);
    s.piles.forEach((pile,k)=>{
      const row=Math.floor(k/cols), x=k%cols+offset(row)+.055, y=row+.04;
      const i=pile.find(j=>matched.includes(j)) ?? top[k];
      if(i<0) return;
      const depth=pile.indexOf(i), face=s.cards[i], group=model.crest(face);
      const turned=s.open.includes(i) || matched.includes(i);
      for(let j=Math.min(depth,3);j>0;j--){
        ctx.fillStyle='#1f494a';ctx.strokeStyle='#c79b60';ctx.lineWidth=.014;
        ctx.fillRect(x+j*.011,y+j*.035,.86,.83);ctx.strokeRect(x+j*.011,y+j*.035,.86,.83);
      }
      ctx.fillStyle='#072d33';ctx.fillRect(x,y,.86,.83);
      if(turned) specimens.draw(ctx,faces,face,x,y,.86,.83);
      else if(back.naturalWidth) ctx.drawImage(back,x,y,.86,.83);
      ctx.strokeStyle=turned || shown.includes(i) ? '#fff09a' : '#b59764';
      ctx.lineWidth=turned || shown.includes(i) ? .044 : .013;
      ctx.strokeRect(x,y,.86,.83);
      ctx.textAlign='center';ctx.textBaseline='middle';
      if(current[k] && !matched.length){
        ctx.fillStyle='#e8ba66';ctx.fillRect(x,y,.20,.23);
        ctx.fillStyle='#263530';ctx.font='bold .20px sans-serif';
        ctx.fillText('↧',x+.10,y+.12);
      }
      if(turned){
        ctx.fillStyle='#04262de8';ctx.fillRect(x,y+.62,.86,.21);
        ctx.font='bold .18px sans-serif';ctx.fillStyle=inks[group];
        ctx.fillText(marks[group]+' '+s.clues[i],x+.43,y+.733);
      }else{
        ctx.fillStyle=inks[group];ctx.font='bold .24px sans-serif';
        ctx.fillText(marks[group],x+.43,y+.28);
        ctx.fillStyle='#fff6dc';ctx.font='bold .35px sans-serif';
        ctx.fillText(s.clues[i],x+.43,y+.57);
      }
    });
    if(preview!==undefined){
      const cards=s.piles[preview].filter(i=>!s.found.includes(s.cards[i])).reverse();
      const side=Math.min(.94,(cols-.12)/cards.length), y=(rows-side)/2;
      ctx.fillStyle='#031e25e8';ctx.fillRect(0,0,cols,rows);
      for(const [k,i] of cards.entries()){
        const x=(cols-cards.length*side)/2+k*side, g=model.crest(s.cards[i]);
        if(back.naturalWidth) ctx.drawImage(back,x+.015,y,side-.03,side);
        ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.fillStyle=inks[g];ctx.font='bold '+side*.24+'px sans-serif';
        ctx.fillText(marks[g],x+side*.5,y+side*.31);
        ctx.fillStyle='#fff4df';ctx.font='bold '+side*.34+'px sans-serif';
        ctx.fillText(s.clues[i],x+side*.5,y+side*.61);
      }
    }
  }

  canvas.onpointerdown=e=>{
    if(!canInteract() || shown.length || matched.length || !e.isPrimary) return;
    const [x,y]=board.point(e);
    const row=Math.floor(y), col=Math.floor(x-offset(row)), slot=row*cols+col;
    if(row<0 || col<0 || col>=cols || slot>=s.piles.length) return;
    if(model.tops(s)[slot]<0 || s.open.length===2) return;
    canvas.setPointerCapture(e.pointerId);
    pressed={id:e.pointerId,slot};
    hold=setTimeout(()=>{if(canInteract()){preview=slot;change();}},380);
  };
  function release(){
    clearTimeout(hold);pressed=undefined;preview=undefined;
  }
  canvas.onpointercancel=()=>{release();change();};
  canvas.onpointerup=e=>{
    if(pressed?.id!==e.pointerId) return;
    const {slot}=pressed, inspected=preview!==undefined;
    release();
    if(!canInteract()) return;
    if(inspected){change();return;}
    const i=model.tops(s)[slot], first=s.open[0];
    const effect=model.flip(s,i);
    if(effect==='match') matched=[first,i];
    if(effect) change(effect);
  };
  function sync(){
    if(!canInteract()) release();
    draw();
    clearTimeout(timer);
    if(!canInteract() || (!shown.length && !matched.length && s.open.length<2)) return;
    timer=setTimeout(()=>{
      if(shown.length) shown=[];
      else if(matched.length) matched=[];
      else s.open=[];
      change();
    },shown.length ? 1200 : matched.length ? 500 : 850);
  }
  return {
    start(record){release();s=record;shown=[];matched=[];resize();},resize,sync,
    status:()=>preview!==undefined ? inspect : shown.length ? peek : s.open.length===2 ? again : (s.difference ? gaps : sums)[s.target],
    hint(){
      if(shown.length || matched.length || s.open.length===2) return false;
      shown=model.hint(s);
      if(!shown.includes(s.open[0])) s.open=[];
      s.hints++;
      s.moves++;
    },
    dispose(){release();clearTimeout(timer);}
  };
}

export const createSession=context=>canvasSession(context,{
  ...reef,model,view,controls,
  sizeLabel:label('Кількість пар','Number of pairs'),goal:label('Знайти пари','Find pairs'),
  rating:label('Витрати на ★★★','Cost for ★★★'),icon:'M3 4h7v16H3zM14 4h7v16h-7z',
  win:label('Усі пари знайдено!','All pairs found!')
});
