import {edge,random,skillSites,terrain,tileSize} from './terrain.js';
export {edge,random};

// All schedules use simulation time. Drafts, the pause menu and background
// tabs stop the same clock that drives waves and boss arrivals.
// Existing runs without a stage keep their original clock until the next run.
export const waveTime=15*60;
export const bossInterval=10*60*60;
export function bossTime(s){
  const n=s.stage;
  if(!n) return s.size*waveTime;
  if(n===1) return 30*60;
  if(n<=8) return (60+5*(n-2))*60;
  if(n<=15) return (90+3*(n-8))*60;
  return (111+n-15)*60;
}
// Leave any fractional-wave ticks on the last wave so the timer is exact.
export const period=s=>s.endless ? 30*60 : Math.floor(bossTime(s)/s.size);
export const wave=s=>Math.min(s.endless?Infinity:s.size,1+Math.floor(s.tick/period(s)));
export const enemyLimit=132;
export const speed={slug:.31,bone:.58,bat:1.12,spider:.8,wolf:1.04,witch:.75,archer:.68,boar:.72,iron:.57,boss:.91,
  sprig:.73,idol:.47,wisp:.94,imp:.86,toad:.59,shade:.88,scarab:1.09,crab:.66};
const health={slug:6,bone:10,bat:9,spider:16,wolf:22,witch:24,archer:31,boar:48,iron:58,
  sprig:12,idol:27,wisp:11,imp:15,toad:19,shade:14,scarab:13,crab:23};
export const radius={slug:10,bone:12,bat:10,spider:12,wolf:14,witch:13,archer:13,boar:18,iron:17,boss:31,
  sprig:11,idol:16,wisp:10,imp:12,toad:14,shade:12,scarab:11,crab:15};
export const isRanged=kind=>kind==='witch' || kind==='archer' || kind==='wisp' || kind==='imp' || kind==='shade';
// One ruler per map, including subsequent encounters in endless mode.
// The old obstacle-free forest keeps the Wildwood roster.
const regions={
  wood: {boss:'demon',   native:'sprig', escort:'wolf'},
  ruins:{boss:'roots',   native:'idol',  escort:'bone'},
  frost:{boss:'lich',    native:'wisp',  escort:'archer'},
  forge:{boss:'axe',     native:'imp',   escort:'boar'},
  fen:  {boss:'queen',   native:'toad',  escort:'spider'},
  crypt:{boss:'king',    native:'shade', escort:'witch'},
  dunes:{boss:'scorpion',native:'scarab',escort:'iron'},
  reef: {boss:'kraken',  native:'crab',  escort:'bat'}
};
const region=s=>regions[s.map]??regions.wood;
export const bossForm=s=>region(s).boss;
const wardens=['maul','reaper','oracle'];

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
function enemy(s,kind,cast){
  const minutes=s.tick/3600;
  // Time opens new threats, while hero growth only nudges their durability.
  // A faster build should still clear a pack faster.
  const growth=s.endless ? .21*minutes+.029*minutes**2 : Math.min(1.25,minutes*.41);
  const scale=1+growth+.018*Math.min(32,s.level-1)+s.difficulty*Math.min(.6,minutes*.39);
  const hp=kind==='boss' ? Math.round(s.endless ? 16500*(1+.65*(s.tick/bossInterval-1)) :
    (485+38*s.size**2)*(1+.28*s.difficulty)) : Math.ceil(health[kind]*scale);
  return {id:++s.serial,kind,hp,max:hp,hit:0,cut:0,cast,rush:0,dx:0,dy:0};
}
function spawn(s,kind,angle,r){
  const e=enemy(s,kind,35+Math.floor(random(s)*70));
  place(s,e,angle,r);
  s.enemies.push(e);
  return e;
}
export function populate(s){
  const shift=random(s)*tau;
  for(let i=0;i<12;i++) spawn(s,'slug',shift+i*2.4,94+i*8);
  // Keep the combat stream of existing seeds, which used four rolls here.
  // Chest contents are rolled only when the player opens them.
  for(let i=0;i<4;i++) random(s);
  // Short stages use only the inner rings. Enemy loot remains available
  // once these one-time map chests are gone.
  const sites=skillSites(s.seed,s.siteCount);
  const limit=!s.stage || s.stage>15 ? sites.length : s.stage<=3 ? 1 : s.stage<=8 ? 2 : 3;
  for(const {x,y} of sites.slice(0,limit)) s.items.push({kind:'chest',site:true,x,y});
}

