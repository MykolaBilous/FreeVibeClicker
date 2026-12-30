import {fit} from '../../shared/canvas-session.js';
import {language} from '../../shared/locale.js';
import {createArt} from './art.js';
import {camera,paintBridge} from './bridge.js';
import {aimRadius,archerX,bossDepth,castTime,clamp,fighting,interval,lane,
  maxArchers,perks,ranks,rowDepth,standards,standardTicks,warningProgress} from './model.js';

const ivory='#fff3cf',gold='#ffdc83',ink='#141c2df7',bronze='#733c13';
const accents=['#ffcf52','#72ecff','#ff8563'];
const TAU=Math.PI*2;
const gearKinds=['bow',...perks];
const rewards=['fire','shield','double','horn','join','recruit'];
const prize=e=>e.rank || rewards.includes(e.kind);
const square=n=>n*n;
export function painter(canvas,reduced,refresh){
  const art=createArt(()=>{backdrop();refresh();});
  let c,w,h,span,near,range,unit,soldier,clock,aimBlue,aimFire,aimEdge,landscape;
  let projection,X,Y,scale,fires,offset=0;
  const field=document.createElement('canvas');
  const prices=new WeakMap();
  function backdrop(){
    if(!w || !h || !art.ready) return;
    field.width=Math.ceil(canvas.width*(1+2*projection.pad/w));field.height=canvas.height;
    fires=paintBridge(field,art,projection);
  }
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight;
    if(!w || !h) return;
    c=fit(canvas,w,h).ctx;
    c.textAlign='center';c.textBaseline='middle';
    c.lineJoin=c.lineCap='round';
    landscape=w>h;
    unit=clamp(Math.min(w/360,h/452),.84,1.8);
    projection=camera(w,h,unit);
    ({X,Y,scale,span,near,range}=projection);
    soldier=Math.min(span*.079,h*(landscape ? .082 : .049));
    aimBlue=c.createLinearGradient(0,Y(1),0,near);
    aimBlue.addColorStop(0,'#0878de00');aimBlue.addColorStop(1,'#0075e03e');
    aimFire=c.createLinearGradient(0,Y(1),0,near);
    aimFire.addColorStop(0,'#ff540000');aimFire.addColorStop(1,'#ff540057');
    aimEdge=c.createLinearGradient(0,Y(1),0,near);
    aimEdge.addColorStop(0,'#ffffff00');aimEdge.addColorStop(1,'#fff9d9c9');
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
    c.drawImage(field,-projection.pad,0,w+2*projection.pad,h);
    for(const {x,y,width} of fires){
      const size=width*.077,flame=.95+.15*Math.sin(clock*.28+x+y);
      image(art.embers,x,y,size*1.55*flame);
      image(art.fire,x,y-size*.15,size*.5,size*.91*flame);
    }
    if(!s.archers) return;
    const side=lane(s.x),far=Y(1),y=near-soldier*.47;
    if(side){
      const inner=.5+.275*side,outer=.5+.5*side;
      c.beginPath();
      c.moveTo(X(inner),near);
      c.lineTo(X(inner,1),far);
      c.lineTo(X(outer,1),far);
      c.lineTo(X(outer),near);
      c.fillStyle='#0575b33d';c.fill();
      c.fillStyle=aimBlue;c.fill();
      c.strokeStyle=aimEdge;c.lineWidth=unit*2;c.stroke();
      for(let j=0;j<5;j++){
        const d=(clock/120+j/5)%1;
        const middle=X(.5+.3875*side,d),cy=Y(d),r=unit*scale(d);
        c.globalAlpha=.7*Math.sin(Math.PI*d);
        c.strokeStyle='#204874';c.lineWidth=r*5;
        c.beginPath();c.moveTo(middle-r*7,cy+r*4);c.lineTo(middle,cy-r*2);
        c.lineTo(middle+r*7,cy+r*4);c.stroke();
        c.lineWidth=r*2.5;c.strokeStyle='#fff3a5';c.stroke();
      }
      c.globalAlpha=1;
    }else{
      c.beginPath();
      c.moveTo(X(Math.max(.225,s.x-aimRadius(0))),y);
      c.lineTo(X(Math.max(.225,s.x-aimRadius(1)),1),far);
      c.lineTo(X(Math.min(.775,s.x+aimRadius(1)),1),far);
      c.lineTo(X(Math.min(.775,s.x+aimRadius(0))),y);
      c.fillStyle=s.fire ? aimFire : aimBlue;c.fill();
      c.strokeStyle=aimEdge;c.lineWidth=1.4*unit;c.stroke();
    }
    const x=X(s.x);
    if(side && s.gifts.some(g=>!g.taken && standards(g) && lane(g.x)===side)) return;
    const lift=soldier*(.97+Math.max(0,5-s.archers)*.15);
    c.fillStyle='#ffe476';c.strokeStyle=bronze;c.lineWidth=1.5;
    c.beginPath();c.moveTo(x,y-lift);
    c.lineTo(x+unit*7,y-lift+unit*8);c.lineTo(x-unit*7,y-lift+unit*8);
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
      const size=soldier*(landscape ? 1.44 : 1.36)*scale(u.d);
      const x=X(u.x,u.d),y=Y(u.d);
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
  function vanguard(s){
    for(const guard of s.guards){
      if(!guard.hp) continue;
      const {x,d,hp,max,hit}=guard;
      const px=X(x,d),py=Y(d),size=Math.min(soldier*2.28,span*.19)*scale(d);
      const brace=reduced.matches ? 0 : Math.max(0,1-(s.tick-hit)/13);
      c.save();
      c.translate(px,py);
      c.scale(x<.5 ? 1 : -1,1);
      image(art.shadow,0,0,size*.99,size*.29);
      c.rotate(-.09*brace);
      image(art.guard,0,size*(-.44+.08*brace+.011*Math.sin(clock*.16+x*19)),size);
      c.restore();
      const gap=size*.134;
      c.fillStyle='#091e41';c.fillRect(px-gap*3,py+1,gap*6,5*unit);
      c.fillStyle=hp<=2 ? '#ffc348' : '#54ebff';
      for(let n=0;n<hp;n++) c.fillRect(px+gap*(n-max/2)+1,py+1+unit,gap-1,3*unit);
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
  function recruits(g,s){
    const active=lane(g.x)===lane(s.x);
    const rows=landscape ? 7 : 16;
    const progress=g.hold/standardTicks;
    const run=range-soldier*1.4;
    for(let i=Math.min(rows,g.groups.length-1);i>=0;i--){
      const phase=(i+1-progress)/(rows+1);
      const y=near-soldier*1.13-run*phase*(1.48-.48*phase);
      const perspective=projection.scaleAt(y);
      const width=Math.min(span*.193*perspective,unit*74,range*.29);
      const height=landscape ? (run/rows)*(1.44-.87*phase) : width*.56;
      const x=clamp(w/2+(g.x-.5)*span*perspective,width*.5-offset,w-width*.5-offset);
      if(!i){
        image(art.shadow,x,y+height*.46,width*1.13,height*.43);
        if(active || !s.moves) image(art.azure,x,y,width*1.4);
      }
      if(i===rows) c.globalAlpha=progress;
      if(!i && s.archers===maxArchers){
        badge(x,y,width,height,'#096cd7');
        text('×2',x,y,height*.75,gold);
      }else image(art.reinforcement,x,y,width,height);
      if(i===rows) c.globalAlpha=1;
    }
  }
  function gift(g,s,names){
    if(g.taken || g.d>1.04) return;
    if(standards(g)) return recruits(g,s);
    const side=lane(g.x),aimed=side===lane(s.x);
    // Plates may extend over the parapet, never into the central fight.
    const size=Math.min(span*.245*scale(g.d),74*unit,h*.154);
    const x=clamp(X(g.x,g.d),size*.5-offset,w-size*.5-offset);
    const width=Math.min(84*unit,w*.24);
    const labelX=clamp(X(.5+.275*side,g.d)+side*(3*unit+width*.5),width/2+2-offset,w-width/2-2-offset);
    const y=Math.max((landscape ? 50 : 72)+size*.7,Y(g.d)-soldier*.42*scale(g.d));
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
  const bossSize=d=>Math.min(span*.46,h*.36)*scale(d);
  // The soles are anchored to the road on the supporting half-step.
  // Steps, dust and weight transfer follow travelled distance, including
  // the faster second stage. An attack plants both feet before the swing.
  function boss(s,effects){
    const b=s.boss,d=bossDepth(s),parts=art.warlord;
    const walk=clamp((1.03-d)/(1.03-.098),0,1);
    const stride=walk*14;
    const sway=reduced.matches ? 0 : Math.sin(stride*Math.PI);
    const size=bossSize(d);
    const x=X(b.x,d),y=Y(d);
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
    const width=Math.min(span*.42,150*unit,w-202);
    const top=Y(b.d)-bossSize(b.d)-13*unit;
    // While the warlord enters from behind the HUD reserve a clear
    // space for his health, then let it travel just above his helmet.
    const low=top<86;
    const cx=low && !landscape ? w/2+10 : clamp(X(b.x,b.d)+offset,width*.5+4,w-width*.5-4);
    const cy=Math.max(top,bonus && !landscape ? 62 : 30);
    badge(cx,cy,width,19*unit,ink);
    c.fillStyle=b.stage===2 ? '#d74610' : '#ac2518';
    c.fillRect(cx-width*.5+4,cy-6*unit,(width-8)*b.hp/b.max,12*unit);
    text((b.stage===2 ? 'II' : 'I')+'   '+b.hp+' / '+b.max,cx,cy,13*unit,ivory,true,width-10);
  }
  function formation(s,effects){
    const count=s.archers;
    if(!count) return;
    const r=ranks(s),front=X(r.center);
    const rear=-(r.rows-1)*rowDepth;
    const size=soldier*(1+Math.max(0,5-count)*.15);
    const depth=Y(rear)-near,margin=span*r.half;
    if(s.shield) image(art.azure,front,near+(depth-size)/2,(margin+size*.8)*2.5,(depth+size)*1.8);
    const launcher=art.artillery[s.armament];
    const phase=s.cooldown/interval(s);
    if(launcher){
      const crew=s.armament==='power' ? 3 : s.armament==='pierce' ? 2 : 1;
      const width=Math.min(size,span*r.gap*crew*.91);
      const kick=reduced.matches ? 0 : Math.max(0,phase-.74)*width*.55;
      const engines=Math.max(1,Math.round((margin*2+span*r.gap)/(crew*span*r.gap)));
      for(let i=0;i<engines;i++){
        const px=front+(i-(engines-1)/2)*span*r.gap*crew;
        image(launcher,px,near-size*.95+kick,width,width*(s.armament==='pierce' ? 1.32 : 1));
      }
    }
    const gain=!reduced.matches && effects.find(e=>e.kind==='join' && e.age<standardTicks);
    for(const p of r.order){
      const d=-p.row*rowDepth;
      const join=gain && p.id>=count-gain.value ? (1-gain.age/standardTicks)**2 : 0;
      const cadence=clock*.18+p.id*1.78;
      const step=reduced.matches ? 0 : Math.sin(cadence);
      const height=size*scale(d);
      const px=X(archerX(r,p),d)+step*height*.021;
      const py=Y(d)-height*(.46+.045*Math.abs(step)+.7*join);
      const release=phase+(p.id%4)*.034;
      const pose=!s.moves ? 2 : release>.83 ? 3 : release>.62 ? 0 : release>.34 ? 1 : 2;
      if(join) image(art.azure,px,py,height*1.6);
      image(art.actors[pose],px,py,height*(1-join*.38));
      if(s.fire) image(art.embers,px-height*.25,py-height*.2,height*.31);
    }
    // Keep the strength counter with the squad, including while the gear
    // bar is replaced by an instruction on short screens.
    const beside=Y(rear)>h-82*unit;
    const side=r.center<=.5 ? 1 : -1;
    const middle=-(r.rows-1)*rowDepth/2;
    const x=beside ? X(r.center+(r.rows-1)*r.drift/2+side*r.half,middle)+side*(size*.55+26*unit)
      : X(r.center+(r.rows-1)*r.drift,rear);
    const y=beside ? Y(middle)-size*.36 : Y(rear)+14*unit;
    badge(x,y,49*unit,22*unit,'#074380f5');
    icon('join',x-12*unit,y,20*unit);
    text(count,x+8*unit,y,16*unit,'#fff',false,24*unit);
  }
  function arrows(s){
    const length=Math.min(range*.18,56*unit);
    for(const a of s.arrows){
      if(a.delay>0) continue;
      const perspective=scale(a.d);
      const x=X(a.x,a.d),y=Y(a.d)-soldier*.48*perspective;
      if(y+length<0 || x+offset<-length || x+offset>w+length) continue;
      const heavy=a.armament==='power',repeater=a.armament==='speed',spear=a.armament==='pierce';
      const sprite=heavy ? art.heavy : repeater ? art.bolt : spear ? art.lance : a.fire ? art.torch : art.arrow;
      const distance=length*(.35+.65*perspective);
      const trail=a.side ? .78 : heavy ? .86 : repeater ? .67 : spear ? 1.18 : 1;
      const dx=X(a.x+a.dx,a.d+a.dd)-x,dy=Y(a.d)-Y(a.d+a.dd);
      c.save();c.translate(x,y);c.rotate(Math.atan2(dx,dy));
      image(sprite,0,distance*.47*trail,distance*(a.side ? .20 : heavy ? .37 : spear ? .24 : .18),distance*trail);
      c.restore();
      if(a.fire || heavy) image(art.embers,x,y,distance*(heavy && !a.side ? .33 : .2));
    }
  }
  function debris(effects,ending){
    for(const e of effects){
      const age=e.age+ending*50,t=age/e.life;
      if(t>=1) continue;
      const x=X(e.x,e.d),y=Y(e.d ?? 0),size=soldier*scale(e.d??0);
      if(!e.standard && e.d!=null && prize(e) &&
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
        c.translate(x,y+size*(t-.3));
        c.rotate(t*(x<w/2 ? -1.4 : 1.4));
        image(e.unit ? art.siege[e.unit-1] : art.actors[7],0,0,size*(1.15-.55*t));
        c.restore();
        image(e.fire ? art.embers : art.flare,x,y-size*.45,size*(e.fire ? .94 : .56));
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
    const dest=(e.rank ? slot(e.kind) : e.value ? slot('bow') : w-25*unit)-offset;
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
        c.beginPath();c.moveTo(X(.25,u),Y(u));c.quadraticCurveTo(X(.5),Y(u+.22),X(.75,u),Y(u));c.stroke();
      }
    }
  }
  function effectsLayer(effects,ending){
    for(const e of effects){
      const t=(e.age+ending*50)/e.life;
      if(t>=1 || e.kind==='fall' || e.kind==='arrival') continue;
      const x=X(e.x,e.d),y=Y(e.d ?? 0)-soldier*.5*scale(e.d??0);
      c.globalAlpha=1-t;
      if(e.kind==='spark') image(art.flare,x,y,soldier*.65);
      else if(e.kind==='summon'){
        for(let i=-1;i<=1;i++) image(art.violet,x+i*soldier*.48,y+soldier*(.4-t),soldier*.8,soldier*(1+t));
      }else if(e.kind==='miss'){
        image(art.dust,x,y,soldier*1.3,soldier*.62);
      }else if(e.kind==='guard'){
        image(art.azure,x,y,soldier*(2+t));
        image(art.flare,x,y-soldier*t,soldier*1.4);
      }else if(e.standard && e.value){
        const sign=Math.sign(e.x-.5);
        text('+1',X(e.x)-sign*soldier*(2.15+t*.5),near-soldier*(.25+t*.65),20*unit,'#adffcc');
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
      const y=near-54*unit,x=clamp(w/2+offset+(guide-.5)*span*projection.scaleAt(y),20*unit,w-20*unit);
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
      const cy=y;
      const alert=guide==null && (s.melee || (fighting(s) && s.boss.attack>0));
      const width=Math.min(w-124,274*unit);
      badge(center(),cy,width,31*unit,alert ? '#971f13f5' : ink);
      text(message,center(),cy,Math.min(w*.043,16*unit),ivory,true,width-12*unit);
      if(landscape && s.moves && w>=480) medal(s.armament,center()-width*.5-23*unit,cy,33*unit);
    }
    if(s.moves && !message){
      const scale=step();
      badge(center(),y,scale*5,41*unit,ink);
      for(const kind of gearKinds){
        const x=slot(kind),selected=s.armament===kind;
        const bow=kind==='bow',count=s.weapon[kind];
        if(selected) image(art.embers,x,y,scale*.98);
        c.globalAlpha=selected || count ? 1 : .59;
        medal(kind,x+(bow ? scale*.21 : 0),y,(selected ? 32 : 27)*unit,selected ? '#ffe17c' : '#765530');
        if(!bow) text(count,x+scale*.53,y,16*unit,selected ? gold : ivory);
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
    offset=reduced.matches ? 0 : projection.pan(s.trail??s.x);
    c.save();
    c.translate(offset,0);
    ground(s);
    debris(effects,ending);
    const closeBoss=fighting(s) && bossDepth(s)<.41;
    if(fighting(s) && !closeBoss) boss(s,effects);
    crowd(s.units);
    vanguard(s);
    if(closeBoss) boss(s,effects);
    for(const g of s.gifts) gift(g,s,names);
    formation(s,effects);
    arrows(s);
    effectsLayer(effects,ending);
    c.restore();
    if(fighting(s)) health(s,bonus);
    hud(s,guide,message,bonus);
  }
  return {resize,draw,aim:(x,y)=>projection.steerAt(x,y,offset)};
}
