import {canvasSession,fit,bitmap} from '../../shared/canvas-session.js';
import {fly,openingDeal} from '../../shared/card-motion.js';
import {actionIcons} from '../../shared/game-icons.js';
import {guideDiagram} from '../../shared/control-guide.js';
import {translator} from '../../shared/locale.js';
import {stamp} from '../../shared/scene.js';
import {backUrl,box,caption,dot,guideCard,layout,makeCards,specimens} from './art.js';
import * as model from './model.js';
import {reef,label} from './catalog.js';

const stock=label('Колода','Stock');
const active=label('Основа','Base');
const pearl=label('Перлина','Pearl');
const drawCard=label('Візьми карту з колоди','Draw from the stock');
const usePearl=label('Торкнися перлини','Tap the pearl');
const earned=label('Перлина готова!','Pearl ready!');
const wild=label('Обери будь-яку відкриту карту','Tap any exposed card');
const empty=label('Колода порожня','Stock empty');
const charge=label('Зніми 5 карт поспіль','Play 5 cards in a row');
const covered=label('Спершу зніми нижню карту','Play the bottom card first');
const undoLabel=label('Скасувати хід','Undo move');
const t=translator(reef.resources);
const icon=art=>`<svg aria-hidden="true" viewBox="0 0 100 100" width="36" height="36">${art}</svg>`;

const controls=[
  {label:'Правила',example:[guideDiagram(
    stamp(guideCard(4),22,38,58)+stamp(guideCard(5),80,38,70)+stamp(guideCard(6),138,38,58)+
    '<path d="M43 38h10l-6-6m6 6-6 6m70-6h-10l6-6m-6 6 6 6" fill="none" stroke="#00756e" stroke-width="3"/>'),
    label('На 5 поклади 4 або 6.','Play a 4 or a 6 on a 5.')],
    rows:[
      [actionIcons.tap,label('Очисть поле','Clear the board'),
        label('Торкнися нижньої карти стовпчика. Її число має бути на 1 більше або менше за основу. Ця карта стане новою основою.','Tap the bottom card of a column. Its number must be one above or below the base. It becomes the new base.')],
      [icon(stamp(guideCard(10),25,50,70)+stamp(guideCard(1),75,50,70)),
        label('Від 1 до 10 по колу','Wrap from 10 to 1'),
        label('На 10 можна покласти 1, а на 1 — 10. Малюнок на карті не впливає на хід.','Play a 1 on a 10 or a 10 on a 1. Only the number matters.')],
      [icon(`<image href="${backUrl}" x="15" width="70" height="100" preserveAspectRatio="none"/>`),stock,
        label('Немає ходу? Торкнися колоди ліворуч, щоб змінити основу. Число показує залишок карт.','Stuck? Tap the stock on the left for a new base. The number shows how many draws remain.')]
    ]},
  {label:'Поради',rows:[
    [icon(specimens.icon(9)),pearl,
      label('Зніми 5 карт без добору. Торкнися перлини, а потім будь-якої відкритої карти. Добір обнуляє серію, але готова перлина зберігається.','Play 5 cards without drawing. Tap the pearl, then any exposed card. Drawing resets the streak but keeps a full pearl.')],
    [actionIcons.undo,undoLabel,label('До кінця гри можна скасувати хід. Якщо карти залишились, але немає ходу, добору чи готової перлини, це поразка.','Undo a move while the game is in progress. You lose if cards remain and you have no legal play, draw or charged pearl.')],
    [actionIcons.hint,'Підказка',label('Лампочка підсвітить наступний хід.','Tap the bulb to highlight a move.')],
    [actionIcons.stars,'Три зірки',label('Вкладися в ліміт доборів і підказок біля зірки. Скасування ходу безкоштовне.','Keep draws and hints within the limit by the star. Undo is free.')]
  ]}
];