// Make room for scheduled encounters without deleting a boss or a carrier.
function reserve(s){
  if(s.enemies.length<enemyLimit) return true;
  let far=-1,d=-1;
  for(let i=0;i<s.enemies.length;i++){
    const e=s.enemies[i];
    if(e.kind==='boss' || e.loot || e.elite || e.flight) continue;
    const distance=distance2(e,s);
    if(distance>d){far=i;d=distance;}
  }
  if(far<0) return false;
  cancelCast(s,s.enemies[far]);
  s.enemies.splice(far,1);
  return true;
}

export function horde(s,events){
  const duration=period(s),n=wave(s);
  const time=!s.endless && !s.boss ? s.tick-(n-1)*duration : s.tick%duration;
  const row=formations[n<=8?n-1:4+(n-9)%4];
  const area=region(s);
  const tier=Math.min(8,n);
  const angle=()=>Math.atan2(s.dirY,s.dirX);
  if(s.endless) s.difficulty=Math.min(1,s.tick/bossInterval);
  if((s.endless ? s.tick%bossInterval===0 : !s.boss && s.tick>=bossTime(s)) && reserve(s)){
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
    knight.form=wardens[(n/2-1)%wardens.length];
    knight.cast=48;
    knight.hp=knight.max=Math.round(64+n*(26+s.difficulty*14));
    events.push({kind:'warden',form:knight.form});
  }
  // Give the player a clear approach before the warden appears. Later
  // waves add a second pass between the flank and the final ground traps.
  if(!s.boss && n>=2 && s.stage!==1 && (time===150 || n>=4 && time===Math.floor(duration*.68))){
    flight(s,n,time!==150);
  }
  if(!s.boss && (time===60 && n>=6 || time===duration-204 && n>=4)){
    mark(s,s.x,s.y,50);
    const lead=time===60?50:30+s.difficulty*15;
    if(s.running && !s.dashTicks) mark(s,s.x+s.vx*lead,s.y+s.vy*lead,55);
  }
  // Keep the opposite side open to let the player circle back for loot.
  if(!s.boss && time===Math.floor(duration*8/15)){
    const flank=n>2 && s.running ? angle() : random(s)*tau;
    const count=6+tier*2;
    for(let i=0;i<count && s.enemies.length<enemyLimit-1;i++){
      const a=flank+((i>>1)-(count/4))*.099+(i%2)*.046;
      const scout=n===1 && s.stage>=2 && !s.endless && i%2;
      const kind=scout ? (i%4===1?'bat':'bone') : n>1 && i%5===1 ? area.native :
        n>3 && i%5===3 ? area.escort : i%4===0 ? row[0] : row[1];
      spawn(s,kind,a,244+30*(i%2)+random(s)*14);
    }
  }
  if(--s.next>0) return;
  for(let i=s.enemies.length-1;i>=0;i--){
    const e=s.enemies[i];
    if(e.kind==='boss' || e.flight || distance2(e,s)<=580**2) continue;
    cancelCast(s,e);
    if(e.loot || e.elite) place(s,e,angle()+.55,316);
    else s.enemies.splice(i,1);
  }
  const count=(time<80?2:0)+(tier<3?2:3);
  const start=random(s)*tau;
  for(let i=0;i<count && s.enemies.length<enemyLimit-1;i++){
    // No ranged attacks or charges in the first wave. From wave two,
    // the local species joins each vanguard and a share of normal packs.
    const kind=time<80 ? (n>1 && i===1 ? area.native : row[0]) :
      (n>1 && s.serial%6===0 ? area.native : row[Math.floor(random(s)*row.length)]);
    spawn(s,kind,start+i*.47,(n===1?219:295)+random(s)*58);
  }
  s.next=Math.max(23,74-5*tier-Math.round(s.difficulty*10))+(s.boss?20:0);
}

