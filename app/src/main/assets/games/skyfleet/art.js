import {atlas} from '../../shared/scene.js';

export const actors=atlas('skyfleet','actors',4,2);
export const siege=atlas('skyfleet','siege',4,2);
export const gear=atlas('skyfleet','gear',4,1);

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

function portal(color){
  return tile(256,256,c=>{
    glow(c,[color+'20',color+'55',color+'00'],128);
    c.strokeStyle=color;
    for(const r of [88,105,109]){
      c.lineWidth=r===88 ? 4 : 1.5;
      c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
    }
    c.fillStyle='#fff0be';
    for(let i=0;i<32;i++){
      c.rotate(Math.PI/16);
      c.fillRect(-1,92,2,8);
      if(i%4===0){
        c.beginPath();
        c.moveTo(0,120);c.lineTo(-5,107);c.lineTo(0,94);c.lineTo(5,107);c.fill();
      }
    }
  });
}

function arrow(flame,trailColor,head){
  return tile(24,150,c=>{
    const color=trailColor ?? (flame ? '#ff8528' : '#d0e5ff');
    const trail=c.createLinearGradient(0,-66,0,75);
    trail.addColorStop(0,'#fff7d6');trail.addColorStop(.22,color+'a8');trail.addColorStop(1,color+'00');
    c.fillStyle=trail;
    c.beginPath();c.moveTo(-5,-60);c.lineTo(0,75);c.lineTo(5,-60);c.fill();
    c.fillStyle=head ?? (flame ? '#ffb236' : '#39261a');
    c.fillRect(-1,-66,2,37);
    c.beginPath();c.moveTo(0,-74);c.lineTo(-4,-62);c.lineTo(4,-62);c.fill();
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
    actors:[],siege:[],gear:[],ready:false,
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
    portal:portal('#ffcd7f'),curse:portal('#ff5845'),ward:portal('#81c5ee'),
    sigil:portal('#aa51eb'),
    violet:tile(96,96,c=>glow(c,['#fff4ff','#ca68fbce','#7720e942','#42048b00'],48)),
    azure:tile(96,96,c=>glow(c,['#ddffff','#4feaffbc','#2582ef58','#0246b800'],48)),
    arrow:arrow(false),torch:arrow(true),
    heavy:arrow(false,'#ffb916','#82210e'), lance:arrow(false,'#31c3fc','#024b8c')
  };
  let remaining=4;
  const load=(url,onload)=>{
    const img=new Image();
    img.onload=()=>{
      onload(img);
      if(!--remaining){art.ready=true;refresh();}
    };
    img.src=url;
  };
  for(const [sheet,key] of [[actors,'actors'],[siege,'siege']]){
    load(sheet.url,img=>{
      for(let i=0;i<8;i++) art[key].push(stamp(sheet,img,i));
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
