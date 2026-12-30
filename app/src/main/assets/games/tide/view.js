import {heraldry,sea,sheet,islandSprite,shipSprite,harborMotion} from './art.js';
import {battleArt} from './battle.js';
import {forEachShip,battleDuration} from './model.js';

const tau=2*Math.PI;
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));

// Turn the chart, keeping the forts and numbers upright. A slightly wider
// projection uses the available space on short screens without scaling text.
export function layout(w,h,islands){
  const wide=w>h;
  const left=wide?152:0, top=wide?0:118, bottom=wide?0:62;
  const width=w-left, height=h-top-bottom;
  const sx=wide?height/360:width/360, sy=wide?width/540:height/540;
  const unit=Math.min(sx,sy);
  const dx=Math.min(sx,unit*1.32), dy=Math.min(sy,unit*1.32);
  const horizontal=x=>left+width/2+(wide?270-x:x-180)*(wide?dy:dx);
  const vertical=y=>top+height/2+(wide?y-180:y-270)*(wide?dx:dy);
  const ports=islands.map(({x,y})=>({
    x:horizontal(wide?y:x),y:vertical(wide?x:y)
  }));
  let k=Math.min(1.75,unit*1.18);
  ports.forEach((p,i)=>{
    k=Math.min(k,(p.x-left)/65,(w-p.x)/65,(p.y-top)/61,(h-bottom-p.y)/50);
    for(let j=0;j<i;j++){
      const q=ports[j];
      k=Math.min(k,Math.hypot((p.x-q.x)/107,(p.y-q.y)/101));
    }
  });
  k=Math.max(.48,k);
  return {w,h,wide,ports,k,horizontal,vertical};
}

function badge(c,port,owner,units,k){
  const [light,main,dark]=heraldry[owner];
  const r=Math.max(11,13*k), x=port.x, y=port.y+22*k;
  const width=r*(units>=100?4:3.2);
  c.beginPath();c.roundRect(x-width/2,y-r,width,2*r,r*.81);
  c.fillStyle=owner?dark:'#ffefc5';c.fill();
  c.lineWidth=4;c.strokeStyle='#123654';c.stroke();
  c.lineWidth=2;c.strokeStyle=owner?light:main;c.stroke();
  c.font='900 '+Math.round(r*1.38)+'px system-ui,sans-serif';
  c.textAlign='center';c.textBaseline='middle';
  c.fillStyle=owner && owner!==4?'#fff':'#442710';
  c.fillText(String(units),x,y+.5,width-5);
}

function ring(c,p,k,color,dotted=false){
  c.beginPath();c.ellipse(p.x,p.y-4*k,51*k,49*k,0,0,tau);
  if(dotted)c.setLineDash([6,7]);
  c.lineWidth=5;c.strokeStyle='#05325180';c.stroke();
  c.strokeStyle=color;c.lineWidth=2.5;c.stroke();
  c.setLineDash([]);
}

function route(c,a,b,k,color,arrow){
  const length=Math.hypot(a.x-b.x,a.y-b.y);
  const start=35*k, end=length-(arrow?Math.min(55*k,length*.48):0);
  if(end<start+6) return;
  c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(b.y-a.y,b.x-a.x));
  c.beginPath();c.moveTo(start,0);c.lineTo(end,0);
  c.lineWidth=7*k;c.strokeStyle='#004168ba';c.stroke();
  c.setLineDash([2*k,7*k]);c.strokeStyle=color;c.lineWidth=3.5*k;c.stroke();
  if(arrow){
    c.setLineDash([]);c.translate(end,0);c.scale(k,k);
    c.beginPath();c.moveTo(9,0);c.lineTo(-7,-8);c.lineTo(-4,0);c.lineTo(-7,8);c.closePath();
    c.strokeStyle='#083654';c.lineWidth=2.5;c.stroke();c.fillStyle=color;c.fill();
  }
  c.restore();
}