// Stagger the flock in depth, with a walkable gap between neighbours.
// They share ordinary bat health, targeting and loot. Only movement differs.
function flight(s,n,second){
  const angle=Math.atan2(s.dirY,s.dirX)+Math.PI+(second?Math.PI*.36:0);
  const ux=Math.cos(angle),uy=Math.sin(angle);
  const count=n<4?7:9;
  for(let i=0;i<count && reserve(s);i++){
    const bat=enemy(s,'bat',0);
    const lane=Math.ceil(i/2)*(i%2?1:-1);
    const offset=lane*72,back=880+33*Math.abs(lane)+(i%2)*26;
    const pace=4.7+.08*(i%3);
    bat.flight=true;
    bat.x=s.x-back*ux-offset*uy;
    bat.y=s.y-back*uy+offset*ux;
    bat.dx=ux*pace;bat.dy=uy*pace;
    bat.face=ux<0?-1:1;
    s.enemies.push(bat);
  }
}

function orb(s,e,a,speed,delay){
  s.hazards.push({kind:'orb',x:e.x,y:e.y,dx:speed*Math.cos(a),dy:speed*Math.sin(a),life:136,delay});
}
function mark(s,x,y,r,duration=61){
  s.hazards.push({kind:'mark',x,y,r,life:duration,duration,caster:0});
}
export function cancelCast(s,e){
  if(!e.id) return;
  for(let i=s.hazards.length-1;i>=0;i--){
    if(s.hazards[i].caster===e.id) s.hazards.splice(i,1);
  }
}
export const bossPhase=e=>e.hp*3>2*e.max ? 1 : e.hp*3>e.max ? 2 : 3;
const reach={wolf:148,witch:224,iron:98,boss:285,boar:205,archer:265,
  sprig:120,idol:180,wisp:222,imp:202,toad:152,shade:215,scarab:139,crab:163};
