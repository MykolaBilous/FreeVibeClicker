import {fit} from '../../shared/canvas-session.js';
import {drawFrame,sprites,skillKey} from './sprites.js';
import {landscape} from './landscape.js';
import {effectsPainter} from './effects.js';
import {terrain as terrainFor} from './terrain.js';
import {flightRadius,isRanged} from './horde.js';
import {maxRank,meteorRange,passives,recipes,weapons} from './powers.js';
import {blades,blazeTime,bossPhase,bossTime,dashTime,edge,experience,hitGlowTime,nearest,relicIds,scenery} from './model.js';
import {language} from '../../shared/locale.js';

const sizes={slug:44,spider:51,archer:63,boar:72,bone:54,bat:44,wolf:57,witch:59,iron:68,boss:128,
  sprig:48,idol:62,wisp:44,imp:51,toad:54,shade:52,scarab:42,crab:60};
const foeIndex={bat:0,wolf:1,witch:2,iron:3,boss:4};
const nightArt={slug:'night0',spider:'night1',archer:'night2',boar:'night3',
  queen:'night4',lich:'night5',roots:'night6',axe:'night7',
  sprig:'bestiary0',idol:'bestiary1',wisp:'bestiary2',imp:'bestiary3',toad:'bestiary4',shade:'bestiary5',
  scarab:'bestiary6',crab:'bestiary7',king:'bestiary8',scorpion:'bestiary9',kraken:'bestiary10'};
