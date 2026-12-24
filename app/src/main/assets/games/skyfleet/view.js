import {fit} from '../../shared/canvas-session.js';
import {createArt} from './art.js';
import {clamp,distance,lane,bossDepth,fighting,warningTime,maxFleet} from './model.js';

const navy='#102f51',gold='#ffdb69';
const spread=d=>1-.34*d;
function formation(count){
  const ranks=count<=4 ? [1,count-1] : count<=6 ? [1,2,count-3]
    : count<=9 ? [1,2,3,count-6] : count===10 ? [1,2,3,4] : [1,2,3,4,count-10];
  const spacing=count<=4 ? .3 : count<=6 ? .255 : count<=10 ? .219 : .192;
  const y=count<=4 ? 0 : -(ranks.length-2)*.09;
  const ships=[[0,y,count===1 ? .57 : count<=4 ? .4 : count<=10 ? .33 : .29]];
  for(let rank=1;rank<ranks.length;rank++){
    const size=ranks[rank];
    for(let i=0;i<size;i++){
      const dx=(i-(size-1)/2)*spacing;
      ships.push([dx,y+rank*spacing+.056-Math.abs(dx)*.08,spacing*1.07]);
    }
  }
  return ships;
}
const formations=Array.from({length:maxFleet+1},(_,n)=>formation(n));

