import {arsenal,evolved,fusionDelay,recipes} from './powers.js';
import {radius} from './horde.js';
import {terrain} from './terrain.js';

const distance2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
const reach=280;

// Weapons shape a single cast. A foe in overlapping patterns takes all hits,
// but knockback, status effects and damage numbers apply only once.
function cast(s,parts,target,events,nearest,strike,rank,fusion=false){
  const focus=fusion && parts.length===1;
  const hits=new Map();
  const hit=(e,power)=>hits.set(e,(hits.get(e)??0)+power);
  // Freeze the impact point before strike() moves any of the targets.
  const center={x:target.x,y:target.y};
  const angle=Math.atan2(center.y-s.y,center.x-s.x);
  let weapon;
  const emit=effect=>events.push({...effect,fusion,weapon});
  function beam(a,cross=false){
    const dx=Math.cos(a),dy=Math.sin(a);
    for(let i=0;i<(cross?4:1);i++){
      const ray=a+i*Math.PI/2;
      emit({kind:'lance',x:s.x,y:s.y,tx:s.x+Math.cos(ray)*380,ty:s.y+Math.sin(ray)*380});
    }
    for(const e of s.enemies){
      const x=e.x-s.x,y=e.y-s.y,along=x*dx+y*dy,across=Math.abs(x*dy-y*dx);
      const forward=along>=0 && along<=380 && across<=23;
      const ice=cross && (Math.abs(along)<=380 && across<=23 || across<=380 && Math.abs(along)<=23);
      if(forward || ice) hit(e,65);
    }
  }
  function pulse(origin,r,power,kind='radiance',inner=0){
    emit({kind,x:origin.x,y:origin.y,r,inner});
    for(const e of s.enemies){
      const d2=distance2(e,origin);
      if(d2<=r*r && d2>=inner*inner) hit(e,power);
    }
  }
  function blades(){
    const length=250+rank*18,half=rank;
    const r=weapon==='fan'?7:17+rank*6;
    // A wide enemy may intersect several knives. Each volley only hits once.
    const struck=new Set();
    const spread=weapon==='fan'?half:0;
    for(let i=-spread;i<=spread;i++){
      const a=angle+i*.24,dx=Math.cos(a),dy=Math.sin(a);
      emit({kind:weapon,x:s.x,y:s.y,tx:s.x+dx*length,ty:s.y+dy*length,r});
      for(const e of s.enemies){
        if(struck.has(e)) continue;
        const x=e.x-s.x,y=e.y-s.y,along=x*dx+y*dy;
        if(along<0 || along>length || Math.abs(x*dy-y*dx)>r+radius[e.kind]) continue;
        struck.add(e);
        const power=weapon==='fan'?11+6*rank:16+9*rank;
        hit(e,fusion?power+14:power);
      }
    }
  }
  function spirit(){
    const struck=new Set();
    let from=s;
    for(let i=0;i<=rank;i++){
      let prey;
      const range=i===0?reach:154;
      for(const e of s.enemies){
        if(e.hp<=0 || e.ward>0 || struck.has(e) || distance2(from,e)>range*range) continue;
        if(!prey || e.hp<prey.hp || e.hp===prey.hp && distance2(from,e)<distance2(from,prey)) prey=e;
      }
      if(!prey) break;
      struck.add(prey);
      emit({kind:weapon,x:from.x,y:from.y,tx:prey.x,ty:prey.y});
      hit(prey,fusion?54:13+7*rank);
      from=prey;
    }
  }
  function arc(){
    const wave=weapon==='tide',r=rangeFor(weapon,rank);
    const half=wave ? .65+.085*rank : 1.35+.15*rank;
    const dx=Math.cos(angle),dy=Math.sin(angle),cutoff=Math.cos(half);
    emit({kind:weapon,x:s.x,y:s.y,r,angle,half});
    for(const e of s.enemies){
      const d2=distance2(e,s);
      if(d2>r*r || (e.x-s.x)*dx+(e.y-s.y)*dy<Math.sqrt(d2)*cutoff) continue;
      hit(e,fusion?52:12+8*rank);
    }
  }
  function prism(){
    // The first ray ends at the target. Its three outgoing colors can
    // overlap at the prism, but a single foe only takes damage once.
    hit(target,fusion?59:16+9*rank);
    emit({kind:weapon,x:s.x,y:s.y,tx:center.x,ty:center.y,color:0});
    const touched=new Set([target]),span=112+rank*26;
    for(let i=-1;i<=1;i++){
      const a=angle+i*.73,dx=Math.cos(a),dy=Math.sin(a);
      emit({kind:weapon,...center,tx:center.x+dx*span,ty:center.y+dy*span,color:i+2});
      for(const e of s.enemies){
        if(touched.has(e)) continue;
        const x=e.x-center.x,y=e.y-center.y,along=x*dx+y*dy;
        if(along<0 || along>span || Math.abs(x*dy-y*dx)>8+radius[e.kind]) continue;
        hit(e,fusion?48:10+8*rank);
        touched.add(e);
      }
    }
  }
  function hunt(){
    const raven=weapon==='raven',count=raven?Math.ceil(rank/2)+1:rank+1;
    const struck=new Set();
    for(let i=0;i<count;i++){
      let prey;
      if(raven){
        for(const e of s.enemies){
          if(e.hp<=0 || e.ward>0 || struck.has(e) || distance2(e,s)>reach*reach) continue;
          if(!prey || e.hp>prey.hp) prey=e;
        }
      }else prey=nearest(s,s,reach,struck);
      if(!prey) break;
      struck.add(prey);
      if(raven){
        emit({kind:weapon,x:s.x,y:s.y,tx:prey.x,ty:prey.y});
        hit(prey,fusion?56:14+9*rank);
      }else{
        emit({kind:weapon,x:prey.x,y:prey.y,r:28+i*2,index:i});
        hit(prey,fusion?50:12+8*rank);
      }
    }
  }
  for(weapon of parts){
    switch(weapon){
      case 'bolt': beam(angle);break;
      case 'sickle': {
        const dx=Math.cos(angle),dy=Math.sin(angle);
        emit({kind:'sweep',x:s.x,y:s.y,r:reach,angle});
        for(const e of s.enemies){
          if(distance2(e,s)<=reach**2 && (e.x-s.x)*dx+(e.y-s.y)*dy>=0) hit(e,48);
        }
        break;
      }
      case 'nova': pulse(s,reach,36);break;
      case 'chain': {
        const struck=new Set();
        for(let i=0;i<5;i++){
          const e=nearest(s,s,reach,struck);
          if(!e) break;
          struck.add(e);
          emit({kind:'lance',x:s.x,y:s.y,tx:e.x,ty:e.y});
          hit(e,58);
        }
        break;
      }
      case 'meteor': pulse(center,115,70);break;
      case 'frostRay': beam(angle,true);break;
      case 'fan': case 'quake': blades();break;
      case 'vine': pulse(center,49+rank*13,fusion?48:12+7*rank,weapon);break;
      case 'sun': pulse(s,rangeFor(weapon,rank),fusion?44:9+5*rank,weapon,98-rank*12);break;
      case 'void': pulse(center,64+rank*17,fusion?51:16+7*rank,weapon);break;
      case 'spirit': spirit();break;
      case 'tide': case 'scythe': arc();break;
      case 'prism': prism();break;
      case 'bell': {
        const r=rangeFor(weapon,rank);
        pulse(s,r,fusion?42:8+6*rank,weapon);
        for(let i=s.hazards.length-1;i>=0;i--){
          const h=s.hazards[i];
          if(h.kind==='orb' && distance2(s,h)<=r*r) s.hazards.splice(i,1);
        }
        break;
      }
      case 'raven': case 'comet': hunt();break;
      case 'lotus': {
        const r=rangeFor(weapon,rank),inner=r*.47;
        emit({kind:weapon,x:s.x,y:s.y,r,inner});
        for(const e of s.enemies){
          const d2=distance2(e,s);
          if(d2<=r*r) hit(e,(fusion?46:11+7*rank)*(d2<=inner*inner?2:1));
        }
        break;
      }
      case 'swarm': {
        // Stings deal 7, 9, 11... damage. Show their sum as a single hit.
        const count=rank+2;
        emit({kind:weapon,x:s.x,y:s.y,tx:center.x,ty:center.y,count});
        hit(target,count*(6+count)+(fusion?14:0));
        break;
      }
    }
  }
  if(focus) emit({kind:'focus',...center,r:54});
  if(parts.length===3) pulse(s,210,65,'confluence');
  let kill=false;
  for(const [e,power] of hits){
    if(e.hp<=0 || e.ward>0) continue;
    const execute=parts.includes('scythe') && e.kind!=='boss' && !e.elite && e.hp<=e.max*.25;
    const damage=execute ? e.hp : focus ? power*2 : power;
    strike(s,e,damage,events);
    if(e.hp<=0) kill=true;
    if(e.hp<=0 || e.ward>0) continue;
    // Each ingredient lends its effect to the whole attack.
    if(parts.includes('sun')) e.burning=s.tick+60;
    if(parts.includes('raven')) e.exposed=s.tick+120;
    if(e.kind==='boss' || e.rush) continue;
    if(parts.includes('frostRay')) e.chilled=s.tick+90;
    else if(parts.includes('tide')) e.chilled=Math.max(e.chilled??0,s.tick+45);
    if(parts.includes('vine')) e.rooted=s.tick+18+rank*12;
    if(parts.includes('quake')){
      const a=Math.atan2(e.y-s.y,e.x-s.x);
      const push=25+rank*12;
      terrain(s).move(e,Math.cos(a)*push,Math.sin(a)*push,radius[e.kind]);
    }
    if(parts.includes('void')){
      const pull=Math.min(1,(38+rank*12)/(Math.sqrt(distance2(e,center))||1));
      terrain(s).move(e,(center.x-e.x)*pull,(center.y-e.y)*pull,radius[e.kind]);
    }
  }
  if(kill && parts.includes('spirit')) s.hp=Math.min(s.maxHp,s.hp+(rank===4?2:1));
}

