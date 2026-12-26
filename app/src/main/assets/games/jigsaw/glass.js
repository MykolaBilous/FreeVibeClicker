import {pictures} from './art.js';
import {seededRandom} from '../../random.js';

// Enamel inlays. All paths are local to one pane, never to a puzzle piece.
const inlays=[
  'M0 -32Q4 -5 26 0Q4 5 0 32Q-4 5 -26 0Q-4 -5 0 -32Z',
  'M0 -31L21 0L0 31L-21 0ZM0 -15L-9 0L0 15L9 0Z',
  'M0 0C-38 -40 -12 -41 0 -11C12 -41 38 -40 0 0C38 40 12 41 0 11C-12 41 -38 40 0 0Z',
  'M0 0C-34 13 -34 -13 0 0C-13 -34 13 -34 0 0C34 -13 34 13 0 0C13 34 -13 34 0 0',
  'M-10 28Q-30 -14 21 -28Q30 14 -10 28L11 -15Z',
  'M0 -22A22 22 0 1 0 .1 -22ZM0 -13A13 13 0 1 1 -.1 -13Z',
  'M0 -32L9 -10L29 -7L14 7L19 27L0 17L-19 27L-14 7L-29 -7L-9 -10Z',
  'M14 -24A25 25 0 1 0 14 24Q-17 0 14 -24Z'
];
const clamp=(x,max)=>Math.max(0,Math.min(max,x));
const pitch=Math.sqrt(3)/2;

