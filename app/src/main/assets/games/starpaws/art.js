// The cover, guide, builder and cached game sprites share the same vector paths.
const ink='#271943', milk='#fff9eb', gold='#ffb347', coral='#ff5869';
const circle=(x,y,r)=>`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`;
const star='M50 1Q56 43 96 50Q56 56 50 99Q44 56 4 50Q44 43 50 1Z';
function astronaut(aim=false){
  const eyeY=aim ? 29 : 39;
  return [
    // Tail, life-support pack and pressure suit.
    [gold,'M39 71C23 93 16 75 13 65Q8 56 2 64C2 85 21 101 45 84Z',3],
    [milk,'M4 68Q6 60 12 67L14 73L6 75Z'],
    ['#c36330','M11 83L16 77L20 80L16 87Z'],
    ['#597de1','M23 54Q18 54 18 60V76Q18 82 29 81H44V55Z',3],
    [milk,'M34 59L72 59L75 78L87 88Q90 100 75 97L62 87H44L36 97Q22 99 23 89L32 77Z',3.4],
    ['#83b5df','M36 67L72 67L70 81L77 89L63 84H43L29 93L36 80Z'],
    ['#405c9c','M24 90L34 95L31 97L25 95ZM76 95L86 90L85 95L81 97Z'],
    [milk,'M37 61Q21 63 15 50Q5 46 6 57Q13 74 34 74M70 63Q84 60 88 49Q96 46 98 54Q96 69 75 74',3],
    ['#53b4d8','M13 64L20 55L24 60L18 68ZM84 59L93 64L89 68L80 63Z'],
    [ink,'M40 69H66V83H40Z'],
    ['#52e5fc','M43 72H55V79H43Z'],
    [coral,circle(60,75,2.5)],
    // Helmet rim, padded headset and gold visor seal.
    [milk,circle(51,36,34),3.5],
    ['#a3c3e8','M19 36Q25 63 52 64Q80 62 84 30Q85 70 50 70Q19 66 19 36Z'],
    ['#2d376d',circle(51,36,30.2),2],
    ['#479fcd',circle(51,36,28.4)],
    ['#253069',circle(51,39,26.5)],
    [milk,'M21 32Q12 28 12 39Q12 51 22 48ZM82 31Q90 30 90 39Q90 48 81 47Z',2.6],
    ['#44e6e9','M13 36H18V44H13ZM85 35H89V43H85Z'],
    // Ears are tucked inside the glass.
    [milk,'M28 35L29 17Q29 14 33 16L43 22Q52 19 61 22L71 15Q74 14 74 19L76 34Q85 52 63 58Q52 62 39 57Q19 50 28 35Z',2.7],
    [gold,'M29 34L30 18L43 23L50 22Q47 35 27 39ZM55 22L62 23L72 17L75 34Q63 38 55 22Z'],
    ['#ff857f','M33 27L33 20L40 24ZM65 24L71 20L71 28Z'],
    ['#ec9140','M50 22H54L52 29Z'],
    ['#efcdd1','M28 46Q43 61 70 53Q40 69 28 46Z'],
    [ink,circle(42,eyeY,4.3)+circle(64,eyeY,4.3)],
    ['white',circle(43,eyeY-1.6,1.65)+circle(65,eyeY-1.6,1.65)],
    ['#ff9786',circle(34,eyeY+6,3)+circle(71,eyeY+6,3)],
    [ink,aim ? 'M50 33Q53 31 57 33L54 36ZM49 41Q54 33 59 41Q56 52 49 41Z' :
      'M51 42L57 42L54 45ZM48 46Q54 50 60 46Q56 56 48 46Z'],
    ['none',aim ? 'M32 34L25 32M33 38L26 40M72 34L78 32M72 38L78 40' :
      'M32 43L25 41M33 47L26 49M72 43L79 41M72 47L78 49',1.7],
    ['#f1ffffb5','M24 31Q26 10 50 10L44 15Q32 16 24 31ZM72 50L78 40Q79 47 72 50Z'],
    [coral,'M33 62Q51 70 72 61L71 68Q52 75 33 68Z',2.4],
    ['#ffdb66',circle(52,68,4),1.6],
    ...(aim ? [
      ['#7bebff','M41 10L45 2H57L62 10L54 14H47Z',2.4],
      ['#fffbd6',circle(51,7,4)]
    ] : [])
  ];
}

