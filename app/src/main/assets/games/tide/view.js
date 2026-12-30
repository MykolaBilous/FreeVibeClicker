import {heraldry,sea,sheet,islandSprite,shipSprite,harborMotion} from './art.js';
import {battleArt} from './battle.js';
import {forEachShip,battleDuration,neighbors} from './model.js';

const tau=2*Math.PI;
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
// Size the backing stores in physical pixels. Hit testing, the HUD and the
// map always use CSS pixels, including on a zoomed or high-DPI display.
const density=(w,h,budget)=>Math.min(devicePixelRatio,2,2560/Math.max(w,h),Math.sqrt(budget/(w*h)));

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
      // Leave a strip of open water for the route even on a dense chart.
      k=Math.min(k,Math.hypot((p.x-q.x)/126,(p.y-q.y)/120));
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

// Centre the pattern so even the shortest channels have a visible dot.
function channel(c,a,b,k,active=false){
  const spacing=clamp(8.5*k,5.5,11);
  c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);
  c.lineWidth=spacing*.79;c.strokeStyle=active?'#034876d9':'#05385c63';c.stroke();
  const dx=b.x-a.x,dy=b.y-a.y;
  const count=Math.min(64,Math.floor(Math.hypot(dx,dy)/spacing/2));
  const r=spacing*(active ? .245 : .18);
  c.beginPath();
  for(let i=-count;i<=count;i++){
    const t=.5+i/(2*count+1), x=a.x+t*dx, y=a.y+t*dy;
    c.moveTo(x+r,y);c.arc(x,y,r,0,tau);
  }
  c.fillStyle=active?'#fff':'#ceffffcf';c.fill();
}

function arrow(c,a,b,k,color){
  const length=Math.hypot(a.x-b.x,a.y-b.y);
  const end=length-Math.min(64*k,length*.5);
  c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(b.y-a.y,b.x-a.x));
  c.beginPath();c.moveTo(Math.min(47*k,end-8*k),0);c.lineTo(end,0);
  c.lineWidth=7*k;c.strokeStyle='#004168';c.stroke();
  c.lineWidth=3.5*k;c.strokeStyle=color;c.stroke();
  c.translate(end,0);c.scale(k,k);
  c.beginPath();c.moveTo(9,0);c.lineTo(-7,-8);c.lineTo(-4,0);c.lineTo(-7,8);c.closePath();
  c.strokeStyle='#083654';c.lineWidth=2.5;c.stroke();c.fillStyle=color;c.fill();
  c.restore();
}

function blocked(c,p,k){
  ring(c,p,k,'#ff8a74');
  const x=p.x+35*k,y=p.y-38*k,r=Math.max(8,11*k);
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle='#b6283c';c.fill();
  c.strokeStyle='#fff';c.lineWidth=2;c.stroke();
  const d=r*.38;
  c.beginPath();c.moveTo(x-d,y-d);c.lineTo(x+d,y+d);c.moveTo(x-d,y+d);c.lineTo(x+d,y-d);
  c.lineWidth=r*.26;c.stroke();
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
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if(!width || !height){chart=null;return false;}
    const d=density(width,height,1920*1080);
    // ResizeObserver also reports the first visible size after start().
    if(chart && width===w && height===h && d===ratio)return false;
    w=width;h=height;ratio=d;
    const pixelsX=Math.max(1,Math.round(w*d)),pixelsY=Math.max(1,Math.round(h*d));
    if(canvas.width!==pixelsX)canvas.width=pixelsX;
    if(canvas.height!==pixelsY)canvas.height=pixelsY;
    c.setTransform(ratio,0,0,ratio,0,0);
    c.lineCap=c.lineJoin='round';
    chart=layout(w,h,s.islands);
    const buffer=sheet(w,h,density(w,h,960*720),water);
    sea(buffer,w,h,s.seed,chart.ports,chart.k);
    chart.ports.forEach((port,i)=>{
      for(const j of neighbors(s,i)){
        if(i<j)channel(buffer,port,chart.ports[j],chart.k);
      }
    });
    water=buffer.canvas;
    return true;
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
  function draw(selected,target,tip,ripples,outcomes,reduced){
    if(!chart)return;
    const {wide,ports,k,horizontal,vertical}=chart;
    c.drawImage(water,0,0,w,h);
    const aimed=target>=0 && selected.some(i=>neighbors(s,i).includes(target));
    if(!aimed){
      for(const i of selected){
        for(const j of neighbors(s,i)){
          if(!selected.includes(j))channel(c,ports[i],ports[j],k,true);
        }
      }
    }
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
      arrow(c,ports[tip.from],ports[tip.to],k,'#fff79a');
    }
    if(selected.length){
      for(let i=0;i<ports.length;i++){
        if(i===target && (selected.length>1 || i!==selected[0])){
          if(aimed)ring(c,ports[i],k,'#fff');
          else blocked(c,ports[i],k);
        }else if(selected.includes(i)){
          ring(c,ports[i],k,'#ffef78');
          if(aimed && neighbors(s,i).includes(target))arrow(c,ports[i],ports[target],k,'#fffce7');
        }else if(!aimed && neighbors(s,i).some(j=>selected.includes(j))){
          ring(c,ports[i],k,'#efffff',true);
        }
      }
    }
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
  function start(state){
    s=state;tiles=[];chart=null;
    resize();
  }
  return {draw,hit,resize,start};
}
