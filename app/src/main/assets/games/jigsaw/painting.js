// Trace zero-crossings of a local luminance residual, while keeping the
// two colors on each side continuous. The paths give sharp shapes without
// quantizing every local shade to a palette index.
export function painting(image,sx,sy,w,h,n){
  function plane(size){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=size;
    return canvas.getContext('2d');
  }
  // Only trace close-ups. Four extra source pixels on each side cover
  // neighboring colors, curves and the tips of strokes across piece edges.
  const limit=220,padding=4,extent=limit+2*padding;
  const side=Math.round(w),count=side*side;
  const base=plane(side),light=plane(extent),dark=plane(extent);
  base.drawImage(image,sx,sy,w,h,0,0,side,side);
  const pixels=base.getImageData(0,0,side,side).data;
  base.canvas.width=0;
  const lum=new Float32Array(count),field=new Float32Array(count);
  const hi=new ImageData(side,side),lo=new ImageData(side,side);
  for(let i=0;i<count;i++) lum[i]=pixels[i*4]*.32+pixels[i*4+1]*.52+pixels[i*4+2]*.16;
  // Cache the two color estimates by source pixel. A pan, a tray page
  // and a lifted tile often need the same neighborhood.
  const weights=[1,3,4,3,1];
  function separate(left,top,size){
    for(let y=top;y<top+size;y++) for(let x=left;x<left+size;x++){
      const index=y*side+x,v=index*4;
      if(hi.data[v+3]) continue;
      let avg=0,sq=0,r=0,g=0,b=0,cr=0,cg=0,cb=0;
      for(let j=-2;j<=2;j++){
        const row=Math.min(side-1,Math.max(0,y+j))*side,m=weights[j+2];
        for(let k=-2;k<=2;k++){
          const u=row+Math.min(side-1,Math.max(0,x+k)),p=u*4;
          const weight=m*weights[k+2]/144,L=lum[u],l=L*weight;
          avg+=l;sq+=l*L;
          r+=pixels[p]*weight;cr+=pixels[p]*l;
          g+=pixels[p+1]*weight;cg+=pixels[p+1]*l;
          b+=pixels[p+2]*weight;cb+=pixels[p+2]*l;
        }
      }
      const variance=Math.max(0,sq-avg*avg);
      const a=field[index]=lum[index]-avg,amp=Math.sqrt(variance);
      const strength=.84*variance/(variance+125);
      const pos=Math.max(0,amp*.94-a)*strength/(variance+8);
      const neg=Math.max(0,amp*.94+a)*strength/(variance+8);
      cr-=r*avg;cg-=g*avg;cb-=b*avg;
      hi.data[v]=pixels[v]+pos*cr;
      hi.data[v+1]=pixels[v+1]+pos*cg;
      hi.data[v+2]=pixels[v+2]+pos*cb;
      lo.data[v]=pixels[v]-neg*cr;
      lo.data[v+1]=pixels[v+1]-neg*cg;
      lo.data[v+2]=pixels[v+2]-neg*cb;
      hi.data[v+3]=lo.data[v+3]=255;
    }
    light.putImageData(hi,-left,-top,left,top,size,size);
    dark.putImageData(lo,-left,-top,left,top,size,size);
  }
  // Marching squares. A negative border closes loops at the crop edge.
  // Each sample owns the two edges to its right and below it.
  const capacity=(extent+2)**2;
  const values=new Float32Array(capacity);
  const first=new Int32Array(capacity*2),second=new Int32Array(capacity*2);
  function contours(left,top,size){
    const width=size+2,count=width*width;
    values.fill(-1e-4,0,count);
    first.fill(-1,0,count*2);
    second.fill(-1,0,count*2);
    for(let y=1;y<=size;y++){
      const start=(y+top-1)*side+left;
      for(let x=1;x<=size;x++){
        const i=start+x-1;
        values[y*width+x]=field[i]*.6+.1*(
          field[i-(x>1?1:0)]+field[i+(x<size?1:0)]+field[i-(y>1?side:0)]+field[i+(y<size?side:0)]);
      }
    }
    function link(a,b){
      if(first[a]<0) first[a]=b;else second[a]=b;
      if(first[b]<0) first[b]=a;else second[b]=a;
    }
    for(let y=0;y<width-1;y++) for(let x=0;x<width-1;x++){
      const i=x+y*width,j=i+width;
      const a=values[i],b=values[i+1],c=values[j+1],d=values[j];
      const flag=(a>0)+2*(b>0)+4*(c>0)+8*(d>0);
      const t=2*i,l=t+1,r=t+3,f=2*j;
      switch(flag){
        case 1:case 14:link(t,l);break;
        case 2:case 13:link(t,r);break;
        case 3:case 12:link(l,r);break;
        case 4:case 11:link(r,f);break;
        case 6:case 9:link(t,f);break;
        case 7:case 8:link(l,f);break;
        case 5:case 10:
          if(a*c>b*d){link(t,r);link(f,l);}
          else{link(t,l);link(f,r);}
      }
    }
    const path=new Path2D();
    // Build in small batches. Appending thousands of curves directly to
    // a single growing Path2D gets expensive on mobile Chromium.
    let section=new Path2D(),points=0;
    for(let start=0;start<2*count;start++){
      if(first[start]===-1) continue;
      let current=start,previous=-1,ax,ay,px,py,mx,my;
      do{
        const i=current>>1,vertical=current&1;
        const t=values[i]/(values[i]-values[i+(vertical?width:1)]);
        const x=i%width-.5+(vertical?0:t);
        const y=Math.floor(i/width)-.5+(vertical?t:0);
        if(current===start){ax=x;ay=y;}
        else if(previous===start) section.moveTo(mx=(px+x)/2,my=(py+y)/2);
        else section.quadraticCurveTo(px,py,(px+x)/2,(py+y)/2);
        px=x;py=y;points++;
        const next=previous===first[current]?second[current]:first[current];
        first[current]=-1;
        previous=current;
        current=next;
      }while(current!==start);
      section.quadraticCurveTo(px,py,(px+ax)/2,(py+ay)/2);
      section.quadraticCurveTo(ax,ay,mx,my);
      section.closePath();
      if(points>=512){
        path.addPath(section);
        section=new Path2D();
        points=0;
      }
    }
    if(points) path.addPath(section);
    return path;
  }
  // Align tapered marks with the dominant local direction. Use absolute
  // picture coordinates for all decisions, including the stroke jitter.
  function strokes(ctx,left,top,size,span){
    const ink=Array.from({length:6},()=>new Path2D());
    const endX=Math.min(left+size,side-2),endY=Math.min(top+size,side-2);
    for(let y=Math.max(2,top);y<endY;y++) for(let x=Math.max(2,left);x<endX;x++){
      const id=y*side+x;
      let xx=0,xy=0,yy=0;
      for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++){
        const p=id+j*side+i;
        const gx=lum[p+1]-lum[p-1],gy=lum[p+side]-lum[p-side];
        xx+=gx*gx; yy+=gy*gy; xy+=gx*gy;
      }
      let bits=Math.imul(id+201,0x21f0aaad);
      bits=Math.imul(bits^(bits>>>16),0x735a2d97);
      bits^=bits>>>15;
      const intensity=Math.min(1,Math.sqrt(xx+yy)/200);
      const coherence=Math.hypot(xx-yy,2*xy)/(xx+yy+170);
      const tone=lum[id],lift=field[id];
      const weight=Math.min(1,Math.abs(lift)*.11+coherence*.9);
      if(weight<.19) continue;
      const a=(Math.atan2(2*xy,xx-yy)+Math.PI)*.5+((bits&255)/255-.5)*(.38-.30*intensity);
      const tx=Math.cos(a),ty=Math.sin(a);
      const length=(.8+((bits>>>8)&255)*.007)*(1-.45*intensity);
      const width=.08+((bits>>>16)&255)*.0011;
      const cx=x+.5+((bits>>>4&255)/255-.5),cy=y+.5+((bits>>>24)/255-.5);
      const curve=((bits>>>12&255)/255-.5)*.86;
      const light=lift+(bits%33)*.22>0;
      const alpha=Math.min(1,weight*(light?tone:255-tone)/105);
      if(alpha<.17) continue;
      const brush=ink[(light?3:0)+Math.min(2,Math.floor(alpha*3))];
      const ax=cx-length*tx,ay=cy-length*ty,bx=cx+length*tx,by=cy+length*ty;
      brush.moveTo(ax,ay);
      brush.quadraticCurveTo(cx-ty*(width+curve),cy+tx*(width+curve),bx,by);
      brush.quadraticCurveTo(cx+ty*(width-curve),cy-tx*(width-curve),ax,ay);
    }
    ctx.save();
    ctx.globalAlpha=Math.min(1,(112-span)/35);
    ['#32101c09','#32101c12','#32101c1b','#fff7d90c','#fff7d917','#fff7d925'].forEach((color,i)=>{
      ctx.fillStyle=color;
      ctx.fill(ink[i]);
    });
    ctx.restore();
  }
  function closeup(ctx,left,top,span){
    const original=()=>ctx.drawImage(image,sx,sy,w,h,0,0,side,side);
    // In small tray slots the source already has enough resolution.
    if(span>=limit || ctx.canvas.width/span<1.75) return original();
    const size=Math.min(side,Math.ceil(span)+2*padding);
    const offset=v=>Math.min(side-size,Math.max(0,Math.floor(v)-padding));
    const x=offset(left),y=offset(top);
    separate(x,y,size);
    ctx.save();
    ctx.translate(x,y);
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(dark.canvas,0,0,size,size,0,0,size,size);
    ctx.clip(contours(x,y,size),'evenodd');
    ctx.drawImage(light.canvas,0,0,size,size,0,0,size,size);
    ctx.restore();
    if(span>112){
      ctx.globalAlpha=(span-112)/(limit-112);
      original();
    }else if(ctx.canvas.width/span>=3) strokes(ctx,x,y,size,span);
  }
  function draw(ctx,left,top,span){
    const unit=n/side;
    ctx.save();
    ctx.scale(unit,unit);
    closeup(ctx,left/unit,top/unit,span/unit);
    ctx.restore();
  }
  return {draw,dispose(){dark.canvas.width=light.canvas.width=0;}};
}
