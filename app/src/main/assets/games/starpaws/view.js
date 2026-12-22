import {seededRandom} from '../../random.js';
import {makeSprites} from './art.js';
import {width,step,tick,bottom,target,pads,spinTime,waveFront,waveSlope,waveTime} from './model.js';
import {sectorIndex,sectors} from './sectors.js';

const unit=t=>Math.max(0,Math.min(1,t));
const ease=t=>1-(1-unit(t))**3;

// Composite a static sky once per sector, behind the moving star dust.
function makeSky(seed,sprites,{light,dawn,id},landmark) {
  const sky=document.createElement('canvas');
  sky.width=720;
  sky.height=1440;
  const c=sky.getContext('2d');
  const random=seededRandom(seed);
  c.scale(2,2);
  const glow=c.createRadialGradient(255,450,2,255,450,250);
  glow.addColorStop(0,light+'52');
  glow.addColorStop(1,dawn+'00');
  c.fillStyle=glow;
  c.fillRect(0,0,360,720);
  for(let i=0;i<110;i++){
    const r=2+random(8);
    c.globalAlpha=.15+random(55)*.01;
    c.drawImage(sprites.spark,random(360),random(720),r,r);
  }
  c.save();
  c.globalAlpha=.52;
  c.translate(random(2) ? 288 : 72,425);
  c.rotate(-.36);
  if(id==='sun') c.drawImage(sprites.halo,-170,-170,340,340);
  if(id==='rock'){
    for(let i=0;i<24;i++){
      const size=8+random(21);
      c.drawImage(landmark,random(520)-260,random(44)-22,size,size);
    }
  }
  c.drawImage(landmark,-67,-67,134,134);
  c.restore();
  c.globalAlpha=.3;
  const clouds=c.createLinearGradient(0,625,0,720);
  clouds.addColorStop(0,light);
  clouds.addColorStop(1,light+'00');
  c.fillStyle=clouds;
  c.fill(new Path2D('M0 635Q36 624 69 663Q115 655 146 705Q221 680 255 664Q309 596 360 618V720H0'));
  c.fill(new Path2D('M0 667Q37 651 69 697L95 720H0M221 720Q250 673 316 685Q332 649 360 650V720'));
  return sky;
}

