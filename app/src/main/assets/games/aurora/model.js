import {seededRandom} from '../../random.js';
import {campaignLength} from '../../shared/campaign.js';

export const SIZE=8;
export const baseSeed=78133;
const count=SIZE*SIZE;
const ROW=5, COLUMN=6, BOMB=7, PRISM=8, CRATE=9, LANTERN=10, FROST=11, EMPTY=-1;
const cells=Array.from({length:count},(_,i)=>i);
const row=i=>Math.floor(i/SIZE);
const col=i=>i%SIZE;
const adjacent=cells.map(i=>cells.filter(j=>Math.abs(row(i)-row(j))+Math.abs(col(i)-col(j))===1));
const gem=kind=>kind>=0 && kind<ROW;
const special=kind=>kind>=ROW && kind<=PRISM;

// One symbol per cell, top to bottom. Short patterns are anchored to the bottom.
// # = wood, * = frost, o = lantern. Later districts change lanes and colors.
const layouts=[
  [12,{0:8,2:8}],
  [14,{1:12,3:12}],
  [14,{2:20}],
  [16,{0:12,1:12,3:12}],

  [14,{1:12},'..####.. ..####..'],
  [15,{},'..#..#.. .##..##. ..#..#.. .##..##.'],
  [16,{3:16},'..#..#.. .#....#. #......# .#....#. ..#..#..'],
  [17,{0:14,2:14},'...##... ..####.. .##..##. ##....##'],

  [16,{},'..****.. ..****.. ..****.. ........ ........'],
  [18,{4:14},'.*....*. .**..**. ..****.. .**..**. .*....*. ........'],
  [19,{},'.**..**. .*#..#*. ..****.. ..*##*.. ..****..'],
  [20,{2:16},'...**... ..*##*.. .*#..#*. .*#..#*. ..*##*.. ...**... ........'],

  [15,{3:12},'...o.... ........ ........ ........ ........ ........'],
  [21,{},'..o..o.. ........ ........ ........ ..#..#.. .##..##. ........'],
  [22,{1:16},'.o....o. ........ ........ ..****.. .**..**. ..****.. ........'],
  [23,{},'..o..o.. ........ ..#..#.. .##..##. .**..**. ..****.. ..****.. ........'],

  [19,{0:22,4:18},'.#....#. ..#..#.. ...##... ..#..#.. .#....#.'],
  [21,{},'...**... ..****.. .**##**. **####** .**##**. ..****.. ...**...'],
  [24,{4:18},'.o....o. ...o.... ........ ........ ...##... ..####.. .##..##. ........'],
  [25,{},'.o....o. ........ .**..**. ..*##*.. .**##**. .*#..#*. .*#..#*. .**..**.'],

  [22,{2:20},'..****.. .*#..#*. **....** **....** .*#..#*. ..****.. ........'],
  [26,{1:20},'.o..o... ...o..o. ........ ........ .**..**. .**..**. ..****.. ........'],
  [25,{},'...oo... ........ .##..##. .**##**. ..****.. .**##**. .##..##. ........'],
  [28,{},'.o....o. ...oo... ...**... .*#**#*. ..*##*.. .*#**#*. .**..**. ..****..']
];

function levelSpec(index) {
  const pass=index<4 ? 0 : Math.floor((index-4)/20);
  const layout=index<4 ? index : 4+(index-4)%20;
  const [moves,targets,pattern='']=layouts[layout];
  const colors=index<9 || index===12 ? 4 : 5;
  const goals={}, crates=[], frost=[], lanterns=[];
  for(const [color,total] of Object.entries(targets)){
    goals[(Number(color)+pass)%colors]=total+pass*2;
  }
  const map=pattern.replaceAll(' ','').padStart(count,'.');
  for(const i of cells){
    // Keep rescue lanes away from the corners, where a lantern can cut
    // off the last tile underneath it from almost all adjacent matches.
    const x=col(i);
    const slot=row(i)*SIZE+(x===0 || x===SIZE-1 ? x : 1+(x-1+pass)%6);
    if(map[i]==='#') crates.push(slot);
    if(map[i]==='*') frost.push(slot);
    if(map[i]==='o') lanterns.push(slot);
  }
  if(crates.length) goals[CRATE]=crates.length;
  if(lanterns.length) goals[LANTERN]=lanterns.length;
  if(frost.length) goals[FROST]=frost.length;
  return {colors,goals,crates,lanterns,frost,moves};
}

