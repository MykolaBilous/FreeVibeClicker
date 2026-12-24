import {seededRandom} from '../../random.js';
import {sizeRange} from '../../shared/campaign.js';

export const baseSeed=712498;
export const generator=1;
export const range=sizeRange([3,4,5,6,7,8,9,10],8);
export const width=7;
const cells=Array.from({length:width*width},(_,i)=>i);
const spawn=cells.length-4;
const integer=(n,min,max)=>Number.isSafeInteger(n) && n>=min && n<=max;
export const x=i=>i%width;
export const y=i=>Math.floor(i/width);
const distance=(a,b)=>Math.abs(x(a)-x(b))+Math.abs(y(a)-y(b));
const radius=(a,b)=>Math.max(Math.abs(x(a)-x(b)),Math.abs(y(a)-y(b)));
const neighbors=cells.map(i=>[i-width,i+1,i-1,i+width].filter(j=>cells.includes(j) && distance(i,j)===1));
const health={knight:3,bat:2,witch:2,brute:5};
export const relics=['fang','sun','wick','torch','leech','plate','rose','storm','chain','glass','crown','feather'];
const has=(s,id)=>s.relics.includes(id);
export const capacity=s=>has(s,'wick') ? 3 : 4;
export const power=s=>2+Number(has(s,'fang'))+2*has(s,'glass');
export const fire=s=>3+2*has(s,'torch');
export const inReach=(s,cell)=>has(s,'sun') || radius(s.pos,cell)<=2;
export const progress=s=>[s.floor-1+Number(s.won),s.size];
export const lost=s=>s.hp===0;
export const cost=s=>s.wounds+s.hints;
export const limit=s=>s.size-1;
export const score=s=>cost(s)<=limit(s) ? 3 : cost(s)<=s.size*2 ? 2 : 1;
export const danger=(s,i)=>s.enemies.some(e=>e.aim.includes(i));

// The same short flood fill checks new walls, steers pursuers and finds the
// first step when the player taps a distant destination.
function distances(target,blocked) {
  const steps=Array(cells.length).fill(Infinity);
  steps[target]=0;
  const queue=[target];
  for(const i of queue) for(const j of neighbors[i]){
    if(steps[j]!==Infinity || blocked.includes(j)) continue;
    steps[j]=steps[i]+1;
    queue.push(j);
  }
  return steps;
}
export function stepTo(s,target) {
  if(target===s.pos || !cells.includes(target) || s.walls.includes(target)) return;
  const steps=distances(target,s.key>=0 ? [...s.walls,s.gate] : s.walls);
  return neighbors[s.pos].find(i=>steps[i]<steps[s.pos]);
}

function enter(s) {
  const random=seededRandom((s.seed+Math.imul(s.floor,0x9e3779b1))>>>0);
  const last=s.floor===s.size;
  const gate=last ? -1 : 1+random(5);
  const free=cells.filter(i=>i!==spawn && i!==gate && i!==spawn-width);
  const take=condition=>{
    const choices=free.filter(condition);
    const item=choices[random(choices.length)];
    free.splice(free.indexOf(item),1);
    return item;
  };
  const key=last ? -1 : take(i=>y(i)>=1 && y(i)<=3 && (gate>3 ? x(i)<2 : x(i)>4));
  const chest=take(i=>s.floor===1 ? i===spawn-2*width : y(i)>=3 && distance(i,spawn)>=2);
  const potion=take(i=>y(i)>0 && y(i)<5 && distance(i,chest)>1);
  const enemies=[];
  function spawnEnemy(kind,pos,hp){
    enemies.push({kind,pos,hp,max:hp,aim:[],attacks:0});
  }
  if(last) spawnEnemy('king',take(i=>y(i)===0 && x(i)===3),4+2*s.size);
  const count=last ? Math.floor((s.size-2)/2) : Math.min(5,2+Math.floor((s.floor-1)/2)+Number(s.size>=7));
  const kinds=s.floor===1 ? ['bat','knight'] : ['witch','knight','bat','brute'];
  for(let i=0;i<count;i++){
    const kind=kinds[(i+s.seed+s.floor)%kinds.length];
    const pos=take(i=>distance(i,spawn)>=4 && y(i)<5);
    spawnEnemy(kind,pos,health[kind]+Number(s.size>=6 && kind!=='bat'));
  }
  const walls=[];
  // Keep the floor connected even with a locked gate. No key or treasure
  // can end up behind a door that itself needs the key.
  const countWalls=7+random(4);
  while(free.length && walls.length<countWalls){
    const next=take(()=>true);
    const blocked=[gate,next,...walls];
    const steps=distances(spawn,blocked);
    if(cells.every(i=>blocked.includes(i) || steps[i]<Infinity) &&
        (last || neighbors[gate].some(i=>steps[i]<Infinity))) walls.push(next);
  }
  Object.assign(s,{gate,key,chest,potion,enemies,walls,pos:spawn,
    shield:has(s,'plate') ? 2 : 0,theme:(s.seed+s.floor-1)%3});
}

