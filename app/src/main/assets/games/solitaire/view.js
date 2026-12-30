import {fit} from '../../shared/canvas-session.js';
import {translator} from '../../shared/locale.js';
import {label,resources} from './catalog.js';
import {background,box,cardArt,layout,paintCard,text} from './art.js';
import {HOME,CELL,STOCK,WASTE,capacity,foundation,movable,play,progress,touchMoves,hint,finishMoves,undo} from './model.js';
import {deal,position,sequence,transition} from './motion.js';

const blocked=label('Спочатку заповни всі стовпчики','Fill all columns first');
const invalid=label('Сюди не можна покласти карту','You can’t play that here');
const group=label('Вибери коротший ряд','Choose a shorter run');
const needSpace=label('Звільни комірку або стовпчик','Free up a cell or column');
const alternate=label('Ряд має спадати й чергувати кольори','Runs must descend in alternating colors');
const noTarget=label('Немає місця для цієї карти','No legal move for this card');
const stuck=label('Спробуй скасувати хід','Try undoing a move');
const covered=label('Спершу відкрий карту','Uncover the card first');
const wasteTip=label('Зі скиду бери верхню карту праворуч','Play the rightmost waste card first');
const stockTip=label('Торкнися колоди','Tap the stock');
const targetTip=label('Торкнися золотої рамки','Tap the gold outline');
const selectedCount=label('Вибрано карт: {n}','Cards selected: {n}');
const moves=label('Ходів: {n}','Moves: {n}');
const count=label('Добір: {n}','Draw: {n}');
const cells=label('Вільних комірок: {n}','Free cells: {n}');
const suits=label('Мастей: {n}','Suits: {n}');

