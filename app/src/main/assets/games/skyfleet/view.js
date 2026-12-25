import {fit} from '../../shared/canvas-session.js';
import {createArt} from './art.js';
import {aimRadius,barrel,bossDepth,castTime,clamp,dodgeTime,fighting,guarded,holdTime,interval,maxArchers,
  perks,ranks as formationLayout,threatened,warningProgress,weaponAim,weaponBarrel} from './model.js';

const ivory='#fff3cf',gold='#f8cc77',ink='#17130ff0';
const accents=['#ffcf52','#72ecff','#ff8563'];
export function painter(canvas,reduced,refresh){
  const art=createArt(()=>{backdrop();refresh();});
  let c,w,h,left,span,near,range,unit,soldier,clock,shade,aimBlue,aimFire,aimEdge,landscape,fieldHeight,fieldOffset;
  const field=document.createElement('canvas');
  function backdrop(){
    if(!w || !h || !art.ready) return;
    field.width=canvas.width;field.height=canvas.height;
    const g=field.getContext('2d');
    g.scale(field.width/w,field.height/h);
    g.drawImage(art.bridge,0,fieldOffset,w,fieldHeight);
    g.fillStyle=shade;g.fillRect(0,0,w,h);
  }
  const X=x=>left+span*x;
  const Y=d=>near-range*d;
  const aim=x=>(x-left)/span;
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight;
    if(!w || !h) return;
    c=fit(canvas,w,h).ctx;
    c.textAlign='center';c.textBaseline='middle';
    c.lineJoin=c.lineCap='round';
    landscape=w>h;
    span=w*.696;
    left=(w-span)/2;
    near=h*(landscape ? .657 : .70);
    range=near-h*.032;
    unit=clamp(Math.min(w/360,h/452),.84,1.8);
    soldier=Math.min(span*.18,h*(landscape ? .118 : .086));
    shade=c.createLinearGradient(0,0,0,h);
    shade.addColorStop(0,'#01234775');shade.addColorStop(.2,'#21101b00');
    shade.addColorStop(.72,'#170a0500');shade.addColorStop(1,'#01234778');
    aimBlue=c.createLinearGradient(0,Y(1),0,near);
    aimBlue.addColorStop(0,'#0075e000');aimBlue.addColorStop(1,'#0075e038');
    aimFire=c.createLinearGradient(0,Y(1),0,near);
    aimFire.addColorStop(0,'#ff540000');aimFire.addColorStop(1,'#ff54004d');
    aimEdge=c.createLinearGradient(0,Y(1),0,near);
    aimEdge.addColorStop(0,'#ffffff00');aimEdge.addColorStop(1,'#fff9d9c9');
    fieldHeight=landscape ? w*1599/900 : h;
    fieldOffset=landscape ? (h-fieldHeight)/2 : 0;
    backdrop();
  }
  function image(img,x,y,width,height=width){
    c.drawImage(img,x-width/2,y-height/2,width,height);
  }
  function text(label,x,y,size,color=ivory,border=true,maxWidth=w){
    c.font='bold '+size+'px Georgia,serif';
    if(border){
      c.strokeStyle='#120e0dd9';c.lineWidth=Math.min(3,size*.16);
      c.strokeText(label,x,y,maxWidth);
    }
    c.fillStyle=color;c.fillText(label,x,y,maxWidth);
  }
  function ground(s){
    c.drawImage(field,0,0,w,h);
    const size=Math.min(w*.08,unit*52);
    for(const v of [259,707,1163]){
      const y=fieldOffset+fieldHeight*v/1599;
      if(y<-size || y>h+size) continue;
      for(const side of [127,770]){
        const x=w*side/900,flame=.95+.15*Math.sin(clock*.28+side+v);
        image(art.embers,x,y,size*1.55*flame);
        image(art.fire,x,y-size*.15,size*.5,size*.91*flame);
      }
    }
    if(s.archers){
      // Clip the actual target window to the bridge, including the near ranks.
      const y=near-soldier*.48,far=y-range;
      c.save();
      c.beginPath();c.rect(left,0,span,near);c.clip();
      c.beginPath();
      c.moveTo(X(s.x-aimRadius(0)),y);c.lineTo(X(s.x-aimRadius(1)),far);
      c.lineTo(X(s.x+aimRadius(1)),far);c.lineTo(X(s.x+aimRadius(0)),y);
      c.fillStyle=s.fire ? aimFire : aimBlue;c.fill();
      c.strokeStyle=aimEdge;c.lineWidth=1.4*unit;c.stroke();
      c.restore();
      const x=X(s.x);
      c.fillStyle='#ffe476';c.strokeStyle='#723807';c.lineWidth=1.5;
      c.beginPath();c.moveTo(x,y-soldier*.65);
      c.lineTo(x+unit*7,y-soldier*.65+unit*8);c.lineTo(x-unit*7,y-soldier*.65+unit*8);
      c.closePath();c.fill();c.stroke();
    }
  }
  function enemy(kind,x,y,size,phase){
    const stride=reduced.matches ? 0 : Math.sin(clock*.18+phase);
    const frame=4+(Math.floor(clock/7+phase)&3);
    const sprite=kind ? art.siege[kind-1] : art.actors[frame];
    const height=size*(kind ? 1.24 : 1);
    const px=x+stride*size*.035;
    const py=y-height*.47+Math.abs(stride)*size*.044;
    image(sprite,px,py,height);
    if(kind===2){
      for(const side of [-1,1]) image(art.embers,px+side*height*.31,py-height*.12,height*.36);
    }
  }
  function arc(x,y,r,fraction,color,width){
    c.beginPath();c.arc(x,y,r,-Math.PI/2,Math.PI*(fraction*2-.5));
    c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  function crowd(units){
    for(const u of units){
      if(u.d>1.03) continue;
      const size=soldier*(.97-u.d*.20);
      const x=X(u.x),y=Y(u.d);
      if(u.cast>0){
        const progress=1-u.cast/castTime;
        image(art.violet,x,y-size*.5,size*(1.3+progress));
        image(art.sigil,x,y-size*.06,size*1.52,size*.65);
      }
      if(u.wind){
        image(art.curse,x,y,size*1.1,size*.44);
        if(u.wind<18) image(art.embers,x,y-size*.65,size*.94);
      }
      const lunge=u.wind<=10 && u.wind>0 ? .18*Math.sin(u.wind*.3) : 0;
      enemy(u.kind,x,y+lunge*size,size,u.id*.86);
      if(u.cast>0){
        const progress=1-u.cast/castTime;
        const cy=y-size*.60,r=size*.55;
        arc(x,cy,r,1,'#430762c9',unit*4);
        arc(x,cy,r,progress,'#f4b7ff',unit*2.5);
        if(!reduced.matches) image(art.flare,x+r*Math.sin(progress*Math.PI*2),
          cy-r*Math.cos(progress*Math.PI*2),size*.37);
      }
      if(u.hp<u.max){
        c.fillStyle='#412538';c.fillRect(x-size*.29,y-size,size*.58,3);
        c.fillStyle='#ff5c45';c.fillRect(x-size*.29,y-size,size*.58*u.hp/u.max,2);
      }
    }
  }
  function twin(x,y,r){
    c.strokeStyle=ivory;c.lineWidth=r*.085;
    for(const side of [-1,1]){
      const a=x+side*r*.16;
      c.beginPath();
      c.moveTo(a,y+r*.34);c.lineTo(a,y-r*.35);
      c.moveTo(a-r*.115,y-r*.12);c.lineTo(a,y-r*.35);c.lineTo(a+r*.115,y-r*.12);
      c.stroke();
    }
  }
  function perk(kind,x,y,r){
    if(kind==='double') twin(x,y,r);
    else image(art.siege[kind==='fire' ? 7 : 6],x,y,r);
  }
  function armory(g,index,x,y,aimed,name){
    const size=clamp(soldier*1.65,46*unit,78*unit);
    const time=g.ttl/g.life;
    const color=accents[index],cy=y-size*.81;
    const medallion=size*.49;
    const labelWidth=Math.min(span*.34,Math.max(75*unit,size));
    image(aimed ? art.azure : art.embers,x,y-size*.38,size*1.55);
    image(aimed ? art.ward : art.portal,x,y,size*1.36,size*.5);
    image(art.siege[3],x,y-size*.36,size*.83);
    image(art.gear[index],x,cy,medallion);
    arc(x,cy,medallion/2,1,'#311b18',unit*5);
    arc(x,cy,medallion/2,time,time<.22?'#ff523c':color,unit*3);
    if(aimed && !g.lock){
      const lift=5*unit*Math.sin(clock*.24);
      image(art.flare,x,cy-medallion*.66+lift,size*.37);
    }
    text(g.hp,x,y-size*.31,Math.max(16*unit,size*.28),ivory);
    badge(x,y+9*unit,labelWidth,19*unit,aimed?'#026793fa':'#102440f7');
    text(name,x,y+9*unit,13*unit,aimed?ivory:color,false,labelWidth-6);
  }
  function gift(g,s,names){
    if(g.taken) return;
    const x=X(g.x),d=g.d,y=Y(d);
    if(weaponBarrel(g)){
      const i=perks.indexOf(g.kind);
      armory(g,i,x,y,weaponAim(g,s.x),names[i]);
      return;
    }
    const height=Math.min(soldier*2.04,range*.254)*(1-d*.13);
    const r=height*.48;
    if(barrel(g)){
      image(art.embers,x,y-height*.24,height*.98);
      image(art.siege[3],x,y-height*.36,height*.79);
      const badge=height*.4;
      image(art.shadow,x,y-height*.71,badge*1.5);
      perk(g.kind,x,y-height*.71,badge);
      text(g.hp,x,y-height*.29,Math.max(unit*13,height*.25));
    }else{
      const red=g.kind==='loss';
      image(red ? art.curse : art.portal,x,y-2,r*2.72,r*.97);
      c.fillStyle='#04182dea';c.fillRect(x-r,y+4,2*r,6*unit);
      c.fillStyle=red ? '#ff5c32' : '#42dffc';
      c.fillRect(x-r+1,y+5,(2*r-2)*g.hold/holdTime,6*unit-2);
      image(art.siege[red ? 5 : 4],x,y-height*.5,height);
      if(g.kind==='charge'){
        image(art.embers,x,y-height*.94,r);
        image(art.flare,x,y-height*.95,r*(.6+.2*Math.sin(clock*.18)));
      }
      if(!red && s.archers===maxArchers) twin(x,y-height*.45,height*.43);
      else{
        const label=g.kind==='multiply' ? '×2' : (red ? '−' : '+')+Math.abs(g.value);
        text(label,x,y-height*.45,Math.max(unit*13,height*.236),red ? '#ffd5bc' : '#fff1ba');
      }
    }
  }

  function boss(s){
    const b=s.boss,d=bossDepth(s);
    const size=Math.min(span*.59,h*(landscape ? .218 : .216))*(b.stage===2 ? 1.08 : 1);
    const x=X(b.x),y=Math.max(Y(d),size+(landscape ? 59 : 96)*unit);
    const power=warningProgress(s);
    image(art.shadow,x,y,size*1.2,size*.46);
    if(b.stage===2) image(art.embers,x,y-size*.44,size*1.6);
    image(art.siege[2],x,y-size*.49+Math.sin(clock*.11)*unit*2,size);
    if(guarded(s)){
      image(art.ward,x,y-size*.49,size*1.36);
      image(art.siege[6],x,y-size*.33,size*.53);
    }
    if(power){
      image(art.embers,x-size*.32,y-size*.26,size*power);
      image(art.flare,x-size*.32,y-size*.26,size*power*.7);
    }
    const bar=Math.min(span*.54,170*unit);
    const cx=w/2+12,cy=landscape ? 55 : 81*unit;
    c.fillStyle=ink;c.fillRect(cx-bar/2-2,cy-8*unit,bar+4,16*unit);
    c.fillStyle=guarded(s) ? '#157ed2' : b.stage===2 ? '#de5618' : '#981e1b';
    c.fillRect(cx-bar/2,cy-6*unit,bar*b.hp/b.max,12*unit);
    text((b.stage===2 ? 'II' : 'I')+'   '+b.hp+' / '+b.max,cx,cy,13*unit);
  }
  // The entire front rank can obscure the target on the ground. Keep the
  // boundary above the archers and the blue shield, at the actual hit radius.
  function danger(s){
    const b=s.boss,x=X(b.mark),y=near+soldier*.43;
    const rx=b.radius*span,ry=Math.min(rx*.74,soldier*1.05);
    const progress=warningProgress(s),late=b.attack<=dodgeTime;
    const rim=late ? '#ffdb55' : '#ff4731';
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    c.fillStyle=late ? '#ff4b183d' : '#ca160c30';c.fill();
    c.lineWidth=5*unit;c.strokeStyle='#5b110cec';c.stroke();
    c.lineWidth=2.6*unit;c.strokeStyle=rim;c.stroke();
    if(progress){
      c.beginPath();c.ellipse(x,y,rx,ry,0,-Math.PI/2,Math.PI*(progress*2-.5));
      c.lineWidth=1.3*unit;c.strokeStyle='#fff9b6';c.stroke();
    }
    if(!threatened(s,s.x)) return;
    const d=unit*(late ? 8 : 6);
    for(const sign of [-1,1]){
      if(b.mark+sign*b.radius<.025 || b.mark+sign*b.radius>.975) continue;
      const cx=x+sign*(rx+d);
      c.beginPath();c.moveTo(cx,y-d);c.lineTo(cx+sign*d,y);c.lineTo(cx,y+d);
      c.lineWidth=6*unit;c.strokeStyle='#671309';c.stroke();
      c.lineWidth=3.2*unit;c.strokeStyle=late ? ivory : rim;c.stroke();
    }
  }
  function formation(s,effects,ending){
    const count=s.archers;
    if(!count) return;
    const {cols,gap,center:anchor,half}=formationLayout(s);
    const ranks=Math.ceil(count/cols),size=soldier*(1.07-.11*count/48);
    const spacing=span*gap;
    const rowHeight=Math.min(size*.49,(h-61*unit-near)/Math.max(1,ranks-1));
    const margin=half*span;
    const center=X(anchor);
    const gain=effects.find(e=>e.kind==='join');
    const phase=s.cooldown/interval(s);
    const y=near;
    if(s.shield) image(art.ward,center,y+rowHeight*(ranks-1)/2,(margin+size*.8)*2.5,size*(ranks*.65+1));
    for(let i=0;i<count;i++){
      const row=Math.floor(i/cols);
      const slot=i%cols;
      const n=Math.min(cols,count-row*cols);
      const dx=(slot-(n-1)/2)*spacing;
      const join=gain && i>=count-gain.value ? (1-gain.age/gain.life)**2 : 0;
      const cadence=clock*.17+row*.8+i*1.78;
      const px=center+dx*(1-join)+Math.sin(cadence)*unit*.68;
      const py=y+row*rowHeight-size*.46+Math.abs(dx)*.067+Math.sin(cadence)*unit*1.25;
      if(py<-size) continue;
      const pose=!s.moves ? (i%4===0 ? 2 : 3) : phase>.76 ? 3 : phase>.58 ? 0 : phase>.32 ? 1 : 2;
      image(art.actors[pose],px,py,size*(1-join*.47));
      if(s.fire) image(art.embers,px-size*.25,py-size*.2,size*.26);
    }
  }
  function arrows(s){
    const length=Math.min(range*.14,68*unit);
    for(const a of s.arrows){
      if(a.delay>0) continue;
      // Draw from the same tip position and velocity used for collisions.
      const x=X(a.x),y=Y(a.d)-soldier*.48;
      if(y+length<0) continue;
      c.save();c.translate(x,y);c.rotate(Math.atan2(a.dx*span,a.dd*range));
      const sprite=a.fire ? art.torch : a.pierce ? art.lance : a.power>1 ? art.heavy : art.arrow;
      image(sprite,0,length*.47,length*(.15+.012*s.weapon.power),length);
      c.restore();
      if(a.fire) image(art.embers,x,y,length*.18);
    }
  }
  function debris(effects,ending){
    for(const e of effects){
      const age=e.age+ending*50,t=age/e.life;
      if(t>=1) continue;
      const x=X(e.x),y=Y(e.d ?? 0);
      if(e.d!=null && (e.rank || e.kind==='fire' || e.kind==='shield' || e.kind==='double') &&
        !reduced.matches && age<28){
        const p=age/28;
        c.globalAlpha=1-p*p;
        for(let i=0;i<8;i++){
          const side=i%2 ? -1 : 1,force=1.2+.9*Math.sin(i*7);
          // Split staves tumble outwards, then drop under gravity.
          c.save();
          c.translate(x+side*soldier*(.14+force*p),y+soldier*(3*p*p-(1.2+i*.19)*p-.48));
          c.rotate(side*(.42*i+p*8));
          image(art.stave,0,0,soldier*.12,soldier*(.29+.018*i));
          c.restore();
        }
        c.globalAlpha=1;
      }
      if(e.kind==='fall'){
        c.globalAlpha=1-t;
        c.save();
        c.translate(x,y+soldier*(t-.3));
        c.rotate(t*(x<w/2 ? -1.4 : 1.4));
        image(e.unit ? art.siege[e.unit-1] : art.actors[7],0,0,soldier*(.87-.4*t));
        c.restore();
        image(e.fire ? art.embers : art.flare,x,y-soldier*.45,soldier*(e.fire ? .94 : .42));
        if(e.fire && t<.66){
          const dx=Math.sin(e.x*80)*soldier*t;
          image(art.flare,x+dx,y-soldier*(.5+t),soldier*(.52-.5*t));
        }
        c.globalAlpha=1;
      }
    }
  }
  function effectsLayer(effects,ending){
    for(const e of effects){
      const t=(e.age+ending*50)/e.life;
      if(t>=1 || e.kind==='fall' || e.kind==='arrival') continue;
      const x=X(e.x),y=Y(e.d ?? 0)-soldier*.5;
      c.globalAlpha=1-t;
      if(e.kind==='spark') image(art.flare,x,y,soldier*.78);
      else if(e.kind==='summon' || e.kind==='dodge'){
        const summon=e.kind==='summon';
        const scale=soldier*(1.4+2.4*t);
        image(summon?art.sigil:art.ward,x,y+soldier*.45,scale*1.45,scale*.64);
        if(!reduced.matches) for(let i=-2;i<=2;i++){
          image(summon?art.violet:art.azure,x+i*soldier*.48,y+soldier*(.4-t),soldier*.72,soldier*(1+t));
        }
      }else if(e.kind==='miss'){
        image(art.shadow,x,y,soldier*1.6,soldier*.32);
      }else if(e.rank){
        // The crest travels to the matching slot, so an upgrade is legible even mid-volley.
        const index=perks.indexOf(e.kind),step=Math.min(w*.13,46*unit);
        const dest=w/2+(landscape?0:12*unit)+step*(index*1.17-.65);
        const p=reduced.matches ? 1 : Math.min(1,t*1.28);
        const px=x+(dest-x)*p,py=y+(h-32*unit-y)*p-90*unit*4*p*(1-p);
        if(!reduced.matches) for(let i=0;i<9;i++){
          const dx=Math.cos(i*2.4),dy=Math.sin(i*2.4),r=soldier*t*(1.45+.14*i);
          image(art.flare,x+dx*r,y+dy*r+soldier*t*(t-.8),soldier*(.58-.3*t));
        }
        c.globalAlpha=Math.min(1,(1-t)*4);
        const size=unit*(42-13*p);
        image(index===1?art.azure:art.embers,px,py,size*2.4);
        image(art.gear[index],px,py,size);
        arc(px,py,size*.5,1,accents[index],unit*2);
      }else if(e.kind==='slash'){
        c.strokeStyle='#ed3428';c.lineWidth=unit*5;
        c.beginPath();c.moveTo(x-soldier*.4,y-soldier*.35);
        c.quadraticCurveTo(x+soldier*.5,y,x+soldier*.45,y+soldier*.94);c.stroke();
        c.strokeStyle='#ffe987';c.lineWidth=unit*2;c.stroke();
        image(art.flare,x,y+soldier*.7,soldier*.86);
      }else if(e.kind==='strike'){
        const radius=e.radius*span;
        for(let i=-4;i<=4;i++){
          const sx=x+i*radius*.22;
          image(art.fire,sx,y+soldier*(.8-t*.66),radius*.52,radius*.94);
        }
      }else{
        const blast=e.kind==='burst' || e.kind==='rage';
        const n=blast ? 18 : 6;
        const size=blast ? soldier*2 : soldier;
        for(let i=0;i<n;i++){
          const r=size*t*(1+.26*Math.sin(i*13));
          const px=x+r*Math.cos(i*2.4),py=y+r*Math.sin(i*2.4)-size*t*.5;
          image(blast ? art.fire : art.flare,px,py,blast ? size : size*.52);
        }
        if(e.value) text(e.value>0 ? '+'+e.value : e.value,x,y-(24+50*t)*unit,28*unit,
          e.value>0 ? gold : '#ff9371');
        if(['fire','double','shield'].includes(e.kind)) perk(e.kind,x,y-(20+38*t)*unit,41*unit);
      }
      c.globalAlpha=1;
    }
  }
  function badge(x,y,width,height,color){
    const l=x-width/2,r=x+width/2,t=y-height/2,b=y+height/2,k=unit*6;
    c.beginPath();c.moveTo(l+k,t);c.lineTo(r-k,t);c.lineTo(r,t+k);c.lineTo(r,b-k);
    c.lineTo(r-k,b);c.lineTo(l+k,b);c.lineTo(l,b-k);c.lineTo(l,t+k);c.closePath();
    c.fillStyle=color;c.fill();c.strokeStyle='#ffda87';c.lineWidth=1.3*unit;c.stroke();
  }
  function hud(s,guide,message,bonus){
    if(guide!=null){
      const x=X(guide),y=near-74*unit;
      c.save();c.translate(x,y);c.scale(unit,unit);
      c.strokeStyle=ink;c.lineWidth=3;c.fillStyle=gold;
      const path=new Path2D('M0 -20L17 0L6 -4V19H-6V-4L-17 0Z');
      c.stroke(path);c.fill(path);c.restore();
    }
    const y=h-32*unit;
    if(bonus){
      const cx=w/2+10,cy=29;
      const width=Math.min(w-202,(bonus.length*8.6+40)*unit);
      const split=bonus.indexOf(' · ');
      const two=split>0 && width<bonus.length*8*unit;
      const size=Math.min(two ? 13 : 16*unit,18);
      badge(cx,cy,width,two ? 40 : 32,s.melee ? '#a42a1bec' : '#0b3962ec');
      if(two){
        text(bonus.slice(0,split),cx,cy-8,size,ivory,true,width-12);
        text(bonus.slice(split+3),cx,cy+8,size,gold,true,width-12);
      }else text(bonus,cx,cy,size,ivory,true,width-12);
    }
    const center=w/2+(landscape ? 0 : 12*unit);
    if(message){
      const cy=y-(s.moves && !landscape ? 38*unit : 0);
      const alert=guide==null && fighting(s) && threatened(s,s.x);
      const width=Math.min(w-96*unit,284*unit);
      badge(w/2,cy,width,31*unit,alert ? '#971f13f5' : '#0b3962ef');
      text(message,w/2,cy,Math.min(w*.036,15*unit),ivory,true,width-12*unit);
    }
    if(s.moves && !(landscape && message)){
      const step=Math.min(w*.13,46*unit);
      badge(center,y,step*5.06,39*unit,'#062d57f2');
      const start=center-step*2.16;
      image(art.gear[3],start,y,29*unit);
      text(s.archers,start+step*.7,y,17*unit,gold);
      for(let i=0;i<perks.length;i++){
        const x=center+step*(i*1.17-.65);
        image(art.gear[i],x,y,29*unit);
        text(s.weapon[perks[i]],x+step*.5,y,16*unit);
      }
    }
    let index=0;
    for(const kind of ['fire','double','shield']){
      if(!s[kind]) continue;
      const x=w-24*unit,py=h-unit*(76+44*index++);
      badge(x,py,39*unit,39*unit,'#083353e8');
      perk(kind,x,py,unit*32);
      if(kind!=='shield') text(Math.ceil(s[kind]/60),x+10*unit,py+10*unit,15*unit);
    }
  }
  function draw(s,effects,guide,message,ending,bonus,names){
    if(!c || !w || !h || !art.ready) return;
    clock=reduced.matches ? 0 : s.tick;
    ground(s);
    debris(effects,ending);
    if(fighting(s)) boss(s);
    crowd(s.units);
    formation(s,effects,ending);
    arrows(s);
    for(const g of s.gifts) gift(g,s,names);
    if(fighting(s) && s.boss.attack>0) danger(s);
    hud(s,guide,message,bonus);
    effectsLayer(effects,ending);
  }
  return {resize,draw,aim};
}
