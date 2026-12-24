import {fit} from '../../shared/canvas-session.js';
import {translator} from '../../shared/locale.js';
import {label,resources} from './catalog.js';
import {background,box,cardArt,layout,text} from './art.js';
import {HOME,STOCK,WASTE,DONE,foundation,movable,play,targets,hint,finishMoves,undo} from './model.js';

const blocked=label('Спочатку заповни всі стовпчики','Fill all columns first');
const invalid=label('Сюди не можна покласти карту','You can’t play that here');
const group=label('Вибери коротший ряд','Choose a shorter run');
const stuck=label('Спробуй скасувати хід','Try undoing a move');
const covered=label('Спершу відкрий карту','Uncover the card first');
const stockTip=label('Торкнися колоди','Tap the stock');
const targetTip=label('Торкнися золотої рамки','Tap the gold outline');
const moves=label('Ходів: {n}','Moves: {n}');
const count=label('Добір: {n}','Draw: {n}');
const cells=label('Комірок: {n}','Cells: {n}');
const suits=label('Мастей: {n}','Suits: {n}');

export function view({canvas,canInteract,change,get}){
  const t=translator(resources);
  const undoButton=get('cards-undo'), finish=get('cards-finish');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let s,board,surface,sprite,selected,options=[],mark,press,drag,message,frame,motion,auto;
  const status=()=>message ? t(message) : mark ? t(mark[0]===STOCK ? stockTip : targetTip) :
    t({klondike:count,freecell:cells,spider:suits}[s.id],{n:s.size})+'   ·   '+t(moves,{n:s.moves});

  function cancel(){
    cancelAnimationFrame(frame);
    frame=motion=drag=press=null;
  }
  function clear(){
    cancel();
    selected=message=mark=null;
    options=[];
  }
  function resize(){
    const width=canvas.clientWidth, height=canvas.clientHeight;
    if(!width || !height) return;
    cancel();
    surface=fit(canvas,width,height);
    board=layout(s,width,height);
    draw();
  }
  function draw(){
    if(!surface) return;
    const {ctx}=surface;
    const {slots,rect,w,h,width,height}=board;
    const p=motion ? (performance.now()-motion.time)/motion.duration : 1;
    if(p>=1) motion=null;
    background(ctx,s,board,sprite);
    function outline(r,color,end=r){
      box(ctx,r.x-1,r.y-1,w+2,end.y-r.y+h+2,w*.1,null,color,3);
    }
    function card(value,x,y,step=h){
      if(x+w<0 || x>width || y+h<0 || y>height) return;
      const image=sprite(value);
      // Keep the index visible even when a tall column has to overlap
      // more tightly in landscape. The final card is always full size.
      if(value!=='back' && step<h*.35){
        ctx.drawImage(image,0,0,200,96,x,y,w,step+1);
      }else ctx.drawImage(image,x,y,w,h);
    }
    slots.forEach((slot,i)=>{
      if(i===STOCK) return;
      const pile=s.piles[i];
      const moving=drag && selected.i===i ? selected.n : motion?.counts[i] ?? 0;
      const end=pile.length-moving;
      const first=i===WASTE ? Math.max(0,pile.length-3) : i>=HOME ? Math.max(0,end-1) : 0;
      for(let j=first;j<end;j++){
        const r=rect(i,j);
        card(j<s.hidden[i] ? 'back' : pile[j],r.x,r.y,j<end-1 && i<HOME ? slot.step : h);
      }
      if(!drag && selected?.i===i) outline(rect(i,pile.length-selected.n),'#57fff0',rect(i));
      if(options.includes(i)) outline(rect(i),mark || drag?.target===i ? '#ffd24a' : '#c4ff87');
    });
    if(mark?.[0]===STOCK) outline(slots[STOCK],'#ffd24a');
    const line=status();
    const size=Math.max(12,Math.min(16,width*.037));
    if(message || mark){
      const bar=Math.min(width-4,line.length*size*.59+28);
      box(ctx,(width-bar)/2,height-29,bar,27,13,'#06172bdf','#ffe197');
    }
    text(ctx,line,width/2,height-15,size,message || mark ? '#ffe49e' : '#dbfff1d9',width-18);
    if(drag){
      const {i,n}=selected,pile=s.piles[i];
      const step=Math.min(h*.4,slots[i].step);
      box(ctx,drag.x+2,drag.y+5,w,h+step*(n-1),w*.1,'#01162277');
      for(let j=0;j<n;j++) card(pile[pile.length-n+j],drag.x,drag.y+j*step,j<n-1 ? step : h);
    }
    if(motion){
      const {counts,from,deal}=motion;
      for(const [to,n] of counts.entries()){
        if(!n) continue;
        const pile=s.piles[to];
        for(let j=0;j<n;j++){
          const k=pile.length-n+j, end=rect(to,k);
          const y=from.y+from.step*j;
          const t=deal ? Math.max(0,Math.min(1,p*1.45-(to===WASTE ? j*.14 : to*.05))) : p;
          const ease=1-(1-t)**3;
          card(deal && t<.32 ? 'back' : pile[k],from.x+(end.x-from.x)*ease,
            y+(end.y-y)*ease-6*Math.sin(Math.PI*t));
        }
      }
      schedule();
    }
  }

  function schedule(){
    if(!frame) frame=requestAnimationFrame(()=>{frame=null;draw();});
  }
  function sync(){
    if(!canInteract()) cancel();
    if(surface) board=layout(s,board.width,board.height);
    undoButton.disabled=!canInteract() || !s.moves;
    auto=finishMoves(s);
    finish.hidden=!auto;
    finish.disabled=!canInteract();
    draw();
  }
  function choose(i,n){
    selected={i,n};
    options=targets(s,i,n);
  }
  function act(move){
    const [i,to,n]=move;
    const origin=drag ?? board.rect(i,s.piles[i].length-(n ?? 1));
    const from={...origin,step:board.slots[i].step};
    const stock=s.piles[STOCK].length;
    const collected=s.piles[DONE].length;
    clear();
    const effect=play(s,move);
    if(!effect){
      message=i===STOCK && s.id==='spider' ? blocked : invalid;
      return change('arrowBump');
    }
    // A completed Spider run is already off the table. Never animate the
    // newly exposed card beneath it as though it were the one just played.
    if(!reduce.matches && s.piles[DONE].length===collected && (i!==STOCK || stock)){
      const counts=[];
      if(i!==STOCK) counts[to]=n;
      else if(s.id==='spider') counts.push(...Array(10).fill(1));
      else counts[WASTE]=Math.min(stock,s.size);
      motion={from,counts,deal:i===STOCK,time:performance.now(),duration:i===STOCK ? 255 : 155};
    }
    change(effect);
  }

  undoButton.onclick=()=>{
    if(!canInteract()) return;
    clear();
    change(undo(s));
  };
  finish.onclick=()=>{
    if(!canInteract() || !auto) return;
    clear();
    for(const move of auto) play(s,move);
    change('match');
  };

  function tap(hit){
    if(!hit){clear();return draw();}
    const {i,n}=hit;
    if(i===STOCK) return act([STOCK]);
    if(selected && options.includes(i)) return act([selected.i,i,selected.n]);
    if(selected?.i===i && selected.n===n){
      const goal=n===1 && foundation(s,i);
      if(goal) return act(goal);
      clear();
      return draw();
    }
    clear();
    if(n<=movable(s,i)){
      choose(i,n);
      if(!options.length) message=n>1 ? group : invalid;
    }else if(s.piles[i].length && i<HOME){
      message=s.piles[i].length-n<s.hidden[i] ? covered : group;
    }
    draw();
  }
  canvas.onpointerdown=e=>{
    if(!canInteract() || !surface || !e.isPrimary || e.button!==0) return;
    cancel();
    const bounds=canvas.getBoundingClientRect();
    const [x,y]=surface.point(e,bounds);
    press={bounds,x,y,hit:board.hit(x,y,!!selected),id:e.pointerId};
    canvas.setPointerCapture(e.pointerId);
    draw();
  };
  canvas.onpointermove=e=>{
    if(!press?.hit || e.pointerId!==press.id || !canInteract()) return;
    const [x,y]=surface.point(e,press.bounds);
    if(!drag){
      if(Math.hypot(x-press.x,y-press.y)<7) return;
      const {i,n}=press.hit;
      if(n>movable(s,i)){press=null;return;}
      message=mark=null;
      choose(i,n);
    }
    drag={x:x-board.w*.5,y:y-board.h*.64,target:board.hit(x,y,true)?.i};
    schedule();
  };
  canvas.onpointerup=e=>{
    if(!press || e.pointerId!==press.id) return;
    const {bounds,hit}=press;
    press=null;
    if(!canInteract()) return;
    if(!drag) return tap(hit);
    const [x,y]=surface.point(e,bounds);
    const to=board.hit(x,y,true)?.i;
    if(options.includes(to)) return act([selected.i,to,selected.n]);
    clear();
    if(to!=null) message=invalid;
    draw();
  };
  canvas.onpointercancel=()=>{clear();draw();};
  return {
    start(record){
      s=record;
      sprite??=cardArt(s.id);
      clear();
      resize();
    },
    resize,sync,status,
    hint(){
      if(mark) return false;
      clear();
      mark=hint(s);
      if(!mark){message=stuck;draw();return false;}
      const [i,to,n]=mark;
      if(i!==STOCK){
        selected={i,n};
        options=[to];
      }
      s.hints++;
    },
    dispose(){cancel();surface=null;}
  };
}