// The map and the distant sky use the same landmarks, in a 100-unit square.
export function landmark({id,light,dawn,night}){
  const pearl='#fff8dc';
  switch(id){
    case 'rock':return [
      [dawn,'M8 43L21 18L46 10L73 19L93 49L81 75L54 90L19 76Z'],
      [light,'M8 43L21 18L46 10L73 19L82 38L62 65L40 72L16 61Z'],
      ['#ffdbbc','M21 18L46 10L73 19L48 16L29 24L8 43Z'],
      [dawn,circle(36,39,11)+circle(62,28,7)+circle(56,54,5)],
      [night,circle(37,41,9)+circle(63,30,5)+circle(57,55,3)+circle(68,74,6)],
      [light,'M5 11L12 4L16 15ZM87 82L96 85L93 95L83 94Z']
    ];
    case 'relay':return [
      [light,'M1 36H38V47H62V36H99V64H62V53H38V64H1Z'],
      [night,'M4 39H35V61H4ZM65 39H96V61H65Z'],
      [dawn,'M5 40H18V60H5ZM20 40H34V60H20ZM66 40H79V60H66ZM81 40H95V60H81Z'],
      [light,'M2 49H98V51H2ZM49 7H51V78H49ZM30 10Q50 44 70 10Q50 29 30 10Z'],
      [pearl,'M40 32H60L65 48L58 69H42L35 48Z'],
      [night,circle(50,48,11)],[light,circle(50,48,8)],
      [dawn,'M43 69H57L60 77H40Z'],[light,'M45 78L50 97L55 78Z']
    ];
    case 'garden':return [
      [dawn,circle(50,52,37)],
      [light,'M13 48Q15 18 50 15Q34 30 68 24Q94 66 57 70Q35 58 13 48Z'],
      [night,'M42 75Q3 71 6 24Q43 27 42 75M45 79Q41 21 97 13Q99 60 45 79'],
      [light,'M40 72Q10 66 9 28Q17 54 40 72M46 74Q47 22 93 17Q57 47 46 74'],
      [pearl,circle(32,21,7)+circle(22,17,7)+circle(27,10,7)],['#ffbd55',circle(27,16,5)]
    ];
    case 'lava':return [
      [light,circle(50,50,40)],
      [dawn,circle(51,51,38)],
      [night,'M12 42L20 26L41 31L50 47L31 61L13 54ZM21 24L43 11L72 19L61 38L46 25ZM69 40L76 22L87 37L90 53L78 66L54 55ZM21 62L36 70L50 59L67 71L64 86L44 90L26 81Z'],
      [light,'M47 11L54 29L62 42L36 65L52 42L44 27L23 25L42 22Z']
    ];
    case 'reef':return [
      [light,'M23 51C48 63 12 75 41 91C25 71 57 67 33 50M59 54C80 68 36 80 71 98C50 77 95 66 74 49'],
      [dawn,'M46 45C66 65 27 83 53 97C39 77 76 60 57 46M76 49C106 56 75 66 89 80Q78 73 81 62Z'],
      [light,'M9 52C9 -12 91 -12 91 52Q84 64 71 53Q61 65 50 53Q40 65 28 53Q17 65 9 52Z'],
      [dawn,'M24 46Q31 2 50 11Q69 2 76 46Q50 35 24 46Z'],
      [pearl,circle(22,32,4)+circle(32,22,5)+circle(74,33,3)]
    ];
    case 'storm':return [
      [dawn,circle(50,50,39)],
      [light,'M0 48Q2 32 25 34Q46 -3 76 32Q97 32 100 52Q81 45 65 61Q43 55 34 62Q22 52 0 48Z'],
      [night,'M55 20L26 61H49L37 99L83 41H59L70 20Z'],
      [pearl,'M56 25L33 57H54L43 88L75 45H54L64 25Z']
    ];
    case 'prism':return [
      [light,'M50 0L87 36L50 100L13 36Z'],
      [dawn,'M50 0L62 42L50 100L87 36ZM50 100L13 36L37 48Z'],
      [night,'M38 45L50 100L62 42L50 31Z'],
      [pearl,'M50 0L38 45L23 36ZM50 0L63 40L71 32Z']
    ];
    case 'sun':return [
      [dawn,'M50 0L61 24L88 12L76 39L100 50L76 61L88 88L61 76L50 100L39 76L12 88L24 61L0 50L24 39L12 12L39 24Z'],
      [light,circle(50,50,29)],[pearl,circle(50,50,21)]
    ];
    default:return [
      [light,circle(50,50,32)],
      [dawn,'M20 62Q60 79 81 41Q84 76 53 82Q30 82 20 62Z'],
      [pearl,'M21 39C-39 65 139 65 79 39C150 71 -50 71 21 39Z'],
      ...(id==='ice' ? [[light,'M23 34C-54 63 154 63 77 34C164 68 -64 68 23 34Z']] : [])
    ];
  }
}