const tau=Math.PI*2,light='#ffe5a5',mint='#63ffca',amber='#ffb744',red='#ff4c58';
const aura={hunter:'gold',dancer:'green',monk:'gold',storm:'violet',smith:'red',queen:'ice'};
const motes={wood:'gold',ruins:'gold',frost:'ice',forge:'red',fen:'green',crypt:'violet',dunes:'gold',reef:'ice'};
const wrap=(x,n)=>x-n*Math.floor(x/n);
export function painter(canvas,redraw,reduced){
  const {cache,fusionIcon,dispose}=sprites(redraw);
  const effects=effectsPainter(drawImage,frame,text,reduced);
  function frame(key,row,col,x,y,width,height=width){
    drawFrame(ctx,cache,key,row,col,x,y,width,height);
  }
  const loop=(tick,period=5)=>reduced.matches?0:Math.floor(tick/period)&3;
  const fusedSlots=new Map();
  let fusionCount=0;
  let ctx,w,h,baseUnit,unit,viewRank,cx,cy,left,top,right,bottom,vignette,visitTrees,drawGround;
  const visible=(x,y,r)=>x+r>=left && x-r<=right && y+r>=top && y-r<=bottom;
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight;
    if(!w || !h) return;
    ctx=fit(canvas,w,h).ctx;
    // Show 20% more terrain on each axis. Only the world transform changes.
    baseUnit=Math.max(Math.min(w,h)/504,Math.max(w,h)/1392);
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin=ctx.lineCap='round';
    vignette=ctx.createRadialGradient(w/2,h/2,Math.min(w,h)*.18,w/2,h/2,Math.hypot(w,h)*.56);
    vignette.addColorStop(0,'#02091d00');
    vignette.addColorStop(1,'#0206199c');
  }
  function reset(s){
    cx=s.x;cy=s.y;
    viewRank=s.skills.sniper;
    fusedSlots.clear();
    fusionCount=0;
    drawGround=landscape(s,cache);
    visitTrees=s.map==='open'?scenery(s.seed,s.items):null;
    resize();
  }
  function follow(s){
    const speed=s.dashTicks ? .23 : .11;
    cx+=(s.x-cx)*speed;cy+=(s.y-cy)*speed;
    // Ease into new ranks on simulation ticks. Pauses and draws never
    // advance the camera, and loading a save starts at its final zoom.
    const delta=s.skills.sniper-viewRank;
    viewRank+=reduced.matches || Math.abs(delta)<.005 ? delta : delta*.18;
  }
  function drawImage(key,x,y,width,height=width){
    const img=cache[key];
    if(img) ctx.drawImage(img,x-width/2,y-height/2,width,height);
  }
  function disk(x,y,r,fill,stroke,width=1){
    ctx.beginPath();ctx.arc(x,y,r,0,tau);
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
  }
  function line(x,y,tx,ty,color,width){
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(tx,ty);
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  function text(str,x,y,size,color,max=w??ctx.canvas.width){
    ctx.font='bold '+size+'px system-ui';
    ctx.lineWidth=3;ctx.strokeStyle='#090914';
    ctx.strokeText(str,x,y,max);ctx.fillStyle=color;ctx.fillText(str,x,y,max);
  }
  function meter(x,y,width,height,progress,fill){
    ctx.fillStyle='#040a17ec';ctx.fillRect(x,y,width,height);
    ctx.fillStyle=fill;ctx.fillRect(x+1,y+1,(width-2)*progress,height-2);
  }
  function tree(t){
    if(!visible(t.x,t.y,t.size*.7)) return;
    drawImage('shadow',t.x,t.y+t.size*.24,t.size*1.4,t.size*.45);
    drawImage(t.flip?'foe7L':'foe7',t.x,t.y,t.size);
  }
  function terrain(){
    drawGround(ctx,left,top,right,bottom);
    // Preserve the original passable tree scenery on legacy saves.
    visitTrees?.(left-104,top-104,right+104,bottom+104,tree);
    if(left< -edge || right>edge || top< -edge || bottom>edge){
      ctx.beginPath();ctx.rect(left,top,right-left,bottom-top);
      ctx.rect(-edge,-edge,2*edge,2*edge);ctx.fillStyle='#090c1bb8';ctx.fill('evenodd');
      ctx.strokeStyle='#db834c';ctx.lineWidth=2;ctx.strokeRect(-edge,-edge,edge*2,edge*2);
    }
  }
  function weather(s){
    if(reduced.matches) return;
    const dunes=s.map==='dunes',reef=s.map==='reef',snow=s.map==='frost',fire=s.map==='forge',marsh=s.map==='fen';
    const key=motes[s.map]??'green';
    const spanX=right-left+32,spanY=bottom-top+32;
    const tick=s.tick;
    // Wrap a small field around the camera, behind the actors. No emitter
    // state or extra requestAnimationFrame is needed while the game is still.
    for(let i=0;i<(snow?40:24);i++){
      const drift=i*2.4+tick*.018;
      const dx=dunes?tick*(i%3+1)*.78:snow?tick*.33:Math.sin(drift)*13;
      const dy=tick*(.4+i%7*.12)*(snow?1:fire||reef?-1:-.28);
      const x=left-16+wrap(i*149+dx-left*.8,spanX);
      const y=top-16+wrap(i*261+dy-top*.8,spanY);
      const scale=1+Math.cos(drift*1.4);
      if(dunes){
        line(x,y,x+scale*8,y-1,'#ffdd975c',1.3);
      }else if(reef){
        disk(x,y,scale*2.4,null,'#78f8ff99');
        if(scale>1.3) disk(x-1,y-1,.9,'#d8fcff');
      }else if(snow){
        ctx.fillStyle='#e2fbffab';ctx.fillRect(x,y,1+scale,1+scale);
      }else{
        drawImage(key,x,y,scale*11);
        if(marsh) disk(x,y,scale*2,null,'#b6fff6a6');
        else if(scale>1.2) frame('impacts',0,0,x,y,scale*2,scale*(fire?6:3));
      }
    }
  }
  function shimmer(s,x,y,key){
    if(reduced.matches) return;
    for(let i=0;i<3;i++){
      const beat=s.tick*.014+i/3;
      const p=beat-Math.floor(beat);
      const u=x+Math.sin(i*2.2+p*3)*21,v=y+16-p*69;
      const size=Math.sin(p*Math.PI);
      drawImage(key,u,v,size*26);
      frame('impacts',0,0,u,v,size*11,size*15);
    }
  }
  function pickups(s,guide){
    for(const item of s.items){
      if(!visible(item.x,item.y,63)) continue;
      const chest=item.kind==='chest',x=item.x,y=item.y;
      const pulse=guide ? 1 : reduced.matches ? .5 : .5+.5*Math.sin(s.tick*.065);
      shimmer(s,x,y,item.kind==='shrine'?'green':'gold');
      if(item.kind==='ember'){
        drawImage('gold',x,y,115+pulse*23);
        disk(x,y,31,'#5814057e','#32170a',4);
        ctx.beginPath();ctx.arc(x,y,31,-tau/4,-tau/4+tau*(item.until-s.tick)/480);
        ctx.strokeStyle='#ffd979';ctx.lineWidth=3;ctx.stroke();
        effects.flame(x,y+12-5*pulse,55,s.tick);
        continue;
      }
      disk(x,y,32,chest?'#e783252a':'#4bffd42a',chest?'#fac25f88':'#60fcd488',1.5);
      drawImage(chest?'gold':'green',x,y,90+pulse*32);
      drawImage(chest?'foe5':'foe6',x,y-4-3*pulse,chest?57:67);
      disk(x,y-40-3*pulse,4,chest?amber:mint,'#161931',1.3);
    }
    for(const g of s.gems){
      if(!visible(g.x,g.y,14)) continue;
      const rich=g.value>=6,rare=g.value>1;
      const r=rich?22:rare?17:12;
      const twinkle=!reduced.matches && (s.tick+Math.floor(Math.abs(g.x+g.y)))%81;
      drawImage(rich?'gold':rare?'violet':'ice',g.x,g.y,r*2.4);
      frame('weapons',2,rich?2:rare?1:0,g.x,g.y,r*1.55);
      if(twinkle>0 && twinkle<14) frame('impacts',0,0,g.x-r*.2,g.y-r*.18,r*Math.sin(twinkle*tau/28));
    }
  }
  function flight(bat,tick){
    const speed=Math.hypot(bat.dx,bat.dy);
    if(!speed) return;
    const u=bat.dx/speed,v=bat.dy/speed,r=flightRadius;
    // Project the viewport onto the flight path. An offscreen bat must
    // still warn the player, but the path behind a passing bat is safe.
    const x=cx-bat.x,y=cy-bat.y,center=x*u+y*v;
    const half=(w*Math.abs(u)+h*Math.abs(v))/(2*unit);
    const start=Math.max(0,center-half-44),end=Math.min(bat.life*speed,center+half+44);
    if(start<end && Math.abs(y*u-x*v)<(h*Math.abs(u)+w*Math.abs(v))/(2*unit)+r){
      const charge=bat.delay>0?1-bat.delay/bat.windup:1;
      ctx.save();
      ctx.transform(u,v,-v,u,bat.x,bat.y);
      ctx.fillStyle='#530b3478';ctx.fillRect(start,-r,end-start,r*2);
      // The edges stay on the hit boundary. Fill inwards as launch nears.
      const band=r*charge;
      ctx.fillStyle='#ff214a52';
      ctx.fillRect(start,-r,end-start,band);ctx.fillRect(start,r-band,end-start,band);
      ctx.fillStyle='#ff7788d9';
      ctx.fillRect(start,-r,end-start,2);ctx.fillRect(start,r-2,end-start,2);
      // Anchor marks to the destination so they never race with the bat.
      const offset=bat.life*speed+(reduced.matches?0:tick*2);
      const first=Math.max(56,start);
      ctx.beginPath();
      for(let i=first+wrap(offset-first,112);i<end-6;i+=112){
        frame('trails',0,loop(tick),i-29,0,86,31);
        ctx.moveTo(i-20,-13);ctx.quadraticCurveTo(i-4,-9,i+6,0);
        ctx.quadraticCurveTo(i-4,9,i-20,13);ctx.lineTo(i-9,0);ctx.closePath();
      }
      ctx.fillStyle='#ffdecfdf';ctx.fill();
      ctx.restore();
    }
    if(bat.delay>0 || !visible(bat.x,bat.y,116)) return;
    ctx.save();ctx.translate(bat.x,bat.y);
    if(!reduced.matches){
      ctx.save();ctx.transform(u,v,-v,u,0,0);
      frame('trails',0,loop(tick,3),-51,0,142,65);
      frame('currents',3,loop(tick),9,0,66);
      ctx.restore();
      ctx.rotate(Math.sign(u)*v*.4);
    }
    drawImage('red',0,0,84);
    drawImage(u<0?'foe0L':'foe0',0,0,58,reduced.matches?52:49+9*Math.cos(tick*.4));
    ctx.restore();
  }
  function warnings(s){
    for(const e of s.enemies){
      if(e.rush<=22 || !visible(e.x,e.y,225)) continue;
      const boss=e.kind==='boss' || e.kind==='boar' || e.kind==='toad';
      const x=e.x+e.dx*22,y=e.y+e.dy*22;
      const progress=1-(e.rush-22)/(boss?43:27);
      line(e.x,e.y,x,y,'#fb133e5f',boss?76:40);
      line(e.x,e.y,x,y,'#ff6b77',2);
      line(e.x,e.y,e.x+e.dx*22*progress,e.y+e.dy*22*progress,'#ffcf9b',3);
      for(const sign of [-1,1]) line(x,y,x-e.dx*2+sign*e.dy,y-e.dy*2-sign*e.dx,'#ffd8af',2.4);
    }
    for(const h of s.hazards){
      if(h.kind==='flight'){flight(h,s.tick);continue;}
      if(h.delay>0 && visible(h.x,h.y,110)){
        const length=46-h.delay*.5;
        line(h.x,h.y,h.x+h.dx*length,h.y+h.dy*length,'#ff425e94',3);
        frame('impacts',3,0,h.x+h.dx*length,h.y+h.dy*length,20);
      }
      if(h.kind!=='mark' || !visible(h.x,h.y,h.r)) continue;
      const p=1-h.life/(h.duration??61);
      disk(h.x,h.y,h.r,'#f31c4247','#ff5566',2.2);
      disk(h.x,h.y,h.r*p,'#ff664a64','#ffc29d',1.4);
      // Keep the exact damage boundary and the countdown above the spells.
      frame('impacts',3,2,h.x,h.y,h.r*(1.25+.88*p));
      for(const sign of [-1,1]) line(h.x-10,h.y+10*sign,h.x+10,h.y-10*sign,'#ffd0bd',3);
    }
  }
  function enemies(s){
    for(const e of s.enemies){
      const {x,y,kind}=e,size=e.elite?87:sizes[kind];
      if(!visible(x,y,size*.68)) continue;
      const rooted=e.rooted>s.tick;
      const cycle=reduced.matches || rooted?0:s.tick*.8+e.id*7;
      const t=Math.sin(cycle*(kind==='boss'?.072:kind==='spider'?.36:.18));
      const windup=e.rush>22;
      const lift=windup?-4:kind==='bat'?9-t*5:kind==='bone'?0:
        isRanged(kind)?5+4*t:kind==='toad'?Math.max(0,t)*9:kind==='wolf'||kind==='spider'?Math.abs(t)*4:t*2;
      const squeeze=kind==='bat'?.82+.18*Math.cos(cycle*.4):
        windup?.91:kind==='slug'?1+t*.1:1+t*.023;
      const height=size*squeeze,dy=-lift+(size-height)*.32;
      const index=kind==='bone' ? 'actor'+(4+Math.floor(cycle/7)%4) :
        nightArt[e.form??kind] ?? 'foe'+foeIndex[kind];
      drawImage('shadow',x,y+size*.35,size*1.22-lift,size*.42);
      if(e.loot){
        drawImage(e.loot==='chest'?'gold':'green',x,y,size*1.68);
        ctx.beginPath();ctx.ellipse(x,y+size*.29,size*.5,9,0,0,tau);
        ctx.strokeStyle=e.loot==='chest'?amber:mint;ctx.lineWidth=2.2;ctx.stroke();
      }else if(e.elite){
        drawImage('gold',x,y,size*1.58);
        ctx.beginPath();ctx.ellipse(x,y+21,37,12,0,0,tau);
        ctx.strokeStyle='#ffae43';ctx.lineWidth=2;ctx.stroke();
        effects.flame(x-26,y+24+t*3,27,s.tick);
        effects.flame(x+26,y+24-t*3,27,s.tick+10);
      }else if(kind==='boss'){
        drawImage('red',x,y,size*(1.55+.12*t));
        if(e.ward>0){
          frame('bloom',3,1,x,y,159);
          frame('states',0,loop(s.tick,7),x,y,154);
        }
      }else if(s.frost>0 || e.chilled>s.tick) drawImage('ice',x,y,size*1.3);
      if(e.rush>0 && e.rush<=22 && !reduced.matches){
        ctx.globalAlpha=.28;
        drawImage(index+(e.face<0?'L':''),x-e.dx*4,y+dy-e.dy*4,size,height);
        ctx.globalAlpha=1;
        ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(e.dy,e.dx));
        frame('currents',3,Math.floor((22-e.rush)/6),size*.2,0,size*1.4);
        ctx.restore();
      }
      drawImage(index+(e.face<0?'L':''),x,y+dy,kind==='slug'?size*(1-t*.06):size,height);
      if(!e.rush && e.cast>0 && e.cast<23 && (isRanged(kind)||kind==='boss')){
        const ready=1-e.cast/23;
        const tx=x+e.face*size*.28,ty=y+dy-size*.1;
        drawImage('red',tx,ty,ready*size*1.2);frame('impacts',0,0,tx,ty,ready*size*.43);
      }
      if(rooted) frame('states',1,reduced.matches?2:e.rooted-s.tick<8?3:1+loop(s.tick+e.id,14)%2,x,y+size*.23,size*1.16);
      if(e.burning>s.tick) effects.flame(x-size*.24,y+size*.34,Math.min(45,size*.68),s.tick+e.id);
      if(e.exposed>s.tick) frame('bloom',3,0,x,y,size*1.18);
      if(e.venom>=s.tick) frame('states',2,loop(s.tick+e.id,8),x+size*.27,y+size*.14,size*.51);
      if(e.hit){
        ctx.globalAlpha=e.hit/hitGlowTime;
        drawImage('gold',x,y,size);
        ctx.globalAlpha=1;
      }
      if(e.elite){
        meter(x-25,y-42,50,6,e.hp/e.max,amber);
        ctx.beginPath();ctx.moveTo(x-9,y-45);ctx.lineTo(x-13,y-58);ctx.lineTo(x-5,y-53);
        ctx.lineTo(x,y-62);ctx.lineTo(x+5,y-53);ctx.lineTo(x+13,y-58);ctx.lineTo(x+9,y-45);
        ctx.closePath();ctx.strokeStyle='#40140a';ctx.lineWidth=3;ctx.stroke();
        ctx.fillStyle='#ffdf6f';ctx.fill();disk(x,y-50,2.6,'#dc3524');
      }else if(e.hp<e.max && kind!=='boss') meter(x-15,y-size*.52,30,4,e.hp/e.max,'#ef5663');
    }
  }
  // Paint the guaranteed reward over the crowd so it cannot be obscured.
  function carriers(s){
    for(const e of s.enemies){
      if(!e.loot || !visible(e.x,e.y,72)) continue;
      const y=e.y-sizes[e.kind]*.52-17,chest=e.loot==='chest';
      disk(e.x,y,15,'#0c0a1f',chest?amber:mint,2.5);
      drawImage(chest?'foe5':'foe6',e.x,y,27);
    }
  }
  function hero(s,ending){
    const {x,y}=s;
    const sprite=s.hero==='hunter'?'actor':s.hero;
    const f=s.running && !reduced.matches ? Math.floor(s.tick/7)%4 : 1;
    const idle=s.running||reduced.matches?0:Math.sin(s.tick*.065);
    const glow=aura[s.hero];
    if(s.dashTicks){
      const d=(dashTime-s.dashTicks)*9;
      if(!reduced.matches){
        for(let i=3;i>0;i--){
          ctx.globalAlpha=.54-.13*i;
          drawImage(sprite+((f+i)%4)+(s.face<0?'L':''),x-s.dirX*d*i/3,y-8-s.dirY*d*i/3,79);
        }
        ctx.globalAlpha=1;
        ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(s.dirY,s.dirX));
        const length=d+56;
        frame('trails',3,loop(s.tick,2),-.37*length,0,length,103);
        ctx.restore();
      }
      ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(s.dirY,s.dirX));
      frame('currents',2,loop(s.tick,3),18,0,81);
      ctx.restore();
    }
    if(s.blaze){
      drawImage('gold',x,y,120);
      for(let i=0;i<3;i++){
        const a=tau*i/3+(reduced.matches?0:s.tick*.076);
        effects.flame(x+33*Math.cos(a),y+28*Math.sin(a)+6,24,s.tick+7*i);
      }
    }
    drawImage(glow,x,y+3,104+idle*8);
    drawImage('shadow',x,y+21,76,30);
    ctx.beginPath();ctx.ellipse(x,y+19,23,8,0,0,tau);
    ctx.strokeStyle='#67ffaac4';ctx.lineWidth=1.7;ctx.stroke();
    if(s.shield) frame('states',0,loop(s.tick,7),x,y,89);
    if(s.aegis>s.tick) frame('bloom',3,1,x,y,104);
    if(!reduced.matches && (s.shield || s.aegis>s.tick)){
      const r=s.aegis>s.tick?40:35;
      const a=s.tick*.042;
      frame('impacts',0,0,x+Math.cos(a)*r,y+Math.sin(a)*r,17);
    }
    if(s.guard && !reduced.matches && s.tick%9<4) ctx.globalAlpha=.55;
    drawImage(sprite+f+(s.face<0?'L':''),x,y-8-idle*.7,81,81+idle*1.4);
    ctx.globalAlpha=1;
    if(s.hero==='hunter') drawImage('gold',x+s.face*32,y-21,27);
    if(!reduced.matches && !s.dashTicks){
      for(let i=0;i<3;i++){
        const beat=s.tick/43+i/3,t=beat-Math.floor(beat);
        const dx=(i%2?-1:1)*(25+6*Math.sin(t*6+i));
        const u=x+dx-(s.running?s.dirX*t*30:0);
        const v=y+21-t*(s.running?20:56)-(s.running?s.dirY*t*30:0);
        drawImage(glow,u,v,Math.sin(t*Math.PI)*19);
        frame('impacts',0,0,u,v,Math.sin(t*Math.PI)*6);
      }
    }
    if(ending) drawImage(s.won?'gold':'red',x,y,80+ending*410);
  }
  function projectiles(s){
    blades(s,(x,y,a)=>{
      if(!visible(x,y,42)) return;
      ctx.save();ctx.translate(x,y);ctx.rotate(a);
      const reverse=(x-s.x)**2+(y-s.y)**2>90**2;
      if(reverse) ctx.scale(1,-1);
      drawImage('green',0,0,47);
      frame('weapons',3,loop(s.tick),-7,0,57);
      ctx.restore();
    });
    for(const b of s.bolts){
      if(!visible(b.x,b.y,74)) continue;
      ctx.save();ctx.translate(b.x,b.y);ctx.rotate(Math.atan2(b.dy,b.dx));
      const length=b.fire?83:64;
      drawImage('gold',0,0,b.fire?42:30);
      frame('missiles',b.fire?1:0,loop(s.tick,3),-length*.3,0,length);
      ctx.restore();
    }
    for(const h of s.hazards) if(h.kind==='orb' && !(h.delay>0) && visible(h.x,h.y,56)){
      ctx.save();ctx.translate(h.x,h.y);ctx.rotate(Math.atan2(h.dy,h.dx));
      drawImage('red',0,0,49);
      frame('missiles',2,loop(s.tick,4),-15,0,62);
      ctx.restore();
    }
  }
  function pointer(s,target,guide){
    const color=target.kind==='chest'?amber:target.kind==='shrine'?mint:target.kind==='ember'?'#ff7835':red;
    // During play show the bearing. A paused hint follows the walkable
    // route until it reaches its target or exits the visible play area.
    const path=guide?terrainFor(s).route(s,target):null;
    let px=w/2+(s.x-cx)*unit,py=h/2+(s.y-cy)*unit,x,y;
    for(let i=0;;i++){
      const point=path?path[i]:target;
      x=w/2+(point.x-cx)*unit-px;
      y=h/2+(point.y-cy)*unit-py;
      const limit=Math.max(1,Math.abs(x)/Math.max(1,(x>0?w-px:px)-23),
        Math.abs(y)/Math.max(1,(y>0?h-py:py)-83));
      const tx=px+x/limit,ty=py+y/limit;
      if(guide){
        line(px,py,tx,ty,'#070918ac',5);
        line(px,py,tx,ty,color+'da',3);
      }
      px=tx;py=ty;
      if(limit>1) break;
      if(!path || i===path.length-1) return;
      disk(px,py,3.5,color,'#100e1d',1);
    }
    if(target.kind==='chest') drawImage('foe5',px,py-17,24);
    if(target.kind==='ember') effects.flame(px,py-5,27,s.tick);
    ctx.save();ctx.translate(px,py);ctx.rotate(Math.atan2(y,x));
    ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(-7,-7);ctx.lineTo(-4,0);ctx.lineTo(-7,7);ctx.closePath();
    ctx.lineWidth=3;ctx.strokeStyle='#10182c';ctx.stroke();
    ctx.fillStyle=color;ctx.fill();ctx.restore();
  }
  function skillSlot(s,id,fused,x,y,side,color){
    if(fused){
      drawImage(fusionIcon(fused,recipes.get(fused)),x,y,side);
      if(!reduced.matches) frame('impacts',0,0,x+side*.4,y-side*.4,10+6*Math.sin(s.tick*.1));
      return;
    }
    const rank=s.skills[id],step=(side-1)/maxRank;
    const left=x-side/2,top=y-side/2;
    ctx.fillStyle=rank===maxRank?color:'#547370';ctx.fillRect(left,top,side,side);
    ctx.fillStyle='#121c29';ctx.fillRect(left+1,top+1,side-2,side-2);
    drawImage(skillKey(id),x,y-1.5,side-4);
    // Keep all five segments inside the frame even in a full inventory.
    for(let i=0;i<maxRank;i++){
      ctx.fillStyle=i<rank?color:'#3e5161';
      ctx.fillRect(left+1+i*step,top+side-4,step-1,3);
    }
  }
  function hud(s,guide,message,stick){
    const center=w/2,width=Math.min(240,w-191),x=center-width/2;
    const boss=s.enemies.find(e=>e.kind==='boss');
    if(boss) pointer(s,boss,guide);
    else for(const kind of ['chest','shrine','ember']){
      let near,distance=Infinity;
      for(const item of s.items){
        if(item.kind!==kind) continue;
        const d=(s.x-item.x)**2+(s.y-item.y)**2;
        if(d<distance){distance=d;near=item;}
      }
      if(near) pointer(s,near,guide);
    }
    ctx.fillStyle='#070d1be3';ctx.fillRect(x-4,7,width+8,56);
    const t=s.endless ? Math.floor(s.tick/60) : Math.max(0,Math.ceil((bossTime(s)-s.tick)/60));
    const time=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
    text(time,center,19,15,light,width-84);
    text((language==='uk'?'Р. ':'Lv ')+s.level,x+18,19,12,mint,38);
    drawImage('skill9',x+width-34,19,15);
    text(s.kills,x+width-14,19,12,'#e4d7b7',26);
    meter(x,31,width,17,s.hp/s.maxHp,'#b63043');
    text(s.hp+' / '+s.maxHp,center,39,12,'#ffede9');
    meter(x,51,width,7,Math.min(1,s.xp/experience(s.level)),'#35c5ff');
    if(s.blaze){
      if(width>160) effects.flame(center+24,25,21,s.tick);
      meter(x,58,width,5,s.blaze/blazeTime,amber);
    }
    if(boss){
      meter(x,68,width,16,boss.hp/boss.max,boss.ward>0?'#7443a7':'#b52549');
      for(const ratio of [1/3,2/3]) line(x+width*ratio,69,x+width*ratio,83,'#ffd398',1.4);
      text(['','I','II','III'][bossPhase(boss)]+' · '+boss.hp+' / '+boss.max,center,76,12,'#fff2ca',width-3);
    }
    // Show the combined icon in the first ingredient's slot. A weapon
    // paired with an item keeps the weapon slot and frees the item slot.
    while(fusionCount<s.fusions.length){
      const {id}=s.fusions[fusionCount++];
      const [first,second]=recipes.get(id);
      fusedSlots.set(first,id);
      fusedSlots.set(second,null);
    }
    let held=0;
    for(const id of weapons) if(s.skills[id] && fusedSlots.get(id)!==null) held++;
    const room=w-(s.endless?58:136);
    const rows=held*18>room?2:1;
    const cols=Math.max(1,Math.ceil(held/rows));
    const slot=Math.min(rows===1?34:24,room/cols);
    const supportY=rows===1?h-64:h-30-2*slot;
    const small=Math.min(24,(w-88)/(passives.length+s.relics.length));
    let num=0;
    for(const id of weapons){
      const fused=fusedSlots.get(id);
      if(!s.skills[id] || fused===null) continue;
      const x=49+(num%cols+.5)*slot,y=h-30-Math.floor(num/cols)*slot,side=slot-3;
      num++;
      skillSlot(s,id,fused,x,y,side,amber);
    }
    num=0;
    for(const id of passives){
      const fused=fusedSlots.get(id);
      if(!s.skills[id] || fused===null) continue;
      const x=8+(num+.5)*small,y=supportY;
      num++;
      skillSlot(s,id,fused,x,y,small-3,mint);
    }
    for(const [i,id] of s.relics.entries()){
      const x=11+(passives.length+i+.5)*small,y=supportY,r=small*.46;
      ctx.fillStyle='#ffdc8e';ctx.fillRect(x-r,y-r,2*r,2*r);
      drawImage('relic'+relicIds.indexOf(id),x,y,r*2-2);
      if(id==='heart' && s.stats.revived) line(x-r,y+r,x+r,y-r,red,3);
    }
    if(message){
      const lower=h<420?h-94:h-148;
      const y=!s.moves ? h>=500?103:h-76 : stick && Math.abs(stick.y-lower)<80 ? 107 : lower;
      const split=message.indexOf('\n'),height=split>0?50:36;
      const title=split>0?message.slice(0,split):message;
      const subtitle=split>0?message.slice(split+1):'';
      ctx.font='bold 14px system-ui';
      const length=Math.min(w-(h<420 || split>0 && h<500?158:18),
        Math.max(ctx.measureText(title).width,subtitle?ctx.measureText(subtitle).width:0)+34);
      ctx.fillStyle='#081322eb';ctx.fillRect(center-length/2,y-height/2,length,height);
      ctx.fillStyle='#d9ae69';ctx.fillRect(center-length/2,y-height/2,2,height);ctx.fillRect(center+length/2-2,y-height/2,2,height);
      text(title,center,subtitle?y-10:y,14,light,length-12);
      if(subtitle) text(subtitle,center,y+10,13,mint,length-12);
    }
  }
  function draw(s,events,stick,guide,message,ending){
    if(!ctx || !w || !h) return;
    unit=baseUnit/(1+.05*(reduced.matches?s.skills.sniper:viewRank));
    left=cx-w/(2*unit);top=cy-h/(2*unit);right=cx+w/(2*unit);bottom=cy+h/(2*unit);
    ctx.save();
    ctx.scale(unit,unit);ctx.translate(-left,-top);
    terrain();
    weather(s);
    effects.ground(ctx,s,visible);
    pickups(s,guide);
    effects.spells(ctx,events,ending,visible,enemies,s);
    // Lead into the impact during the final ticks of the existing cooldown.
    // No queued shot, extra damage or advancing the clock while paused.
    if(s.skills.meteor && s.meteor>0 && s.meteor<=12 && !reduced.matches){
      const target=nearest(s,s,meteorRange);
      if(target && visible(target.x,target.y,220)) effects.descent(ctx,target,s.meteor/12);
    }
    warnings(s);
    projectiles(s);
    hero(s,ending);
    effects.labels(ctx,events,ending,visible,unit);
    carriers(s);
    ctx.restore();
    ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
    if(s.guard>35 && !reduced.matches){ctx.fillStyle='#fc354421';ctx.fillRect(0,0,w,h);}
    hud(s,guide,message,stick);
    if(stick){
      const {x,y,dx,dy,r}=stick;
      disk(x,y,r,'#09152db3','#ffda95c4',2);
      disk(x,y,r*.64,null,'#b4f9db77',1.3);
      disk(x+r*dx,y+r*dy,r*.42,'#efc17ad9','#fff2cb',2);
    }
  }
  return {reset,resize,follow,draw,dispose};
}
