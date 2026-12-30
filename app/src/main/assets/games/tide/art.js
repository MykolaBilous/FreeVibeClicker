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
export function sheet(w,h,ratio){
  const canvas=document.createElement('canvas');
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  const c=canvas.getContext('2d');
  c.scale(ratio,ratio);c.lineJoin=c.lineCap='round';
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
  c.fillStyle=paint(c,'#125680','#0d6087',0,h);
  c.fillRect(0,0,w,h);
  const glow=c.createRadialGradient(w*.48,h*.47,0,w*.5,h*.5,Math.max(w,h)*.68);
  glow.addColorStop(0,'#24c4be');glow.addColorStop(.63,'#0996ad');glow.addColorStop(1,'#05678e00');
  c.fillStyle=glow;c.fillRect(0,0,w,h);
  for(let i=0;i<w*h/3600;i++){
    const x=rand(w),y=rand(h);
    oval(c,x,y,14+rand(90),4+rand(19),i%2?'#105d830c':'#98ffff09');
  }
  // Broken ripples and pinpricks of sunlight.
  for(let i=0;i<w*h/440;i++){
    const x=rand(w),y=rand(h);
    c.fillStyle=i%7?'#bbffff33':'#e6ffff94';
    c.fillRect(x,y,rand(10)+1,rand(2)+.5);
    if(i%4===0)c.fillRect(x+5,y-3,rand(15)+2,1);
    if(i%20===0)path(c,'M'+x+' '+y+'l1 -4 1 4 3 1 -3 1 -1 4 -1 -4 -3 -1Z','#dcffffb0');
  }
  const clear=(x,y,r)=>ports.every(p=>Math.hypot(p.x-x,p.y-y)>r+55*k);
  const rose=Math.min(52,w*.1,h*.1);
  for(const [x,y] of [[w*.85,h*.76],[w*.16,h*.28],[w*.84,h*.26],[w*.22,h*.69]]){
    if(clear(x,y,rose)){compass(c,x,y,rose);break;}
  }
  for(let i=0;i<w*h/14500;i++){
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
function lighthouse(c,main,shade){
  path(c,'M-13 0L-7 -32H7L13 0Z','#fff5d8',ink,2);
  path(c,'M-9 -22L9 -26 10 -18 -10 -14ZM-12 -7L11 -12 12 -4 -13 0Z',main);
  path(c,'M3 -32L7 -31 13 0H5Z','#6224404f');
  path(c,'M-10 -32H10V-35H7V-44H-7V-35H-10Z','#ffe555',ink,2.2);
  path(c,'M-10 -44L0 -52 10 -44Z',main,ink,1.8);
  path(c,'M0 -44V-34M-7 -35H7',null,ink,1.6);
  path(c,'M-17 -32H17L13 -28H-13Z',shade,ink,1.7);
  oval(c,0,-52,2,2,'#ffd94b');
  path(c,'M-9 -41L-28 -46 -28 -34 -9 -38ZM9 -41L28 -46 28 -34 9 -38Z','#fff5a294');
}
function fort(c,owner){
  const [light,main,shade]=heraldry[owner];
  // Corner turrets, a stone keep and a large swallowtail.
  path(c,'M-17 0V-17L-11 -22H12L18 -17V0Z','#dfae75',ink,2);
  path(c,'M-8 -2V-26H8V-2Z','#fff3cc',ink,2);
  path(c,'M3 -24H8V-2H3Z','#cb8b55');
  path(c,'M0 -30V-50',null,ink,2.1);
  path(c,'M0 -49Q8 -53 23 -48L18 -43 22 -38Q12 -41 0 -37Z',main,ink,1.8);
  path(c,'M1 -48Q9 -52 20 -48L15 -46 1 -45Z',light);
  oval(c,0,-50,2,2,'#ffe088');
  path(c,'M-11 -25L0 -36 11 -25Z',main,ink,2);
  path(c,'M0 -34L2 -26 9 -26Z',shade);
  for(const x of [-15,15]){
    c.save();c.translate(x,0);
    path(c,'M-6 0V-16H6V0Z','#fff2cb',ink,1.8);
    path(c,'M3 -15H6V0H3Z','#cc8f5d');
    path(c,'M-8 -15L0 -25 8 -15Z',main,ink,1.8);
    path(c,'M0 -23L2 -16 6 -16Z',shade);
    path(c,'M0 -11V-7',null,ink,2.5);
    c.restore();
  }
  path(c,'M0 -21v4M-4 -1v-6a4 4 0 0 1 8 0v6',ink,ink,2);
}

export function islandSprite(seed,owner,beacon){
  const c=sheet(136,136,2);
  c.translate(68,68);
  const rand=seededRandom(seed), [,main,shade]=heraldry[owner];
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
  oval(c,0,0,23,6,'#41311158');
  if(beacon)lighthouse(c,owner?main:'#ef4932',shade);
  else if(owner)fort(c,owner);
  else{
    path(c,'M-14 2V-13H13V2Z','#fff1bf',ink,1.8);
    path(c,'M-18 -12L-6 -23H9L17 -12Z','#c38647',ink,2);
    path(c,'M-18 -12L-6 -23 3 -12Z','#ffcb67',ink,1.4);
    path(c,'M-8 0v-6h5v6M4 -8h5v4H4Z',ink);
  }
  return c.canvas;
}

export function shipSprite(owner){
  const c=sheet(28,20,2);
  const [light,main,shade]=heraldry[owner];
  c.translate(16,10);
  path(c,'M-4 -3L-16 -5 -11 -1 -16 2 -14 4 -3 3Z','#f0ffff9e');
  path(c,'M-5 -4Q2 -6 10 0Q2 6 -5 4Z',shade,ink,1.6);
  path(c,'M-4 -6Q4 -5 6 0Q4 5 -4 6Q0 0 -4 -6Z',main,'white',1.3);
  path(c,'M-2 -4L4 0H0Z',light);
  return c.canvas;
}
