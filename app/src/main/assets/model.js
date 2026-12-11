export const faces = [
  {origin: [-1,-1,1], u: [1,0,0], v: [0,1,0], normal: [0,0,1], view: [0,0]},
  {origin: [1,-1,1], u: [0,0,-1], v: [0,1,0], normal: [1,0,0], view: [-Math.PI/2,0]},
  {origin: [1,-1,-1], u: [-1,0,0], v: [0,1,0], normal: [0,0,-1], view: [Math.PI,0]},
  {origin: [-1,-1,-1], u: [0,0,1], v: [0,1,0], normal: [-1,0,0], view: [Math.PI/2,0]},
  {origin: [-1,-1,-1], u: [1,0,0], v: [0,0,1], normal: [0,-1,0], view: [0,-Math.PI/2]},
  {origin: [-1,1,1], u: [1,0,0], v: [0,0,-1], normal: [0,1,0], view: [0,Math.PI/2]}
];
const key = cell => cell.join(',');
const dot = (a,b) => a.reduce((sum,n,i) => sum + n*b[i],0);

export function world([face,x,y], size) {
  const {origin,u,v} = faces[face];
  return origin.map((n,i) => n + ((2*x+1)*u[i]+(2*y+1)*v[i])/size);
}

function clearRay([face,x,y], [dx,dy], occupied, size) {
  for (x+=dx,y+=dy; x>=0 && y>=0 && x<size && y<size; x+=dx,y+=dy) {
    if (occupied.has(key([face,x,y]))) return false;
  }
  return true;
}

export function canRelease(arrow, arrows, size) {
  const occupied = new Set(arrows.filter(other => other !== arrow && other.id !== arrow.id)
    .flatMap(other => other.path.map(key)));
  return clearRay(arrow.path.at(-1),arrow.direction,occupied,size);
}

export const campaignSize = level => 5 + Math.round((level-1)*45/99);

function rayCells([face,x,y], [dx,dy], size) {
  const cells = [];
  for (x+=dx,y+=dy; x>=0 && y>=0 && x<size && y<size; x+=dx,y+=dy) cells.push([face,x,y]);
  return cells;
}

// Unfold four adjacent faces into one strip. Independent lanes start in the
// goal's exit ray. Every following arrow covers the previous head's exit.
export function generate(size, seed) {
  const random = limit => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) % limit;
  };
  const pieces = [];
  const rotation = random(4), mirror = random(2) === 1;
  function transform([a,b,c]) {
    if (mirror) a=-a;
    for (let n=0;n<rotation;n++) [a,b]=[-b,a];
    return [a,b,c];
  }
  const orientations = faces.map(face => {
    const normal=transform(face.normal), u=transform(face.u), v=transform(face.v);
    const side=faces.findIndex(f=>dot(f.normal,normal)===1);
    const target=faces[side];
    return {side,xx:dot(u,target.u),xy:dot(v,target.u),yx:dot(u,target.v),yy:dot(v,target.v)};
  });
  function orient([face,x,y]) {
    const {side,xx,xy,yx,yy}=orientations[face];
    return [side,xx*x+xy*y+(xx+xy<0 ? size-1 : 0),yx*x+yy*y+(yx+yy<0 ? size-1 : 0)];
  }
  function place(path, direction) {
    const [face,x,y]=path.at(-1);
    const head=orient([face,x,y]);
    const behind=orient([face,x-direction[0],y-direction[1]]);
    const id=pieces.length;
    pieces.push({id,goal:id===0,face:head[0],path:path.map(orient),
      direction:[head[1]-behind[1],head[2]-behind[2]]});
  }
  function fold(x,row) {
    const band=Math.floor(row/size), y=row%size;
    if (band===0) return [0,x,y];
    if (band===1) return [5,x,y];
    if (band===2) return [2,size-1-x,size-1-y];
    return [4,x,y];
  }
  place([[0,0,0],[0,1,0]],[1,0]);
  for (let left=0;left<size;) {
    let width=left===0 ? 3+random(2) : 2+random(3);
    width=Math.min(width,size-left);
    if (size-left-width===1) width++;
    const right=left+width-1;
    let x=left===0 ? 2 : left, row=0;
    while (row<4*size) {
      const height=2+random(2+Math.floor(size/9));
      let end=Math.min(4*size-1,row+height-1);
      // Leave the next tail on the head's current face.
      if (end%size===size-1 && end<4*size-1) end++;
      if (end===4*size-2) end++;
      const path=[];
      for (;row<end;row++) {
        path.push(fold(x,row));
        const low = row===0 && left===0 ? 2 : left;
        let target=x-low>right-x ? low : right;
        if (width>2 && Math.abs(x-target)>1 && random(5)===0) target+=Math.sign(x-target);
        while (x!==target) {
          x+=Math.sign(target-x);
          path.push(fold(x,row));
        }
      }
      path.push(fold(x,row));
      const head=path.at(-1);
      place(path,[0,head[0]===2 ? -1 : 1]);
      row++;
    }
    left+=width;
  }
  const required=pieces.length-1;
  // Pack the two end faces with independent outward-facing arrows. A strip
  // occupies one or more rows. The two halves have separate exit edges.
  const minOptional=Math.max(6,Math.ceil(required/.8)-pieces.length);
  const maxOptional=Math.min(4*size,Math.floor(required/.6)-pieces.length);
  if (minOptional>maxOptional) return null;
  const optional=minOptional+random(maxOptional-minOptional+1);
  const counts=[1,2,1,2];
  for (let n=6;n<optional;n++) {
    const available=[0,1,2,3].filter(index=>counts[index]<size);
    counts[available[random(available.length)]]++;
  }
  for (let section=0;section<4;section++) {
    const face=section<2 ? 1 : 3, sign=section%2 ? 1 : -1;
    const edge=sign>0 ? size-1 : 0;
    const inner=sign>0 ? Math.floor(size/2) : Math.floor(size/2)-1;
    const cuts=Array.from({length:size-1},(_,i)=>i+1);
    for (let i=cuts.length-1;i>0;i--) {
      const j=random(i+1);
      [cuts[i],cuts[j]]=[cuts[j],cuts[i]];
    }
    let row=0;
    for (const end of [...cuts.slice(0,counts[section]-1).sort((a,b)=>a-b),size]) {
      const path=[];
      let x=(end-row)%2 ? inner : edge;
      for (;row<end;row++) {
        const target=x===inner ? edge : inner;
        path.push([face,x,row]);
        while (x!==target) { x+=Math.sign(target-x); path.push([face,x,row]); }
      }
      place(path,[sign,0]);
    }
  }
  const owners = new Map();
  const coverage = Array.from({length:6},()=>({cells:0,arrows:new Set()}));
  for (const piece of pieces) for (const cell of piece.path) {
    owners.set(key(cell),piece.id);
    coverage[cell[0]].cells++;
    coverage[cell[0]].arrows.add(piece.id);
  }
  if (coverage.some(side => side.cells < size*size*.6 || side.arrows.size < 3)) return null;
  const dependencies = pieces.map(piece => [...new Set(rayCells(piece.path.at(-1),piece.direction,size)
    .map(cell => owners.get(key(cell))).filter(id => id !== undefined && id !== piece.id))]);
  const needed = new Set();
  function visit(id) {
    for (const blocker of dependencies[id]) {
      if (needed.has(blocker)) continue;
      needed.add(blocker);
      visit(blocker);
    }
  }
  visit(0);
  // Reject a linear chain and check the actual board, including every folded tail.
  if (needed.size !== required || [...needed].filter(id => !dependencies[id].length).length < 2) return null;
  return {size,pieces,dependencies,required:[...needed]};
}