export const LEVELS=Array.from({length:campaignLength},(_,i)=>levelSpec(i));

function swap(board,a,b){
  const temp=board[a];
  board[a]=board[b];
  board[b]=temp;
}

// Only the two swapped positions can create a new line on a settled board.
function matchedAt(board,i){
  const color=board[i];
  if(!gem(color)) return false;
  const x=col(i);
  return (x>=2 && board[i-1]===color && board[i-2]===color) ||
    (x<=SIZE-3 && board[i+1]===color && board[i+2]===color) ||
    (x>0 && x<SIZE-1 && board[i-1]===color && board[i+1]===color) ||
    (board[i-SIZE]===color && board[i-2*SIZE]===color) ||
    (board[i+SIZE]===color && board[i+2*SIZE]===color) ||
    (board[i-SIZE]===color && board[i+SIZE]===color);
}

function legal(board,a,b){
  if(board[a]===CRATE || board[b]===CRATE) return false;
  if(special(board[a]) || special(board[b])) return true;
  if(board[a]===board[b]) return false;
  swap(board,a,b);
  const match=matchedAt(board,a) || matchedAt(board,b);
  swap(board,a,b);
  return match;
}

function playable(board){
  return board.some(special) || cells.some(a=>adjacent[a].some(b=>a<b && legal(board,a,b)));
}

function deal(board,colors,random){
  for(let attempt=0;attempt<20;attempt++){
    for(const i of cells){
      if(!gem(board[i])) continue;
      // There are at most two forbidden colors, one in each direction.
      let color=random(colors);
      while((col(i)>1 && board[i-1]===color && board[i-2]===color) ||
            (board[i-SIZE]===color && board[i-2*SIZE]===color)) color=(color+1)%colors;
      board[i]=color;
    }
    if(playable(board)) return;
  }
  board[board.findIndex(gem)]=ROW;
}

export function createGame(level=1,seed=0){
  const spec=LEVELS[level-1];
  if(!Number.isInteger(level) || !spec) throw new RangeError('Invalid Aurora level');
  const board=Array(count).fill(0), frost=Array(count).fill(0);
  for(const i of spec.crates) board[i]=CRATE;
  for(const i of spec.lanterns) board[i]=LANTERN;
  for(const i of spec.frost) frost[i]=1;
  deal(board,spec.colors,seededRandom(seed));
  return {level,seed:seed>>>0,moves:0,limit:spec.moves,hammer:1,board,frost,goals:{...spec.goals},status:'playing'};
}

// Merge intersecting lines into one group. A cross must make just one bomb,
// even if both bars would separately award a stripe.
function matches(board,to,from){
  const groups=[];
  for(const step of [1,SIZE]){
    for(const i of cells){
      if(!gem(board[i])) continue;
      const offset=step===1 ? col(i) : row(i);
      if(offset>SIZE-3 || (offset && board[i-step]===board[i])) continue;
      let n=1;
      while(offset+n<SIZE && board[i+n*step]===board[i]) n++;
      if(n<3) continue;
      const line=Array.from({length:n},(_,j)=>i+j*step);
      const group={cells:new Set(line),center:line[Math.floor(n/2)],
        kind:n>=5 ? PRISM : n===4 ? (step===1 ? ROW : COLUMN) : null};
      for(let j=groups.length-1;j>=0;j--){
        const other=groups[j];
        const intersection=line.find(k=>other.cells.has(k));
        if(intersection===undefined) continue;
        for(const k of other.cells) group.cells.add(k);
        group.center=intersection;
        group.kind=other.kind===PRISM || group.kind===PRISM ? PRISM : BOMB;
        groups.splice(j,1);
      }
      groups.push(group);
    }
  }
  const hit=new Set(), created=new Map();
  for(const group of groups){
    for(const i of group.cells) hit.add(i);
    if(group.kind){
      const place=group.cells.has(to) ? to : group.cells.has(from) ? from : group.center;
      created.set(place,group.kind);
    }
  }
  return {hit,created,fired:[]};
}

function mostCommon(board){
  const totals=[0,0,0,0,0];
  for(const kind of board) if(gem(kind)) totals[kind]++;
  return totals.indexOf(Math.max(...totals));
}