const terrain={
  rock:[
    ['#996775','M3 9L9 20L24 29L48 27L63 34L85 26L97 10Z',2],
    ['#604462','M11 19L29 25L43 22L67 30L92 15L85 26L63 33L48 26L24 28Z'],
    ['#d79171',circle(30,18,6)+circle(69,21,5)+circle(54,17,3)],
    ['#694355',circle(31,17,5)+circle(70,20,4)+circle(55,16,2)]
  ],
  ice:[
    ['#78d4ff','M4 9L18 24L23 18L30 34L42 18L50 25L59 16L74 30L96 9Z',2],
    ['#ebffff','M8 12L18 23L15 12ZM23 12L30 32L32 12ZM61 13L74 28L72 12Z'],
    ['#3f81cc','M31 31L41 15L34 14ZM74 28L91 12L78 14Z']
  ],
  relay:[
    ['#314678','M4 7H96L89 22H73L67 29H33L27 22H11Z',2],
    ['#96b4df','M7 13H23L29 20H12ZM93 13H77L71 20H88ZM33 20H67L63 26H37Z'],
    ['#69f5fd','M31 15H39V18H31ZM43 15H57V18H43ZM61 15H69V18H61Z']
  ],
  garden:[
    ['#23545e','M4 11Q13 26 24 20Q39 35 74 21Q88 26 96 11Z',2],
    ['#89ee78','M6 10Q6 23 20 28L18 16Q30 30 40 16Q41 27 58 33L54 17Q76 29 94 12Z',1.8],
    ['#ffe375',circle(31,22,4)+circle(72,18,3)]
  ],
  lava:[
    ['#743552','M3 10L15 24L36 20L54 30L64 24L83 27L97 10Z',2],
    ['#ff7333','M10 12H92L83 21L73 17L63 20L58 33L49 23L40 17L32 20L29 27L21 16L16 19Z'],
    ['#ffdf58','M17 13H84L68 15L56 24L53 17L42 15L28 19L24 15Z']
  ],
  reef:[
    ['#67479c','M5 12Q9 23 23 18Q52 37 75 17Q90 25 96 12Z',2],
    ['#ff8ac0','M11 13Q19 32 24 19Q34 27 31 14L23 17L21 13ZM56 13Q48 33 58 29L62 22Q70 29 72 24L65 17L68 13Z',1.6],
    ['#b1fffc',circle(39,19,4)+circle(81,24,3)+circle(48,28,3)]
  ],
  storm:[
    ['#a8bafd','M6 9Q3 25 26 20Q45 32 67 20Q85 30 95 10Z',2],
    ['#ffef86','M44 12L34 23L48 22L42 35L68 17L54 18L61 12Z',1.8]
  ],
  prism:[
    ['#9957df','M3 10L25 25L38 22L51 34L66 21L78 26L97 10Z',2],
    ['#ffc1ff','M8 12L25 24L21 12ZM36 13L51 33L53 12ZM66 13L78 25L75 13Z'],
    ['#593fab','M52 33L55 13H68ZM25 24L24 12H32Z']
  ],
  sun:[
    ['#f59844','M3 9L14 22L35 25L50 34L65 25L86 22L97 9Z',2],
    ['#fff086','M7 13L35 16L43 23L15 18ZM93 13L65 16L57 23L85 18ZM36 13L50 31L64 13Z'],
    [milk,circle(50,18,6)]
  ]
};
function ledge(top,side,mark='',id) {
  return [
    ...(terrain[id] ?? [
      [side,'M4 7H96L89 18L72 21L62 26L30 22L10 18Z',2],
      ['#20144c66','M10 16L24 10L33 23L41 13L63 26L71 13L83 17L90 11L85 19L62 26L29 23Z']
    ]),
    [top,'M8 1H92Q99 1 99 8Q99 13 90 13H10Q1 13 1 8Q1 1 8 1Z',1.7],
    ['#ffffffba','M8 2H91L95 4H5Z'],
    ...(mark ? [['none',mark,2.7]] : [['#fff8','M11 5H32L29 8H8ZM36 5H42L39 8H33Z']])
  ];
}
export function platforms(id){
  return {
    plain:ledge('#74ffe5','#239db2','',id),
    move:ledge('#7cdcfe','#516ac9','M33 7H67M38 4L33 7L38 10M62 4L67 7L62 10',id),
    lift:ledge('#dba6ff','#935cc5','M37 10L43 4L49 10M53 10L59 4L65 10',id),
    crack:ledge('#ff9491','#b54f76','M52 1L45 7H54L48 14L52 21',id)
  };
}

