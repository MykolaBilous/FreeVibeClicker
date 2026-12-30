import {seededRandom} from '../../random.js';
import {sizeRange} from '../../shared/campaign.js';
import {campaignDeal,solvedDeals} from './deals.js';

// Piles are addressed by the same numbers on the canvas, in hints and in the
// move log. Cards are 0..51, with a second copy of each deck in Spider.
export const HOME=10, CELL=14, STOCK=18, WASTE=19, DONE=20;
export const suit=card=>Math.floor(card/13);
export const rank=card=>card%13+1;
export const columns=id=>id==='klondike' ? 7 : id==='freecell' ? 8 : 10;
export const progress=s=>s.id==='spider' ? [s.piles[DONE].length/13,8] :
  [s.piles.slice(HOME,CELL).reduce((total,pile)=>total+pile.length,0),52];

export function create(id,size,seed,level=0){
  const piles=Array.from({length:DONE+1},()=>[]);
  const hidden=Array(columns(id)).fill(0);
  const s={id,size,seed,level,generator:1,piles,hidden,moves:0,hints:0,history:[]};
  if(id==='klondike') s.wasteCount=0;
  const random=seededRandom(seed);
  if(level && id==='spider'){
    campaignDeal(s,random,STOCK);
    return s;
  }
  const deck=Array.from({length:id==='spider' ? 104 : 52},(_,i)=>i%(13*(id==='spider' ? size : 4)));
  for(let i=deck.length-1;i>0;i--){
    const j=random(i+1);
    [deck[i],deck[j]]=[deck[j],deck[i]];
  }
  hidden.forEach((_,i)=>{
    const n=id==='klondike' ? i+1 : (id==='spider' ? 5 : 6)+Number(i<4);
    piles[i]=deck.splice(-n);
    hidden[i]=id==='freecell' ? 0 : n-1;
  });
  piles[STOCK]=deck;
  return s;
}

const cell=(s,i)=>s.id==='freecell' && i>=CELL && i<CELL+s.size;
const home=i=>i>=HOME && i<CELL;
const pair=(s,a,b)=>rank(a)===rank(b)+1 &&
  (s.id==='spider' ? suit(a)===suit(b) : suit(a)%2!==suit(b)%2);

export function movable(s,from){
  const pile=s.piles[from];
  if(!pile?.length) return 0;
  if(from>=s.hidden.length){
    return Number(cell(s,from) || (s.id==='klondike' && (from===WASTE || home(from))));
  }
  let start=pile.length-1;
  while(start>s.hidden[from] && pair(s,pile[start-1],pile[start])) start--;
  return pile.length-start;
}

// A FreeCell sequence must be transferable one card at a time. An empty
// destination column isn't available as intermediate storage.
export function capacity(s,to){
  let n=1;
  for(let i=CELL;i<CELL+s.size;i++) if(!s.piles[i].length) n++;
  for(let i=0;i<s.hidden.length;i++) if(i!==to && !s.piles[i].length) n*=2;
  return n;
}

export function legal(s,move){
  if(!Array.isArray(move) || !move.every(Number.isInteger)) return false;
  const [from,to,n]=move;
  const {id,piles}=s;
  if(from===STOCK){
    if(move.length!==1) return false;
    if(id==='klondike') return !!(piles[STOCK].length || piles[WASTE].length);
    return id==='spider' && piles[STOCK].length>0 && s.hidden.every((_,i)=>piles[i].length);
  }
  if(move.length!==3 || from===to || n<1 || n>movable(s,from) || !piles[to]) return false;
  const next=piles[from].at(-n), dest=piles[to];
  if(home(to)) return id!=='spider' && n===1 && suit(next)===to-HOME && rank(next)===dest.length+1;
  if(cell(s,to)) return n===1 && !dest.length;
  if(to>=s.hidden.length || (id==='freecell' && n>capacity(s,to))) return false;
  if(!dest.length) return id!=='klondike' || rank(next)===13;
  return id==='spider' ? rank(dest.at(-1))===rank(next)+1 : pair(s,dest.at(-1),next);
}

