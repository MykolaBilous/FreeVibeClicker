import {campaignLength,campaignStage,sizeRange,maxOpenSize} from '../../shared/campaign.js';
import {seededRandom} from '../../random.js';
import {names} from './locales.js';

export const shelfSizes = Array.from({length:24},(_,i)=>4+2*i);
export const shopSizes=sizeRange(shelfSizes,maxOpenSize-1);
export const visibleRows=3;
export const shelfCount = level => campaignStage(level,shopSizes);
export {campaignLength as lastLevel};
export function freeDeal(size,seed) {
  if (!shelfSizes.includes(size)) throw new RangeError('Invalid shelf count');
  return shuffle(size-1,seed,seed);
}

function shuffle(kinds,seed,offset) {
  const random = seededRandom(seed);
  // Retain the original nine-item rotation for existing free-play seeds.
  const variety = kinds<=9 ? 9 : 21;
  const slots = Array.from({length: kinds*3}, (_, i) => 1 + (i % kinds + offset) % variety);
  // Keep one spare shelf. Even a completely scattered triple can be collected there.
  function mix() {
    for (let i=slots.length-1;i>0;i--) {
      const j=random(i+1);
      [slots[i],slots[j]]=[slots[j],slots[i]];
    }
  }
  mix();
  // Keep seed compatibility on the original sizes. Large layouts with repeated
  // products repair each ready-made triple instead of retrying the whole board.
  const triple = i => slots[i]===slots[i+1] && slots[i]===slots[i+2];
  if (kinds<=21) {
    while (slots.some((_,i)=>i%3===0 && triple(i))) mix();
  } else {
    for (let i=0;i<slots.length;i+=3) {
      if (!triple(i)) continue;
      const j=slots.findIndex((item,j)=>item!==slots[i] && !slots.slice(j-j%3,j-j%3+3).includes(slots[i]));
      [slots[i],slots[j]]=[slots[j],slots[i]];
    }
  }
  // Keep a spare shelf on the stationary part, even on long conveyors.
  slots.splice(3,0,0,0,0);
  return slots;
}

export function move(slots, from, to) {
  const item = slots[from], start = to - to%3;
  if (!item || slots[to] !== 0) return null;
  const next = slots.slice();
  next[from] = 0;
  next[to] = item;
  if (next.slice(start,start+3).every(value => value === item)) next.fill(0,start,start+3);
  return next;
}

// Unfinished saves from the original campaign keep their original goals.
const legacyBudgets = [
  3,8,5,4,11,10,8,9,12,7,
  8,15,17,14,15,15,13,15,16,15,
  19,20,18,19,17,16,18,18,20,16
];
// The first shelves teach a chain of matches, moving a singleton to expose
// a missing copy, and planning across three rows before larger boards appear.
const openings=[
  [
    [[5,5,0],[10,0,10]],
    [[2,2,5],[15,0,10]],
    [[17,17,2],[15,15,0]],
    [[17,0,0]]
  ],[
    [[12,0,12],[7,7,0]],
    [[4,0,0],[12,0,7]],
    [[4,14,14],[9,9,0]],
    [[14,4,0],[9,0,0]]
  ],[
    [[16,0,0],[8,8,6]],
    [[20,20,0]],
    [[16,16,13],[8,6,6]],
    [[20,13,13]]
  ],[
    [[1,0,1],[11,0,1],[5,0,5]],
    [[11,0,0],[3,3,0],[0,5,0]],
    [[3,11,2],[7,0,7]],
    [[2,2,0],[0,7,0]]
  ],[
    [[15,12,15],[6,6,8],[4,0,4]],
    [[10,0,12],[8,0,6]],
    [[10,15,0],[9,8,0],[4,0,0]],
    [[12,10,0],[9,0,9]]
  ]
];
function opening(level) {
  const shelves=openings[level-1];
  const board={slots:shelves.flatMap(rows=>rows[0]),queues:shelves.map(rows=>rows.slice(1)),
    layout:[1,0,3,1,0][level-1],moves:0,history:[]};
  board.total=remaining(board);
  return board;
}

export function canContinue(board) {
  return Boolean(
    Array.isArray(board?.slots) &&
    shopSizes.allows(board.slots.length/3) &&
    (board.timeLeft==null || board.timeLeft>0) &&
    remaining(board)>0 &&
    hasLegalMove(board)
  );
}

