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

export const campaignSize = level => 5 + Math.round((level-1)*45/99);

function rayCells([face,x,y], [dx,dy], size) {
  const cells = [];
  for (x+=dx,y+=dy; x>=0 && y>=0 && x<size && y<size; x+=dx,y+=dy) cells.push([face,x,y]);
  return cells;
}

// Grow an acyclic dependency graph. Each new required path intersects a ray
// already reachable from the goal, and its own head initially has a clear exit.
export function generate(size, seed) {
  const random = limit => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) % limit;
  };
  const pieces = [], occupied = new Set(), rays = new Set(), frontier = new Map();
  const required = 6 + Math.floor(size * size / 14) + random(size);
  const optional = Math.min(Math.floor(required / .60) - required - 1,
    Math.round(required * (0.30 + random(26)/100)));
  function place(path,direction) {
    const head = path.at(-1);
    const id = pieces.length;
    pieces.push({id, path, direction, face:head[0], goal:id === 0});
    for (const cell of path) {
      occupied.add(key(cell));
      frontier.delete(key(cell));
    }
    for (const cell of rayCells(head,direction,size)) {
      rays.add(key(cell));
      if (!occupied.has(key(cell))) frontier.set(key(cell),cell);
    }
  }
  const row = 1+random(size-2);
  place([[0,0,row+1],[0,0,row],[0,1,row]],[1,0]);
  // An edge-crossing blocker makes the neighbouring face relevant from move one.
  place([[0,size-2,row],[0,size-1,row],[1,0,row],[1,1,row],[1,1,row-1]],[0,-1]);
  while (pieces.length < required+optional+1) {
    const necessary = pieces.length <= required;
    const starts = necessary ? [...frontier.values()] : [];
    if (necessary && !starts.length) return null;
    let placed = false;
    for (let attempt=0;attempt<100 && !placed;attempt++) {
      const start = necessary ? starts[random(starts.length)] : [random(6),random(size),random(size)];
      const available = cell => !occupied.has(key(cell)) && (necessary || !rays.has(key(cell)));
      if (!available(start)) continue;
      const path=[start], used=new Set([key(start)]);
      const length=3+random(Math.min(18,size+2));
      for (let i=1;i<length;i++) {
        const options=steps.map(direction=>neighbor(path.at(-1),direction,size))
          .filter(cell=>available(cell) && !used.has(key(cell)));
        if (!options.length) break;
        const next=options[random(options.length)];
        path.push(next);
        used.add(key(next));
      }
      // Try shorter prefixes if a bend would leave the head facing a blocker.
      while (path.length>=2) {
        const head=path.at(-1), neck=path.at(-2);
        const direction=[head[1]-neck[1],head[2]-neck[2]];
        if (head[0]===neck[0] && clearRay(head,direction,occupied,size)) {
          place(path,direction);
          placed=true;
          break;
        }
        path.pop();
      }
    }
    if (!placed) return null;
  }
  const owners = new Map();
  for (const piece of pieces) for (const cell of piece.path) owners.set(key(cell),piece.id);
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
  804968726, 1808615194, 1620195210, 4274630971, 2634099436, 993567901, 3648003662, 2007472127,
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