export const shapes={
  cat:astronaut(),aim:astronaut(true),
  ...platforms(),
  spring:[
    [gold,'M13 97V79H87V97Z',6],
    ['#fff7c1','M21 22H80L83 36L48 46L81 54L83 66L30 85L17 77L55 62L18 53L17 40L51 32L21 31Z',5],
    ['#ff782f','M4 30V12L11 4H89L96 12V30Z',7],
    ['#ffeb63','M8 19V12L13 8H87L92 12V19Z']
  ],
  trampoline:[
    ['#6cdfff','M6 21H18L89 84V98H75ZM91 21H80L10 84V98H25Z',5],
    ['#ff4a9d','M3 14Q5 4 12 4H88Q97 5 97 18V33Q50 63 3 33Z',6],
    ['#fff7bf','M11 13H89V24L50 34L11 24Z'],
    [ink,'M42 22L50 8L58 22Z']
  ],
  wall:[
    [ink,'M2 6L22 0H78L98 6V94L78 100H22L2 94Z'],
    ['#ff9e44','M11 8L25 2H75L89 8V92L75 98H25L11 92Z'],
    ['#873764','M25 9H75V91H25Z'],
    ['#fff58e','M13 35L50 19L87 35V44L50 29L13 44ZM13 56L50 40L87 56V65L50 50L13 65ZM13 77L50 61L87 77V86L50 71L13 86Z']
  ],
  podium:ledge('#ffe876','#ec7652','M25 7H39M61 7H75M48 7L50 5L52 7L50 9Z'),
  crown:[
    ['#ffaf32','M16 79L5 21L31 43L50 8L69 43L95 21L84 79Z',5],
    ['#ffe557','M10 29L32 51L50 13L68 51L89 29L82 61H18Z'],
    [milk,'M17 66H83V72H17Z'],
    [coral,'M50 39L59 51L50 63L41 51Z',3],
    ['#fff3a9',circle(7,20,5)+circle(50,8,6)+circle(93,20,5),3]
  ],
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
  const paths=typeof key==='string' ? shapes[key] : key;
  return paths.map(([fill,d,n])=>
    `<path fill="${fill}" d="${d}"${n ? ` stroke="${ink}" stroke-linejoin="round" stroke-linecap="round" stroke-width="${n}"` : ''}/>`).join('');
}

function rasterize(source){
  const sprites={};
  for(const [key,paths] of Object.entries(source)){
    const canvas=document.createElement('canvas');
    const h=['plain','crack','lift','move'].includes(key) ? 36 : key==='podium' ? 28 : 100;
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
  return sprites;
}

export function makeSprites(){
  const sprites=rasterize(shapes);
  const cache=new Map();
  sprites.sector=sector=>{
    const {id}=sector;
    if(!cache.has(id)) cache.set(id,rasterize({...platforms(id),landmark:landmark(sector)}));
    return cache.get(id);
  };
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