export function campaignBoard(level,saved) {
  if ((saved?.moves || saved?.timeLeft!=null) && canContinue(saved)) {
    saved.budget ??= legacyBudgets[level-1] ?? target(level);
    return saved;
  }
  const board=level<=openings.length ? opening(level) :
    stockProducts(deal(shelfCount(level),9127+level,campaignRules(level),level),9127+level);
  board.budget=solutionLength(board);
  if(board.budget==null) throw new Error('Unsolvable shelf layout');
  return board;
}

export const modes=['layers','fall','belt'];

export function campaignRules(level) {
  if(level<25) {
    const size=shelfCount(level);
    const mode=size<10 ? (level%3===0 && level>=6 ? 'belt' : 'layers') : ['belt','layers','fall'][level%3];
    return {mode};
  }
  // The first cycle teaches each feature before the two are combined.
  const cycle=[
    {mode:'fall'},
    {mode:'layers',locks:true},
    {mode:'belt'},
    {mode:'layers',single:true},
    {mode:'fall'},
    {mode:'belt',locks:true},
    {mode:'fall'},
    {mode:'layers',locks:true,single:true},
    {mode:'belt',single:true},
    {mode:'layers',locks:true},
    {mode:'fall'},
    {mode:'belt',locks:true,single:true}
  ];
  return cycle[(level-25)%cycle.length];
}

export function rulesFor(board) {
  return {
    mode:board?.stacks ? 'fall' : board?.belts ? 'belt' : 'layers',
    locks:!!board?.locks?.length,
    single:board?.single!=null
  };
}

function lockCount(size,level) {
  if(level) return level<32 ? 1 : level<45 ? 2 : 3;
  return size<8 ? 1 : size<14 ? 2 : 3;
}

function addFeatures(board,seed,rules,level) {
  const size=board.slots.length/3;
  const random=seededRandom(seed);
  const ids=Array.from({length:size},(_,i)=>i);
  if(rules.single) {
    // Reuse the reveal/undo queue, but expose only one product at a time.
    const contents=id=>board.slots.slice(id*3,id*3+3).concat(board.queues[id].flat()).filter(Boolean);
    const candidates=ids.filter(id=>{
      const products=contents(id);
      return products.length>=3 && new Set(products).size>1;
    });
    if(!candidates.length) return false;
    const id=board.single=candidates[random(candidates.length)];
    ids.splice(ids.indexOf(id),1);
    const products=contents(id);
    board.slots.splice(id*3,3,null,products.shift(),null);
    board.queues[id]=products.map(item=>[null,item,null]);
  }
  if(rules.locks) {
    const count=lockCount(size,level);
    board.locks=Array.from({length:count},(_,i)=>({
      shelf:ids.splice(random(ids.length),1)[0],left:2+i
    }));
  }
  return true;
}

function deal(size,seed,rules,level,pressure=true) {
  const {mode,locks,single}=rules;
  if(mode==='fall') return fallingBoard(size,seed);
  const double=size>=14 || (size>=10 && level%2===0);
  const belts=mode==='belt' ? (double ? 2 : 1) : 0;
  if(belts && size>12 && !locks && !single) {
    return {slots:freeDeal(size,seed),belts,total:size-1,moves:0,history:[]};
  }
  // Try whole seeded deals, including their locks and dispenser. Never
  // publish a layout unless the same hints available in play can clear it.
  for(let attempt=0;attempt<24;attempt++) {
    const candidate=seed+attempt;
    const depth=belts && size>12 ? 2 : size>=18 ? 3 : undefined;
    const board=layeredBoard(size,candidate,level,depth,pressure && (level ?? seed)%3!==0);
    if(addFeatures(board,candidate,rules,level) && solutionLength(board)!=null) return {...board,belts};
  }
  return pairedBoard(size,seed,rules,belts,level);
}

