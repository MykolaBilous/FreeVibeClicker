import {seededRandom} from '../../random.js';

// Light, main and shaded colours for unclaimed ports and the four fleets.
export const heraldry=[
  ['#fff6db','#e0b982','#835731'],
  ['#7fe7ff','#178cf6','#074fae'],
  ['#ffa294','#ff5147','#ad2034'],
  ['#e4acff','#a958ef','#6421aa'],
  ['#fff184','#ffc327','#b95b0f']
];
const ink='#123654', tau=2*Math.PI;

function path(c,d,fill,stroke,width=1){
  const p=typeof d==='string' ? new Path2D(d) : d;
  if(fill){c.fillStyle=fill;c.fill(p);}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p);}
}
function oval(c,x,y,w,h,fill){
  c.beginPath(); c.ellipse(x,y,w,h,0,0,tau); c.fillStyle=fill; c.fill();
}
function paint(c,top,bottom,y1,y2){
  const g=c.createLinearGradient(0,y1,0,y2);
  g.addColorStop(0,top);g.addColorStop(1,bottom);
  return g;
}
export function sheet(w,h,ratio,canvas=document.createElement('canvas')){
  const width=Math.max(1,Math.round(w*ratio)), height=Math.max(1,Math.round(h*ratio));
  if(canvas.width!==width)canvas.width=width;
  if(canvas.height!==height)canvas.height=height;
  // All sheets are static sources for drawImage. Rasterize their many small
  // paths in software instead of queuing a GPU render pass per sprite.
  const c=canvas.getContext('2d',{willReadFrequently:true});
  c.setTransform(width/w,0,0,height/h,0,0);c.lineJoin=c.lineCap='round';
  return c;
}

// A softly engraved compass and skerries sit below the playable islands.
function compass(c,x,y,r){
  c.save();c.translate(x,y);c.scale(r/48,r/48);
  c.globalAlpha=.3;
  for(const radius of [31,34,39]){
    c.beginPath();c.arc(0,0,radius,0,tau);
    c.strokeStyle='#ceffff';c.lineWidth=radius===34?2:.9;c.stroke();
  }
  for(let i=0;i<32;i++){
    path(c,'M0 -36v2',null,'#ceffff',1.2);
    if(i%4===0){
      const k=i%8===0?48:26;
      path(c,'M0 0L-7 -7L0 -'+k+'L7 -7Z','#caf7ee');
      path(c,'M0 0V-'+k+'L7 -7Z','#095777');
    }
    c.rotate(tau/32);
  }
  oval(c,0,0,4,4,'#eafff4');
  c.restore();
}

export function sea(c,w,h,seed,ports,k){
  const rand=seededRandom(seed);
  // Bound decorative work on large monitors independently of CSS resolution.
  const area=Math.min(w*h,480000);
  const scale=Math.sqrt(w*h/area);
  c.fillStyle=paint(c,'#125680','#0d6087',0,h);
  c.fillRect(0,0,w,h);
  const glow=c.createRadialGradient(w*.48,h*.47,0,w*.5,h*.5,Math.max(w,h)*.68);
  glow.addColorStop(0,'#24c4be');glow.addColorStop(.63,'#0996ad');glow.addColorStop(1,'#05678e00');
  c.fillStyle=glow;c.fillRect(0,0,w,h);
  for(let i=0;i<area/3600;i++){
    const x=rand(w),y=rand(h);
    oval(c,x,y,(14+rand(90))*scale,(4+rand(19))*scale,i%2?'#105d830c':'#98ffff09');
  }
  // Broken ripples and pinpricks of sunlight.
  c.save();c.scale(scale,scale);
  for(let i=0;i<area/440;i++){
    const x=rand(w)/scale,y=rand(h)/scale;
    c.fillStyle=i%7?'#bbffff33':'#e6ffff94';
    c.fillRect(x,y,rand(10)+1,rand(2)+.5);
    if(i%4===0)c.fillRect(x+5,y-3,rand(15)+2,1);
    if(i%20===0)path(c,'M'+x+' '+y+'l1 -4 1 4 3 1 -3 1 -1 4 -1 -4 -3 -1Z','#dcffffb0');
  }
  c.restore();
  const clear=(x,y,r)=>ports.every(p=>Math.hypot(p.x-x,p.y-y)>r+55*k);
  const rose=Math.min(52,w*.1,h*.1);
  for(const [x,y] of [[w*.85,h*.76],[w*.16,h*.28],[w*.84,h*.26],[w*.22,h*.69]]){
    if(clear(x,y,rose)){compass(c,x,y,rose);break;}
  }
  for(let i=0;i<area/14500;i++){
    const x=rand(w),y=rand(h);
    if(!clear(x,y,20))continue;
    c.save();c.translate(x,y);c.scale(k,k);
    if(i%3===0){
      for(let j=0;j<3;j++){
        c.translate(j===2?12:-8,6);
        path(c,'M-4 -2Q-1 -2 0 1Q2 -2 5 -2',null,'#ecffffcf',1.5);
      }
    }else{
      oval(c,0,0,19,6,'#46ebd780');oval(c,-1,1,14,4,'#dbffefba');
      path(c,'M-10 0L-6 -6 1 -9 7 -4 11 1 2 3 -5 2Z','#37617a');
      path(c,'M-10 0L-6 -6 1 -9 4 -6 -1 -1Z','#98b697');
      oval(c,13,1,3,2,'#5b8792');
    }
    c.restore();
  }
}

