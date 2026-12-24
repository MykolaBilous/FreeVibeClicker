import {sizeRange} from '../../shared/campaign.js';
import {seededRandom} from '../../random.js';

export const generator=2;
export const baseSeed=407733;
export const range=sizeRange([3,4,5,6,7,8,9,10],8);
export const waveTime=15*60;
export const edge=1040;
export const enemyLimit=132;
export const gemLimit=180;
export const weapons=['bolt','sickle','nova','chain'];
export const runes=['ruby','boots','magnet','sand'];
export const skills=[...weapons,...runes,'life','shield'];
export const partner=id=>runes[weapons.indexOf(id)];
export const evolved=(s,id)=>s.skills[id]===3 && s.skills[partner(id)]>0;
export const wave=s=>Math.min(s.size,1+Math.floor(s.tick/waveTime));
export const lost=s=>s.hp<=0;
export const progress=s=>[s.won ? s.size+1 : Math.min(s.size,Math.floor(s.tick/waveTime)),s.size+1];
export const cost=s=>s.hits+s.hints;
export const limit=s=>s.size+2;
export const score=s=>cost(s)<=limit(s) ? 3 : cost(s)<=limit(s)*2 ? 2 : 1;
export const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
export const experience=level=>6+(level-1)*3;
const tau=2*Math.PI;
const distance2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
const bound=n=>clamp(n,-edge,edge);
const speed={bone:.74,bat:1.39,wolf:1.06,witch:.75,iron:.57,boss:.91};
const health={bone:11,bat:8,wolf:22,witch:24,iron:58};
export const radius={bone:12,bat:10,wolf:14,witch:13,iron:17,boss:31};
function random(s){
  // Store just one word so a resumed wave deals exactly the same items.
  s.random=(Math.imul(1664525,s.random)+1013904223)>>>0;
  return s.random/4294967296;
}
function spawn(s,kind,angle,r){
  const hp=kind==='boss' ? 420+35*s.size**2 : Math.ceil(health[kind]*(1+s.tick/9800));
  const x=s.x+r*Math.cos(angle),y=s.y+r*Math.sin(angle);
  // At the edge of the forest, reflect the spawn to the inward side.
  s.enemies.push({id:++s.serial,kind,hp,max:hp,
    x:Math.abs(x)>edge+54 ? 2*s.x-x : x,y:Math.abs(y)>edge+54 ? 2*s.y-y : y,
    face:x>s.x ? -1 : 1,hit:0,cut:0,cast:30+Math.floor(random(s)*70),rush:0,dx:0,dy:0});
}

export function create(size,seed){
  const s={size,seed,generator,random:seed,serial:0,moves:0,tick:0,x:0,y:0,face:1,running:false,
    hp:100,maxHp:100,guard:0,hits:0,hints:0,level:1,xp:0,kills:0,points:0,
    skills:Object.fromEntries(skills.map(id=>[id,Number(id==='bolt')])),
    enemies:[],bolts:[],gems:[],hazards:[],items:[],offer:[],reward:'',boss:false,won:false,
    next:9,bolt:1,nova:0,chain:0,second:0,shield:0};
  const shift=random(s)*tau;
  for(let i=0;i<14;i++) spawn(s,i%4===2?'bat':'bone',shift+i*2.4,105+i*9);
  for(let i=0;i<12;i++){
    const a=shift+i*2.4,r=177+Math.sqrt(i/11)*804;
    s.items.push({kind:i%2 ? 'shrine' : 'chest',x:r*Math.cos(a),y:r*Math.sin(a)});
  }
  return s;
}

// Non-interactive scenery never enters a save or a collision test.
export function scenery(seed){
  const rand=seededRandom(seed);
  const rocks=[];
  for(let y=-edge-180;y<edge+360;y+=240){
    for(let x=-edge-180;x<edge+360;x+=240){
      const rock={x:x+rand(180),y:y+rand(180),flip:rand(2),size:72+rand(75)};
      if(rock.x**2+rock.y**2>145**2) rocks.push(rock);
    }
  }
  return rocks;
}
export function start(s){
  if(lost(s) || s.won || s.offer.length) return false;
  s.moves=1;
  return true;
}

