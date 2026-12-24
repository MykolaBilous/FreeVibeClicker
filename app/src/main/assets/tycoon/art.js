import {places, tr} from './catalog.js';
import {pieces,moveItem,grid} from './room.js';
import {buildings,perFloor} from './company.js';
import {swatch} from './model.js';

const sheets = {};
let ready;
export function preload() {
  return ready ??= Promise.all(['rooms','props','cast','city','poses','backdrops','gifts','fair'].map(async name=>{
    const image=new Image();
    image.src=new URL((name==='gifts'||name==='fair'?'../winter/':'./')+name+'.webp',import.meta.url).href;
    await image.decode();
    sheets[name]=image;
  }));
}

const colors=['#007f9c','#853dae','#c45238'];
const glyphs=['</>','✎',''];
function disc(c,x,y,r,fill) {
  c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fillStyle=fill; c.fill();
}
function capsule(c,x,y,w,h,color,r=Math.min(w,h)/2) {
  c.beginPath();
  c.moveTo(x+r,y);
  c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r);
  c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r);
  c.fillStyle=color;c.fill();
}
function shade(c,x,y,w) {
  c.beginPath(); c.ellipse(x,y,w*.42,w*.113,0,0,Math.PI*2);c.fillStyle='#54273945';c.fill();
}
function sprite(c,name,i,x,y,w,flip=false) {
  const image=sheets[name], columns=name==='rooms'||name==='fair'?2:3;
  const side=image.width/columns;
  c.save();
  c.translate(x,y);
  if (flip) c.scale(-1,1);
  c.drawImage(image,i%columns*side,Math.floor(i/columns)*side,side,side,-w*.5,-w,w,w);
  c.restore();
}

function furnish(c,s,actors,editor,location) {
  const items=editor?.items??pieces(s,location);
  const selected=items[editor?.index];
  if (actors && !location.office && location.index===s.office && !items.some(item=>item.desk)) {
    shade(c,490,790,334);
    sprite(c,'cast',0,490,820,347);
  }
  if (editor) {
    c.beginPath();
    if (location.office) c.rect(18,328,964,640);
    else {c.moveTo(55,703);c.lineTo(500,532);c.lineTo(945,703);c.lineTo(500,967);c.closePath();}
    c.fillStyle='#64ffda38';c.fill();
    c.strokeStyle='#fff6ce';c.lineWidth=5;c.setLineDash([16,12]);c.stroke();c.setLineDash([]);
  }
  for (const item of [...items].sort((a,b)=>a.y-b.y)) {
    const {x,y,size}=item;
    if (item.hidden || (item.helper && !actors)) continue;
    if (item===selected) {
      c.beginPath();c.ellipse(x,y-size*.08,size*.61,size*.21,0,0,2*Math.PI);
      c.fillStyle='#00ba9b';c.fill();c.strokeStyle='#fffbe3';c.lineWidth=8;c.stroke();
    }
    const flip=(item.reverse??(x>580))!==item.flip;
    if (item.actor!=null && actors) {
      const dx=x+(flip?1:-1)*size*(item.branch?.17:.35),dy=y-size*.16;
      shade(c,dx,dy,size*.8);
      sprite(c,'cast',item.actor,dx,dy,size*(item.branch?.87:1.05),flip);
    }
    const width=item.desk?size*(item.branch?.75:.82):size;
    const tx=item.branch && item.desk?x+(flip?-1:1)*size*.14:x;
    shade(c,tx,y-width*.11,width);
    if (item.helper || item.sku>=12) {
      sprite(c,'fair',item.helper?0:item.sku-11,x,y,width,item.helper?flip:item.flip);
    } else if (item.sku<9) {
      sprite(c,'props',item.sku,tx,y,width,item.desk && item.branch?flip:item.flip);
    } else {
      const [sx,sy,sw,sh]=[[10,800,400,447],[433,812,378,435],[813,821,441,425]][item.sku-9];
      c.save();c.translate(x,y);if(item.flip)c.scale(-1,1);
      c.drawImage(sheets.gifts,sx,sy,sw,sh,-width/2,-width*sh/sw,width,width*sh/sw);
      c.restore();
    }
  }
  if (selected && !selected.hidden) {
    const {x,y,size}=selected;
    c.beginPath();c.moveTo(x-30,y-size-64);c.lineTo(x+30,y-size-64);c.lineTo(x,y-size-28);
    c.closePath();c.fillStyle='#0d806e';c.fill();c.strokeStyle='#fffbda';c.lineWidth=7;c.stroke();
  }
}

