import {campaignLength,lastOpenLevel,maxOpenSize,sizeRange} from './shared/campaign.js';
import {seededRandom} from './random.js';
export const faces = [
  {origin: [-1,-1,1], u: [1,0,0], v: [0,1,0], normal: [0,0,1], view: [0,0]},
  {origin: [1,-1,1], u: [0,0,-1], v: [0,1,0], normal: [1,0,0], view: [-Math.PI/2,0]},
  {origin: [1,-1,-1], u: [-1,0,0], v: [0,1,0], normal: [0,0,-1], view: [Math.PI,0]},
  {origin: [-1,-1,-1], u: [0,0,1], v: [0,1,0], normal: [-1,0,0], view: [Math.PI/2,0]},
  {origin: [-1,-1,-1], u: [1,0,0], v: [0,0,1], normal: [0,-1,0], view: [0,-Math.PI/2]},
  {origin: [-1,1,1], u: [1,0,0], v: [0,0,-1], normal: [0,1,0], view: [0,Math.PI/2]}
];
const steps = [[1,0], [-1,0], [0,1], [0,-1]];
const key = cell => cell.join(',');
const dot = (a,b) => a.reduce((sum,n,i) => sum + n*b[i],0);

export function world([face,x,y], size) {
  const {origin,u,v} = faces[face];
  return origin.map((n,i) => n + ((2*x+1)*u[i]+(2*y+1)*v[i])/size);
}

