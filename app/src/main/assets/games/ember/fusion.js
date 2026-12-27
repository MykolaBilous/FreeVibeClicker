import {fusionDelay,recipes,weapons} from './powers.js';
import {radius} from './horde.js';
import {terrain} from './terrain.js';

const distance2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
const reach=280;

// Weapons shape a single cast. A foe in both patterns takes both hits,
// but knockback, status effects and damage numbers apply only once.
function cast(s,pair,target,events,nearest,strike){
  const hits=new Map();
  const hit=(e,power)=>hits.set(e,(hits.get(e)??0)+power);
  const angle=Math.atan2(target.y-s.y,target.x-s.x);
  function beam(a,cross=false){
    const dx=Math.cos(a),dy=Math.sin(a);
    for(let i=0;i<(cross?4:1);i++){
      const ray=a+i*Math.PI/2;
      events.push({kind:'lance',x:s.x,y:s.y,tx:s.x+Math.cos(ray)*380,ty:s.y+Math.sin(ray)*380});
    }
    for(const e of s.enemies){
      const x=e.x-s.x,y=e.y-s.y,along=x*dx+y*dy,across=Math.abs(x*dy-y*dx);
      const forward=along>=0 && along<=380 && across<=23;
      const ice=cross && (Math.abs(along)<=380 && across<=23 || across<=380 && Math.abs(along)<=23);
      if(forward || ice) hit(e,65);
    }
  }
  function pulse(center,r,power){
    events.push({kind:'radiance',x:center.x,y:center.y,r});
    for(const e of s.enemies) if(distance2(e,center)<=r*r) hit(e,power);
  }
  // Two passive items gain their own attack, centered on the nearest foe.
  if(!weapons.includes(pair[0])) pulse(target,84,48);
  let bonus=0;
  for(const id of pair){
    switch(id){
      case 'bolt': beam(angle);break;
      case 'sickle': {
        const dx=Math.cos(angle),dy=Math.sin(angle);
        events.push({kind:'sweep',x:s.x,y:s.y,r:reach,angle});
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
          events.push({kind:'lance',x:s.x,y:s.y,tx:e.x,ty:e.y});
          hit(e,58);
        }
        break;
      }
      case 'meteor': pulse(target,115,70);break;
      case 'frostRay': beam(angle,true);break;
      case 'magnet':
        for(const g of s.gems){
          if(distance2(s,g)>420**2) continue;
          g.pull=true;
          bonus=Math.min(40,bonus+4);
        }
        break;
      case 'armor':
        for(let i=s.hazards.length-1;i>=0;i--){
          const h=s.hazards[i];
          if(h.kind!=='orb' || distance2(s,h)>195**2) continue;
          s.hazards.splice(i,1);
          events.push({kind:'ward',x:h.x,y:h.y,r:23});
        }
        break;
      case 'life': bonus+=Math.round(s.maxHp*.25);break;
      case 'shield': s.aegis=s.tick+36;break;
      case 'regen': s.hp=Math.min(s.maxHp,s.hp+5);break;
      case 'haste': s.dashCooldown=Math.max(0,s.dashCooldown-60);break;
    }
  }
  for(const [e,damage] of hits){
    if(e.hp<=0 || e.ward>0) continue;
    strike(s,e,damage+bonus,events);
    if(e.hp<=0 || e.ward>0) continue;
    if(pair.includes('ruby')) e.burning=s.tick+120;
    if(pair.includes('hunter')) e.exposed=s.tick+120;
    if(e.kind==='boss' || e.rush) continue;
    if(pair.includes('frostRay')) e.chilled=s.tick+90;
    if(pair.includes('boots')){
      const a=Math.atan2(e.y-s.y,e.x-s.x);
      terrain(s).move(e,Math.cos(a)*82,Math.sin(a)*82,radius[e.kind]);
    }
  }
}

export function fireFusions(s,events,nearest,strike){
  if(s.tick%30===0){
    for(const e of s.enemies) if(e.burning>=s.tick) strike(s,e,10,events);
  }
  for(const item of s.fusions){
    if(--item.cooldown>0) continue;
    const target=nearest(s,s,reach);
    if(!target){item.cooldown=6;continue;}
    const pair=recipes.get(item.id);
    cast(s,pair,target,events,nearest,strike);
    item.cooldown=pair.includes('sand')?fusionDelay/2:fusionDelay;
  }
}