// A warped hexagonal mesh. Neighbours reference the exact same vertices.
// Both palette and geometry depend on the picture, never on the camera.
export function glass(image,pictureIndex,size){
  const {col,row,columns}=pictures[pictureIndex];
  const w=image.naturalWidth/columns,h=image.naturalHeight/2;
  const src=[col*w+4,row*h+4,w-8,h-8];
  const random=seededRandom(1971+pictureIndex);
  // Around three to five panes across a large piece. Three extra rows
  // on every side account for the displaced vertices and border cutouts.
  const count=Math.min(141,Math.max(78,size*4));
  const stride=count+6, rows=Math.ceil(count/pitch)+6;
  const vertices=new Float32Array(stride*rows*4);
  const motifs=inlays.map(d=>new Path2D(d));
  const choices=new Uint8Array(stride*rows);
  for(let j=0;j<rows;j++) for(let i=0;i<stride;i++){
    const id=j*stride+i;
    choices[id]=random(256);
    for(let k=0;k<2;k++){
      const x=i-3+(j%2)*.5,y=(j-3+(k?2/3:-2/3))*pitch;
      const index=4*id+k*2;
      vertices[index]=x+.62*Math.sin(y*.53+x*.14)+random(320)*.001-.16;
      vertices[index+1]=y+.67*Math.cos(x*.49-y*.18)+random(320)*.001-.16;
    }
  }

  // Read only the selected picture once. Its colours carry through to
  // the seams, panes and facets at any scale without storing a 20× bitmap.
  const canvas=document.createElement('canvas');
  const side=canvas.width=canvas.height=count*3;
  const sample=canvas.getContext('2d',{willReadFrequently:true});
  sample.imageSmoothingQuality='medium';
  sample.drawImage(image,...src,0,0,side,side);
  const pixels=sample.getImageData(0,0,side,side).data;
  canvas.width=0;
  const palette=new Map();
  const lights=[24,9,-9,-16,-4,13];
  function color(x,y,delta){
    const px=clamp(Math.floor(x*3),side-1),py=clamp(Math.floor(y*3),side-1);
    const p=4*(px+side*py);
    return 'rgb('+(pixels[p]+delta)+','+(pixels[p+1]+delta)+','+(pixels[p+2]+delta)+')';
  }

  // Sample the centre of each triangular face and apply fixed directional
  // light. Retain only a few views of colour strings during long games.
  function facets(ctx,id,x,y,points,focus){
    let colors=palette.get(id);
    if(!colors){
      const delta=choices[id]%19-9;
      colors=[color(x,y,delta)];
      for(let k=0;k<6;k++){
        const a=k*2,b=(a+2)%12;
        colors.push(color((x+points[a]+points[b])/3,(y+points[a+1]+points[b+1])/3,lights[k]+delta));
      }
      if(palette.size>=4096) palette.clear();
      palette.set(id,colors);
    }
    ctx.globalAlpha=focus*.6;
    ctx.beginPath();
    for(let a=0;a<12;a+=2) ctx.lineTo(points[a],points[a+1]);
    ctx.fillStyle=colors[0];
    ctx.fill();
    ctx.globalAlpha=focus*.72;
    for(let k=0;k<6;k++){
      const a=k*2,b=(a+2)%12;
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.lineTo(points[a],points[a+1]);
      ctx.lineTo(points[b],points[b+1]);
      ctx.fillStyle=colors[k+1];
      ctx.fill();
    }
  }

  function draw(ctx,left,top,span){
    const unit=size/count, across=span/unit;
    const px=ctx.getTransform().a*unit;
    const x0=Math.max(1,Math.floor(left/unit)+1),x1=Math.min(stride-1,Math.ceil((left+span)/unit)+5);
    const y0=Math.max(1,Math.floor(top/unit/pitch)+1),y1=Math.min(rows-1,Math.ceil((top+span)/unit/pitch)+5);
    ctx.drawImage(image,...src,0,0,size,size);
    ctx.save();
    ctx.scale(unit,unit);
    ctx.lineJoin='round';
    // In the overview neighbouring facets are only a pixel or two apart.
    // Keep the painting and inlays, then resolve the glass as we zoom in.
    const focus=Math.max(0,Math.min(1,(34-across)/12,(px-7)/6));
    const points=new Float32Array(12);
    const lines=new Path2D(), lightside=new Path2D(), darkside=new Path2D();
    for(let j=y0;j<y1;j++) for(let i=x0;i<x1;i++){
      const id=j*stride+i;
      const right=id+(j%2);
      const indices=[id*4,(right-stride)*4+2,(right+stride)*4,id*4+2,(right+stride-1)*4,(right-stride-1)*4+2];
      let x=0,y=0;
      for(let k=0;k<6;k++){
        const p=indices[k];
        x+=points[k*2]=vertices[p];
        y+=points[k*2+1]=vertices[p+1];
      }
      x/=6;y/=6;
      const token=choices[id];
      // Each edge belongs to two panes, so trace only the right half.
      lines.moveTo(points[0],points[1]);
      for(let a=2;a<=6;a+=2) lines.lineTo(points[a],points[a+1]);
      if(focus>0){
        facets(ctx,id,x,y,points,focus);
      }
      if(focus<1){
        lightside.moveTo(x,y);
        darkside.moveTo(x,y);
        for(let a=0;a<=4;a+=2){
          lightside.lineTo(points[a],points[a+1]);
          darkside.lineTo(points[a+6],points[a+7]);
        }
      }
      if(token<56){
        ctx.save();
        ctx.globalAlpha=Math.min(1,px/13);
        ctx.translate(x,y);
        ctx.rotate(token*.91);
        ctx.scale(.01,.01);
        const drawing=motifs[token%motifs.length];
        ctx.lineWidth=5;
        ctx.strokeStyle='#392336a8';
        ctx.stroke(drawing);
        ctx.fillStyle=token%3?'#ffe9a6':'#b8f5ef';
        ctx.fill(drawing,'evenodd');
        ctx.restore();
      }
    }
    if(focus<1){
      ctx.globalAlpha=1-focus;
      ctx.fillStyle='#fffcc328';
      ctx.fill(lightside);
      ctx.fillStyle='#27043921';
      ctx.fill(darkside);
    }
    ctx.globalAlpha=1;
    ctx.strokeStyle='#30172a85';
    ctx.lineWidth=.028;
    ctx.stroke(lines);
    ctx.restore();
  }
  return {draw,dispose(){palette.clear();}};
}