// Draw only the visited floor. The window, woodwork and occupied desks are
// cached together until a hire, renovation or floor change.
function officeFloor(c,o,floor) {
  const {columns,rows}=buildings[o.type];
  const [trim,wall,light,dark]=[
    ['#754135','#ffc674','#ffe3a5','#c48354'],
    ['#225863','#91dfd2','#fff1cf','#e0a965'],
    ['#382957','#d79dfc','#b786bb','#51457b']
  ][o.color];
  c.save();
  capsule(c,0,0,1000,1000,trim,54);c.clip();
  const view=[2,0,3][o.type],side=sheets.backdrops.width/2;
  c.drawImage(sheets.backdrops,(view%2+(view===0?.28:0))*side,
    (Math.floor(view/2)+(view===0?.118:.045))*side,side*(view===0?.44:1),side*(view===0?.166:.56),0,0,1000,322);
  for(const x of [0,253,500,747,1000]) {
    capsule(c,x-14,0,28,315,trim,0);
    capsule(c,x-10,0,7,315,wall,0);
  }
  capsule(c,0,0,1000,25,trim,0);capsule(c,0,23,1000,7,wall,0);
  capsule(c,0,290,1000,40,trim,0);capsule(c,0,287,1000,10,wall,0);
  for(const x of [125,375,625,875]) {
    const y=x===125||x===875?102:70;
    capsule(c,x-4,0,8,y,trim);
    disc(c,x,y,27,'#fff6c5');capsule(c,x-37,y-24,74,30,trim,12);
    capsule(c,x-37,y,74,9,wall);
  }
  const wood=c.createLinearGradient(0,321,0,980);
  wood.addColorStop(0,dark);wood.addColorStop(.22,light);wood.addColorStop(1,dark);
  capsule(c,0,321,1000,655,wood,0);
  for(let i=0;i<19;i++) {
    const y=321+i*35;
    capsule(c,0,y,1000,2,'#47244629',0);
    capsule(c,0,y+2,1000,2,'#ffffff3d',0);
    for(let x=(127*i)%310;x<1000;x+=310) capsule(c,x,y,2,35,'#47244624',0);
  }
  const room=o.rooms[floor];
  for (let i=room.desks;i<perFloor(o.type);i++) {
    const {x,y,size}=grid(o,i),cy=y-size*.2;
    capsule(c,x-size*.45,cy-size*.18,size*.9,size*.36,'#ffffff47',19);
    disc(c,x,cy,size*.136,'#fffaf0d6');
    capsule(c,x-3,cy-12,6,24,trim);
    capsule(c,x-12,cy-3,24,6,trim);
  }
  c.restore();
}

function drawCity(c,w,h,highlight,targets) {
  const labels=Object.keys(places);
  const width=Math.min(w,h*1.24),height=Math.min(h,width*1.25);
  const x=(w-width)*.5,y=(h-height)*.5;
  c.save();
  capsule(c,x,y,width,height,'#75cbd9',20); c.clip();
  c.drawImage(sheets.city,x,y,width,height);
  c.textAlign='center'; c.textBaseline='middle';
  const size=Math.max(11,Math.min(17,width*.047,height*.055));
  c.font='800 '+size+'px "FreeVibe Pop",system-ui';
  labels.forEach((key,i)=>{
    const row=Math.floor(i/2), col=i%2;
    const cx=x+width*(.25+col*.5),cy=y+height*[.241,.51,.799][row];
    const name=tr(places[key]),active=key===highlight;
    const bw=Math.min(c.measureText(name).width+size*2.1,width*.47),bh=size*2.05;
    capsule(c,cx-bw/2,cy-bh/2+3,bw,bh,active?'#ae590d':'#2c1b42cd');
    capsule(c,cx-bw/2-2,cy-bh/2-2,bw+4,bh+4,'#fffaf0');
    capsule(c,cx-bw/2,cy-bh/2,bw,bh,active?'#ffd367':'#343054');
    c.fillStyle=active?'#602808':'#fffaf4';
    c.fillText(name,cx,cy+1,bw-9);
    if (active) {
      disc(c,cx,cy-bh/2-11,11,'#fff9d9');
      disc(c,cx,cy-bh/2-11,9,'#e46a22');
      c.font='900 14px system-ui';c.fillStyle='white';c.fillText('!',cx,cy-bh/2-10);
      c.font='800 '+size+'px "FreeVibe Pop",system-ui';
    }
    targets.push({x:x+width*.5*col,y:y+height*[0,.265,.539][row],w:width*.5,h:height*[.265,.274,.34][row],key});
  });
  c.restore();
}

