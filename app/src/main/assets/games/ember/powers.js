const starters=['bolt','sickle','nova','chain','meteor','frostRay'];
export const wildWeapons=['tide','prism','bell','raven','lotus','comet','scythe','swarm'];
export const arsenal=['fan','quake','vine','sun','void','spirit',...wildWeapons];
export const weapons=[...starters,...arsenal];
export const runes=['ruby','boots','magnet','sand','hunter','armor'];
export const passives=[...runes,'life','shield','regen','haste','sniper'];
export const skills=[...starters,...passives,...arsenal];
export const maxRank=5;
export const powerTimers={meteor:0,frostRay:0,...Object.fromEntries(arsenal.map(id=>[id,0]))};
export const blazeTime=6*60;
// At the smith's fastest recharge, five strikes and one fusion can coexist.
export const fireTime=2*60,fireLimit=6,fireRadius=90;
export const meteorRange=280;
export const consumables=['heal','storm','vacuum','frost','blaze'];

// Keep the original draft order, but always name a mixed pair weapon first.
const ingredients=[...weapons,...passives];
function pairs(ids){
  const result=[];
  for(let i=0;i<ids.length;i++){
    for(let j=i+1;j<ids.length;j++) result.push(ids[i]+'+'+ids[j]);
  }
  return result;
}
export const recipes=new Map(pairs(ingredients).map(id=>[id,id.split('+')]));
export const fusionDelay=180;
export const evolved=(s,id)=>s.skills[id]===maxRank && s.fusions.some(f=>recipes.get(f.id).includes(id));
const ready=(s,id)=>s.skills[id]===maxRank && !evolved(s,id);
export const unfused=s=>ingredients.filter(id=>ready(s,id));
export const availableFusions=s=>pairs(unfused(s));
export const canTakeFusion=(s,id)=>s.reward==='chest' && s.chestLeft>0 &&
  recipes.has(id) && recipes.get(id).every(part=>ready(s,part));
export function validFusions(s){
  if(!Array.isArray(s.fusions) || s.fusions.length>skills.length/2) return false;
  const used=new Set();
  for(const f of s.fusions){
    if(!recipes.has(f?.id) || !Number.isInteger(f.cooldown) || f.cooldown<0 || f.cooldown>fusionDelay) return false;
    for(const id of recipes.get(f.id)){
      if(used.has(id) || s.skills[id]!==maxRank) return false;
      used.add(id);
    }
  }
  return true;
}

// Old solo, pair and triple evolutions were earned at III, sometimes on
// level-up. Keep those ranks and refund each spent choice as a banked chest.
export function migrateFusions(s){
  function retired(id){
    if(typeof id!=='string') return false;
    if(id.startsWith('evo:')) return weapons.includes(id.slice(4)) && s.skills[id.slice(4)]===3;
    const parts=id.split('+');
    return (recipes.has(id) || parts.length===3 && parts.every(part=>weapons.includes(part))) &&
      parts.every(part=>s.skills[part]===3);
  }
  if(Array.isArray(s.fusions)){
    const keep=s.fusions.filter(f=>!retired(f?.id));
    s.banked+=s.fusions.length-keep.length;
    s.fusions=keep;
  }
  if(!Array.isArray(s.offer)) return;
  const slot=s.offer.findIndex(retired);
  if(slot<0 || !validFusions(s)) return;
  s.offer[slot]=skills.find(id=>s.skills[id]<maxRank && !s.offer.includes(id))
    ?? consumables.find(id=>!s.offer.includes(id));
}

export const isRelic=id=>typeof id==='string' && id.startsWith('relic:');
export function canTakeRelic(s,id){
  return isRelic(id) && s.reward==='chest' && s.relics.length<2 &&
    s.relicPool.includes(id.slice(6)) && !s.relics.includes(id.slice(6));
}

export function offer(s,source,random){
  const draw=list=>list[Math.floor(random(s)*list.length)];
  const cards=[];
  const chest=source==='chest';
  // One independent roll per chest pick, regardless of how many pairs qualify.
  const eligible=chest ? availableFusions(s) : [];
  if(eligible.length && random(s)<.55) cards.push(draw(eligible));
  if(chest && s.relics.length<2 && s.relicPool.length && random(s)<.32){
    const pool=s.relicPool.filter(id=>!s.relics.includes(id));
    if(pool.length) cards.push('relic:'+draw(pool));
  }
  // Weight the optional upgrade by the ranks already invested. This lets
  // players finish a pair while still seeing new skills in the other slots.
  const pool=skills.filter(id=>s.skills[id]<maxRank);
  const growing=pool.flatMap(id=>Array(s.skills[id]).fill(id));
  if(growing.length && random(s)<.62) cards.push(draw(growing));
  const tickets=[...pool,...pool,...pool.filter(id=>s.skills[id])];
  const available=id=>!cards.includes(id);
  while(cards.length<3){
    const choices=tickets.filter(available);
    cards.push(draw(choices.length?choices:consumables.filter(available)));
  }
  for(let i=2;i>0;i--){
    const j=Math.floor(random(s)*(i+1));
    [cards[i],cards[j]]=[cards[j],cards[i]];
  }
  s.offer=cards;
  s.reward=source;
}

export function applySkill(s,id){
  if(skills.includes(id)){
    if(s.skills[id]>=maxRank) return false;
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

export function ignite(s,x,y,radius){
  const r=Math.min(fireRadius,Math.round(radius*.64));
  // Refresh a patch entirely covered by this strike. Partly overlapping
  // patches retain their own expiry so the burning ground stays accurate.
  for(let i=s.fires.length-1;i>=0;i--){
    const f=s.fires[i];
    if(r>=f.r && (x-f.x)**2+(y-f.y)**2<=(r-f.r)**2) s.fires.splice(i,1);
  }
  if(s.fires.length>=fireLimit) s.fires.shift();
  s.fires.push({x,y,r,age:0});
}

export function extraWeapons(s,events,nearest,strike){
  const k=s.skills;
  if(k.regen && s.tick%300===0) s.hp=Math.min(s.maxHp,s.hp+k.regen);
  const rate=1+k.sand*.16;
  if(k.meteor && --s.meteor<=0){
    const target=nearest(s,s,meteorRange);
    if(target){
      const {x,y}=target;
      const upgraded=evolved(s,'meteor');
      const r=(45+11*k.meteor)*(upgraded?Math.SQRT2:1);
      events.push({kind:'meteor',x,y,r});
      ignite(s,x,y,r);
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