export function renderer(canvas){
  const c=canvas.getContext('2d',{alpha:false});
  const ships=heraldry.map((_,i)=>shipSprite(i));
  const animatePort=harborMotion(), battles=battleArt();
  let s,chart,water,w,h,ratio;
  let tiles=[];
  // Repaint a port only on capture or resize. Ship counts are drawn last
  // so that crossing a third island never hides its garrison.
  function tile(i){
    const p=s.islands[i];
    let saved=tiles[i];
    if(!saved || saved.owner!==p.owner){
      saved=tiles[i]={owner:p.owner,image:islandSprite(s.seed+i*137,p.owner,p.beacon)};
    }
    return saved.image;
  }
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight;
    if(!w || !h){ chart=null;return; }
    ratio=Math.min(devicePixelRatio,2);
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    c.setTransform(ratio,0,0,ratio,0,0);
    c.lineCap=c.lineJoin='round';
    chart=layout(w,h,s.islands);
    const buffer=sheet(w,h,ratio);
    sea(buffer,w,h,s.seed,chart.ports,chart.k);
    water=buffer.canvas;
  }
  function hit(x,y){
    let best=-1, min=Infinity;
    if(!chart || x<0 || x>w || y<0 || y>h)return best;
    const radius=Math.max(24,chart.k*51);
    chart.ports.forEach((p,i)=>{
      const d=(x-p.x)**2+(y-p.y)**2;
      if(d<min && d<=radius*radius){min=d;best=i;}
    });
    return best;
  }
  function draw(selected,target,pointer,tip,ripples,outcomes,reduced){
    if(!chart)return;
    const {wide,ports,k,horizontal,vertical}=chart;
    c.drawImage(water,0,0,w,h);
    for(let i=0;i<ports.length;i++){
      const {x,y}=ports[i];
      c.drawImage(tile(i),x-68*k,y-68*k,136*k,136*k);
      animatePort(c,x,y,k,s.islands[i],reduced?0:s.time,i);
    }
    for(const {id,time} of ripples){
      const age=(s.time-time)/.58;
      c.globalAlpha=1-age;
      c.beginPath();c.arc(ports[id].x,ports[id].y,(36+age*38)*k,0,tau);
      c.strokeStyle='#fff9ca';c.lineWidth=4*(1-age);c.stroke();c.globalAlpha=1;
    }
    if(tip && !selected.length){
      ring(c,ports[tip.from],k,'#fff79a',true);
      route(c,ports[tip.from],ports[tip.to],k,'#fff79a',true);
    }
    const end=target>=0?ports[target]:pointer;
    for(const i of selected){
      ring(c,ports[i],k,'#ffef78');
      if(end && target!==i)route(c,ports[i],end,k,'#fffce7',target>=0);
    }
    if(target>=0 && !selected.includes(target))ring(c,ports[target],k,'#fff');
    const size=clamp(k*.79,.55,1.2);
    for(const fleet of s.fleets){
      const a=ports[fleet.from],b=ports[fleet.to];
      const angle=Math.atan2(b.y-a.y,b.x-a.x);
      const cos=Math.cos(angle)*size,sin=Math.sin(angle)*size;
      // Push the two bows apart in time with the cannon volleys.
      let recoil=0;
      if(fleet.battleUntil){
        const phase=(fleet.battleUntil-s.time)/battleDuration;
        recoil=11+(reduced?0:5*Math.sin(phase*3*Math.PI)**2);
      }
      forEachShip(s,fleet,(u,v)=>{
        const x=horizontal(wide?v:u)-cos*recoil,y=vertical(wide?u:v)-sin*recoil;
        if(x< -20 || x>w+20 || y< -20 || y>h+20)return;
        c.setTransform(cos*ratio,sin*ratio,-sin*ratio,cos*ratio,x*ratio,y*ratio);
        c.drawImage(ships[fleet.owner],-16,-10,28,20);
      });
    }
    c.setTransform(ratio,0,0,ratio,0,0);
    battles(c,chart,s,outcomes,reduced);
    for(let i=0;i<ports.length;i++){
      const island=s.islands[i];
      badge(c,ports[i],island.owner,island.units,k);
    }
  }
  return {draw,hit,resize,start(state){s=state;tiles=[];resize();}};
}
