const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>1-(1-clamp(x))**2;
const tau=2*Math.PI;

// World positions and frame selection follow the simulation clock. In the
// trails sheet the leading glint is 87% of the way across each cell.
export function rangedPainter(draw,frame){
  function trail(row,col,x,y,length,height){
    if(length<2) return;
    const w=length*1.2;
    frame('trails',row,col,x-w*.37,y,w,height);
  }
  function summon(ctx,e,p,move,dx,dy,distance,col){
    const raven=e.kind==='raven';
    const travel=move?ease(2.15*p+.12):1;
    const follow=move?clamp((p-.41)/.59):0;
    const reach=travel+(raven?32:36)*follow/distance;
    const lift=Math.sin(Math.PI*travel)*Math.min(raven?32:22,distance*.19);
    // Pitch the flight path in world space so dives in either direction
    // still leap above the ground, and the raven banks up after contact.
    ctx.translate(dx*reach,dy*reach-lift-(raven?52*follow*follow:0));
    if(dx<0) ctx.scale(-1,1);
    const pitch=Math.atan2(dy,Math.abs(dx))*.55;
    ctx.rotate(pitch+(move ? .27*(2*travel-1)-follow*(raven ? .93 : .28) : 0));
    const pose=move?Math.floor(e.age/(raven?5:6))%4:raven?0:2;
    if(raven){
      const alpha=ctx.globalAlpha;
      ctx.globalAlpha=alpha*.55;
      trail(0,col,-9,0,Math.min(100,distance*reach),47);
      ctx.globalAlpha=alpha;
      draw('violet',0,0,94);
      frame('summons',1,pose,0,0,94);
    }else{
      trail(2,col,0,0,Math.min(136,distance*reach),69);
      draw('ice',0,0,76);
      frame('summons',0,pose,0,0,86);
    }
  }
  function swarm(ctx,e,p,move,dx,dy,distance){
    const angle=Math.atan2(dy,dx),co=dx/distance,si=dy/distance;
    for(let i=0;i<e.count;i++){
      const travel=move?ease(1.7*p-.042*i+.06):1;
      const orbit=tau*i/e.count+(move?10*p:0);
      const u=distance*travel+Math.cos(orbit)*20;
      const v=Math.sin(orbit)*(20+38*Math.sin(Math.PI*travel));
      const pose=move?(Math.floor(e.age/3)+i)%4:0;
      ctx.save();
      ctx.translate(u*co-v*si,u*si+v*co);
      ctx.rotate(angle+(move?Math.cos(orbit)*.62:0));
      if(dx<0) ctx.scale(1,-1);
      if(move) trail(1,pose,0,0,42,27);
      draw('gold',0,0,39);
      frame('summons',2,pose,0,0,35);
      ctx.restore();
    }
  }
  function prism(ctx,e,p,move,distance,col,angle){
    // Wait for the first ray to reach the prism before splitting the light.
    const progress=e.color?ease((p-.23)*2.2):ease(p*4);
    const reach=distance*(move?progress:1);
    if(!reach) return;
    if(e.color){
      trail(e.color-1,col,reach,0,reach,66);
    }else{
      trail(2,col,reach,0,reach,74);
      ctx.translate(reach,0);
      ctx.rotate(-angle);
      draw('violet',0,0,86);
      frame('weapons',1,col,0,0,52);
    }
  }
  return function beam(ctx,e,p,fade,move){
    const dx=e.tx-e.x,dy=e.ty-e.y,distance=Math.hypot(dx,dy);
    if(!distance) return;
    const {kind,weapon}=e;
    const col=move?Math.floor(e.age/5)%4:2;
    const strength=move?fade:1;
    ctx.save();
    ctx.translate(e.x,e.y);
    if(kind==='spirit' || kind==='raven'){
      summon(ctx,e,p,move,dx,dy,distance,col);
    }else if(kind==='swarm'){
      swarm(ctx,e,p,move,dx,dy,distance);
    }else{
      const angle=Math.atan2(dy,dx);
      ctx.rotate(angle);
      if(weapon==='sniper'){
        const head=distance*(move?ease(3*p+.1):1);
        trail(2,col,head,0,head,51);
        frame('missiles',0,col,head-25,0,78);
        if(!move || p>=.3) frame('impacts',0,move?Math.min(3,Math.floor((p-.3)*6)):1,head,0,42);
      }else if(kind==='fan'){
        const head=distance*(move?ease(1.35*p+.025):1);
        trail(3,col,head-14,0,Math.min(head,123*strength),46);
        draw('green',head,0,48);
        frame('weapons',0,col,head-6,0,54);
      }else if(kind==='prism'){
        prism(ctx,e,p,move,distance,col,angle);
      }else{
        const span=distance*(move?ease(1.95*p+.05):1);
        const chain=kind==='chain' || weapon==='chain';
        const cold=kind==='frostRay' || weapon==='frostRay';
        // Account for the 5% transparent gutter on either end of each ray.
        // Keep the fracture open as it cools, without looping the eruption.
        if(kind==='quake'){
          const phase=move?Math.min(3,Math.floor(p*4.3)):2;
          const height=e.r*(2.7+Math.min(1,span/220));
          draw('gold',span,0,63);
          frame('rays',3,phase,span/2,0,span*1.11,height);
        }else{
          const height=chain?Math.min(128,32+span*.39):cold?131:102;
          draw(chain || cold?'ice':'violet',span,0,chain?58:74);
          frame('rays',chain?0:cold?1:2,col,span/2,0,span*1.11,height*(.72+.28*strength));
          if(!chain) trail(cold?2:0,col,span,0,Math.min(span,103),56);
        }
        if(e.fusion) trail(1,col,span,0,Math.min(span,87),78);
      }
    }
    ctx.restore();
  };
}