function palm(c,x,y,scale){
  c.save();c.translate(x,y);c.scale(scale,Math.abs(scale));
  oval(c,2,0,7,2,'#3663446b');
  path(c,'M-2 0Q-2 -8 5 -15L6 -14Q1 -6 2 0Z','#bc7035','#613c24',1.2);
  path(c,'M5 -14Q-3 -22 -8 -12Q-2 -15 3 -13Q-5 -13 -4 -5Q0 -10 5 -12Q12 -11 13 -6Q15 -11 9 -14L17 -13Q14 -20 7 -16Q9 -21 14 -21Q5 -24 5 -14Z','#1ea958','#135644',1.4);
  path(c,'M-7 -13Q-2 -19 4 -14L-1 -15ZM7 -15Q11 -19 16 -14Z','#bff25d');
  c.restore();
}

function lighthouse(c,owner){
  const [light,main,shade]=owner ? heraldry[owner] : ['#ffe28d','#e88c37','#865033'];
  // Broad diagonal bands, with a common highlight and shadow across the curved face.
  path(c,'M-15 2L-8 -32H8L15 2Q0 7 -15 2Z','#fff6da',ink,2.4);
  path(c,'M-9 -23L8 -30 10 -22 -11 -15ZM-12 -8L11 -17 13 -9 -13 1Z',main);
  path(c,'M2 -31L7 -31 14 1 5 3Z','#42244955');
  path(c,'M-6 -29L-4 -29 -8 0 -11 0Z','#fff9c475');
  path(c,'M-2 -18v-4M-4 3v-7a4 4 0 0 1 8 0v7Z',ink,ink,1.6);
  path(c,'M-2 2v-5a2 2 0 0 1 4 0v5Z','#bd6736');
  path(c,'M-16 -35H16L11 -28Q0 -25 -11 -28Z',shade,ink,2);
  path(c,'M-16 -36H16V-33H-16Z','#ffc657',ink,1.5);
  path(c,'M-9 -36V-46H9V-36Z','#ffc737',ink,2);
  path(c,'M-12 -46Q-9 -52 0 -55Q9 -52 12 -46Z',main,ink,2);
  path(c,'M-8 -47Q-6 -51 0 -53L-3 -47Z',light);
  path(c,'M-14 -36v-5M14 -36v-5M-14 -41h5M9 -41h5M-4 -46v10M4 -46v10',null,ink,1.5);
  oval(c,0,-55,2.5,2.5,ink);oval(c,0,-55,1.5,1.5,'#ffce48');
  // Keep a visible lamp even when the sweeping light is turned away.
  oval(c,0,-41,3.5,4,'#ffffcf');
}

function turret(c,x,y,scale,[light,main,shade]){
  c.save();c.translate(x,y);c.scale(scale,scale);
  path(c,'M-8 0V-20H8V0Q0 3 -8 0Z',paint(c,'#fff9dc','#f1c87d',-16,2),ink,2.1);
  path(c,'M2 -18H7V0H3ZM-7 -20H7V-15L-7 -17Z','#91503185');
  path(c,'M-2 -12a2 2 0 0 1 4 0v5h-4Z',ink);
  path(c,'M-8 -4h3m7 -3h3m-9 -8h-3',null,'#c58d5a',1.4);
  path(c,'M-10 -19Q-4 -24 0 -33Q4 -24 10 -19Q0 -16 -10 -19Z',main,ink,2.1);
  path(c,'M0 -30L2 -20 8 -20Z',shade);
  path(c,'M-6 -21L-1 -28 -3 -21Z',light);
  path(c,'M-8 -19Q-2 -18 5 -19',null,'#ffdf77',1.2);
  c.restore();
}

