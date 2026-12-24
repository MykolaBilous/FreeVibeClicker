// Rasterize the illustrated parts once. The flight loop moves these bitmaps,
// including the propellers, independently of the track and camera.
function sprite(size,paint){
  const image=document.createElement('canvas');
  image.width=image.height=size;
  const c=image.getContext('2d');
  c.scale(size/100,size/100);
  c.translate(50,50);
  c.lineJoin=c.lineCap='round';
  function fill(shape,color,line,width){
    c.fillStyle=color;
    c.fill(shape);
    if(line){
      c.strokeStyle=line;
      c.lineWidth=width;
      c.stroke(shape);
    }
  }
  const path=(d,...args)=>fill(new Path2D(d),...args);
  function oval(x,y,rx,ry,...args){
    const shape=new Path2D();
    shape.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    fill(shape,...args);
  }
  function gradient(y1,y2,...colors){
    const g=c.createLinearGradient(0,y1,0,y2);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function pair(paint){
    for(const sign of [-1,1]){
      c.save();
      c.scale(sign,1);
      paint();
      c.restore();
    }
  }
  paint({c,path,oval,gradient,pair});
  return image;
}

const navy='#102d59',plum='#441c41',gold='#ffc63d',cream='#fff7b7';
function airship({c,path,oval,gradient,pair}){
  oval(0,12,43,27,'#164d812d');
  pair(()=>{
    path('M10 -17L45 -1Q49 2 44 13L16 20Z',gradient(-16,20,'#fffcd0','#ffca3f','#e87e13'),navy,3.4);
    path('M23 -8L43 0V5L23 2ZM18 10L43 7L40 12L18 16Z','#fff8c2');
    path('M10 19L27 29L29 40L7 36Z','#ffb123',navy,3);
    oval(31,8,6,14,gradient(-6,21,'#fff4a1','#eb831a','#893737'),navy,2.6);
    path('M26 7H36V12H26Z',navy);
  });
  const silk=c.createRadialGradient(-8,-20,1,3,0,38);
  ['#f3fffc','#65f5ff','#07a9ef','#1058be','#102d59'].forEach((v,i)=>silk.addColorStop(i/4,v));
  oval(0,-5,25,39,silk,navy,3);
  pair(()=>{
    path('M2 -42C22 -34 22 16 4 32C25 18 26 -29 2 -42','#1461acb5');
    path('M0 -42Q14 -21 8 10Q13 -23 0 -42','#ddfffb');
  });
  path('M-21 -25Q0 -36 21 -25L23 -17Q0 -26 -23 -17ZM-23 11Q0 4 23 11L20 18Q0 12 -20 18Z',
    gradient(-30,18,'#ffe577','#ffb62b','#fff293'),navy,1.7);
  oval(0,-2,11,11,navy,gold,2);
  path('M0 -11L3 -5L9 -4L4 1L5 7L0 4L-5 7L-4 1L-9 -4L-3 -5Z',cream);
  path('M0 19L9 36L0 44L-9 36Z',gold,navy,2);
  path('M-17 -33Q-12 -42 -3 -39Q-12 -36 -15 -28Z','white');
}
function pirate({path,oval,gradient,pair}){
  pair(()=>{
    path('M7 -8L45 -32L39 12L10 23Z','#a31045',plum,5);
    path('M29 -9L39 -19L34 3L24 12Z','#ffb75e');
  });
  oval(0,0,31,40,gradient(-42,40,'#ffbd67','#ff4e39','#be1540','#842042'),plum,4);
  path('M-28 -5Q0 -18 28 -5L25 20Q0 35 -25 20Z','#371a38','#ff7e39',3);
  path('M-21 -2L-4 6Q-14 19 -21 -2M21 -2L4 6Q14 19 21 -2',cream);
  path('M-10 -32L0 -20L10 -32L6 -14H-6Z',gold);
}
function dreadnought({path,oval,pair,gradient}){
  const plate=gradient(-30,36,'#ad7fb8','#62316f','#381c52','#191639');
  const red=gradient(-36,34,'#ffae53','#fb3644','#900e40');
  pair(()=>{
    path('M3 -15L45 -32L44 6L21 25L5 18Z',red,plum,2);
    path('M12 -12L45 -31L44 -26L18 -5Z',gold);
    path('M19 -6L42 -19L41 -7L18 10Z',plate,plum,1);
    oval(31,0,10,27,plate,plum,2.4);
    path('M22 -10Q31 -15 40 -10V4Q31 1 22 4Z',red,plum,1.5);
    oval(31,21,10,9,plum,gold,1.6);
    oval(31,21,6,6,'#ef363e');
    oval(31,21,3,3,cream);
    path('M16 7L21 33L14 38L9 12Z',gold,plum,2);
  });
  oval(0,-2,24,38,plate,plum,2.5);
  path('M-22 -12L-24 -34L-10 -25L0 -44L10 -25L24 -34L22 -12Z',gradient(-40,-11,cream,gold,'#d05e22'),plum,2);
  path('M0 -35L5 -24L0 -17L-5 -24Z','#ff3c38',plum,1);
  path('M-21 -12Q0 -26 21 -12L18 11L10 17L7 25H-7L-10 17L-18 11Z',gradient(-15,25,'#fff6e3','#ffb694','#be6c79'),plum,2);
  pair(()=>{
    path('M3 0L18 -7Q16 14 5 7Z',plum);
    oval(9,3,3,3,'#fc3847');
    oval(9,3,1.5,1.5,cream);
  });
  path('M0 7L4 13H-4ZM-5 26L-3 17L-2 26ZM2 26L3 17L5 26Z',plum);
}

function portal({path,oval,gradient,pair},light,dark){
  path('M-44 -22Q0 -30 44 -22V21Q0 29 -44 21Z',gradient(-26,25,light,dark,dark),navy,2);
  path('M-41 -20Q0 -28 41 -20V-10Q0 -19 -41 -10Z','#ffffff54');
  path('M-40 16Q0 25 40 16L40 20Q0 28 -40 20Z',light);
  pair(()=>{
    path('M36 -22L42 -29L48 -22V19L42 26L36 21Z',gradient(-25,24,cream,gold,'#cb6d30'),navy,2);
    path('M38 -19L42 -25V14L38 18Z',cream);
    oval(42,18,4,4,navy);
    oval(42,17,2,2,light);
    path('M38 -13H46V-8H38Z',navy);
  });
  path('M-10 -26L0 -32L10 -26L0 -19Z',gold,navy,1.8);
  path('M-5 -26L0 -30L5 -26L0 -24Z',cream);
}
function cloud({path,oval,gradient}){
  const d='M-41 10Q-54 4 -43 -5Q-40 -15 -29 -12C-29 -27 -7 -30 1 -16Q19 -24 22 -6Q35 -12 37 -4Q54 -2 46 12Q41 17 22 14Q11 23 -2 17Q-21 24 -30 13Q-38 14 -41 10Z';
  path(d,gradient(-22,21,'#fffdf0','#edffff','#d2f5ff','#a2d8fc'));
  path('M-45 9Q-39 13 -33 4Q-28 14 -19 9Q-10 14 -4 8Q10 15 19 6Q28 13 33 7Q46 12 47 3Q48 18 22 14Q11 23 -2 17Q-21 24 -30 13Q-41 15 -45 9','#94c7f281');
  oval(-16,-13,10,7,'#fffef4');
  oval(10,-10,8,5,'#fffef4');
}
function island({path,oval,gradient}){
  path('M-43 0L-31 25L-21 23L-14 35L-7 33L0 48L12 29L23 33L40 1Z',
    gradient(0,46,'#905757','#85516c','#354274'));
  path('M-38 2L-31 20L-24 10L-14 34L-20 7L-2 13L0 41L9 12L23 30L18 3Z','#c77859');
  path('M-18 5L-13 7L-9 39L-14 37Z','#8bf1ff');
  oval(0,2,44,12,'#29817c');
  oval(0,-2,45,11,'#c0e95d');
  for(const x of [-29,-19,18,27]){
    const y=Math.sin(x)*5-6;
    path('M'+x+' '+y+'l-6 4l6 -28l6 28z','#238376');
    oval(x-1,y-7,5,8,'#5dbe66');
  }
  path('M-8 4L-5 -30H5L9 4Z','#fff1b3','#915651',1.5);
  path('M-6 -18H6L7 -9H-7ZM-10 -28L0 -41L10 -28Z','#ea5039');
  path('M-4 -26H4V-20H-4Z','#344b71');
  path('M0 -39V-47L16 -44Z','#ed573c');
}

export function createArt(){
  const gate=(light,dark)=>sprite(240,c=>portal(c,light,dark));
  return {
    ship:sprite(202,airship),pirate:sprite(100,pirate),boss:sprite(392,dreadnought),
    cloud:sprite(300,cloud),island:sprite(250,island),
    add:gate('#7afbe3','#037d8b'),minus:gate('#ff9668','#c12245'),double:gate('#ffda48','#d15813'),
    charge:gate('#f194ff','#7727a5'),boost:gate('#fff172','#9e4e0e'),shield:gate('#8cefff','#2174d5'),
    rotor:sprite(56,({path,oval})=>{
      path('M0 0Q41 -21 47 0Q45 11 0 0Q-41 21 -47 0Q-45 -11 0 0',cream,navy,4);
      oval(0,0,8,8,gold);
    }),
    shieldIcon:sprite(90,({path})=>{
      path('M0 -43L39 -29Q40 24 0 45Q-40 24 -39 -29Z','#56deff','white',6);
      path('M0 -35L-31 -24Q-31 12 0 36Z','#318eff');
      path('M0 -20L7 -4L21 0L7 5L0 21L-7 5L-21 0L-7 -4Z','white');
    }),
    boostIcon:sprite(90,({path})=>path('M-4 -43L33 -43L8 -8H32L-23 45L-11 8H-33Z',gold,cream,5)),
    spark:sprite(128,({path,oval})=>{
      oval(0,0,46,46,'#ff7f382e');oval(0,0,35,35,'#ffbc4242');
      path('M0 -46L7 -8L31 -27L13 -5L48 2L8 8L25 29L4 13L0 43L-6 11L-29 31L-15 6L-47 -1L-9 -6L-24 -33L-6 -12Z',cream);
      oval(0,0,10,10,'white');
    }),
    bolt:sprite(64,({path,gradient})=>path('M0 46Q-25 -29 0 -45Q25 -29 0 46',
      gradient(-41,46,'#ffffff','#fff6ac','#ffe96600'),'#ffba38b0',3))
  };
}