export function create(size,seed) {
  const s={size,seed,generator,floor:1,moves:0,hints:0,wounds:0,kills:0,
    hp:7,maxHp:7,charge:2,relics:[],offer:[],won:false};
  enter(s);
  return s;
}

function treasure(s) {
  const random=seededRandom(s.seed^Math.imul(s.floor,0x85ebca6b));
  const choices=relics.filter(id=>!has(s,id));
  for(let i=0;i<3;i++) s.offer.push(choices.splice(random(choices.length),1)[0]);
}
export function choose(s,id) {
  if(!s.offer.includes(id) || lost(s) || s.won) return false;
  s.offer=[];
  s.relics.push(id);
  if(id==='glass') s.maxHp-=2;
  if(id==='rose') { s.maxHp+=3; s.hp+=3; }
  if(id==='plate') s.shield=2;
  s.hp=Math.min(s.hp,s.maxHp);
  s.charge=Math.min(capacity(s),s.charge);
  return true;
}

function ray(s,from,dir) {
  const line=[];
  for(let i=from;neighbors[i].includes(i+dir) && !s.walls.includes(i+dir);i+=dir) line.push(i+dir);
  return line;
}
function aim(s,e) {
  const {pos,kind}=e;
  const d=distance(pos,s.pos);
  const close=radius(pos,s.pos)<=1;
  if(kind==='king' && e.attacks%2===0){
    const cross=[-width,1,-1,width].flatMap(dir=>ray(s,pos,dir));
    if(cross.includes(s.pos)) return cross;
  }
  if((kind==='brute' || kind==='king') && close){
    return cells.filter(i=>i!==pos && !s.walls.includes(i) && radius(pos,i)<=1);
  }
  if(kind==='witch' && !e.cooldown && (x(pos)===x(s.pos) || y(pos)===y(s.pos))){
    const line=ray(s,pos,(s.pos-pos)/d);
    if(line.includes(s.pos)) return line;
  }
  if(kind==='bat' && close || d===1) return [s.pos];
  return [];
}
export const damage=e=>e.rage ? 3 : e.kind==='king' || e.kind==='brute' ? 2 : 1;

// Only the previous turn's red cells can deal damage. A newly armed
// monster always gives the player a full action before resolving its hit.
function enemiesAct(s,flashed) {
  for(const e of s.enemies){
    if(flashed && inReach(s,e.pos)){e.aim=[];continue;}
    if(e.aim.length){
      if(e.aim.includes(s.pos)){
        const blocked=Math.min(s.shield,damage(e));
        const hit=Math.min(s.hp,damage(e)-blocked);
        s.shield-=blocked;
        s.hp-=hit;
        s.wounds+=hit;
      }
      e.attacks++;
      if(e.kind==='witch') e.cooldown=true;
      e.aim=[];
    } else {
      e.aim=aim(s,e);
      e.cooldown=false;
      if(e.aim.length) continue;
      const avoid=s.walls.concat(s.enemies.map(other=>other.pos));
      if(s.key>=0) avoid.push(s.gate);
      const steps=distances(s.pos,avoid);
      let best=Infinity, next=e.pos;
      for(const i of neighbors[e.pos]){
        if(steps[i]<best && i!==s.pos){next=i;best=steps[i];}
      }
      e.pos=next;
      e.aim=aim(s,e);
    }
  }
}

function resolveKills(s) {
  // An explosion can start a chain, but every enemy explodes only once.
  let index;
  while((index=s.enemies.findIndex(e=>e.hp<=0))!==-1){
    const [foe]=s.enemies.splice(index,1);
    s.kills++;
    if(has(s,'leech')) s.hp=Math.min(s.maxHp,s.hp+1);
    if(has(s,'crown')) s.charge=Math.min(capacity(s),s.charge+1);
    if(has(s,'chain')) for(const e of s.enemies) if(radius(e.pos,foe.pos)<=1) e.hp-=2;
    if(foe.kind==='king') s.won=true;
  }
}

// At half health the king calls guards once. Their first action, like
// every other attack, is telegraphed, so a low-health fox can still evade.
function royalGuard(s){
  const king=s.enemies.find(e=>e.kind==='king');
  if(!king || king.rage || king.hp*2>king.max) return;
  king.rage=true;
  const open=cells.filter(i=>i!==s.pos && !s.walls.includes(i) && i!==s.potion &&
    i!==s.chest && !s.enemies.some(e=>e.pos===i));
  open.sort((a,b)=>distance(a,king.pos)-distance(b,king.pos));
  for(const kind of s.size>=5 ? ['bat','witch'] : ['bat']){
    const pos=open.shift();
    s.enemies.push({kind,pos,hp:health[kind],max:health[kind],aim:[],attacks:0});
  }
}

