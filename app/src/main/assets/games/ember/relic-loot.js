import {seededRandom} from '../../random.js';
import {edge,heroRadius,terrain} from './terrain.js';

const onGround=item=>item.kind==='relic';
const canFind=(s,id)=>!s.relics.includes(id) && (id!=='lens' || s.skills.bolt>0);

// A chest can grant the last eligible relic even when it's still on the map.
// Prefer a new one so following a pointer doesn't become a wasted trip.
function draw(s,rand,chest){
  if(s.relics.length>=2) return;
  const pool=s.relicPool.filter(id=>canFind(s,id));
  const fresh=pool.filter(id=>!s.items.some(item=>onGround(item) && item.id===id));
  const choices=fresh.length || !chest ? fresh : pool;
  if(choices.length) return choices[rand(choices.length)];
}

// The map and defeated wardens share a loot table, independent of the
// combat stream. The chosen coordinates and item are saved verbatim.
export function dropRelic(s,warden){
  if(!s.relicPool.length || s.relics.length>=2) return;
  const rand=seededRandom(s.random ^ (warden ? s.kills : 0x513eaf6b));
  const id=draw(s,rand,false);
  if(!id) return;
  const origin=warden??s,field=terrain(s);
  const start=rand(360)*Math.PI/180;
  // Keep the timed ember and permanent drop separately reachable. Try
  // shorter radii in a narrow corridor or against the edge of the arena.
  for(const radius of warden?[74,52,36]:[290+rand(130),240,180,96]){
    for(let i=0;i<24;i++){
      const a=start+i*Math.PI/12;
      const x=origin.x+radius*Math.cos(a),y=origin.y+radius*Math.sin(a);
      if(Math.abs(x)>edge || Math.abs(y)>edge || field.blocked(x,y,Math.min(32,radius/2))) continue;
      if(s.items.some(item=>(item.x-x)**2+(item.y-y)**2<Math.min(66,radius-1)**2)) continue;
      s.items.push({kind:'relic',id,x,y});
      return;
    }
  }
}

export function addRelic(s,id){
  if(s.relics.length>=2 || s.relics.includes(id)) return;
  s.relics.push(id);
  s.items=s.items.filter(item=>!onGround(item) || s.relics.length<2 && item.id!==id);
}

export function superRelic(s){
  const id=draw(s,seededRandom(s.random),true);
  if(!id) return;
  s.chestRelic=id;
  addRelic(s,id);
}

export function validRelicLoot(s){
  if(s.chestRelic!==undefined && (s.chestSize!==3 || !s.relics.includes(s.chestRelic))) return false;
  const floor=new Set();
  for(const item of s.items){
    if(!onGround(item)){
      if(!['chest','shrine','ember'].includes(item.kind)) return false;
      continue;
    }
    if(s.relics.length>=2 || !s.relicPool.includes(item.id) || s.relics.includes(item.id) || floor.has(item.id) ||
        Math.abs(item.x)>edge || Math.abs(item.y)>edge || terrain(s).blocked(item.x,item.y,heroRadius)) return false;
    floor.add(item.id);
  }
  return true;
}