function view({canvas,canInteract,change,get,sound}){
  let s,board,slots,width,height,armed,mark,message,timer,frame,motion,ending;
  const undo=get('reef-undo');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const faces=bitmap(specimens.url,draw);
  const back=bitmap(backUrl,draw);
  const sprite=makeCards(faces,back);

  function status(){
    if(model.lost(s) || model.progress(s)[0]===s.size) return '';
    if(message) return t(message);
    if(armed) return t(wild);
    if(mark==='draw') return t(drawCard);
    if(!model.hasMatch(s)) return t(s.charge===model.pearl ? usePearl : drawCard);
    return '';
  }
  function resize(){
    if(board && width===canvas.clientWidth && height===canvas.clientHeight) return;
    width=canvas.clientWidth;
    height=canvas.clientHeight;
    if(!width || !height) return;
    board=fit(canvas,width,height);
    slots=layout(s,width,height);
    if(ending==null) stopMotion();
    else if(motion?.from) motion.from=motion.flip ? slots.stock : slots.stack(s.history.at(-1).action,0);
    draw();
  }

  function bubbles(ctx,top,t){
    for(let i=0;i<28;i++){
      const p=t-i%7*.048;
      if(p<=0) continue;
      const x=width/2+Math.sin(i*2.4)*width*.45*(1-(1-p)**3)+7*Math.sin(10*p+i);
      const y=top.y+top.h*.3-p*height*(.55+i%4*.18);
      const r=3+i%5;
      if(y< -r) continue;
      ctx.globalAlpha=Math.min(1,p*8,(1-t)*5);
      dot(ctx,x,y,r,i%3 ? '#a3fff69c' : '#ffdb72ce');
      dot(ctx,x-r*.28,y-r*.34,r*.33,'#fff');
    }
    ctx.globalAlpha=1;
  }

  function draw(){
    if(!board) return;
    const {ctx}=board;
    const {stock:deck,top,pearl:bonus,labelY,statusY}=slots;
    const ready=s.charge===model.pearl;
    const blocked=!model.hasMatch(s);
    const p=motion ? Math.min(1,ending==null ? (performance.now()-motion.start)/motion.duration : ending*3) : 1;
    const cleared=ending!=null && !model.lost(s);
    const shake=i=>motion?.bump===i ? Math.sin(4*Math.PI*p)*(1-p)*6 : 0;
    ctx.clearRect(0,0,width,height);

    function outline({x,y,w,h},color){
      box(ctx,x-2,y-2,w+4,h+4,w*.12,null,color,3);
    }
    function card(rank,{x,y,w,h},dim=false){
      box(ctx,x,y+3,w,h,w*.1,'#001c2da3');
      ctx.drawImage(sprite(rank,dim),x,y,w,h);
    }
    s.piles.forEach((pile,i)=>{
      const front=slots.stack(i);
      const count=pile.length-Number(motion?.returnTo===i);
      if(!count || motion?.deal){
        const r=slots.stack(i,0);
        box(ctx,r.x,r.y,r.w,r.h,r.w*.1,'#03212c44','#ffebae61');
        return;
      }
      ctx.save();
      ctx.translate(shake(i),0);
      for(let row=0;row<count;row++) card(pile[row],slots.stack(i,row),row<count-1);
      if(mark===i || armed && mark===null) outline(front,'#77ffe1');
      if(mark===i){
        const r=front.w*.17,x=front.x+front.w-r,y=front.y+r;
        dot(ctx,x,y,r,'#004951');
        caption(ctx,'↓',x,y-1,r*1.5,'#a0ffea');
      }
      ctx.restore();
    });

    const left=s.stock.length-Number(motion?.returnTo==='draw');
    if(left){
      for(let i=Math.min(3,left-1);i>0;i--){
        box(ctx,deck.x,deck.y+i*2,deck.w,deck.h,deck.w*.1,'#013439','#e7c880');
      }
      card('stock',deck);
      caption(ctx,left,deck.x+deck.w/2,deck.y+deck.h/2,deck.w*.35);
      if(!cleared && (mark==='draw' || blocked && !ready)) outline(deck,'#77ffe1');
    }else{
      box(ctx,deck.x,deck.y,deck.w,deck.h,8,'#002c39a6','#ecdbac85');
      caption(ctx,'0',deck.x+deck.w/2,deck.y+deck.h/2,deck.w*.35,'#c2c9be');
    }

    const center=bonus.x+bonus.w/2;
    const radius=bonus.w*.5;
    const cy=bonus.y+bonus.h*.43;
    dot(ctx,center,cy,radius,armed ? '#70ffe3' : ready ? '#ffea93' : '#b5985e');
    dot(ctx,center,cy,radius-2,'#013040');
    ctx.globalAlpha=ready ? 1 : .6;
    specimens.draw(ctx,faces,9,center-radius*.76,cy-radius*.76,radius*1.52,radius*1.52);
    ctx.globalAlpha=1;
    for(let i=0;i<model.pearl;i++){
      const x=center+(i-2)*bonus.w*.2, y=bonus.y+bonus.h*.92;
      dot(ctx,x,y,bonus.w*.08,'#efc878');
      dot(ctx,x,y,bonus.w*.065,i<s.charge ? '#b0fff4' : '#073343');
    }
    if(!cleared && (armed || ready && blocked && mark===null)) outline(bonus,'#75ffe0');
    if(motion?.reward){
      ctx.globalAlpha=1-p;
      for(let i=0;i<10;i++){
        const angle=i*Math.PI/5, d=radius*(.55+p*.75);
        dot(ctx,center+Math.cos(angle)*d,cy+Math.sin(angle)*d,radius*.09,'#ffefa3');
      }
      ctx.globalAlpha=1;
    }
    const font=Math.max(12,Math.min(17,top.w*.18));
    for(const [rect,key] of [[deck,stock],[top,active],[bonus,pearl]]){
      const x=rect.x+rect.w/2;
      const text=t(key);
      ctx.font='bold '+font+'px system-ui';
      const w=ctx.measureText(text).width+14;
      box(ctx,x-w/2,labelY-font*.76,w,font*1.52,font*.7,'#012535e6');
      caption(ctx,text,x,labelY,font);
    }
    const title=status();
    if(title){
      const size=Math.min(19,Math.max(13,width*.044));
      ctx.font='bold '+size+'px system-ui';
      const textWidth=ctx.measureText(title).width;
      const band=Math.min(width-6,textWidth+40);
      box(ctx,(width-band)/2,statusY-14,band,28,14,'#002636e8','#dbae69');
      caption(ctx,title,width/2,statusY,size*Math.min(1,(band-16)/textWidth));
    }
    const ripple=cleared ? Math.max(0,(ending-.29)/.71) : 0;
    if(ripple) bubbles(ctx,top,ripple);
    ctx.save();
    if(ripple){
      const lift=Math.sin(Math.PI*Math.min(1,ripple*2.5));
      ctx.translate(width/2,top.y+top.h);
      ctx.scale(1+.08*lift,1+.08*lift);
      ctx.translate(-width/2,-top.y-top.h);
    }
    outline(top,ripple ? '#ffdc67' : '#a1ffec');
    if(motion?.deal){
      motion.deal.draw(ctx,p*motion.duration,sprite,({value,to,covered})=>card(value,to,covered));
    }else{
      card(motion?.previous ?? s.top,top);
      if(motion?.from){
        const {from,returnTo,flip,value}=motion;
        fly(ctx,sprite(value),from,top,returnTo!=null ? 1-p : p,flip ? sprite('stock') : null);
      }
    }
    ctx.restore();
  }
  function stopMotion(){
    cancelAnimationFrame(frame);
    motion=null;
  }
  function tick(){
    if(reduce.matches || performance.now()-motion.start>=motion.duration) motion=null;
    draw();
    if(motion) frame=requestAnimationFrame(tick);
  }
  function sync(){
    undo.disabled=!canInteract() || !s.moves;
    clearTimeout(timer);
    if(!reduce.matches && (model.lost(s) || model.progress(s)[0]===s.size)){
      // Hand the final card to the shared, pausable clock.
      cancelAnimationFrame(frame);
      ending??=0;
    } else if(!canInteract() || reduce.matches) stopMotion();
    if(canInteract() && message) timer=setTimeout(()=>{message=null;change();},1250);
    draw();
  }
  function animate(values){
    stopMotion();
    if(!reduce.matches){
      motion={duration:values.deal?.duration ?? 255,...values,start:performance.now()};
      frame=requestAnimationFrame(tick);
    }
  }
  function reset(){
    mark=message=null;
    armed=false;
    stopMotion();
  }
  undo.onclick=()=>{
    if(!canInteract() || !s.moves) return;
    reset();
    const {action}=s.history.at(-1), value=s.top;
    const effect=model.undo(s);
    const flip=action==='draw';
    animate({from:flip ? slots.stock : slots.stack(action),flip,value,returnTo:action});
    change(effect);
  };
  canvas.onpointerdown=e=>{
    if(!canInteract() || !e.isPrimary || !board) return;
    if(motion){stopMotion();draw();}
    const [x,y]=board.point(e);
    const hit=r=>x>=r.x-2 && x<=r.x+r.w+2 && y>=r.y-2 && y<=r.y+r.h+2;
    const tool=r=>hit({...r,h:slots.labelY+10-r.y});
    message=null;
    if(tool(slots.pearl)){
      if(s.charge<model.pearl){
        message=charge;
        return change('arrowBump');
      }
      armed=!armed;
      mark=null;
      return change('place',armed ? 'pickup' : 'place');
    }
    let action='draw', from=slots.stock;
    if(!tool(from)){
      action=s.piles.findIndex((pile,i)=>pile.length && hit(slots.stack(i)));
      if(action<0){
        const col=s.piles.findIndex((pile,i)=>pile.length && hit({...slots.stack(i,0),h:slots.stack(i).y-slots.stack(i,0).y}));
        if(col<0) return;
        message=covered;
        animate({bump:col});
        return change('arrowBump');
      }
      from=slots.stack(action);
    }
    const previous=s.top, before=s.charge;
    const effect=model.play(s,action,armed);
    if(!effect){
      if(action==='draw') message=empty;
      else animate({bump:action});
      return change('arrowBump');
    }
    reset();
    const reward=before<model.pearl && s.charge===model.pearl;
    if(reward) message=earned;
    animate({from,previous,value:s.top,flip:action==='draw',reward});
    if(action==='draw') return change(effect,'draw');
    // A matching card keeps an armed pearl. Only a wild play spends it.
    if(s.charge<before) return change(effect,'pearlUse');
    change(effect,reward ? 'pearlReady' : effect);
  };
  return {
    start(record){
      s=record;
      ending=board=null;
      reset();
      resize();
      if(!board || s.moves) return;
      sound('deal');
      if(reduce.matches) return;
      const cards=[];
      for(let row=0;row<model.depth(s);row++){
        s.piles.forEach((pile,i)=>cards.push({value:pile[row],to:slots.stack(i,row),covered:row<pile.length-1}));
      }
      cards.push({value:s.top,to:slots.top});
      animate({deal:openingDeal(cards,slots.stock,'stock')});
    },resize,sync,status,
    endFrame(progress){
      ending=progress;
      if(progress>=1/3) motion=null;
      draw();
    },
    hint(){
      if(mark!=null) return false;
      reset();
      mark=model.hint(s);
      if(Number.isInteger(mark)) armed=!model.adjacent(s.top,s.piles[mark].at(-1));
      s.hints++;
    },
    dispose(){clearTimeout(timer);stopMotion();board=null;}
  };
}

export const createSession=context=>canvasSession(context,{
  ...reef,model,view,controls,
  actions:`<button id="reef-undo" type="button">${actionIcons.undo}${undoLabel}</button>`,
  sizeLabel:label('Карт на полі','Cards on the board'),goal:label('Зняти карти','Clear cards'),
  rating:label('Добори й підказки','Draws + hints'),icon:'M5 3h14v18H5zM9 12l3-4 3 4-3 4z',
  win:label('Пасьянс зійшовся!','Reef cleared!'),
  loss:label('Поразка! Ходів немає','You lost! No moves left')
});