// Determine blast footprints before removing anything. Retriggering an
// already visited special never doubles the collection of a goal.
function blast(board,from,to){
  const hit=new Set(), fired=[];
  const a=board[from], b=board[to];
  const combo=from!==to && special(a) && special(b);
  const focus=special(b) ? to : from;
  const other=focus===from ? b : a;
  function fire(index,kind,color){
    fired.push({index,kind});
    hit.add(index);
    for(const i of cells){
      if((kind===ROW && row(i)===row(index)) ||
        (kind===COLUMN && col(i)===col(index)) ||
        (kind===BOMB && Math.abs(col(i)-col(index))<=1 && Math.abs(row(i)-row(index))<=1) ||
        (kind===PRISM && board[i]===color)) hit.add(i);
    }
  }
  if(combo){
    fired.push({index:from,kind:a},{index:to,kind:b});
    hit.add(from);
    hit.add(to);
    if(a===PRISM || b===PRISM){
      const partner=a===PRISM ? b : a;
      const color=mostCommon(board);
      for(const i of cells){
        if(partner===PRISM) hit.add(i);
        else if(board[i]===color) fire(i,partner);
      }
    }else{
      const bombs=Number(a===BOMB)+Number(b===BOMB);
      for(const i of cells){
        const x=Math.abs(col(i)-col(to)), y=Math.abs(row(i)-row(to));
        if(bombs===2 ? Math.max(x,y)<=2 : Math.min(x,y)<=bombs) hit.add(i);
      }
    }
  }else if(special(board[focus])){
    fire(focus,board[focus],gem(other) ? other : mostCommon(board));
  }else hit.add(from); // Single hammer strike.
  // Set iteration visits newly added positions too. Each one is visited once.
  for(const i of hit){
    if(special(board[i]) && i!==focus && !(combo && i===from)) fire(i,board[i],mostCommon(board));
  }
  return {hit,fired,created:new Map()};
}

function addCrates(board,hit){
  for(const i of hit){
    if(!gem(board[i])) continue;
    for(const j of adjacent[i]) if(board[j]===CRATE) hit.add(j);
  }
}

function clear(game,{hit,created,fired}){
  const {goals,board,frost}=game;
  const removed=[];
  for(const i of hit){
    const kind=board[i];
    if(frost[i]){
      frost[i]=0;
      goals[FROST]--;
    }
    if(kind===LANTERN && row(i)!==SIZE-1) continue;
    if(goals[kind]) goals[kind]--;
    board[i]=created.get(i) ?? EMPTY;
    removed.push(i);
  }
  return {type:'clear',removed,fired};
}

// Wood separates each column into independent gravity segments. Spawn new
// gems from the top of the segment. A lantern cannot pass through a crate.
function fall(board,colors,random){
  const drops=[];
  for(let x=0;x<SIZE;x++){
    let dest=count-SIZE+x;
    for(let i=dest;i>=x-SIZE;i-=SIZE){
      if(i<0 || board[i]===CRATE){
        const top=row(i)+1;
        let source=x-SIZE;
        while(dest>i){
          board[dest]=random(colors);
          drops.push({from:source,to:dest,top});
          source-=SIZE;
          dest-=SIZE;
        }
        dest=i-SIZE;
      }else if(board[i]!==EMPTY){
        if(i!==dest){
          board[dest]=board[i];
          drops.push({from:i,to:dest});
        }
        dest-=SIZE;
      }
    }
  }
  return {type:'fall',drops};
}

function status(game){
  if(Object.values(game.goals).every(value=>value===0)) return 'won';
  return game.moves>=game.limit ? 'lost' : 'playing';
}

