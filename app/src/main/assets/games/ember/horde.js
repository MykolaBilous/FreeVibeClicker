import {edge,random,skillSites,terrain,tileSize} from './terrain.js';
export {edge,random};

// All schedules use simulation time. Drafts, the pause menu and background
// tabs stop the same clock that drives waves and boss arrivals.
export const waveTime=15*60;
export const bossInterval=10*60*60;
export const period=s=>s.endless ? 2*waveTime : waveTime;
export const wave=s=>Math.min(s.endless?Infinity:s.size,1+Math.floor(s.tick/period(s)));
export const enemyLimit=132;
export const speed={slug:.31,bone:.58,bat:1.12,spider:.8,wolf:1.04,witch:.75,archer:.68,boar:.72,iron:.57,boss:.91};
const health={slug:6,bone:10,bat:9,spider:16,wolf:22,witch:24,archer:31,boar:48,iron:58};
export const radius={slug:10,bone:12,bat:10,spider:12,wolf:14,witch:13,archer:13,boar:18,iron:17,boss:31};
const bosses=['queen','lich','roots','axe','demon'];
export const bossForm=s=>s.endless ? bosses[(Math.floor(s.tick/bossInterval)-1)%bosses.length] :
  s.size===3 ? 'demon' : bosses[s.seed%bosses.length];

// Each row changes the leading pack, its reinforcements and the flank.
// Later free waves cycle through different formations at increasing strength.
const formations=[
  ['slug','slug','slug'],
  ['bone','slug','bat'],
  ['spider','bone','wolf','bat'],
  ['wolf','bone','spider','witch','bat'],
  ['iron','wolf','bone','archer','bat','spider'],
  ['boar','bone','wolf','bat','witch','iron'],
  ['spider','archer','wolf','bat','iron','spider','bone'],
  ['wolf','witch','boar','iron','bat','wolf','bone','archer']
];
const tau=2*Math.PI;
const distance2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
function place(s,e,angle,r){
  const field=terrain(s);
  // Search both sides of the intended approach without consuming RNG or
  // spawning a monster inside a wall. Keep a safe distance on retries.
  for(let i=0;;i++){
    const a=angle+(i%2?-1:1)*Math.ceil(i/2)*tau/32;
    const x=r*Math.cos(a),y=r*Math.sin(a);
    e.x=s.x+(Math.abs(s.x+x)>edge+54 ? -x : x);
    e.y=s.y+(Math.abs(s.y+y)>edge+54 ? -y : y);
    if(!field.blocked(e.x,e.y,radius[e.kind])) break;
    if(i%32===31) r+=tileSize;
  }
  e.face=e.x>s.x ? -1 : 1;
}
function spawn(s,kind,angle,r){
  const minutes=s.tick/3600;
  // Time opens new threats, while hero growth only nudges their durability.
  // A faster build should still clear a pack faster.
  const growth=s.endless ? .21*minutes+.029*minutes**2 : Math.min(1.25,minutes*.41);
  const scale=1+growth+.018*Math.min(32,s.level-1)+s.difficulty*Math.min(.6,minutes*.39);
  const hp=kind==='boss' ? Math.round(s.endless ? 16500*(1+.65*(s.tick/bossInterval-1)) :
    (485+38*s.size**2)*(1+.28*s.difficulty)) : Math.ceil(health[kind]*scale);
  const e={id:++s.serial,kind,hp,max:hp,hit:0,cut:0,cast:35+Math.floor(random(s)*70),rush:0,dx:0,dy:0};
  place(s,e,angle,r);
  s.enemies.push(e);
  return e;
}
export function populate(s,skills){
  const shift=random(s)*tau;
  for(let i=0;i<12;i++) spawn(s,'slug',shift+i*2.4,94+i*8);
  const pool=skills.slice();
  // Scatter the remaining skills without advancing the combat/draft RNG.
  // Four on the middle ring, the rest following the square forest boundary.
  let loot=s;
  for(const [i,{x,y}] of skillSites(s.seed).entries()){
    if(i===4) loot={random:s.random};
    // Keep the four seeded tutorial pickups stable across arsenal updates.
    const choices=i<4 ? 16-i : pool.length;
    const skill=pool.splice(Math.floor(random(loot)*choices),1)[0];
    s.items.push({kind:'skill',skill,x,y});
  }
}

