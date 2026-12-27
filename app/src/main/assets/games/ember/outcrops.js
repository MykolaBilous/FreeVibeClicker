import {seededRandom} from '../../random.js';

// Stone and coral overlays share the exact same paths in the map selector
// and the cached, reversible obstacle sprites. Coordinates use a 100² tile.
const obelisk=[
  ['M17 82 51 71 98 79 61 98 20 93Z','#1e102cc9'],
  ['M29 67 36 27 63 4 80 27 85 81 57 93 23 81Z','#29131e','#260f19',4],
  ['M36 27 63 4 80 27 58 37Z','#ffbb35'],
  ['M36 27 63 4 58 37Z','#ffe198'],
  ['M41 26 61 10 58 32Z','#db8b33'],
  ['M49 25 58 17 56 28Z','#ffeeb1'],
  ['M62 32 65 12 76 27Z','#ba5822'],
  ['M58 37 80 27 84 73 58 84Z','#823d2c'],
  ['M36 27 58 37 58 84 28 72 32 54 37 53 33 49Z','#d98a38'],
  ['M39 33 55 40 54 76 34 69Z','#683120','#ffe09a',1.3],
  ['M61 39 77 32 81 69 61 78Z','#502133','#c77c33',1.2],
  ['M36 27 58 37 80 27M58 37V82M28 72 58 84 84 73','none','#fff08f',2],
  ['M36 30 58 40 80 30M29 68 58 80 83 69','none','#532225',1.8],
  ['M39 49 46 40 54 54 45 62Z','#1dc7bd','#ed9625',1.6],
  ['M39 49 46 40 45 52 54 54Z','#bdffff'],
  ['M40 64 51 68M65 45 74 41 69 58 76 54M65 64 75 60M65 69 75 65','none','#eda644',2],
  ['M27 71 58 83 84 72 90 81 58 94 21 81Z','#a55a2c','#361d1e',1.8],
  ['M27 71 58 83 58 88 24 76Z','#edb45a'],
  ['M58 83 84 72 90 81 58 94Z','#643121'],
  ['M14 79 27 75 37 80 39 85 27 90 12 85Z','#a85625','#392027',1.8],
  ['M14 79 27 75 37 80 25 83Z','#ffd789'],
  ['M79 82 89 79 94 84 84 90 76 87Z','#764129','#271c24',1.8],
  ['M79 82 89 79 94 84 84 85Z','#ebab4f'],
  ['M32 55 42 55 33 58M82 49 72 44 76 44 81 40M60 81 57 68 57 57 62 70','#39131c']
];
const coral=[];
function branch(path,size,shade,mid,tip){
  coral.push([path,'none','#241833',size+2],[path,'none',shade,size],
    [path,'none',mid,size*.67],[path,'none',tip,size*.22]);
}
branch('M49 80C43 65 21 41 30 18M32 56Q11 57 11 36M27 39Q15 37 17 22M28 45Q41 44 40 28',8,
  '#602250','#cc5898','#f6a1d3');
branch('M43 81Q66 47 58 12M55 56Q83 47 79 21M59 36Q44 29 46 17M78 39Q91 34 90 26',10,
  '#88243d','#ff684b','#ffbc72');
branch('M79 28Q69 23 71 12M30 33Q38 27 36 17M11 41 18 46M46 66 43 55M58 23 65 18M76 45 87 44',4,
  '#962954','#fb5d62','#ffd490');
branch('M50 89Q58 69 74 65Q84 63 88 52M71 66Q82 69 86 74M56 78Q63 75 68 77M40 83Q37 67 19 68M32 72 30 64',6,
  '#0b4e72','#1eaaa5','#d2efdb');
for(const [x,y] of [[46,17],[58,11],[79,21],[90,26],[14,76],[24,61],[72,88],[79,82]]){
  coral.push(['M'+x+' '+y+'m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0','#fff1bf','#e79154',1.2]);
}
const extra={dunes:{base:1,paths:obelisk},reef:{base:4,paths:coral}};

export function landscapeIcon(landmarks,map,index){
  const motif=extra[map];
  if(!motif) return landmarks.icon(Math.max(0,index));
  return landmarks.icon(motif.base)+'<g stroke-linecap="round" stroke-linejoin="round">'+
    motif.paths.map(([path,fill,stroke='none',width=0])=>
      `<path d="${path}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`).join('')+'</g>';
}

export function outcrop(cache,map,index,flip){
  const motif=extra[map],key='landmark'+index+(flip?'L':'');
  if(cache[key] || !motif) return cache[key];
  const base=cache['landmark'+motif.base];
  if(!base) return;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=base.width;
  const ctx=canvas.getContext('2d'),scale=canvas.width/100;
  ctx.setTransform(flip?-scale:scale,0,0,scale,flip?canvas.width:0,0);
  ctx.drawImage(base,0,0,100,100);
  ctx.globalCompositeOperation='source-atop';
  ctx.fillStyle=map==='reef'?'#0c7fd480':'#d9862f61';
  ctx.fillRect(0,0,100,100);
  ctx.globalCompositeOperation='source-over';
  ctx.lineJoin=ctx.lineCap='round';
  for(const [path,fill,stroke,width] of motif.paths){
    const p=new Path2D(path);
    if(fill!=='none'){ctx.fillStyle=fill;ctx.fill(p);}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(p);}
  }
  // Wear and grain are only needed at game scale. Borrow surface detail
  // from the rock underneath to match the existing painted landmarks.
  ctx.globalCompositeOperation='multiply';
  ctx.globalAlpha=.49;
  ctx.drawImage(base,0,0,100,100);
  ctx.globalCompositeOperation='source-atop';
  const rand=seededRandom(440+index);
  for(let i=0;i<660;i++){
    const x=rand(100),y=rand(100);
    ctx.fillStyle=i%3?'#29142996':'#fffacfcb';
    ctx.fillRect(x,y,.5+.5*rand(5),.35+.4*rand(3));
  }
  return cache[key]=canvas;
}
