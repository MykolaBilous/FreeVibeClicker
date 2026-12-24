import {seededRandom} from '../../random.js';
import {surface,spriteCache} from './sprites.js';
import * as game from './model.js';

const themes=[
  ['#303758','#475481','#65739d','#987df5','#eed8ff'],
  ['#1c4555','#2b606d','#4c8c90','#28d5ac','#c8ffd7'],
  ['#393957','#525679','#777797','#ea9b55','#ffe4a7']
];
const deep='#101128',light='#fff4cc',mint='#73ffd6',amber='#ffcd61';
function path(c,d,fill,stroke,w=1){
  const p=new Path2D(d);
  if(fill){c.fillStyle=fill;c.fill(p);}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p);}
}
function box(c,x,y,w,h,r,fill,stroke,weight=1){
  c.beginPath();
  c.moveTo(x+r,y);
  c.arcTo(x+w,y,x+w,y+h,r);
  c.arcTo(x+w,y+h,x,y+h,r);
  c.arcTo(x,y+h,x,y,r);
  c.arcTo(x,y,x+w,y,r);
  if(fill){c.fillStyle=fill;c.fill();}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=weight;c.stroke();}
}
function oval(c,x,y,w,h,color){
  c.beginPath();
  c.ellipse(x,y,w,h,0,0,Math.PI*2);
  c.fillStyle=color;c.fill();
}
function text(c,string,x,y,px,color,maxWidth,outline=false){
  c.font='bold '+px+'px system-ui';
  c.textAlign='center';c.textBaseline='middle';
  if(outline){c.lineWidth=3;c.strokeStyle=deep;c.strokeText(string,x,y,maxWidth);}
  c.fillStyle=color;
  c.fillText(string,x,y,maxWidth);
}
function glow(color) {
  const c=surface(160),ctx=c.getContext('2d');
  const g=ctx.createRadialGradient(80,80,0,80,80,80);
  g.addColorStop(0,color+'ed');
  g.addColorStop(.47,color+'6b');
  g.addColorStop(1,color+'00');
  ctx.fillStyle=g;ctx.fillRect(0,0,160,160);
  return c;
}

function pillar(c,palette){
  const [base,face,rim,rune,shine]=palette;
  path(c,'M5 85V66L19 55V30L9 27V11L21 2H78L91 11V30L80 34V57L94 66V83L83 92H14Z',deep,deep,4);
  path(c,'M8 82V68L20 58H80L92 68V82L80 88H17Z',base);
  path(c,'M8 68 21 57H79L92 68 80 75H19Z',rim);
  path(c,'M22 27H78V63L71 68H30L22 63Z',deep);
  path(c,'M27 30H73V61L67 65H34L27 61Z',base);
  path(c,'M28 32H36V61H28ZM63 30H71V61H63Z',face);
  path(c,'M11 12H89V27L80 32H22L11 28Z',base);
  path(c,'M10 13 23 4H78L90 13 81 23H20Z',rim);
  path(c,'M19 13 25 7H74L83 13 78 19H25Z',face);
  path(c,'M39 49 50 34 60 49 50 64Z',rune);
  path(c,'M44 49 50 40 55 49 50 56Z',shine);
  path(c,'M7 13 19 6 41 8 32 16 26 14 23 28 18 23 13 38Z M71 11 88 10 94 19 84 19 84 32Z','#173c46');
  path(c,'M8 13 17 5 36 6 27 10 18 11 14 24Z M71 9 85 10 88 16 79 12 79 19Z','#389780');
}

