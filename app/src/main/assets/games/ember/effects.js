import {rangedPainter} from './ranged.js';
import {fireTime} from './powers.js';

const tau=Math.PI*2;
const white='#fffceb',gold='#ffcc68';
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>1-(1-clamp(x))**2;

// Visual lifetimes in 60 Hz ticks. The simulation resolves damage and
// cooldowns independently, even while a previous cast is fading.
const lifetimes={
  xp:27,hit:39,hurt:54,chain:42,frostRay:48,lance:45,fan:42,
  nova:54,frost:60,meteor:66,quake:66,prism:60,scythe:60,swarm:60,
  comet:72,spirit:78,raven:78,tide:78,vine:84,sun:84,bell:90,lotus:96,void:96,
  fusion:108,treasure:96,upgrade:60,rebirth:90,victory:90
};
const onGround=new Set(['nova','frost','sun','lotus','void','vine','radiance','ward','land','rebirth','fusion','upgrade','counter','blaze','ember','volley','quake']);
const falling=e=>e.kind==='meteor'||e.weapon==='meteor';
const lethal=e=>e.kind==='hit' && e.fatal;
export function effectLife(e){
  return lethal(e)?72:lifetimes[e.kind]??48;
}

// Keep the newest effects in each group, in their original paint order.
// A mass kill or a shrine pulling in gems must not crowd out the other cues.
const effectLimit=100,deathLimit=24,impactLimit=12;
const ordinaryLimit=effectLimit-deathLimit-impactLimit-8; // Reserve eight slots for priority cues.
export function limitEffects(effects){
  if(effects.length<=effectLimit) return;
  let deaths=0,impacts=0,ordinary=0,start=effects.length;
  for(let i=effects.length-1;i>=0;i--){
    const e=effects[i];
    if(lethal(e)){
      if(++deaths>deathLimit) continue;
    }else if(e.kind==='hit' || e.kind==='xp'){
      if(++impacts>impactLimit) continue;
    }else{
      const cue=e.kind==='treasure' || e.kind==='fusion' || e.kind==='phase' || e.kind==='victory' || e.kind==='hurt';
      if(!cue && ++ordinary>ordinaryLimit) continue;
    }
    effects[--start]=e;
    if(effects.length-start===effectLimit) break;
  }
  effects.splice(0,start);
}

