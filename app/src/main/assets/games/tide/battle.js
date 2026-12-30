import {heraldry,sheet} from './art.js';
import {battleDuration,battlePosition,forEachBattle} from './model.js';

const tau=2*Math.PI;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const frames=24, side=112;

// Prepaint the broadside, flying foam and drifting smoke once per session.
function impactStrip(){
  const c=sheet(6*side,4*side,1.5);
  function drop(x,y,rx,ry,color,rotation=0){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,rotation,0,tau);c.fill();
  }
  function flash(x,y,t){
    if(t<0 || t>=1)return;
    const scale=Math.sin(Math.PI*Math.sqrt(t));
    c.save();c.translate(x,y);c.scale(scale,scale);
    for(const [r,color] of [[22,'#b73f1d'],[19,'#ff9932'],[13,'#ffeb64'],[8,'#ffffed']]){
      c.beginPath();
      for(let i=0;i<16;i++){
        const a=i*tau/16+.3+t*.45, radius=i%2 ? r*.44 : r;
        c.lineTo(radius*Math.cos(a),radius*Math.sin(a));
      }
      c.fillStyle=color;c.fill();
    }
    c.restore();
  }
  for(let frame=0;frame<frames;frame++){
    const t=(frame+.5)/frames;
    c.save();
    c.translate((frame%6+.5)*side,(Math.floor(frame/6)+.5)*side);
    for(const age of [t,t-.37]){
      if(age<=0)continue;
      const r=7+44*Math.sqrt(age);
      c.lineWidth=4*(1-age);
      c.strokeStyle='#caffff';c.globalAlpha=1-age;
      c.beginPath();c.ellipse(0,3,r,r*.55,0,0,tau);c.stroke();
    }
    c.globalAlpha=1;
    for(let i=0;i<17;i++){
      const u=clamp(t*1.34-(i%5)*.1,0,1), a=i*2.4;
      const x=Math.sin(a)*(7+40*u);
      const y=5+Math.cos(a)*u*18-(19+i%4*4)*4*u*(1-u);
      const r=2.8*(1-u);
      drop(x,y,r,r*1.85,'#65ebff',a);
      drop(x,y-1,r*.72,r*1.45,'#f4ffff',a);
    }
    for(let i=0;i<8;i++){
      const u=clamp((t-i*.055)*1.65,0,1);
      const x=Math.cos(i*2.4)*(4+u*14)+u*8,y=-u*26+Math.sin(i*2.4)*5;
      const r=(6+i%4)*Math.sin(u*Math.PI);
      c.globalAlpha=1-u;
      drop(x,y,r,r,'#345273');drop(x-1,y-2,r*.83,r*.8,'#fff5d9');
    }
    c.globalAlpha=1;
    flash(0,0,t*2.25);
    flash(-10,4,(t-.28)*2.65);
    flash(9,-2,(t-.54)*2.35);
    c.restore();
  }
  return c.canvas;
}

function score(c,x,y,scale,a,b){
  c.save();c.translate(x,y);c.scale(scale,scale);
  c.lineWidth=1.7;c.textAlign='center';c.textBaseline='middle';
  c.font='900 14px system-ui,sans-serif';
  function count(side,owner,value){
    const [light,,dark]=heraldry[owner],cx=side*25;
    c.beginPath();c.roundRect(cx-17,-11,34,22,8);
    c.fillStyle=owner ? dark : '#254161';c.fill();
    c.strokeStyle=light;c.stroke();
    c.fillStyle='#fff';c.fillText(String(value),cx,0,29);
  }
  if(b){
    count(-1,a.owner,a.units);count(1,b.owner,b.units);
    // Crossed cutlasses between the two fleet colours.
    c.beginPath();c.arc(0,0,12,0,tau);c.fillStyle='#102f51';c.fill();
    for(const sign of [-1,1]){
      c.save();c.rotate(sign*.8);
      c.strokeStyle='#fffbe5';c.lineWidth=2.4;
      c.beginPath();c.moveTo(0,4);c.lineTo(0,-9);c.stroke();
      c.strokeStyle='#ffbd4b';c.beginPath();
      c.moveTo(-3,4);c.lineTo(3,4);c.moveTo(0,4);c.lineTo(0,8);c.stroke();c.restore();
    }
  }else count(0,a.owner,a.survivors);
  c.restore();
}

export function battleArt(){
  const strip=impactStrip();
  return (c,chart,s,outcomes,reduced)=>{
    const {ports,k,wide,w,h}=chart;
    const scale=clamp(k,.78,1.3), size=clamp(k,.9,1.2);
    function draw(a,b){
      const p=ports[a.from],q=ports[a.to];
      const t=b?battlePosition(a):a.at;
      const x=p.x+(q.x-p.x)*t, y=p.y+(q.y-p.y)*t;
      const age=b ? 1-(a.battleUntil-s.time)/battleDuration : (s.time-a.time)/battleDuration;
      const lift=reduced ? 0 : 10*age;
      c.save();
      if(b){
        const frame=reduced ? 5 : clamp(Math.floor(age*frames),0,frames-1);
        const d=side*scale;
        c.drawImage(strip,frame%6*side*1.5,Math.floor(frame/6)*side*1.5,
          side*1.5,side*1.5,x-d/2,y-d/2,d,d);
      }else{
        c.globalAlpha=Math.min(1,(1-age)*3);
        if(!reduced){
          c.beginPath();c.ellipse(x,y,(12+28*age)*scale,(6+14*age)*scale,0,0,tau);
          c.lineWidth=3*(1-age);c.strokeStyle='#e5ffff';c.stroke();
        }
      }
      const top=wide ? 17 : 135, bottom=h-(wide?17:79);
      const left=(wide?152:0)+45*size, right=w-45*size;
      const upright=Math.abs(p.y-q.y)>Math.abs(p.x-q.x);
      // Keep the numbers off the stream of ships and the port badges.
      const offset=65*size+lift;
      const sideways=upright && (x+offset<right || x-offset>left);
      const cx=sideways ? x+(x+offset<right?offset:-offset) : clamp(x,left,right);
      const cy=sideways ? y : y-40*scale<top ? Math.min(bottom,y+35*scale+lift) : Math.max(top,y-40*scale-lift);
      if(b && (upright?p.y>q.y:p.x>q.x))score(c,cx,cy,size,b,a);
      else score(c,cx,cy,size,a,b);
      c.restore();
    }
    for(const result of outcomes)draw(result);
    forEachBattle(s,draw);
  };
}
