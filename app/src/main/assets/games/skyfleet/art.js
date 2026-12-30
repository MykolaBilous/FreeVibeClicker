import {atlas} from '../../shared/scene.js';

// A column can occupy the entire visible lane. Lay out and light the
// bronze-edged cloth and its inscription once, even while it scrolls.
function reinforcement(){
  return tile(180,100,c=>{
    const cloth=new Path2D('M-83 -40Q0 -50 83 -40L79 30L0 46L-79 30Z');
    const dye=c.createLinearGradient(0,-42,0,45);
    dye.addColorStop(0,'#63edff');dye.addColorStop(.18,'#1599f9');
    dye.addColorStop(.64,'#0864d7');dye.addColorStop(1,'#123484');
    c.lineJoin='round';c.lineWidth=12;c.strokeStyle='#552403';c.stroke(cloth);
    c.lineWidth=8;c.strokeStyle='#ffce69';c.stroke(cloth);
    c.fillStyle=dye;c.fill(cloth);
    c.fillStyle='#fef191';
    for(const sign of [-1,1]){
      c.save();c.scale(sign,1);
      c.fill(new Path2D('M47 18L65 -18L77 -24L61 5L73 -3L65 11L50 21Z'));
      c.restore();
    }
    c.textAlign='center';c.textBaseline='middle';
    c.font='900 71px Arial,sans-serif';
    c.lineWidth=9;c.strokeStyle='#073269';c.strokeText('+1',0,0);
    c.fillStyle='#fff';c.fillText('+1',0,0);
  });
}

export const actors=atlas('skyfleet','actors',4,2);
export const siege=atlas('skyfleet','siege',4,2);
export const gear=atlas('skyfleet','gear',4,1);
export const hornPath='M3 4 6 3Q6 17 15 10L14 7 18 3Q19 9 23 13L20 17 18 15Q1 26 3 4Z';

function tile(w,h,paint){
  const surface=document.createElement('canvas');
  surface.width=w;
  surface.height=h;
  const c=surface.getContext('2d');
  c.translate(w/2,h/2);
  paint(c);
  return surface;
}

function glow(c,colors,r){
  const gradient=c.createRadialGradient(0,0,0,0,0,r);
  colors.forEach((color,i)=>gradient.addColorStop(i/(colors.length-1),color));
  c.fillStyle=gradient;
  c.fillRect(-r,-r,2*r,2*r);
}

function stamp(sheet,image,index){
  const size=sheet===actors ? 112 : index===2 ? 320 : 160;
  return tile(size,size,c=>{
    if(sheet===actors || index<4){
      c.save();
      c.translate(0,size*.4);
      c.scale(1,.24);
      glow(c,['#0e0603ca','#160e0980','#15090000'],size*.42);
      c.restore();
    }
    sheet.draw(c,image,index,-size/2,-size/2,size,size);
  });
}

// The guard grips a pilum in his lowered right hand. The raised bow arm
// is hidden by the shield, leaving the crest and blue cloak visible.
function guard(art,actorSheet){
  return tile(192,192,c=>{
    c.translate(-96,-96);
    c.drawImage(art.shadow,10,148,165,44);
    c.lineJoin=c.lineCap='round';
    c.save();
    c.translate(152,130);c.rotate(.13);
    const shaft=new Path2D('M0 -87V36');
    for(const [width,color] of [[10,'#311709'],[6,'#b76520'],[2,'#ffce6d']]){
      c.lineWidth=width;c.strokeStyle=color;c.stroke(shaft);
    }
    const tip=new Path2D('M0 -126L-12 -93L0 -84L12 -93Z');
    c.lineWidth=4;c.strokeStyle='#301b14';c.stroke(tip);
    c.fillStyle='#697ba1';c.fill(tip);
    c.fillStyle='#fff4d2';c.fill(new Path2D('M0 -126L-12 -93L0 -87Z'));
    for(const y of [-87,-78,31]){
      c.fillStyle='#663609';c.fillRect(-7,y-2,14,10);
      c.fillStyle='#ffb91d';c.fillRect(-6,y,12,6);
      c.fillStyle='#fff4b1';c.fillRect(-4,y,5,5);
    }
    c.restore();
    // Mask out the bow, string and spare arrow on the atlas cell's grid.
    c.save();c.translate(-4,-24);c.scale(212/256,212/256);
    c.clip(new Path2D('M108 38H201V191L182 194L179 190V255H67V174L91 158L97 139L83 135L88 111H108Z'));
    actors.draw(c,actorSheet,0,0,0,256,256);
    c.restore();
    c.translate(54,104);c.rotate(-.16);
    c.drawImage(art.shadow,-51,-50,116,126);
    c.drawImage(art.siege[6],-54,-59,108,118);
  });
}