export function createView({get,canInteract,update,effect,pulse}){
  const canvas=get('starpaws-board');
  const c=canvas.getContext('2d');
  const sprites=makeSprites();
  const board=canvas.closest('.board');
  let sector,platforms;
  function scenery(next){
    sector=next;
    board.style.setProperty('--paws-night',sector.night);
    board.style.setProperty('--paws-dawn',sector.dawn);
    platforms=sprites.sector(sector);
    sky=makeSky(s.seed,sprites,sector,platforms.landmark);
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const dust=Array.from({length:27},(_,i)=>({x:(i*83)%width,y:(i*197)%720,r:i%3+2}));
  let s,sky,h,frame,last,accumulator=0,facing=1,midpoint,pointer,ending=0;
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
    c.drawImage(platforms[p.kind],x-p.w/2,y,p.w,25);
    if(p.boost){
      const pad=pads[p.boost];
      const t=unit((s.time-(p.pressed ?? -1))/.32);
      const stretch=reduced.matches ? 0 : -.72*Math.sin(2*Math.PI*t)*(1-t);
      const size=pad.height*(1+stretch);
      c.drawImage(sprites[p.boost],x-pad.width/2,y-size,pad.width,size);
    }
    if(p.item) c.drawImage(sprites[p.item],x-11,y-40,22,24);
  }
  function wall(w,x,y){
    const flash=1-unit((s.time-(w.pressed ?? -1))/.34);
    const half=9+(reduced.matches ? 0 : 4*flash);
    c.drawImage(sprites.wall,x-half,y-w.h/2,half*2,w.h);
    if(flash) c.drawImage(sprites.halo,x-42*flash,y-42*flash,84*flash,84*flash);
  }
  function wave(x,y,age){
    const distance=waveFront(age);
    if(!distance || y<0 || y-distance>h+8) return;
    const half=6+distance*waveSlope;
    c.save();
    c.translate(x,y);
    c.globalAlpha=unit((waveTime-age)/.19);
    c.fillStyle='#5efbff48';
    c.strokeStyle='#8dfff6';
    c.lineWidth=2;
    c.beginPath();
    c.moveTo(-half,-distance);
    c.lineTo(-6,0);
    c.lineTo(6,0);
    c.lineTo(half,-distance);
    c.stroke();
    c.fill();
    for(let i=0;i<3;i++){
      const r=waveFront(age-i*.065);
      if(r<=0) break;
      const dx=6+r*waveSlope;
      c.beginPath();
      c.moveTo(-dx,-r+dx*.12);
      c.quadraticCurveTo(0,-r-dx*.12,dx,-r+dx*.12);
      c.lineWidth=6-i*2;
      c.strokeStyle=i ? '#9affffb5' : '#fff6b6';
      c.stroke();
    }
    c.drawImage(sprites.halo,-37,-distance-37,74,74);
    c.drawImage(sprites.spark,-16,-distance-21,32,42);
    c.restore();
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
    const aiming=!!s.shot;
    const recoil=aiming && !reduced.matches ? Math.sin(Math.PI*unit(s.shot.age/.2))*4 : 0;
    const turn=s.spin ? 1-s.spin/spinTime : 0;
    c.save();
    c.translate(x,y-20+recoil);
    if(!reduced.matches && !aiming) c.rotate(s.vx*.00048+turn*Math.PI*2);
    c.scale(facing,1);
    c.drawImage(aiming ? sprites.aim : sprites.cat,-22,-22,44,43);
    if(aiming && s.shot.age<.17) c.drawImage(sprites.spark,-9,-31,18,20);
    c.restore();
    for(let i=0;i<s.charge;i++) c.drawImage(sprites.crystal,x-10+i*11,y-53,10,11);
  }
  function finishLine(y,p){
    if(!s.size || y<0 || y>h || p>=.34) return;
    // The ribbon splits where the cat actually crossed, including at the wrap seam.
    const split=ease(p/.34);
    c.save();
    c.globalAlpha=1-split;
    c.fillStyle='#ffdd78';
    for(let x=0;x<width;x+=16){
      const side=x<s.x ? -1 : 1;
      c.fillRect(x+side*split*98,y+split*32*Math.sin(x/width*Math.PI),11,3);
    }
    c.drawImage(sprites.spark,164,y-16,32,32);
    c.restore();
  }

  function sparks(x,y,p){
    if(p<=0 || p>=1) return;
    c.save();
    c.globalAlpha=1-p*p;
    for(let i=0;i<24;i++){
      const a=i*2.4, dist=(60+i%5*24)*ease(p);
      const size=(8+i%3*4)*(1-p*.55);
      const dx=x+Math.cos(a)*dist,dy=y+Math.sin(a)*dist-p*72+p*p*131;
      if(dx< -size || dy< -size || dx>width || dy>h) continue;
      c.drawImage(sprites.spark,dx-size/2,dy-size/2,size,size);
    }
    c.restore();
  }

  // The last jump is visual only. Never advance collisions, altitude or timers
  // after the winning tick. All positions are recomputed on rotation.
  function celebrate(p){
    const flight=unit(p/.56),land=unit((p-.56)/.44);
    const center=width/2,start=h-(s.y-bottom(s)),goal=h*.61;
    const turn=flight*flight*(3-2*flight);
    const x=s.x+(center-s.x)*turn;
    const bounce=Math.sin(Math.PI*unit(land*2));
    const y=start+(goal-start)*flight-4*112*flight*(1-flight)-bounce*16;
    const squash=Math.sin(Math.PI*unit(land*6))*.16;
    const scale=1+.84*ease(flight);
    const podium=ease((p-.25)/.3);
    c.save();
    c.globalAlpha=podium;
    c.translate(center,goal-42);
    c.rotate(p*1.2);
    c.drawImage(sprites.halo,-178,-178,356,356);
    c.restore();
    if(podium) c.drawImage(sprites.podium,center-75*podium,goal+26*(1-podium),150*podium,34);
    sparks(s.x,start,p/.5);
    sparks(center,goal-20,land);
    // Keep both halves visible until a jump at a wrapped edge clears the seam.
    for(let cx=x-width;cx<=x+width;cx+=width){
      if(cx< -50 || cx>width+50) continue;
      c.save();
      c.translate(cx,y);
      c.scale(scale*(1+squash),scale*(1-squash));
      c.translate(0,-20);
      c.rotate(facing*Math.PI*2*turn);
      c.scale(facing,1);
      c.drawImage(sprites.cat,-21,-20,42,41);
      if(land){
        const crown=ease(land/.52);
        c.globalAlpha=crown;
        c.drawImage(sprites.crown,-8,-34-26*(1-crown),21,20);
      }
      c.restore();
    }
  }
  function draw(){
    if(!s || !h) return;
    const next=sectors[sectorIndex(s)];
    if(next!==sector) scenery(next);
    const win=s.won ? ending : 0;
    const floor=bottom(s)+ease(win/.75)*105,focus=s.slow || s.flight ? target(s) : null;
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
    finishLine(h-(s.size*10-floor),win);
    c.globalAlpha=1-.78*ease(win/.62);
    for(const p of s.platforms){
      const y=h-(p.y-floor);
      if(p.wall){
        const w=p.wall,cy=h-(w.y-floor);
        if(cy>=-w.h/2 && cy<=h+w.h/2){
          wall(w,w.x,cy);
          if(w.x<13 || w.x>width-13) wall(w,w.x+(w.x<13 ? width : -width),cy);
        }
      }
      if(p.broken || y< -25 || y>h+48) continue;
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
      const p=particles[i],age=s.time-p.born+ending;
      if(age>.35){particles.splice(i,1);continue;}
      const r=10*(1-age/.35);
      c.drawImage(sprites.spark,p.x+age*p.vx,h-(p.y-floor+age*p.vy)+age*age*210,r,r);
    }
    c.globalAlpha=1;
    if(win) celebrate(win);
    else {
      const y=h-(s.y-floor);
      const margin=31;
      if(s.shot && !s.lost){
        const {x,y,age}=s.shot;
        const edge=waveFront(age)*waveSlope+10;
        wave(x,h-(y-floor),age);
        if(x<edge || x>width-edge) wave(x+(x<edge ? width : -width),h-(y-floor),age);
      }
      if(s.lost){
        c.translate(s.x,y+220*ending*ending-(s.lost==='drone' ? 98*ending : 0));
        c.rotate(facing*ending*2.8);
        c.translate(-s.x,-y);
        c.globalAlpha=1-ending**2;
      }
      cat(s.x,y);
      if(s.x<margin) cat(s.x+width,y);
      if(s.x>width-margin) cat(s.x-width,y);
    }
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
      sector=undefined;
      facing=1;
      ending=0;
      particles.length=accumulator=0;
      resize();
    },
    endFrame(progress){
      if(s.won && ending<.56 && progress>=.56) effect('flight');
      ending=progress;
      draw();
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