function symbols(c,w,h,p,targets) {
  const r=Math.min(36,w*.102,h*.134);
  for (let i=0;i<3;i++) {
    const paint=p.phase===1;
    const id=((paint?swatch(p):p.phase)+i+3-p.slot)%3;
    const x=w/2+(i-1)*r*2.95;
    const y=p.phase===2?h*(.22+.25*((i+p.hits+p.misses)%3)):h*.27;
    disc(c,x,y+3,r+3,'#30203c9c');disc(c,x,y,r+3,'#fff9e7');disc(c,x,y,r,colors[id]);
    c.save();
    c.translate(x,y);c.scale(r/30,r/30);
    c.fillStyle='white';c.textAlign='center';c.font='900 '+(id===0?22:35)+'px system-ui';
    if (paint) {
      c.font='900 29px system-ui';
      c.fillText(['●','▲','◆'][id],0,10);
    } else if (id===2) {
      for(let j=-1;j<=1;j++) c.fillRect(-16,j*8-1.5,32,3);
      disc(c,0,-9,7,'white');disc(c,0,3,11,'white');
      disc(c,-4,1,2,colors[id]);disc(c,4,6,3,colors[id]);
    } else c.fillText(glyphs[id],0,id===0?7:11);
    c.restore();
    targets.push({x:x-r*1.33,y:y-r*1.33,w:r*2.66,h:r*2.66,key:'hit-'+i});
  }
}

function sparkles(c,x,y,scale,t,confetti) {
  c.save();
  c.globalAlpha=1-t*t;
  for(let i=0;i<(confetti?55:12);i++) {
    const a=i*2.4, distance=scale*(.2+t*.85)*(1+(i%3)*.25);
    const px=x+Math.cos(a)*distance,py=y+Math.sin(a)*distance+t*t*scale*.65;
    if(px<-8||px>c.canvas.width+8||py<-8||py>c.canvas.height+8) continue;
    c.save();c.translate(px,py);c.rotate(a+t*3);
    c.fillStyle=['#fffbd8','#ffcf4b','#76f5ec','#ffa0a8'][i%4];
    c.fillRect(-2,-6,4,12);
    if(!confetti) c.fillRect(-6,-2,12,4);
    c.restore();
  }
  c.restore();
}