const delays={fan:68,quake:124,vine:144,sun:154,void:155,spirit:135,
  tide:138,prism:92,bell:196,raven:143,lotus:135,comet:113,scythe:106,swarm:77};
function rangeFor(id,rank){
  switch(id){
    case 'fan': case 'quake': return Math.min(reach,250+18*rank);
    case 'sun': return 158+18*rank;
    case 'tide': return 180+25*rank;
    case 'bell': return 150+30*rank;
    case 'lotus': return 125+19*rank;
    case 'scythe': return 140+24*rank;
    default: return reach;
  }
}
function soloTarget(s,id,rank,nearest){
  const r=rangeFor(id,rank);
  // Wait for a foe in the actual annulus. A point-blank enemy alone
  // must not put the entire evolved solar attack on cooldown.
  if(id==='sun'){
    const inner=(98-rank*12)**2;
    return s.enemies.find(e=>e.hp>0 && distance2(e,s)>=inner && distance2(e,s)<=r*r);
  }
  return nearest(s,s,r) ?? (id==='bell' && s.hazards.find(h=>h.kind==='orb' && distance2(h,s)<=r*r));
}
export function fireArsenal(s,events,nearest,strike,rate){
  if(s.tick%30===0){
    for(const e of s.enemies) if(e.burning>=s.tick) strike(s,e,10,events);
  }
  for(const id of arsenal){
    const rank=s.skills[id];
    if(!rank || --s[id]>0) continue;
    const power=evolved(s,id)?4:rank;
    const target=soloTarget(s,id,power,nearest);
    if(!target){s[id]=6;continue;}
    cast(s,[id],target,events,nearest,strike,power);
    s[id]=Math.round((delays[id]-rank*7)/rate);
  }
}

export function fireFusions(s,events,nearest,strike){
  for(const item of s.fusions){
    if(--item.cooldown>0) continue;
    const parts=recipes.get(item.id);
    let range=0;
    for(const id of parts) range=Math.max(range,rangeFor(id,4));
    const target=parts.length===1 ? soloTarget(s,parts[0],4,nearest) : nearest(s,s,range);
    if(!target){item.cooldown=6;continue;}
    cast(s,parts,target,events,nearest,strike,4,true);
    item.cooldown=fusionDelay;
  }
}