// Actions are adjacent cell indices or the two explicit buttons. Invalid
// gestures and opening the pack never spend a turn.
export function play(s,action) {
  if(s.won || lost(s) || s.offer.length) return;
  const flash=action==='flare';
  let effect='place';
  if(flash){
    if(s.charge<capacity(s) || !s.enemies.some(e=>inReach(s,e.pos))) return;
    s.charge=0;
    for(const e of s.enemies) if(inReach(s,e.pos)) e.hp-=fire(s);
    effect='match';
  } else if(action!=='wait'){
    if(!neighbors[s.pos].includes(action) || s.walls.includes(action) || (action===s.gate && s.key>=0)) return;
    const foe=s.enemies.find(e=>e.pos===action);
    s.charge=Math.min(capacity(s),s.charge+1);
    if(foe){
      foe.hp-=power(s);
      if(has(s,'storm')) for(const e of s.enemies) if(e!==foe && radius(action,e.pos)<=1) e.hp-=2;
      effect='match';
    } else {
      s.pos=action;
      if(action===s.gate){
        s.floor++;
        s.moves++;
        if(has(s,'feather')) s.hp=Math.min(s.maxHp,s.hp+2);
        enter(s);
        return 'match';
      }
      if(action===s.key){s.key=-1;effect='match';}
      if(action===s.chest){s.chest=-1;treasure(s);effect='match';}
      if(action===s.potion && s.hp<s.maxHp){
        s.potion=-1;
        s.hp=Math.min(s.maxHp,s.hp+3);
        effect='match';
      }
    }
  }
  s.moves++;
  resolveKills(s);
  if(!s.won) {
    enemiesAct(s,flash);
    if(s.floor===s.size) royalGuard(s);
  }
  if(lost(s)){s.offer=[];return 'arrowBump';}
  return effect;
}

export function hint(s) {
  if(s.won || lost(s) || s.offer.length) return;
  const adjacent=s.enemies.filter(e=>distance(s.pos,e.pos)===1);
  const targets=s.enemies.filter(e=>inReach(s,e.pos));
  if(s.charge===capacity(s) && targets.length) return 'flare';
  const safe=neighbors[s.pos].filter(i=>!s.walls.includes(i) &&
    (i!==s.gate || s.key<0) && !danger(s,i) && !s.enemies.some(e=>e.pos===i));
  const threat=s.enemies.filter(e=>e.aim.includes(s.pos));
  if(threat.length===1 && adjacent.includes(threat[0]) && threat[0].hp<=power(s)) return threat[0].pos;
  if(!threat.length && adjacent.length) return adjacent[0].pos;
  const target=[s.hp<=3 ? s.potion : -1,s.chest,s.key,s.gate,s.enemies.find(e=>e.kind==='king')?.pos]
    .find(i=>i>=0 && i!==s.pos);
  const next=stepTo(s,target);
  if(!threat.length || safe.includes(next)) return next;
  return safe[0] ?? adjacent[0]?.pos ?? next;
}

export function canResume(s) {
  const cell=i=>cells.includes(i);
  const unique=list=>new Set(list).size===list.length;
  return s.generator===generator && range.allows(s.size) && integer(s.seed,0,0xffffffff) &&
    integer(s.floor,1,s.size) && cell(s.pos) && integer(s.theme,0,2) &&
    [s.moves,s.hints,s.kills,s.wounds].every(n=>integer(n,0,Number.MAX_SAFE_INTEGER)) &&
    integer(s.maxHp,5,10) && integer(s.hp,1,s.maxHp) && integer(s.shield,0,2) && !s.won &&
    Array.isArray(s.relics) && Array.isArray(s.offer) && [0,3].includes(s.offer.length) &&
    [...s.relics,...s.offer].every(id=>relics.includes(id)) && unique([...s.relics,...s.offer]) &&
    integer(s.charge,0,capacity(s)) && Array.isArray(s.walls) && s.walls.every(cell) &&
    [s.gate,s.key,s.potion,s.chest].every(i=>i===-1 || cell(i) && !s.walls.includes(i)) &&
    Array.isArray(s.enemies) && s.enemies.every(e=>e && cell(e.pos) && Array.isArray(e.aim) &&
      e.aim.every(cell) && integer(e.attacks,0,s.moves) && (Object.hasOwn(health,e.kind) || e.kind==='king') &&
      integer(e.max,1,20) && integer(e.hp,1,e.max)) &&
    (s.floor===s.size ? s.enemies.some(e=>e.kind==='king') : s.gate!==-1) &&
    unique([s.pos,...s.walls,...s.enemies.map(e=>e.pos)]);
}