function offer(s,source){
  const pool=skills.filter(id=>s.skills[id]<3);
  const take=list=>list[Math.floor(random(s)*list.length)];
  const active=weapons.filter(id=>s.skills[id]>0);
  const weapon=take(active.filter(id=>s.skills[id]<3)) ?? take(weapons.filter(id=>!s.skills[id]));
  const rune=take(active.filter(id=>s.skills[id]===3 && !evolved(s,id)).map(partner));
  const cards=[weapon,rune].filter(Boolean);
  // A fresh weapon on the first draft makes the change immediately visible.
  if(s.level<=2 && cards.length<3){
    const fresh=weapons.filter(id=>!s.skills[id] && !cards.includes(id));
    if(fresh.length) cards.push(take(fresh));
  }
  while(cards.length<3){
    const options=pool.filter(id=>!cards.includes(id));
    cards.push(take(options.length ? options : ['heal','storm','vacuum'].filter(id=>!cards.includes(id))));
  }
  const pivot=Math.floor(random(s)*3);
  s.offer=cards.slice(pivot).concat(cards.slice(0,pivot));
  s.reward=source;
}
function levelUp(s){
  if(s.offer.length || s.xp<experience(s.level)) return;
  s.xp-=experience(s.level++);
  offer(s,'level');
}
export function choose(s,id){
  if(!s.offer.includes(id) || lost(s) || s.won) return false;
  s.offer=[];
  s.reward='';
  if(skills.includes(id)) s.skills[id]++;
  if(id==='life'){s.maxHp+=25;s.hp=Math.min(s.maxHp,s.hp+45);}
  if(id==='heal') s.hp=s.maxHp;
  if(id==='shield') s.shield=1;
  if(id==='vacuum') for(const g of s.gems) g.pull=true;
  if(id==='storm') s.second=1;
  levelUp(s);
  return true;
}

function direct(a,b){
  return Math.atan2(b.y-a.y,b.x-a.x);
}
function nearest(s,origin,range,skip){
  let result,min=range*range;
  for(const e of s.enemies){
    if(e.hp<=0 || skip?.has(e)) continue;
    const d=distance2(e,origin);
    if(d<min){min=d;result=e;}
  }
  return result;
}
export function blades(s,visit){
  const n=s.skills.sickle;
  if(!n) return;
  const angle=s.tick*(.065+.009*n)*(1+s.skills.sand*.16);
  for(let i=0;i<=n;i++){
    const a=angle+i*tau/(n+1);
    visit(s.x+Math.cos(a)*63,s.y+Math.sin(a)*63,a);
    if(evolved(s,'sickle')) visit(s.x+Math.cos(-a)*102,s.y+Math.sin(-a)*102,-a);
  }
}
function strike(s,e,base,events){
  if(e.hp<=0) return;
  const damage=Math.round(base*(1+.23*s.skills.ruby));
  e.hp-=damage;
  e.hit=6;
  if(e.hp>0 && e.kind!=='boss'){
    e.x+=(e.x-s.x)*.025;
    e.y+=(e.y-s.y)*.025;
  }
  events.push({kind:'hit',x:e.x,y:e.y,value:damage,fatal:e.hp<=0});
}
function burst(s,events,r){
  events.push({kind:'nova',x:s.x,y:s.y,r});
  for(const e of s.enemies) if(distance2(e,s)<=r*r) strike(s,e,16+6*s.skills.nova,events);
}
function weaponsFire(s,events){
  const k=s.skills;
  const rate=1+k.sand*.16;
  if(--s.bolt<=0){
    const target=nearest(s,s,248);
    if(target){
      const fire=evolved(s,'bolt');
      const n=k.bolt+(fire?2:0);
      const angle=direct(s,target);
      if(!s.running) s.face=target.x>=s.x ? 1 : -1;
      s.bolt=Math.round((26-k.bolt*2)/rate);
      for(let i=0;i<n;i++){
        const a=angle+(i%2?-1:1)*Math.ceil(i/2)*.17;
        s.bolts.push({x:s.x,y:s.y,dx:Math.cos(a)*7,dy:Math.sin(a)*7,life:41,hit:[],fire});
      }
    }
  }
  for(let i=s.bolts.length-1;i>=0;i--){
    const b=s.bolts[i];
    b.x+=b.dx;b.y+=b.dy;b.life--;
    for(const e of s.enemies){
      if(e.hp<=0 || distance2(b,e)>(radius[e.kind]+5)**2 || b.hit.includes(e.id)) continue;
      b.hit.push(e.id);
      strike(s,e,12+3*k.bolt,events);
      if(b.hit.length>=(b.fire?6:2)){b.life=0;break;}
    }
    if(!b.life) s.bolts.splice(i,1);
  }
  if(k.sickle) blades(s,(x,y)=>{
    for(const e of s.enemies) if(!e.cut && (x-e.x)**2+(y-e.y)**2<(radius[e.kind]+15)**2){
      strike(s,e,8+4*k.sickle,events);e.cut=13;
    }
  });
  if(k.nova && --s.nova<=0){
    burst(s,events,88+20*k.nova);
    s.nova=Math.round((150-15*k.nova)/rate);
    if(evolved(s,'nova')) s.second=31;
  }
  if(s.second && --s.second===0) burst(s,events,193);
  if(k.chain && --s.chain<=0){
    const struck=new Set();
    let from=s;
    for(let i=0;i<k.chain+1+(evolved(s,'chain')?5:0);i++){
      const to=nearest(s,from,i ? 142 : 230,struck);
      if(!to) break;
      events.push({kind:'chain',x:from.x,y:from.y,tx:to.x,ty:to.y});
      strike(s,to,16+7*k.chain,events);
      struck.add(to);
      from=to;
    }
    s.chain=struck.size ? Math.round((105-9*k.chain)/rate) : 6;
  }
}