// Make room for scheduled encounters without deleting a boss or a carrier.
function reserve(s){
  if(s.enemies.length<enemyLimit) return true;
  let far=-1,d=-1;
  for(let i=0;i<s.enemies.length;i++){
    const e=s.enemies[i];
    if(e.kind==='boss' || e.loot || e.elite) continue;
    const distance=distance2(e,s);
    if(distance>d){far=i;d=distance;}
  }
  if(far<0) return false;
  s.enemies.splice(far,1);
  return true;
}

export function horde(s,events){
  const duration=period(s),n=wave(s),time=s.tick%duration;
  const row=formations[n<=8?n-1:4+(n-9)%4];
  const tier=Math.min(8,n);
  const angle=()=>Math.atan2(s.dirY,s.dirX);
  if(s.endless) s.difficulty=Math.min(1,s.tick/bossInterval);
  if((s.endless ? s.tick%bossInterval===0 : !s.boss && s.tick>=s.size*waveTime) && reserve(s)){
    s.boss=true;
    const boss=spawn(s,'boss',random(s)*tau,195);
    boss.form=bossForm(s);
    boss.cast=48;
    events.push({kind:'arrival',form:boss.form});
  }
  if(!s.boss && s.tick%(2*duration)===Math.floor(duration*.8) && reserve(s)){
    const carrier=spawn(s,row[0],angle()-.45,174);
    carrier.loot=n%4===1?'chest':'shrine';
    carrier.hp=carrier.max=carrier.max*2+24;
  }
  if(!s.boss && n%2===0 && time===360 && reserve(s)){
    const knight=spawn(s,'iron',angle()+(s.seed%2?1:-1)*.54,191);
    knight.elite=true;
    knight.cast=48;
    knight.hp=knight.max=Math.round(64+n*(26+s.difficulty*14));
    events.push({kind:'warden'});
  }
  if(!s.boss && (time===205 && n>=6 || time===duration-204 && n>=4)){
    mark(s,s.x,s.y,50);
    const lead=time===205?50:30+s.difficulty*15;
    if(s.running && !s.dashTicks) mark(s,s.x+s.vx*lead,s.y+s.vy*lead,55);
  }
  // Keep the opposite side open to let the player circle back for loot.
  if(!s.boss && time===Math.floor(duration*8/15)){
    const flank=n>2 && s.running ? angle() : random(s)*tau;
    const count=6+tier*2;
    for(let i=0;i<count && s.enemies.length<enemyLimit-1;i++){
      const a=flank+((i>>1)-(count/4))*.099+(i%2)*.046;
      spawn(s,i%4===0?row[0]:row[1],a,244+30*(i%2)+random(s)*14);
    }
  }
  if(--s.next>0) return;
  for(let i=s.enemies.length-1;i>=0;i--){
    const e=s.enemies[i];
    if(e.kind==='boss' || distance2(e,s)<=580**2) continue;
    if(e.loot || e.elite) place(s,e,angle()+.55,316);
    else s.enemies.splice(i,1);
  }
  const count=(time<80?2:0)+(tier<3?2:3);
  const start=random(s)*tau;
  for(let i=0;i<count && s.enemies.length<enemyLimit-1;i++){
    const kind=time<80 ? row[0] : row[Math.floor(random(s)*row.length)];
    spawn(s,kind,start+i*.47,(n===1?219:295)+random(s)*58);
  }
  s.next=Math.max(23,74-5*tier-Math.round(s.difficulty*10))+(s.boss?20:0);
}