function door(open){
  const c=surface(180),ctx=c.getContext('2d');
  ctx.scale(1.8,1.8);
  path(ctx,'M7 95V46Q7 8 50 2Q93 8 93 46V95Z','#80798e',deep,4);
  path(ctx,'M19 92V46Q19 17 50 14Q81 17 81 46V92Z',open ? '#145f61' : '#541f37',deep,5);
  path(ctx,'M6 48H24M76 48H94M18 19 31 30M69 30 82 19M6 73H22M78 73H94',null,deep,4);
  path(ctx,'M50 0 62 8 50 22 38 8Z',open ? mint : amber,deep,3);
  if(open){
    path(ctx,'M25 81H75V92H25ZM31 67H69V77H31ZM37 54H63V63H37Z',mint);
    path(ctx,'M39 33 50 45 61 33',null,light,5);
  }else{
    path(ctx,'M29 34V87M70 34V87M41 27V87M59 27V87',null,deep,5);
    box(ctx,37,36,26,33,12,null,amber,6);
    box(ctx,28,48,44,30,5,amber,deep,3);
    path(ctx,'M45 56H55L53 64 55 71H45L47 64Z',deep);
  }
  return c;
}

function terrain(s,scale) {
  const px=Math.round(scale*game.width);
  const layer=surface(px,px), c=layer.getContext('2d');
  const random=seededRandom(s.seed+s.floor*29);
  const palette=themes[s.theme];
  const [base,face,rim]=palette;
  c.scale(px/700,px/700);
  c.fillStyle='#0a1021';c.fillRect(0,0,700,700);
  for(let i=0;i<49;i++){
    c.save();c.translate(game.x(i)*100,game.y(i)*100);
    box(c,2,2,96,96,9,base);
    box(c,3,2,94,88,8,rim);
    box(c,3,6,94,85,8,face);
    const shade=c.createLinearGradient(0,0,15,96);
    shade.addColorStop(0,'#ffffff0a');shade.addColorStop(1,'#070824'+(random(45)+29));
    box(c,3,4,94,88,8,shade);
    if(random(3)===0) path(c,'M14 8 28 20 21 22 38 40M28 20 43 18',null,'#11133177',2);
    if(random(4)===0) path(c,'M97 55 81 67 84 75 68 90',null,'#1113317d',2);
    if(random(3)===0) path(c,'M87 85 55 87 78 81 71 77 85 78 87 64 90 80Z','#79d6ba40');
    if(random(7)===0) path(c,'M17 48 48 16 81 48 48 81ZM34 48 48 34 62 48 48 62Z',null,'#b2ddd71e',3);
    for(let j=0;j<10;j++) oval(c,7+random(85),8+random(79),1+random(4),1+random(2),j%2?'#03123124':'#d9e5ff16');
    if(s.walls.includes(i)) pillar(c,palette);
    c.restore();
  }
  return layer;
}

export function layout(w,h){
  const bar=h<350 ? 29 : 36;
  const board=Math.min(w-16,h-2*bar-20,640);
  const step=board/game.width,left=(w-board)/2,top=(h-board)/2;
  return {w,h,step,left,top,bar,board,
    cell(x,y){
      const a=Math.floor((x-left)/step),b=Math.floor((y-top)/step);
      if(a>=0 && b>=0 && a<game.width && b<game.width) return b*game.width+a;
    }};
}