function horn(){
  return tile(96,96,c=>{
    c.scale(4,4);c.translate(-12,-12);
    const body=new Path2D(hornPath);
    const brass=c.createLinearGradient(0,4,0,20);
    brass.addColorStop(0,'#ffecaf');brass.addColorStop(.45,'#ffa937');
    brass.addColorStop(.65,'#fff9ad');brass.addColorStop(1,'#bc4c0c');
    c.lineWidth=1.6;c.lineJoin='round';c.strokeStyle='#542500';c.stroke(body);
    c.fillStyle=brass;c.fill(body);
    c.strokeStyle='#ffd87b';c.lineWidth=.65;c.stroke(body);
    c.lineWidth=1.25;c.strokeStyle='#7c2f12';c.stroke(new Path2D('M12 11L15 17M6 9L3 10'));
    c.strokeStyle='#fff8c9';c.stroke(new Path2D('M16 6Q17 11 21 14M4 6L4 4'));
  });
}

// The warlord cell has a 256 px design grid. Isolate articulated parts once.
// The nearer greave supplies both legs, as the rear foot lies behind the blade.
function warlord(img){
  function layer(path){
    return tile(256,256,c=>{
      c.translate(-128,-128);
      c.clip(new Path2D(path));
      siege.draw(c,img,2,0,0,256,256);
    });
  }
  return {
    torso:layer('M39 52L75 49V0H218V66L250 84L237 130L219 141L194 152L179 144L186 159L153 178L145 182L145 205L108 205L107 178L73 154L81 134L88 128L83 114L66 121L51 102L42 87Z'),
    leg:layer('M150 169L173 152L187 161L193 200L207 243L158 247L147 182Z'),
    arm:layer('M12 77L46 68L52 96L65 112L51 133L56 154L36 151L25 163L6 149Z'),
    blade:layer('M21 162L29 148L50 148L58 156L51 160L72 186L99 208L88 252H26L8 188L23 176L29 170Z'),
    fist:layer('M186 141L208 128L237 111L250 134L246 208L202 216L190 200L192 184L215 168L203 151Z')
  };
}

// Repeating stone meander inlaid in the two brass dividers.
function border(){
  return tile(32,120,c=>{
    const brass=c.createLinearGradient(-16,0,16,0);
    for(const [x,color] of [[0,'#5a270c'],[.11,'#ffdc84'],[.22,'#a54e15'],[.72,'#c67828'],[.87,'#ffe796'],[1,'#73320b']]){
      brass.addColorStop(x,color);
    }
    c.fillStyle=brass;c.fillRect(-16,-60,32,120);
    c.fillStyle='#6f3d20';c.fillRect(-10,-60,20,120);
    c.strokeStyle='#ffce7b';c.lineWidth=3;
    for(const y of [-60,0]){
      c.save();c.translate(0,y);
      c.stroke(new Path2D('M-6 0V22H6V8H0V16M6 60V38H-6V52H0V44M-8 30H8'));
      c.restore();
    }
  });
}

function artillery(kind){
  return tile(144,144,c=>{
    const heavy=kind==='power',repeat=kind==='speed';
    const color=heavy ? '#ffc341' : repeat ? '#56e5ff' : '#ff5530';
    c.lineJoin=c.lineCap='round';
    function stroke(d,color,width){
      c.strokeStyle=color;c.lineWidth=width;c.stroke(new Path2D(d));
    }
    glow(c,['#14080292','#28181050','#14090200'],68);
    stroke('M-35 27L35 27M0 -28L0 57','#361805',18);
    stroke('M-35 27L35 27M0 -28L0 57','#b9511b',9);
    for(const x of [-39,39]){
      c.fillStyle='#1f1111';c.fillRect(x-8,7,16,39);
      c.fillStyle='#c06e2d';c.fillRect(x-5,10,10,32);
      c.fillStyle='#ffc453';c.fillRect(x-5,18,10,7);
    }
    stroke('M-61 -4L0 33L61 -4','#382823',4);
    const arm='M-61 -4Q-38 -37 0 -25Q38 -37 61 -4';
    stroke(arm,'#371804',heavy ? 24 : 18);
    stroke(arm,'#c57025',heavy ? 16 : 10);
    stroke(arm,'#ffe289',4);
    for(const x of repeat ? [-9,9] : [0]){
      c.save();c.translate(x,0);
      stroke('M0 -49V31','#231a12',heavy ? 18 : 12);
      stroke('M0 -49V31',color,heavy ? 10 : 6);
      const head=new Path2D('M0 -71L-13 -38L0 -43L13 -38Z');
      c.lineWidth=4;c.strokeStyle='#351704';c.stroke(head);
      c.fillStyle=color;c.fill(head);
      c.fillStyle='#fff9df';c.fill(new Path2D('M0 -69L-10 -41L0 -45Z'));
      c.restore();
    }
  });
}