// Constructive fallback for tight boards. Each pair has one partner in
// the feed, in the same order. Open pairs always pay for the next lock.
function pairedBoard(size,seed,rules,belts,level) {
  const random=seededRandom(seed);
  const board={slots:Array(size*3).fill(0),queues:Array.from({length:size},()=>[]),belts,total:0,moves:0,history:[]};
  const feed=size-1;
  if(rules.single) board.single=feed;
  const count=rules.locks ? lockCount(size,level) : 0;
  if(count) board.locks=Array.from({length:count},(_,i)=>({shelf:feed-count+i,left:2+i}));
  const products=[];
  for(let i=0;i<feed;i++) {
    for(let d=0;d<2;d++) {
      const id=1+(seed+products.length)%21;
      products.push(id);
      const pair=[id,id,id];
      pair[random(3)]=0;
      if(d) board.queues[i].push(pair);
      else board.slots.splice(i*3,3,...pair);
    }
  }
  board.total=products.length;
  const side=rules.single ? null : 0;
  board.slots.splice(feed*3,3,side,products.shift(),side);
  board.queues[feed]=products.map(id=>[side,id,side]);
  return board;
}

// Assign actual products after constructing the puzzle. A one-to-one mapping
// keeps every matching triple, hidden partner and solution intact.
function stockProducts(board,seed,productCount=names.length-1) {
  const palette=Array.from({length:productCount},(_,index)=>index+1);
  const random=seededRandom(seed ^ 0x51ed270b);
  for(let i=palette.length-1;i>0;i--) {
    const j=random(i+1);
    [palette[i],palette[j]]=[palette[j],palette[i]];
  }
  const productId=item=>item ? palette[item-1] : item;
  board.slots=board.slots.map(productId);
  if(board.queues) board.queues=board.queues.map(queue=>queue.map(row=>row.map(productId)));
  return board;
}

export function freeBoard(size,seed,rules={mode:'layers'},generator=7) {
  if(!shopSizes.allows(size)) throw new RangeError('Locked shelf count');
  if(!modes.includes(rules.mode)) throw new RangeError('Unknown shelf mode');
  const board=deal(size,seed,rules,undefined,generator>=7);
  // Version 5 shuffled the first 37 products. Preserve its seeded restarts.
  if(generator!==4) stockProducts(board,seed,generator===5 ? 37 : names.length-1);
  return {size,seed,generator,...board};
}

function fallingBoard(size,seed) {
  const random=seededRandom(seed);
  const stacks=Array.from({length:3},(_,c)=>
    Array.from({length:Math.ceil((size-c)/3)},(_,i)=>i*3+c));
  const slots=Array(3*size).fill(0);
  const pool=[0,0,0];
  // Sample the visible sets without replacement so the front isn't
  // dominated by a single flavor. Hidden pairs can reuse any flavor.
  const kinds=Array.from({length:21},(_,i)=>i+1);
  const take=()=>kinds.splice(random(kinds.length),1)[0];
  // Pack top-down pairs AAB / ABB. Any hidden prefix per column is
  // missing at most three partners. Even with only one column left,
  // nine visible slots minus three vacancies still force a playable set.
  for(const stack of stacks) {
    for(let i=stack.length-1;i>=visibleRows;i-=2) {
      const crossing=i===visibleRows;
      const a=crossing ? take() : 1+random(21);
      const b=crossing ? take() : 1+(a+random(20))%21;
      const half=(x,y)=>{const row=[x,x,x];row[random(3)]=y;return row;};
      slots.splice(stack[i]*3,3,...half(a,b));
      const partners=half(b,a);
      if(i>visibleRows) slots.splice(stack[i-1]*3,3,...partners);
      else pool.push(...partners);
    }
  }
  while(pool.length<Math.min(size*3,visibleRows*9)) {
    const id=take();
    pool.push(id,id,id);
  }
  for(let i=pool.length-1;i>0;i--) {
    const j=random(i+1);
    [pool[i],pool[j]]=[pool[j],pool[i]];
  }
  // Repair triples without moving anything across the visibility boundary.
  for(let i=0;i<pool.length;i+=3) {
    const item=pool[i];
    if(!item || pool[i+1]!==item || pool[i+2]!==item) continue;
    const j=pool.findIndex(v=>v!==item);
    [pool[i],pool[j]]=[pool[j],pool[i]];
  }
  slots.splice(0,pool.length,...pool);
  return {slots,stacks,total:size-1,moves:0,history:[]};
}

export function visibleShelves(board) {
  return board.stacks ? board.stacks.flatMap(stack=>stack.slice(0,visibleRows))
    : Array.from({length:board.slots.length/3},(_,i)=>i);
}