function expose(s,i){
  if(i>=s.hidden.length) return;
  const pile=s.piles[i];
  if(s.id==='spider' && movable(s,i)===13) s.piles[DONE].push(...pile.splice(-13));
  if(pile.length && pile.length===s.hidden[i]) s.hidden[i]--;
}

export function play(s,move){
  if(!legal(s,move)) return false;
  const [from,to,n]=move;
  const {piles}=s;
  const stock=piles[STOCK], waste=piles[WASTE];
  const before=piles[DONE].length;
  if(from!==STOCK){
    piles[to].push(...piles[from].splice(-n));
    // Once the last card in the packet is played, uncover just the
    // previous top card. Only a new draw fans out another packet.
    if(from===WASTE) s.wasteCount=waste.length ? Math.max(1,s.wasteCount-1) : 0;
    expose(s,from);
    expose(s,to);
  }else if(s.id==='spider'){
    for(let i=0;i<10;i++){
      piles[i].push(stock.pop());
      expose(s,i);
    }
  }else if(stock.length){
    s.wasteCount=Math.min(s.size,stock.length);
    for(let i=0;i<s.wasteCount;i++) waste.push(stock.pop());
  }else{
    while(waste.length) stock.push(waste.pop());
    s.wasteCount=0;
  }
  s.history.push(move);
  s.moves++;
  return home(to) || piles[DONE].length>before ? 'match' : 'place';
}

// Replaying a compact log keeps saves small, including multi-run Spider
// deals. It also checks that undo and resume use exactly the original deck.
function replay(s,count){
  const copy=create(s.id,s.size,s.seed,s.level);
  // Only the prefix played before the update used draw-one. Undo can
  // shorten that prefix, but a new draw must always use the current rule.
  if(s.singleUntil){
    copy.singleUntil=Math.min(count,s.singleUntil);
    if(copy.singleUntil) copy.size=1;
  }
  for(let i=0;i<count;i++){
    if(!play(copy,s.history[i])) return null;
    if(i+1===copy.singleUntil) copy.size=s.size;
  }
  copy.hints=s.hints;
  return copy;
}

export function undo(s){
  if(!s.moves) return false;
  Object.assign(s,replay(s,s.moves-1));
  return 'undo';
}

export function canResume(s,id){
  if(s.id!==id || !Number.isInteger(s.seed) || s.seed<0 || s.seed>0xffffffff ||
     !Number.isInteger(s.level) || s.level<0 || s.level>100 ||
     !Number.isSafeInteger(s.hints) || s.hints<0 || !Array.isArray(s.history) ||
     s.history.length!==s.moves) return false;
  if(s.singleUntil!=null && (id!=='klondike' || s.size!==3 || !Number.isInteger(s.singleUntil) ||
     s.singleUntil<0 || s.singleUntil>s.moves)) return false;
  const copy=replay(s,s.moves);
  if(!copy || JSON.stringify(copy.piles)!==JSON.stringify(s.piles) ||
    JSON.stringify(copy.hidden)!==JSON.stringify(s.hidden)) return false;
  // Older saves did not track how many cards were in the last draw.
  if(id==='klondike') s.wasteCount=copy.wasteCount;
  return true;
}

export function foundation(s,from){
  const move=[from,HOME+suit(s.piles[from].at(-1)),1];
  return legal(s,move) ? move : null;
}

export function finishMoves(s){
  if(s.id==='spider' || s.hidden.some(Boolean)) return null;
  const copy={...s,piles:s.piles.map(p=>p.slice()),hidden:s.hidden.slice(),history:[]};
  let recycled=false;
  while(progress(copy)[0]<52){
    const from=copy.piles.findIndex((p,i)=>p.length && !home(i) && foundation(copy,i));
    if(from>=0){
      play(copy,foundation(copy,from));
      recycled=false;
      continue;
    }
    // A complete pass without progress repeats the same draw packets.
    // Never commit a partial finish or reach under a blocked waste card.
    if(s.id!=='klondike') return null;
    if(!copy.piles[STOCK].length){
      if(recycled) return null;
      recycled=true;
    }
    if(!play(copy,[STOCK])) return null;
  }
  return copy.history.length ? copy.history : null;
}

