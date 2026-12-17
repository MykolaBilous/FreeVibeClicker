import {bindGestures} from '../../shared/gestures.js';
import {visibleRows} from './model.js';

const pitchX=150, pitchY=94, gap=10;

// A shared contact and rebound for a single drop and for all three goods
// in a match. The transform origin stays on the shelf, under the product.
const squash=[
  {transform:'translateY(-4px) scale(.96,1.04)',offset:0},
  {transform:'scale(1.12,.84)',offset:.28,easing:'ease-out'},
  {transform:'scale(.94,1.08)',offset:.57,easing:'ease-in-out'},
  {transform:'scale(1.035,.96)',offset:.81,easing:'ease-out'},
  {transform:'none',offset:1}
];

export function shelfView(area,board,{canInteract,paint,pick,drop}) {
  let state, width, height, startButton, pendingTap, ghost;
  const shelves=new Map();
  const belts=[];
  let frame,lastTime;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');

  function makeShelf(id,col,row) {
    const shelf=document.createElement('div');
    shelf.className='shelf';
    shelf.dataset.shelf=id;
    shelf.style.left=gap+col*pitchX+'px';
    shelf.style.top=gap+row*pitchY+'px';
    const single=id===state.single;
    if(single) shelf.classList.add('single');
    for(let j=0;j<3;j++) {
      if(single && j!==1) continue;
      const button=document.createElement('button');
      button.value=id*3+j;
      shelf.append(button);
      paint(button,id*3+j);
    }
    shelves.set(id,shelf);
    board.append(shelf);
    return shelf;
  }

  function render(){
    if(!width) return;
    const w=area.clientWidth,h=area.clientHeight;
    if(w<=12 || h<=8) return;
    const scale=Math.min(1.3,(w-12)/width,(h-8)/height);
    board.style.transform=`translate(${(w-width*scale)/2}px,${(h-height*scale)/2}px) scale(${scale})`;
  }

  function reset(record) {
    gestures.clear();
    cancelAnimationFrame(frame);
    state=record;
    shelves.clear();
    belts.length=0;
    board.replaceChildren();
    const count=state.slots.length/3;
    const lanes=state.belts || 0;
    const columns=lanes || state.stacks ? 3 : count<=8 ? 2 : count<=18 ? 3 : count<=30 ? 4 : 5;
    const fixed=lanes ? Math.min(9,count-4*lanes) : count;
    let rows=Math.ceil(fixed/columns)+lanes;
    board.dataset.mode=state.stacks ? 'fall' : lanes ? 'belt' : 'layers';
    if(state.stacks) {
      rows=visibleRows;
      state.stacks.forEach((stack,col)=>{
        const count=document.createElement('span');
        count.className='incoming';
        count.style.left=gap+(col+.5)*pitchX+'px';
        board.append(count);
        alignColumn(col);
      });
    } else {
      const tail=fixed%columns;
      const offset=col=>tail && !lanes ? (col<tail ? 0 : .5) :
        lanes ? 0 : state.layout===1 ? col%2*.5 : state.layout===2 ? Math.abs(col-(columns-1)/2)/3 :
        state.layout===3 && !(col%2) ? .5 : 0;
      if(!tail) rows+=Math.max(...Array.from({length:columns},(_,i)=>offset(i)));
      for(let i=0;i<fixed;i++) {
        const col=i%columns;
        const center=lanes && i>=fixed-tail ? (columns-tail)/2 : 0;
        makeShelf(i,col+center,lanes+Math.floor(i/columns)+offset(col));
      }
      for(let row=0;row<lanes;row++) {
        const band={ids:[],offset:0,direction:row ? 1 : -1};
        for(let id=fixed+row;id<count;id+=lanes) {
          band.ids.push(id);
          const shelf=makeShelf(id,0,row);
          shelf.dataset.direction=row ? 'right' : 'left';
          const rail=document.createElement('i');
          rail.className='belt-rail';
          shelf.append(rail);
        }
        belts.push(band);
      }
    }
    width=columns*pitchX+gap;
    height=rows*pitchY+gap+(state.stacks ? 26 : 0);
    board.style.width=width+'px';
    board.style.height=height+'px';
    render();
    positionBelts();
  }

  // IDs stay fixed during a fall. Only the first three shelves in each
  // stack are rendered or addressable. Emptying by hand never removes one.
  function alignColumn(col,fromRow=Infinity) {
    const stack=state.stacks[col];
    const reserve=board.querySelectorAll('.incoming')[col];
    reserve.textContent=stack.length>visibleRows ? '+'+(stack.length-visibleRows) : '';
    stack.slice(0,visibleRows).forEach((id,row)=>{
      const incoming=!shelves.has(id);
      const shelf=shelves.get(id) ?? makeShelf(id,col,0);
      shelf.style.top=26+gap+(visibleRows-1-row)*pitchY+'px';
      if(row<fromRow) return;
      const fall=shelf.animate([
        {transform:'translateY(-'+(pitchY+(incoming ? 26 : 0))+'px)',easing:'ease-in'},
        {transform:'translateY(2px)',offset:.78},
        {transform:'none'}
      ],{delay:380,duration:280,fill:'backwards'});
      shelf.inert=true;
      fall.onfinish=()=>{shelf.inert=false;};
    });
  }

  function collapse(id,row,animate) {
    const leaving=shelves.get(id);
    shelves.delete(id);
    leaving.querySelectorAll('button').forEach(button=>button.remove());
    leaving.inert=true;
    leaving.removeAttribute('data-shelf');
    if(animate) {
      leaving.animate([{opacity:1},{opacity:0,transform:'scaleY(.2)'}],
        {delay:320,duration:180,fill:'forwards'}).onfinish=()=>leaving.remove();
    } else leaving.remove();
    alignColumn(id%3,animate ? row : Infinity);
  }

  // A belt is one ring of real shelves, never clones. Wrap in the space
  // outside the three-column window so each slot has exactly one hit area.
  function positionBelts(){
    for(const band of belts) {
      const n=band.ids.length;
      const offset=reduced.matches ? Math.round(band.offset) : band.offset;
      band.ids.forEach((id,i)=>{
        const x=((i+offset+1)%n+n)%n-1;
        const shelf=shelves.get(id);
        shelf.style.transform='translateX('+x*pitchX+'px)';
        const outside=x<=-1 || x>=3;
        if(shelf.inert!==outside) shelf.inert=outside;
      });
    }
  }
  function tick(time) {
    frame=null;
    if(!canInteract()) return;
    const dt=Math.max(0,Math.min(80,time-lastTime));
    lastTime=time;
    for(const band of belts) {
      const step=band.ids.length>8 ? 2100 : 3200;
      band.offset=(band.offset+band.direction*dt/step)%band.ids.length;
    }
    positionBelts();
    frame=requestAnimationFrame(tick);
  }
  function run(hint) {
    cancelAnimationFrame(frame);
    if(!belts.length || !canInteract()) return;
    if(hint) {
      for(const band of belts) {
        const target=band.ids.indexOf(Math.floor(hint.to/3));
        const source=band.ids.indexOf(Math.floor(hint.from/3));
        if(target>=0 || source>=0) band.offset=1-(target>=0 ? target : source);
      }
      positionBelts();
    } else {
      lastTime=performance.now();
      frame=requestAnimationFrame(tick);
    }
  }

  // Use the live position at release because the shelf may have moved.
  function dropTarget(event) {
    const hit=document.elementFromPoint(event.clientX,event.clientY);
    const shelf=hit?.closest('.shelf');
    if (!shelf || shelf.inert || shelf.matches('.single,.locked-shelf') || hit.closest('button')===startButton) return;
    let best=Infinity,landing;
    for (const button of shelf.querySelectorAll('button[data-item="0"]')) {
      const bounds=button.getBoundingClientRect();
      const distance=Math.abs(bounds.x+bounds.width/2-event.clientX);
      if (distance<best) { landing=button; best=distance; }
    }
    return landing;
  }

  function cancel() {
    ghost?.remove();
    startButton?.classList.remove('moving');
    ghost=startButton=pendingTap=null;
  }
  function drag(dx,dy,event) {
    if (!startButton || startButton.dataset.item==='0') return;
    const rect=area.getBoundingClientRect();
    const px=event.clientX-rect.left, py=event.clientY-rect.top;
    if (!ghost) {
      ghost=startButton.lastElementChild.cloneNode(true);
      ghost.classList.add('shop-drag');
      startButton.classList.add('moving');
      area.append(ghost);
    }
    ghost.style.translate=`calc(${px}px - 50%) calc(${py}px - 72%)`;
  }
  const gestures=bindGestures(area,{
    canInteract,pan(){},magnify(){},drag,cancel,
    startDrag(event){
      cancel();
      startButton=event.target.closest('.shelf button:enabled');
    },
    tap(){ pendingTap=startButton; startButton=null; },
    drop(event){
      const from=ghost && +startButton.value;
      const to=ghost && dropTarget(event);
      cancel();
      if (from!=null && to) drop(from,+to.value);
    }
  });
  // Consume the native click before showing victory, so it cannot hit Next.
  area.onclick=event=>{
    const button=event.detail===0 ? event.target.closest('.shelf button') : pendingTap;
    pendingTap=null;
    if (button) pick(+button.value);
  };
  const observer=new ResizeObserver(render);
  observer.observe(area);
  return {
    reset,run,collapse,cancel:gestures.clear,
    clearEffects(){
      board.querySelectorAll('.triple-burst').forEach(burst=>burst.remove());
      for(const animation of board.getAnimations({subtree:true})) animation.cancel();
    },
    unlock(id){
      const shelf=shelves.get(id);
      shelf.animate([{boxShadow:'inset 0 0 0 52px #ffd858aa'},{boxShadow:'inset 0 0 0 3px #ffed9d'},{}],460);
    },
    settle(slot){
      const button=shelves.get(Math.floor(slot/3)).querySelector('button[value="'+slot+'"]');
      button.lastElementChild.animate(squash,270);
    },
    revealRow(index,matched){
      for(const item of shelves.get(index).querySelectorAll('button > svg')) {
        item.animate([
          {transform:'translate(3px,-17px) scale(.87)',filter:'brightness(.5)'},
          {transform:'scale(1.07,.94)',offset:.76},
          {transform:'none'}
        ],{delay:matched ? 342 : 0,duration:300,fill:'backwards',easing:'ease-out'});
      }
    },
    celebrate(index,icon,combo){
      const shelf=shelves.get(index);
      const burst=document.createElement('div');
      burst.className='triple-burst';
      burst.setAttribute('aria-hidden','true');
      burst.innerHTML=icon.repeat(3);
      shelf.append(burst);
      shelf.animate([{}, {boxShadow:'inset 0 0 0 46px #fff78d',offset:.42},{}],520);
      Array.from(burst.children).forEach((item,i)=>{
        const side=i-1;
        item.animate([
          ...squash.slice(0,3).map(frame=>({...frame,offset:frame.offset*.68})),
          {transform:'translateY(-7px) rotate('+side*6+'deg) scale(1.035,.98)',offset:.56,easing:'ease-in'},
          {transform:'translate('+(-side*46)+'px,-30px) scale(.05)',opacity:0}
        ],{duration:420,fill:'forwards'});
      });
      for(let i=0;i<14;i++){
        const angle=2*Math.PI*i/14, distance=i%2 ? 54 : 90;
        const star=document.createElement('i');
        burst.append(star);
        const x=distance*Math.cos(angle), y=distance*.76*Math.sin(angle);
        star.animate([
          {transform:'scale(.1)',opacity:0},
          {transform:'translate('+x*.6+'px,'+y*.6+'px) scale(1.15)',opacity:1,offset:.34},
          {transform:'translate('+x+'px,'+(y+15)+'px) rotate(130deg) scale(.15)',opacity:0}
        ],{duration:480,delay:240+i%3*25,fill:'both'});
      }
      burst.animate([{opacity:1},{opacity:1,offset:.85},{opacity:0}],790).onfinish=()=>burst.remove();
      for(const animation of burst.getAnimations({subtree:true})) {
        animation.playbackRate=1+Math.min(10,combo-1)*.08;
      }
    },
    dispose(){cancelAnimationFrame(frame);gestures.dispose();observer.disconnect();}
  };
}
