// Small, reusable VFX stamps. Their rotation, scale and timing belong to the
// simulation clock so a draft, pause or restored tab never advances an attack.
const tau=Math.PI*2;
const white='#fffceb',gold='#ffcc68',ice='#74eaff',orchid='#ed9eff',mint='#79ffcc';
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>1-(1-clamp(x))**3;

function stamp(w,h,paint){
  const sheet=document.createElement('canvas');
  sheet.width=w*2;sheet.height=h*2;
  const c=sheet.getContext('2d');
  c.scale(2,2);
  c.translate(w/2,h/2);
  c.lineJoin=c.lineCap='round';
  function shape(path,fill,stroke,width=1){
    const outline=new Path2D(path);
    if(fill){c.fillStyle=fill;c.fill(outline);}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(outline);}
  }
  paint(c,shape);
  return sheet;
}

function crest(count,paint){
  return stamp(200,200,(c,shape)=>{
    for(let i=0;i<count;i++){
      paint(c,shape,i);
      c.rotate(tau/count);
    }
  });
}

function stamps(){
  return {
    star:stamp(24,24,(_,path)=>{
      path('M0 -12Q1 -1 10 0Q1 1 0 12Q-1 1 -10 0Q-1 -1 0 -12','#fffbd3');
    }),
    arrow:stamp(32,14,(_,path)=>{
      path('M15 0L0 -6L3 -2L-14 0L3 2L0 6Z','#ffb032','#a4421a',1.5);
      path('M15 0L1 -5L5 -1L-13 0Z',white);
    }),
    sickle:stamp(40,52,(_,path)=>{
      path('M-14 -24Q38 -1 -11 24Q10 0 -14 -24Z','#6deacd','#184460',2);
      path('M-14 -24Q38 -1 -11 24Q29 0 -14 -24Z',white);
      path('M3 0L-3 -12L-1 -2L-13 0L-1 2L-3 12Z','#fff8b5');
    }),
    knife:stamp(48,22,(_,path)=>{
      path('M23 0L-7 -7L-3 0L-7 7Z','#1cc99e','#99ffe7',1.5);
      path('M23 0L-7 -7L-3 0Z',white);
      path('M-4 0L-18 0M-5 -9L-1 0L-5 9',null,'#ffc945',3);
      path('M-15 0L-19 -4L-23 0L-19 4Z',white);
    }),
    shard:stamp(32,18,(_,path)=>{
      path('M15 0L-7 -7L-15 0L-7 7Z','#2695fc','#9ceeff',1.5);
      path('M15 0L-7 -7L-3 0Z',white);
      path('M-3 0L-7 -7L-15 0Z','#66e8ff');
    }),
    // A fox in mid-leap; three streaming tails separate it from a projectile.
    fox:stamp(94,52,(_,path)=>{
      path('M-5 -7Q-19 2 -44 -23Q-38 -1 -20 2Q-31 6 -46 1Q-36 15 -18 10Q-28 19 -40 17Q-25 28 -3 6Z',
        '#4b54e1','#83e9ff',2);
      path('M-8 0Q-29 -3 -44 -23Q-35 0 -8 0M-5 3Q-28 10 -46 1Q-36 15 -5 3M-5 4Q-30 20 -40 17Q-25 26 -5 4','#e9feff');
      path('M-24 12Q-11 8 -12 0Q-14 -12 9 -7L15 -21L21 -13L28 -20L29 -10L42 -4L27 1L14 0Q24 6 42 5L35 10L12 8L0 4L-10 13L-28 17Z',
        '#74ddff','#1f417f',2);
      path('M-15 3Q-10 -11 10 -6L15 -21L22 -10L28 -20L28 -9L42 -4L27 1L20 -2L12 -2Q16 6 42 5L34 9Q13 10 6 3Q0 -3 -15 3',white);
      path('M23 -7L32 -5L27 -3Z','#20295d');
    }),
    fault:stamp(300,80,(c,path)=>{
      const seam='M-148 0L-99 -7L-83 2L-70 -2L-30 8L-16 -2L29 1L56 -13L81 1L105 -6L149 0'+
        'M-99 -7L-80 -28L-64 -30M-30 8L-21 26L-8 32M29 1L38 21L63 29L69 38M56 -13L52 -24L72 -36M81 1L99 19';
      path(seam,null,'#241327',10);
      path(seam,null,'#fd5b1c',6);
      path(seam,null,'#fff796',2);
    }),
    thorns:crest(9,(c,path,i)=>{
      path('M50 -3Q70 -37 88 -9L97 -22L89 -4Q78 -25 54 5Z','#1cb56c','#b6ff88',1.5);
      path('M58 3Q63 21 77 23Q71 5 58 3Z',i%2?'#60ea72':'#d7ff6d','#165136');
      path('M52 -1L39 -20L57 -14L62 -20L55 2Z','#97ea5e','#e6ffaf',1.3);
    }),
    roots:stamp(52,26,(_,path)=>{
      path('M-20 11L-25 -10L-13 3L-7 4L-11 -7L2 2L14 -9L12 2L22 -12L21 3L10 10Z',
        '#20914b','#c5ff75',1.6);
    }),
    corona:crest(18,(c,path,i)=>{
      path('M73 -11Q88 -8 98 5L81 0L75 12L70 2Z',i%2?'#ff8921a8':'#ffbf3990','#fff6ac',1.2);
      path('M73 -3L91 1L76 5Z',white);
      path('M66 -12Q71 0 66 12M63 -9Q65 0 63 9',null,'#ffe586',.9);
    }),
    spiral:crest(4,(_,path)=>{
      path('M-10 -14Q-10 -58 86 -46Q2 -43 18 12Z','#401395d9','#ce94ff',1.7);
      path('M-3 -22Q12 -65 95 -20Q35 -46 11 -22Z','#a042ff');
      path('M6 -29Q20 -48 68 -30Q34 -39 23 -28Z',white);
    }),
    seal:crest(12,(c,path,i)=>{
      path('M73 -18L90 0L73 18L56 0Z',i%2?'#ffe19435':'#aa58fc55','#fff4bd',1.35);
      path('M69 0L81 -4L96 0L81 4Z',i%2?'#ffe178':'#fff');
      path('M50 -12L45 0L50 12',null,'#ffc6ff',2);
    })
  };
}