export function createPauseController(onChange) {
  const reasons = new Set();
  return {
    get paused() { return reasons.size > 0; },
    has(reason) { return reasons.has(reason); },
    set(reason, active) {
      if (reasons.has(reason) === active) return;
      if (active) reasons.add(reason);
      else reasons.delete(reason);
      onChange();
    }
  };
}

// Fixed, verified seeds define the hundred campaign layouts.
const campaignSeeds = [
  606290984, 3260726745, 1620195210, 4274630971, 585954659, 993567901, 3846681404, 4254294646,
  366940592, 3021376353, 1380844818, 4035280579, 2394749044, 754217509, 3408653270, 1768121735,
  127590200, 2782025961, 1141494426, 3795930187, 2155398652, 514867117, 3169302878, 1528771343,
  4183207104, 2542675569, 902144034, 3556579795, 1916048260, 275516725, 2929952486, 1289420951,
  3943856712, 2303325177, 662793642, 3317229403, 1676697868, 36166333, 2690602094, 1050070559,
  3704506320, 2063974785, 423443250, 3077879011, 1437347476, 4091783237, 2451251702, 810720167,
  3465155928, 1824624393, 184092858, 2838528619, 1197997084, 3852432845, 2211901310, 571369775,
  3225805536, 1585274001, 4239709762, 2599178227, 958646692, 3613082453, 1972550918, 332019383,
  2986455144, 1345923609, 4000359370, 2359827835, 719296300, 3373732061, 1733200526, 92668991,
  2747104752, 1106573217, 3761008978, 2120477443, 479945908, 3134381669, 1493850134, 4148285895,
  2507754360, 867222825, 3521658586, 1881127051, 240595516, 2895031277, 1254499742, 3908935503,
  2268403968, 627872433, 3282308194, 1641776659, 1245124, 2655680885, 1015149350, 3669585111,
  2029053576, 388522041, 3042957802, 1402426267,
];

export function makeLevel(level) {
  return generate(campaignSize(level),campaignSeeds[level-1]);
}

export function freeLevel(size, startingSeed) {
  let seed = startingSeed || 1;
  for (let attempt=0; attempt<50; attempt++) {
    const layout = generate(size,seed);
    if (layout) return {layout,seed};
    seed = (seed+2246822519)>>>0 || 1;
  }
  const index = campaignSeeds.findIndex((_,i)=>campaignSize(i+1)===size);
  return {layout:makeLevel(index+1),seed:campaignSeeds[index]};
}