function arrow(flame,trailColor,head){
  return tile(24,150,c=>{
    const color=trailColor ?? (flame ? '#ff8528' : '#ffbe21');
    const trail=c.createLinearGradient(0,-66,0,75);
    trail.addColorStop(0,'#fff7d6');trail.addColorStop(.22,color+'a8');trail.addColorStop(1,color+'00');
    c.fillStyle=trail;
    c.beginPath();c.moveTo(-6,-60);c.lineTo(0,75);c.lineTo(6,-60);c.fill();
    c.fillStyle='#fff8cb';
    c.beginPath();c.moveTo(-2,-62);c.lineTo(0,56);c.lineTo(2,-62);c.fill();
    c.fillStyle=head ?? (flame ? '#ffb236' : '#39261a');
    c.fillRect(-1,-66,2,37);
    c.beginPath();c.moveTo(0,-74);c.lineTo(-6,-61);c.lineTo(6,-61);c.fill();
    c.fillStyle='#fffbd6';c.fillRect(-.7,-62,1.4,27);
    if(flame){
      c.translate(0,-62);
      glow(c,['#fffbe4','#ffc45d','#ff550000'],12);
    }
  });
}

// All animation frames and lighting accents are cached once per session.
export function createArt(refresh){
  const art={
    actors:[],siege:[],gear:[],ready:false,horn:horn(),border:border(),reinforcement:reinforcement(),
    shadow:tile(96,96,c=>glow(c,['#120800bb','#25100866','#25100800'],48)),
    stave:tile(24,68,c=>{
      c.fillStyle='#542007';c.fillRect(-10,-32,20,64);
      c.fillStyle='#b25a1f';c.fillRect(-8,-31,15,59);
      c.fillStyle='#ffa943';c.fillRect(-8,-31,3,59);
      c.fillStyle='#382f27';c.fillRect(-11,14,22,9);
      c.fillStyle='#dec291';c.fillRect(-11,14,22,3);
    }),
    embers:tile(96,96,c=>glow(c,['#ffefae','#ff872aae','#ff5b0030','#d62c0000'],48)),
    fire:tile(96,96,c=>{
      glow(c,['#ffd387','#f5682ab2','#f5270000'],48);
      const fire=c.createLinearGradient(0,-42,0,39);
      fire.addColorStop(0,'#ff5d1300');fire.addColorStop(.55,'#ff7a0c');fire.addColorStop(1,'#fff6ca');
      c.fillStyle=fire;
      c.fill(new Path2D('M-8 36Q-33 15 -13 -13L-7 5Q3 -16 -1 -45Q33 -9 15 12L23 5Q22 38 -8 36'));
    }),
    flare:tile(80,80,c=>{
      glow(c,['#fff3bc','#ffa45186','#ff490000'],40);
      c.fillStyle='#fff4cd';
      c.fill(new Path2D('M1 -39L4 -4L31 -17L7 1L37 20L4 6L0 39L-4 5L-32 26L-8 0L-34 -25L-4 -6Z'));
    }),
    dust:tile(80,80,c=>glow(c,['#75401cd4','#b36a36a8','#ddbb7d66','#f6e3aa00'],40)),
    violet:tile(96,96,c=>glow(c,['#fff4ff','#ca68fbce','#7720e942','#42048b00'],48)),
    azure:tile(96,96,c=>glow(c,['#ddffff','#4feaffbc','#2582ef58','#0246b800'],48)),
    artillery:{power:artillery('power'),speed:artillery('speed'),pierce:artillery('pierce')},
    arrow:arrow(false),torch:arrow(true),bolt:arrow(false,'#00d9ff','#124369'),
    heavy:arrow(false,'#ffb916','#82210e'), lance:arrow(false,'#ff5829','#771821')
  };
  let remaining=4,actorSheet;
  const load=(url,onload)=>{
    const img=new Image();
    img.onload=()=>{
      onload(img);
      if(!--remaining){
        art.guard=guard(art,actorSheet);
        actorSheet=null;
        art.ready=true;
        refresh();
      }
    };
    img.src=url;
  };
  for(const [sheet,key] of [[actors,'actors'],[siege,'siege']]){
    load(sheet.url,img=>{
      for(let i=0;i<8;i++) art[key].push(stamp(sheet,img,i));
      if(sheet===actors) actorSheet=img;
      if(sheet===siege) art.warlord=warlord(img);
    });
  }
  load(gear.url,img=>{
    for(let i=0;i<4;i++) art.gear.push(tile(84,84,c=>{
      c.beginPath();c.arc(0,0,42,0,Math.PI*2);c.clip();
      gear.draw(c,img,i,-42,-42,84,84);
    }));
  });
  load('games/skyfleet/bridge.webp',img=>{art.bridge=img;});
  return art;
}
