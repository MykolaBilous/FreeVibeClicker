import {fit} from '../../shared/canvas-session.js';
import {language} from '../../shared/locale.js';
import {createArt} from './art.js';
import {aimRadius,bossDepth,castTime,clamp,fighting,interval,lane,
  perks,ranks as formationLayout,warningProgress} from './model.js';

const ivory='#fff3cf',gold='#ffdc83',ink='#141c2df7',bronze='#733c13';
const accents=['#ffcf52','#72ecff','#ff8563'];
const TAU=Math.PI*2;
const gearKinds=['bow',...perks];
const rewards=['fire','shield','double','horn','join','recruit'];
const prize=e=>e.rank || rewards.includes(e.kind);
const square=n=>n*n;
export function painter(canvas,reduced,refresh){
  const art=createArt(()=>{backdrop();refresh();});
  let c,w,h,left,span,near,range,unit,soldier,clock,aimBlue,aimFire,aimEdge,landscape,fieldHeight,fieldOffset;
  let rail,sideWidth;
  const field=document.createElement('canvas');
  const prices=new WeakMap();
  const X=x=>left+span*x;
  const Y=d=>near-range*d;
  const aim=x=>(x-left)/span;
  function backdrop(){
    if(!w || !h || !art.ready) return;
    field.width=canvas.width;field.height=canvas.height;
    const g=field.getContext('2d');
    g.scale(field.width/w,field.height/h);
    g.drawImage(art.bridge,0,fieldOffset,w,fieldHeight);
    const shade=g.createLinearGradient(0,0,0,h);
    shade.addColorStop(0,'#01234780');shade.addColorStop(.2,'#21101b00');
    shade.addColorStop(.72,'#170a0500');shade.addColorStop(1,'#01234784');
    g.fillStyle=shade;g.fillRect(0,0,w,h);
    for(const sign of [-1,1]){
      const x=X(.5+sign*.275);
      const dim=g.createLinearGradient(x,0,x+sign*sideWidth,0);
      dim.addColorStop(0,'#3d140657');dim.addColorStop(.17,'#723d1a23');
      dim.addColorStop(1,'#753c0c33');
      g.fillStyle=dim;g.fillRect(x,0,sign*sideWidth,near);
      const r=rail/2,step=rail*3.75;
      for(let y=near;y>0;y-=step) g.drawImage(art.border,x-r,y-step,rail,step+.35);
      g.fillStyle=bronze;g.strokeStyle=gold;g.lineWidth=1.25*unit;
      g.beginPath();g.moveTo(x,near+rail);g.lineTo(x-rail,near);
      g.lineTo(x,near-rail);g.lineTo(x+rail,near);g.closePath();g.fill();g.stroke();
    }
  }
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight;
    if(!w || !h) return;
    c=fit(canvas,w,h).ctx;
    c.textAlign='center';c.textBaseline='middle';
    c.lineJoin=c.lineCap='round';
    landscape=w>h;
    span=w*.696;
    left=(w-span)/2;
    near=h*(landscape ? .68 : .704);
    unit=clamp(Math.min(w/360,h/452),.84,1.8);
    range=near-Math.min(64*unit,h*.13);
    soldier=Math.min(span*.166,h*(landscape ? .122 : .086));
    sideWidth=span*.225;
    rail=clamp(sideWidth*.12,5.5*unit,9*unit);
    aimBlue=c.createLinearGradient(0,Y(1),0,near);
    aimBlue.addColorStop(0,'#0878de00');aimBlue.addColorStop(1,'#0075e03e');
    aimFire=c.createLinearGradient(0,Y(1),0,near);
    aimFire.addColorStop(0,'#ff540000');aimFire.addColorStop(1,'#ff540057');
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
    if(!s.archers) return;
    const side=lane(s.x),far=Y(1),y=near-soldier*.47;
    if(side){
      const x=X(.5+.275*side);
      const width=sideWidth*side;
      c.fillStyle='#0575b345';c.fillRect(x,0,width,near);
      c.fillStyle=aimBlue;c.fillRect(x,0,width,near);
      c.fillStyle='#fff1a1';c.fillRect(x-1.2*unit,0,unit*2.4,near);
      c.fillStyle='#71e9ff';c.fillRect(x+side*rail*.55,0,side*unit*2,near);
      // Brass arrowheads travel up the selected supply track.
      const middle=x+width/2;
      for(let j=0;j<5;j++){
        const pos=(clock/120+j/5)%1;
        const cy=y-range*pos;
        c.globalAlpha=.6*Math.sin(Math.PI*pos);
        c.strokeStyle='#204874';c.lineWidth=unit*5;
        c.beginPath();c.moveTo(middle-unit*7,cy+unit*4);c.lineTo(middle,cy-unit*2);
        c.lineTo(middle+unit*7,cy+unit*4);c.stroke();
        c.lineWidth=unit*2.5;c.strokeStyle='#fff3a5';c.stroke();
      }
      c.globalAlpha=1;
    }else{
      c.beginPath();
      c.moveTo(X(Math.max(.225,s.x-aimRadius(0))),y);
      c.lineTo(X(Math.max(.225,s.x-aimRadius(1))),far);
      c.lineTo(X(Math.min(.775,s.x+aimRadius(1))),far);
      c.lineTo(X(Math.min(.775,s.x+aimRadius(0))),y);
      c.fillStyle=s.fire ? aimFire : aimBlue;c.fill();
      c.strokeStyle=aimEdge;c.lineWidth=1.4*unit;c.stroke();
    }
    const x=X(s.x);
    c.fillStyle='#ffe476';c.strokeStyle='#723807';c.lineWidth=1.5;
    c.beginPath();c.moveTo(x,y-soldier*.65);
    c.lineTo(x+unit*7,y-soldier*.65+unit*8);c.lineTo(x-unit*7,y-soldier*.65+unit*8);
    c.closePath();c.fill();c.stroke();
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
      const size=Math.min(soldier,span*.125)*(1-u.d*.18);
      const x=X(u.x),y=Y(u.d);
      if(u.cast>0){
        const progress=1-u.cast/castTime;
          image(art.violet,x,y-size*.5,size*(1.3+progress));
      }
      if(u.wind){
        image(art.embers,x,y,size*1.1,size*.44);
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
  function icon(kind,x,y,r){
    if(kind==='double') twin(x,y,r);
    else if(kind==='horn') image(art.horn,x,y,r);
    else if(kind==='fire' || kind==='shield') image(art.siege[kind==='fire' ? 7 : 6],x,y,r);
    else if(kind==='recruit' || kind==='join') c.drawImage(art.actors[1],27,16,65,75,x-r*.41,y-r*.44,r*.82,r*.9);
    else image(art.gear[kind==='bow' ? 3 : perks.indexOf(kind)],x,y,r);
  }
  function medal(kind,x,y,r,accent=gold){
    c.beginPath();c.arc(x,y,r*.5,0,TAU);
    c.fillStyle=ink;c.fill();
    icon(kind,x,y,r*.96);
    c.lineWidth=unit*1.5;c.strokeStyle=accent;c.stroke();
  }
  function gift(g,s,names){
    if(g.taken || g.d>1.04) return;
    const side=lane(g.x),aimed=side===lane(s.x);
    // Plates may extend over the parapet, never into the central fight.
    const size=Math.min(sideWidth*1.08,74*unit,h*.176);
    const x=X(g.x),width=Math.min(88*unit,sideWidth+20*unit);
    const labelX=X(.5+.275*side)+side*(rail*.62+width*.5);
    const highest=landscape ? 59 : side<0 ? 81 : 63;
    const y=clamp(Y(g.d)-soldier*.42,highest+size*.58,near-soldier*.75);
    const kind=g.kind,index=perks.indexOf(kind);
    const color=index<0 ? gold : accents[index];
    const time=g.ttl/g.life,urgent=time<.22;
    const info=prices.get(g);
    if(!info || info.hp!==g.hp){
      prices.set(g,{hp:g.hp,at:info ? s.tick : -100});
    }
    const hit=reduced.matches ? 0 : Math.max(0,1-(s.tick-prices.get(g).at)/9);
    const bounce=reduced.matches ? 0 : Math.sin(clock*.21+side*2)*.8*unit;
    const band=aimed ? '#015680fa' : ink;
    image(art.shadow,x,y+size*.36,size*1.16,size*.32);
    if(aimed || hit) image(aimed ? art.azure : art.embers,x,y,size*(1.45+hit*.16));
    image(art.siege[3],x,y+bounce,size*(1-.05*hit));
    if(hit) image(art.flare,x+side*size*.27,y-size*.04,size*.53*hit);
    // The large white number is the outstanding hit count. The reward
    // stays on its own crest while the small lower bar shows remaining time.
    const cy=y-size*.5,diameter=Math.min(size*.52,33*unit);
    const recruit=kind==='recruit';
    const crestX=recruit ? x+side*size*.415 : x;
    if(recruit){
      badge(x+side*size*.09,cy,size*.985,22*unit,band);
      text('+'+g.value,x-side*size*.084,cy,16*unit,gold,true,size*.55);
    }
    medal(kind,crestX,cy,diameter,aimed ? '#97f7ff' : color);
    text(g.hp,x,y+size*.048,Math.max(18*unit,size*.34)*(1+.14*hit),hit ? '#ffec86' : '#fff',true,size*.62);
    const title=y+size*.45,plate=31*unit;
    badge(labelX,title+plate*.22,width,plate,band);
    text(names[kind],labelX,title,13*unit,aimed ? ivory : color,false,width-6*unit);
    const seconds=(Math.ceil(g.ttl/6)/10).toFixed(1);
    const duration=language==='uk' ? seconds.replace('.',',')+' с' : seconds+' s';
    const barWidth=width-45*unit;
    const tx=labelX-width*.5+6*unit,ty=title+13.6*unit;
    c.fillStyle='#03091a';c.fillRect(tx-1,ty-3*unit,barWidth+2,6*unit);
    c.fillStyle=urgent ? '#ff6342' : aimed ? '#6ff8ff' : '#ffbf51';
    c.fillRect(tx,ty-2*unit,barWidth*time,4*unit);
    c.fillStyle=urgent ? '#ffad8e' : ivory;
    c.font='bold '+Math.max(11.5,13*unit)+'px Arial,sans-serif';
    c.fillText(duration,tx+barWidth+18*unit,ty,31*unit);
  }
  // The soles are anchored to the road on the supporting half-step.
  // Steps, dust and weight transfer follow travelled distance, including
  // the faster second stage. An attack plants both feet before the swing.
  function boss(s,effects){
    const b=s.boss,d=bossDepth(s),parts=art.warlord;
    const walk=clamp((1.03-d)/(1.03-.098),0,1);
    const stride=walk*14;
    const sway=reduced.matches ? 0 : Math.sin(stride*Math.PI);
    const size=Math.min(span*.493,h*.316)*(.54+.46*walk);
    const x=X(b.x),y=Y(d);
    const strike=effects.find(e=>e.kind==='strike');
    const recoil=strike ? Math.max(0,1-strike.age/18) : 0;
    const wind=clamp(warningProgress(s),0,1);
    const load=Math.sin(Math.min(1,wind/.63)*Math.PI*.5);
    const release=square(clamp((wind-.75)*4,0,1));
    const raise=load*(1-release);
    const chop=release+recoil;
    const breath=reduced.matches ? 0 : Math.sin(b.age*.11);
    const weight=Math.abs(sway)*6+breath*1.2;
    const lean=raise*-.09+chop*.115;
    image(art.shadow,x,y,size*1.09,size*.36);
    if(b.attack>0){
      // The blade, shoulder and sparks warn of a close physical cut.
      image(art.embers,x-size*.25,y-size*.68,size*(.35+.61*wind));
    }
    c.save();
    c.translate(x,y);c.scale(size/256,size/256);
    for(const side of [-1,1]){
      const cycle=(stride*.5+(side>0 ? .5 : 0))%1;
      const lift=cycle>.5 ? Math.sin((cycle-.5)*TAU) : 0;
      const step=Math.min(30,range*.932/14*128/size);
      const travel=cycle<.5 ? 1-cycle*4 : -Math.cos((cycle-.5)*TAU);
      const walking=reduced.matches ? 0 : Math.min(1,(14-stride)*1.5);
      const h=(step*travel-21*lift)*walking;
      const foot=side*(49+sway*2);
      if(cycle<.3 && walking){
        const age=cycle/.3;
        c.globalAlpha=(1-age)*.79;
        for(let i=0;i<3;i++){
          image(art.dust,foot+(i-1)*(20+31*age),h+10-27*age,36+45*age,21+31*age);
        }
        c.globalAlpha=1;
      }
      image(art.shadow,foot,h+3,62,20);
      // A moving greave needs an articulated joint under the skirt, even
      // at full stride when the boot is planted well below the torso.
      c.beginPath();
      c.moveTo(side*30+4*sway,-91-weight);
      c.lineTo(side*43,h-61);
      c.lineWidth=28;c.strokeStyle='#281e1b';c.stroke();
      c.lineWidth=21;c.strokeStyle='#59453a';c.stroke();
      c.lineWidth=5;c.strokeStyle='#997039';c.stroke();
      c.save();c.translate(side*1.5,h);c.scale(side,1);
      c.rotate(lift*.10);
      c.drawImage(parts.leg,-128,-242);
      c.restore();
    }
    c.translate(4*sway+chop*10,-89-weight-raise*6+chop*26);
    c.rotate(lean+sway*.024);
    c.translate(-128,-153);
    // Brace the free hand, then rotate shoulder and cleaver separately.
    c.save();c.translate(211,111);
    c.rotate(-sway*.15+.36*raise-.21*chop);
    c.drawImage(parts.fist,-211,-111);c.restore();
    c.save();c.translate(49,96+chop*12);
    c.rotate(.13*sway+.87*raise-.64*chop);
    c.drawImage(parts.arm,-49,-96);
    c.translate(-12,51);
    c.rotate(1.86*raise+.40*chop);
    c.drawImage(parts.blade,-37,-147);
    if(raise>.55) image(art.flare,26,89,38*raise);
    c.restore();
    c.drawImage(parts.torso,0,0);
    c.restore();
    if(wind>.76 && !reduced.matches){
      c.globalAlpha=.5;
      c.strokeStyle='#fff2b8';c.lineWidth=4*unit;
      c.beginPath();c.moveTo(x-size*.54,y-size*.81);
      c.quadraticCurveTo(x-size*.7,y,x+size*(chop*.5-.22),y+size*.12);c.stroke();
      c.globalAlpha=1;
    }
  }
  function health(s,bonus){
    const b=s.boss;
    const width=landscape ? Math.min(w*.265,178*unit) : Math.min(span*.6,190*unit,w-202);
    const cx=landscape ? w*.845 : w/2+10,cy=landscape ? Math.max(91,h*.27) : bonus ? 60 : 28;
    badge(cx,cy,width,19*unit,ink);
    c.fillStyle=b.stage===2 ? '#d74610' : '#ac2518';
    c.fillRect(cx-width*.5+4,cy-6*unit,(width-8)*b.hp/b.max,12*unit);
    text((b.stage===2 ? 'II' : 'I')+'   '+b.hp+' / '+b.max,cx,cy,13*unit,ivory,true,width-10);
  }
  function formation(s,effects){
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
    if(s.shield) image(art.azure,center,y+rowHeight*(ranks-1)/2,(margin+size*.8)*2.5,size*(ranks*.65+1));
    const launcher=art.artillery[s.armament];
    if(launcher){
      const crew=s.armament==='power' ? 3 : s.armament==='pierce' ? 2 : 1;
      const width=Math.min(size*.91,spacing*crew*.9);
      const kick=reduced.matches ? 0 : Math.max(0,phase-.74)*width*.55;
      for(let i=0;i<cols;i+=crew){
        const px=center+(i+(Math.min(crew,cols-i)-cols)*.5)*spacing;
        image(launcher,px,y-size*.85+kick,width,width*(s.armament==='pierce' ? 1.32 : 1));
      }
    }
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
    const length=Math.min(range*.155,70*unit);
    for(const a of s.arrows){
      if(a.delay>0) continue;
      const x=X(a.x),y=Y(a.d)-soldier*.48;
      if(y+length<0) continue;
      const heavy=a.armament==='power',repeater=a.armament==='speed',spear=a.armament==='pierce';
      const sprite=heavy ? art.heavy : repeater ? art.bolt : spear ? art.lance : a.fire ? art.torch : art.arrow;
      const scale=a.side ? .78 : heavy ? .86 : repeater ? .67 : spear ? 1.18 : 1;
      c.save();c.translate(x,y);c.rotate(Math.atan2(a.dx*span,a.dd*range));
      image(sprite,0,length*.47*scale,length*(a.side ? .20 : heavy ? .37 : spear ? .24 : .18),length*scale);
      c.restore();
      if(a.fire || heavy) image(art.embers,x,y,length*(heavy && !a.side ? .33 : .2));
    }
  }
  function debris(effects,ending){
    for(const e of effects){
      const age=e.age+ending*50,t=age/e.life;
      if(t>=1) continue;
      const x=X(e.x),y=Y(e.d ?? 0);
      if(e.d!=null && prize(e) &&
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
  function award(e,x,y,t){
    const kind=e.kind;
    if(!reduced.matches){
      image(art.embers,x,y,soldier*2.4*(1-t));
      for(let i=0;i<10;i++){
        const r=soldier*t*(1.1+.16*i);
        const px=x+Math.cos(2.4*i)*r,py=y+Math.sin(2.4*i)*r+soldier*t*(t-.8);
        image(art.flare,px,py,soldier*(.69-.48*t));
      }
    }
    const p=reduced.matches ? 1 : Math.min(1,t*1.27);
    const dest=e.rank ? slot(e.kind) : e.value ? slot('bow') : w-25*unit;
    const px=x+(dest-x)*p,py=y+(h-32*unit-y)*p-70*unit*4*p*(1-p);
    c.globalAlpha=Math.min(1,(1-t)*4);
    const size=unit*(46-17*p);
    image(art.embers,px,py,size*2.4);
    medal(kind,px,py,size);
    if(e.value) text('+'+e.value,px,py-size*.77,20*unit,gold);
    if(kind==='horn' && !reduced.matches){
      c.strokeStyle='#ffecab';c.lineWidth=2*unit;
      for(let j=0;j<3;j++){
        const u=t-j*.1;
        if(u<=0) continue;
        c.globalAlpha=(1-t)*.8;
        c.beginPath();c.moveTo(X(.25),Y(u));c.quadraticCurveTo(X(.5),Y(u+.22),X(.75),Y(u));c.stroke();
      }
    }
  }
  function effectsLayer(effects,ending){
    for(const e of effects){
      const t=(e.age+ending*50)/e.life;
      if(t>=1 || e.kind==='fall' || e.kind==='arrival') continue;
      const x=X(e.x),y=Y(e.d ?? 0)-soldier*.5;
      c.globalAlpha=1-t;
      if(e.kind==='spark') image(art.flare,x,y,soldier*.65);
      else if(e.kind==='summon'){
        for(let i=-1;i<=1;i++) image(art.violet,x+i*soldier*.48,y+soldier*(.4-t),soldier*.8,soldier*(1+t));
      }else if(e.kind==='miss'){
        image(art.dust,x,y,soldier*1.3,soldier*.62);
      }else if(prize(e)) award(e,x,y,t);
      else if(e.kind==='slash' || e.kind==='strike'){
        const hit=e.kind==='strike',size=soldier*(hit ? 2.8 : 1),cy=y+(hit ? soldier*1.25 : 0);
        if(hit) image(art.dust,x,cy,size*(1+t),size*(.5+t));
        if(t<.56){
          c.strokeStyle=hit ? '#b73814' : '#ed3428';c.lineWidth=unit*(hit ? 9 : 5);
          c.beginPath();c.moveTo(x-size*.42,cy-size*.32);
          c.quadraticCurveTo(x-size*.31,cy+size*.25,x+size*.4,cy+size*.28);c.stroke();
          c.strokeStyle='#fff0a7';c.lineWidth=unit*(hit ? 4 : 2);c.stroke();
          image(art.flare,x,cy,size*.85);
        }
      }else if(e.kind==='block'){
        image(art.siege[6],x,y-soldier*t,soldier*1.5);
      }else if(e.value){
        text(e.value,x,y-(20+48*t)*unit,24*unit,'#ff9371');
      }else{
        const blast=e.kind==='blast',scale=blast ? soldier*(1.2+(e.radius-.1)*6) : soldier*2;
        if(e.kind==='burst'){
          c.save();c.translate(x,y-scale*(.6-t));c.rotate(t*1.52);
          image(art.siege[2],0,0,scale*1.45);c.restore();
        }
        image(blast ? art.embers : art.dust,x,y,scale*(1.6+t));
        if(!reduced.matches) for(let i=0;i<(blast ? 5 : 12);i++){
          const r=scale*t*(1+.26*Math.sin(i*13));
          const px=x+r*Math.cos(i*2.4),py=y+r*Math.sin(i*2.4)-scale*t*.5;
          image(blast && i%2 ? art.fire : art.flare,px,py,scale*.5);
        }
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
  const step=()=>Math.min(w*.13,46*unit);
  const center=()=>w/2+(landscape ? 0 : 12*unit);
  const slot=kind=>center()+step()*(gearKinds.indexOf(kind)*1.2-2.08);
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
      const aside=fighting(s)&&landscape;
      const cx=aside ? w*.154 : w/2+10,cy=aside ? Math.max(110,h*.27) : 29;
      const width=Math.min(aside ? w*.27 : w-202,(bonus.length*8.6+40)*unit);
      const split=bonus.indexOf(' · ');
      const two=split>0 && width<bonus.length*8*unit;
      const size=Math.min(two ? 13 : 16*unit,18);
      badge(cx,cy,width,two ? 40 : 32,s.melee ? '#a42a1bec' : '#0b3962ec');
      if(two){
        text(bonus.slice(0,split),cx,cy-8,size,ivory,true,width-12);
        text(bonus.slice(split+3),cx,cy+8,size,gold,true,width-12);
      }else text(bonus,cx,cy,size,ivory,true,width-12);
    }
    if(message){
      const cy=y-(s.moves && !landscape ? 40*unit : 0);
      const alert=guide==null && (s.melee || (fighting(s) && s.boss.attack>0));
      const width=Math.min(w-124,274*unit);
      badge(center(),cy,width,31*unit,alert ? '#971f13f5' : ink);
      text(message,center(),cy,Math.min(w*.043,16*unit),ivory,true,width-12*unit);
      if(landscape && s.moves && w>=480) medal(s.armament,center()-width*.5-23*unit,cy,33*unit);
    }
    if(s.moves && !(landscape && message)){
      const scale=step();
      badge(center(),y,scale*5,41*unit,ink);
      for(const kind of gearKinds){
        const x=slot(kind),selected=s.armament===kind;
        const count=kind==='bow' ? s.archers : s.weapon[kind];
        if(selected) image(art.embers,x,y,scale*.98);
        c.globalAlpha=count ? 1 : .59;
        medal(kind,x,y,(selected ? 32 : 27)*unit,selected ? '#ffe17c' : '#765530');
        text(count,x+scale*(kind==='bow' ? .59 : .53),y,16*unit,selected ? gold : ivory);
      }
      c.globalAlpha=1;
    }
    let index=0;
    for(const kind of ['fire','double','shield']){
      if(!s[kind]) continue;
      const x=w-24*unit,py=h-unit*(76+44*index++);
      medal(kind,x,py,37*unit);
      if(kind!=='shield') text(Math.ceil(s[kind]/60),x+10*unit,py+10*unit,15*unit);
    }
  }
  function draw(s,effects,guide,message,ending,bonus,names){
    if(!c || !w || !h || !art.ready) return;
    clock=reduced.matches ? 0 : s.tick;
    ground(s);
    debris(effects,ending);
    if(fighting(s)) boss(s,effects);
    crowd(s.units);
    formation(s,effects);
    arrows(s);
    for(const g of s.gifts) gift(g,s,names);
    effectsLayer(effects,ending);
    if(fighting(s)) health(s,bonus);
    hud(s,guide,message,bonus);
  }
  return {resize,draw,aim};
}