export function prepare(s,e,d){
  const first=s.hazards.length;
  // One spider in each group stops to lay a trap on the projected path.
  // Avoid stacked traps when several spiders reach the player together.
  if(e.kind==='spider' && e.id%3===0 && d<222 && --e.cast<=0){
    e.cast=171;
    if(s.hazards.some(h=>h.kind==='mark')) return;
    const lead=s.dashTicks?0:54;
    e.rooted=s.tick+34;
    mark(s,s.x+s.vx*lead,s.y+s.vy*lead,44,58);
  }else if((reach[e.kind] || e.elite) && --e.cast<=0 && d<(e.elite?245:reach[e.kind])){
    cast(s,e);
  }else return;
  // The caster may be far from the origin of a volley (shade, king,
  // scorpion or kraken). The wave's own ground traps keep caster 0.
  for(let i=first;i<s.hazards.length;i++) s.hazards[i].caster=e.id;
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
// Aim once. Solve |offset + playerVelocity*t| = projectileSpeed*t
// from the end of the warning, capped at the projectile's lifetime.
function intercept(s,e,velocity,delay){
  if(!s.running || s.dashTicks) return Math.atan2(s.y-e.y,s.x-e.x);
  const x=s.x-e.x+s.vx*(delay-1),y=s.y-e.y+s.vy*(delay-1);
  const dot=x*s.vx+y*s.vy,d2=x*x+y*y;
  const discriminant=dot*dot+d2*(velocity*velocity-s.vx*s.vx-s.vy*s.vy);
  const closing=Math.sqrt(Math.max(0,discriminant))-dot;
  const t=discriminant>=0 && closing>0 ? Math.min(136,d2/closing) : 136;
  return Math.atan2(y+s.vy*t,x+s.vx*t);
}
// The warning holds its aim until impact, so a direction change can dodge it.
function cast(s,e){
  const angle=Math.atan2(s.y-e.y,s.x-e.x),intensity=s.difficulty;
  if(e.elite){
    const lead=s.dashTicks?0:26+20*intensity;
    if(e.form==='reaper'){
      charge(s,e,angle,7.4,55);
      mark(s,e.x+22*e.dx,e.y+22*e.dy,55,65);
    }else{
      mark(s,s.x+s.vx*lead,s.y+s.vy*lead,57,57);
      if(e.form==='oracle'){
        for(let i=-1;i<=1;i++) orb(s,e,angle+i*.4,2.7,36);
      }else if(wave(s)>=4){
        for(const direction of [-1,1]) orb(s,e,angle+direction*.36,2.7,28);
      }
    }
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
    const aim=intercept(s,e,4.2,34);
    for(let j=-1;j<=1;j++) orb(s,e,aim+j*.21,4.2,34);
    e.cast=222;
  }else if(e.kind==='witch'){
    const velocity=3.35+intensity*.55;
    orb(s,e,intercept(s,e,velocity,26),velocity,26);
    e.cast=147-Math.floor(21*intensity);
  }else if(e.kind==='iron'){
    mark(s,e.x,e.y,73,52);
    e.cast=155;
  }else if(e.kind==='sprig'){
    // Root in place to grow a thorn trap. The wind-up leaves time to turn.
    e.rooted=s.tick+36;
    mark(s,s.x,s.y,37,69);
    e.cast=189;
  }else if(e.kind==='idol'){
    for(let i=0;i<4;i++) orb(s,e,angle+i*tau/4,2.15,42);
    e.cast=218;
  }else if(e.kind==='wisp'){
    orb(s,e,angle,2.85,32);
    orb(s,e,angle,3.4,68);
    e.cast=195;
  }else if(e.kind==='imp'){
    // A slow fireball followed by a delayed explosion at the aim point.
    orb(s,e,angle,3.1,24);
    mark(s,s.x,s.y,42,83);
    e.cast=227;
  }else if(e.kind==='toad'){
    charge(s,e,angle,Math.hypot(s.x-e.x,s.y-e.y)/22,65);
    mark(s,e.x+22*e.dx,e.y+22*e.dy,36,72);
    e.cast=189;
  }else if(e.kind==='shade'){
    // Ghost blades converge from either side, leaving a route through.
    for(const side of [-1,1]){
      const x=e.x+side*64*Math.sin(angle),y=e.y-side*64*Math.cos(angle);
      orb(s,{x,y},Math.atan2(s.y-y,s.x-x),2.65,38);
    }
    e.cast=219;
  }else if(e.kind==='scarab'){
    // Rush past the player and leave a small mine on takeoff.
    charge(s,e,angle,7.2,49);
    mark(s,e.x,e.y,32,63);
    e.cast=161;
  }else if(e.kind==='crab'){
    for(const side of [-1,1]) mark(s,s.x+side*59*Math.sin(angle),s.y-side*59*Math.cos(angle),45,57);
    e.cast=181;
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
    }else if(attack===0 && e.form==='king'){
      for(let i=0;i<=phase && s.enemies.length<enemyLimit;i++) spawn(s,'shade',angle+i*tau/(phase+1),205);
      // A procession of graves seals the sides, then strikes the centre.
      for(const axis of [angle,angle+tau/4]) for(const side of [-1,1]){
        mark(s,s.x+side*92*Math.cos(axis),s.y+side*92*Math.sin(axis),44,52);
      }
      mark(s,s.x,s.y,51,87);
    }else if(attack===0 && e.form==='scorpion'){
      // A sickle-shaped sting walks along the original line of sight.
      for(let i=-2;i<=2;i++){
        const a=angle+.28*i;
        mark(s,s.x+i*68*Math.cos(a),s.y+i*68*Math.sin(a),38+phase*4,48+11*(i+2));
      }
    }else if(attack===0 && e.form==='kraken'){
      // Leave a passage between the tentacles when the central pool erupts.
      const count=4+phase;
      for(let i=0;i<count;i++){
        const a=angle+i*tau/count;
        mark(s,s.x+118*Math.cos(a),s.y+118*Math.sin(a),44,61);
      }
      mark(s,s.x,s.y,56,84);
    }else if(attack===1 && e.form==='king'){
      // Two crossing rows of spectral blades. Take a diagonal exit.
      for(const axis of [angle,angle+tau/4]){
        const dx=Math.cos(axis),dy=Math.sin(axis);
        for(let i=-phase-1;i<=phase+1;i++){
          orb(s,{x:s.x-173*dx-i*53*dy,y:s.y-173*dy+i*53*dx},axis,3,axis===angle?25:49);
        }
      }
    }else if(attack===1 && e.form==='scorpion'){
      for(const side of [-1,1]){
        const x=e.x+side*75*Math.sin(angle),y=e.y-side*75*Math.cos(angle);
        const aim=Math.atan2(s.y-y,s.x-x);
        for(let i=-phase;i<=phase;i++) orb(s,{x,y},aim+.29*i,3.15,39);
      }
    }else if(attack===1 && e.form==='kraken'){
      // Two offset wave fronts, the second rolls in through the gaps.
      const dx=Math.cos(angle),dy=Math.sin(angle);
      for(let i=-phase-1;i<=phase+1;i++) for(let j=0;j<2;j++){
        const offset=62*i+j*31;
        orb(s,{x:s.x-166*dx-offset*dy,y:s.y-166*dy+offset*dx},angle,2.85,25+j*47);
      }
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