function hurt(s,damage,events){
  if(s.guard) return;
  s.guard=44;
  if(s.shield){
    s.shield=0;
    events.push({kind:'ward',x:s.x,y:s.y,r:48});
  } else {
    s.hp=Math.max(0,s.hp-damage);
    s.hits++;
    events.push({kind:'hurt',x:s.x,y:s.y,value:damage});
  }
}
function cast(s,e){
  const angle=direct(e,s);
  if(e.kind==='wolf'){
    e.dx=4.5*Math.cos(angle);e.dy=4.5*Math.sin(angle);
    e.rush=43;
    e.cast=165;
  }else if(e.kind==='witch'){
    s.hazards.push({kind:'orb',x:e.x,y:e.y,dx:2.1*Math.cos(angle),dy:2.1*Math.sin(angle),life:155});
    e.cast=132;
  }else if(e.kind==='boss'){
    const rage=e.hp<=e.max/2;
    if(e.volley){
      const n=rage?14:10;
      for(let i=0;i<n;i++){
        const a=angle+i*tau/n;
        s.hazards.push({kind:'orb',x:e.x,y:e.y,dx:2.35*Math.cos(a),dy:2.35*Math.sin(a),life:138});
      }
    }else{
      for(let i=-1;i<=1;i++){
        s.hazards.push({kind:'mark',x:s.x+Math.sin(angle)*109*i,y:s.y-Math.cos(angle)*109*i,
          r:rage?66:56,life:61});
      }
    }
    e.volley=!e.volley;
    e.cast=rage ? 83 : 119;
  }
}

function reap(s){
  for(let i=s.enemies.length-1;i>=0;i--){
    const e=s.enemies[i];
    if(e.hp>0) continue;
    s.enemies.splice(i,1);
    s.kills++;
    s.points+=e.kind==='boss'?500:10;
    if(e.kind==='boss'){s.won=true;continue;}
    const value=e.kind==='iron'?4:e.kind==='witch'?2:1;
    if(s.gems.length<gemLimit) s.gems.push({x:e.x,y:e.y,value,pull:false});
    else s.gems[s.kills%gemLimit].value+=value;
  }
}

