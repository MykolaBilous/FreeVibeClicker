import {campaignLength,campaignStage,sizeRange,maxOpenSize} from '../../shared/campaign.js';
import {seededRandom} from '../../random.js';
import {variant} from '../../shared/record-run.js';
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
// The first three shelves teach a chain of matches, uncovering a hidden copy,
// and how emptying a stocked shelf without a match blocks the last vacancies.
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
  ]
];
function opening(level) {
  const shelves=openings[level-1];
  const board={slots:shelves.flatMap(rows=>rows[0]),queues:shelves.map(rows=>rows.slice(1)),
    layout:[1,0,3][level-1],moves:0,history:[]};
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

export function recordBoard({size,seed,series,streak,board}){
  if(canContinue(board)) return board;
  const mode=variant(series,streak,modes);
  const single=mode!=='fall' && (streak%2===0 || !!seededRandom(seed)(2));
  const vertical=Math.floor(streak/modes.length)%2===1;
  return freeBoard(size,seed,{mode,locks:true,single,vertical});
}

export function campaignRules(level) {
  if(level<25) {
    const size=shelfCount(level);
    const mode=size<10 ? (level%3===0 && level>=6 ? 'belt' : 'layers') : ['belt','layers','fall'][level%3];
    return mode==='belt' ? {mode,vertical:level%6===3} : {mode};
  }
  // Alternate modes and obstacles so falling columns also escalate with locks.
  const cycle=[
    {mode:'fall'},
    {mode:'layers',locks:true},
    {mode:'belt',vertical:true},
    {mode:'layers',single:true},
    {mode:'fall',locks:true},
    {mode:'belt',locks:true},
    {mode:'fall'},
    {mode:'layers',locks:true,single:true},
    {mode:'belt',single:true,vertical:true},
    {mode:'layers',locks:true},
    {mode:'fall',locks:true},
    {mode:'belt',locks:true,single:true}
  ];
  return cycle[(level-25)%cycle.length];
}

export function rulesFor(board) {
  return {
    mode:board?.stacks ? 'fall' : board?.belts ? 'belt' : 'layers',
    ...(board?.belts && board.vertical ? {vertical:true} : {}),
    locks:!!board?.locks?.length,
    single:board?.single!=null
  };
}

function lockCount(size,level) {
  if(level) return level<32 ? 1 : level<45 ? 2 : 3;
  return size<8 ? 1 : size<14 ? 2 : 3;
}

function mixWith(random,a) {
  for(let i=a.length-1;i>0;i--) {
    const j=random(i+1);
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}

function colorSteps(steps,firstSeenStep,random,variety) {
  const stepColor=Array(steps.length).fill(0);
  const palette=mixWith(random,Array.from({length:variety},(_,i)=>i+1));
  for(let m=0;m<steps.length;m++) {
    const earliestVis=Math.min(...steps[m].tokens.map(tok=>firstSeenStep.get(tok)));
    const forbidden=new Set();
    for(let k=earliestVis;k<m;k++) forbidden.add(stepColor[k]);
    const allowed=palette.filter(c=>!forbidden.has(c));
    if(allowed.length) {
      stepColor[m]=allowed[(m+random(allowed.length))%allowed.length];
      continue;
    }
    const sortedVis=steps[m].tokens.map(tok=>firstSeenStep.get(tok)).sort((a,b)=>a-b);
    const hardForbidden=new Set();
    for(let k=sortedVis[1];k<m;k++) hardForbidden.add(stepColor[k]);
    const lastUsed=new Map();
    for(let k=0;k<m;k++) lastUsed.set(stepColor[k],k);
    const soft=palette.filter(c=>!hardForbidden.has(c)).sort((a,b)=>(lastUsed.get(a)??-1)-(lastUsed.get(b)??-1));
    if(!soft.length) return null;
    stepColor[m]=soft[0];
  }
  return stepColor;
}

function deal(size,seed,rules,level,variety=names.length-1) {
  if(rules.mode==='fall') return fallingBoard(size,seed,level,Boolean(rules.locks),variety);
  return layeredBoard(size,seed,rules,level,variety);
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

export function freeBoard(size,seed,rules={mode:'layers'},generator=8) {
  if(!shopSizes.allows(size)) throw new RangeError('Locked shelf count');
  if(!modes.includes(rules.mode)) throw new RangeError('Unknown shelf mode');
  const productCount=generator===5 ? 37 : names.length-1;
  const board=deal(size,seed,rules,undefined,productCount);
  // Version 5 shuffled the first 37 products. Preserve its seeded restarts.
  if(generator!==4) stockProducts(board,seed,productCount);
  return {size,seed,generator,...board};
}

function solvedLayout(seed,stride,build) {
  // Crowded locked columns can exhaust the original 32 attempts. Keep the
  // same order for existing seeds, then try a verified reserve sequence.
  // Product placement still uses the original round seed.
  for(let attempt=0;attempt<128;attempt++) {
    const candidate=build(attempt<96 ? seed+attempt*stride : (attempt-96)*stride);
    if(candidate && solutionLength(candidate)!=null) return candidate;
  }
  throw new Error('Unsolvable shelf layout');
}

function fallingBoard(size,seed,campaignLevel,locksEnabled=false,variety=names.length-1) {
  const level=campaignLevel ?? size*2;
  return solvedLayout(seed,131,n=>buildFallingCandidate(size,n,level,locksEnabled,campaignLevel,variety));
}

// Forward abstract-token construction builds asymmetric three-column stacks
// where newly dropped shelves unlock triples waiting across the other columns,
// while only three vacancies remain on screen to punish careless shelf clears.
function buildFallingCandidate(size,seed,level,locksEnabled,campaignLevel,variety) {
  const random=seededRandom(seed);
  const mix=a=>mixWith(random,a);
  let stacks;
  if(size===4) {
    stacks=[[0,3],[1],[2]];
  } else if(size<12) {
    if(size===6) stacks=[[0,3,4,5],[1],[2]];
    else if(size===8) stacks=[[0,3,6,7],[1,4],[2,5]];
    else stacks=[[0,3,6,9],[1,4,7],[2,5,8]];
    mix(stacks);
  } else {
    stacks=Array.from({length:3},(_,c)=>[c,3+c,6+c,9+c]);
    const extra=size-12;
    if(extra>0) {
      const cols=mix([0,1,2]);
      const e0=Math.min(extra,Math.ceil(extra*(.48+random(16)/100)));
      const e1=Math.min(extra-e0,Math.ceil((extra-e0)*(.58+random(20)/100)));
      const counts=[e0,e1,extra-e0-e1];
      let nextId=12;
      cols.forEach((col,idx)=>{
        for(let k=0;k<counts[idx];k++) stacks[col].push(nextId++);
      });
    }
  }

  const simStacks=stacks.map(s=>s.slice());
  const simSlots=Array(size*3).fill(null);
  const initialLocation=new Map();
  const firstSeenStep=new Map();
  const colOf=id=>simStacks.findIndex(s=>s.includes(id));
  const initVis=simStacks.flatMap(s=>s.slice(0,visibleRows));

  let locks;
  if(locksEnabled && size>=4) {
    const desired=lockCount(size,campaignLevel);
    const maxAllowed=size<10 ? 1 : size<14 ? 2 : 3;
    const count=Math.min(desired,maxAllowed);
    const eligibleCols=size===4
      ? [0,1,2].filter(c=>simStacks[c].length===1)
      : [0,1,2].filter(c=>simStacks[c].length>=2);
    const lockCols=mix(eligibleCols).slice(0,count);
    locks=lockCols.map((c,i)=>({
      shelf:simStacks[c][random(Math.min(visibleRows,simStacks[c].length))],
      left:size===4 ? 1 : 2+i
    }));
  }
  const simLocks=locks?.map(l=>({...l}));
  const isLockedSim=id=>simLocks?.some(l=>l.shelf===id && l.left>0);

  const unlockedInitVis=initVis.filter(id=>!isLockedSim(id));
  const tallVis=unlockedInitVis.filter(id=>simStacks[colOf(id)].length>visibleRows);
  const trapShelf=(tallVis.length ? tallVis : unlockedInitVis)[random(tallVis.length || unlockedInitVis.length)];
  const trapCol=colOf(trapShelf);
  const otherVis=unlockedInitVis.filter(id=>colOf(id)!==trapCol);
  const fallbackVis=unlockedInitVis.filter(id=>id!==trapShelf);
  const secondPool=otherVis.length ? otherVis : fallbackVis;
  const secondShelf=secondPool[random(secondPool.length)];

  const zeroSet=new Set();
  const trapPos=mix([0,1,2]);
  zeroSet.add(trapShelf*3+trapPos[0]);
  zeroSet.add(trapShelf*3+trapPos[1]);
  zeroSet.add(secondShelf*3+random(3));

  let nextToken=1;
  for(let i=0;i<size*3;i++) {
    if(zeroSet.has(i)) simSlots[i]=0;
    else {
      const tok=nextToken++;
      simSlots[i]=tok;
      initialLocation.set(tok,i);
    }
  }

  const markVisible=step=>{
    for(const s of simStacks) {
      for(let r=0;r<Math.min(visibleRows,s.length);r++) {
        if(isLockedSim(s[r])) continue;
        const base=s[r]*3;
        for(let j=0;j<3;j++) {
          const tok=simSlots[base+j];
          if(tok>0 && !firstSeenStep.has(tok)) firstSeenStep.set(tok,step);
        }
      }
    }
  };
  markVisible(0);

  const steps=[];
  let prevCol=-1;
  let recentDropped=[];
  const scatterRate=Math.min(96,68+Math.floor(level/3));

  for(let step=0;step<size-1;step++) {
    const visShelves=simStacks.flatMap(s=>s.slice(0,visibleRows)).filter(id=>!isLockedSim(id));
    const shelfInfo=visShelves.map(id=>{
      const col=colOf(id);
      const row=simSlots.slice(id*3,id*3+3);
      const tokens=[];
      row.forEach((v,j)=>{
        if(v>0) tokens.push({tok:v,slot:id*3+j,age:step-firstSeenStep.get(v)});
      });
      return {id,col,tokens,hasHiddenAbove:simStacks[col].length>visibleRows,maxAge:Math.max(0,...tokens.map(t=>t.age))};
    }).filter(s=>s.tokens.length>0);

    const urgent=shelfInfo.filter(s=>s.maxAge>=7).sort((a,b)=>b.maxAge-a.maxAge);
    let s1Pool;
    if(urgent.length) {
      s1Pool=urgent;
    } else {
      s1Pool=shelfInfo.filter(s=>s.hasHiddenAbove && s.col!==prevCol);
      if(!s1Pool.length) s1Pool=shelfInfo.filter(s=>s.hasHiddenAbove);
      if(!s1Pool.length) s1Pool=shelfInfo.filter(s=>s.col!==prevCol);
      if(!s1Pool.length) s1Pool=shelfInfo;
      mix(s1Pool);
    }

    let chosen=null;
    const wantScatter=random(100)<scatterRate;
    const droppedSet=new Set(recentDropped);

    for(const s1 of s1Pool) {
      const safeOthers=shelfInfo.filter(s=>s.id!==s1.id && (s.tokens.length>=2 || !s.hasHiddenAbove));
      if(wantScatter && safeOthers.length>=2) {
        const byDrop=mix(safeOthers.slice()).sort((a,b)=>
          (Number(droppedSet.has(b.id))-Number(droppedSet.has(a.id))) ||
          (Number(b.col!==s1.col)-Number(a.col!==s1.col))
        );
        const s2=byDrop[0];
        const rem=safeOthers.filter(s=>s.id!==s2.id).sort((a,b)=>
          (b.maxAge-a.maxAge) || (Number(b.col!==s1.col && b.col!==s2.col)-Number(a.col!==s1.col && a.col!==s2.col))
        );
        const s3=rem[0];
        const oldest=s=>s.tokens.slice().sort((a,b)=>b.age-a.age)[0];
        const t1=oldest(s1);
        const t2=droppedSet.has(s2.id) ? s2.tokens[random(s2.tokens.length)] : oldest(s2);
        const t3=oldest(s3);
        chosen={s1,picks:[t1,t2,t3]};
        break;
      } else if(s1.tokens.length>=2 && safeOthers.length>=1) {
        const s2=mix(safeOthers.slice()).sort((a,b)=>
          (Number(droppedSet.has(b.id))-Number(droppedSet.has(a.id))) || (b.maxAge-a.maxAge)
        )[0];
        const sorted1=s1.tokens.slice().sort((a,b)=>b.age-a.age);
        const t3=s2.tokens.slice().sort((a,b)=>b.age-a.age)[0];
        chosen={s1,picks:[sorted1[0],sorted1[1],t3]};
        break;
      } else if(s1.tokens.length===3) {
        chosen={s1,picks:s1.tokens.slice(0,3)};
        break;
      }
    }
    if(!chosen) {
      const all=shelfInfo.flatMap(s=>s.tokens.map(t=>({...t,shelf:s}))).sort((a,b)=>b.age-a.age);
      if(all.length<3) return null;
      chosen={s1:all[0].shelf,picks:all.slice(0,3)};
    }

    const {s1,picks}=chosen;
    const pickedSet=new Set(picks.map(p=>p.tok));
    const blockers=s1.tokens.filter(t=>!pickedSet.has(t.tok));
    for(const b of blockers) {
      const freeSlot=simSlots.findIndex((v,idx)=>v===0 && Math.floor(idx/3)!==s1.id &&
        visShelves.includes(Math.floor(idx/3)));
      if(freeSlot<0) return null;
      simSlots[freeSlot]=b.tok;
      simSlots[b.slot]=0;
    }
    for(const p of picks) {
      const donorShelf=Math.floor(p.slot/3);
      if(donorShelf===s1.id) continue;
      const targetZero=[0,1,2].map(j=>s1.id*3+j).find(idx=>simSlots[idx]===0);
      if(targetZero==null) return null;
      simSlots[targetZero]=p.tok;
      simSlots[p.slot]=0;
      const dCol=colOf(donorShelf);
      if(!simSlots.slice(donorShelf*3,donorShelf*3+3).some(Boolean) && simStacks[dCol].length>visibleRows) {
        return null;
      }
    }

    const col=s1.col;
    const incomingShelf=simStacks[col].length>visibleRows ? simStacks[col][visibleRows] : null;
    simStacks[col].splice(simStacks[col].indexOf(s1.id),1);
    simSlots.fill(null,s1.id*3,s1.id*3+3);

    let unlockedNow=null;
    if(simLocks) {
      const lIdx=simLocks.findIndex(l=>l.left>0);
      if(lIdx>=0) {
        simLocks[lIdx].left--;
        if(simLocks[lIdx].left===0) unlockedNow=simLocks[lIdx].shelf;
      }
    }

    prevCol=col;
    recentDropped=[incomingShelf,unlockedNow].filter(id=>id!=null);
    steps.push({tokens:picks.map(p=>p.tok)});
    markVisible(step+1);
  }

  const stepColor=colorSteps(steps,firstSeenStep,random,variety);
  if(!stepColor) return null;

  const slots=Array(size*3).fill(0);
  steps.forEach((st,m)=>{
    for(const tok of st.tokens) slots[initialLocation.get(tok)]=stepColor[m];
  });
  for(let i=0;i<slots.length;i+=3) {
    if(slots[i] && slots[i]===slots[i+1] && slots[i]===slots[i+2]) return null;
  }
  const board={slots,stacks,total:size-1,moves:0,history:[]};
  if(locks?.length) board.locks=locks.map(l=>({...l}));
  return board;
}

export function visibleShelves(board) {
  return board.stacks ? board.stacks.flatMap(stack=>stack.slice(0,visibleRows))
    : Array.from({length:board.slots.length/3},(_,i)=>i);
}

// Forward abstract-token generator for stationary and moving-belt racks.
// Keeps only three unlocked front vacancies and stocks full three-item back
// rows so careless rearrangements fill every open shelf and deadlock the board.
export function layeredBoard(size,seed,rulesOrLevel={mode:'layers'},campaignLevel,variety=names.length-1) {
  if (!shelfSizes.includes(size)) throw new RangeError('Invalid shelf count');
  const rules=typeof rulesOrLevel==='object' && rulesOrLevel!==null ? rulesOrLevel : {mode:'layers'};
  const explicitLevel=typeof rulesOrLevel==='number' ? rulesOrLevel : campaignLevel;
  const level=explicitLevel ?? size*2;
  const double=size>=14 || (size>=10 && (explicitLevel ?? seed)%2===0);
  const belts=rules.mode==='belt' ? (double ? 2 : 1) : 0;

  return solvedLayout(seed,137,n=>buildLayeredCandidate(size,n,rules,belts,level,explicitLevel,variety));
}

function buildLayeredCandidate(size,seed,rules,belts,level,campaignLevel,variety) {
  const random=seededRandom(seed);
  const mix=a=>mixWith(random,a);

  const ids=mix(Array.from({length:size},(_,i)=>i));
  let single;
  if(rules.single) single=ids.pop();
  let locks;
  if(rules.locks) {
    const count=Math.min(lockCount(size,campaignLevel),ids.length-2);
    locks=Array.from({length:count},(_,i)=>({
      shelf:ids.pop(),
      left:2+i
    }));
  }
  const unlockedAtStart=ids.slice();

  const maxQueueDepth=belts
    ? (size<=8 ? 1 : 2)
    : (level<12 ? 1 : level<35 ? 2 : 3);
  const queueDepths=Array(size).fill(0);
  const regularShelves=Array.from({length:size},(_,i)=>i).filter(i=>i!==single);
  const singleItems=single!=null ? (size<=6 ? 3 : size<=20 ? 6 : 9) : 0;
  const unstockedNeeded=single!=null ? singleItems/3 : 0;
  const unstockedSet=new Set(unlockedAtStart.slice(0,Math.min(unstockedNeeded,unlockedAtStart.length-1)));

  mix(regularShelves).forEach((id,idx)=>{
    if(unstockedSet.has(id)) queueDepths[id]=0;
    else if(!unstockedNeeded && idx===regularShelves.length-1 && regularShelves.length>=8 && random(3)===0) queueDepths[id]=0;
    else queueDepths[id]=1+random(maxQueueDepth);
  });
  if(!unlockedAtStart.some(id=>queueDepths[id]>=1)) {
    queueDepths[unlockedAtStart[unlockedAtStart.length-1]]=1;
  }

  const stockedUnlocked=unlockedAtStart.filter(id=>queueDepths[id]>=1);
  const trapShelf=stockedUnlocked[random(stockedUnlocked.length)];
  const otherUnlocked=unlockedAtStart.filter(id=>id!==trapShelf);
  const secondShelf=otherUnlocked[random(otherUnlocked.length)];

  const zeroSet=new Set();
  const trapPos=mix([0,1,2]);
  zeroSet.add(trapShelf*3+trapPos[0]);
  zeroSet.add(trapShelf*3+trapPos[1]);
  zeroSet.add(secondShelf*3+random(3));

  const simSlots=Array(size*3).fill(0);
  const simQueues=Array.from({length:size},()=>[]);
  const simLocks=locks?.map(l=>({...l}));
  const tokenTarget=new Map();
  const firstSeenStep=new Map();
  let nextToken=1;

  for(let id=0;id<size;id++) {
    if(id===single) {
      const firstTok=nextToken++;
      simSlots[id*3]=null;
      simSlots[id*3+1]=firstTok;
      simSlots[id*3+2]=null;
      tokenTarget.set(firstTok,{kind:'slot',shelf:id,pos:1});
      for(let d=0;d<singleItems-1;d++) {
        const qTok=nextToken++;
        simQueues[id].push([null,qTok,null]);
        tokenTarget.set(qTok,{kind:'queue',shelf:id,depth:d,pos:1});
      }
    } else {
      for(let j=0;j<3;j++) {
        const sl=id*3+j;
        if(zeroSet.has(sl)) simSlots[sl]=0;
        else {
          const tok=nextToken++;
          simSlots[sl]=tok;
          tokenTarget.set(tok,{kind:'slot',shelf:id,pos:j});
        }
      }
      for(let d=0;d<queueDepths[id];d++) {
        const row=[0,1,2].map(j=>{
          const qTok=nextToken++;
          tokenTarget.set(qTok,{kind:'queue',shelf:id,depth:d,pos:j});
          return qTok;
        });
        simQueues[id].push(row);
      }
    }
  }

  const totalTriples=(nextToken-1)/3;
  const isLockedSim=id=>simLocks?.some(l=>l.shelf===id && l.left>0);
  const markVisible=step=>{
    for(let id=0;id<size;id++) {
      if(isLockedSim(id)) continue;
      for(let j=0;j<3;j++) {
        const tok=simSlots[id*3+j];
        if(tok>0 && !firstSeenStep.has(tok)) firstSeenStep.set(tok,step);
      }
    }
  };
  markVisible(0);

  const steps=[];
  let recentRevealed=[];
  const scatterRate=Math.min(95,65+Math.floor(level/3));
  const ageLimit=variety<=37 && size>=22 ? 1 : size>=34 ? 1 : 12;

  for(let step=0;step<totalTriples;step++) {
    const activeIds=[];
    for(let id=0;id<size;id++) if(!isLockedSim(id)) activeIds.push(id);

    const totalFree=simSlots.filter((v,idx)=>{
      const id=Math.floor(idx/3);
      return v===0 && id!==single && !isLockedSim(id);
    }).length;

    const shelfInfo=activeIds.map(id=>{
      const row=simSlots.slice(id*3,id*3+3);
      const tokens=[];
      row.forEach((v,j)=>{
        if(v>0) tokens.push({tok:v,slot:id*3+j,age:step-firstSeenStep.get(v)});
      });
      return {
        id,
        isSingle:id===single,
        tokens,
        empties:id===single ? 0 : row.filter(v=>v===0).length,
        hasQueue:simQueues[id].length>0,
        maxAge:Math.max(0,...tokens.map(t=>t.age))
      };
    });

    const targetCandidates=shelfInfo.filter(s=>!s.isSingle && (s.tokens.length>0 || s.empties===3));
    const urgent=targetCandidates.filter(s=>s.maxAge>=ageLimit).sort((a,b)=>b.maxAge-a.maxAge);
    const drainOldest=urgent.length>0;
    const needSpace=totalFree<=2;
    const s1Pool=urgent.length ? urgent : mix(targetCandidates.slice()).sort((a,b)=>
      needSpace ? (Number(a.hasQueue)-Number(b.hasQueue)) : (Number(b.hasQueue)-Number(a.hasQueue))
    );

    const singleLeft=single!=null ? (simSlots[single*3+1] ? 1 : 0)+simQueues[single].length : 0;
    const triplesLeft=totalTriples-step;
    const forceSingle=singleLeft>0 && (singleLeft>=triplesLeft || (step%2===0 && random(100)<65));
    const singleInfo=single!=null ? shelfInfo.find(s=>s.isSingle && s.tokens.length>0) : null;

    const revSet=drainOldest ? new Set() : new Set(recentRevealed);
    const wantScatter=random(100)<scatterRate;
    let chosen=null;

    const canDonateOne=(d,s1Id)=>d.id!==s1Id && d.tokens.length>0 &&
      (d.isSingle || d.tokens.length>=2 || !d.hasQueue || totalFree>=6);

    for(const s1 of s1Pool) {
      if(!s1.tokens.length) continue;
      const donors=shelfInfo.filter(d=>canDonateOne(d,s1.id));
      if(forceSingle && singleInfo && donors.some(d=>d.isSingle)) {
        const otherDonors=donors.filter(d=>!d.isSingle);
        if(wantScatter && otherDonors.length>=1) {
          const d2=otherDonors.sort((a,b)=>(Number(revSet.has(b.id))-Number(revSet.has(a.id))) || (b.maxAge-a.maxAge))[0];
          const oldest=s=>s.tokens.slice().sort((a,b)=>b.age-a.age)[0];
          chosen={s1,picks:[oldest(s1),singleInfo.tokens[0],oldest(d2)]};
          break;
        } else if(s1.tokens.length>=2) {
          const sorted1=s1.tokens.slice().sort((a,b)=>b.age-a.age);
          chosen={s1,picks:[sorted1[0],sorted1[1],singleInfo.tokens[0]]};
          break;
        }
      }
      if(wantScatter && donors.length>=2) {
        const sortedDonors=mix(donors.slice()).sort((a,b)=>
          (Number(revSet.has(b.id))-Number(revSet.has(a.id))) || (b.maxAge-a.maxAge)
        );
        const d2=sortedDonors[0];
        const d3=sortedDonors.slice(1).sort((a,b)=>b.maxAge-a.maxAge)[0];
        const oldest=s=>s.tokens.slice().sort((a,b)=>b.age-a.age)[0];
        const t1=oldest(s1);
        const t2=revSet.has(d2.id) ? d2.tokens[random(d2.tokens.length)] : oldest(d2);
        const t3=oldest(d3);
        chosen={s1,picks:[t1,t2,t3]};
        break;
      } else if(s1.tokens.length>=2 && donors.length>=1) {
        const d2=mix(donors.slice()).sort((a,b)=>
          (Number(revSet.has(b.id))-Number(revSet.has(a.id))) || (b.maxAge-a.maxAge)
        )[0];
        const sorted1=s1.tokens.slice().sort((a,b)=>b.age-a.age);
        const t3=d2.tokens.slice().sort((a,b)=>b.age-a.age)[0];
        chosen={s1,picks:[sorted1[0],sorted1[1],t3]};
        break;
      } else if(s1.tokens.length===3 && (!forceSingle || !singleInfo)) {
        chosen={s1,picks:s1.tokens.slice(0,3)};
        break;
      }
    }

    if(!chosen) {
      const nonSingleTokens=shelfInfo.filter(s=>!s.isSingle).flatMap(s=>s.tokens.map(t=>({...t,shelf:s})));
      const all=[...(singleInfo ? singleInfo.tokens.map(t=>({...t,shelf:singleInfo})) : []),...nonSingleTokens];
      if(all.length<3 || !nonSingleTokens.length) return null;
      const picks=[all[0],all[1],all[2]];
      if(picks.filter(p=>p.shelf.isSingle).length>1) return null;
      chosen={s1:nonSingleTokens[0].shelf,picks};
    }

    const {s1,picks}=chosen;
    const pickedSet=new Set(picks.map(p=>p.tok));
    const blockers=s1.tokens.filter(t=>!pickedSet.has(t.tok));
    for(const b of blockers) {
      const freeSlot=simSlots.findIndex((v,idx)=>{
        const id=Math.floor(idx/3);
        return v===0 && id!==s1.id && id!==single && !isLockedSim(id);
      });
      if(freeSlot<0) return null;
      simSlots[freeSlot]=b.tok;
      simSlots[b.slot]=0;
    }

    recentRevealed=[];
    const touchedShelves=new Set([s1.id]);
    for(const p of picks) {
      const donorId=Math.floor(p.slot/3);
      if(donorId===s1.id) continue;
      const targetZero=[0,1,2].map(j=>s1.id*3+j).find(idx=>simSlots[idx]===0);
      if(targetZero==null) return null;
      simSlots[targetZero]=p.tok;
      simSlots[p.slot]=0;
      touchedShelves.add(donorId);
    }

    simSlots.fill(0,s1.id*3,s1.id*3+3);
    if(simLocks) {
      const lockIdx=simLocks.findIndex(l=>l.left>0);
      if(lockIdx>=0) {
        simLocks[lockIdx].left--;
        if(simLocks[lockIdx].left===0) recentRevealed.push(simLocks[lockIdx].shelf);
      }
    }

    for(const id of touchedShelves) {
      const start=id*3;
      if(simQueues[id].length && !simSlots.slice(start,start+3).some(Boolean)) {
        simSlots.splice(start,3,...simQueues[id].shift());
        if(id!==single) recentRevealed.push(id);
      } else if(id===single && !simSlots[start+1]) {
        simSlots[start+1]=null;
      }
    }

    const remAfter=simSlots.some(Boolean) || simQueues.some(q=>q.length>0);
    if(remAfter) {
      const freeAfter=simSlots.filter((v,idx)=>{
        const id=Math.floor(idx/3);
        return v===0 && id!==single && !isLockedSim(id);
      }).length;
      if(!freeAfter) return null;
    }

    steps.push({tokens:picks.map(p=>p.tok)});
    markVisible(step+1);
  }

  const stepColor=colorSteps(steps,firstSeenStep,random,variety);
  if(!stepColor) return null;

  const slots=Array(size*3).fill(0);
  if(single!=null) slots.splice(single*3,3,null,0,null);
  const queues=Array.from({length:size},(_,id)=>
    id===single
      ? Array.from({length:singleItems-1},()=>[null,0,null])
      : Array.from({length:queueDepths[id]},()=>[0,0,0])
  );

  steps.forEach((st,m)=>{
    const color=stepColor[m];
    for(const tok of st.tokens) {
      const loc=tokenTarget.get(tok);
      if(loc.kind==='slot') slots[loc.shelf*3+loc.pos]=color;
      else queues[loc.shelf][loc.depth][loc.pos]=color;
    }
  });

  for(let id=0;id<size;id++) {
    if(id===single) continue;
    const f=slots.slice(id*3,id*3+3);
    if(f[0] && f[0]===f[1] && f[0]===f[2]) return null;
    for(const qRow of queues[id]) {
      if(qRow[0] && qRow[0]===qRow[1] && qRow[0]===qRow[2]) return null;
    }
  }

  const board={
    slots,
    queues,
    total:totalTriples,
    layout:campaignLevel===10 ? 1 : campaignLevel===11 ? 0 : seed%4,
    belts,
    ...(belts && rules.vertical ? {vertical:true} : {}),
    history:[],
    moves:0
  };
  if(single!=null) board.single=single;
  if(locks?.length) board.locks=locks.map(l=>({...l}));
  return board;
}

export function locked(board,id) {
  return board.locks?.find(lock=>lock.shelf===id && lock.left>0);
}

export function play(board,from,to) {
  const source=Math.floor(from/3),target=Math.floor(to/3);
  if(target===board.single || locked(board,source) || locked(board,target)) return null;
  if(board.stacks) {
    const visible=visibleShelves(board);
    if(!visible.includes(source) || !visible.includes(target)) return null;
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
  if(board.stacks) {
    if(action.matched) {
      const col=board.stacks.findIndex(s=>s.includes(target));
      action.col=col;
      action.row=board.stacks[col].indexOf(target);
      board.stacks[col].splice(action.row,1);
      next.fill(null,target*3,target*3+3);
    } else if(source!==target && !next.slice(source*3,source*3+3).some(Boolean)) {
      const col=board.stacks.findIndex(s=>s.includes(source));
      if(col>=0 && board.stacks[col].length>visibleRows) {
        action.collapsed=source;
        action.col=col;
        action.row=board.stacks[col].indexOf(source);
        board.stacks[col].splice(action.row,1);
        next.fill(null,source*3,source*3+3);
      }
    }
  }
  for(const index of new Set([source,target])) {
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
    const shelf=action.collapsed ?? start/3;
    const col=action.col ?? shelf%3;
    board.stacks[col].splice(action.row,0,shelf);
    if(action.collapsed!=null) board.slots.fill(0,shelf*3,shelf*3+3);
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
  return suggestMove(
    board.slots.map((item,i)=>shown.has(Math.floor(i/3)) && !locked(board,Math.floor(i/3)) ? item : null),
    null,
    null,
    board.stacks
  );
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

export function suggestMove(slots,queues,single,stacks) {
  const counts=new Map();
  for(const item of slots) if(item) counts.set(item,(counts.get(item)||0)+1);
  const totalFree=slots.filter((x,idx)=>x===0 && Math.floor(idx/3)!==single).length;
  if(!totalFree || !counts.size) return null;
  const incomingOnEmpty=sId=>{
    if(sId===single) return 0;
    if(queues?.[sId]?.length) return queues[sId][0].filter(Boolean).length;
    if(stacks) {
      const col=stacks.findIndex(s=>s.includes(sId));
      return col>=0 && stacks[col].length>visibleRows ? 3 : 0;
    }
    return 0;
  };
  let best;
  for(let i=0;i<slots.length;i+=3) {
    if(i/3===single) continue;
    const shelf=slots.slice(i,i+3);
    if(shelf.every(x=>x===null)) continue;
    const empties=shelf.filter(x=>x===0).length;
    for(const item of new Set(shelf.filter(Boolean))) {
      if(counts.get(item)<3) continue;
      const count=shelf.filter(x=>x===item).length;
      const rank=count*4+empties;
      if(best && best.rank>=rank) continue;
      if(!empties) {
        const to=slots.findIndex((x,idx)=>x===0 && (idx<i || idx>=i+3));
        if(to<0) continue;
        best={rank,from:i+shelf.findIndex(x=>x!==item),to};
      } else {
        let from=-1;
        for(let j=0;j<slots.length;j++) {
          if(slots[j]!==item || (j>=i && j<i+3)) continue;
          const donor=Math.floor(j/3);
          if(donor===single) { from=j; break; }
          const donorItems=slots.slice(donor*3,donor*3+3).filter(Boolean).length;
          const incoming=count<2 && donorItems===1 ? incomingOnEmpty(donor) : 0;
          if(!incoming || totalFree-incoming>=2) { from=j; break; }
          if(from<0 && (count===2 || totalFree-incoming>=1)) from=j;
        }
        if(from>=0) best={rank,from,to:i+shelf.indexOf(0)};
      }
    }
  }
  if(best) return best;
  if(single!=null && slots[single*3+1] && queues?.[single]?.length && totalFree>=3) {
    const to=slots.findIndex((x,idx)=>x===0 && Math.floor(idx/3)!==single);
    if(to>=0) return {from:single*3+1,to};
  }
  // When the third copy is hidden, empty the shortest stocked shelf without blocking all spaces.
  let shortest=4, from=-1;
  queues?.forEach((queue,i)=>{
    if(!queue.length || i===single) return;
    const row=slots.slice(i*3,i*3+3);
    const n=row.filter(Boolean).length;
    const backItems=queue[0].filter(Boolean).length;
    if(n===1 && totalFree-backItems<=0) return;
    if(n && n<shortest) { shortest=n; from=i*3+row.findIndex(Boolean); }
  });
  if(from<0) return null;
  const to=slots.findIndex((x,i)=>x===0 && Math.floor(i/3)!==Math.floor(from/3));
  return to<0 ? null : {from,to};
}
