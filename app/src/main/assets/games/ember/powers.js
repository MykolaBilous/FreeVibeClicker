export const weapons=['bolt','sickle','nova','chain','meteor','frostRay'];
export const runes=['ruby','boots','magnet','sand','hunter','armor'];
export const skills=[...weapons,...runes,'life','shield','regen','haste'];
export const partner=id=>runes[weapons.indexOf(id)];
export const evolved=(s,id)=>s.skills[id]===3 && s.skills[partner(id)]>0;
export const powerTimers={meteor:0,frostRay:0};
export const blazeTime=6*60;
export const consumables=['heal','storm','vacuum','frost','blaze'];

// Use one canonical ID per pair, independent of pickup order. Keep the
// original ranks for inherited attacks, stat bonuses and relic milestones.
export const recipes=new Map();
for(const [i,a] of skills.entries()){
  for(const b of skills.slice(i+1)) recipes.set(a+'+'+b,[a,b]);
}
export const fusionDelay=180;
export const unfused=s=>skills.filter(id=>s.skills[id]===3 &&
  !s.fusions.some(f=>recipes.get(f.id).includes(id)));
export function availableFusions(s){
  const free=unfused(s);
  const pairs=[];
  for(const [i,a] of free.entries()) for(const b of free.slice(i+1)) pairs.push(a+'+'+b);
  return pairs;
}
export function validFusions(s){
  if(!Array.isArray(s.fusions) || s.fusions.length>skills.length/2) return false;
  const used=new Set();
  for(const f of s.fusions){
    if(!recipes.has(f?.id) || !Number.isInteger(f.cooldown) || f.cooldown<0 || f.cooldown>fusionDelay) return false;
    for(const id of recipes.get(f.id)){
      if(used.has(id) || s.skills[id]!==3) return false;
      used.add(id);
    }
  }
  return true;
}

export function offer(s,source,random){
  const pool=skills.filter(id=>s.skills[id]<3);
  const draw=list=>list[Math.floor(random(s)*list.length)];
  const cards=[];
  if(s.level<=2){
    const fresh=weapons.filter(id=>!s.skills[id]);
    if(fresh.length) cards.push(draw(fresh));
  }
  const pairs=availableFusions(s);
  if(pairs.length && random(s)<.6) cards.push(draw(pairs));
  // Two tickets per skill plus one for a known skill, regardless of rank.
  // Remove every ticket for a card once it appears in the current draft.
  const tickets=[...pool,...pool,...pool.filter(id=>s.skills[id])];
  const available=id=>!cards.includes(id);
  while(cards.length<3){
    const choices=tickets.filter(available);
    cards.push(draw(choices.length?choices:consumables.filter(available)));
  }
  const pivot=Math.floor(random(s)*3);
  s.offer=cards.slice(pivot).concat(cards.slice(0,pivot));
  s.reward=source;
}

// Map pickups and drafts share rank limits and immediate effects. Only a
// draft should clear the offer, advance a reward queue or pause movement.
export function applySkill(s,id){
  if(skills.includes(id)){
    if(s.skills[id]>=3) return false;
    s.skills[id]++;
    if(id==='life'){s.maxHp+=25;s.hp=Math.min(s.maxHp,s.hp+45);}
    if(id==='shield') s.shield=1;
  }else if(id==='heal') s.hp=s.maxHp;
  else if(id==='vacuum') for(const g of s.gems) g.pull=true;
  else if(id==='storm') s.second=1;
  else if(id==='frost') s.frost=5*60;
  else if(id==='blaze'){s.blaze=blazeTime;s.dashCooldown=0;}
  else return false;
  return true;
}

export function extraWeapons(s,events,nearest,strike){
  const k=s.skills;
  if(k.regen && s.tick%300===0) s.hp=Math.min(s.maxHp,s.hp+k.regen);
  const rate=1+k.sand*.16;
  if(k.meteor && --s.meteor<=0){
    const target=nearest(s,s,280);
    if(target){
      const {x,y}=target;
      const upgraded=evolved(s,'meteor');
      const r=(45+11*k.meteor)*(upgraded?Math.SQRT2:1);
      events.push({kind:'meteor',x,y,r});
      for(const e of s.enemies){
        const d2=(e.x-x)**2+(e.y-y)**2;
        if(d2<=r*r) strike(s,e,(20+12*k.meteor)*(upgraded && d2<=r*r/4?2:1),events);
      }
    }
    // Slow spells need a shorter cooldown as signature weapons to
    // clear the opening pack without the hunter's crossbow.
    s.meteor=target ? Math.round((168-16*k.meteor)*(s.hero==='smith' ? .5 : 1)/rate) : 6;
  }
  if(k.frostRay && --s.frostRay<=0){
    const range=216+30*k.frostRay;
    const target=nearest(s,s,range);
    if(target){
      const {x,y}=s,angle=Math.atan2(target.y-y,target.x-x);
      const dx=Math.cos(angle),dy=Math.sin(angle);
      const both=evolved(s,'frostRay');
      const width=13+3*k.frostRay;
      events.push({kind:'frostRay',x,y,tx:x+range*dx,ty:y+range*dy});
      if(both) events.push({kind:'frostRay',x,y,tx:x-range*dx,ty:y-range*dy});
      for(const e of s.enemies){
        const vx=e.x-x,vy=e.y-y;
        const along=vx*dx+vy*dy;
        if(along<(both?-range:0) || along>range || Math.abs(vx*dy-vy*dx)>width) continue;
        strike(s,e,14+7*k.frostRay,events);
      }
    }
    s.frostRay=target ? Math.round((126-10*k.frostRay)*(s.hero==='queen' ? .4 : 1)/rate) : 6;
  }
}
