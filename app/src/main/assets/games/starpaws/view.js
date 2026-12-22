import {seededRandom} from '../../random.js';
import {makeSprites} from './art.js';
import {width,step,tick,bottom,target} from './model.js';

// Paint the distant sky once, keeping the ringed planet behind the playfield.
function makeSky(seed,sprites,palette) {
  const sky=document.createElement('canvas');
  sky.width=720;
  sky.height=1440;
  const c=sky.getContext('2d');
  const random=seededRandom(seed);
  c.scale(2,2);
  const glow=c.createRadialGradient(255,450,2,255,450,250);
  glow.addColorStop(0,'#ae80ff70');
  glow.addColorStop(1,'#8e6ac200');
  c.fillStyle=glow;
  c.fillRect(0,0,360,720);
  for(let i=0;i<110;i++){
    const r=2+random(8);
    c.globalAlpha=.15+random(55)*.01;
    c.drawImage(sprites.spark,random(360),random(720),r,r);
  }
  c.save();
  c.globalAlpha=.52;
  c.translate(random(2) ? 298 : 62,407);
  c.rotate(-.36);
  const sphere=c.createLinearGradient(-42,-41,25,40);
  sphere.addColorStop(0,'#fff8d8');
  sphere.addColorStop(.45,palette[0]);
  sphere.addColorStop(1,palette[1]);
  c.fillStyle=sphere;
  c.beginPath();
  c.arc(0,0,45,0,Math.PI*2);
  c.fill();
  c.lineWidth=4;
  c.strokeStyle='#ffdebe';
  c.beginPath();
  c.ellipse(0,0,74,10,0,-.9,Math.PI+.9);
  c.stroke();
  c.restore();
  c.globalAlpha=.3;
  const clouds=c.createLinearGradient(0,625,0,720);
  clouds.addColorStop(0,'#fdc8ff');
  clouds.addColorStop(1,'#fdc8ff00');
  c.fillStyle=clouds;
  c.fill(new Path2D('M0 635Q36 624 69 663Q115 655 146 705Q221 680 255 664Q309 596 360 618V720H0'));
  c.fill(new Path2D('M0 667Q37 651 69 697L95 720H0M221 720Q250 673 316 685Q332 649 360 650V720'));
  return sky;
}

