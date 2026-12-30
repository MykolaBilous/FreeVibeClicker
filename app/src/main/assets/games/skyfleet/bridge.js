import {clamp,rowDepth} from './model.js';

// The road narrows linearly in screen space. Project world depth through
// the same vanishing point for scenery, targets, arrow tips and touch input.
export function camera(w,h,unit){
  const wide=w>h;
  const span=Math.min(.96*w,1.56*h);
  const near=h*(wide ? .66 : .735);
  const range=near-Math.min(h*.135,76*unit);
  const k=wide ? 1.36 : .87;
  const slope=k/(1+k)/range;
  const rowHeight=Math.min(span*.042,(h-near-60*unit)/10);
  const scaleAt=y=>1+slope*(y-near);
  // Compress the last few metres of the approach on tall phones. This
  // puts an attacking swordsman within reach of the first rank.
  const close=clamp((h/w-1)*.72,0,.72);
  function Y(d){
    if(d<0) return near-d*rowHeight/rowDepth;
    const z=d*(1-close*(1-d)**2);
    return near-range*(1+k)*z/(1+k*z);
  }
  const scale=d=>scaleAt(Y(d));
  const X=(x,d=0)=>w/2+(x-.5)*span*scale(d);
  const aim=(x,y=near)=>.5+(x-w/2)/(span*scaleAt(clamp(y,0,near)));
  // Follow the trailing ranks. On the far road taps select a visible
  // target. Near the archers the drag uses a fixed width so a stationary
  // finger keeps its aim through the camera's movement.
  const controlSpan=span*.77;
  const pad=Math.ceil(span*.12);
  const pan=x=>clamp((.5-x)*span*.28,-pad,pad);
  function steerAt(x,y,offset){
    const drag=clamp((y/near-.57)/.24,0,1);
    const target=aim(x-offset,y);
    const control=.5+(x-w/2)/controlSpan;
    return target+(control-target)*drag;
  }
  return {w,h,span,near,range,scale,scaleAt,X,Y,aim,pan,pad,steerAt,controlSpan};
}

// Paint once per resize. Water beyond the original parapets uses overlapping
// strokes of light, with shorter, finer ripples towards the horizon.
function sea(c,w,h){
  const blue=c.createLinearGradient(0,0,0,h);
  blue.addColorStop(0,'#085e88');
  blue.addColorStop(.36,'#079ab5');
  blue.addColorStop(.82,'#26c9bc');
  blue.addColorStop(1,'#00698e');
  c.fillStyle=blue;c.fillRect(0,0,w,h);
  let seed=171;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(const color of ['#013e7833','#06eeea45','#92ffff68','#fffbdc92']){
    c.fillStyle=color;
    for(let i=0;i<900;i++){
      const x=w*rand(),y=h*rand(),s=(.35+y/h)*Math.min(w,h)*.032*rand();
      c.beginPath();
      c.moveTo(x-s,y+s*.23);c.lineTo(x,y-s*.11);
      c.lineTo(x+s,y-s*.23);c.lineTo(x-s*.35,y+s*.13);
      c.fill();
    }
  }
}

export function paintBridge(field,art,projection){
  const {w,h,span,near,scaleAt,pad}=projection;
  const c=field.getContext('2d');
  c.setTransform(field.width/(w+2*pad),0,0,field.height/h,0,0);
  sea(c,w+2*pad,h);
  c.translate(pad,0);
  const road=document.createElement('canvas');
  road.width=900;road.height=1599;
  const g=road.getContext('2d');
  g.drawImage(art.bridge,0,0,road.width,road.height);
  const depth=y=>y/h*scaleAt(h)/scaleAt(y);
  const bottom=depth(near)*road.height;
  for(const sign of [-1,1]){
    const x=450+sign*.275*626;
    const dim=g.createLinearGradient(x,0,x+sign*141,0);
    dim.addColorStop(0,'#58260b59');dim.addColorStop(.16,'#723d1a24');
    dim.addColorStop(1,'#753c0c32');
    g.fillStyle=dim;g.fillRect(x,0,sign*141,bottom);
    for(let y=bottom;y>0;y-=53) g.drawImage(art.border,x-7,y-53,14,54);
  }
  // Feather only the water along the sides. Keep the stone, braziers,
  // foliage and hanging banners of the original illustration.
  const fade=g.createLinearGradient(0,0,900,0);
  fade.addColorStop(0,'transparent');fade.addColorStop(.044,'black');
  fade.addColorStop(.956,'black');fade.addColorStop(1,'transparent');
  g.globalCompositeOperation='destination-in';
  g.fillStyle=fade;g.fillRect(0,0,900,1599);
  const fires=[];
  let source=0;
  for(let i=0;i<field.height;i++){
    const y=h*i/field.height;
    const next=depth(h*(i+1)/field.height)*road.height;
    const width=span*scaleAt(y)*900/626;
    c.drawImage(road,0,source,900,next-source,(w-width)/2,y,width,h/field.height+.04);
    for(const v of [259,707,1163]){
      if(v<source || v>=next) continue;
      for(const x of [127,770]) fires.push({x:w/2+width*(x/900-.5),y,width});
    }
    source=next;
  }
  const shade=c.createLinearGradient(0,0,0,h);
  shade.addColorStop(0,'#07264c95');shade.addColorStop(.23,'#21101b00');
  shade.addColorStop(.75,'#170a0500');shade.addColorStop(1,'#0123479c');
  c.fillStyle=shade;c.fillRect(-pad,0,w+2*pad,h);
  return fires;
}
