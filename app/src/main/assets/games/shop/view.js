import {bindGestures} from '../../shared/gestures.js';
import {atlas,loadSheets,sheetIndexFor,spriteSize} from './art.js';
import {locked,visibleRows} from './model.js';

const pitchX=150, pitchY=94, gap=10;
const shelfW=140, shelfH=84, slotW=shelfW/3;
const padL=8, padT=8, padR=14, padB=16;
const texW=shelfW+padL+padR, texH=shelfH+padT+padB;

const lerp=(a,b,t)=>a+(b-a)*t;
const clamp=(v,lo,hi)=>v<lo ? lo : v>hi ? hi : v;
const easeOut=t=>1-(1-t)*(1-t);
const easeIn=t=>t*t;
const easeInOut=t=>t<.5 ? 2*t*t : 1-Math.pow(-2*t+2,2)/2;

// Shared contact and rebound curve for drops and matched triples,
// anchored at the bottom center of the product on the shelf.
function evalSquash(p) {
  if(p<=0) return {ty:-4,sx:.96,sy:1.04};
  if(p<.28) {
    const k=easeOut(p/.28);
    return {ty:lerp(-4,0,k),sx:lerp(.96,1.12,k),sy:lerp(1.04,.84,k)};
  }
  if(p<.57) {
    const k=easeInOut((p-.28)/.29);
    return {ty:0,sx:lerp(1.12,.94,k),sy:lerp(.84,1.08,k)};
  }
  if(p<.81) {
    const k=easeOut((p-.57)/.24);
    return {ty:0,sx:lerp(.94,1.035,k),sy:lerp(1.08,.96,k)};
  }
  if(p<1) {
    const k=(p-.81)/.19;
    return {ty:0,sx:lerp(1.035,1,k),sy:lerp(.96,1,k)};
  }
  return {ty:0,sx:1,sy:1};
}

function roundRectPath(ctx,x,y,w,h,r) {
  const rad=Math.min(r,w/2,h/2);
  ctx.beginPath();
  ctx.moveTo(x+rad,y);
  ctx.arcTo(x+w,y,x+w,y+h,rad);
  ctx.arcTo(x+w,y+h,x,y+h,rad);
  ctx.arcTo(x,y+h,x,y,rad);
  ctx.arcTo(x,y,x+w,y,rad);
  ctx.closePath();
}

function drawWoodFrame(ctx) {
  ctx.save();
  ctx.fillStyle='#b15d27';
  ctx.fillRect(-3,-1,shelfW+12,shelfH+12);
  ctx.shadowColor='rgba(122,59,25,.3)';
  ctx.shadowOffsetX=5;
  ctx.shadowOffsetY=9;
  ctx.shadowBlur=8;
  const frame=ctx.createLinearGradient(0,-6,0,shelfH+6);
  frame.addColorStop(0,'#ffebaf');
  frame.addColorStop(4/96,'#ffc975');
  frame.addColorStop(6/96,'#e4a14c');
  frame.addColorStop(7/96,'#a95622');
  frame.addColorStop(89/96,'#a95622');
  frame.addColorStop(90/96,'#fff1b2');
  frame.addColorStop(1,'#eca348');
  ctx.fillStyle=frame;
  ctx.fillRect(-6,-6,shelfW+12,shelfH+12);
  ctx.restore();

  const left=ctx.createLinearGradient(-6,0,0,0);
  left.addColorStop(0,'#bd692f');
  left.addColorStop(2/6,'#ffe39b');
  left.addColorStop(5/6,'#ffc26d');
  left.addColorStop(1,'#9e4f1b');
  ctx.fillStyle=left;
  ctx.fillRect(-6,-6,6,shelfH+12);

  const right=ctx.createLinearGradient(shelfW,0,shelfW+6,0);
  right.addColorStop(0,'#a95b25');
  right.addColorStop(1/6,'#ffd38b');
  right.addColorStop(4/6,'#ffbe5c');
  right.addColorStop(1,'#bc692d');
  ctx.fillStyle=right;
  ctx.fillRect(shelfW,-6,6,shelfH+12);
}

function drawInteriorWood(ctx) {
  const cx=shelfW/2, cy=shelfH/2;
  // Four beveled wood planes matching the original conic-gradient shelf walls.
  ctx.fillStyle='#cb864b';
  ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(shelfW,0); ctx.lineTo(cx,cy); ctx.closePath(); ctx.fill();
  ctx.fillStyle='#995225';
  ctx.beginPath(); ctx.moveTo(shelfW,0); ctx.lineTo(shelfW,shelfH); ctx.lineTo(cx,cy); ctx.closePath(); ctx.fill();
  ctx.fillStyle='#ffda8e';
  ctx.beginPath(); ctx.moveTo(0,shelfH); ctx.lineTo(shelfW,shelfH); ctx.lineTo(cx,cy); ctx.closePath(); ctx.fill();
  ctx.fillStyle='#bd7134';
  ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(0,shelfH); ctx.lineTo(cx,cy); ctx.closePath(); ctx.fill();

  const topShade=ctx.createLinearGradient(0,0,0,shelfH*.36);
  topShade.addColorStop(0,'rgba(85,39,17,.56)');
  topShade.addColorStop(1,'rgba(85,39,17,0)');
  ctx.fillStyle=topShade;
  ctx.fillRect(0,0,shelfW,shelfH*.36);

  // Recessed back panel
  const rx=11, ry=9, rw=shelfW-22, rh=shelfH-23;
  const back=ctx.createLinearGradient(0,ry,0,ry+rh);
  back.addColorStop(0,'#704324');
  back.addColorStop(.33,'#aa693d');
  back.addColorStop(.99,'#df9954');
  back.addColorStop(1,'#f7b765');
  ctx.fillStyle=back;
  ctx.fillRect(rx,ry,rw,rh);

  ctx.strokeStyle='rgba(53,18,3,.42)';
  ctx.lineWidth=1.5;
  ctx.strokeRect(rx+.75,ry+.75,rw-1.5,rh-1.5);
  ctx.fillStyle='rgba(115,66,27,.45)';
  ctx.fillRect(rx,ry+rh,rw,2.5);
}

