import {bindGestures} from '../../shared/gestures.js';

const pitchX=150, pitchY=94, gap=10;
const clamp=(n,low,high)=>Math.max(low,Math.min(high,n));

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
  let layout=0;
  function offset(col) {
    // Center the shorter stacks when the last row is incomplete.
    const tail=count%columns;
    if(tail) return col<tail ? 0 : pitchY/2;
    if(layout===1) return col%2*pitchY/2;
    if(layout===2) return Math.abs(col-(columns-1)/2)*pitchY/3;
    if(layout===3) return col%2 ? 0 : pitchY/2;
    return 0;
  }
  let count=0, columns, rows, width, height;
  let zoom=1, x=0, y=0, centered=true;
  let startButton, pendingTap, ghost, edgeFrame;

  // Keep the same shelf coordinates on rotation. Only the viewport changes.
  function reset(size=count,pattern=layout) {
    layout=pattern??0;
    gestures.clear();
    count=size;
    columns=size<=8 ? 2 : size<=18 ? 3 : size<=32 ? 4 : 5;
    rows=Math.ceil(size/columns);
    width=columns*pitchX+gap;
    height=rows*pitchY+gap+(size%columns ? 0 : Math.max(...Array.from({length:columns},(_,i)=>offset(i))));
    board.style.width=width+'px';
    board.style.height=height+'px';
    board.style.gridAutoRows=(pitchY-gap)+'px';
    board.style.gap=gap+'px';
    board.style.padding=gap+'px';
    board.style.gridTemplateColumns='repeat('+columns+',1fr)';
    board.replaceChildren();
    for (let i=0;i<size;i++) {
      const shelf=document.createElement('div');
      shelf.className='shelf';
      shelf.style.top=offset(i%columns)+'px';
      for (let j=0;j<3;j++) {
        const button=document.createElement('button');
        button.value=i*3+j;
        shelf.append(button);
        paint(button,i*3+j);
      }
      board.append(shelf);
    }
    x=y=0;
    centered=true;
    render();
  }

  function initialZoom() {
    const fit=Math.min((area.clientWidth-16)/width,(area.clientHeight-8)/height);
    return clamp(fit,count<=18 ? .5 : Math.min(.95,Math.max(.72,(area.clientWidth-10)/460)),1.3);
  }
  function render() {
    if (!count) return;
    if (centered) zoom=initialZoom();
    const w=area.clientWidth, h=area.clientHeight;
    const limitX=Math.max(w*.2,(width*zoom-w)/2);
    const limitY=Math.max(h*.2,(height*zoom-h)/2);
    x=clamp(x,-limitX,limitX);
    y=clamp(y,-limitY,limitY);
    const left=(w-width*zoom)/2+x, top=(h-height*zoom)/2+y;
    board.style.transform='translate('+left+'px,'+top+'px) scale('+zoom+')';
  }

  function pan(dx,dy) {
    centered=false;
    x+=dx;
    y+=dy;
  }
  function magnify(factor,clientX,clientY) {
    const rect=area.getBoundingClientRect();
    centered=false;
    const focusX=clientX-rect.left-rect.width/2, focusY=clientY-rect.top-rect.height/2;
    const before=zoom;
    zoom=clamp(zoom*factor,Math.min(.5,area.clientWidth/width,area.clientHeight/height),3);
    x=focusX+(x-focusX)*zoom/before;
    y=focusY+(y-focusY)*zoom/before;
  }
  function reveal(slot) {
    gestures.clear();
    const i=Math.floor(slot/3);
    const rect=board.children[i].getBoundingClientRect();
    const viewport=area.getBoundingClientRect();
    if(zoom>=.7 && rect.left>=viewport.left && rect.right<=viewport.right &&
       rect.top>=viewport.top && rect.bottom<=viewport.bottom) return;
    centered=false;
    zoom=Math.max(zoom,.95);
    x=(width/2-((i%columns+.5)*pitchX+gap/2))*zoom;
    y=(height/2-((Math.floor(i/columns)+.5)*pitchY+gap/2+offset(i%columns)))*zoom;
    render();
  }

  // Pick the closest vacancy only on release, after any edge scrolling.
  function dropTarget(event) {
    const shelf=document.elementFromPoint(event.clientX,event.clientY)?.closest('.shelf');
    if (!shelf || shelf===startButton.parentElement) return;
    let best=Infinity,landing;
    for (const button of shelf.querySelectorAll('button[data-item="0"]')) {
      const bounds=button.getBoundingClientRect();
      const distance=Math.abs(bounds.x+bounds.width/2-event.clientX);
      if (distance<best) { landing=button; best=distance; }
    }
    return landing;
  }

  function cancel() {
    cancelAnimationFrame(edgeFrame);
    ghost?.remove();
    startButton?.classList.remove('moving');
    ghost=startButton=pendingTap=null;
  }
  function drag(dx,dy,event) {
    if (!startButton || startButton.dataset.item==='0') return pan(dx,dy);
    const rect=area.getBoundingClientRect();
    const px=event.clientX-rect.left, py=event.clientY-rect.top;
    if (!ghost) {
      ghost=startButton.lastElementChild.cloneNode(true);
      ghost.classList.add('shop-drag');
      startButton.classList.add('moving');
      area.append(ghost);
    }
    ghost.style.translate=`calc(${px}px - 50%) calc(${py}px - 72%)`;
    cancelAnimationFrame(edgeFrame);
    const stepX=px<18 ? 5 : px>rect.width-18 ? -5 : 0;
    const stepY=py<18 ? 5 : py>rect.height-18 ? -5 : 0;
    if (stepX || stepY) {
      const follow=()=>{
        const prevX=x,prevY=y;
        pan(stepX,stepY);
        render();
        if (prevX!==x || prevY!==y) edgeFrame=requestAnimationFrame(follow);
      };
      edgeFrame=requestAnimationFrame(follow);
    }
  }
  const gestures=bindGestures(area,{
    canInteract,pan,magnify,render,drag,cancel,
    startDrag(event){
      cancel();
      startButton=event.target.closest('.shelf button');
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
    reset,reveal,cancel:gestures.clear,
    clearEffects(){
      board.querySelectorAll('.triple-burst').forEach(burst=>burst.remove());
      for(const animation of board.getAnimations({subtree:true})) animation.cancel();
    },
    settle(slot){
      const button=board.children[Math.floor(slot/3)].children[slot%3];
      button.lastElementChild.animate(squash,270);
    },
    revealRow(index,matched){
      for(const item of board.children[index].querySelectorAll('button > svg')) {
        item.animate([
          {transform:'translate(3px,-17px) scale(.87)',filter:'brightness(.5)'},
          {transform:'scale(1.07,.94)',offset:.76},
          {transform:'none'}
        ],{delay:matched ? 342 : 0,duration:300,fill:'backwards',easing:'ease-out'});
      }
    },
    celebrate(index,icon){
      const shelf=board.children[index];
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
    },
    dispose(){gestures.dispose();observer.disconnect();}
  };
}