export function play(state,from,to=from,hammer=false){
  if(state.status!=='playing' || !Number.isInteger(from) || !Number.isInteger(to) ||
    from<0 || to<0 || from>=count || to>=count) return null;
  const board=state.board.slice();
  if(hammer){
    if(!state.hammer || from!==to || state.board[from]===LANTERN) return null;
  }else if(from===to ? !special(state.board[from]) :
    !adjacent[from].includes(to) || !legal(board,from,to)) return null;

  const frost=state.frost.slice(), goals={...state.goals};
  const game={...state,board,frost,goals};
  if(hammer) game.hammer--;
  else game.moves++;
  const frames=[];
  function frame(data){
    frames.push({...data,board:board.slice(),frost:frost.slice(),goals:{...goals}});
  }
  // Each action gets its own stream. A save only needs the original seed.
  const random=seededRandom(game.seed+Math.imul(game.moves+1-game.hammer,0x9e3779b9));
  const colors=LEVELS[game.level-1].colors;
  if(from!==to){
    swap(board,from,to);
    frame({type:'swap',from,to});
  }
  let reaction=hammer || special(board[from]) || special(board[to]) ?
    blast(board,from,to) : matches(board,to,from);
  while(reaction.hit.size){
    if(!hammer || reaction.fired.length) addCrates(board,reaction.hit);
    frame(clear(game,reaction));
    frame(fall(board,colors,random));
    hammer=false;
    reaction=matches(board);
    for(let i=count-SIZE;i<count;i++) if(board[i]===LANTERN) reaction.hit.add(i);
  }
  game.status=status(game);
  if(game.status==='playing' && !playable(board)){
    deal(board,colors,random);
    frame({type:'shuffle'});
  }
  return {game,frames};
}

// Prefer progress toward unfinished goals. Only inspect the first wave, not
// random refills, so hints do not predict a hidden cascade.
export function hint(game){
  if(game.status!=='playing') return null;
  const board=game.board.slice();
  let best=-Infinity, suggestion=null;
  function consider(a,b){
    if(!legal(board,a,b)) return;
    swap(board,a,b);
    const {hit,created}=special(board[a]) || special(board[b]) ? blast(board,a,b) : matches(board,b,a);
    addCrates(board,hit);
    let score=hit.size;
    for(const kind of created.values()) score+=kind===PRISM ? 25 : 11;
    for(const i of hit){
      if(game.goals[board[i]] && gem(board[i])) score+=3;
      if(board[i]===CRATE || game.frost[i]) score+=12;
      if(game.goals[LANTERN] && board[i]!==LANTERN && !created.has(i)){
        for(let above=i-SIZE;above>=0;above-=SIZE){
          if(board[above]===CRATE) break;
          if(board[above]===LANTERN) score+=10+row(above);
        }
      }
    }
    if(board[b]===LANTERN) score+=12*(row(b)-row(a));
    if(board[a]===LANTERN) score+=12*(row(a)-row(b));
    if(score>best){ best=score; suggestion=[a,b]; }
    swap(board,a,b);
  }
  for(const i of cells){
    if(special(board[i])) consider(i,i);
    for(const j of adjacent[i]) if(i<j) consider(i,j);
  }
  return suggestion;
}

export function validGame(game){
  if(!Number.isInteger(game?.level)) return false;
  const spec=LEVELS[game.level-1];
  const {seed,moves,limit,hammer,board,frost,goals}=game;
  if(!spec || !Number.isInteger(seed) || seed<0 || seed>0xffffffff ||
    !Number.isInteger(moves) || moves<0 || moves>spec.moves || limit!==spec.moves ||
    (hammer!==0 && hammer!==1) || !Array.isArray(board) || board.length!==count ||
    !Array.isArray(frost) || frost.length!==count || !goals || typeof goals!=='object' ||
    Array.isArray(goals) || Object.keys(goals).length!==Object.keys(spec.goals).length) return false;
  for(const [key,total] of Object.entries(spec.goals)){
    if(!Number.isInteger(goals[key]) || goals[key]<0 || goals[key]>total) return false;
  }
  for(const i of cells){
    const kind=board[i];
    if(!Number.isInteger(kind) || kind<0 || kind>LANTERN || (gem(kind) && kind>=spec.colors) ||
      (kind===CRATE && !spec.crates.includes(i)) || (kind===LANTERN && row(i)===SIZE-1) ||
      !(frost[i]===0 || (frost[i]===1 && spec.frost.includes(i))) || matchedAt(board,i)) return false;
  }
  return board.filter(kind=>kind===CRATE).length===(goals[CRATE] ?? 0) &&
    board.filter(kind=>kind===LANTERN).length===(goals[LANTERN] ?? 0) &&
    frost.filter(Boolean).length===(goals[FROST] ?? 0) &&
    game.status===status(game) && (game.status!=='playing' || playable(board.slice()));
}