// Each wave has complete sets but distributes them across different shelves.
// Later waves occupy progressively smaller clusters of the original display.
export function layeredBoard(size,seed,campaignLevel,depthLimit,pressure=false) {
  const level=campaignLevel ?? size*2;
  if (!shelfSizes.includes(size)) throw new RangeError('Invalid shelf count');
  const random=seededRandom(seed);
  const queues=Array.from({length:size},()=>[]);
  const depth=depthLimit ?? (level<12 ? 2 : level<45 ? 3 : level<80 ? 4 : 5);
  const kinds=Math.min(21,Math.max(2,Math.floor(size*.65)));
  const order=Array.from({length:size},(_,i)=>i);
  function mix(a) {
    for(let i=a.length-1;i>0;i--) {
      const j=random(i+1);
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  }
  mix(order);
  let total=0;
  const slots=Array(size*3).fill(0);
  for(let d=0;d<depth;d++) {
    const n=Math.max(3,size-Math.floor(d*size/(depth+1)));
    // Keep a few openings for transfers, even in the denser campaign racks.
    const density=campaignLevel ? .72+random(16)/100 : .58+random(17)/100;
    // Three vacancies in front. Moving the wrong singleton can consume all
    // three when the full row immediately behind it comes forward.
    const sets=pressure && d<2 ? n-1 : Math.max(2,Math.floor(n*density));
    total+=sets;
    const items=Array.from({length:sets*3},(_,i)=>1+((i%sets+d)%kinds+seed)%21);
    const rows=Array.from({length:n},()=>[]);
    // Vary the openings between one, two and three products per shelf.
    for(let i=0;i<items.length;i++) rows[i%n].push(i);
    mix(rows);
    for(let i=0;i<n-1;i+=3) {
      if(rows[i].length===2 && rows[i+1].length===2) rows[i].push(rows[i+1].pop());
    }
    do { mix(items); }
    while(rows.some(row=>row.length===3 && row.every(i=>items[i]===items[row[0]])));
    rows.forEach((indices,i)=>{
      const row=indices.map(j=>items[j]);
      while(row.length<3) row.push(0);
      mix(row);
      if(d) queues[order[i]].push(row);
      else slots.splice(order[i]*3,3,...row);
    });
  }
  if(pressure) {
    const trap=order.find(id=>queues[id]?.[0]?.every(Boolean));
    if(trap!=null) {
      const start=3*trap;
      // Put two of the three vacancies on the stocked shelf.
      for(let slot=start;slot<start+3 && slots.slice(start,start+3).filter(Boolean).length>1;slot++) {
        if(!slots[slot]) continue;
        const to=slots.findIndex((value,j)=>value===0 && Math.floor(j/3)!==trap &&
          !slots.slice(j-j%3,j-j%3+3).every(v=>v===0 || v===slots[slot]));
        if(to<0) continue;
        slots[to]=slots[slot];
        slots[slot]=0;
      }
    }
  }
  if(campaignLevel) {
    // Split sets across adjacent depths without creating any auto-matches.
    // Only trade distinct products that are absent from the opposite row.
    for(const i of order) {
      const front=slots.slice(i*3,i*3+3);
      let row=front;
      for(const back of queues[i]) {
        const a=row.findIndex(x=>x && !back.includes(x));
        const b=back.findIndex(x=>x && !row.includes(x));
        if(a>=0 && b>=0 && random(100)<35+level/2) [row[a],back[b]]=[back[b],row[a]];
        row=back;
      }
      slots.splice(i*3,3,...front);
    }
  }
  return {slots,queues,total,layout:seed%4,history:[],moves:0};
}

export function locked(board,id) {
  return board.locks?.find(lock=>lock.shelf===id && lock.left>0);
}

export function play(board,from,to) {
  const source=Math.floor(from/3),target=Math.floor(to/3);
  if(target===board.single || locked(board,source) || locked(board,target)) return null;
  if(board.stacks) {
    const visible=visibleShelves(board);
    if(!visible.includes(Math.floor(from/3)) || !visible.includes(Math.floor(to/3))) return null;
  }
  const next=move(board.slots,from,to);
  if(!next) return null;
  const action={from,to,item:board.slots[from],matched:!next[to],revealed:[]};
  if(action.matched && board.locks) {
    const index=board.locks.findIndex(lock=>lock.left>0);
    if(index>=0) {
      action.lock=index;
      board.locks[index].left--;
    }
  }
  if(board.stacks && action.matched) {
    const shelf=Math.floor(to/3),stack=board.stacks[shelf%3];
    action.row=stack.indexOf(shelf);
    stack.splice(action.row,1);
    next.fill(null,shelf*3,shelf*3+3);
  }
  for(const index of new Set([Math.floor(from/3),Math.floor(to/3)])) {
    const queue=board.queues?.[index], start=index*3;
    if(queue?.length && !next.slice(start,start+3).some(Boolean)) {
      next.splice(start,3,...queue.shift());
      action.revealed.push(index);
    }
  }
  if(source===board.single && !next[from]) next[from]=null;
  board.slots=next;
  board.moves++;
  return action;
}

export function reverse(board,action) {
  const {from,to,item,matched,revealed=[]}=action;
  if(action.lock!=null) board.locks[action.lock].left++;
  for(const index of revealed) {
    const blank=index===board.single ? null : 0;
    board.queues[index].unshift(board.slots.splice(index*3,3,blank,blank,blank));
  }
  const start=to-to%3;
  if(action.row!=null) {
    const shelf=start/3;
    board.stacks[shelf%3].splice(action.row,0,shelf);
  }
  if(matched) board.slots.fill(item,start,start+3);
  board.slots[from]=item;
  board.slots[to]=0;
  board.moves--;
}

export function remaining(board) {
  return (board.slots.filter(Boolean).length+(board.queues?.flat(2).filter(Boolean).length??0))/3;
}

export function hasLegalMove(board) {
  let source=false, vacancy=false;
  for(const id of visibleShelves(board)) {
    if(locked(board,id)) continue;
    const row=board.slots.slice(id*3,id*3+3);
    source ||= row.some(Boolean);
    vacancy ||= id!==board.single && row.includes(0);
    if(source && vacancy) return true;
  }
  return false;
}

export function hintFor(board) {
  if(!board.stacks) {
    const slots=board.slots.slice();
    for(const lock of board.locks??[]) {
      if(lock.left) slots.fill(null,lock.shelf*3,lock.shelf*3+3);
    }
    return suggestMove(slots,board.queues,board.single);
  }
  const shown=new Set(visibleShelves(board));
  return suggestMove(board.slots.map((item,i)=>shown.has(Math.floor(i/3)) ? item : null));
}

export function solutionLength(board) {
  const copy={...board,locks:board.locks?.map(lock=>({...lock})),stacks:board.stacks?.map(s=>s.slice()),queues:board.queues?.map(q=>q.slice())};
  while(copy.slots.some(Boolean)) {
    const hint=hintFor(copy);
    if(!hint || !play(copy,hint.from,hint.to) || copy.moves>board.total*6) return null;
  }
  return copy.moves;
}
export const target=level=>campaignBoard(level).budget;

export function score({level,moves,budget=target(level)}) {
  return moves<=budget ? 3 : moves<=budget+3 ? 2 : 1;
}

export function suggestMove(slots,queues,single) {
  const counts=new Map();
  for(const item of slots) if(item) counts.set(item,(counts.get(item)||0)+1);
  const free=slots.indexOf(0);
  if(free<0 || !counts.size) return null;
  let best;
  for(let i=0;i<slots.length;i+=3) {
    if(i/3===single) continue;
    const shelf=slots.slice(i,i+3);
    for(const item of new Set(shelf.filter(Boolean))) {
      if(counts.get(item)<3) continue;
      const count=shelf.filter(x=>x===item).length;
      const empty=shelf.indexOf(0);
      const rank=count*3+(empty>=0 ? 1 : 0);
      if(best && best.rank>=rank) continue;
      if(empty<0) {
        best={rank,from:i+shelf.findIndex(x=>x!==item),to:free};
      } else {
        const from=slots.findIndex((x,j)=>x===item && (j<i || j>=i+3));
        best={rank,from,to:i+empty};
      }
    }
  }
  if(best) return best;
  // When the third copy is hidden, empty the shortest stocked shelf first.
  let shortest=4, from=-1;
  queues?.forEach((queue,i)=>{
    if(!queue.length) return;
    const row=slots.slice(i*3,i*3+3);
    const n=row.filter(Boolean).length;
    if(n && n<shortest) { shortest=n; from=i*3+row.findIndex(Boolean); }
  });
  if(from<0) return null;
  const to=slots.findIndex((x,i)=>x===0 && Math.floor(i/3)!==Math.floor(from/3));
  return to<0 ? null : {from,to};
}