export function createView({get,canInteract,update,effect,pulse}){
  const canvas=get('starpaws-board');
  const c=canvas.getContext('2d');
  const sprites=makeSprites();
  const skies=[
    ['#ffa498','#a452ac','#39347f','#9254b8'],
    ['#81faea','#6269ca','#133b68','#1f8ca8'],
    ['#ffca74','#f26d6a','#442563','#b74b79'],
    ['#b6afff','#4975e9','#172960','#5554be'],
    ['#96ff92','#1c907b','#15345e','#497495']
  ];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const dust=Array.from({length:27},(_,i)=>({x:(i*83)%width,y:(i*197)%720,r:i%3+2}));
  let s,sky,h,frame,last,accumulator=0,facing=1,midpoint,pointer;
  const particles=[],held=new Map();
  function release(){
    held.clear();
    pointer=null;
  }
  function steer(event){
    if(event.pointerId===pointer) held.set(pointer,event.clientX<midpoint ? -1 : 1);
  }
  function bind(surface,dir) {
    surface.onpointerdown=e=>{
      if(!canInteract() || e.button!==0) return;
      surface.setPointerCapture(e.pointerId);
      if(dir) held.set(e.pointerId,dir);
      else {
        const rect=canvas.getBoundingClientRect();
        midpoint=rect.left+rect.width/2;
        pointer=e.pointerId;
        steer(e);
      }
    };
    if(!dir) surface.onpointermove=steer;
    surface.onpointerup=surface.onpointercancel=surface.onlostpointercapture=e=>{
      held.delete(e.pointerId);
      if(e.pointerId===pointer) pointer=null;
    };
  }
  bind(canvas,0);
  bind(get('paws-left'),-1);
  bind(get('paws-right'),1);
  get('paws-pulse').onclick=pulse;
  function key(e){
    if(!['ArrowLeft','ArrowRight','Space'].includes(e.code)) return;
    if(e.type==='keyup') return held.delete(e.code);
    if(!canInteract()) return;
    e.preventDefault();
    if(e.code==='Space'){
      if(!e.repeat) pulse();
    } else held.set(e.code,e.code==='ArrowLeft' ? -1 : 1);
  }
  window.addEventListener('keydown',key);
  window.addEventListener('keyup',key);
  window.addEventListener('blur',release);

  function resize(){
    if(!s || !canvas.clientWidth || !canvas.clientHeight) return;
    const scale=Math.min(devicePixelRatio,2);
    canvas.width=Math.round(canvas.clientWidth*scale);
    canvas.height=Math.round(canvas.clientHeight*scale);
    h=Math.min(720,Math.max(414,canvas.height*width/canvas.width));
    const unit=Math.min(canvas.width/width,canvas.height/h);
    c.setTransform(unit,0,0,unit,(canvas.width-width*unit)/2,(canvas.height-h*unit)/2);
    draw();
  }
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);

  function burst(name,p){
    effect(name);
    if(reduced.matches) return;
    const count=name==='bounce' ? 4 : 12;
    for(let i=0;i<count;i++){
      const angle=i*Math.PI*2/count;
      particles.push({x:p.x,y:p.y,vx:Math.cos(angle)*90,vy:Math.sin(angle)*70+36,born:s.time});
    }
  }
  function ring(x,y,r,color){
    c.strokeStyle=color;
    c.lineWidth=2.5;
    c.beginPath();
    c.arc(x,y,r,0,Math.PI*2);
    c.stroke();
  }
  function ledge(p,x,y,highlight) {
    if(highlight){
      c.fillStyle='#ffe26077';
      c.fillRect(x-p.w/2-4,y-5,p.w+8,26);
      c.drawImage(sprites.spark,x-11,y-24,22,22);
    }
    c.drawImage(sprites[p.kind],x-p.w/2,y,p.w,20);
    if(p.item) c.drawImage(sprites[p.item],x-11,y-40,22,24);
  }
  function cat(x,y){
    if(s.flight){
      c.fillStyle='#67ffef';
      c.beginPath();
      c.moveTo(x-14,y-7);
      c.lineTo(x,y+59);
      c.lineTo(x+14,y-7);
      c.fill();
    }
    if(s.shield || s.flight) ring(x,y-18,27,'#84f7ff');
    if(s.pulse>2) ring(x,y-17,125*(2.4-s.pulse)/.4,'#ffe87b');
    c.save();
    c.translate(x,y);
    c.rotate(reduced.matches ? 0 : s.vx*.00048);
    c.scale(facing,1);
    c.drawImage(sprites.cat,-21,-40,42,41);
    c.restore();
    for(let i=0;i<s.charge;i++) c.drawImage(sprites.crystal,x-10+i*11,y-53,10,11);
  }
  function draw(){
    if(!s || !h) return;
    const floor=bottom(s),focus=s.slow || s.flight ? target(s) : null;
    c.clearRect(-width,-h,3*width,3*h);
    c.save();
    c.beginPath();
    c.rect(0,0,width,h);
    c.clip();
    c.drawImage(sky,0,h-720,width,720);
    if(!reduced.matches){
      for(const d of dust) {
        const y=(d.y+(floor+55)*.34)%720;
        if(y<=h) c.drawImage(sprites.spark,d.x,y,d.r,d.r);
      }
    }
    const finish=h-(s.size*10-floor);
    if(s.size && finish>=0 && finish<=h){
      c.fillStyle='#ffdd78';
      for(let x=0;x<width;x+=16) c.fillRect(x,finish,11,3);
      c.drawImage(sprites.spark,164,finish-16,32,32);
    }
    for(const p of s.platforms){
      const y=h-(p.y-floor);
      if(p.broken || y< -24 || y>h+48) continue;
      ledge(p,p.x,y,p===focus);
      if(p.x<p.w/2) ledge(p,p.x+width,y,p===focus);
      if(p.x>width-p.w/2) ledge(p,p.x-width,y,p===focus);
      if(p.drone){
        const dx=p.drone.x;
        c.drawImage(sprites.drone,dx-18,y-44,36,36);
        if(dx<18 || dx>width-18) c.drawImage(sprites.drone,dx-18+(dx<18 ? width : -width),y-44,36,36);
      }
    }
    for(let i=particles.length-1;i>=0;i--){
      const p=particles[i],age=s.time-p.born;
      if(age>.35){particles.splice(i,1);continue;}
      const r=10*(1-age/.35);
      c.drawImage(sprites.spark,p.x+age*p.vx,h-(p.y-floor+age*p.vy)+age*age*210,r,r);
    }
    const y=h-(s.y-floor);
    const margin=s.pulse>2 ? 128 : 30;
    cat(s.x,y);
    if(s.x<margin) cat(s.x+width,y);
    if(s.x>width-margin) cat(s.x-width,y);
    c.restore();
  }

  function animate(now){
    frame=undefined;
    if(!canInteract()) return;
    accumulator+=Math.min((now-(last ?? now))/1000,.08);
    last=now;
    let direction=0;
    for(const d of held.values()) direction+=d;
    if(direction) facing=Math.sign(direction);
    while(accumulator>=step){
      tick(s,Math.sign(direction),burst);
      accumulator-=step;
    }
    draw();
    update(now);
    if(canInteract()) frame=requestAnimationFrame(animate);
  }
  function stop(){
    cancelAnimationFrame(frame);
    frame=last=undefined;
    release();
  }
  return {
    start(state){
      stop();
      s=state;
      const palette=skies[(s.level ? Math.floor((s.level-1)/10) : s.seed)%skies.length];
      const board=canvas.closest('.board');
      board.style.setProperty('--paws-night',palette[2]);
      board.style.setProperty('--paws-dawn',palette[3]);
      sky=makeSky(s.seed,sprites,palette);
      facing=1;
      particles.length=accumulator=0;
      resize();
    },
    sync(){
      if(!canInteract()) stop();
      else if(frame===undefined) frame=requestAnimationFrame(animate);
    },
    dispose(){
      stop();
      observer.disconnect();
      window.removeEventListener('keydown',key);
      window.removeEventListener('keyup',key);
      window.removeEventListener('blur',release);
    }
  };
}