export function painter(canvas,reduced){
  const art=createArt();
  let ctx,w,h,unit,pitch,mid,near,far,clock;
  function resize(){
    w=canvas.clientWidth;
    h=canvas.clientHeight;
    if(!w || !h) return;
    ctx=fit(canvas,w,h).ctx;
    ctx.lineJoin=ctx.lineCap='round';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    unit=Math.min(w/320,h/345,1.7);
    pitch=Math.min(w*.302,unit*146);
    mid=w/2;
    near=h-103*unit;
    far=54*unit;
  }
  const X=(n,d=0)=>mid+(n-1)*pitch*spread(d);
  const Y=d=>near+(far-near)*d;
  const pointerLane=x=>clamp(Math.round((x-mid)/pitch)+1,0,2);
  function image(name,x,y,size,height=size){
    ctx.drawImage(art[name],x-size/2,y-height/2,size,height);
  }
  function disk(x,y,r,color){
    ctx.fillStyle=color;
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  }
  function capsule(x,y,width,height,color,border){
    const r=height/2,l=x-width/2+r;
    ctx.beginPath();
    ctx.arc(l,y,r,Math.PI/2,3*Math.PI/2);
    ctx.arc(x+width/2-r,y,r,-Math.PI/2,Math.PI/2);
    ctx.closePath();
    ctx.fillStyle=color;ctx.fill();
    if(border){ctx.strokeStyle=border;ctx.lineWidth=1.4*unit;ctx.stroke();}
  }
  function text(label,x,y,size,color='white',outline){
    ctx.font='900 '+size+'px system-ui, sans-serif';
    if(outline){
      ctx.strokeStyle=outline;ctx.lineWidth=size*.14;
      ctx.strokeText(label,x,y);
    }
    ctx.fillStyle=color;ctx.fillText(label,x,y);
  }
  function track(left,right,color,line){
    ctx.beginPath();
    ctx.moveTo(X(left,1.03),Y(1.03));
    ctx.lineTo(X(right,1.03),Y(1.03));
    ctx.lineTo(X(right,-.15),Y(-.15));
    ctx.lineTo(X(left,-.15),Y(-.15));
    ctx.closePath();ctx.fillStyle=color;ctx.fill();
    if(line){ctx.strokeStyle=line;ctx.lineWidth=1.3*unit;ctx.stroke();}
  }
  function scenery(s,guide){
    const drift=reduced.matches ? 0 : s.tick;
    for(let i=0;i<10;i++){
      const side=i%2 ? -1 : 1;
      const depth=((i*.371+drift*(i<6 ? .0008 : .0013))%1)*1.5-.25;
      const size=unit*(i<6 ? 145 : 105);
      const y=depth*h;
      if(y+size/2<0 || y-size/2>h) continue;
      const x=mid+side*pitch*(.89+.5*depth+.17*Math.sin(i*7));
      const visibleSize=Math.min(size,2*x,2*(w-x));
      if(visibleSize<5) continue;
      ctx.globalAlpha=(i<6 ? .46 : .59)*clamp(Math.min(depth,1-depth)*5,0,1);
      image(i===6 || i===9 ? 'island' : 'cloud',x,y,visibleSize);
    }
    ctx.globalAlpha=1;
    const selected=guide ?? lane(s);
    for(let i=0;i<3;i++){
      const light=selected===i;
      const line=light ? guide==null ? '#c8ffff' : gold : '#b8eeffbf';
      track(i-.495,i+.495,light ? '#088ed691' : '#0c54975e',line);
    }
    for(let i=0;i<12;i++){
      const d=1-((drift/445+i/12)%1);
      for(const edge of [-.5,2.5]){
        const x=X(edge,d),y=Y(d);
        disk(x,y,3.9*spread(d)*unit,navy);
        disk(x,y-.5*unit,2.7*spread(d)*unit,gold);
      }
    }
    const n=guide ?? s.x;
    for(let i=0;i<20;i++){
      const d=((i+1)/21);
      disk(X(n,d),Y(d),unit*(guide==null ? 1.3 : 2.8),guide==null ? '#fffaddce' : gold);
    }
    if(guide!=null){
      const x=X(guide),y=near;
      for(let j=0;j<2;j++){
        ctx.strokeStyle=gold;
        ctx.lineWidth=unit*5;
        ctx.beginPath();
        ctx.moveTo(x-unit*12,y-unit*(32+j*12));
        ctx.lineTo(x,y-unit*(44+j*12));
        ctx.lineTo(x+unit*12,y-unit*(32+j*12));
        ctx.stroke();
      }
    }
  }
  function pirates(g,x,y,size){
    if(!g.hp) return;
    const count=Math.min(10,Math.ceil(g.hp/4));
    for(let j=0;j<count;j++){
      const row=Math.floor(j/4);
      const dx=(j%4-(Math.min(count-row*4,4)-1)/2)*.205;
      const dy=.18-row*.17+Math.sin(clock*.07+j)*.024;
      image('pirate',x+size*dx,y+size*dy,size*(count<3 ? .36 : .235));
    }
    capsule(x,y-size*.25,size*.43,size*.23,'#8a1e3e','#ffcc98');
    text(g.hp,x,y-size*.25,size*.18);
  }
  function waves(s){
    for(let i=Math.min(s.rows.length-1,s.passed+2);i>=s.passed;i--){
      const d=distance(s,i);
      if(d>1 || d<0) continue;
      const size=Math.min(pitch*.965,unit*106)*spread(d);
      const y=Y(d);
      for(let n=0;n<3;n++){
        const x=X(n,d), g=s.rows[i][n];
        if(g.kind==='pirates'){
          pirates(g,x,y,size);
          continue;
        }
        const key=g.kind==='add' && g.value<0 ? 'minus' : g.kind;
        if(n===lane(s) && i===s.passed){
          capsule(x,y,size*.95,size*.59,'#fffad465','#fffbae');
        }
        image(key,x,y,size);
        if(key==='shield' || key==='boost') image(key+'Icon',x,y,size*.4);
        else{
          const label=key==='double' ? '×2' : (g.value>0 ? '+' : '')+g.value;
          text(label,x,y+unit*.6,size*.30,'white',navy);
          if(key==='charge' && g.value<5) image('spark',x+size*.31,y-size*.19,size*.25);
        }
      }
    }
  }
  function beams(mask,power){
    for(let n=0;n<3;n++){
      if(!(mask&(1<<n))) continue;
      if(power==null){
        track(n-.49,n+.49,'#fa234d88','#ffe6bc');
        const d=.28;
        disk(X(n,d),Y(d),18*unit,'white');
        disk(X(n,d),Y(d),16*unit,'#d81145');
        text('!',X(n,d),Y(d),25*unit);
      }else{
        track(n-power*.35,n+power*.35,'#ff343f');
        track(n-power*.19,n+power*.19,'#ffbe30');
        track(n-power*.08,n+power*.08,'#fffde6');
      }
    }
  }
  function boss(s){
    const b=s.boss;
    const d=bossDepth(s),x=X(b.x,d);
    const size=Math.min(pitch*1.48,140*unit);
    const y=Math.max(Y(d),size*.44+53*unit)+Math.sin(clock*.05)*unit*3;
    if(b.mask) beams(b.mask);
    image('boss',x,y,size);
    if(b.mask){
      const charge=1-b.attack/warningTime(s);
      for(const sign of [-1,1]) image('spark',x+sign*size*.31,y+size*.21,size*(.17+charge*.38));
    }
    const width=190*unit;
    capsule(mid,45*unit,width,16*unit,navy,gold);
    capsule(mid,45*unit,width-5*unit,11*unit,'#782746');
    const health=(width-5*unit)*b.hp/b.max;
    capsule(mid-(width-5*unit-health)/2,45*unit,Math.max(health,11*unit),11*unit,'#ff3d49');
    text(b.hp+' / '+b.max,mid,45*unit,13*unit,'white',navy);
  }
  function flight(s,effects,ending){
    for(const shot of s.volleys){
      const rays=Math.min(shot.power,7),d=shot.depth;
      const width=pitch*spread(d);
      for(let i=0;i<rays;i++){
        const x=X(shot.lane,d)+(i-(rays-1)/2)*width*.078;
        image('bolt',x,Y(d),17*unit,27*unit);
      }
    }
    if(!s.ships) return;
    const size=Math.min(pitch,100*unit), x=X(s.x);
    const y=near-(h+100)*ending*ending;
    if(s.shield){
      ctx.beginPath();
      ctx.ellipse(x,y+size*.14,size*.57,size*.55,0,0,Math.PI*2);
      ctx.fillStyle='#6bffff5c';ctx.fill();
      ctx.lineWidth=unit*2.5;ctx.strokeStyle='#afffff';ctx.stroke();
    }
    const bank=reduced.matches ? 0 : clamp(s.target-s.x,-1,1);
    const joined=effects.find(e=>e.kind==='join');
    const ease=joined ? (1-joined.age/joined.life)**3 : 0;
    for(let i=s.ships-1;i>=0;i--){
      const [dx,dy,scale]=formations[s.ships][i];
      const forming=joined && i>=s.ships-joined.value ? ease : 0;
      const shipX=x+size*(dx-bank*dy*.29)*(1-forming);
      const shipY=y+size*dy*(1-forming)+unit*1.8*Math.sin(clock*.085+i*.47);
      const length=scale*size*(1-forming*.55);
      if(shipY+length<0) continue;
      ctx.save();
      ctx.translate(shipX,shipY);
      ctx.rotate(bank*.25);
      if(s.boost || ending) image('spark',0,length*.42,length*.53);
      image('ship',0,0,length);
      if(i===0){
        const r=length*.32;
        for(const side of [-1,1]){
          const scale=.11+.89*Math.abs(Math.cos(clock*.29));
          image('rotor',r*side,length*.22,r*scale,r*.66);
        }
      }
      ctx.restore();
    }
  }
  function particles(effects,ending){
    for(const e of effects){
      const t=(e.age+ending*34)/e.life;
      if(t>=1) continue;
      const x=X(e.lane,e.depth),y=Y(e.depth ?? 0);
      ctx.globalAlpha=1-t;
      if(e.kind==='beam') beams(e.mask,1-t);
      else if(e.kind==='spark') image('spark',x,y,unit*40*(1+t));
      else{
        const large=e.kind==='burst';
        for(let i=0;i<(large ? 12 : 7);i++){
          const r=(large ? 92 : 47)*unit*t*(1+.18*Math.sin(i));
          const px=x+r*Math.cos(i*2.4),py=y+r*Math.sin(i*2.4)+15*t*t;
          image('spark',px,py,unit*(large ? 38 : 19)*(1-t*.5));
        }
        if(large) image('spark',x,y,unit*130*t);
        if(e.value) text(e.value>0 ? '+'+e.value : e.value,x,y-(31+45*t)*unit,28*unit,
          e.value>0 ? '#baffcf' : '#ff9898',navy);
        if(e.kind==='shield'||e.kind==='boost') image(e.kind+'Icon',x,y-(39+32*t)*unit,35*unit);
      }
    }
    ctx.globalAlpha=1;
  }
  function hud(s,message){
    const y=16*unit;
    capsule(mid,y,286*unit,30*unit,'#103759ed','#b0edff');
    image('ship',mid-124*unit,y,25*unit);
    text('×'+s.ships,mid-95*unit,y,17*unit);
    if(s.shield) image('shieldIcon',mid-56*unit,y,22*unit);
    if(s.boost){
      image('boostIcon',mid-26*unit,y,21*unit);
      text(Math.ceil(s.boost/60),mid-8*unit,y,15*unit);
    }
    text(String(s.points).padStart(6,'0'),mid+87*unit,y,17*unit,gold);
    if(message){
      capsule(mid,h-18*unit,285*unit,34*unit,navy,gold);
      text(message,mid,h-19*unit,14*unit);
    }
  }
  function draw(s,effects,guide,message,ending){
    if(!ctx || !w || !h) return;
    clock=reduced.matches ? 0 : s.tick;
    ctx.clearRect(0,0,w,h);
    scenery(s,guide);
    if(fighting(s)) boss(s);
    else waves(s);
    flight(s,effects,ending);
    particles(effects,ending);
    hud(s,message);
  }
  return {resize,draw,pointerLane};
}