export function createStage(canvas,onTap) {
  const c=canvas.getContext('2d');
  const tile=document.createElement('canvas'),base=tile.getContext('2d');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let cacheKey='',frame=0,view,paused=false,animation=null,start=0;
  let w=0,h=0,dpr=1,targets=[],drag=null;
  const tileSize=()=>Math.min(w,h)*(view.branch?1:.96+view.index*.012);
  function draw(now=performance.now()) {
    frame=0;
    if (!view || !w || !h) return;
    const {s,map,highlight,scene,playing,branch,floor,editor,index}=view;
    const t=animation ? Math.min(1,(now-start)/(animation.type==='win'?1600:520)) : 1;
    if (t>=1 || paused || reduce.matches) animation=null;
    targets=[];
    c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
    if (map) {
      drawCity(c,w,h,highlight,targets);
      return;
    }
    const size=tileSize();
    const pixels=Math.min(1200,Math.round(size*dpr));
    const room=branch?branch.rooms[floor]:s.depot.studios[index];
    const key=[pixels,index,s.office,s.team,s.winter?.displayed,!!s.finale,!!scene,s.company.active,s.depot.display,
      branch?.type,branch?.plan,branch?.color,room.staff,floor,room.desks,room.pc,room.props].join('/');
    if (cacheKey!==key || editor) {
      if (tile.width!==pixels || tile.height!==pixels) tile.width=tile.height=pixels;
      base.setTransform(pixels/1000,0,0,pixels/1000,0,0);
      base.clearRect(0,0,1000,1000);
      if (branch) officeFloor(base,branch,floor);
      else sprite(base,'rooms',index,500,1000,1000);
      furnish(base,s,!scene,editor,{office:branch,floor,index});
      cacheKey=editor?'':key;
    }
    const mid=h*.5;
    shade(c,w/2,mid+size*.34,size*.72);
    c.drawImage(tile,(w-size)/2,mid-size/2,size,size);
    if (scene) {
      const {speaker,other,location,poses,solo}=scene;
      if (location!=null) {
        const image=sheets.backdrops, side=image.width/2;
        const crop=Math.min(1,w/h), height=Math.min(1,h/w);
        const sx=location%2*side+(1-crop)*side*(location>=2 ? .13 : .5);
        const sy=Math.floor(location/2)*side;
        c.drawImage(image,sx,sy,crop*side,height*side,0,0,w,h);
      }
      const dim=c.createLinearGradient(0,h*.08,0,h);
      dim.addColorStop(0,'#2d193500');dim.addColorStop(.8,'#36234752');
      c.fillStyle=dim;c.fillRect(0,0,w,h);
      const span=Math.min(w*.98,h*1.53),left=speaker===0;
      for (const active of [false,true]) {
        if (solo && !active) continue;
        const id=active?speaker:other;
        const right=active?!left:left;
        const bounce=active && animation ? Math.sin(t*Math.PI)*.046 : 0;
        const x=solo?w/2:w/2+(right?1:-1)*span*(.222+bounce*.36);
        const y=h-span*(.015+bounce), side=span*(solo ? .63 : active ? .56 : .425);
        shade(c,x,h-span*.042,side);
        c.globalAlpha=active?1:.86;
        sprite(c,poses.includes(id)?'poses':'cast',id,x,y,side,right);
        c.globalAlpha=1;
        if (active) {
          for (let j=0;j<3;j++) disc(c,x+(right?-1:1)*side*(.31+j*.05),y-side*(.87-j*.026)-bounce*j*45,side*.018,'#fffbbe');
        }
      }
    } else if (playing) symbols(c,w,h,s.project,targets);
    else if (view.roomAction) targets.push({x:(w-size)/2,y:mid-size/2,w:size,h:size,key:view.roomAction});
    else if (!editor && !s.report && !s.project) targets.push({x:(w-size)/2,y:mid-size*.24,w:size,h:size*.7,key:'desk'});
    if(animation) {
      if (animation.type!=='talk') sparkles(c,animation.x??w/2,animation.y??h*.54,animation.type==='win'?size*.47:66,t,animation.type==='win');
      frame=requestAnimationFrame(draw);
    }
  }
  function paint() {cancelAnimationFrame(frame);draw();}
  function resize() {
    w=canvas.clientWidth;h=canvas.clientHeight;
    dpr=Math.min(2,devicePixelRatio||1);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    paint();
  }
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  function localPoint(event) {
    const scale=1000/tileSize();
    return {x:500+(event.offsetX-w/2)*scale,y:500+(event.offsetY-h/2)*scale};
  }
  canvas.onpointerdown=event=>{
    const edit=view.editor;
    if (!edit?.items?.length || edit.design || paused || !event.isPrimary) return;
    const {x,y}=localPoint(event);
    const hit=edit.items.filter(a=>!a.hidden && Math.abs(a.x-x)<Math.max(a.size*.51,58) &&
      y>a.y-a.size && y<a.y+15).sort((a,b)=>b.y-a.y)[0];
    if (hit) onTap('select-'+edit.items.indexOf(hit));
    else if (x<0 || x>1000 || y<(view.branch?305:475) || y>1000) return;
    canvas.setPointerCapture(event.pointerId);
    drag={id:event.pointerId,dx:hit?hit.x-x:0,dy:hit?hit.y-y:0};
    if (!hit) canvas.onpointermove(event);
  };
  canvas.onpointermove=event=>{
    const edit=view.editor;
    if (!edit?.items || paused || drag?.id!==event.pointerId) return;
    const {x,y}=localPoint(event);
    const item=edit.items[edit.index],hidden=item.hidden;
    const moved=moveItem(edit.items,item,x+drag.dx,y+drag.dy);
    if (moved && !edit.changed) onTap('moved');
    else if (hidden!==item.hidden || !!edit.blocked!==!moved) onTap(moved?'clear':'blocked');
    if (moved && !frame) frame=requestAnimationFrame(draw);
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  canvas.onclick=event=>{
    if(paused || view.editor) return;
    if(view.scene) return onTap('next');
    const x=event.offsetX,y=event.offsetY;
    const target=targets.find(a=>x>=a.x && y>=a.y && x<a.x+a.w && y<a.y+a.h);
    if(target) onTap(target.key,{x,y});
  };
  canvas.onkeydown=event=>{
    if (paused) return;
    const key=targets[Number(event.key)-1]?.key;
    if(key) onTap(key);
    if(event.key==='Enter' && view.roomAction) onTap(view.roomAction);
    if(event.key==='Enter' && view.scene) onTap('next');
  };
  return {
    render(next,effect) {
      view=next;animation=effect;start=performance.now();
      paint();
    },
    pause(value) {paused=value;if(value) {animation=null;paint();}},
    dispose() {
      cancelAnimationFrame(frame);observer.disconnect();canvas.onclick=canvas.onkeydown=null;
      canvas.onpointerdown=canvas.onpointermove=canvas.onlostpointercapture=null;
    }
  };
}
