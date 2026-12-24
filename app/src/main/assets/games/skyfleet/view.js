import {fit} from '../../shared/canvas-session.js';
import {createArt} from './art.js';
import {barrel,bossDepth,clamp,distance,fighting,horizon,interval,warningTime} from './model.js';

const ivory='#fff3cf',gold='#f8cc77',ink='#17130ff0';
export function painter(canvas,reduced,refresh){
  const art=createArt(refresh);
  let c,w,h,left,span,near,range,unit,soldier,clock,shade,bottom,landscape;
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
    span=w*.712;
    left=(w-span)/2;
    near=h*(landscape ? .666 : .727);
    range=near-h*.032;
    unit=clamp(Math.min(w/360,h/452),.84,1.8);
    soldier=Math.min(span*.18,h*(landscape ? .118 : .086));
    shade=c.createLinearGradient(0,0,0,h);
    shade.addColorStop(0,'#100c0ac2');shade.addColorStop(.2,'#21101b18');
    shade.addColorStop(.72,'#170a0500');shade.addColorStop(1,'#0d0a0acc');
    bottom=c.createLinearGradient(0,0,w,0);
    bottom.addColorStop(0,'#110e0d00');bottom.addColorStop(.22,'#110e0de5');
    bottom.addColorStop(.78,'#110e0de5');bottom.addColorStop(1,'#110e0d00');
  }
  function image(img,x,y,width,height=width){
    c.drawImage(img,x-width/2,y-height/2,width,height);
  }
  function text(label,x,y,size,color=ivory,border=true){
    c.font='bold '+size+'px Georgia,serif';
    if(border){
      c.strokeStyle='#120e0dd9';c.lineWidth=Math.min(3,size*.16);
      c.strokeText(label,x,y);
    }
    c.fillStyle=color;c.fillText(label,x,y);
  }
  function ground(s){
    // One repeat spans three pairs of braziers. End the cut on a paving
    // joint instead of mirroring pillars and flames at tile boundaries.
    const tileHeight=Math.ceil(w*1470/900);
    const travel=(Math.min(s.passed,s.size-1)*s.gap+135-s.until)/s.gap;
    const scroll=reduced.matches ? 0 : Math.round(travel*range/horizon)%tileHeight;
    for(let y=scroll-tileHeight;y<h;y+=tileHeight){
      if(y+tileHeight<=0) continue;
      c.drawImage(art.bridge,0,77,900,1470,0,y,w,tileHeight);
      for(let i=0;i<3;i++){
        const fireY=y+(169+i*491)*w/900;
        const size=Math.min(w*.091,unit*54);
        if(fireY<-size || fireY>h+size) continue;
        for(let j=0;j<2;j++){
          const x=w*(j ? .9 : .1);
          const flame=.9+.18*Math.sin(clock*.33+i+j);
          image(art.embers,x,fireY,size*1.8*flame);
          image(art.fire,x,fireY-size*.19,size*.63,size*flame);
        }
      }
    }
    c.fillStyle=shade;c.fillRect(0,0,w,h);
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
  function crowd(units,d){
    for(let i=0;i<units.length;i++){
      const u=units[i],z=d+u.z;
      if(z>1.04 || z<0) continue;
      enemy(u.kind,X(u.x),Y(z),soldier*(.91-z*.14),u.x*57+u.z*30);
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
  function gift(g,d){
    if(d>1.04 || (barrel(g) && !g.hp)) return;
    const x=X(g.x),y=Y(d);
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
      image(art.siege[red ? 5 : 4],x,y-height*.5,height);
      if(g.kind==='charge'){
        image(art.embers,x,y-height*.94,r);
        image(art.flare,x,y-height*.95,r*(.6+.2*Math.sin(clock*.18)));
      }
      const label=g.kind==='multiply' ? '×2' : (red ? '−' : '+')+Math.abs(g.value);
      text(label,x,y-height*.45,Math.max(unit*13,height*.236),red ? '#ffd5bc' : '#fff1ba');
    }
  }
  function rows(s){
    for(let i=s.rows.length-1;i>=0;i--){
      const row=s.rows[i],d=distance(s,i);
      if(d>1.29) continue;
      crowd(row.units,d);
    }
  }
  function boss(s){
    const b=s.boss,d=bossDepth(s);
    const size=Math.min(span*.59,h*(landscape ? .218 : .216))*(b.stage===2 ? 1.08 : 1);
    const x=X(b.x),y=Math.max(Y(d),size+(landscape ? 59 : 96)*unit);
    const power=b.attack>0 ? 1-b.attack/warningTime(s) : 0;
    image(art.shadow,x,y,size*1.2,size*.46);
    if(b.stage===2) image(art.embers,x,y-size*.44,size*1.6);
    image(art.siege[2],x,y-size*.49+Math.sin(clock*.11)*unit*2,size);
    if(power){
      image(art.embers,x-size*.32,y-size*.26,size*power);
      image(art.flare,x-size*.32,y-size*.26,size*power*.7);
      const radius=b.radius*span;
      const px=X(b.mark),py=near+soldier*.43;
      image(art.curse,px,py,radius*2.44,radius*1.7);
      c.fillStyle='#b41b095d';
      c.beginPath();c.ellipse(px,py,radius*power,radius*.7*power,0,0,Math.PI*2);c.fill();
      c.strokeStyle='#ff5429';c.lineWidth=unit*2;c.stroke();
    }
    crowd(b.guards,d);
    const bar=Math.min(span*.54,170*unit);
    const cx=w/2,cy=(landscape ? 30 : 80)*unit;
    c.fillStyle=ink;c.fillRect(cx-bar/2-2,cy-8*unit,bar+4,16*unit);
    c.fillStyle=b.stage===2 ? '#de5618' : '#981e1b';
    c.fillRect(cx-bar/2,cy-6*unit,bar*b.hp/b.max,12*unit);
    text((b.stage===2 ? 'II' : 'I')+'   '+b.hp+' / '+b.max,cx,cy,13*unit);
  }
  function formation(s,effects,ending){
    const count=s.archers;
    if(!count) return;
    const cols=Math.min(landscape ? 12 : 8,Math.ceil(Math.sqrt(count*(landscape ? 3 : 1.7))));
    const ranks=Math.ceil(count/cols),size=soldier*(1.07-.11*count/48);
    const spacing=Math.min(size*.50,span*.58/Math.max(1,cols-1));
    const rowHeight=Math.min(size*.49,(h-61*unit-near)/Math.max(1,ranks-1));
    const margin=(cols-1)*spacing/2;
    const center=clamp(X(s.x),left+margin,w-left-margin);
    const gain=effects.find(e=>e.kind==='join');
    const phase=s.cooldown/(s.double ? 12 : interval);
    const y=near-(h+200)*ending*ending;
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
    const length=Math.min(range*.146,68*unit);
    for(const a of s.arrows){
      const y=Y(a.d)-soldier*.55;
      if(y+length<0) continue;
      const blend=clamp(1-a.d/.34,0,1);
      const x=X(a.x+(a.origin-a.x)*blend*blend);
      if(blend){
        c.save();c.translate(x,y);
        c.rotate((a.x-a.origin)*span/range*5.88*blend);
        image(a.fire ? art.torch : art.arrow,0,length*.43,length*.127,length);
        c.restore();
      }else image(a.fire ? art.torch : art.arrow,x,y+length*.43,length*.127,length);
      if(a.fire) image(art.embers,x,y,length*.16);
    }
  }
  function debris(effects,ending){
    for(const e of effects){
      const age=e.age+ending*50,t=age/e.life;
      if(t>=1) continue;
      const x=X(e.x),y=Y(e.d ?? 0);
      if(e.kind==='bypass'){
        const py=near+age*range*.0047;
        if(py<h+soldier) enemy(e.unit,x,py,soldier*.86,e.x*44);
      }else if(e.kind==='fall'){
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
      if(t>=1 || e.kind==='bypass' || e.kind==='fall' || e.kind==='arrival') continue;
      const x=X(e.x),y=Y(e.d ?? 0)-soldier*.5;
      c.globalAlpha=1-t;
      if(e.kind==='spark') image(art.flare,x,y,soldier*.78);
      else if(e.kind==='strike'){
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
  function hud(s,guide,message,bonus){
    if(guide!=null){
      const x=X(guide),y=near-74*unit;
      c.save();c.translate(x,y);c.scale(unit,unit);
      c.strokeStyle=ink;c.lineWidth=3;c.fillStyle=gold;
      const path=new Path2D('M0 -20L17 0L6 -4V19H-6V-4L-17 0Z');
      c.stroke(path);c.fill(path);c.restore();
    }
    const y=h-32*unit;
    c.fillStyle=bottom;c.fillRect(0,y-unit*19,w,unit*38);
    if(bonus && !landscape){
      const cy=y-34*unit;
      c.fillRect(0,cy-13*unit,w,26*unit);
      text(bonus,w/2,cy,14*unit,gold);
    }
    if(bonus && landscape){
      text(bonus,w/2,y,16*unit,gold);
    }else if(message){
      text(message,w*.53,y,Math.min(w*.04,16*unit),ivory);
    }else{
      const center=w/2,icon=unit*31;
      image(art.actors[2],center-66*unit,y,icon);
      text(s.archers,center-38*unit,y+unit,20*unit,gold);
      image(art.actors[6],center+17*unit,y,icon);
      text(s.kills,center+50*unit,y+unit,18*unit);
    }
    let index=0;
    for(const kind of ['fire','double','shield']){
      if(!s[kind]) continue;
      const x=w-27*unit,py=h-unit*(32+47*index++);
      image(art.shadow,x,py,58*unit);
      perk(kind,x,py,unit*35);
      if(kind!=='shield') text(Math.ceil(s[kind]/60),x+11*unit,py+11*unit,15*unit);
    }
  }
  function draw(s,effects,guide,message,ending,bonus){
    if(!c || !w || !h || !art.ready) return;
    clock=reduced.matches ? 0 : s.tick;
    ground(s);
    debris(effects,ending);
    if(fighting(s)) boss(s);
    else rows(s);
    formation(s,effects,ending);
    arrows(s);
    for(let i=s.rows.length-1;i>=0;i--){
      const d=distance(s,i);
      if(d>1.04) continue;
      for(const g of s.rows[i].gifts) gift(g,d);
    }
    effectsLayer(effects,ending);
    hud(s,guide,message,bonus);
  }
  return {resize,draw,aim};
}
