import {height,lowerBound} from './model.js';
import {ship,coin,saw} from './catalog.js';
import {makeSky} from './sky.js';

const palettes=[
  ['#100d31','#251752','#5730a3','#b082ff','#ffe1ff'],
  ['#061831','#0e3047','#155b74','#22d3bf','#c6fff5'],
  ['#200c34','#391541','#8b276d','#ff65aa','#ffddd4'],
  ['#0b1035','#181d63','#3344a1','#659aff','#b8f4ff']
];

// Rasterize the shared SVG artwork once. Rotation then only transforms bitmaps.
function sprite(art,ready){
  const sheet=document.createElement('canvas');
  sheet.width=sheet.height=128;
  const image=new Image();
  image.onload=()=>{
    sheet.getContext('2d').drawImage(image,0,0);
    ready();
  };
  image.src='data:image/svg+xml,'+encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 100 100" width="128" height="128">'+art+'</svg>');
  return sheet;
}

function line(ctx,color,width){
  ctx.lineWidth=width;
  ctx.strokeStyle=color;
  ctx.stroke();
}

// Cache a small window of the cavern. Adjacent tiles sample the same path
// and meet on exact pixel boundaries, including at fractional device scales.
function cavern(track,scale,colors,margin){
  const tileWidth=512;
  const tiles=new Map();
  const points=[{x:-2000,top:75,bottom:285},{x:-110,top:72,bottom:288},
    ...track.nodes,{x:track.finish+2200,top:12,bottom:348}];
  function paint(n){
    const tile=document.createElement('canvas');
    tile.width=tileWidth;
    tile.height=Math.ceil(height*scale)+2*margin;
    const ctx=tile.getContext('2d');
    ctx.setTransform(scale,0,0,scale,-n*tileWidth,margin);
    const begin=Math.max(0,lowerBound(points,(n*tileWidth-12)/scale)-1);
    const end=Math.min(points.length-1,lowerBound(points,((n+1)*tileWidth+12)/scale));
    ctx.lineJoin='round';
    for(const side of ['top','bottom']){
      const edge=side==='top' ? -margin/scale-2 : height+margin/scale+2;
      const dir=side==='top' ? -1 : 1;
      const wall=new Path2D();
      const a=points[begin];
      wall.moveTo(a.x,a[side]);
      for(let i=begin+1;i<=end;i++) wall.lineTo(points[i].x,points[i][side]);
      const fill=new Path2D(wall);
      fill.lineTo(points[end].x,edge);
      fill.lineTo(a.x,edge);
      const fade=ctx.createLinearGradient(0,edge,0,edge-dir*(margin/scale+70));
      fade.addColorStop(0,colors[0]);
      fade.addColorStop(.7,colors[1]);
      fade.addColorStop(1,colors[0]);
      ctx.fillStyle=fade;
      ctx.fill(fill);
      ctx.save();
      ctx.clip(fill);
      for(let i=begin;i<end;i++){
        const p=points[i],q=points[i+1];
        const x=p.x+(q.x-p.x)*.63;
        const y=(p[side]+q[side])/2+dir*58;
        ctx.beginPath();
        ctx.moveTo(p.x,p[side]);
        ctx.lineTo(q.x,q[side]);
        ctx.lineTo(x,y);
        ctx.lineTo(p.x,p[side]+dir*135);
        ctx.fillStyle=colors[0]+'bb';ctx.fill();
        ctx.beginPath();
        ctx.moveTo(p.x,p[side]);
        ctx.lineTo(q.x,q[side]);
        ctx.lineTo(x,y);
        ctx.fillStyle=colors[2];ctx.fill();
        ctx.beginPath();
        ctx.moveTo(p.x,p[side]);
        ctx.lineTo(x,y);
        ctx.lineTo(p.x+(q.x-p.x)*.23,p[side]+dir*40);
        ctx.fillStyle=colors[3]+'42';ctx.fill();
      }
      ctx.beginPath();
      const spacing=38;
      const start=Math.floor(n*tileWidth/scale/spacing)*spacing;
      for(let x=start;x<((n+1)*tileWidth)/scale;x+=spacing){
        const depth=(((x/spacing+111)*43)%97)/100;
        const y=edge-dir*(margin/scale*depth+10);
        ctx.moveTo(x-2,y);ctx.lineTo(x+2,y);
        ctx.moveTo(x,y-3);ctx.lineTo(x,y+3);
      }
      line(ctx,colors[3]+'68',1);
      ctx.restore();
      for(const [color,width] of [[colors[3]+'32',14],[colors[3],5],[colors[4],1.7]]){
        ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke(wall);
      }
    }
    return tile;
  }
  return (ctx,left,y)=>{
    const start=Math.floor(left/tileWidth);
    const end=Math.floor((left+ctx.canvas.width)/tileWidth);
    for(const n of tiles.keys()) if(n<start-1 || n>end+1) tiles.delete(n);
    for(let n=start;n<=end+1;n++){
      if(!tiles.has(n)) tiles.set(n,paint(n));
      if(n<=end) ctx.drawImage(tiles.get(n),n*tileWidth-left,y-margin);
    }
  };
}