function orb(s,e,a,speed,delay){
  s.hazards.push({kind:'orb',x:e.x,y:e.y,dx:speed*Math.cos(a),dy:speed*Math.sin(a),life:136,delay});
}
function mark(s,x,y,r,duration=61){
  s.hazards.push({kind:'mark',x,y,r,life:duration,duration});
}
export const bossPhase=e=>e.hp*3>2*e.max ? 1 : e.hp*3>e.max ? 2 : 3;
const reach={wolf:148,witch:224,iron:98,boss:285,boar:205,archer:265};
export function prepare(s,e,d){
  if((reach[e.kind] || e.elite) && --e.cast<=0 && d<(e.elite?245:reach[e.kind])) cast(s,e);
}
function charge(s,e,angle,velocity,duration){
  e.dx=velocity*Math.cos(angle);e.dy=velocity*Math.sin(angle);
  e.rush=duration;
  // Shorten the telegraph, rush and landing blast together at a wall.
  const field=terrain(s);
  for(let i=1;i<=22;i++){
    const x=e.x+e.dx*i,y=e.y+e.dy*i;
    if(Math.abs(x)<=edge && Math.abs(y)<=edge && !field.blocked(x,y,radius[e.kind])) continue;
    e.dx*=(i-1)/22;e.dy*=(i-1)/22;
    if(i===1) e.rush=0;
    break;
  }
}
// The warning holds its aim until impact, so a direction change can dodge it.
function cast(s,e){
  const angle=Math.atan2(s.y-e.y,s.x-e.x),intensity=s.difficulty;
  if(e.elite){
    const lead=s.dashTicks?0:26+20*intensity;
    mark(s,s.x+s.vx*lead,s.y+s.vy*lead,57,57);
    if(wave(s)>=4) for(const direction of [-1,1]) orb(s,e,angle+direction*.36,2.7,28);
    e.cast=156;
  }else if(e.kind==='wolf'){
    const lead=!s.dashTicks && e.id%3 ? 26*intensity : 0;
    charge(s,e,Math.atan2(s.y+s.vy*lead-e.y,s.x+s.vx*lead-e.x),5.2,49);
    e.cast=134;
  }else if(e.kind==='boar'){
    charge(s,e,angle,8.4,65);
    mark(s,e.x+e.dx*22,e.y+e.dy*22,49,73);
    e.cast=198;
  }else if(e.kind==='archer'){
    for(let j=-1;j<=1;j++) orb(s,e,angle+j*.17,3.7,40);
    e.cast=222;
  }else if(e.kind==='witch'){
    orb(s,e,angle,2.35+intensity*.53,19);
    e.cast=147-Math.floor(21*intensity);
  }else if(e.kind==='iron'){
    mark(s,e.x,e.y,73,52);
    e.cast=155;
  }else if(e.kind==='boss'){
    const phase=bossPhase(e);
    const attack=(e.attack??0)%(phase===1?2:3);
    e.attack=attack+1;
    if(attack===0 && e.form==='queen'){
      for(let i=0;i<3+phase && s.enemies.length<enemyLimit;i++) spawn(s,'spider',angle+i*2.4,205);
      mark(s,s.x,s.y,55);
      // Block the current escape route, leaving time to turn or dash.
      if(s.running && !s.dashTicks){
        mark(s,s.x+s.vx*48,s.y+s.vy*48,58,53);
        if(phase>1) mark(s,s.x+s.vx*72,s.y+s.vy*72,58,72);
      }
    }else if(attack===0 && e.form==='roots'){
      for(let i=-2;i<=2;i++){
        mark(s,s.x+i*82*Math.cos(angle),s.y+i*82*Math.sin(angle),52,47+9*(i+2));
      }
    }else if(attack===0 && e.form==='lich'){
      for(let j=-2;j<=2;j++){
        orb(s,e,angle+j*.35,3.1,28);
        orb(s,e,angle+(j+.5)*.35,3.1,65);
      }
    }else if(attack===0 && e.form==='axe'){
      charge(s,e,angle,9.5,65);
      mark(s,e.x+22*e.dx,e.y+22*e.dy,88,80);
    }else if(attack===0){
      mark(s,s.x,s.y,51+4*phase);
      if(s.running && !s.dashTicks){
        const lead=32+intensity*13;
        mark(s,s.x+s.vx*lead,s.y+s.vy*lead,51+5*phase);
        if(phase>1) mark(s,s.x-s.vx*42,s.y-s.vy*42,52);
      }else for(const i of [-1,1]) mark(s,s.x+i*117*Math.sin(angle),s.y-i*117*Math.cos(angle),54);
    }else if(attack===1){
      const count=8+2*phase;
      for(let i=0;i<count;i++) orb(s,e,angle+i*tau/count,2.45+.26*phase,25);
    }else{
      charge(s,e,angle,9.5,65);
      if(phase===3) mark(s,s.x,s.y,61);
    }
    e.cast=133-17*phase-Math.floor(18*intensity);
  }
}
