// The cover, guide, builder and cached game sprites share the same vector paths.
const ink='#271943', milk='#fff9eb', gold='#ffb347', coral='#ff5869';
const circle=(x,y,r)=>`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`;
const star='M50 1Q56 43 96 50Q56 56 50 99Q44 56 4 50Q44 43 50 1Z';
const cat=[
  // Tail, boots and flight suit
  [gold,'M38 65C22 94 16 73 12 63C7 56 -2 63 3 74C12 98 31 97 47 82Z',3],
  [milk,'M3 74C-2 63 7 56 12 63L15 70Z'],
  [ink,'M13 79l6-6 3 4-5 6Z'],
  [milk,'M39 70Q17 90 33 96Q39 99 50 85L64 83Q78 97 84 87Q90 78 73 66L71 43H39Z',3],
  ['#7ab4dd','M39 70L47 64L70 60L74 70Q55 87 39 70'],
  ['#537cec','M41 62Q57 73 72 60L76 71Q62 83 39 74Z',2],
  [milk,'M42 58C20 55 14 44 13 54Q11 64 32 70Q37 71 43 66M71 57C82 54 85 42 92 46Q104 56 77 69L71 66',3],
  [coral,'M47 61Q29 79 8 44L18 46L15 33Q31 54 50 49Z',3],
  ['#ffb336','M17 48Q29 61 37 57Q28 56 17 48'],
  [coral,'M35 51Q27 60 39 65Q54 72 76 61Q81 55 74 49Z',2.6],
  ['#ffda53',circle(57,66,6),2],
  // Ears and head
  [milk,'M24 26L23 8Q23 -1 31 3L46 12Q56 9 67 12L82 3Q90 -2 88 11L86 27C102 54 76 60 56 60C28 60 10 51 24 26Z',3.4],
  [gold,'M25 28L25 7Q25 1 31 5L45 13L54 12Q51 29 23 33ZM60 12L67 14L82 5Q87 2 86 10L84 28Q70 31 60 12'],
  ['#ff9388','M29 21L28 9L39 15ZM73 15L84 9L82 22Z'],
  ['#e88036','M42 15L47 14L43 21ZM65 14L69 15L71 22Z'],
  ['#f1d7d7','M22 44Q37 61 77 52Q35 69 22 44'],
  [ink,circle(43,34,5.1)+circle(75,33,5.1)],
  ['#fff',circle(44,32,1.8)+circle(76,31,1.8)],
  ['#ff9e9b',circle(33,42,4)+circle(83,41,4)],
  [ink,'M53 42Q58 46 64 41Q61 54 53 42ZM55 37Q58 35 61 37L58 40Z'],
  ['none','M30 38L18 36M30 44L17 46M86 37L96 34M85 43L96 45',2]
];

function ledge(top,side,mark='') {
  return [
    [side,'M4 7H96L89 18L72 21L62 26L30 22L10 18Z',2],
    ['#20144c66','M10 16L24 10L33 23L41 13L63 26L71 13L83 17L90 11L85 19L62 26L29 23Z'],
    [top,'M8 1H92Q99 1 99 8Q99 13 90 13H10Q1 13 1 8Q1 1 8 1Z',1.7],
    ['#ffffffba','M8 2H91L95 4H5Z'],
    ...(mark ? [['none',mark,2.7]] : [['#fff8','M11 5H32L29 8H8ZM36 5H42L39 8H33Z']])
  ];
}

export const shapes={
  cat,
  plain:ledge('#74ffe5','#239db2'),
  move:ledge('#7cdcfe','#516ac9','M33 7H67M38 4L33 7L38 10M62 4L67 7L62 10'),
  lift:ledge('#dba6ff','#935cc5','M37 10L43 4L49 10M53 10L59 4L65 10'),
  spring:ledge('#ffdb55','#f27852','M36 10L42 4L48 10L54 4L60 10L66 4'),
  podium:ledge('#ffe876','#ec7652','M25 7H39M61 7H75M48 7L50 5L52 7L50 9Z'),
  crown:[
    ['#ffaf32','M16 79L5 21L31 43L50 8L69 43L95 21L84 79Z',5],
    ['#ffe557','M10 29L32 51L50 13L68 51L89 29L82 61H18Z'],
    [milk,'M17 66H83V72H17Z'],
    [coral,'M50 39L59 51L50 63L41 51Z',3],
    ['#fff3a9',circle(7,20,5)+circle(50,8,6)+circle(93,20,5),3]
  ],
  crack:ledge('#ff9491','#b54f76','M52 1L45 7H54L48 14L52 21'),
  crystal:[
    ['#ffc13b','M50 2L90 41L50 98L10 41Z',5],
    ['#ff8042','M50 91L16 42H84Z'],['#fff9c0','M50 8L17 40L50 35L68 40ZM50 35L32 42L50 79Z']
  ],
  shield:[
    ['#62efff','M50 5L90 20Q94 72 50 96Q6 72 10 20Z',5],
    ['#4087ec','M50 14L82 26Q82 71 50 86Z'],
    [milk,'M24 51L42 70L76 35L67 28L42 54L32 43Z']
  ],
  drone:[
    [coral,'M21 35L3 17L10 56L24 61M79 35L97 17L90 56L76 61',5],
    ['#ff7b93','M14 62Q9 16 50 16Q91 16 86 62L72 84L62 72L50 90L38 72L28 84Z',5],
    [ink,'M24 31L50 41L76 31L73 55Q50 75 27 55Z'],
    ['#fcff7a','M31 41L46 48Q33 60 31 41M69 41L54 48Q67 60 69 41']
  ],
  spark:[['#fff4a8',star]]
};

export function vector(key) {
  return shapes[key].map(([fill,d,n])=>
    `<path fill="${fill}" d="${d}"${n ? ` stroke="${ink}" stroke-linejoin="round" stroke-linecap="round" stroke-width="${n}"` : ''}/>`).join('');
}

export function makeSprites(){
  const sprites={};
  for(const [key,paths] of Object.entries(shapes)){
    const canvas=document.createElement('canvas');
    const h=['cat','crystal','drone','shield','spark','crown'].includes(key) ? 100 : 28;
    canvas.width=200;
    canvas.height=h*2;
    const c=canvas.getContext('2d');
    c.scale(2,2);
    c.strokeStyle=ink;
    c.lineCap=c.lineJoin='round';
    for(const [fill,d,n] of paths){
      const path=new Path2D(d);
      if(fill!=='none'){
        c.fillStyle=fill;
        c.fill(path);
      }
      if(n){
        c.lineWidth=n;
        c.stroke(path);
      }
    }
    sprites[key]=canvas;
  }
  const halo=sprites.halo=document.createElement('canvas');
  halo.width=halo.height=384;
  const c=halo.getContext('2d');
  c.translate(192,192);
  const glow=c.createRadialGradient(0,0,0,0,0,192);
  glow.addColorStop(0,'#fffbd5');
  glow.addColorStop(.38,'#ffbf545c');
  glow.addColorStop(1,'#ff9c3900');
  c.fillStyle=glow;
  c.fillRect(-192,-192,384,384);
  for(let i=0;i<14;i++){
    c.beginPath();
    c.moveTo(0,0);
    c.lineTo(-19,192);
    c.lineTo(19,192);
    c.fill();
    c.rotate(Math.PI/7);
  }
  return sprites;
}
