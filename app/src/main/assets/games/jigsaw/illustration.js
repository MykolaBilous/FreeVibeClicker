import {seededRandom} from '../../random.js';

// Record the illustration once in a 1000-unit square. A close-up, a loose
// piece and the full picture replay the same curves at their own resolution.
export function illustration(index,size,paint){
  const root=[];
  let list=root, transform=new DOMMatrix();
  const random=seededRandom(index+71235);
  const point=(x,y)=>[transform.a*x+transform.c*y+transform.e,transform.b*x+transform.d*y+transform.f];
  function at(x,y,scale,degrees,fn,scaleY=scale){
    const saved=transform;
    transform=transform.translate(x,y).rotate(degrees).scale(scale,scaleY);
    fn();
    transform=saved;
  }
  function gradient(x1,y1,x2,y2,...colors){
    return {ends:[...point(x1,y1),...point(x2,y2)],colors};
  }
  function record(outline,box,fill,stroke,width=1){
    const path=new Path2D();
    path.addPath(outline,transform);
    const {a,b,c,d}=transform;
    const pen=width*Math.sqrt(Math.abs(a*d-b*c));
    if(!box){
      const entry={path,fill,stroke,pen,x0:0,y0:0,x1:1000,y1:1000};
      list.push(entry);
      return entry;
    }
    const [x,y,w,h]=box;
    const [cx,cy]=point(x+w/2,y+h/2);
    const dx=(Math.abs(a*w)+Math.abs(c*h)+pen)/2+1;
    const dy=(Math.abs(b*w)+Math.abs(d*h)+pen)/2+1;
    const entry={path,fill,stroke,pen,x0:cx-dx,y0:cy-dy,x1:cx+dx,y1:cy+dy};
    list.push(entry);
    return entry;
  }
  function path(d,fill,stroke,width){
    return record(new Path2D(d),bounds(d),fill,stroke,width);
  }
  function clip(d,fn){
    const parent=list;
    list=path(d).children=[];
    fn();
    list=parent;
  }
  function ellipse(x,y,rx,ry,fill,stroke,width){
    const curve=new Path2D();
    curve.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    record(curve,[x-rx,y-ry,rx*2,ry*2],fill,stroke,width);
  }
  function circle(x,y,r,...style){ellipse(x,y,r,r,...style);}
  function rect(x,y,w,h,r,fill,stroke,width){
    const curve=new Path2D();
    if(!r) curve.rect(x,y,w,h);
    else if(curve.roundRect) curve.roundRect(x,y,w,h,r);
    else {
      const t=Math.min(r,w/2,h/2);
      curve.moveTo(x+t,y);
      curve.arcTo(x+w,y,x+w,y+h,t);
      curve.arcTo(x+w,y+h,x,y+h,t);
      curve.arcTo(x,y+h,x,y,t);
      curve.arcTo(x,y,x+w,y,t);
      curve.closePath();
    }
    record(curve,[x,y,w,h],fill,stroke,width);
  }
  paint({path,clip,ellipse,circle,rect,gradient,random,at},index);

  function ink(ctx,value){
    if(typeof value==='string') return value;
    if(!value.paint){
      value.paint=ctx.createLinearGradient(...value.ends);
      value.colors.forEach((color,i)=>value.paint.addColorStop(i/(value.colors.length-1),color));
    }
    return value.paint;
  }
  function draw(ctx,left,top,span){
    const unit=size/1000;
    const x0=left/unit,y0=top/unit,x1=x0+span/unit,y1=y0+span/unit;
    ctx.save();
    ctx.scale(unit,unit);
    ctx.lineCap=ctx.lineJoin='round';
    function visit(nodes){
      for(const shape of nodes){
        if(shape.x1<x0 || shape.x0>x1 || shape.y1<y0 || shape.y0>y1) continue;
        if(shape.children){
          ctx.save();
          ctx.clip(shape.path);
          visit(shape.children);
          ctx.restore();
          continue;
        }
        if(shape.fill){
          ctx.fillStyle=ink(ctx,shape.fill);
          ctx.fill(shape.path);
        }
        if(shape.stroke){
          ctx.strokeStyle=ink(ctx,shape.stroke);
          ctx.lineWidth=shape.pen;
          ctx.stroke(shape.path);
        }
      }
    }
    visit(root);
    ctx.restore();
  }
  return {draw,dispose(){root.length=0;}};
}

// Control points bound every quadratic/cubic segment. A loose box is fine
// for culling. If an author uses another SVG command, keep that path visible.
function bounds(d){
  const values=d.match(/[a-z]|-?(?:\d*\.)?\d+(?:e[-+]?\d+)?/gi);
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity,mode;
  for(let i=0;i<values.length;){
    const v=values[i++];
    if(isNaN(v)){
      if(!'MLQCHVZz'.includes(v)) return null;
      mode=v;
      continue;
    }
    if(mode!=='V'){
      x0=Math.min(x0,+v);x1=Math.max(x1,+v);
    }
    if(mode!=='H'){
      const y=mode==='V'?+v:+values[i++];
      y0=Math.min(y0,y);y1=Math.max(y1,y);
    }
  }
  return [x0,y0,x1-x0,y1-y0];
}