// Reuse a grid for local separation. It contains no persistent state and
// keeps a dense mob from collapsing into a single point on the player.
const gridWidth=96;
const heads=new Int16Array(gridWidth*gridWidth),links=new Int16Array(enemyLimit);
function separate(enemies){
  heads.fill(-1);
  for(let i=0;i<enemies.length;i++){
    const a=enemies[i];
    const bucket=clamp(Math.floor(a.x/40)+48,1,94)+gridWidth*clamp(Math.floor(a.y/40)+48,1,94);
    for(let row=bucket-gridWidth;row<=bucket+gridWidth;row+=gridWidth){
      for(let col=row-1;col<=row+1;col++){
        for(let j=heads[col];j>=0;j=links[j]){
          const b=enemies[j],dx=a.x-b.x,dy=a.y-b.y;
          const r=(radius[a.kind]+radius[b.kind])*.92;
          const d2=dx*dx+dy*dy;
          if(d2>=r*r || d2===0) continue;
          const factor=.35*(r/Math.sqrt(d2)-1);
          a.x+=dx*factor;a.y+=dy*factor;
          b.x-=dx*factor;b.y-=dy*factor;
        }
      }
    }
    links[i]=heads[bucket];heads[bucket]=i;
  }
}
function pursue(s,events){
  for(const e of s.enemies){
    const d2=distance2(e,s);
    e.hit=Math.max(0,e.hit-1);
    e.cut=Math.max(0,e.cut-1);
    const d=Math.sqrt(d2)||1;
    const dx=(s.x-e.x)/d,dy=(s.y-e.y)/d;
    if(Math.abs(dx)>.1) e.face=dx>0?1:-1;
    const kind=e.kind;
    if((kind==='wolf' || kind==='witch' || kind==='boss') && --e.cast<=0 &&
        d<(kind==='wolf'?135:220)) cast(s,e);
    if(e.rush>0){
      if(e.rush<=22){e.x+=e.dx;e.y+=e.dy;}
      e.rush--;
    }else{
      const pace=speed[kind]*(1+Math.min(.56,s.tick/13500))*(kind==='witch' && d<158?0:1);
      const weave=kind==='bat' ? .53*Math.sin(s.tick*.078+e.id) : 0;
      e.x+=pace*(dx+dy*weave);
      e.y+=pace*(dy-dx*weave);
    }
    if(d<radius[kind]+10) hurt(s,kind==='boss'?25:kind==='iron'||e.rush?17:11,events);
  }
  if(s.tick%2===0) separate(s.enemies);
  for(let i=s.hazards.length-1;i>=0;i--){
    const h=s.hazards[i];
    h.life--;
    if(h.kind==='orb'){
      h.x+=h.dx;h.y+=h.dy;
      if(distance2(h,s)<17**2){hurt(s,13,events);h.life=0;}
    }else if(!h.life){
      if(distance2(h,s)<h.r**2) hurt(s,26,events);
      events.push({kind:'blast',x:h.x,y:h.y,r:h.r});
    }
    if(!h.life) s.hazards.splice(i,1);
  }
}

function collect(s,events){
  const pull=132+s.skills.magnet*45;
  for(let i=s.gems.length-1;i>=0;i--){
    const g=s.gems[i];
    const d2=distance2(g,s);
    if(d2<17**2){
      s.xp+=g.value;
      s.gems.splice(i,1);
      events.push({kind:'xp',x:g.x,y:g.y});
    } else if(g.pull || d2<pull*pull){
      g.pull=true;
      const v=Math.max(5,Math.sqrt(d2)*.1)/Math.sqrt(d2);
      g.x+=(s.x-g.x)*v;g.y+=(s.y-g.y)*v;
    }
  }
  for(let i=0;i<s.items.length;i++){
    const item=s.items[i];
    if(distance2(s,item)>32**2) continue;
    s.items.splice(i,1);
    if(item.kind==='chest') offer(s,'chest');
    else {
      for(const g of s.gems) g.pull=true;
      s.hp=Math.min(s.maxHp,s.hp+35);
      events.push({kind:'ward',x:s.x,y:s.y,r:150});
    }
    break;
  }
  levelUp(s);
}