function buildShelfTexture(kind,texScale) {
  const canvas=document.createElement('canvas');
  canvas.width=Math.ceil(texW*texScale);
  canvas.height=Math.ceil(texH*texScale);
  const ctx=canvas.getContext('2d');
  ctx.scale(texScale,texScale);
  ctx.translate(padL,padT);

  if(kind==='regular') {
    drawWoodFrame(ctx);
    drawInteriorWood(ctx);
  } else if(kind==='single') {
    drawWoodFrame(ctx);
    const body=ctx.createLinearGradient(0,0,shelfW,0);
    body.addColorStop(0,'#246657');
    body.addColorStop(.26,'#58baa0');
    body.addColorStop(.28,'#d9ffe5');
    body.addColorStop(.30,'#143932');
    body.addColorStop(.70,'#143932');
    body.addColorStop(.72,'#d9ffe5');
    body.addColorStop(.74,'#58baa0');
    body.addColorStop(1,'#246657');
    ctx.fillStyle=body;
    ctx.fillRect(0,0,shelfW,shelfH);
    const shade=ctx.createLinearGradient(0,0,0,10);
    shade.addColorStop(0,'rgba(20,57,50,.48)');
    shade.addColorStop(1,'rgba(20,57,50,0)');
    ctx.fillStyle=shade;
    ctx.fillRect(0,0,shelfW,10);
  } else {
    // Belt shelf ('beltLeft' or 'beltRight')
    ctx.fillStyle='#733210';
    roundRectPath(ctx,-6,-2,shelfW+12,shelfH+12,4);
    ctx.fill();

    const frame=ctx.createLinearGradient(0,-6,0,shelfH+6);
    frame.addColorStop(0,'#fff0a0');
    frame.addColorStop(.07,'#fca13f');
    frame.addColorStop(.08,'#894020');
    frame.addColorStop(.92,'#874320');
    frame.addColorStop(.93,'#fff3ad');
    frame.addColorStop(1,'#ff9a24');
    ctx.fillStyle=frame;
    roundRectPath(ctx,-6,-6,shelfW+12,shelfH+12,4);
    ctx.fill();

    ctx.fillStyle='#f8b04a';
    ctx.fillRect(-6,-6,5,shelfH+12);
    ctx.fillRect(shelfW+1,-6,5,shelfH+12);

    drawInteriorWood(ctx);

    const inset=ctx.createLinearGradient(0,9,0,22);
    inset.addColorStop(0,'rgba(48,23,12,.58)');
    inset.addColorStop(1,'rgba(48,23,12,0)');
    ctx.fillStyle=inset;
    ctx.fillRect(11,9,shelfW-22,13);

    // Conveyor belt rail along bottom edge with directional chevrons.
    const railX=-5, railY=shelfH-3, railW=shelfW+10, railH=8;
    const rail=ctx.createLinearGradient(0,railY,0,railY+railH);
    rail.addColorStop(0,'#604130');
    rail.addColorStop(1,'#311a13');
    ctx.fillStyle=rail;
    ctx.fillRect(railX,railY,railW,railH);

    ctx.save();
    ctx.beginPath();
    ctx.rect(railX,railY,railW,railH);
    ctx.clip();
    ctx.fillStyle='#ffcc58';
    const dir=kind==='beltRight' ? 1 : -1;
    const midY=railY+railH/2;
    for(let x=railX-18;x<railX+railW+18;x+=18) {
      ctx.beginPath();
      ctx.moveTo(x,railY);
      ctx.lineTo(x+5,railY);
      ctx.lineTo(x+5+dir*4,midY);
      ctx.lineTo(x+5,railY+railH);
      ctx.lineTo(x,railY+railH);
      ctx.lineTo(x+dir*4,midY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  return canvas;
}

export function shelfView(area,canvas,{canInteract,pick,drop,grab}) {
  const ctx=canvas.getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let state, selected=null, destination=null;
  let width=0, height=0, scale=1, originX=0, originY=0, viewW=0, viewH=0, dpr=1;
  let areaRect={left:0,top:0,width:0,height:0};

  const fixedShelves=[];
  const belts=[];
  const fallShelves=new Map();
  let knownFallIds=new Set();

  let frame=0, lastTime=0, hintPaused=false;
  let startSlot=null, pendingTap=null, dragging=null;

  // Time-driven visual animations
  const settles=new Map();   // slot -> {start,duration}
  const reveals=new Map();   // shelfId -> {start,delay,duration}
  const bursts=[];           // {shelf,item,start,rate,duration}
  const flashes=new Map();   // shelfId -> {start,duration,type}
  const lockPops=new Map();  // shelfId -> {start,duration}
  const falls=new Map();     // shelfId -> {start,delay,duration,fromY}
  const collapsing=[];       // {id,x,y,start,delay,duration}
  const prevLockLeft=new Map();

  let shelfCache=null, cachedTexScale=0;
  const loader=loadSheets(()=>scheduleDraw());

  function ensureShelfCache() {
    const target=Math.round(clamp(scale*dpr,1,3)*4)/4;
    if(shelfCache && cachedTexScale===target) return;
    cachedTexScale=target;
    shelfCache={
      regular:buildShelfTexture('regular',target),
      single:buildShelfTexture('single',target),
      beltLeft:buildShelfTexture('beltLeft',target),
      beltRight:buildShelfTexture('beltRight',target)
    };
  }

  function clearEffects() {
    settles.clear();
    reveals.clear();
    bursts.length=0;
    flashes.clear();
    lockPops.clear();
    falls.clear();
    collapsing.length=0;
    scheduleDraw();
  }

  function hasActiveAnimations(now) {
    if(settles.size || reveals.size || bursts.length || flashes.size || lockPops.size || falls.size || collapsing.length) return true;
    if(dragging && !reduced.matches && now-dragging.start<220) return true;
    return false;
  }

  function beltsRunning() {
    return belts.length>0 && canInteract() && !hintPaused;
  }

  function needsLoop(now) {
    return beltsRunning() || hasActiveAnimations(now);
  }

  function stopLoop() {
    if(frame) {
      cancelAnimationFrame(frame);
      frame=0;
    }
  }

  function tick() {
    frame=0;
    const now=performance.now();
    if(beltsRunning()) {
      const dt=Math.max(0,Math.min(80,now-lastTime));
      lastTime=now;
      for(const band of belts) {
        const step=band.ids.length>8 ? 2100 : 3200;
        band.offset=(band.offset+band.direction*dt/step)%band.ids.length;
      }
    }
    pruneAnimations(now);
    draw(now);
    if(needsLoop(now)) {
      if(!lastTime) lastTime=now;
      frame=requestAnimationFrame(tick);
    }
  }

  function scheduleDraw() {
    if(!state || !width) return;
    const now=performance.now();
    pruneAnimations(now);
    draw(now);
    if(needsLoop(now) && !frame) {
      lastTime=now;
      frame=requestAnimationFrame(tick);
    } else if(!needsLoop(now)) {
      stopLoop();
    }
  }

  function pruneAnimations(now) {
    for(const [k,a] of settles) if(now>=a.start+a.duration) settles.delete(k);
    for(const [k,a] of reveals) if(now>=a.start+a.delay+a.duration) reveals.delete(k);
    for(const [k,a] of flashes) if(now>=a.start+a.duration) flashes.delete(k);
    for(const [k,a] of lockPops) if(now>=a.start+a.duration) lockPops.delete(k);
    for(const [k,a] of falls) if(now>=a.start+a.delay+a.duration) falls.delete(k);
    for(let i=bursts.length-1;i>=0;i--) {
      if((now-bursts[i].start)*bursts[i].rate>=bursts[i].duration) bursts.splice(i,1);
    }
    for(let i=collapsing.length-1;i>=0;i--) {
      const c=collapsing[i];
      if(now>=c.start+c.delay+c.duration) collapsing.splice(i,1);
    }
  }

  function measure() {
    if(!width) return false;
    const w=area.clientWidth, h=area.clientHeight;
    if(w<=12 || h<=8) return false;
    viewW=w;
    viewH=h;
    dpr=Math.min(window.devicePixelRatio || 1,3);
    const pw=Math.round(w*dpr), ph=Math.round(h*dpr);
    if(canvas.width!==pw || canvas.height!==ph) {
      canvas.width=pw;
      canvas.height=ph;
    }
    scale=Math.min(1.3,(w-12)/width,(h-8)/height);
    originX=(w-width*scale)/2;
    originY=(h-height*scale)/2;
    areaRect=area.getBoundingClientRect();
    ensureShelfCache();
    return true;
  }

  function render() {
    if(measure()) scheduleDraw();
  }

  function alignColumn(col,fromRow=Infinity) {
    const stack=state.stacks[col];
    const now=performance.now();
    const visible=stack.slice(0,visibleRows);
    const nextInCol=new Set(visible);
    for(const [id,info] of fallShelves) {
      if(info.col===col && !nextInCol.has(id)) fallShelves.delete(id);
    }
    visible.forEach((id,row)=>{
      const incoming=!knownFallIds.has(id);
      knownFallIds.add(id);
      fallShelves.set(id,{
        id,
        col,
        row,
        x:gap+col*pitchX,
        y:26+gap+(visibleRows-1-row)*pitchY
      });
      if(row>=fromRow) {
        falls.set(id,{
          start:now,
          delay:380,
          duration:280,
          fromY:-(pitchY+(incoming ? 26 : 0))
        });
      }
    });
  }

  function reset(record) {
    gestures.clear();
    stopLoop();
    clearEffects();
    state=record;
    selected=null;
    destination=null;
    hintPaused=false;
    fixedShelves.length=0;
    belts.length=0;
    fallShelves.clear();
    knownFallIds=new Set();
    prevLockLeft.clear();
    if(state.locks) {
      for(const entry of state.locks) prevLockLeft.set(entry.shelf,entry.left);
    }

    const count=state.slots.length/3;
    const lanes=state.belts || 0;
    const columns=lanes || state.stacks ? 3 : count<=8 ? 2 : count<=18 ? 3 : count<=30 ? 4 : 5;
    const fixed=lanes ? Math.min(9,count-4*lanes) : count;
    let rows=Math.ceil(fixed/columns)+lanes;
    canvas.dataset.mode=state.stacks ? 'fall' : lanes ? 'belt' : 'layers';

    if(state.stacks) {
      rows=visibleRows;
      state.stacks.forEach((_,col)=>alignColumn(col));
    } else {
      const tail=fixed%columns;
      const offset=col=>tail && !lanes ? (col<tail ? 0 : .5) :
        lanes ? 0 : state.layout===1 ? col%2*.5 : state.layout===2 ? Math.abs(col-(columns-1)/2)/3 :
        state.layout===3 && !(col%2) ? .5 : 0;
      if(!tail) rows+=Math.max(...Array.from({length:columns},(_,i)=>offset(i)));
      for(let i=0;i<fixed;i++) {
        const col=i%columns;
        const center=lanes && i>=fixed-tail ? (columns-tail)/2 : 0;
        const x=gap+(col+center)*pitchX;
        const y=gap+(lanes+Math.floor(i/columns)+offset(col))*pitchY;
        fixedShelves.push({id:i,x,y});
      }
      for(let row=0;row<lanes;row++) {
        const band={row,ids:[],offset:0,direction:row ? 1 : -1};
        for(let id=fixed+row;id<count;id+=lanes) band.ids.push(id);
        belts.push(band);
      }
    }
    width=columns*pitchX+gap;
    height=rows*pitchY+gap+(state.stacks ? 26 : 0);
    measure();
    scheduleDraw();
  }

  function collapse(id,row,animate) {
    const info=fallShelves.get(id);
    knownFallIds.delete(id);
    fallShelves.delete(id);
    if(animate && info) {
      collapsing.push({id,x:info.x,y:info.y,start:performance.now(),delay:320,duration:180});
    }
    alignColumn(id%3,animate ? row : Infinity);
    scheduleDraw();
  }

  function sync(nextState,nextSelected,nextDestination) {
    state=nextState;
    selected=nextSelected;
    destination=nextDestination;
    if(state?.locks) {
      const now=performance.now();
      for(const entry of state.locks) {
        const prev=prevLockLeft.get(entry.shelf);
        if(prev!=null && prev!==entry.left && entry.left>0 && !reduced.matches) {
          lockPops.set(entry.shelf,{start:now,duration:240});
        }
        prevLockLeft.set(entry.shelf,entry.left);
      }
    }
    scheduleDraw();
  }

  function run(hint) {
    if(!belts.length) {
      hintPaused=false;
      scheduleDraw();
      return;
    }
    if(!canInteract()) {
      stopLoop();
      scheduleDraw();
      return;
    }
    if(hint) {
      hintPaused=true;
      for(const band of belts) {
        const target=band.ids.indexOf(Math.floor(hint.to/3));
        const source=band.ids.indexOf(Math.floor(hint.from/3));
        if(target>=0 || source>=0) band.offset=1-(target>=0 ? target : source);
      }
      scheduleDraw();
    } else {
      hintPaused=false;
      lastTime=performance.now();
      scheduleDraw();
    }
  }

  // Compute live logical coordinates of a belt shelf at index i in band.
  function beltShelfX(band,i) {
    const n=band.ids.length;
    const off=reduced.matches ? Math.round(band.offset) : band.offset;
    return ((i+off+1)%n+n)%n-1;
  }

  function getShelfPosition(id,now) {
    if(state.stacks) {
      const info=fallShelves.get(id);
      if(!info) return null;
      let dy=0, inert=false;
      const anim=falls.get(id);
      if(anim) {
        inert=true;
        const elapsed=now-anim.start;
        if(elapsed<anim.delay) dy=anim.fromY;
        else {
          const p=clamp((elapsed-anim.delay)/anim.duration,0,1);
          dy=p<.78 ? lerp(anim.fromY,2,easeIn(p/.78)) : lerp(2,0,(p-.78)/.22);
        }
      }
      return {id,x:info.x,y:info.y+dy,direction:null,inert,visible:true};
    }
    for(let i=0;i<fixedShelves.length;i++) {
      if(fixedShelves[i].id===id) return {id,x:fixedShelves[i].x,y:fixedShelves[i].y,direction:null,inert:false,visible:true};
    }
    for(const band of belts) {
      const idx=band.ids.indexOf(id);
      if(idx<0) continue;
      const xUnit=beltShelfX(band,idx);
      const outside=xUnit<=-1 || xUnit>=3;
      return {
        id,
        x:gap+xUnit*pitchX,
        y:gap+band.row*pitchY,
        direction:band.direction>0 ? 'right' : 'left',
        inert:outside,
        visible:!outside
      };
    }
    return null;
  }

  function forEachVisibleShelf(now,fn) {
    if(state.stacks) {
      for(const info of fallShelves.values()) {
        let dy=0, inert=false;
        const anim=falls.get(info.id);
        if(anim) {
          inert=true;
          const elapsed=now-anim.start;
          if(elapsed<anim.delay) dy=anim.fromY;
          else {
            const p=clamp((elapsed-anim.delay)/anim.duration,0,1);
            dy=p<.78 ? lerp(anim.fromY,2,easeIn(p/.78)) : lerp(2,0,(p-.78)/.22);
          }
        }
        fn(info.id,info.x,info.y+dy,null,inert);
      }
      return;
    }
    for(let i=0;i<fixedShelves.length;i++) {
      const s=fixedShelves[i];
      fn(s.id,s.x,s.y,null,false);
    }
    for(const band of belts) {
      const y=gap+band.row*pitchY;
      const dir=band.direction>0 ? 'right' : 'left';
      for(let i=0;i<band.ids.length;i++) {
        const xUnit=beltShelfX(band,i);
        if(xUnit<=-1 || xUnit>=3) continue; // Frustum culling: skip offscreen shelves
        fn(band.ids[i],gap+xUnit*pitchX,y,dir,false);
      }
    }
  }

  function drawItem(itemId,cx,baseY,opts) {
    if(!itemId) return;
    const entry=loader.sheets[sheetIndexFor(itemId)];
    if(!entry.ready) return;
    const [ax,ay,aw,ah]=atlas[itemId];
    const {width:iw,height:ih}=spriteSize(itemId);
    const dim=opts?.dim;
    const img=dim ? entry.dim : entry.img;
    const srcScale=dim ? .5 : 1;
    const tx=opts?.tx || 0;
    const ty=opts?.ty || 0;
    const sx=opts?.sx ?? 1;
    const sy=opts?.sy ?? 1;
    const rot=opts?.rot || 0;
    const alpha=opts?.alpha ?? 1;

    ctx.save();
    if(alpha<1) ctx.globalAlpha*=alpha;
    ctx.translate(cx+tx,baseY+ty);

    if(opts?.shadow) {
      ctx.fillStyle='rgba(57,23,0,.32)';
      ctx.beginPath();
      ctx.ellipse(1,-1,iw*.42*sx,2.8,0,0,Math.PI*2);
      ctx.fill();
    }

    if(opts?.selected) {
      ctx.translate(0,-ih*.09);
      ctx.scale(1.06,1.06);
      const glow=ctx.createRadialGradient(0,-ih*.5,iw*.1,0,-ih*.5,Math.max(iw,ih)*.72);
      glow.addColorStop(0,'rgba(255,255,179,.85)');
      glow.addColorStop(.55,'rgba(255,220,100,.42)');
      glow.addColorStop(1,'rgba(255,220,100,0)');
      ctx.fillStyle=glow;
      ctx.beginPath();
      ctx.arc(0,-ih*.5,Math.max(iw,ih)*.72,0,Math.PI*2);
      ctx.fill();
    }

    if(rot) ctx.rotate(rot);
    if(sx!==1 || sy!==1) ctx.scale(sx,sy);

    ctx.drawImage(
      img,
      ax*srcScale,ay*srcScale,aw*srcScale,ah*srcScale,
      -iw/2,-ih,iw,ih
    );
    ctx.restore();
  }

  function drawLockOverlay(sx,sy,lock,isActive,now) {
    ctx.save();
    ctx.translate(sx,sy);
    ctx.fillStyle=isActive ? 'rgba(49,36,66,.25)' : 'rgba(43,35,52,.37)';
    roundRectPath(ctx,0,0,shelfW,shelfH,2);
    ctx.fill();

    const y0=shelfH*.26, y1=shelfH*.30, y2=shelfH*.70, y3=shelfH*.74;
    if(isActive) {
      ctx.fillStyle='#fff1ad';
      ctx.fillRect(0,y0,shelfW,y1-y0);
      const band=ctx.createLinearGradient(0,y1,0,y2);
      band.addColorStop(0,'#ffc63d');
      band.addColorStop(1,'#ffac17');
      ctx.fillStyle=band;
      ctx.fillRect(0,y1,shelfW,y2-y1);
      ctx.fillStyle='#b96412';
      ctx.fillRect(0,y2,shelfW,y3-y2);
    } else {
      ctx.fillStyle='#bac1c9';
      ctx.fillRect(0,y0,shelfW,y1-y0);
      ctx.fillStyle='#3e4653';
      ctx.fillRect(0,y1,shelfW,y2-y1);
      ctx.fillStyle='#89959d';
      ctx.fillRect(0,y2,shelfW,y3-y2);
    }

    const color=isActive ? '#67320f' : '#ffffff';
    ctx.fillStyle=color;
    ctx.strokeStyle=color;

    // Padlock icon centered left of the counter
    const cx=shelfW/2-14, cy=shelfH/2+4;
    ctx.lineWidth=2.4;
    ctx.beginPath();
    ctx.arc(cx,cy-6,4.5,Math.PI,0);
    ctx.lineTo(cx+4.5,cy-2);
    ctx.moveTo(cx-4.5,cy-6);
    ctx.lineTo(cx-4.5,cy-2);
    ctx.stroke();
    roundRectPath(ctx,cx-7.5,cy-2.5,15,11,2.5);
    ctx.fill();

    // Remaining matches count with optional pop animation
    let pop=1;
    const anim=lockPops.get(lock.shelf);
    if(anim) pop=lerp(1.6,1,easeOut(clamp((now-anim.start)/anim.duration,0,1)));
    ctx.save();
    ctx.translate(shelfW/2+12,shelfH/2+1);
    if(pop!==1) ctx.scale(pop,pop);
    ctx.font='700 24px system-ui, sans-serif';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.fillText(String(lock.left),0,0);
    ctx.restore();
    ctx.restore();
  }

  function drawShelfFlash(sx,sy,flash,now) {
    const p=clamp((now-flash.start)/flash.duration,0,1);
    let thickness=0, color='';
    if(flash.type==='unlock') {
      if(p<.5) {
        const k=p/.5;
        thickness=lerp(52,3,k);
        color=`rgba(255,222,110,${lerp(.67,.95,k)})`;
      } else {
        const k=(p-.5)/.5;
        thickness=lerp(3,0,k);
        color=`rgba(255,237,157,${lerp(.95,0,k)})`;
      }
    } else {
      if(p<.42) {
        const k=p/.42;
        thickness=lerp(0,46,k);
        color=`rgba(255,247,141,${k})`;
      } else {
        const k=(p-.42)/.58;
        thickness=lerp(46,0,k);
        color=`rgba(255,247,141,${1-k})`;
      }
    }
    if(thickness<=.2) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(sx,sy,shelfW,shelfH);
    ctx.clip();
    ctx.strokeStyle=color;
    ctx.lineWidth=thickness*2;
    ctx.strokeRect(sx,sy,shelfW,shelfH);
    ctx.restore();
  }

  function drawStar(x,y,size,rot,color,alpha) {
    if(alpha<=.01 || size<=.4) return;
    ctx.save();
    ctx.globalAlpha*=alpha;
    ctx.translate(x,y);
    if(rot) ctx.rotate(rot);
    ctx.fillStyle=color;
    const r=size/2, inner=r*.26;
    ctx.beginPath();
    ctx.moveTo(0,-r);
    ctx.lineTo(inner,-inner);
    ctx.lineTo(r,0);
    ctx.lineTo(inner,inner);
    ctx.lineTo(0,r);
    ctx.lineTo(-inner,inner);
    ctx.lineTo(-r,0);
    ctx.lineTo(-inner,-inner);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawBurst(burst,now) {
    const pos=getShelfPosition(burst.shelf,now) ?? burst.fallback;
    if(!pos || !pos.visible) return;
    const t=(now-burst.start)*burst.rate;
    if(t<0 || t>=burst.duration) return;
    const masterAlpha=t>burst.duration*.85 ? 1-(t-burst.duration*.85)/(burst.duration*.15) : 1;

    ctx.save();
    ctx.globalAlpha*=masterAlpha;
    const cx=pos.x+shelfW/2, cy=pos.y+shelfH/2;

    // Warm radial flare
    if(t<560) {
      const fp=t/560;
      const fScale=fp<.44 ? lerp(.3,1.2,fp/.44) : lerp(1.2,.3,(fp-.44)/.56);
      const fAlpha=fp<.44 ? fp/.44 : 1-(fp-.44)/.56;
      ctx.save();
      ctx.globalAlpha*=fAlpha;
      ctx.translate(cx,cy);
      ctx.scale(fScale,fScale);
      const rx=shelfW/2+20, ry=shelfH/2+20;
      ctx.scale(1,ry/rx);
      const flare=ctx.createRadialGradient(0,0,2,0,0,rx);
      flare.addColorStop(0,'#fffbc4');
      flare.addColorStop(.26,'rgba(255,216,66,.8)');
      flare.addColorStop(.69,'rgba(255,216,66,0)');
      ctx.fillStyle=flare;
      ctx.beginPath();
      ctx.arc(0,0,rx,0,Math.PI*2);
      ctx.fill();
      ctx.restore();
    }

    // Three matched items squashing, lifting, and flying into the center
    if(t<420) {
      const p=t/420;
      for(let i=0;i<3;i++) {
        const side=i-1;
        let tx=0, ty=0, sx=1, sy=1, rot=0, alpha=1;
        if(p<.3876) {
          const sq=evalSquash(p/.68);
          ty=sq.ty; sx=sq.sx; sy=sq.sy;
        } else if(p<.56) {
          const k=easeIn((p-.3876)/(.56-.3876));
          const sqEnd=evalSquash(.57);
          ty=lerp(sqEnd.ty,-7,k);
          sx=lerp(sqEnd.sx,1.035,k);
          sy=lerp(sqEnd.sy,.98,k);
          rot=lerp(0,side*6*Math.PI/180,k);
        } else {
          const k=(p-.56)/.44;
          tx=lerp(0,-side*46,k);
          ty=lerp(-7,-30,k);
          sx=lerp(1.035,.05,k);
          sy=lerp(.98,.05,k);
          rot=lerp(side*6*Math.PI/180,0,k);
          alpha=1-k;
        }
        drawItem(burst.item,pos.x+(i+.5)*slotW,pos.y+shelfH-2,{tx,ty,sx,sy,rot,alpha});
      }
    }

    // 14 twinkling 4-point stars
    for(let i=0;i<14;i++) {
      const delay=240+(i%3)*25;
      const st=t-delay;
      if(st<0 || st>=480) continue;
      const sp=st/480;
      const angle=2*Math.PI*i/14;
      const distance=i%2 ? 54 : 90;
      const gx=distance*Math.cos(angle), gy=distance*.76*Math.sin(angle);
      let px,py,sc,rot=0,alpha;
      if(sp<.34) {
        const k=sp/.34;
        px=gx*.6*k; py=gy*.6*k; sc=lerp(.1,1.15,k); alpha=k;
      } else {
        const k=(sp-.34)/.66;
        px=lerp(gx*.6,gx,k);
        py=lerp(gy*.6,gy+15,k);
        sc=lerp(1.15,.15,k);
        rot=k*130*Math.PI/180;
        alpha=1-k;
      }
      drawStar(cx+px,cy+py,16*sc,rot,i%2===0 ? '#ffffff' : '#ffdf35',alpha);
    }
    ctx.restore();
  }

  function drawShelf(id,sx,sy,direction,now) {
    const isSingle=id===state.single;
    const tex=isSingle ? shelfCache.single :
      direction==='left' ? shelfCache.beltLeft :
      direction==='right' ? shelfCache.beltRight : shelfCache.regular;
    ctx.drawImage(tex,sx-padL,sy-padT,texW,texH);

    const flash=flashes.get(id);
    if(flash) drawShelfFlash(sx,sy,flash,now);

    const lock=locked(state,id);
    const activeLock=lock && state.locks.find(entry=>entry.left)===lock;
    const queue=state.queues?.[id];
    const reveal=reveals.get(id);

    ctx.save();
    if(lock) ctx.globalAlpha*=.65;

    for(let j=0;j<3;j++) {
      if(isSingle && j!==1) continue;
      const slot=id*3+j;
      const item=state.slots[slot] ?? 0;
      const behind=isSingle ? 0 : queue?.[0]?.[j] || 0;
      const slotX=sx+j*slotW;
      const cx=slotX+slotW/2;

      if(slot===destination) {
        ctx.save();
        roundRectPath(ctx,slotX+2,sy+14,slotW-4,shelfH-16,9);
        ctx.fillStyle='rgba(255,220,87,.47)';
        ctx.fill();
        ctx.strokeStyle='rgba(255,218,68,.48)';
        ctx.lineWidth=5;
        ctx.stroke();
        ctx.strokeStyle='#ffffff';
        ctx.lineWidth=2;
        ctx.stroke();
        ctx.restore();
      }

      if(behind) {
        drawItem(behind,cx+slotW*.06,sy+shelfH-19,{sx:.87,sy:.87,dim:true});
      }

      if(item) {
        let tx=0, ty=0, scX=1, scY=1, dim=false;
        let alpha=dragging && dragging.from===slot ? .28 : 1;
        if(isSingle && !item) alpha*=.65;
        if(reveal) {
          const el=now-reveal.start;
          if(el<reveal.delay) {
            tx=3; ty=-17; scX=.87; scY=.87; dim=true;
          } else {
            const p=clamp((el-reveal.delay)/reveal.duration,0,1);
            if(p<.76) {
              const k=easeOut(p/.76);
              tx=lerp(3,0,k); ty=lerp(-17,0,k);
              scX=lerp(.87,1.07,k); scY=lerp(.87,.94,k);
              dim=p<.35;
            } else {
              const k=(p-.76)/.24;
              scX=lerp(1.07,1,k); scY=lerp(.94,1,k);
            }
          }
        }
        const settle=settles.get(slot);
        if(settle) {
          const sq=evalSquash(clamp((now-settle.start)/settle.duration,0,1));
          ty+=sq.ty; scX*=sq.sx; scY*=sq.sy;
        }
        drawItem(item,cx,sy+shelfH-2,{
          tx,ty,sx:scX,sy:scY,alpha,dim,
          selected:slot===selected && !dragging,
          shadow:!dim
        });
      }

      if(isSingle) {
        const count=(queue?.length ?? 0)+Number(!!item);
        const label='×'+count;
        ctx.save();
        if(!item) ctx.globalAlpha*=.65;
        ctx.font='800 15px system-ui, sans-serif';
        const tw=ctx.measureText(label).width;
        const bx=slotX+slotW, by=sy+4, bw=tw+8, bh=20;
        ctx.fillStyle='#154c42';
        roundRectPath(ctx,bx,by,bw,bh,8);
        ctx.fill();
        ctx.fillStyle='#ffffff';
        ctx.textAlign='center';
        ctx.textBaseline='middle';
        ctx.fillText(label,bx+bw/2,by+bh/2+.5);
        ctx.restore();
      }
    }
    ctx.restore();

    if(lock) drawLockOverlay(sx,sy,lock,activeLock,now);
  }

  function drawIncomingBadges() {
    if(!state.stacks) return;
    ctx.save();
    ctx.font='700 16px system-ui, sans-serif';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    state.stacks.forEach((stack,col)=>{
      if(stack.length<=visibleRows) return;
      const text='↓ +'+(stack.length-visibleRows);
      const cx=gap+(col+.5)*pitchX;
      const tw=ctx.measureText(text).width;
      const bw=tw+22, bh=22;
      ctx.fillStyle='#864921';
      roundRectPath(ctx,cx-bw/2,0,bw,bh,12);
      ctx.fill();
      ctx.fillStyle='#fff8d9';
      ctx.fillText(text,cx,bh/2+.5);
    });
    ctx.restore();
  }

  function draw(now=performance.now()) {
    if(!state || !width || !viewW || !viewH) return;
    ensureShelfCache();
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,viewW,viewH);

    ctx.save();
    ctx.translate(originX,originY);
    ctx.scale(scale,scale);

    const clipBoard=Boolean(state.belts || state.stacks);
    if(clipBoard) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0,0,width,height);
      ctx.clip();
    }

    // Collapsing shelves in fall mode
    for(const c of collapsing) {
      const el=now-c.start;
      const p=el<c.delay ? 0 : clamp((el-c.delay)/c.duration,0,1);
      ctx.save();
      ctx.globalAlpha*=1-p;
      ctx.translate(c.x+shelfW/2,c.y+shelfH/2);
      ctx.scale(1,lerp(1,.2,p));
      ctx.drawImage(shelfCache.regular,-shelfW/2-padL,-shelfH/2-padT,texW,texH);
      const flash=flashes.get(c.id);
      if(flash) drawShelfFlash(-shelfW/2,-shelfH/2,flash,now);
      ctx.restore();
    }

    // Active visible shelves
    forEachVisibleShelf(now,(id,sx,sy,dir)=>{
      drawShelf(id,sx,sy,dir,now);
    });

    // Triple-match celebrations above shelves
    for(const burst of bursts) drawBurst(burst,now);

    if(state.stacks) drawIncomingBadges();

    if(clipBoard) ctx.restore();
    ctx.restore();

    // Dragged ghost drawn on top of everything, outside board clip
    if(dragging) {
      const {height:ih}=spriteSize(dragging.item);
      let sx=1.13, sy=1.13;
      if(!reduced.matches) {
        const p=clamp((now-dragging.start)/220,0,1);
        if(p<.52) {
          const k=easeOut(p/.52);
          sx=lerp(1.22,1.08,k); sy=lerp(1.02,1.2,k);
        } else {
          const k=easeOut((p-.52)/.48);
          sx=lerp(1.08,1.13,k); sy=lerp(1.2,1.13,k);
        }
      }
      ctx.save();
      ctx.translate(dragging.x,dragging.y);
      ctx.scale(scale,scale);
      // Soft shadow beneath lifted product (single item, cheap)
      ctx.save();
      ctx.globalAlpha=.35;
      drawItem(dragging.item,0,ih*.28+6,{sx:sx*.96,sy:sy*.96,dim:true});
      ctx.restore();
      drawItem(dragging.item,0,ih*.28,{sx,sy});
      ctx.restore();
    }
  }

  function toBoard(clientX,clientY) {
    return {
      x:(clientX-areaRect.left-originX)/scale,
      y:(clientY-areaRect.top-originY)/scale
    };
  }

  function hitSlot(clientX,clientY) {
    if(!state || !width) return null;
    const {x:bx,y:by}=toBoard(clientX,clientY);
    if((state.belts || state.stacks) && (bx<0 || bx>width || by<0 || by>height)) return null;
    const now=performance.now();
    let hit=null;
    forEachVisibleShelf(now,(id,sx,sy,_dir,inert)=>{
      if(hit!=null || inert) return;
      if(bx<sx || bx>sx+shelfW || by<sy || by>sy+shelfH) return;
      if(locked(state,id)) return;
      const isSingle=id===state.single;
      const j=clamp(Math.floor((bx-sx)/slotW),0,2);
      if(isSingle && j!==1) return;
      const slot=id*3+j;
      if(isSingle && !state.slots[slot]) return;
      hit=slot;
    });
    return hit;
  }

  // Live hit test at pointer release because belt shelves keep moving.
  function dropTarget(clientX,clientY) {
    if(!state || !width) return null;
    const {x:bx,y:by}=toBoard(clientX,clientY);
    if((state.belts || state.stacks) && (bx<0 || bx>width || by<0 || by>height)) return null;
    const now=performance.now();
    let landing=null;
    forEachVisibleShelf(now,(id,sx,sy,_dir,inert)=>{
      if(landing!=null || inert) return;
      if(bx<sx || bx>sx+shelfW || by<sy || by>sy+shelfH) return;
      if(id===state.single || locked(state,id)) return;
      const hitJ=clamp(Math.floor((bx-sx)/slotW),0,2);
      if(id*3+hitJ===startSlot) return;
      let best=Infinity;
      for(let j=0;j<3;j++) {
        const slot=id*3+j;
        if(state.slots[slot]!==0) continue;
        const center=sx+(j+.5)*slotW;
        const dist=Math.abs(center-bx);
        if(dist<best) { best=dist; landing=slot; }
      }
    });
    return landing;
  }

  function cancel() {
    const hadDrag=Boolean(dragging);
    dragging=null;
    startSlot=null;
    pendingTap=null;
    if(hadDrag) scheduleDraw();
  }

  function drag(_dx,_dy,event) {
    if(startSlot==null || !state.slots[startSlot]) return;
    const px=event.clientX-areaRect.left;
    const py=event.clientY-areaRect.top;
    if(!dragging) {
      dragging={from:startSlot,item:state.slots[startSlot],x:px,y:py,start:performance.now()};
      grab?.(startSlot);
    } else {
      dragging.x=px;
      dragging.y=py;
    }
    scheduleDraw();
  }

  const gestures=bindGestures(canvas,{
    canInteract,pan(){},magnify(){},drag,cancel,
    startDrag(event){
      cancel();
      areaRect=area.getBoundingClientRect();
      startSlot=hitSlot(event.clientX,event.clientY);
    },
    tap(){
      pendingTap=startSlot;
      startSlot=null;
    },
    drop(event){
      const from=dragging ? dragging.from : null;
      const to=dragging ? dropTarget(event.clientX,event.clientY) : null;
      cancel();
      if(from!=null && to!=null) drop(from,to);
    }
  });

  // Consume the native click before showing victory, so it cannot hit Next.
  canvas.onclick=()=>{
    const slot=pendingTap;
    pendingTap=null;
    if(slot!=null) pick(slot);
  };

  // On-demand read-only geometry/state snapshot for automated tests.
  canvas.inspect=()=>{
    areaRect=area.getBoundingClientRect();
    const now=performance.now();
    const shelfList=[];
    const slotList=[];
    if(state && width) {
      const addShelf=(id,sx,sy,dir,inert,visible)=>{
        const isSingle=id===state.single;
        const lock=locked(state,id);
        const activeLock=Boolean(lock && state.locks.find(entry=>entry.left)===lock);
        const queue=state.queues?.[id];
        shelfList.push({
          id,direction:dir,inert,visible,
          locked:Boolean(lock),activeLock,lockLeft:lock?.left ?? 0,
          single:isSingle,
          count:isSingle ? (queue?.length ?? 0)+Number(!!state.slots[id*3+1]) : undefined,
          x:areaRect.left+originX+sx*scale,
          y:areaRect.top+originY+sy*scale,
          width:shelfW*scale,height:shelfH*scale
        });
        for(let j=0;j<3;j++) {
          if(isSingle && j!==1) continue;
          const slot=id*3+j;
          const item=state.slots[slot] ?? 0;
          const behind=isSingle ? 0 : queue?.[0]?.[j] || 0;
          const x=areaRect.left+originX+(sx+j*slotW)*scale;
          const y=areaRect.top+originY+sy*scale;
          slotList.push({
            slot,shelf:id,item,behind,visible,inert,
            selected:slot===selected,
            suggested:slot===destination,
            disabled:Boolean(lock) || (isSingle && !item),
            x,y,width:slotW*scale,height:shelfH*scale
          });
        }
      };
      if(state.stacks) {
        for(const info of fallShelves.values()) {
          const pos=getShelfPosition(info.id,now);
          addShelf(info.id,pos.x,pos.y,null,pos.inert,true);
        }
      } else {
        for(const s of fixedShelves) addShelf(s.id,s.x,s.y,null,false,true);
        for(const band of belts) {
          const sy=gap+band.row*pitchY;
          const dir=band.direction>0 ? 'right' : 'left';
          for(let i=0;i<band.ids.length;i++) {
            const xUnit=beltShelfX(band,i);
            const outside=xUnit<=-1 || xUnit>=3;
            addShelf(band.ids[i],gap+xUnit*pitchX,sy,dir,outside,!outside);
          }
        }
      }
    }
    return {
      mode:canvas.dataset.mode,
      boardBounds:{
        x:areaRect.left+originX,
        y:areaRect.top+originY,
        width:width*scale,
        height:height*scale,
        scale
      },
      shelves:shelfList,
      slots:slotList,
      belts:belts.map(b=>({
        direction:b.direction>0 ? 'right' : 'left',
        offset:b.offset,
        firstX:beltShelfX(b,0)*pitchX
      })),
      dragging:dragging ? {from:dragging.from,item:dragging.item,x:dragging.x,y:dragging.y} : null,
      bursts:bursts.map(b=>({shelf:b.shelf,item:b.item,rate:b.rate})),
      settles:Array.from(settles.keys()),
      flashes:Array.from(flashes.keys()),
      falling:Array.from(falls.keys()),
      hitTest:(clientX,clientY)=>{
        areaRect=area.getBoundingClientRect();
        return hitSlot(clientX,clientY);
      },
      sampleSquash:(kind,targetId,ms)=>{
        if(kind==='settle') {
          const anim=settles.get(targetId);
          if(!anim) return null;
          const item=state.slots[targetId];
          if(!item) return null;
          const {width:iw,height:ih}=spriteSize(item);
          const sq=evalSquash(clamp(ms/anim.duration,0,1));
          const pos=getShelfPosition(Math.floor(targetId/3),now);
          const base=areaRect.top+originY+(pos.y+shelfH-2+sq.ty)*scale;
          return {width:iw*sq.sx*scale,height:ih*sq.sy*scale,bottom:base};
        }
        if(kind==='burst') {
          const b=bursts.find(entry=>entry.shelf===targetId);
          if(!b) return null;
          const {width:iw,height:ih}=spriteSize(b.item);
          const sq=evalSquash(clamp((ms/420)/.68,0,1));
          const pos=getShelfPosition(b.shelf,now);
          const base=areaRect.top+originY+(pos.y+shelfH-2+sq.ty)*scale;
          return [0,1,2].map(()=>({width:iw*sq.sx*scale,height:ih*sq.sy*scale,bottom:base}));
        }
        return null;
      }
    };
  };

  const observer=new ResizeObserver(render);
  observer.observe(area);

  return {
    reset,sync,run,collapse,clearEffects,
    cancel:gestures.clear,
    unlock(id){
      flashes.set(id,{start:performance.now(),duration:460,type:'unlock'});
      scheduleDraw();
    },
    settle(slot){
      settles.set(slot,{start:performance.now(),duration:270});
      scheduleDraw();
    },
    revealRow(index,matched){
      reveals.set(index,{start:performance.now(),delay:matched ? 342 : 0,duration:300});
      scheduleDraw();
    },
    celebrate(index,itemId,combo){
      const now=performance.now();
      const rate=1+Math.min(10,combo-1)*.08;
      const pos=getShelfPosition(index,now);
      flashes.set(index,{start:now,duration:520/rate,type:'match'});
      bursts.push({shelf:index,item:itemId,start:now,rate,duration:790,fallback:pos});
      scheduleDraw();
    },
    dispose(){
      stopLoop();
      loader.dispose();
      gestures.dispose();
      observer.disconnect();
      canvas.onclick=null;
      delete canvas.inspect;
    }
  };
}
