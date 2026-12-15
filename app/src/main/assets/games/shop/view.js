import {bindGestures} from '../../shared/gestures.js';
import {columnsFor,squareSize} from './model.js';

const pitchX=150, pitchY=86, gap=6;
const clamp=(n,low,high)=>Math.max(low,Math.min(high,n));

export function shelfView(area,board,{canInteract,paint,pick,drop}) {
  let count=0, columns, rows, width, height;
  let zoom=1, x=0, y=0, centered=true;
  let startButton, pendingTap, ghost, edgeFrame;
  const visible=new Map();

  // Keep the same shelf coordinates on rotation. Only the viewport changes.
  function reset(size=count) {
    gestures.clear();
    count=size;
    columns=columnsFor(size);
    rows=Math.ceil(size/columns);
    width=columns*pitchX+gap;
    height=rows*pitchY+gap;
    board.style.width=width+'px';
    board.style.height=height+'px';
    visible.clear();
    board.replaceChildren();
    x=y=0;
    centered=true;
    render();
  }

  function initialZoom() {
    const fit=Math.min((area.clientWidth-16)/width,(area.clientHeight-8)/height);
    return clamp(fit,count===4 ? .5 : .95,1.3);
  }
  function render() {
    if (!count) return;
    if (centered) {
      zoom=initialZoom();
      // Start the large square on a spare shelf near its center.
      if (count===squareSize) {
        x=2.5*pitchX*zoom;
        y=2.5*pitchY*zoom;
      }
    }
    const w=area.clientWidth, h=area.clientHeight;
    const limitX=Math.max(0,(width*zoom-w)/2);
    const limitY=Math.max(0,(height*zoom-h)/2);
    x=clamp(x,-limitX,limitX);
    y=clamp(y,-limitY,limitY);
    const left=(w-width*zoom)/2+x, top=(h-height*zoom)/2+y;
    board.style.transform='translate('+left+'px,'+top+'px) scale('+zoom+')';

    // Large maps keep DOM nodes only for the viewport and one surrounding row.
    const virtual=count===squareSize;
    const minCol=virtual ? Math.max(0,Math.floor(-left/zoom/pitchX)-1) : 0;
    const maxCol=virtual ? Math.min(columns,Math.ceil((w-left)/zoom/pitchX)+1) : columns;
    const minRow=virtual ? Math.max(0,Math.floor(-top/zoom/pitchY)-1) : 0;
    const maxRow=virtual ? Math.min(rows,Math.ceil((h-top)/zoom/pitchY)+1) : rows;
    for (const [i,node] of visible) {
      const col=i%columns, row=Math.floor(i/columns);
      if (col<minCol || col>=maxCol || row<minRow || row>=maxRow) {
        node.remove();
        visible.delete(i);
      }
    }
    for (let row=minRow;row<maxRow;row++) {
      for (let col=minCol;col<maxCol;col++) {
        const i=row*columns+col;
        if (i>=count || visible.has(i)) continue;
        const shelf=document.createElement('div');
        shelf.className='shelf';
        shelf.style.cssText='left:'+(col*pitchX+gap)+'px;top:'+(row*pitchY+gap)+'px;width:'+(pitchX-gap)+'px;height:'+(pitchY-gap)+'px';
        for (let j=0;j<3;j++) {
          const button=document.createElement('button');
          button.value=i*3+j;
          paint(button,i*3+j);
          shelf.append(button);
        }
        visible.set(i,shelf);
        board.append(shelf);
      }
    }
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
    zoom=clamp(zoom*factor,count===squareSize ? .18 : .12,3);
    x=focusX+(x-focusX)*zoom/before;
    y=focusY+(y-focusY)*zoom/before;
  }
  function reveal(slot) {
    gestures.clear();
    const i=Math.floor(slot/3);
    centered=false;
    zoom=Math.max(zoom,.95);
    x=(width/2-((i%columns+.5)*pitchX+gap/2))*zoom;
    y=(height/2-((Math.floor(i/columns)+.5)*pitchY+gap/2))*zoom;
    render();
  }

  function cancel() {
    cancelAnimationFrame(edgeFrame);
    ghost?.remove();
    startButton?.classList.remove('moving');
    ghost=startButton=pendingTap=null;
  }
  function drag(dx,dy,event) {
    if (!startButton?.firstElementChild) return pan(dx,dy);
    const rect=area.getBoundingClientRect();
    const px=event.clientX-rect.left, py=event.clientY-rect.top;
    if (!ghost) {
      ghost=startButton.firstElementChild.cloneNode(true);
      ghost.classList.add('shop-drag');
      startButton.classList.add('moving');
      area.append(ghost);
    }
    ghost.style.transform='translate('+(px-26)+'px,'+(py-26)+'px)';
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
      const to=document.elementFromPoint(event.clientX,event.clientY)?.closest('.shelf button');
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
    flash(index){
      visible.get(index)?.animate([{boxShadow:'inset 0 0 0 45px #ffdc71'},{}],320);
    },
    dispose(){gestures.dispose();observer.disconnect();}
  };
}