export function targets(s,from,n){
  const result=[];
  for(let to=0;to<STOCK;to++) if(legal(s,[from,to,n])) result.push(to);
  return result;
}

// A grip on the bottom card may also mean a run ending in that card.
// FreeCell can have very narrow exposed strips. Include longer legal
// runs containing the touched card without ever dropping part of a grip.
// A nonempty column accepts at most one rank. If several lengths fit
// (empty Spider or FreeCell column), keep the explicitly touched length.
export function touchMoves(s,from,n){
  const choices=new Map();
  const max=n===1 || s.id==='freecell' ? movable(s,from) : n;
  for(let count=n;count<=max;count++){
    for(const to of targets(s,from,count)){
      if(!choices.has(to)) choices.set(to,count);
    }
  }
  return choices;
}

export function hint(s){
  const {piles,hidden,id,history}=s;
  if(s.level && id==='spider'){
    const route=campaignDeal({...s,piles:[]},seededRandom(s.seed),STOCK);
    if(history.every((move,i)=>String(move)===String(route[i]))) return route[s.moves];
  }
  let best,score=-Infinity;
  function consider(move,value){
    const [from,to,n]=move;
    for(let i=history.length-1;i>=0 && i>=history.length-12;i--){
      const [a,b,count]=history[i];
      if(a===STOCK) break;
      if(n===count && ((from===b && to===a) || (from===a && to===b))) value-=i===history.length-1 ? 150 : 40;
    }
    if(value>score){score=value;best=move;}
  }
  for(let from=0;from<WASTE+1;from++){
    if(home(from)) continue;
    const pile=piles[from], max=movable(s,from);
    if(!max) continue;
    const goal=foundation(s,from);
    if(goal) consider(goal,120-rank(pile.at(-1)));
    for(let n=max;n>0;n--){
      const card=pile.at(-n);
      const reveal=hidden[from] && pile.length-n===hidden[from];
      for(const to of targets(s,from,n)){
        if(home(to)) continue;
        const move=[from,to,n], dst=piles[to];
        if(cell(s,to)){
          if(!cell(s,from)) consider(move,20-rank(pile.at(-2) ?? card));
          break;
        }
        if(!dst.length && n===pile.length && from<hidden.length) continue;
        const same=dst.length && suit(dst.at(-1))===suit(card);
        const splits=n<max;
        let value=reveal ? 85 : from>=CELL ? 70 : 45;
        if(id==='spider' && dst.length) value+=same ? 20 : -30;
        if(splits) value-=60;
        if(!dst.length && !reveal) value-=12;
        consider(move,value+n);
      }
    }
  }
  if(legal(s,[STOCK]) && score<10) return [STOCK];
  return best;
}

function migrateKlondike(save){
  if(save.drawThreeDefault) return;
  save.boards??={};
  function upgrade(board){
    if(board?.size!==1) return;
    if(board.moves) board.singleUntil=board.moves;
    board.size=3;
  }
  for(const [level,board] of Object.entries(save.boards)){
    // Use the verified draw-three deal on untouched levels. Keep the
    // original seed and all cards in place in games already underway.
    if(board?.size===1 && !board.moves && !board.hints) delete save.boards[level];
    else upgrade(board);
  }
  if(save.recordRun?.size===1) save.recordRun.size=3;
  upgrade(save.recordRun?.board);
  upgrade(save.free);
  save.drawThreeDefault=true;
}

export function rules(id){
  const range=sizeRange(id==='klondike' ? [3,1] : id==='freecell' ? [4,3,2] : [1,2,4]);
  if(id==='klondike'){
    range.stage=()=>3;
    range.record=[3];
  }
  const baseSeed={klondike:9127,freecell:5273,spider:8245}[id];
  return {
    range,baseSeed,migrate:id==='klondike' ? migrateKlondike : undefined,
    create(size,seed,level){
      const index=solvedDeals[id]?.[level-1];
      if(index) seed=(baseSeed+Math.imul(index,2654435761))>>>0;
      return create(id,size,seed,level);
    },
    canResume:s=>canResume(s,id),progress,
    cost:s=>s.hints,limit:()=>3,score:s=>s.hints<=3 ? 3 : s.hints<=6 ? 2 : 1
  };
}
