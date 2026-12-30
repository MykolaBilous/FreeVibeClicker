// Repeatable mobile input stress test. Run directly for a balance report.
import {fileURLToPath} from 'node:url';
import {campaignBoard,lastOpenLevel} from '../../app/src/main/assets/shared/campaign.js';
import * as game from '../../app/src/main/assets/games/skyfleet/model.js';
import {camera} from '../../app/src/main/assets/games/skyfleet/bridge.js';
import {seededRandom} from '../../app/src/main/assets/random.js';

const order=['power','pierce','speed'];
function priority(s,g){
  if(game.weaponBarrel(g)) return order.indexOf(g.kind)+3*s.weapon[g.kind];
  if(g.kind==='recruit' && s.archers<76) return 0;
  if(g.kind==='shield' && !s.shield) return 1;
  return 2+['double','fire','horn','recruit','shield'].indexOf(g.kind);
}

// Decisions only read what's visible on the field. No game hint or lookahead.
function control(style){
  let wave=-1,chosen,edge=.105;
  return s=>{
    const foe=s.units.at(-1);
    const aim=foe && foe.d<=1.03 ? foe.x : .5;
    if(style==='sweep') return game.fighting(s) ? .5 : Math.floor(s.tick/72)%2 ? .895 : .105;
    if(style==='loot'){
      const crate=s.gifts.find(g=>!g.taken);
      if(crate) edge=crate.x;
      return edge;
    }
    if(game.fighting(s)) return foe?.d<.3 ? aim : s.boss.x;
    if(style==='front') return aim;
    if(wave!==s.passed){
      wave=s.passed;
      chosen=s.gifts.reduce((best,g)=>!best||priority(s,g)<priority(s,best) ? g : best,null);
    }
    if(foe?.d<.23 || chosen?.taken) chosen=null;
    return chosen?.x ?? aim;
  };
}

export function play(level,style,{reaction=33,error=14,width=360}={}){
  const s=campaignBoard(game,level),decide=control(style);
  const noise=seededRandom(s.seed);
  const view=camera(width,740,1);
  const span=view.controlSpan,margin=(width-span)/2;
  const events=[];
  let goal,from,to,look=0,start=0,travel=1,finger=width/2;
  let picked=0,contact=false,empty=0;
  for(let tick=0;tick<12000 && !game.lost(s) && !game.score(s);tick++){
    // Sampling every reaction period plus half a period to initiate a move
    // gives a mean reaction time of 550 ms at 60 Hz. Aim is in CSS pixels.
    if(tick===look){
      look+=style==='sweep' ? 72 : reaction;
      const x=decide(s);
      if(!tick || Math.abs(x-goal)>.06){
        goal=x;
        from=finger;
        to=margin+span*x+(noise(2) ? error : -error);
        start=tick ? tick+Math.round(reaction/2) : 0;
        travel=tick ? Math.ceil(60*(.05+Math.abs(from-to)/540)) : 1;
      }
    }
    if(tick>=start && tick<start+travel){
      const p=(tick-start+1)/travel;
      finger=from+(to-from)*p*p*(3-2*p);
      game.steer(s,view.steerAt(finger,view.near,view.pan(s.trail??s.x)));
    }
    events.length=0;
    game.step(s,events);
    for(const e of events) if(e.rank || ['join','double','shield','fire','horn'].includes(e.kind)) picked++;
    if(s.boss.turn) contact=true;
    if(!s.units.length && s.passed<s.size-1) empty++;
  }
  return {win:s.passed===s.size,stars:game.score(s),lost:game.lost(s),picked,contact,empty};
}

export function survey(options){
  return ['front','loot','sweep','mixed'].map(style=>{
    const results=Array.from({length:lastOpenLevel},(_,i)=>play(i+1,style,options));
    const wins=rows=>rows.filter(r=>r.win).length;
    return {style,wins:wins(results),perfect:results.filter(r=>r.stars===3).length,
      start:wins(results.slice(0,28)),middle:wins(results.slice(28,56)),end:wins(results.slice(56)),
      rewards:results.reduce((n,r)=>n+r.picked,0),melee:results.filter(r=>r.contact).length,
      empty:results.reduce((n,r)=>n+r.empty,0),stalled:results.filter(r=>!r.lost&&!r.win).length};
  });
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  for(const [reaction,error] of [[24,10],[33,14],[42,18]]){
    console.log('Reaction',reaction/60,'s, touch error ±'+error+' px. Each third contains 28 levels.');
    console.table(survey({reaction,error}));
  }
}