function marker(ctx,x,finish){
  if(finish){
    ctx.fillStyle='#fefad8';
    ctx.fillRect(x-10,0,20,height);
    ctx.fillStyle='#351f59';
    for(let i=0;i<36;i++) ctx.fillRect(x-10*(i%2),i*10,10,10);
    return;
  }
  ctx.fillStyle='#36eeff36';ctx.fillRect(x-8,0,16,height);
  ctx.fillStyle='#79ffff';ctx.fillRect(x-1,0,2,height);
  for(const y of [36,height-36]){
    ctx.beginPath();
    ctx.moveTo(x-11,y);ctx.lineTo(x,y-16);ctx.lineTo(x+11,y);ctx.lineTo(x,y+16);
    ctx.closePath();ctx.fill();line(ctx,'#0d5c8d',3);
  }
}

export function renderer(canvas,ready){
  const ctx=canvas.getContext('2d',{alpha:false});
  const dart=sprite(ship,ready),gold=sprite(coin,ready),rotor=sprite(saw,ready);
  const gate=sprite('<path d="M-32-27-10 0-32 27M0-27 22 0 0 27" fill="none" stroke="#0c515d" stroke-width="21"/>'+
    '<path d="M-32-27-10 0-32 27M0-27 22 0 0 27" fill="none" stroke="#44ffec" stroke-width="12"/>',ready);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let sky,walls,scale,anchor,top,track,overview;
  function resize(s,route){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w || !h) return;
    const ratio=Math.min(devicePixelRatio,2,1920/Math.max(w,h));
    const width=Math.round(w*ratio),rows=Math.round(h*ratio);
    if(track===route && width===canvas.width && rows===canvas.height) return;
    track=route;
    canvas.width=width;canvas.height=rows;
    const theme=s.level ? Math.floor((s.level-1)/3)%4 : s.seed%4;
    scale=Math.min(width/376,(rows-ratio*(w>h ? 100 : 200))/height);
    scale=Math.max(scale,Math.min(width/376,rows/height*.54));
    anchor=Math.round(width*(w>h ? .24 : .2));
    top=Math.round((rows-height*scale)/2);
    sky=makeSky(width,rows,theme);
    walls=cavern(route,scale,palettes[theme],top+1);
    overview=null;
    if(top/ratio>=142 && w<h){
      const strip=document.createElement('canvas');
      strip.width=Math.round(width*.72);strip.height=Math.round(56*ratio);
      const pen=strip.getContext('2d');
      const u=strip.width/s.finish,v=strip.height/height;
      const y=rows-Math.round((top+72*ratio)/2);
      const left=(width-strip.width)/2;
      pen.beginPath();
      for(const p of route.nodes) pen.lineTo(p.x*u,p.y*v);
      line(pen,'#b7a6ff96',2*ratio);
      for(const x of route.beacons){
        pen.fillStyle='#6bfaff';
        pen.fillRect(x*u-ratio,6*ratio,2*ratio,44*ratio);
      }
      overview=()=>{
        ctx.drawImage(strip,left,y-strip.height/2);
        ctx.fillStyle='#ffebad';
        ctx.fillRect(left+strip.width,y-13*ratio,3*ratio,26*ratio);
        ctx.drawImage(dart,left+s.x*u-11*ratio,y+(s.y-height/2)*v-11*ratio,22*ratio,22*ratio);
      };
    }
  }
  function draw(s,trail,bursts,ending){
    if(!track) return;
    const offset=Math.round(s.x*scale);
    const left=(offset-anchor)/scale,right=left+canvas.width/scale;
    sky(ctx,reduced.matches ? 0 : offset);
    walls(ctx,offset-anchor,top);
    overview?.();
    ctx.save();
    ctx.setTransform(scale,0,0,scale,anchor-offset,top);
    ctx.lineJoin='round';ctx.lineCap='round';
    if(s.slow || (s.level===1 && !s.checkpoint)){
      const i=Math.max(0,lowerBound(track.nodes,s.x)-1);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(track.nodes[i].x,track.nodes[i].y);
      for(let j=i+1;j<track.nodes.length && track.nodes[j-1].x<right;j++){
        ctx.lineTo(track.nodes[j].x,track.nodes[j].y);
      }
      ctx.setLineDash([3,10]);line(ctx,s.slow ? '#adffff' : '#fff7ceab',3);
      ctx.restore();
    }
    for(const x of track.beacons) if(x>=left-12 && x<=right+12) marker(ctx,x,false);
    if(s.finish<=right+12) marker(ctx,s.finish,true);
    for(let i=lowerBound(track.coins,left-14);i<track.coins.length;i++){
      const p=track.coins[i];
      if(p.x>right+14) break;
      if(!s.taken.includes(i)) ctx.drawImage(gold,p.x-13,p.y-13,26,26);
    }
    for(const p of track.gates) if(p.x>=left-32 && p.x<=right+32) ctx.drawImage(gate,p.x-32,p.y-38,64,76);
    for(let i=lowerBound(track.saws,left-28);i<track.saws.length;i++){
      const p=track.saws[i],r=p.radius+1;
      if(p.x>right+28) break;
      ctx.save();
      ctx.translate(p.x,p.y);ctx.rotate(reduced.matches ? 0 : s.x*.021);
      ctx.drawImage(rotor,-r,-r,r*2,r*2);ctx.restore();
    }
    const x=s.x+ending*ending*(right-s.x+40);
    ctx.beginPath();
    for(const p of trail) ctx.lineTo(p.x,p.y);
    ctx.lineTo(s.x,s.y);
    if(ending) ctx.lineTo(x,s.y);
    line(ctx,s.boost ? '#ffb72650' : '#00ffe63d',16);
    line(ctx,s.boost ? '#ffb42e' : '#17ebeb',8);
    line(ctx,'#edffff',3);
    if(!s.lost){
      ctx.save();
      ctx.translate(x,s.y);
      ctx.rotate((s.up ? -1 : 1)*Math.PI/4*(1-ending));
      ctx.drawImage(dart,-19,-19,38,38);
      ctx.restore();
    }
    for(const p of bursts){
      ctx.globalAlpha=1-p.age;
      ctx.fillStyle=p.color;
      for(let i=0;i<9;i++){
        const angle=i*2.4,dist=(20+i*3)*p.age;
        ctx.fillRect(p.x+Math.cos(angle)*dist-2,p.y+Math.sin(angle)*dist-2,4,4);
      }
    }
    ctx.restore();
  }
  return {draw,resize};
}
