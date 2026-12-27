import {fit} from '../../shared/canvas-session.js';
import {sprites,skillKey} from './sprites.js';
import {landscape} from './landscape.js';
import {terrain as terrainFor} from './terrain.js';
import {recipes} from './powers.js';
import {blades,blazeTime,bossPhase,dashTime,edge,evolved,experience,relicIds,scenery,waveTime,weapons,skills} from './model.js';
import {language} from '../../shared/locale.js';

const sizes={slug:44,spider:51,archer:63,boar:72,bone:54,bat:44,wolf:57,witch:59,iron:68,boss:128};
const foeIndex={bat:0,wolf:1,witch:2,iron:3,boss:4};
const nightArt={slug:'night0',spider:'night1',archer:'night2',boar:'night3',
  queen:'night4',lich:'night5',roots:'night6',axe:'night7'};
const passives=skills.filter(id=>!weapons.includes(id));
const tau=Math.PI*2,light='#ffe5a5',mint='#63ffca',amber='#ffb744',red='#ff4c58';
export function painter(canvas,redraw,reduced){
  const {cache,fusionIcon,dispose}=sprites(redraw);
  const fusedSlots=new Map();
  let ctx,w,h,unit,cx,cy,left,top,right,bottom,vignette,visitTrees,drawGround;
  const visible=(x,y,r)=>x+r>=left && x-r<=right && y+r>=top && y-r<=bottom;
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight;
    if(!w || !h) return;
    ctx=fit(canvas,w,h).ctx;
    unit=Math.max(Math.min(w,h)/420,Math.max(w,h)/1160);
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin=ctx.lineCap='round';
    vignette=ctx.createRadialGradient(w/2,h/2,Math.min(w,h)*.18,w/2,h/2,Math.hypot(w,h)*.56);
    vignette.addColorStop(0,'#02091d00');
    vignette.addColorStop(1,'#0206199c');
  }
  function reset(s){
    cx=s.x;cy=s.y;
    fusedSlots.clear();
    drawGround=landscape(s,cache);
    visitTrees=s.map==='open'?scenery(s.seed,s.items):null;
    resize();
  }
  function follow(s){
    const speed=s.dashTicks ? .23 : .11;
    cx+=(s.x-cx)*speed;cy+=(s.y-cy)*speed;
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
  function text(str,x,y,size,color,max=w){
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
  function pickups(s,guide){
    for(const item of s.items){
      if(!visible(item.x,item.y,63)) continue;
      const chest=item.kind==='chest',x=item.x,y=item.y;
      const pulse=guide ? 1 : reduced.matches ? .5 : .5+.5*Math.sin(s.tick*.065);
      if(item.kind==='skill'){
        drawImage('violet',x,y,92+pulse*17);
        disk(x,y,26,'#251332e0','#dbadff',2);
        drawImage(skillKey(item.skill),x,y,34);
        disk(x+17,y+17,11,'#52237d','#ffdbff',1.5);
        text('+1',x+17,y+17,12,'#fffaff');
        continue;
      }
      if(item.kind==='ember'){
        drawImage('gold',x,y,115+pulse*23);
        disk(x,y,31,'#5814057e','#32170a',4);
        ctx.beginPath();ctx.arc(x,y,31,-tau/4,-tau/4+tau*(item.until-s.tick)/480);
        ctx.strokeStyle='#ffd979';ctx.lineWidth=3;ctx.stroke();
        drawImage('flame',x,y-5*pulse,35,46);
        continue;
      }
      disk(x,y,32,chest?'#e783252a':'#4bffd42a',chest?'#fac25f88':'#60fcd488',1.5);
      drawImage(chest?'gold':'green',x,y,90+pulse*32);
      drawImage(chest?'foe5':'foe6',x,y-5,chest?57:67);
      disk(x,y-40-3*pulse,4,chest?amber:mint,'#161931',1.3);
    }
    for(const g of s.gems){
      if(!visible(g.x,g.y,14)) continue;
      const rich=g.value>=6,rare=g.value>1;
      const r=rich?22:rare?17:12;
      drawImage(rich?'gold':rare?'violet':'ice',g.x,g.y,r*2.4);
      drawImage(rich?'rich':rare?'rare':'gem',g.x,g.y,r*.86,r);
    }
  }
  function warnings(s){
    for(const e of s.enemies){
      if(e.rush<=22 || !visible(e.x,e.y,225)) continue;
      const boss=e.kind==='boss' || e.kind==='boar';
      const x=e.x+e.dx*22,y=e.y+e.dy*22;
      const progress=1-(e.rush-22)/(boss?43:27);
      line(e.x,e.y,x,y,'#fb133e5f',boss?76:40);
      line(e.x,e.y,x,y,'#ff6b77',2);
      line(e.x,e.y,e.x+e.dx*22*progress,e.y+e.dy*22*progress,'#ffcf9b',3);
      for(const sign of [-1,1]) line(x,y,x-e.dx*2+sign*e.dy,y-e.dy*2-sign*e.dx,'#ffd8af',2.4);
    }
    for(const h of s.hazards){
      if(h.delay>0 && visible(h.x,h.y,110)){
        const length=46-h.delay*.5;
        line(h.x,h.y,h.x+h.dx*length,h.y+h.dy*length,'#ff425e94',3);
        disk(h.x+h.dx*length,h.y+h.dy*length,3.5,'#ffd4c1');
      }
      if(h.kind!=='mark' || !visible(h.x,h.y,h.r)) continue;
      const p=1-h.life/(h.duration??61);
      disk(h.x,h.y,h.r,'#f31c4247','#ff5566',2.2);
      disk(h.x,h.y,h.r*p,'#ff664a64','#ffc29d',1.4);
      for(let j=0;j<8;j++){
        const a=j*tau/8,co=Math.cos(a),si=Math.sin(a);
        line(h.x+co*h.r*.84,h.y+si*h.r*.84,h.x+co*h.r,h.y+si*h.r,'#ffddb0',2.5);
      }
      for(const sign of [-1,1]) line(h.x-10,h.y+10*sign,h.x+10,h.y-10*sign,'#ffd0bd',3);
    }
  }
  function enemies(s){
    for(const e of s.enemies){
      const {x,y,kind}=e,size=e.elite?87:sizes[kind];
      if(!visible(x,y,size*.68)) continue;
      const cycle=reduced.matches?0:s.tick+e.id*7;
      const t=Math.sin(cycle*.18);
      const dy=kind==='bat' ? -9+t*5 : kind==='bone'?0:t*2;
      const height=kind==='bat'?size*(.82+.18*Math.cos(cycle*.4)):size;
      const index=kind==='bone' ? 'actor'+(4+Math.floor(cycle/7)%4) :
        nightArt[e.form??kind] ?? 'foe'+foeIndex[kind];
      drawImage('shadow',x,y+size*.35,size*1.22,size*.42);
      if(e.loot){
        drawImage(e.loot==='chest'?'gold':'green',x,y,size*1.68);
        ctx.beginPath();ctx.ellipse(x,y+size*.29,size*.5,9,0,0,tau);
        ctx.strokeStyle=e.loot==='chest'?amber:mint;ctx.lineWidth=2.2;ctx.stroke();
      }else if(e.elite){
        drawImage('gold',x,y,size*1.58);
        ctx.beginPath();ctx.ellipse(x,y+21,37,12,0,0,tau);
        ctx.strokeStyle='#ffae43';ctx.lineWidth=2;ctx.stroke();
        drawImage('flame',x-26,y+16+t*3,13,20);
        drawImage('flame',x+26,y+16-t*3,13,20);
      }else if(kind==='boss'){
        drawImage('red',x,y,size*1.55);
        if(e.ward>0){
          disk(x,y,62,'#8133c851','#ffe5ad',2);
          for(let i=0;i<6;i++) disk(x+62*Math.cos(i*tau/6+cycle*.038),y+62*Math.sin(i*tau/6+cycle*.038),4,'#fffdd6');
        }
      }else if(s.frost>0 || e.chilled>s.tick) drawImage('ice',x,y,size*1.3);
      if(e.rush>0 && e.rush<=22 && !reduced.matches){
        ctx.globalAlpha=.28;
        drawImage(index+(e.face<0?'L':''),x-e.dx*4,y+dy-e.dy*4,size,height);
        ctx.globalAlpha=1;
      }
      drawImage(index+(e.face<0?'L':''),x,y+dy,size,height);
      if(e.burning>s.tick) drawImage('flame',x-size*.26,y+size*.12,16,22);
      if(e.exposed>s.tick) disk(x,y,12,null,'#edacff',2);
      if(e.venom>=s.tick) disk(x+size*.31,y+size*.24,3.5,'#adff4a','#325122');
      if(e.hit) drawImage('gold',x,y,size*.79);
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
    const f=s.running && !reduced.matches ? Math.floor(s.tick/6)%4 : 1;
    const aimX=x+s.face*32;
    if(s.dashTicks){
      const d=(dashTime-s.dashTicks)*9;
      if(!reduced.matches){
        for(let i=3;i>0;i--){
          ctx.globalAlpha=.54-.13*i;
          drawImage(sprite+((f+i)%4)+(s.face<0?'L':''),x-s.dirX*d*i/3,y-8-s.dirY*d*i/3,79);
        }
        ctx.globalAlpha=1;
        for(const i of [-2,-1,0,1,2]){
          const offset=i*10,trail=d*(1-.11*Math.abs(i));
          const px=x+s.dirY*offset,py=y-s.dirX*offset;
          line(px,py,px-s.dirX*trail,py-s.dirY*trail,i%2?mint:'#b6fff3ad',i%2?2:3.5);
        }
      }
      const a=Math.atan2(s.dirY,s.dirX);
      ctx.beginPath();ctx.arc(x,y,32,a-1.4,a+1.4);ctx.lineWidth=4;ctx.strokeStyle=mint;ctx.stroke();
    }
    if(s.blaze){
      drawImage('gold',x,y,120);
      for(let i=0;i<3;i++){
        const a=tau*i/3+(reduced.matches?0:s.tick*.076);
        drawImage('flame',x+33*Math.cos(a),y+28*Math.sin(a),12,18);
      }
    }
    drawImage('green',x,y+3,104);
    drawImage('shadow',x,y+21,76,30);
    ctx.beginPath();ctx.ellipse(x,y+19,23,8,0,0,tau);
    ctx.strokeStyle='#67ffaac4';ctx.lineWidth=1.7;ctx.stroke();
    if(s.shield) disk(x,y,35,'#5cf6fa1a','#86fdff',2);
    if(s.aegis>s.tick) disk(x,y,40,'#b652f62e','#f3baff',3);
    if(s.guard && !reduced.matches && s.tick%9<4) ctx.globalAlpha=.55;
    drawImage(sprite+f+(s.face<0?'L':''),x,y-8,81);
    ctx.globalAlpha=1;
    if(s.hero==='hunter') drawImage('gold',aimX,y-21,27);
    if(ending) drawImage(s.won?'gold':'red',x,y,80+ending*410);
  }
  function projectiles(s){
    blades(s,(x,y,a)=>{
      if(!reduced.matches){
        const r=Math.hypot(x-s.x,y-s.y);
        const sign=r>90?-1:1;
        ctx.beginPath();ctx.arc(s.x,s.y,r,a-sign*.53,a,sign<0);
        ctx.lineWidth=4;ctx.strokeStyle='#63ffd790';ctx.stroke();
      }
      ctx.save();
      ctx.translate(x,y);ctx.rotate(a);
      drawImage('green',0,0,41);
      ctx.beginPath();ctx.moveTo(-5,-18);ctx.quadraticCurveTo(22,3,-7,18);
      ctx.quadraticCurveTo(5,0,-5,-18);ctx.fillStyle='#d1fff5';ctx.fill();
      ctx.strokeStyle='#5deac5';ctx.lineWidth=1.5;ctx.stroke();ctx.restore();
    });
    for(const b of s.bolts){
      if(!visible(b.x,b.y,29)) continue;
      const color=b.fire?'#ff6932':'#ffb33b';
      if(b.fire) line(b.x-b.dx*6,b.y-b.dy*6,b.x,b.y,'#ff4a132e',8);
      line(b.x-b.dx*4,b.y-b.dy*4,b.x,b.y,color+'80',b.fire?6:3);
      line(b.x-b.dx*2.5,b.y-b.dy*2.5,b.x,b.y,'#fff1be',2);
      drawImage('gold',b.x,b.y,b.fire?36:23);
    }
    for(const h of s.hazards) if(h.kind==='orb' && !(h.delay>0) && visible(h.x,h.y,32)){
      line(h.x-h.dx*9,h.y-h.dy*9,h.x,h.y,'#ff246c75',6);
      line(h.x-h.dx*5,h.y-h.dy*5,h.x,h.y,'#ffafcea8',3);
      drawImage('red',h.x,h.y,44);disk(h.x,h.y,7,'#ff1e61','#ffb5d7',1.7);
      disk(h.x,h.y,3,'#ffefea');
    }
  }
  function effects(events,end){
    for(const e of events){
      if(!visible(e.x,e.y,e.r??150)) continue;
      const p=Math.min(1,e.age/e.life+end);
      const r=1-p;
      ctx.globalAlpha=r;
      if(e.kind==='hit'||e.kind==='xp'||e.kind==='hurt'){
        const color=e.kind==='xp'?'#88ecff':e.kind==='hurt'?'#ff6173':e.fatal?'#ffa34a':light;
        if(e.fatal && p<.45){
          drawImage('gold',e.x,e.y,72*r);
          line(e.x-16*r,e.y+14*r,e.x+16*r,e.y-14*r,light,2);
        }
        if(e.value) text((e.kind==='hurt'?'−':'')+e.value,e.x,e.y-18-p*34,e.kind==='hurt'?22:16,color);
        if(!reduced.matches) for(let i=0;i<(e.fatal?9:4);i++){
          const x=e.x+Math.cos(i*2.4)*p*(19+i*2),y=e.y+Math.sin(i*2.4)*p*(24+i)-12*p;
          disk(x,y,r*2.7,color);
        }
      }else if(e.kind==='lance'){
        line(e.x,e.y,e.tx,e.ty,'#b94aff66',23*r);
        line(e.x,e.y,e.tx,e.ty,'#e5a2ff',8*r);
        line(e.x,e.y,e.tx,e.ty,'#fff8cd',3*r);
        drawImage('violet',e.tx,e.ty,64*r);
      }else if(e.kind==='radiance' || e.kind==='sweep'){
        const a=e.angle??0,half=e.kind==='sweep'?tau/4:tau/2;
        const radius=e.r*(reduced.matches?1:1-r*r*r);
        ctx.beginPath();ctx.arc(e.x,e.y,radius,a-half,a+half);
        ctx.strokeStyle='#b651ff88';ctx.lineWidth=21*r;ctx.stroke();
        ctx.strokeStyle='#ffdcff';ctx.lineWidth=4*r;ctx.stroke();
        const count=half===tau/4?6:12;
        if(!reduced.matches) for(let i=0;i<count;i++){
          const b=a-half+(i+.5)*2*half/count,dx=Math.cos(b),dy=Math.sin(b);
          const x=e.x+dx*radius,y=e.y+dy*radius;
          line(x-dx*14*r,y-dy*14*r,x+dx*14*r,y+dy*14*r,'#ffe8a7',3*r);
          line(x-dy*6*r,y+dx*6*r,x+dy*6*r,y-dx*6*r,'#fff',2*r);
        }
      }else if(e.kind==='frostRay'){
        line(e.x,e.y,e.tx,e.ty,'#46d5ff5a',21*r);
        line(e.x,e.y,e.tx,e.ty,'#a7f3ff',6*r);
        line(e.x,e.y,e.tx,e.ty,'#ffffff',2*r);
      }else if(e.kind==='chain'){
        const dx=e.tx-e.x,dy=e.ty-e.y;
        ctx.beginPath();ctx.moveTo(e.x,e.y);
        for(let i=1;i<6;i++){
          const k=(i%2===0?1:-1)*(reduced.matches?1:1+.55*Math.sin(e.age+i*2));
          ctx.lineTo(e.x+dx*i/6+dy*.07*k,e.y+dy*i/6-dx*.07*k);
        }
        ctx.lineTo(e.tx,e.ty);
        ctx.strokeStyle='#47adff9e';ctx.lineWidth=8;ctx.stroke();
        ctx.strokeStyle='#e9feff';ctx.lineWidth=2;ctx.stroke();
      }else{
        if(e.kind==='meteor' && !reduced.matches){
          line(e.x+66*r,e.y-160*r,e.x,e.y,'#ff5d2590',16*r);
          line(e.x+42*r,e.y-100*r,e.x,e.y,'#ffdf87',6*r);
        }
        const key=e.kind==='blast'||e.kind==='phase'?'red':e.kind==='ward'||e.kind==='land'?'green':e.kind==='frost'?'ice':'gold';
        const color=key==='gold'?amber:key==='green'?mint:key==='ice'?'#60d7ff':red;
        const radius=e.r*(1-r*r);
        drawImage(key,e.x,e.y,radius*2.6);
        disk(e.x,e.y,radius,null,color,10*r);
        disk(e.x,e.y,radius*.94,null,'#fff4d6',2*r);
        if(!reduced.matches) for(let i=0;i<18;i++){
          const angle=i*tau/18+p*.65;
          const dx=Math.cos(angle),dy=Math.sin(angle),outer=radius*(1.12+.05*Math.cos(5*i));
          line(e.x+radius*dx,e.y+radius*dy,e.x+outer*dx,e.y+outer*dy,i%2?light:color,2.8*r);
          disk(e.x+radius*dx,e.y+radius*dy,2.7*r,light);
        }
      }
    }
    ctx.globalAlpha=1;
  }
  function pointer(s,target,guide){
    const color=target.kind==='chest'?amber:target.kind==='shrine'?mint:target.kind==='ember'?'#ff7835':target.kind==='skill'?'#dca2ff':red;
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
    if(target.kind==='skill'){
      disk(px,py,13,'#211338',color,1.5);
      drawImage(skillKey(target.skill),px,py,17);
      ctx.save();ctx.translate(px,py);ctx.rotate(Math.atan2(y,x));
      line(10,-9,18,0,color,2.5);line(18,0,10,9,color,2.5);
      ctx.restore();
      return;
    }
    if(target.kind==='ember') drawImage('flame',px,py-14,15,20);
    ctx.save();ctx.translate(px,py);ctx.rotate(Math.atan2(y,x));
    ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(-7,-7);ctx.lineTo(-4,0);ctx.lineTo(-7,7);ctx.closePath();
    ctx.lineWidth=3;ctx.strokeStyle='#10182c';ctx.stroke();
    ctx.fillStyle=color;ctx.fill();ctx.restore();
  }
  function hud(s,guide,message,stick){
    const center=w/2,width=Math.min(240,w-191),x=center-width/2;
    const boss=s.enemies.find(e=>e.kind==='boss');
    if(boss) pointer(s,boss,guide);
    else for(const kind of ['chest','shrine','ember','skill']){
      let near,distance=Infinity;
      for(const item of s.items){
        if(item.kind!==kind) continue;
        const d=(s.x-item.x)**2+(s.y-item.y)**2;
        if(d<distance){distance=d;near=item;}
      }
      if(near) pointer(s,near,guide);
    }
    ctx.fillStyle='#070d1be3';ctx.fillRect(x-4,7,width+8,56);
    const t=s.endless ? Math.floor(s.tick/60) : Math.ceil(Math.max(0,s.size*waveTime-s.tick)/60);
    const time=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
    text(time,center,19,15,light,width-84);
    text((language==='uk'?'Р. ':'Lv ')+s.level,x+18,19,12,mint,38);
    drawImage('skill9',x+width-34,19,15);
    text(s.kills,x+width-14,19,12,'#e4d7b7',26);
    meter(x,31,width,17,s.hp/s.maxHp,'#b63043');
    text(s.hp+' / '+s.maxHp,center,39,12,'#ffede9');
    meter(x,51,width,7,Math.min(1,s.xp/experience(s.level)),'#35c5ff');
    if(s.blaze){
      if(width>160) drawImage('flame',center+24,18,13,18);
      meter(x,58,width,5,s.blaze/blazeTime,amber);
    }
    if(boss){
      meter(x,68,width,16,boss.hp/boss.max,boss.ward>0?'#7443a7':'#b52549');
      for(const ratio of [1/3,2/3]) line(x+width*ratio,69,x+width*ratio,83,'#ffd398',1.4);
      text(['','I','II','III'][bossPhase(boss)]+' · '+boss.hp+' / '+boss.max,center,76,12,'#fff2ca',width-3);
    }
    // Keep all six weapons and ten passives clear of the mode and dash buttons.
    const slot=Math.min(34,(w-(s.endless?58:136))/weapons.length);
    const small=Math.min(24,(w-118)/passives.length);
    // One emblem takes the first ingredient's place. The other slot closes.
    if(fusedSlots.size!==s.fusions.length*2){
      for(const {id} of s.fusions){
        const [a,b]=recipes.get(id);
        fusedSlots.set(a,id);fusedSlots.set(b,null);
      }
    }
    let num=0;
    for(const id of weapons){
      const fused=fusedSlots.get(id);
      if(!s.skills[id] || fused===null) continue;
      const x=49+(num+.5)*slot,y=h-30,side=slot-3;
      num++;
      if(fused){drawImage(fusionIcon(fused,recipes.get(fused)),x,y,side);continue;}
      ctx.fillStyle=evolved(s,id)?amber:'#547370';ctx.fillRect(x-side/2,y-side/2,side,side);
      drawImage(skillKey(id),x,y,side-3);
      for(let i=0;i<s.skills[id];i++) disk(x+(i-1)*side*.26,y+side*.41,2.3,amber,'#191428');
    }
    num=0;
    for(const id of passives){
      const fused=fusedSlots.get(id);
      if(!s.skills[id] || fused===null) continue;
      const x=8+(num+.5)*small,y=h-64;
      num++;
      if(fused){drawImage(fusionIcon(fused,recipes.get(fused)),x,y,small-1);continue;}
      drawImage(skillKey(id),x,y,small-3);
      for(let i=0;i<s.skills[id];i++) disk(x-5+5*i,y+small*.36,1.8,mint,'#191428');
    }
    for(const [i,id] of s.relics.entries()){
      const x=11+(passives.length+i+.5)*small,y=h-64,r=small*.46;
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
    left=cx-w/(2*unit);top=cy-h/(2*unit);right=cx+w/(2*unit);bottom=cy+h/(2*unit);
    ctx.save();
    ctx.scale(unit,unit);ctx.translate(-left,-top);
    terrain();
    pickups(s,guide);
    warnings(s);
    enemies(s);
    hero(s,ending);
    projectiles(s);
    effects(events,ending);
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