export function view({canvas,canInteract,change,get,sound}){
  const t=translator(resources);
  const undoButton=get('cards-undo'), finish=get('cards-finish');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let s,board,surface,sprite,selected,options=new Map(),mark,press,drag,message,frame,motion,finishPlan,ending;
  const status=()=>message ? t(message) : mark ? t(mark[0]===STOCK ? stockTip : targetTip) :
    selected ? t(selectedCount,{n:drag?.n ?? selected.n}) :
    (s.id==='freecell' ? t(cells,{n:s.piles.slice(CELL,CELL+s.size).filter(p=>!p.length).length}) :
      t(s.id==='klondike' ? count : suits,{n:s.size}))+'   ·   '+t(moves,{n:s.moves});

  function cancel(){
    cancelAnimationFrame(frame);
    frame=motion=drag=press=null;
  }
  function clear(){
    cancel();
    selected=message=mark=null;
    options.clear();
  }
  function resize(){
    const width=canvas.clientWidth, height=canvas.clientHeight;
    if(!width || !height || board?.width===width && board.height===height) return;
    cancel();
    surface=fit(canvas,width,height);
    board=layout(s,width,height);
    draw();
  }
  function draw(){
    if(!surface) return;
    const {ctx}=surface;
    const {slots,rect,w,h,width,height}=board;
    if(motion){
      const elapsed=ending==null ? performance.now()-motion.time : ending*motion.duration/.92;
      if(reduce.matches || elapsed>=motion.duration) motion=null;
      else{
        motion.draw(ctx,motion.reverse ? motion.duration-elapsed : elapsed,sprite);
        if(ending==null) schedule();
      }
    }
    if(!motion) background(ctx,s,board,sprite);
    function outline(r,color,end=r){
      box(ctx,r.x-1,r.y-1,w+2,end.y-r.y+h+2,w*.1,null,color,3);
    }
    if(!motion) slots.forEach((slot,i)=>{
      if(i===STOCK) return;
      const pile=s.piles[i];
      const moving=drag && selected.i===i ? drag.n : 0;
      const end=pile.length-moving;
      const first=i===WASTE ? board.wasteStart : i>=HOME ? Math.max(0,end-1) : 0;
      for(let j=first;j<end;j++){
        paintCard(ctx,sprite,j<s.hidden[i] ? 'back' : pile[j],rect(i,j),
          j<end-1 && i<HOME ? slot.step : h,i===WASTE && j<end-1);
      }
      if(!drag && selected?.i===i) outline(rect(i,pile.length-selected.n),'#57fff0',rect(i));
      if(options.has(i)){
        const target=rect(i),count=options.get(i);
        const color=mark || drag?.target===i ? '#ffd24a' : '#c4ff87';
        outline(target,color);
        // With tap controls a single card and a longer run may both
        // have a destination. Show the alternative before the next tap.
        if(!drag && count!==selected.n){
          const cx=target.x+w/2,cy=target.y+h-4;
          box(ctx,cx-14,cy-9,28,18,8,color);
          text(ctx,'×'+count,cx,cy,13,'#10352d');
        }
      }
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
      const {i}=selected,{n,step}=drag,pile=s.piles[i];
      if(drag.x+w<0 || drag.x>width) return;
      box(ctx,drag.x+2,drag.y+5,w,h+step*(n-1),w*.1,'#01162277');
      for(let j=0;j<n;j++){
        paintCard(ctx,sprite,pile[pile.length-n+j],{x:drag.x,y:drag.y+j*step,w,h},j<n-1 ? step : h);
      }
    }
  }

  function schedule(){
    if(!frame) frame=requestAnimationFrame(()=>{frame=null;draw();});
  }
  function sync(){
    const [done,total]=progress(s);
    if(done===total) ending??=0;
    else if(!canInteract()) cancel();
    if(surface) board=layout(s,board.width,board.height);
    undoButton.disabled=!canInteract() || !s.moves;
    finishPlan=s.id==='freecell' && finishMoves(s);
    finish.hidden=!finishPlan;
    finish.disabled=!canInteract();
    draw();
  }
  function choose(i,grip){
    options=touchMoves(s,i,grip);
    selected={i,grip,n:options.values().next().value ?? grip};
  }
  function animate(plan,reverse=false){
    motion={...plan,reverse,time:performance.now()};
  }
  function collect(moves,first){
    clear();
    const steps=first ? [first] : [];
    let before=board && !reduce.matches && position(s);
    // Foundation moves can fly together. A draw or recycle changes the
    // visible waste, so it needs its own snapshot between cascades.
    for(let i=0;i<moves.length;){
      const start=i;
      play(s,moves[i++]);
      if(moves[start][0]!==STOCK){
        while(i<moves.length && moves[i][0]!==STOCK) play(s,moves[i++]);
      }
      if(before){
        const after=position(s);
        steps.push(transition(before,after,board,moves.slice(start,i)));
        before=after;
      }
    }
    if(steps.length) animate(sequence(steps));
    change('match','finish');
  }
  function autoFinish(before,move,drop){
    if(s.id!=='klondike') return false;
    const moves=finishMoves(s);
    if(!moves) return false;
    collect(moves,before && transition(before,position(s),board,[move],drop));
    return true;
  }
  function act(move){
    const [from,to]=move, hidden=s.hidden[from];
    const recycling=from===STOCK && !s.piles[STOCK].length;
    const before=!reduce.matches && position(s), drop=drag;
    clear();
    const effect=play(s,move);
    if(!effect){
      message=from===STOCK && s.id==='spider' ? blocked : invalid;
      return change('arrowBump');
    }
    if(autoFinish(before,move,drop)) return;
    if(before) animate(transition(before,s,board,[move],drop));
    // A foundation or completed Spider run takes precedence over the draw or flip.
    if(effect==='match') return change(effect);
    if(from===STOCK) return change(effect,recycling ? 'recycle' : 'draw');
    if(to>=CELL) return change(effect,'cell');
    if(s.hidden[from]!==hidden) return change(effect,'flip');
    change(effect);
  }

  undoButton.onclick=()=>{
    if(!canInteract() || !s.moves) return;
    clear();
    const after=!reduce.matches && position(s), move=s.history.at(-1);
    const effect=undo(s);
    if(after) animate(transition(s,after,board,[move]),true);
    change(effect);
  };
  finish.onclick=()=>{
    if(!canInteract() || !finishPlan) return;
    collect(finishPlan);
  };

  function rejected(n,to){
    if(s.id!=='freecell') return n>1 ? group : invalid;
    if(n>capacity(s,to)) return needSpace;
    return n>1 ? group : noTarget;
  }
  function tap(hit){
    if(!hit){clear();return draw();}
    const {i,n}=hit;
    if(i===STOCK) return act([STOCK]);
    if(selected && options.has(i)) return act([selected.i,i,options.get(i)]);
    if(selected?.i===i && selected.grip===n){
      const goal=n===1 && foundation(s,i);
      if(goal) return act(goal);
      clear();
      return draw();
    }
    clear();
    if(n<=movable(s,i)){
      choose(i,n);
      if(!options.size) message=rejected(n);
    }else if(i===WASTE && n>1) message=wasteTip;
    else if(s.piles[i].length && i<HOME){
      message=s.piles[i].length-n<s.hidden[i] ? covered : s.id==='freecell' ? alternate : group;
    }
    if(message) sound('arrowBump');
    else if(selected) sound('pickup');
    draw();
  }
  canvas.onpointerdown=e=>{
    if(!canInteract() || !surface || !e.isPrimary || e.button!==0) return;
    cancel();
    const bounds=canvas.getBoundingClientRect();
    const [x,y]=surface.point(e,bounds);
    const target=selected && board.target(x,y,options);
    const hit=target!=null ? {i:target,n:1} : board.hit(x,y);
    press={bounds,x,y,hit,id:e.pointerId,target};
    canvas.setPointerCapture(e.pointerId);
    draw();
  };
  function movePointer(x,y){
    if(!press.hit || press.target!=null) return;
    if(!drag){
      if(Math.hypot(x-press.x,y-press.y)<9) return;
      const {i,n}=press.hit;
      if(n>movable(s,i)) return;
      // Once a run has been selected, it can be picked up anywhere
      // inside its outline without shortening it on the second touch.
      const grip=selected?.i===i && n<=selected.n ? selected.n : n;
      message=mark=null;
      choose(i,grip);
      sound('pickup');
    }
    const target=board.target(x,y,options);
    const n=options.get(target) ?? selected.n;
    const step=Math.min(board.h*.4,board.slots[selected.i].step);
    const lift=board.h*.64+step*(n-press.hit.n);
    const bottom=board.height-board.h-32-step*(n-1);
    drag={x:x-board.w*.5,y:Math.max(0,Math.min(y-lift,bottom)),target,n,step};
    schedule();
  }
  canvas.onpointermove=e=>{
    if(!press || e.pointerId!==press.id || !canInteract()) return;
    movePointer(...surface.point(e,press.bounds));
  };
  function returnCards(reason){
    const drop=drag,i=selected?.i;
    clear();
    if(drop && !reduce.matches) animate(transition(s,s,board,[[i,i,drop.n]],drop));
    message=reason;
    if(reason) sound('arrowBump');
    draw();
  }
  canvas.onpointerup=e=>{
    if(!press || e.pointerId!==press.id || !canInteract()) return;
    const {bounds,hit,target}=press;
    // Android may coalesce the last movement into pointerup.
    const [x,y]=surface.point(e,bounds);
    if(target!=null && Math.hypot(x-press.x,y-press.y)>=9 && board.target(x,y,options)!==target){
      return tap(null);
    }
    movePointer(x,y);
    press=null;
    if(!drag) return tap(hit);
    if(drag.target!=null) return act([selected.i,drag.target,drag.n]);
    const to=board.hit(x,y,true)?.i;
    returnCards(to===selected.i ? null : !options.size ? rejected(drag.n,to) :
      s.id==='freecell' && to<s.hidden.length && drag.n>capacity(s,to) ? needSpace : invalid);
  };
  canvas.onpointercancel=e=>{
    if(press?.id===e.pointerId) returnCards();
  };
  return {
    start(record){
      s=record;
      ending=board=surface=null;
      sprite??=cardArt(s.id);
      clear();
      resize();
      if(s.moves) return autoFinish();
      if(!board) return;
      sound('deal');
      if(!reduce.matches) animate(deal(s,board));
    },
    resize,sync,status,
    endFrame(p){
      ending=p;
      if(motion) draw();
    },
    hint(){
      if(mark) return false;
      clear();
      mark=hint(s);
      if(!mark){message=stuck;draw();return false;}
      const [i,to,n]=mark;
      if(i!==STOCK){
        selected={i,n,grip:n};
        options.set(to,n);
      }
      s.hints++;
    },
    dispose(){cancel();surface=null;}
  };
}