// The painter creates a fresh context on resize. Pass it in at draw time.
export function effectsPainter(cache,draw,line,disk,text,reduced){
  Object.assign(cache,stamps());
  function rays(ctx,x,y,r,count,length,angle,color,width){
    ctx.beginPath();
    for(let i=0;i<count;i++){
      const a=angle+tau*i/count,co=Math.cos(a),si=Math.sin(a);
      const outer=r+length*(i%2?.58:1);
      ctx.moveTo(x+co*r,y+si*r);ctx.lineTo(x+co*outer,y+si*outer);
    }
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  function beam(ctx,e,p,fade,move){
    const {x,y,kind}=e,dx=e.tx-x,dy=e.ty-y,distance=Math.hypot(dx,dy);
    if(!distance) return;
    const front=move?ease(p*2.4+.05):1;
    const span=distance*front;
    ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx));
    if(kind==='fan'){
      const head=distance*(move?ease(p*1.35+.025):1);
      const tail=Math.max(0,head-124*fade);
      line(tail,0,head,0,'#29efae6e',7*fade);
      line(tail,0,head,0,'#d7ffee',1.8);
      draw('green',head,0,48);
      draw('knife',head,0,38,17);
    }else if(kind==='quake'){
      draw('fault',span/2,0,span,2*e.r);
      draw('gold',span,0,76);
      if(move) for(let i=1;i<14;i++){
        const tx=distance*i/14;
        if(tx>span) break;
        const t=clamp((p-i/90)*1.3);
        const ty=Math.sin(i*37)*e.r*t-4*t*(1-t)*24;
        const size=fade*(i%3+2);
        disk(tx,ty,size,'#733634',gold,1.1);
      }
    }else if(kind==='spirit'){
      const head=distance*(move?ease(1.2*p):1);
      // The streak traces the actual leap; the fox bounds over it.
      const h=move?Math.sin(Math.PI*head/distance)*Math.min(22,distance*.19):0;
      line(0,0,head,0,'#67aaff75',8*fade);
      line(0,0,head,0,'#eaffff',2*fade);
      if(dx<0) ctx.scale(1,-1);
      draw('ice',head,-h,78);
      draw('fox',head,-h,68,38);
    }else if(kind==='chain' || e.weapon==='chain'){
      const shift=move?Math.floor(e.age/2):0;
      const steps=Math.max(4,Math.ceil(distance/19));
      ctx.beginPath();ctx.moveTo(0,0);
      for(let i=1;i<steps;i++){
        const px=span*i/steps,py=(i%2?1:-1)*(5+Math.cos(shift*4+i*2)*4);
        ctx.lineTo(px,py);
        if(i%4===2){
          ctx.lineTo(px+9,py*2.6);ctx.lineTo(px+21,py*3);
          ctx.moveTo(px,py);
        }
      }
      ctx.lineTo(span,0);
      ctx.strokeStyle='#389dff91';ctx.lineWidth=8;ctx.stroke();
      ctx.strokeStyle='#e9feff';ctx.lineWidth=2;ctx.stroke();
      draw('ice',span,0,50);draw('star',span,0,28);
    }else if(kind==='frostRay' || e.weapon==='frostRay'){
      line(0,0,span,0,'#43d7ff66',22*fade);
      line(0,0,span,0,ice,7*fade);line(0,0,span,0,white,2*fade);
      for(let i=1;i<=6;i++){
        const px=distance*i/6;
        if(px>span) break;
        const offset=(i%2?1:-1)*(move?6+p*20:8);
        draw('shard',px,offset,27,15);
      }
      draw('star',span,0,34);
    }else{
      line(0,0,span,0,'#b94aff66',21*fade);
      line(0,0,span,0,orchid,8*fade);line(0,0,span,0,white,3*fade);
      draw('violet',span,0,64);draw('star',span,0,32);
    }
    if(e.fusion && kind!=='fan') draw('star',span,0,38*fade);
    ctx.restore();
  }
  function area(ctx,e,p,fade,move){
    const {x,y,kind,r}=e;
    const t=move?p:0;
    const extent=move?ease(p*1.55+.04):1;
    const radius=r*extent;
    if(kind==='void'){
      const size=r*(1-.45*t*t);
      draw('violet',x,y,size*2.2);
      disk(x,y,size*.43,'#160a39ed',orchid,2);
      ctx.save();ctx.translate(x,y);ctx.rotate(-5*t);
      draw('spiral',0,0,size*2);
      ctx.restore();
      disk(x,y,size*.19,'#050a19','#f5c5ff',2);
      if(move) rays(ctx,x,y,r*(1-.7*t),10,8,-4*t,orchid,2);
    }else if(kind==='vine'){
      disk(x,y,radius,'#3dce5333','#a4ef59',2);
      ctx.save();ctx.translate(x,y);ctx.rotate(.8*t);
      draw('thorns',0,0,radius*2.1);
      ctx.rotate(-2*t);draw('thorns',0,0,radius*1.12);
      ctx.restore();
    }else if(kind==='sun'){
      const gap=(r-e.inner)*.5;
      disk(x,y,r-gap,null,'#ffc63730',gap*2);
      disk(x,y,e.inner,null,'#ffe799',2);
      ctx.save();ctx.translate(x,y);ctx.rotate(t*1.3);
      draw('corona',0,0,2.08*r*(.88+.12*extent));
      ctx.restore();
    }else if(kind==='fusion' || kind==='upgrade'){
      const fused=kind==='fusion';
      draw(fused?'violet':'green',x,y,radius*2.3);
      disk(x,y,radius*.83,null,fused?orchid:mint,3);
      ctx.save();ctx.translate(x,y);ctx.rotate(t*1.72);
      draw('seal',0,0,radius*2);
      ctx.restore();
      if(move) rays(ctx,x,y,radius*1.15,12,24*fade,t,gold,3*fade);
    }else if(kind==='sweep'){
      const a=e.angle;
      ctx.beginPath();ctx.arc(x,y,radius,a-tau/4,a+tau/4);
      ctx.strokeStyle='#955aff95';ctx.lineWidth=19*fade;ctx.stroke();
      ctx.strokeStyle=mint;ctx.lineWidth=4*fade;ctx.stroke();
      for(let i=-2;i<=2;i++){
        const b=a+i*tau/10;
        draw('star',x+radius*Math.cos(b),y+radius*Math.sin(b),20*fade);
      }
    }else{
      const meteor=kind==='meteor'||e.weapon==='meteor';
      const danger=kind==='blast'||kind==='phase';
      const heal=kind==='ward'||kind==='land'||kind==='rebirth';
      const key=danger?'red':heal?'green':kind==='frost'?'ice':kind==='radiance'&&!meteor?'violet':'gold';
      const color=key==='gold'?gold:key==='green'?mint:key==='ice'?ice:key==='violet'?orchid:'#ff526a';
      if(meteor && move){
        line(x+66*fade,y-160*fade,x,y,'#ff5d2590',20*fade);
        line(x+42*fade,y-100*fade,x,y,'#ffdf87',6*fade);
        draw('flame',x,y-15*fade,52*fade,66*fade);
      }
      draw(key,x,y,Math.min(radius*2.1,185));
      disk(x,y,radius,null,color,9*fade);
      disk(x,y,radius*.94,null,white,2*fade);
      if(kind==='nova' || kind==='radiance' || kind==='phase'){
        ctx.save();ctx.translate(x,y);ctx.rotate(t*.75);
        draw('seal',0,0,radius*1.97);ctx.restore();
      }
      if(move){
        rays(ctx,x,y,radius,18,Math.min(26,radius*.2),t*.45,color,3*fade);
        if(meteor || danger) rays(ctx,x,y,radius*.6,10,radius*.33,-t*.55,white,2*fade);
      }
    }
    if(e.fusion) disk(x,y,radius*1.03,null,orchid,2.5*fade);
  }
  function spells(ctx,events,end,visible){
    const move=!reduced.matches;
    for(const e of events){
      if(e.tx!=null){
        if(!visible((e.x+e.tx)/2,(e.y+e.ty)/2,Math.max(Math.abs(e.tx-e.x),Math.abs(e.ty-e.y))/2+65)) continue;
      }else if(!visible(e.x,e.y,Math.max(80,(e.r??0)*1.3))) continue;
      const p=clamp(e.age/e.life+end),fade=1-p;
      if(!fade) continue;
      ctx.globalAlpha=fade;
      if(e.kind==='hit'||e.kind==='xp'||e.kind==='hurt'){
        const color=e.kind==='xp'?'#88ecff':e.kind==='hurt'?'#ff6173':e.fatal?'#ffa34a':white;
        if(e.fatal && p<.45){
          draw('gold',e.x,e.y,72*fade);draw('star',e.x,e.y,38*fade);
        }
        if(move && (events.length<42 || e.fatal)) rays(ctx,e.x,e.y,6+20*p,e.fatal?8:4,12*fade,e.x,color,2.3*fade);
      }else if(e.tx!=null) beam(ctx,e,p,fade,move);
      else if(e.r) area(ctx,e,p,fade,move);
    }
    ctx.globalAlpha=1;
  }
  // Paint legible numbers above the actors, with a hard budget on densely
  // overlapping casts. Player damage is always visible.
  function labels(ctx,events,end,visible){
    const move=!reduced.matches;
    let shown=0;
    for(let i=events.length-1;i>=0;i--){
      const e=events[i];
      if(!e.value || !visible(e.x,e.y,68)) continue;
      const p=clamp(e.age/e.life+end),hurt=e.kind==='hurt';
      if(!hurt && ++shown>14) continue;
      ctx.globalAlpha=1-p*p;
      text((hurt?'−':'')+e.value,e.x,e.y-18-(move?p*34:0),hurt?22:16,hurt?'#ff6173':e.fatal?gold:white);
    }
    ctx.globalAlpha=1;
  }
  return {spells,labels};
}