export function painter(){
  const sprite=spriteCache(),doors=[door(false),door(true)];
  const halo=glow('#ff9824'), ice=glow('#35ffdd');
  let tiles;
  function build(s,{step}){
    tiles=terrain(s,Math.min(160,step*Math.min(devicePixelRatio,2)));
  }
  function draw(ctx,s,layout,status,room,mark,motion,p=1,ending){
    const {w,h,left,top,board,step:u,bar}=layout;
    const cx=i=>left+u*(game.x(i)+.5), cy=i=>top+u*(game.y(i)+.5);
    const paint=(id,i,scale=1)=>sprite(ctx,id,cx(i),cy(i),scale*u);
    const shine=(img,x,y,r)=>ctx.drawImage(img,x-r,y-r,2*r,2*r);
    const center=w/2;
    const panel=Math.min(w-4,Math.max(300,board+10));
    const gap=Math.min(28,(h-board)/2-bar-2);
    const hud=top-gap-bar/2;
    const font=Math.min(16,Math.max(12,panel/24));
    const endLoss=game.lost(s);
    const endWin=s.won;
    ctx.clearRect(0,0,w,h);
    ctx.save();
    if(motion?.hurt) ctx.translate(Math.sin(33*p)*4*(1-p),0);
    if(motion?.floor) ctx.globalAlpha=Math.min(1,.28+2*p);
    box(ctx,left-6,top-6,board+12,board+12,10,deep,'#c89c66',1.6);
    ctx.drawImage(tiles,left,top,board,board);
    if(s.gate>=0) {
      const x=cx(s.gate),y=cy(s.gate);
      if(s.key<0) shine(ice,x,y,u*.93);
      ctx.drawImage(doors[Number(s.key<0)],x-u*.49,y-u*.5,u*.98,u*.98);
    }
    for(const [id,i] of [['key',s.key],['potion',s.potion],['chest',s.chest]]){
      if(i<0) continue;
      const x=cx(i),y=cy(i);
      const covered=i===s.pos || s.enemies.some(e=>e.pos===i);
      shine(id==='potion'?ice:halo,x,y,u*.63);
      if(!covered){
        oval(ctx,x,y+u*.29,u*.35,u*.1,'#0d0a27a8');
        paint(id,i,id==='potion'?.77:.94);
      }
    }
    function tile(i,color,line,width){
      box(ctx,cx(i)-u*.47,cy(i)-u*.47,u*.94,u*.94,u*.08,color,line,width);
    }
    for(let i=0;i<49;i++) if(game.danger(s,i)){
      tile(i,'#e72346a9','#ff8991',2);
      const x=cx(i),y=cy(i);
      ctx.beginPath();
      for(const sign of [-1,1]){
        ctx.moveTo(x-u*.24,y+sign*u*.24);
        ctx.lineTo(x+u*.24,y-sign*u*.24);
      }
      ctx.strokeStyle='#ffc7a9';ctx.lineWidth=2;ctx.stroke();
    }
    if(!game.danger(s,s.pos)) tile(s.pos,'#1bcc9952',mint,2);
    const leap=Math.min(1,p*2.3),ease=1-(1-leap)**3,arc=Math.sin(Math.PI*leap);
    const lerp=(a,b)=>a+(b-a)*ease;
    const old=motion?.from ?? s.pos;
    const dx=motion?.attack ? (cx(motion.target)-cx(s.pos))*.34*arc : 0;
    const dy=motion?.attack ? (cy(motion.target)-cy(s.pos))*.34*arc : 0;
    const hx=lerp(cx(old),cx(s.pos))+dx,hy=lerp(cy(old),cy(s.pos))+dy-u*.14*arc;
    shine(halo,hx+u*.32,hy+u*.12,u*1.22);
    const ready=s.charge===game.capacity(s);
    for(const e of s.enemies){
      const prev=motion?.enemies.find(old=>old.ref===e);
      const x=lerp(cx(prev?.pos ?? e.pos),cx(e.pos));
      const y=lerp(cy(prev?.pos ?? e.pos),cy(e.pos));
      const hit=prev && prev.hp>e.hp;
      oval(ctx,x,y+u*.28,u*.41,u*.12,'#07091cb3');
      if(e.rage) shine(halo,x,y,u*.91);
      if(ready && game.inReach(s,e.pos)) tile(e.pos,'#ffa92617',amber,1.7);
      const r=e.kind==='king' ? 1 : .89;
      sprite(ctx,e.kind,x+(hit ? Math.sin(27*p)*u*.09*(1-p) : 0),y-arc*.08*u,u*r);
      const bar=u*.72;
      box(ctx,x-bar/2,y+u*.31,bar,u*.13,2,deep);
      box(ctx,x-bar/2+1,y+u*.31+1,(bar-2)*e.hp/e.max,u*.13-2,1,e.kind==='king'?amber:'#ff5873');
      if(e.aim.length) sprite(ctx,'danger',x+u*.3,y-u*.31,u*.49);
    }
    oval(ctx,hx,cy(s.pos)*ease+cy(old)*(1-ease)+u*.36,u*.39,u*.11,'#06091eaa');
    if(s.shield) shine(ice,hx,hy,u*.73);
    sprite(ctx,'fox',hx,hy,u*1.05);
    if(game.danger(s,s.pos)) sprite(ctx,'danger',cx(s.pos)-u*.34,cy(s.pos)-u*.32,u*.48);
    for(const [id,i] of [['key',s.key],['potion',s.potion],['chest',s.chest]]){
      if(i>=0 && (s.pos===i || s.enemies.some(e=>e.pos===i))) sprite(ctx,id,cx(i)-u*.3,cy(i)+u*.26,u*.5);
    }
    if(Number.isInteger(mark)){
      tile(mark,'#fff96f3d','#ffeb66',3);
      text(ctx,'↓',cx(mark),cy(mark)-u*.13,u*.78,light,u,true);
    }
    function sparks(x,y,f,count,radius,color){
      for(let i=0;i<count;i++){
        const angle=i*2.4;
        const r=radius*(.25+i%6*.15)*Math.sin(f*1.8);
        const size=u*.052*(1-f);
        oval(ctx,x+r*Math.cos(angle),y+r*Math.sin(angle)+u*(f*f-f),size,size*1.5,i%3?color:light);
      }
    }
    if(motion && p<1){
      ctx.save();
      ctx.globalAlpha=(1-p);
      if(motion.flash){
        const r=(1-(1-p)**2)*u*(s.relics.includes('sun') ? 8 : 3);
        shine(halo,hx,hy,r);
        ctx.beginPath();ctx.arc(hx,hy,r,0,Math.PI*2);
        ctx.strokeStyle=amber;ctx.lineWidth=u*.12*(1-p);ctx.stroke();
        sparks(hx,hy,p,35,3*u,amber);
      }
      if(motion.spark) sparks(hx,hy,p,21,u,mint);
      if(motion.hurt) box(ctx,left,top,board,board,5,'#f7334755');
      for(const e of motion.enemies){
        const hit=e.hp-Math.max(0,e.ref.hp);
        const x=cx(e.pos),y=cy(e.pos);
        if(e.aim.length && !motion.flash && e.ref.hp>0) for(const i of e.aim){
          tile(i,'#ff624593',light,2);
        }
        if(!hit) continue;
        sparks(x,y,p,16,u,amber);
        text(ctx,'−'+hit,x,y-u*p*.72,u*.5,light,u,true);
      }
      ctx.restore();
    }
    if(ending && endWin) sparks(hx,hy,ending,64,board*.75,mint);
    if(ending && endLoss) box(ctx,left,top,board,board,5,'rgba(21,7,32,'+ending*.72+')');
    ctx.restore();

    // Fixed-size type stays legible even with a small landscape board.
    const l=(w-panel)/2;
    const band=(y,fill,stroke)=>box(ctx,l,y-bar/2,panel,bar,bar*.4,fill,stroke);
    band(hud,'#0d192ff5','#b69363');
    sprite(ctx,'heart',l+16,hud,bar*.7);
    text(ctx,s.hp+'/'+s.maxHp,l+46,hud,font,light,37);
    if(s.shield){
      sprite(ctx,'shield',l+76,hud,21);
      text(ctx,s.shield,l+76,hud,12,light,18,true);
    }
    text(ctx,room,center,hud,font,mint,panel-178);
    if(s.key<0 && s.gate>=0) sprite(ctx,'key',w-l-74,hud,24);
    sprite(ctx,'flame',w-l-52,hud,bar*.76);
    text(ctx,s.charge+'/'+game.capacity(s),w-l-23,hud,font,amber,38);
    const warning=game.danger(s,s.pos);
    band(h-hud,warning?'#571c35f7':'#101329f5',warning?'#ff898b':'#ae8f6e');
    text(ctx,status,center,h-hud,font,warning?'#ffe6c3':light,panel-14);
  }
  return {draw,build};
}
