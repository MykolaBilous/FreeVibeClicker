import {arsenal,evolved,fusionDelay,recipes} from './powers.js';
import {radius} from './horde.js';
import {terrain} from './terrain.js';

const distance2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
const reach=280;

// Weapons shape a single cast. A foe in both patterns takes both hits,
// but knockback, status effects and damage numbers apply only once.
function cast(s,pair,target,events,nearest,strike){
  const fusion=pair.length===2;
  const rank=fusion || evolved(s,pair[0]) ? 4 : s.skills[pair[0]];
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
  for(weapon of pair){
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
      case 'sun': pulse(s,158+rank*18,fusion?44:9+5*rank,weapon,98-rank*12);break;
      case 'void': pulse(center,64+rank*17,fusion?51:16+7*rank,weapon);break;
      case 'spirit': spirit();break;
    }
  }
  let kill=false;
  for(const [e,damage] of hits){
    if(e.hp<=0 || e.ward>0) continue;
    strike(s,e,damage,events);
    if(e.hp<=0) kill=true;
    if(e.hp<=0 || e.ward>0) continue;
    // Each ingredient lends its effect to the whole attack.
    if(pair.includes('sun')) e.burning=s.tick+60;
    if(e.kind==='boss' || e.rush) continue;
    if(pair.includes('frostRay')) e.chilled=s.tick+90;
    if(pair.includes('vine')) e.rooted=s.tick+18+rank*12;
    if(pair.includes('quake')){
      const a=Math.atan2(e.y-s.y,e.x-s.x);
      const push=25+rank*12;
      terrain(s).move(e,Math.cos(a)*push,Math.sin(a)*push,radius[e.kind]);
    }
    if(pair.includes('void')){
      const pull=Math.min(1,(38+rank*12)/(Math.sqrt(distance2(e,center))||1));
      terrain(s).move(e,(center.x-e.x)*pull,(center.y-e.y)*pull,radius[e.kind]);
    }
  }
  if(kill && pair.includes('spirit')) s.hp=Math.min(s.maxHp,s.hp+(rank===4?2:1));
}

const delays={fan:68,quake:124,vine:144,sun:154,void:155,spirit:135};
export function fireArsenal(s,events,nearest,strike,rate){
  if(s.tick%30===0){
    for(const e of s.enemies) if(e.burning>=s.tick) strike(s,e,10,events);
  }
  for(const id of arsenal){
    const rank=s.skills[id];
    if(!rank || --s[id]>0) continue;
    const target=nearest(s,s,id==='fan' || id==='quake'?Math.min(reach,250+18*rank):reach);
    if(!target){s[id]=6;continue;}
    cast(s,[id],target,events,nearest,strike);
    s[id]=Math.round((delays[id]-rank*7)/rate);
  }
}

export function fireFusions(s,events,nearest,strike){
  for(const item of s.fusions){
    if(--item.cooldown>0) continue;
    const target=nearest(s,s,reach);
    if(!target){item.cooldown=6;continue;}
    const pair=recipes.get(item.id);
    cast(s,pair,target,events,nearest,strike);
    item.cooldown=fusionDelay;
  }
}