function neighbor([face,x,y], [dx,dy], size) {
  const nx = x+dx, ny = y+dy;
  if (nx >= 0 && ny >= 0 && nx < size && ny < size) return [face,nx,ny];
  const {u,v,normal} = faces[face];
  const outward = u.map((n,i) => n*dx+v[i]*dy);
  const next = faces.findIndex(side => dot(side.normal,outward) === 1);
  const side = faces[next];
  const center = world([face,x,y],size).map((n,i) =>
    n + (outward[i]-normal[i])/size - side.origin[i]);
  return [next,Math.floor(dot(center,side.u)*size/2),Math.floor(dot(center,side.v)*size/2)];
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

export {levelOpen,maxOpenSize,lastOpenLevel} from './shared/campaign.js';
export const cubeSizes=sizeRange(Array.from({length:46},(_,i)=>5+i));
export const originalCampaignSize = level => 5 + Math.round((level-1)*45/(campaignLength-1));
export function campaignSize(level) {
  if (level<=lastOpenLevel) return Math.min(maxOpenSize,originalCampaignSize(level));
  return maxOpenSize+1+Math.round((level-lastOpenLevel-1)*9/(campaignLength-lastOpenLevel-1));
}
export const sizeOpen=cubeSizes.allows;

function rayCells([face,x,y], [dx,dy], size) {
  const cells = [];
  for (x+=dx,y+=dy; x>=0 && y>=0 && x<size && y<size; x+=dx,y+=dy) cells.push([face,x,y]);
  return cells;
}

// Precompute cube neighbours once per board size; growth operates on cell IDs.
let topology;
function surface(size) {
  if (topology?.size===size) return topology;
  const area=size*size;
  const cells=Array.from({length:6*area},(_,i)=>[Math.floor(i/area),i%size,Math.floor(i/size)%size]);
  const index=([face,x,y])=>face*area+y*size+x;
  const adjacent=cells.map(cell=>steps.map(step=>index(neighbor(cell,step,size))));
  topology={size,cells,adjacent,index};
  return topology;
}

export function generate(size, seed, version=4) {
  const random=seededRandom(seed);
  const {cells,adjacent,index}=surface(size);
  const owner=new Int32Array(cells.length).fill(-1);
  const reserved=new Int32Array(cells.length).fill(-1);
  const counts=new Uint16Array(6);
  const frontier=Array.from({length:6},()=>new Set());
  const pieces=[];
  let edgeHeads=0;
  function place(path,direction,necessary=true) {
    const head=path.at(-1), id=pieces.length;
    pieces.push({id,goal:id===0,face:head[0],direction,path});
    for (const cell of path) {
      const i=index(cell);
      owner[i]=id;
      counts[cell[0]]++;
      frontier[cell[0]].delete(i);
    }
    for (const cell of rayCells(head,direction,size)) {
      const i=index(cell);
      reserved[i]=id;
      if (necessary && owner[i]<0) frontier[cell[0]].add(i);
    }
  }
  // Short seams link the goal to all six faces before free-form growth begins.
  const middle=1+random(size-2), last=size-1;
  place([[0,0,middle+1],[0,0,middle],[0,1,middle]],[1,0]);
  place([[0,2,middle],...Array.from({length:middle},(_,i)=>[0,2,middle-i-1]),[4,2,last],[4,2,last-1]],[0,-1]);
  place([[0,last,middle],[1,0,middle],[1,1,middle]],[1,0]);
  place([[1,last,middle],[2,0,middle],[2,1,middle]],[1,0]);
  place([[2,last,middle],[3,0,middle],[3,1,middle]],[1,0]);
  place([[2,2,middle],...Array.from({length:last-middle},(_,i)=>[2,2,middle+i+1]),[5,last-2,last],[5,last-2,last-1]],[0,-1]);

  function grow(required, limit) {
    // Prefer the emptier faces, with stochastic ties and a chance to cross edges.
    const order=[0,1,2,3,4,5].map(face=>({face,score:counts[face]+random(size)}))
      .sort((a,b)=>a.score-b.score).map(item=>item.face);
    const starts=required ? frontier.map(set=>Array.from(set)) : null;
    for (let attempt=0;attempt<limit;attempt++) {
      const face=order[attempt%6];
      if (required && !starts[face].length) continue;
      const start=required ? starts[face][random(starts[face].length)] : face*size*size+random(size*size);
      const available=i=>owner[i]<0 && (required || reserved[i]<0);
      if (!available(start)) continue;
      const path=[start];
      const length=4+random(Math.min(13,size+2));
      let previous=-1, run=0;
      while (path.length<length) {
        const options=[];
        const neighbors=adjacent[path.at(-1)];
        for (let d=0;d<4;d++) if (available(neighbors[d]) && !path.includes(neighbors[d]) && (previous!==d || run<3)) options.push(d);
        if (!options.length) break;
        const d=options[random(options.length)];
        run=previous===d ? run+1 : 1;
        previous=d;
        path.push(neighbors[d]);
      }
      while (path.length>=2) {
        const head=cells[path.at(-1)], neck=cells[path.at(-2)];
        if (head[0]===neck[0]) {
          const direction=[head[1]-neck[1],head[2]-neck[2]];
          // Backtrack past perimeter tips, leaving the rest of the path free to cross faces.
          const edge=head[1]===0 || head[1]===last || head[2]===0 || head[2]===last;
          if ((version===3 || !edge || edgeHeads*10<pieces.length) &&
              rayCells(head,direction,size).every(cell=>owner[index(cell)]<0)) {
            if (edge) edgeHeads++;
            place(path.map(i=>cells[i]),direction,required);
            return true;
          }
        }
        path.pop();
      }
    }
    return false;
  }
  const optionalTarget=Math.max(6,Math.round(size*size*.095));
  // Optional arrows have clear exits and never enter the reserved rays.
  let optional=0;
  while (optional<optionalTarget && grow(false,240)) optional++;
  const target=Math.ceil(optional*(1.8+random(110)/100));
  while (pieces.length-optional-1<target && grow(true,300)) { /* grow the goal tree */ }
  const required=pieces.length-optional-1;
  if (required/pieces.length<.60 || required/pieces.length>.80) return null;
  // Lengthen tails into open space. A tail may only introduce dependencies
  // on arrows that come later in the known solution order.
  const order=pieces.map(p=>p.id);
  for (let i=order.length-1;i>0;i--) {
    const j=random(i+1);
    [order[i],order[j]]=[order[j],order[i]];
  }
  for (let round=0;round<18;round++) {
    let changes=0;
    for (const id of order) {
      const piece=pieces[id];
      const necessary=id>0 && (id<6 || id>=6+optional);
      const next=adjacent[index(piece.path[0])].filter(i=>{
        const face=cells[i][0];
        return owner[i]<0 && counts[face]<size*size*.69 &&
          (reserved[i]<0 || (necessary && reserved[i]<id));
      });
      if (!next.length) continue;
      const i=next[random(next.length)], cell=cells[i];
      piece.path.unshift(cell);
      owner[i]=id;
      counts[cell[0]]++;
      changes++;
    }
    if (!changes) break;
  }
  // If a tail gets boxed in, an interior unit segment can make a two-cell
  // detour. Keep both endpoints, the head direction and the solution order.
  for (const id of order) {
    const piece=pieces[id], necessary=id>0 && (id<6 || id>=6+optional);
    for (let k=piece.path.length-3;k>=0;k--) {
      const [f,x,y]=piece.path[k], [g,u,v]=piece.path[k+1];
      if (f!==g || counts[f]>=size*size*.66) continue;
      const sign=random(2) ? 1 : -1;
      for (const side of [sign,-sign]) {
        const dx=(v-y)*side, dy=(x-u)*side;
        const bend=[[f,x+dx,y+dy],[f,u+dx,v+dy]];
        if (!bend.every(c=>c[1]>=0 && c[2]>=0 && c[1]<size && c[2]<size)) continue;
        if (!bend.every(c=>owner[index(c)]<0 && (reserved[index(c)]<0 || (necessary && reserved[index(c)]<id)))) continue;
        for (const c of bend) owner[index(c)]=id;
        counts[f]+=2;
        piece.path.splice(k+1,0,...bend);
        break;
      }
    }
  }
  const owners = new Map();
  const coverage = Array.from({length:6},()=>({cells:0,arrows:new Set()}));
  for (const piece of pieces) for (const cell of piece.path) {
    owners.set(key(cell),piece.id);
    coverage[cell[0]].cells++;
    coverage[cell[0]].arrows.add(piece.id);
  }
  if (coverage.some(side => side.cells < size*size*.60 || side.cells > size*size*.94 || side.arrows.size < 3)) return null;
  if (size>=12) {
    for (let side=0;side<6;side++) {
      const heads=pieces.filter(piece=>piece.face===side);
      const directions=new Set(heads.map(piece=>piece.direction.join(',')));
      if (directions.size<3) return null;
    }
  }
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

export {createPauseController} from './shared/pause.js';

// Fixed, verified seeds define the hundred campaign layouts.
const campaignSeeds = [
  606290984, 3260726745, 1620195210, 4274630971, 585954659, 993567901, 3648003662, 2007472127,
  366940592, 3021376353, 1380844818, 4035280579, 2394749044, 754217509, 3408653270, 4014944254,
  2374412719, 2782025961, 3388316945, 3795930187, 2155398652, 514867117, 1121158101, 1528771343,
  4183207104, 2542675569, 902144034, 3556579795, 1916048260, 275516725, 2929952486, 1289420951,
  3943856712, 2303325177, 662793642, 3317229403, 1676697868, 36166333, 2690602094, 1050070559,
  1656361543, 2063974785, 423443250, 3077879011, 1437347476, 4091783237, 2451251702, 810720167,
  3465155928, 1824624393, 184092858, 2838528619, 1197997084, 3852432845, 2211901310, 571369775,
  3225805536, 1585274001, 4239709762, 2599178227, 958646692, 3613082453, 1972550918, 332019383,
  2986455144, 1345923609, 4000359370, 2359827835, 719296300, 3373732061, 1733200526, 92668991,
  2747104752, 1106573217, 3761008978, 2120477443, 479945908, 3134381669, 1493850134, 4148285895,
  2507754360, 867222825, 3521658586, 1881127051, 240595516, 2895031277, 1254499742, 3908935503,
  2268403968, 627872433, 3282308194, 1641776659, 2248067643, 607536108, 1015149350, 3669585111,
  2029053576, 388522041, 3241635544, 1402426267,
];

export function makeLevel(level, version=4) {
  return freeLevel(campaignSize(level),campaignSeeds[level-1],version).layout;
}

export function freeLevel(size, startingSeed, version=4) {
  if (!Number.isInteger(size) || size<5 || size>50) throw new RangeError("Invalid cube size");
  const seed=startingSeed >>> 0;
  const attempts=seededRandom(seed);
  let layout=generate(size,seed,version);
  while (!layout) layout=generate(size,attempts(0x100000000),version);
  return {layout,seed};
}