function fort(c,owner){
  const colors=heraldry[owner];
  path(c,'M0 -34V-56',null,ink,2.5);
  oval(c,0,-56,2.5,2.5,ink);oval(c,0,-56,1.6,1.6,'#ffe269');
  turret(c,0,0,1.18,colors);
  // A crenellated curtain wall between two lower turrets.
  path(c,'M-21 1V-15H-9V-12H-4V-15H4V-12H9V-15H21V1Z','#ffedbd',ink,1.9);
  path(c,'M-14 -9H14V0H-14Z','#d49158');
  for(const x of [-18,18])turret(c,x,2,.86,colors);
  path(c,'M-7 3V-4a7 7 0 0 1 14 0v7Z','#ffe099',ink,1.5);
  path(c,'M-4 3V-4a4 4 0 0 1 8 0v7Z',ink);
  path(c,'M-3 1L-6 6H6L3 1Z','#bf703a',ink,1.3);
  path(c,'M-3 4H3',null,'#ffe0a2',1);
}

function village(c,mirror){
  c.save();
  if(mirror)c.scale(-1,1);
  // Fishing cottages. The lower boathouse has a striped canvas awning.
  path(c,'M-18 1V-16H8V1Z','#ffeba8',ink,1.8);
  path(c,'M-5 -16H8V1H-5Z','#c8793e');
  path(c,'M-22 -13L-11 -27 0 -13Z','#fff4cb',ink,1.6);
  path(c,'M-11 -27H4L14 -13H0Z',paint(c,'#fff287','#e28728',-27,-13),ink,1.8);
  path(c,'M-20 -14L-11 -25 -2 -14M-3 -24L4 -16M2 -24L9 -16',null,'#d98735',1.7);
  path(c,'M-14 0V-8a3 3 0 0 1 6 0v8ZM-13 -16h4v-3h-4Z',ink);
  path(c,'M1 3V-10H21V3Z','#ffdda0',ink,1.8);
  path(c,'M6 3V-7H16V3Z',ink);
  path(c,'M-3 -9L3 -17H19L24 -9Q21 -6 18 -9Q15 -6 11 -9Q7 -6 4 -9Q1 -6 -3 -9Z','#fff5c5',ink,1.5);
  path(c,'M7 -16H11V-9Q7 -6 4 -9ZM15 -16H19L23 -9Q21 -7 18 -9Z','#d9743c');
  c.restore();
}

function dock(c,side){
  c.save();c.scale(side,1);
  oval(c,42,25,15,5,'#095d8361');
  path(c,'M20 16L28 10 53 22 43 30Z','#854429',ink,1.6);
  path(c,'M20 14L28 8 53 20 43 27Z','#f9bc62','#754124',1.6);
  path(c,'M24 16l8 -6m-3 8 8 -6m-3 9 8 -6m-3 9 8 -6',null,'#a8582b',1.3);
  for(const [x,y] of [[25,16],[44,27],[51,21]]){
    path(c,'M'+x+' '+y+'v-6',null,'#64392e',4);
    oval(c,x,y-6,2,1.3,'#ffdfa1');
  }
  c.restore();
}

// Sample the fabric wave once per pose, with the luff fixed to the mast.
const poses=12;
function pennant(c,owner,phase){
  const [light,main,shade]=heraldry[owner];
  const wave=x=>Math.sin(phase-x*.25)*(x/10)-1.3*Math.sin(x*.27);
  const cloth=new Path2D();
  for(let x=0;x<=24;x+=2)cloth.lineTo(x,wave(x));
  cloth.lineTo(19,6+wave(19));
  for(let x=24;x>=0;x-=2)cloth.lineTo(x,12+wave(x));
  cloth.closePath();
  path(c,cloth,paint(c,light,main,0,5),ink,1.9);
  c.clip(cloth);
  path(c,'M13 0L24 0 18 6 27 17 13 14Q19 7 13 0Z',shade);
  c.translate(7,6+wave(7));
  path(c,'M0 -4L1 -1 4 0 1 1 0 4 -1 1 -4 0 -1 -1Z','#fffee4');
}

