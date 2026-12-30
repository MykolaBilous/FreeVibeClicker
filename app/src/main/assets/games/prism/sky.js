import {seededRandom} from '../../random.js';

// Zenith, dusk, horizon, two ridgelines and the two ends of the solar disc.
const skies=[
  ['#100f35','#352368','#ab538b','#513575','#241d51','#ffcd91','#f76172'],
  ['#071934','#16405a','#348984','#225361','#102e48','#ffe49e','#eb9264'],
  ['#200d39','#542052','#bd526a','#672b64','#351942','#ffd3a6','#ff767c'],
  ['#090f34','#1c307a','#6462ab','#343577','#181b54','#a9e6ff','#9a87f7']
];

function layer(width,height){
  const canvas=document.createElement('canvas');
  canvas.width=width;
  canvas.height=height;
  return canvas.getContext('2d');
}

export function makeSky(width,height,theme=0){
  const [night,dusk,haze,far,near,light,coral]=skies[theme];
  const random=seededRandom(713+theme);
  const sky=layer(width,height);
  const unit=Math.min(width*.9,height),mid=height/2;
  const x=width*.66,y=mid-unit*.022,r=unit*.13;
  const gradient=sky.createLinearGradient(0,mid-unit*.48,0,mid+unit*.36);
  gradient.addColorStop(0,night);
  gradient.addColorStop(.43,dusk);
  gradient.addColorStop(.72,haze);
  gradient.addColorStop(1,near);
  sky.fillStyle=gradient;
  sky.fillRect(0,0,width,height);
  for(let i=0;i<Math.ceil(75*width/unit);i++){
    const sx=random(width),sy=mid+(random(650)-510)*unit/1000;
    const size=Math.max(1,(1+random(3))*unit*.001);
    sky.fillStyle=i%8 ? '#dadfff66' : '#fff3e5ad';
    sky.fillRect(sx,sy,size,size);
    if(i%8===0){
      sky.fillRect(sx-size,sy,size*3,size);
      sky.fillRect(sx,sy-size*2,size,size*5);
    }
  }
  const halo=sky.createRadialGradient(x,y,r*.7,x,y,r*2.8);
  halo.addColorStop(0,coral+'7d');
  halo.addColorStop(1,coral+'00');
  sky.fillStyle=halo;
  sky.fillRect(0,0,width,height);
  const sun=sky.createLinearGradient(x,y-r,x,y+r);
  sun.addColorStop(0,light);
  sun.addColorStop(1,coral);
  sky.save();
  sky.beginPath();
  sky.arc(x,y,r,0,Math.PI*2);
  sky.clip();
  sky.fillStyle=sun;
  sky.fillRect(x-r,y-r,r*2,r*.78);
  for(let i=0;i<8;i++) sky.fillRect(x-r,y+r*(i*.16-.2),2*r,r*(.14-i*.014));
  sky.restore();

  // Both mountain strips join at the same valley height on the wrap seam.
  const top=Math.floor(mid-unit*.12),bottom=Math.ceil(mid+unit*.36);
  function ridge(base,color,count,spires){
    const ctx=layer(width,bottom-top);
    const n=Math.ceil(count*width/unit),span=width/n;
    const floor=mid+unit*base-top;
    ctx.fillStyle=color;
    ctx.fillRect(0,Math.floor(floor),width,bottom-top);
    for(let i=0;i<n;i++){
      const left=i*span,right=(i+1)*span;
      const peak=left+span*(.22+random(56)/100);
      const rise=unit*(.03+random(113)/1000);
      if(spires && i%3===1){
        const w=unit*.015,h=rise+unit*(.05+random(96)/1000);
        ctx.fillStyle=color;
        ctx.fillRect(peak-w,floor-h,w*2,h);
        ctx.fillRect(peak-w*.45,floor-h-3*w,w*.9,4*w);
        ctx.fillStyle=light+'77';
        ctx.fillRect(peak-w,floor-h+w,w*2,w*.28);
      }
      ctx.beginPath();
      ctx.moveTo(left,floor);
      ctx.lineTo(peak,floor-rise);
      ctx.lineTo(right,floor);
      ctx.fillStyle=color;
      ctx.fill();
      ctx.lineTo(peak-span*.12,floor);
      ctx.lineTo(peak,floor-rise);
      ctx.fillStyle='#06092b36';
      ctx.fill();
    }
    return ctx.canvas;
  }
  const distant=ridge(.145,far,5,false),foreground=ridge(.235,near,4,true);
  function scroll(ctx,strip,distance){
    const shift=Math.round(distance)%width;
    ctx.drawImage(strip,-shift,top);
    if(shift) ctx.drawImage(strip,width-shift,top);
  }
  return (ctx,offset)=>{
    ctx.save();
    ctx.resetTransform();
    ctx.drawImage(sky.canvas,0,0);
    scroll(ctx,distant,offset*.047);
    scroll(ctx,foreground,offset*.115);
    ctx.restore();
  };
}