function horde(s){
  if(s.tick>=s.size*waveTime && !s.boss){
    s.boss=true;
    spawn(s,'boss',random(s)*tau,195);
  }
  // A dense flank once per wave gives piercing and area attacks a target.
  // Keep the other side open so the hunter can circle back for crystals.
  if(!s.boss && s.tick%waveTime===480){
    const angle=random(s)*tau;
    const count=14+wave(s)*2;
    for(let i=0;i<count && s.enemies.length<enemyLimit-1;i++){
      const a=angle+((i>>1)-(count/4))*0.099+(i%2)*.046;
      spawn(s,'bone',a,286+30*(i%2)+random(s)*14);
    }
  }
  if(--s.next>0) return;
  for(let i=s.enemies.length-1;i>=0;i--){
    const e=s.enemies[i];
    if(e.kind!=='boss' && distance2(e,s)>580**2) s.enemies.splice(i,1);
  }
  const n=wave(s);
  const size=s.tick%waveTime<80 ? 6 : 3;
  const start=random(s)*tau;
  for(let i=0;i<size && s.enemies.length<enemyLimit-1;i++){
    const v=random(s);
    const kind=v<.45 ? 'bone' : v<.69 ? 'bat' : v<.83 || s.tick<360 ? 'wolf' :
      v<.93 || n===1 ? 'witch' : 'iron';
    spawn(s,kind,start+i*.47,310+random(s)*70);
  }
  s.next=Math.max(22,59-5*n-(s.size-3)*2)+(s.boss?14:0);
}

export function step(s,dx,dy,events=[]){
  if(!s.moves || s.offer.length || s.won || lost(s)) return;
  s.tick++;
  const length=Math.hypot(dx,dy);
  s.running=length>.06;
  if(s.running){
    const rate=(2.23+s.skills.boots*.31)/Math.max(1,length);
    s.x=bound(s.x+dx*rate);
    s.y=bound(s.y+dy*rate);
    if(Math.abs(dx)>.1) s.face=dx>0 ? 1 : -1;
  }
  if(s.guard) s.guard--;
  if(s.skills.shield && s.tick%(900-150*s.skills.shield)===0) s.shield=1;
  horde(s);
  weaponsFire(s,events);
  reap(s);
  if(s.won) return;
  pursue(s,events);
  if(!lost(s)) collect(s,events);
}

export function canResume(s){
  const finite=Number.isFinite;
  const point=p=>p && finite(p.x) && finite(p.y);
  const count=n=>Number.isSafeInteger(n) && n>=0;
  return s?.generator===generator && range.allows(s.size) && point(s) && Math.abs(s.x)<=edge && Math.abs(s.y)<=edge &&
    [s.seed,s.random,s.tick,s.level,s.hints,s.hits,s.xp,s.points,s.kills,s.serial,s.guard,s.shield].every(count) &&
    s.level>0 && s.hp>0 && s.hp<=s.maxHp && s.maxHp<=175 && !s.won &&
    [s.next,s.bolt,s.nova,s.second,s.chain].every(finite) &&
    skills.every(id=>count(s.skills?.[id]) && s.skills[id]<=3) && s.skills.bolt>0 &&
    Array.isArray(s.offer) && [0,3].includes(s.offer.length) && new Set(s.offer).size===s.offer.length &&
    s.offer.every(id=>skills.includes(id) && s.skills[id]<3 || ['heal','vacuum','storm'].includes(id)) &&
    [s.enemies,s.gems,s.items,s.hazards,s.bolts].every(list=>Array.isArray(list) && list.every(point)) &&
    s.enemies.length<=enemyLimit && s.gems.length<=gemLimit &&
    s.enemies.every(e=>Object.hasOwn(speed,e.kind) && e.hp>0 && e.hp<=e.max && finite(e.cast)) &&
    s.boss===s.enemies.some(e=>e.kind==='boss') &&
    s.bolts.every(b=>Array.isArray(b.hit) && finite(b.dx) && finite(b.dy) && b.life>0) &&
    s.hazards.every(h=>h.life>0 && (h.kind==='mark' ? h.r>0 : finite(h.dx) && finite(h.dy)));
}