// Each row is one painted sequence. Keep the short contact and the longer
// dispersal on the simulation clock, including when a card or pause freezes it.
export function effectsPainter(draw,frame,text,reduced){
  const beam=rangedPainter(draw,frame);

  // Blend adjacent drawings during larger changes of silhouette. Small looping
  // effects use one sample each. Nothing is allocated for individual particles.
  function sequence(ctx,key,row,phase,x,y,w,h=w){
    const pos=Math.min(3,Math.max(0,phase)),i=Math.floor(pos);
    const mix=clamp((pos-i-.2)*1.25);
    const opacity=ctx.globalAlpha;
    if(mix) ctx.globalAlpha=opacity*(1-mix);
    frame(key,row,i,x,y,w,h);
    if(mix){
      ctx.globalAlpha=opacity*mix;
      frame(key,row,i+1,x,y,w,h);
      ctx.globalAlpha=opacity;
    }
  }
  function flame(x,y,size,tick){
    const col=reduced.matches?1:Math.floor(tick/5)&3;
    frame('inferno',3,col,x,y-size*.32,size,size*1.1);
  }
  function ground(ctx,s,visible){
    const move=!reduced.matches;
    for(const f of s.fires){
      const {x,y,r,age}=f;
      if(!visible(x,y,r*1.45)) continue;
      const t=move?age:0;
      const heat=move?1-s.tick%30/30:.5;
      const seed=Math.abs(Math.floor(x+3*y));
      const alpha=move?Math.min(1,.35+age/16,.42+(fireTime-age)/20):1;
      const ignition=move?ease(age/16):1;
      ctx.globalAlpha=alpha*.9;
      // The contact point and collision radius stay fixed even as the lava
      // cools and the three tongues of fire flicker at different heights.
      sequence(ctx,'inferno',2,move?3*age/fireTime:1,x,y,r*2.3,r*2.49);
      ctx.globalAlpha=alpha*(.42+.38*heat);
      draw('gold',x,y,2.7*r);
      if(!ignition) continue;
      ctx.globalAlpha=alpha*ignition;
      const size=r*(1.16+.17*heat)*(.51+.49*ignition);
      flame(x-r*.43,y+r*.1,size*.81,t+seed);
      flame(x+r*.41,y+r*.27,size*.7,t+seed+12);
      flame(x,y+r*.35,size,t+seed+6);
    }
    ctx.globalAlpha=1;
  }
  function descent(ctx,target,d){
    // The hot rock is in the lower left of its frame. Its leading edge
    // reaches the target at d=0, on the same tick as damage.
    const size=120-38*d,u=target.x+92*d,v=target.y-111*d;
    const alpha=ctx.globalAlpha;
    ctx.globalAlpha=alpha*clamp((1-d)*4);
    draw('gold',u,v,size*.94);
    frame('inferno',0,Math.min(3,Math.floor((1-d)*4)),u+size*.25,v-size*.23,size);
    ctx.globalAlpha=alpha;
  }
  function meteor(ctx,e,p,move){
    const {x,y,r}=e;
    const impact=move?p:.35;
    if(move && e.age<9){
      const alpha=ctx.globalAlpha;
      ctx.globalAlpha=alpha*(1-e.age/9);
      descent(ctx,e,0);
      ctx.globalAlpha=alpha;
    }
    const width=r*(.7+1.56*ease(impact*2.1));
    const height=Math.min(width,175);
    draw('gold',x,y,width*1.22);
    sequence(ctx,'inferno',1,impact*3.75,x,y-height*(.22+.13*impact),width,height);
  }
  function comet(ctx,e,p,move){
    const {x,y,r}=e;
    const t=move?clamp(p*4-e.index*.055):1;
    if(t<1){
      ctx.save();
      ctx.translate(x+54*(1-t*t),y-113*(1-t*t));
      ctx.rotate(2.02);
      frame('missiles',3,Math.floor(t*4),-27,0,104,90);
      ctx.restore();
    }else{
      const q=move?clamp((p-.25-e.index*.01375)*1.6):.42;
      draw('ice',x,y,3*r);
      sequence(ctx,'impacts',2,3.3*q,x,y,r*(1.1+1.92*ease(q*2)));
    }
  }
  function treasure(ctx,e,t,extent){
    const {x,y,r,tier}=e;
    const key=tier===3?'gold':tier===2?'violet':'green';
    const count=6+4*tier,ring=r*(.68+.12*tier)*extent;
    draw(key,x,y,2.4*ring);
    sequence(ctx,'arcana',0,t*3.9,x,y,ring*2.1);
    for(let i=0;i<count;i++){
      const a=i*tau/count+t*.32,d=ring*(1.05+.21*Math.sin(i*4.2));
      const u=x+Math.cos(a)*d,v=y+Math.sin(a)*d-4*t*(1-t)*(30+i%3*15);
      const size=9+10*extent;
      if(i%2) frame('impacts',0,0,u,v,size);
      else frame('weapons',2,tier-1,u,v,size);
    }
    for(let i=0;i<tier;i++){
      const offset=i-(tier-1)/2;
      const u=x+29*offset*extent,v=y-(82-10*offset**2)*extent;
      draw(key,u,v,67);
      frame('weapons',2,tier-1,u,v,39);
    }
  }
  function arc(ctx,e,t,move){
    const wave=e.kind==='tide',sweep=e.kind==='sweep';
    const half=sweep?Math.PI/2:e.half;
    const reach=e.r*(wave?ease(t*1.52+.08):.8+.2*ease(t*1.8));
    // Sweep one curved front from the near edge to the far edge of the
    // sector. A wave pushes outward across the entire sector at once.
    const angle=wave||!move?e.angle:e.angle+(ease(t*1.5)*2-1)*Math.max(0,half-.82);
    ctx.save();ctx.translate(e.x,e.y);ctx.rotate(angle);
    const span=wave?half:move?.96:half;
    const n=Math.ceil(span/1.16);
    const height=2.3*reach*Math.sin(span/n);
    for(let i=0;i<n;i++){
      ctx.save();ctx.rotate(span*((2*i+1)/n-1));
      sequence(ctx,'currents',wave?0:sweep?2:1,move?t*3.55:1,reach-height*.23,0,height);
      ctx.restore();
    }
    ctx.restore();
  }

  function area(ctx,e,p,move){
    const {kind,r,x,y}=e;
    const t=move?p:0;
    const extent=move?ease(p*1.85+.09):1;
    const size=r*2.22*extent;
    const phase=move?3.8*p:1.95;
    if(falling(e)) meteor(ctx,e,p,move);
    else if(kind==='comet') comet(ctx,e,p,move);
    else if(kind==='treasure') treasure(ctx,e,move?p:.5,extent);
    else if(kind==='tide'||kind==='scythe'||kind==='sweep') arc(ctx,e,move?p:1,move);
    else if(kind==='bell'){
      // Each wave is a delayed echo of the same swing.
      for(let i=0;i<(move?3:1);i++){
        const q=move?clamp(p*1.6-i*.28):.62;
        if(q>0 && q<1) sequence(ctx,'arcana',0,1.4+1.6*q,x,y,r*2.2*ease(q));
      }
      draw('gold',x,y-69,97);
      frame('summons',3,move?Math.floor(e.age/7)&3:0,x,y-69,82);
    }else{
      ctx.save();ctx.translate(x,y);
      if(kind==='void'){
        ctx.rotate(-4*t);
        sequence(ctx,'arcana',3,phase,0,0,2.32*r*(1-.45*t*t));
      }else if(kind==='lotus'){
        ctx.rotate(.7*t);
        sequence(ctx,'bloom',0,phase,0,0,size);
        ctx.rotate(tau/16-1.5*t);
        sequence(ctx,'bloom',0,phase-.42,0,0,2.22*e.inner*extent);
      }else if(kind==='vine'){
        ctx.rotate(.47*t);
        sequence(ctx,'bloom',1,phase,0,0,size);
      }else if(kind==='sun'){
        ctx.rotate(2.4*t);
        sequence(ctx,'arcana',1,phase,0,0,2.24*r*(.88+.12*extent));
      }else if(kind==='frost'){
        ctx.rotate(-.3*t);
        sequence(ctx,'arcana',2,phase,0,0,size);
      }else if(kind==='blast'||kind==='phase'){
        sequence(ctx,'impacts',3,phase,0,0,size);
        if(kind==='phase') sequence(ctx,'bloom',3,phase,0,0,size*.91);
      }else if(kind==='fusion'||kind==='radiance'){
        ctx.rotate(t*1.28);
        sequence(ctx,e.weapon==='armor'?'states':'bloom',3,phase,0,0,size);
        if(kind==='fusion') sequence(ctx,'arcana',0,phase+.5,0,0,size*1.22);
      }else if(kind==='ward'||kind==='land'||kind==='rebirth'||kind==='upgrade'){
        ctx.rotate(-1.1*t);
        sequence(ctx,'bloom',2,phase,0,0,size);
        if(kind==='rebirth') sequence(ctx,'arcana',1,phase,0,0,size*.72);
        if(kind==='upgrade') sequence(ctx,'impacts',0,phase,0,0,size*.71);
        if(kind==='ward') frame('states',0,move?Math.floor(e.age/8)&3:0,0,0,size*.8);
      }else if(kind==='counter'||kind==='blaze'||kind==='ember'){
        ctx.rotate(1.1*t);
        sequence(ctx,'arcana',1,phase,0,0,size);
        if(kind==='counter') sequence(ctx,'inferno',1,phase,0,0,size*.9);
        if(kind==='blaze') sequence(ctx,'impacts',0,phase,0,0,size*.74);
      }else{
        // Nova, volleys, opening chests and clearing a wave.
        ctx.rotate(.7*t);
        sequence(ctx,'arcana',0,phase,0,0,size);
        if(kind==='victory'||kind==='chest') sequence(ctx,'impacts',0,phase,0,0,size*1.14);
        if(kind==='victory') sequence(ctx,'bloom',3,phase-.4,0,0,size*.86);
        if(kind==='volley') sequence(ctx,'arcana',1,phase,0,0,size*.74);
      }
      ctx.restore();
    }
  }
  const deaths=[],foreground=[],floor=[];
  function splash(ctx,e,p,move){
    const seed=Math.abs(Math.floor(e.x*7+e.y*13));
    const scale=.85+.05*(seed%6);
    const t=move?ease(p*1.75):1;
    const w=(36+32*t)*scale;
    sequence(ctx,'impacts',1,3*t,e.x,e.y+14*t,w,w*(1-.44*t));
  }
  const attack=e=>e.weapon || e.tx!=null || e.kind==='nova' || e.kind==='meteor' || e.kind==='frost';
  function spells(ctx,events,end,visible,actors,state){
    const move=!reduced.matches;
    // A late build can trigger dozens of casts on the same tick. Reserve
    // separate budgets for large sigils, projectiles and impact flashes.
    // Hero cues, telegraphed hazards and treasure never spend this budget.
    let weight=0,large=0,small=0,beams=0,impacts=0;
    if(events.length>3) for(const e of events){
      if(attack(e)) weight+=e.r>95?4:1;
    }
    const opacity=Math.min(1,12/Math.max(1,weight));
    // Give the freshest casts priority over effects about to fade out.
    for(let i=events.length-1;i>=0;i--){
      const e=events[i];
      if(lethal(e)){
        if(deaths.length<deathLimit && visible(e.x,e.y,36)) deaths.push(e);
        continue;
      }
      if(e.tx!=null){
        const pad=e.kind==='raven'?125:e.kind==='spirit'||e.kind==='swarm'?90:65;
        if(!visible((e.x+e.tx)/2,(e.y+e.ty)/2,Math.max(Math.abs(e.tx-e.x),Math.abs(e.ty-e.y))/2+pad)) continue;
      }else if(!visible(e.x,e.y,Math.max(e.kind==='comet'||falling(e)?196:80,(e.r??0)*1.3))) continue;
      if(e.age/e.life+end>=1) continue;
      if(attack(e)){
        if(e.tx!=null ? ++beams>13 : e.r>95 ? ++large>4 : ++small>6) continue;
      }else if(e.kind==='hit'||e.kind==='xp'){
        if(!move || events.length>=42 || ++impacts>20) continue;
      }
      if(onGround.has(e.kind) && !falling(e)) floor.push(e);
      else foreground.push(e);
    }
    // Split only after culling so the two layers share a single drawing budget.
    layer(ctx,floor,end,move,opacity);
    actors?.(state);
    layer(ctx,foreground,end,move,opacity);
    for(let i=deaths.length-1;i>=0;i--){
      const e=deaths[i],p=clamp(e.age/e.life+end);
      if(p===1) continue;
      ctx.globalAlpha=1-p*p;
      splash(ctx,e,p,move);
    }
    deaths.length=0;
    ctx.globalAlpha=1;
  }
  function layer(ctx,list,end,move,opacity){
    for(const e of list){
      const p=clamp(e.age/e.life+end),fade=1-p*p;
      ctx.globalAlpha=attack(e)?fade*Math.max(e.r>95 ? .3 : .52,opacity):fade;
      if(e.kind==='hit'||e.kind==='xp'||e.kind==='hurt'){
        const hurt=e.kind==='hurt',xp=e.kind==='xp';
        const size=hurt?91:xp?28:49;
        sequence(ctx,'impacts',hurt?3:xp?2:0,move?p*4.5:1,e.x,e.y,size*(move?.57+.6*ease(3*p):1));
      }else if(e.tx!=null) beam(ctx,e,p,fade,move);
      else if(e.r) area(ctx,e,p,move);
    }
    list.length=0;
    ctx.globalAlpha=1;
  }
  // Paint legible numbers above the actors, with a hard budget on densely
  // overlapping casts. Player damage is always visible.
  const labelX=new Float32Array(14),labelY=new Float32Array(14);
  function labels(ctx,events,end,visible,unit){
    const move=!reduced.matches;
    // Keep damage at least 12 CSS pixels tall even at the widest view.
    const scale=Math.max(1,.75/unit);
    let shown=0;
    labels:for(let i=events.length-1;i>=0;i--){
      const e=events[i];
      if(!e.value || !visible(e.x,e.y,68)) continue;
      const p=clamp(e.age/e.life+end),hurt=e.kind==='hurt';
      const y=e.y-18-(move?p*34:0);
      if(!hurt){
        if(shown>=labelX.length) continue;
        for(let j=0;j<shown;j++) if(Math.abs(e.x-labelX[j])<32*scale && Math.abs(y-labelY[j])<17*scale) continue labels;
        labelX[shown]=e.x;labelY[shown++]=y;
      }
      ctx.globalAlpha=1-p*p;
      text((hurt?'−':'')+e.value,e.x,y,(hurt?22:16)*scale,hurt?'#ff6173':e.fatal?gold:white);
    }
    ctx.globalAlpha=1;
  }
  return {spells,labels,flame,ground,descent};
}