export function harborMotion(){
  const flags=sheet(28*poses,22*(heraldry.length-1),2);
  for(let owner=1;owner<heraldry.length;owner++){
    for(let i=0;i<poses;i++){
      flags.save();flags.translate(28*i+2,22*(owner-1)+5);
      pennant(flags,owner,i*tau/poses);
      flags.restore();
    }
  }
  const lamp=sheet(86,32,2);
  lamp.translate(43,16);
  const beam=lamp.createRadialGradient(0,0,2,0,0,42);
  beam.addColorStop(0,'#ffffcb');beam.addColorStop(1,'#ffec7000');
  path(lamp,'M-42 -9L0 -2 42 -9V9L0 2 -42 9Z',beam);
  const halo=lamp.createRadialGradient(0,0,2,0,0,16);
  halo.addColorStop(0,'#fffdc5');halo.addColorStop(1,'#ffe56100');
  oval(lamp,0,0,16,16,halo);
  path(lamp,'M0 -9L2 -2 11 0 2 2 0 9 -2 2 -11 0 -2 -2Z','#fff');
  return (c,x,y,k,island,time,i)=>{
    if(island.beacon){
      const sweep=.68+.32*Math.cos(time*3);
      c.drawImage(lamp.canvas,x-43*k*sweep,y-57*k,86*k*sweep,32*k);
    }else if(island.owner){
      const pose=(Math.floor(time*15)+i*5)%poses;
      c.drawImage(flags.canvas,56*pose,44*(island.owner-1),56,44,x-2*k,y-59*k,28*k,22*k);
    }
  };
}

export function islandSprite(seed,owner,beacon){
  const c=sheet(136,136,2);
  c.translate(68,68);
  const rand=seededRandom(seed);
  const coast=new Path2D();
  const phase=rand(628)/100;
  for(let i=0;i<52;i++){
    const a=i*tau/52;
    const r=45+Math.sin(3*a+phase)*4+Math.cos(5*a+phase)*3+rand(6);
    coast.lineTo(r*Math.cos(a),r*Math.sin(a)*.61);
  }
  coast.closePath();
  function layer(scale,y,color,stroke,width){
    c.save();c.translate(0,y);c.scale(scale,scale);path(c,coast,color,stroke,width);c.restore();
  }
  layer(1.21,9,'#57ebda55','#97fff96e',1);
  layer(1.1,9,'#77f5dc','#e8fff7',1.5);
  layer(1,11,'#6d4638','#205069',2);
  layer(1,7,'#d79449');
  layer(1,3,'#ffda7b','#fff1ac',1.6);
  layer(.84,0,'#96bf43');
  layer(.81,-3,paint(c,'#d8f456','#63bd43',-18,20));
  for(let i=0;i<22;i++){
    const x=rand(60)-30,y=rand(19)-9;
    oval(c,x,y,rand(3)+1,1,i%2?'#ffed7f':'#459852');
  }
  for(const side of [-1,1]){
    const x=side*(28+rand(7));
    palm(c,x,rand(10)-2,side*(.74+rand(50)/100));
    if(rand(2))palm(c,x-side*6,rand(5)+2,-side*.66);
    oval(c,x,13,5,3,'#ab783b');oval(c,x-1,12,4,2,'#ead58d');
  }
  dock(c,seed%2 ? -1 : 1);
  oval(c,3,2,28,6,'#41311158');
  if(beacon)lighthouse(c,owner);
  else if(owner)fort(c,owner);
  else village(c,rand(2));
  return c.canvas;
}

export function shipSprite(owner){
  const c=sheet(28,20,2);
  const [light,main,shade]=heraldry[owner];
  c.translate(16,10);
  path(c,'M5 -2Q0 -5 -16 -7L-10 -3 -15 -2 -9 0 -16 6Q-4 6 5 2Z','#d0ffff91');
  path(c,'M5 -3Q0 -6 -11 -7M5 3Q-3 7 -12 7',null,'#eaffffcb',1.2);
  path(c,'M-7 -4Q1 -7 10 0Q1 7 -7 4Z','#ffc87b',ink,1.8);
  path(c,'M-4 -7Q3 -6 6 0Q3 6 -4 7Q-1 0 -4 -7Z',main,'#fffbe5',1.4);
  path(c,'M-2 -5Q2 -4 5 0L-1 -1Z',light);
  path(c,'M-2 5L5 0 -1 2Z',shade);
  return c.canvas;
}
