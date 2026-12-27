// Small, reusable VFX stamps. Their rotation, scale and timing belong to the
// simulation clock so a draft, pause or restored tab never advances an attack.
const tau=Math.PI*2;
const white='#fffceb',gold='#ffcc68',ice='#74eaff',orchid='#ed9eff',mint='#79ffcc';
const refraction=[white,'#fe79bf',gold,'#58fcff'];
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
    blood:stamp(50,20,(_,path)=>{
      path('M-18 2Q-17 -1 -10 0L-20 -6L-6 -3Q-3 -7 3 -4L11 -9L8 -3L21 -5L13 0Q19 5 8 5L11 8L2 6Q-5 9 -10 5L-17 7L-13 4Z',
        '#ab1031','#470d23',1.6);
      path('M-13 1Q-8 1 -4 -3Q0 -5 5 -2L12 -3L7 0Q12 4 3 3Q-5 6 -13 1','#ed1939');
      path('M-7 0Q-3 -4 2 -2L-4 0ZM6 1L9 2L5 2Z','#ff8773');
      path('M-23 1a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M18 4a2.6 2.2 0 1 0 5.2 0a2.6 2.2 0 1 0 -5.2 0','#e82039','#530b24');
    }),
    droplet:stamp(12,14,(_,path)=>{
      path('M0 -6C1 -4 5 -2 5 1A5 5 0 1 1 -5 1Q-5 -2 0 -6Z','#e91235','#5a0924',1.5);
      path('M-3 2Q-4 -1 0 -3L-1 1Z','#ffad91');
    }),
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
    shrapnel:crest(16,(_,path,i)=>{
      path('M59 -1L79 -5L97 0L79 5Z',i%2?'#7398d1':'#b69dee',white,1);
      path('M79 -5L97 0L76 0Z',white);
      path('M34 5L69 1L50 6Z','#abccff9e');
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
    surf:stamp(46,58,(_,path)=>{
      path('M-22 -27Q3 -20 3 -11Q19 -20 19 -8Q4 -9 9 0Q18 15 2 27Q1 17 -21 8Q-2 11 -2 0Q-4 -14 -22 -27Z',
        '#0a86bfe3','#69ffe6',1.5);
      path('M-11 -22Q3 -17 3 -11Q19 -20 19 -8Q4 -9 9 0Q16 13 2 27Q10 11 3 4Q-4 -6 3 -11Z','#e3fff5');
      path('M-13 6Q0 9 -5 -8Q8 10 -13 6Z','#65f8ff');
      path('M13 4Q20 -2 20 4Q17 10 13 4Z',white);
    }),
    crystal:stamp(42,46,(_,path)=>{
      path('M0 -21L19 -4L0 21L-19 -4Z','#5541b0',white,2.3);
      path('M0 -21L19 -4L6 -4Z','#f3a5ff');
      path('M-19 -4L0 -21L-6 -4Z','#7cf3ff');
      path('M-6 -4L0 -21L6 -4Z',white);
      path('M0 21L-6 -4L6 -4Z','#5ee0ff');
      path('M0 21L6 -4L19 -4Z','#ff76a3');
      path('M0 21L-6 -4L-19 -4Z',orchid);
    }),
    chime:stamp(48,52,(_,path)=>{
      path('M-6 -17Q0 -32 6 -17M-6 17Q0 31 6 17Z','#f28327','#ffe6aa',3);
      path('M-21 17Q-14 10 -14 -4Q-13 -18 0 -18Q13 -18 14 -4Q14 10 21 17Z','#e38417','#ffe698',2);
      path('M-13 6Q-10 -14 -2 -14L-5 6Z','#fff5ae');
      path('M-19 14H19L15 10H-15Z','#fffae3');
      path('M5 -10L6 -3L11 -1L6 0L5 6L4 0L0 -1L4 -3Z',white);
    }),
    wing:stamp(79,60,(_,path)=>{
      path('M36 -2L23 1Q16 11 0 6L-28 18L-21 8L-34 11L-23 2L-37 0L-13 -7L-30 -26L-6 -20L2 -14L-3 -24L13 -9Q25 -14 28 -6Z',
        '#111533','#c69dff',2);
      path('M-10 1L-10 14L-19 23L-7 20L-9 27L13 15L19 0Z','#2a235b','#b6b6ff',1.5);
      path('M-10 1L3 4L-5 16L9 6L4 17L16 6M-22 -20L-5 -14L3 -6Z','#6250ab');
      path('M18 -7L25 -6L22 -3Z','#ffd9ff');
    }),
    petals:crest(8,(_,path)=>{
      path('M14 0Q30 -38 70 -20L97 0L70 20Q30 38 14 0Z','#ae195f5e','#ff88ca',1.5);
      path('M21 0Q56 -33 97 0Q67 -13 21 0Z','#ff547ea6');
      path('M29 0L61 -4L89 0L61 4Z','#fff3b4a3');
    }),
    starfall:stamp(56,56,(_,path)=>{
      path('M0 -26L6 -6L26 0L6 6L0 26L-6 6L-26 0L-6 -6Z','#468cff','#bdfeff',2);
      path('M0 -24L6 -6L0 0L-24 0L-6 -6ZM0 24L-6 6L0 0L24 0L6 6Z',white);
      path('M-13 -13L0 -5L13 -13L5 0L13 13L0 5L-13 13L-5 0Z','#c1feff');
    }),
    reaper:stamp(68,72,(_,path)=>{
      path('M-29 22L11 -32M-12 8L-5 -9',null,'#5a206e',7);
      path('M-29 22L11 -32',null,'#f5bcff',3);
      path('M-5 -26Q38 -20 30 31Q27 -2 -15 -16Z','#9a40eb','#f4cdff',2);
      path('M-15 -16Q27 -2 30 31Q26 -9 -5 -16Z',white);
      path('M4 -27L12 -20L4 -13L-4 -20Z','#3b176d',gold,2);
    }),
    bee:stamp(32,30,(_,path)=>{
      path('M0 4C-22 25 -4 7 0 4M0 -2C-27 -12 -8 -24 2 -4Z','#a4f8ff',white,1.3);
      path('M-15 0L-9 -2Q0 -14 11 0Q0 14 -9 2Z','#221834',gold,1.4);
      path('M-6 -5V5L-3 6V-6ZM-1 -6V6L3 5V-5Z','#ffbf1a');
      path('M7 -2L10 -1L8 1Z',white);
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
    const front=move?ease(p*1.95+.05):1;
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
      // Hit early, then let the spirit carry through the target as it fades.
      const leap=move?ease(2.15*p+.12):1;
      const head=distance*leap+(move?36*clamp((p-.41)/.59):0);
      const h=move?Math.sin(Math.PI*leap)*Math.min(22,distance*.19):0;
      line(0,0,head,0,'#67aaff75',8*fade);
      line(0,0,head,0,'#eaffff',2*fade);
      if(dx<0) ctx.scale(1,-1);
      draw('ice',head,-h,78);
      draw('fox',head,-h,68,38);
    }else if(kind==='prism'){
      const reach=distance*(!move ? 1 : e.color ? ease((p-.23)*2.2) : ease(p*4));
      const tint=refraction[e.color];
      line(0,0,reach,0,tint+'52',14*fade);
      line(0,0,reach,0,tint,6*fade);
      line(0,0,reach,0,white,1.6*fade);
      if(!e.color){
        draw('violet',reach,0,94);draw('crystal',reach,0,42,46);
      }else if(reach) draw('star',reach,0,24*fade);
    }else if(kind==='raven'){
      const travel=move?ease(2.15*p+.12):1;
      const lift=move?clamp((p-.41)/.59):0;
      if(dx<0) ctx.scale(1,-1);
      const u=distance*travel+lift*32,v=-Math.sin(travel*Math.PI)*32-lift*lift*52;
      line(Math.max(0,u-70),v+5,u,v,'#5425a7bd',11*fade);
      line(Math.max(0,u-70),v+5,u,v,orchid,2*fade);
      draw('violet',u,v,87);
      draw('wing',u,v,70,move?41+12*Math.cos(24*p):50);
    }else if(kind==='swarm'){
      if(dx<0) ctx.scale(1,-1);
      for(let i=0;i<e.count;i++){
        const phase=tau*i/e.count;
        const q=move?ease(1.7*p-.042*i+.06):1;
        const orbit=phase+(move?10*p:0);
        const u=distance*q+Math.cos(orbit)*15;
        const v=Math.sin(orbit)*(14+42*Math.sin(Math.PI*q));
        line(u-35*fade,v+4,u,v,'#ffdf5d96',2.5*fade);
        draw('gold',u,v,38);draw('bee',u,v,24,23);
      }
    }else if(kind==='chain' || e.weapon==='chain'){
      const shift=move?Math.floor(e.age/6):0;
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
    if(kind==='treasure'){
      const {tier}=e;
      const glow=tier===3?'gold':tier===2?'violet':'green';
      const gem=tier===3?'rich':tier===2?'rare':'gem';
      const color=tier===3?gold:tier===2?orchid:mint;
      const count=6+4*tier;
      const ring=r*(.68+.12*tier)*extent;
      draw(glow,x,y,2.4*ring);
      disk(x,y,ring,null,color,3*fade);
      if(move) rays(ctx,x,y,ring,count*2,21*fade,-tau/4,color,2*fade);
      // A short fountain of jewels and light. The large stones above
      // the player correspond to the number of cards collected.
      for(let i=0;i<count;i++){
        const a=i*tau/count;
        const d=ring*(1.05+.21*Math.sin(i*4.2));
        const u=x+Math.cos(a)*d,v=y+Math.sin(a)*d-4*t*(1-t)*(30+i%3*15);
        const size=6+6*extent;
        if(i%2) draw('star',u,v,size,size*1.6);
        else draw(gem,u,v,size*.76,size);
      }
      for(let i=0;i<tier;i++){
        const offset=i-(tier-1)/2;
        const u=x+29*offset*extent,v=y-(82-10*offset**2)*extent;
        draw(glow,u,v,72);
        draw(gem,u,v,22,27);
        draw('star',u-4,v-7,14*fade);
      }
    }else if(kind==='tide' || kind==='scythe'){
      const wave=kind==='tide',a=e.angle-e.half,b=e.angle+e.half;
      const reach=r*(!move ? 1 : wave ? ease(p*1.12+.025) : .8+.2*extent);
      const head=move && !wave?a+(b-a)*clamp(p*1.6+.04):b;
      ctx.beginPath();ctx.arc(x,y,reach,a,head);
      ctx.arc(x,y,reach*(wave ? .69 : .82),head,a,true);
      ctx.fillStyle=wave?'#27c2f031':'#aa4cf131';ctx.fill();
      ctx.beginPath();ctx.arc(x,y,reach,a,head);
      ctx.strokeStyle=wave?'#008dcca1':'#9942f39e';ctx.lineWidth=25*fade;ctx.stroke();
      ctx.strokeStyle=wave?mint:orchid;ctx.lineWidth=8*fade;ctx.stroke();
      ctx.strokeStyle=white;ctx.lineWidth=2*fade;ctx.stroke();
      ctx.save();ctx.translate(x,y);
      if(wave){
        ctx.rotate(a);
        for(let i=0;i<=8;i++){
          const size=Math.min(60,reach*.37);
          draw('surf',reach+Math.sin(t*13+2*i)*6,0,size*.8,size);
          if(i%2) draw('star',reach*.72,0,13*fade);
          ctx.rotate(e.half/4);
        }
      }else{
        ctx.rotate(head);
        draw('violet',reach,0,105);
        draw('reaper',reach-10,0,61,65);
        draw('star',reach+10,5,29);
      }
      ctx.restore();
    }else if(kind==='lotus'){
      ctx.save();ctx.translate(x,y);ctx.rotate(t*.74);
      draw('petals',0,0,radius*2);
      ctx.rotate(tau/16-1.8*t);draw('petals',0,0,2*extent*e.inner);
      ctx.restore();
      disk(x,y,e.inner*extent,null,'#ffc2db',2.1);
    }else if(kind==='bell'){
      for(let i=0;i<3;i++) disk(x,y,radius*(1-i*.15),null,i===0?white:gold,(4-i)*fade);
      ctx.save();ctx.translate(x,y-66);ctx.rotate(move?Math.sin(t*16)*.4:0);
      draw('gold',0,0,93);draw('chime',0,0,40,44);
      ctx.restore();
    }else if(kind==='comet'){
      const flight=move?1-clamp(p*3.8-e.index*.055)**1.25:0;
      const u=x+54*flight,v=y-113*flight;
      line(u+29*fade,v-61*fade,u,v,'#67abff9c',12*fade);
      line(u+46*fade,v-97*fade,u,v,'#ddffff',2.4*fade);
      draw('ice',u,v,110);
      draw('starfall',u,v,55*fade);
      if(flight<.1) rays(ctx,x,y,12+radius*extent,8,14*fade,t,ice,2);
    }else if(kind==='void'){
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
        draw(e.weapon==='armor'?'shrapnel':'seal',0,0,radius*1.97);ctx.restore();
      }
      if(move){
        rays(ctx,x,y,radius,18,Math.min(26,radius*.2),t*.45,color,3*fade);
        if(meteor || danger) rays(ctx,x,y,radius*.6,10,radius*.33,-t*.55,white,2*fade);
      }
    }
    if(e.fusion && kind!=='tide' && kind!=='scythe') disk(x,y,radius*1.03,null,orchid,2.5*fade);
  }
  // Landing offsets, arc heights and sizes. All five drops share the
  // hit's clock, with no particle objects or random rolls per frame.
  const drops=[[-15,25,9],[6,30,6],[18,21,8],[-24,14,7],[25,11,6]];
  const deaths=[];
  function splash(e,p,move){
    const seed=Math.abs(Math.floor(e.x*7+e.y*13));
    const scale=.8+.05*(seed%5);
    const spread=scale*(move?.5+.5*ease(p*2):1);
    draw('blood',e.x,e.y+14,44*spread,17*spread);
    if(!move || p>=.6) return;
    const flip=seed%2 ? -1 : 1;
    const count=deaths.length>8?3:drops.length;
    for(let i=0;i<count;i++){
      const [dx,height,size]=drops[i];
      const t=p/(scale*(.3+height*.01));
      if(t>=1) continue;
      const x=e.x+flip*dx*scale*(.36+.64*t),y=e.y-4+18*t-4*t*(1-t)*height*scale;
      const d=size*clamp((1-t)*6);
      draw('droplet',x,y,d,d*(1+Math.abs(t-.5)));
    }
  }
  const attack=e=>e.weapon || e.tx!=null || e.kind==='nova' || e.kind==='meteor' || e.kind==='frost';
  function spells(ctx,events,end,visible){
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
        if(!visible((e.x+e.tx)/2,(e.y+e.ty)/2,Math.max(Math.abs(e.tx-e.x),Math.abs(e.ty-e.y))/2+65)) continue;
      }else if(!visible(e.x,e.y,Math.max(80,(e.r??0)*1.3))) continue;
      const p=clamp(e.age/e.life+end),fade=1-p*p;
      if(!fade) continue;
      if(attack(e)){
        if(e.tx!=null ? ++beams>13 : e.r>95 ? ++large>4 : ++small>6) continue;
        ctx.globalAlpha=fade*Math.max(e.r>95 ? .3 : .52,opacity);
      }else ctx.globalAlpha=fade;
      if(e.kind==='hit'||e.kind==='xp'||e.kind==='hurt'){
        if(e.kind!=='hurt' && ++impacts>20) continue;
        const color=e.kind==='xp'?'#88ecff':e.kind==='hurt'?'#ff6173':white;
        if(move && (events.length<42 || e.kind==='hurt')) rays(ctx,e.x,e.y,6+20*p,4,12*fade,e.x,color,2.3*fade);
      }else if(e.tx!=null) beam(ctx,e,p,fade,move);
      else if(e.r) area(ctx,e,p,fade,move);
    }
    // Above the killing spell, below warnings, the player and damage labels.
    for(let i=deaths.length-1;i>=0;i--){
      const e=deaths[i],p=clamp(e.age/e.life+end);
      if(p===1) continue;
      ctx.globalAlpha=1-p*p;
      splash(e,p,move);
    }
    deaths.length=0;
    ctx.globalAlpha=1;
  }
  // Paint legible numbers above the actors, with a hard budget on densely
  // overlapping casts. Player damage is always visible.
  const labelX=new Float32Array(14),labelY=new Float32Array(14);
  function labels(ctx,events,end,visible){
    const move=!reduced.matches;
    let shown=0;
    labels:for(let i=events.length-1;i>=0;i--){
      const e=events[i];
      if(!e.value || !visible(e.x,e.y,68)) continue;
      const p=clamp(e.age/e.life+end),hurt=e.kind==='hurt';
      const y=e.y-18-(move?p*34:0);
      if(!hurt){
        if(shown>=labelX.length) continue;
        for(let j=0;j<shown;j++) if(Math.abs(e.x-labelX[j])<32 && Math.abs(y-labelY[j])<17) continue labels;
        labelX[shown]=e.x;labelY[shown++]=y;
      }
      ctx.globalAlpha=1-p*p;
      text((hurt?'−':'')+e.value,e.x,y,hurt?22:16,hurt?'#ff6173':e.fatal?gold:white);
    }
    ctx.globalAlpha=1;
  }
  return {spells,labels};
}
