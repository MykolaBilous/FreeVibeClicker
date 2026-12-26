// Landscape plates in a 1000-unit square. Repeated motifs share a drawing
// vocabulary, but their colors, framing and silhouettes follow each story.
export function place(p,id){
  const {path:P,ellipse:E,circle:C,rect:R,at:A,clip,gradient,random:r}=p;
  const ink='#22304c',cream='#fff6ce',gold='#ffbd45',snow='#fffbf4',pine='#103e4a';
  const G=(y,end,...colors)=>gradient(0,y,0,end,...colors);
  const H=(x,end,...colors)=>gradient(x,0,end,0,...colors);
  const pick=items=>items[r(items.length)];
  const line=(d,color,width)=>P(d,null,color,width);
  const dot=(x,y,rad,col)=>C(x,y,rad,col);
  const {PI,sin,cos}=Math;
  function star(x,y,k,col=cream){
    A(x,y,k,0,()=>P('M0 -13 Q1 -1 10 0 Q1 1 0 13 Q-1 1 -10 0 Q-1 -1 0 -13Z',col));
  }
  function cloud(x,y,k,col='#fff7dfcb'){
    A(x,y,k,0,()=>{
      P('M-181 26 Q-166 15 -99 12 C-100 -23 -66 -39 -36 -25 C-20 -99 80 -83 77 -16 Q133 -29 130 10 L190 23 Q31 32 -181 26Z',col);
      line('M-125 38 L-15 38 M34 44 L85 44',col,6);
      P('M-97 12 Q-86 -14 -55 -9 Q-39 -34 -13 -20 Q-52 -17 -30 9Z','#ffc8ac77');
    });
  }
  function sky(colors,x,y,night=false){
    R(0,0,1000,1000,0,G(0,670,...colors));
    for(let i=0;i<145;i++){
      const a=r(1000),b=r(610);
      if(night){
        if(i%11===0) star(a,b,.55+r(13)*.1);
        else dot(a,b,1+r(25)*.1,pick([cream,'#b1e8ff','#ffa27d','#fffbed80']));
      }else{
        if(i%20===0) cloud(a,b,.35+r(70)*.01,'#fff8e7ae');
        else R(a,b,8+r(110),1+r(5),3,'#fff8dc36');
      }
    }
    if(x===null) return;
    for(const radius of [215,164,127,104]) dot(x,y,radius,'#ffe39723');
    dot(x,y,86,G(y-86,y+86,snow,'#ffe19d'));
    if(night) for(let i=0;i<15;i++){
      const a=r(628)/100,d=r(70);
      dot(x+cos(a)*d,y+sin(a)*d,3+r(11),'#efbd764d');
    }
  }
  function gulls(x,y){
    for(let i=0;i<6;i++) A(x+r(310),y+r(140),.33+r(70)/100,r(35)-20,()=>{
      line('M-34 -9 Q-12 -14 0 4 Q12 -13 34 -6',ink,5);
    });
  }
  function mountains(y,lit,shade,ice='#ffefda'){
    for(let i=-1;i<=4;i++){
      const x=i*245+r(130);
      A(x,y+r(150),.76+r(50)/100,0,()=>{
        P('M-386 350 L-200 167 L-170 163 L-87 62 L-69 73 L-10 -21 L0 -28 L74 47 L113 61 L202 173 L377 350Z',lit);
        P('M0 -28 L74 47 L113 61 L202 173 L377 350 L-164 350 L-83 267 L-29 184 L-45 134 L7 71Z',shade);
        P('M-142 128 L-87 62 L-69 73 L-10 -21 L0 -28 L74 47 L113 61 L161 121 L85 83 L99 121 L30 58 L46 112 L-3 40 L-48 138 L-45 89 L-105 159 L-85 108Z',ice);
        for(let j=0;j<16;j++){
          const a=r(278)-170,b=150+r(110);
          line(`M${a} ${b} L${a-24} ${b+29}`,'#fff7e42b',3+r(7));
        }
      });
    }
  }
  function hill(y,top,bottom,slope=0){
    P(`M-10 ${y} C280 ${y-155} 655 ${y+80} 1010 ${y+slope} V1010 H-10Z`,G(y-65,995,top,bottom));
  }
  function fir(x,y,k,frost=false,shade=pine){
    A(x,y,k,0,()=>{
      R(-8,-265,16,275,5,'#503446');
      for(let i=4;i>=0;i--) A(0,-300+i*52,.52+i*.18,0,()=>{
        P('M0 -36 Q-24 22 -79 54 L-52 56 L-84 78 Q-31 76 0 57 Q32 78 84 72 L53 53 L75 54 Q28 20 0 -36',shade);
        P('M0 -36 Q-23 17 -69 47 L-35 42 L-57 64 L-6 43Z','#a5e7bf36');
        if(frost) P('M0 -40 Q-25 16 -65 37 Q-73 57 -46 46 L-13 30 Q-12 48 13 29 Q58 55 61 36 Q22 9 0 -40',i%2?snow:'#c1e7ff');
      });
    });
  }
  function grove(y,color,frost=false){
    for(let i=-1;i<27;i++) fir(i*40+r(15),y+r(82),.18+r(44)/100,frost,color);
  }
  function lake(y,color,end,x){
    R(0,y,1000,1000-y,0,G(y,990,color,end));
    for(let i=0;i<165;i++){
      const a=r(1070)-80,b=y+r(1000-y);
      R(a,b,10+r(102),1+r(7),4,Math.abs(a+28-x)<(b-y)*.35+20?'#ffe29dba':pick(['#aff7f178','#f9fbff45','#243c6b44']));
    }
  }
  function leaf(x,y,k,a,c){
    A(x,y,k,a,()=>{
      P('M0 0 Q-36 -40 5 -84 Q34 -30 0 0Z',c);
      line('M0 -3 L4 -67 M3 -24 L14 -44 M3 -35 L-8 -54','#ffe99177',2);
    });
  }
  function bloom(x,y,k,color,petals=7){
    A(x,y,k,0,()=>{
      for(let j=0;j<petals;j++) A(0,0,1,360*j/petals,()=>{
        E(0,-15,petals>9?6:10,17,color);
        line('M0 -8 V-20','#fffcbe88',2.5);
      });
      dot(0,0,12,petals>9?'#6b3024':gold);
      for(let i=0;i<7;i++) dot(cos(i*.9)*7,sin(i*.9)*7,1.6,cream);
    });
  }
  function fringe(y,count,palette){
    for(let i=0;i<count;i++){
      const x=r(1040)-20,b=y+r(1010-y);
      leaf(x,b,.35+r(110)/100,r(120)-60,pick(['#317865','#75ab4c','#abc958','#174f55']));
      if(i%3===0) bloom(x,b-25,.23+r(85)/100,pick(palette));
    }
  }
  function foliage(x,y,k,shade,mid,light){
    A(x,y,k,0,()=>{
      for(let i=0;i<34;i++){
        const a=r(628)/100,d=r(166);
        const u=cos(a)*d,v=sin(a)*d*.72,s=40+r(48);
        dot(u,v,s,shade);
        dot(u-3,v-19,s*.85,mid);
        for(let j=0;j<6;j++) E(u+r(74)-38,v-33-r(34),4+r(15),4+r(6),light);
      }
    });
  }
  function sash(x,y,w,h,frame=ink,glass=gold){
    R(x-5,y-5,w+10,h+13,7,frame);
    R(x,y,w,h,4,G(y,y+h,glass,cream));
    line(`M${x+w/2} ${y} V${y+h} M${x} ${y+h*.42} H${x+w}`,frame,5);
    R(x-13,y+h+2,w+26,9,3,cream,frame,2);
    line(`M${x+5} ${y+16} L${x+12} ${y+7}`,snow,3);
  }
  function roundel(x,y,radius,frame){
    C(x,y,radius,cream,frame,7);
    C(x,y,radius*.78,G(y-radius,y+radius,'#ff8d31','#fff8b1'),frame,3);
    line(`M${x-radius} ${y} H${x+radius} M${x} ${y-radius} V${y+radius}`,frame,4);
  }
  function arch(x,y,k,color,edging=ink){
    A(x,y,k,0,()=>{
      P('M-42 0 V-109 C-42 -172 42 -172 42 -109 V0Z',color,edging,7);
      for(let j=-24;j<=24;j+=16) line(`M${j} -129 V-5`,'#2c244442',3);
      roundel(0,-104,23,edging);
      dot(27,-48,7,gold);
      R(-51,0,102,12,4,edging);
    });
  }
  function ribbon(x,y,k,color){
    A(x,y,k,0,()=>{
      line('M0 26 V-16',ink,4);
      P('M0 -16 Q14 -28 38 -17 L72 -17 L56 -4 L66 8 Q30 15 0 5Z',color,ink,2);
      dot(0,-19,5,gold);
    });
  }
  function pathHome(x,y,color,shadow){
    P(`M${x-33} ${y} C${x-110} ${y+111} 885 868 184 1010 H688 C941 840 ${x+74} ${y+80} ${x+32} ${y}Z`,G(y,995,color,shadow));
    for(let i=0;i<40;i++) E(540+r(204)-98,938+r(80),4+r(13),2+r(4),'#fff8d65e');
  }
  function house(x,y,k,color,roof,icing=false){
    A(x,y,k,0,()=>{
      const wood='#5c303b';
      R(-129,-355,53,165,3,'#c25e44',wood,5);
      R(-136,-369,67,29,7,cream,wood,4);
      P('M-150 0 V-165 L0 -309 L150 -165 V0Z',G(-275,0,color,'#ad5031'),wood,6);
      for(let i=1;i<10;i++) line(`M-145 ${-17*i} H145`,'#75313770',3);
      R(-150,-177,300,19,3,wood);
      for(const s of [-1,1]) R(s*136-7,-173,14,174,2,wood);
      P('M-181 -157 L-42 -329 L0 -354 L35 -330 L181 -157 L161 -133 L0 -297 L-158 -131Z',roof,wood,6);
      for(let i=-8;i<=8;i++){
        const x=i*20,y=Math.abs(x)*1.05-317;
        if(icing) C(x,y,9,pick(['#3dbaae','#ff7c7b',cream,gold]),snow,2);
        else line(`M${x} ${y+5} V${y-14}`,'#882c3c',3);
      }
      const snowy=id===3 || id===26;
      line('M-179 -170 L-8 -352 Q0 -361 8 -352 L179 -169',snowy?snow:'#773045',snowy?22:9);
      for(let i=-8;i<=8;i++){
        const x=i*20;
        R(x-6,Math.abs(x)*1.03-358,12,12+r(20),6,snowy?snow:'#9a263c');
      }
      if(icing) for(const s of [-140,140]) for(let i=0;i<11;i++) dot(s,-10-i*15,9,i%2?cream:'#e3425b');
      roundel(0,-228,40,wood);
      arch(0,0,1,icing?'#24978a':'#b83540',wood);
      sash(-119,-126,56,74,wood);
      sash(63,-126,56,74,wood);
      line('M-131 -153 Q-80 -111 0 -156 Q76 -113 131 -153','#205c4f',8);
      for(let j=-6;j<=6;j++){
        const a=j*21,b=-150+sin(Math.abs(j)*PI/6)*20;
        dot(a,b,5,j%2?gold:snow);
      }
    });
  }
  function snowflakes(){
    for(let i=0;i<140;i++){
      const a=r(1000),b=r(1000);
      if(i%17===0) star(a,b,1,snow);
      else dot(a,b,1+r(4),'#ffffffbe');
    }
  }

  function winter(candy){
    sky(candy?['#403169','#b75c91','#ffb991']:['#223465','#7367ae','#ffc590'],780,178,true);
    mountains(308,'#9078a4','#534688','#ffcabe');
    grove(633,'#263968',true);
    hill(712,snow,'#8da5de');
    pathHome(462,782,cream,'#f1ac92');
    if(candy){
      house(155,710,.93,'#ffc266','#cb4260',true);
      house(850,742,1.05,'#f39156','#e64d59',true);
      house(485,790,1.46,'#ffcb75','#b8425c',true);
      for(const s of [1,-1]) A(s>0?66:933,1010,s,0,()=>{
        const cane='M0 0 V-227 C0 -314 115 -316 115 -232';
        line(cane,'#992446',52);
        line(cane,snow,43);
        for(let i=0;i<8;i++) line(`M-15 ${-i*30} L15 ${-i*30-16}`,'#ee4755',17);
        line('M-4 -264 L26 -250 M27 -295 L43 -266 M70 -296 L66 -266 M109 -270 L85 -255','#ee4755',15);
      },1);
      fir(730,928,.82,true);
      for(let j=0;j<22;j++){
        const y=r(150);
        dot(730+r(54+y*.45)-27-y*.225,739+y,7,pick([gold,'#fb6360','#9ef5de']));
      }
      star(730,654,2.6,gold);
    }else{
      for(let i=0;i<10;i++) dot(294-15*i+sin(i*.7)*44,260-25*i,25+i*4,'#fff9f34c');
      fir(792,749,1.68,true);
      house(463,788,1.41,'#ffb155','#b53653');
      fir(78,936,1.85,true);
      fir(952,969,1.26,true);
      fir(190,1000,.72,true);
      for(let i=0;i<22;i++) dot(76+r(114)-57,590+r(246),7,pick([gold,'#f59072',cream]));
    }
    P('M0 915 Q151 874 377 1000 L0 1000Z M637 1000 Q879 881 1000 905 V1000Z',snow);
    snowflakes();
  }

  function boat(x,y,k){
    A(x,y,k,0,()=>{
      line('M0 0 V-158','#744251',4);
      P('M-75 -14 L-8 -143 V-14Z',cream);
      P('M5 -125 Q69 -62 60 -14 H5Z','#fc7049');
      P('M-84 -8 H78 L53 16 H-59Z','#2e375a');
      E(0,30,50,4,'#fff8dbb0');
    });
  }
  function beacon(){
    sky(['#425996','#fb8875','#ffe597'],239,366);
    mountains(475,'#b1788a','#6e628b','#f7b498');
    lake(539,'#38afb1','#163665',236);
    boat(264,666,.86);
    boat(54,580,.46);
    gulls(66,76);
    P('M257 883 L421 770 L527 625 L826 607 L1010 513 V1010 H281Z',G(602,947,'#af6558','#4d3852',ink));
    for(let i=0;i<30;i++){
      const x=290+r(695),y=838+r(148)-(x-290)*.29;
      A(x,y,.5+r(82)/100,0,()=>{
        P('M-32 12 L-11 -41 L46 -51 L29 11 L0 23Z','#40304c');
        P('M-32 12 L-11 -41 L46 -51 L-4 -31Z','#dc8061');
      });
    }
    hill(944,'#7b9952','#123a45',-298);
    P('M445 741 Q588 539 1010 505 V680 Q732 606 445 741','#8d9e51');
    house(870,608,.68,'#fff3cf','#e34445');
    A(652,649,1,0,()=>{
      const wall='M-119 0 L-70 -411 H70 L119 0Z';
      P(wall,H(-115,107,'#ffe6b8',snow,'#7e91ad'),ink,7);
      clip(wall,()=>{
        for(const y of [-375,-188]) P(`M-122 ${y} Q0 ${y+39} 122 ${y} V${y+80} Q0 ${y+123} -122 ${y+80}Z`,H(-104,102,'#fa472e','#bd2941','#741e3c'));
        for(let i=0;i<56;i++) R(r(172)-86,-r(380),8+r(18),5,2,'#99455a37');
      });
      arch(0,0,.74,'#255367');
      for(const y of [-379,-259,-145]) R(-14,y,28,50,10,ink,cream,3);
      P('M-109 -423 H109 L69 -392 H-69Z',ink);
      P('M-61 -464 L-686 -512 V-300Z','#ffefa364');
      R(-65,-512,130,90,3,ink);
      R(-55,-506,110,75,3,G(-500,-429,gold,cream));
      dot(-9,-475,47,'#fff7b163');
      star(-8,-470,3,snow);
      line('M-116 -424 V-465 H116 V-424 M-117 -442 H115',ink,5);
      for(let i=-5;i<=5;i++) line(`M${i*22} -465 V-423`,ink,4);
      P('M-84 -512 Q-54 -563 0 -564 Q63 -560 84 -512Z',H(-90,64,'#ff9646','#ac2146'),ink,6);
      line('M0 -564 V-592',ink,5);
      dot(0,-591,9,gold);
    });
    fringe(908,91,['#fb7251','#f6ac70','#fff2b8']);
  }

  function wheel(x,y,radius){
    C(x,y,radius,ink,'#171729',7);
    C(x,y,radius*.72,'#b93234',cream,5);
    for(let j=0;j<10;j++) A(x,y,radius/50,j*36,()=>line('M0 0 V-35','#fda552',5));
    dot(x,y,radius*.24,gold);
  }
  function express(){
    sky(['#19799f','#72d3e0','#ffe7b3'],222,175);
    mountains(156,'#7897b0','#315378');
    mountains(352,'#4b858b','#1e5065','#e1f8f8');
    grove(688,'#19434c');
    lake(771,'#8ddada','#207684',461);
    A(0,778,1,-5,()=>{
      for(let i=0;i<4;i++) A(i*268,0,1,0,()=>{
        P('M0 316 V0 H268 V316 H230 V170 C230 47 38 47 38 170 V316Z','#995655',ink,7);
        line('M29 310 V170 C29 35 240 35 240 170 V310','#f2ae6d',15);
        for(let j=0;j<14;j++) R(r(232),r(58),23,9,2,'#65404b80');
      });
      R(-10,-17,1080,24,2,ink);
      for(let x=7;x<1050;x+=30) R(x,-10,14,14,2,'#a77652');
      for(let i=0;i<14;i++) dot(770-i*59,-290-sin(i*.53)*41-i*9,42+i*5,'#fff3dace');
      for(const x of [-147,134]){
        R(x,-212,263,161,13,'#b93436',ink,7);
        R(x-8,-224,279,25,12,ink);
        for(let j=0;j<5;j++) sash(x+13+j*49,-189,38,67,ink,'#8fe1e3');
        R(x,-89,263,10,0,gold);
        for(const j of [51,214]) wheel(x+j,-42,26);
      }
      R(436,-238,178,176,10,'#c73734',ink,8);
      R(416,-251,211,24,9,ink);
      sash(460,-213,119,85);
      R(583,-175,268,113,26,G(-175,-57,'#316576','#1b4253',ink),ink,7);
      for(const x of [630,679,771,809]) R(x,-173,9,105,2,gold);
      R(665,-207,56,34,17,'#cf4c37',ink,5);
      P('M752 -175 L728 -283 H820 L792 -175Z',ink);
      R(722,-281,104,19,3,gold);
      C(848,-117,59,'#ce4335',ink,7);
      C(857,-119,30,cream,gold,10);
      P('M829 -62 H892 L958 -21 H816Z','#dc472f',ink,6);
      line('M416 -72 H876',gold,8);
      for(const x of [496,620,744]) wheel(x,-65,51);
      line('M493 -51 H742',ink,15);
      line('M493 -51 H742',cream,7);
    });
    for(const x of [4,116,880,968]) fir(x,1040,x===4||x===968?1.27:.59);
    fringe(971,49,[cream,'#f05f41']);
  }

  function fungus(x,y,k,home){
    A(x,y,k,0,()=>{
      P('M-184 0 Q-113 -153 -162 -301 H171 Q124 -170 185 0Z',H(-179,188,'#dd9257','#fff0ad','#ffeeca','#c98251'),'#6a3645',7);
      if(home){
        arch(-21,0,1.38,'#348374');
        roundel(102,-164,44,'#96384a');
        roundel(-105,-164,35,'#96384a');
        for(const s of [-1,1]) for(let j=0;j<5;j++) bloom(s*(63+25*j),-99+r(11),.47,j%2?'#ec5378':cream);
        R(127,-492,56,151,7,'#8a4047',ink,6);
        R(115,-505,80,33,9,'#b95047',ink,5);
      }
      E(0,-265,299,65,'#d3845a','#673148',7);
      for(let i=0;i<25;i++) line(`M${i*23-280} -261 L${i*17-208} ${-223-Math.abs(i-12)}`,'#ffefb77a',6);
      P('M-312 -262 C-252 -564 125 -682 313 -276 Q211 -236 38 -248 Q-193 -235 -312 -262Z',G(-540,-223,'#ff8d48','#e33142','#7c173b'),'#842942',9);
      for(const [u,v,s] of [[-195,-332,26],[-111,-428,42],[32,-484,20],[52,-379,48],[177,-331,28],[-75,-299,18],[240,-293,15]]){
        E(u,v,s*1.17,s,cream);
        E(u-4,v-6,s*.8,s*.63,snow);
      }
      line('M-208 -405 Q-85 -577 87 -490','#ffddb079',14);
    });
  }
  function forest(library){
    sky(['#438c77','#fff294','#dbce69'],697,372);
    for(const x of [48,171,809,983]) A(x,0,1,x<500?-5:6,()=>{
      R(-56,-100,110,1060,9,H(-64,52,'#31705d','#76a552','#295350'));
      for(let i=0;i<21;i++) R(r(90)-54,r(900),4,45+r(84),4,'#fef08f36');
    });
    hill(745,'#a7be55','#194d42');
    if(library){
      P('M375 1020 Q547 785 438 584 L100 244 L160 200 L460 424 L333 -10 H626 L622 349 L867 -10 H965 L698 426 Q534 668 769 1020Z',H(384,682,'#6c373c','#ac5e37','#663542'),ink,7);
      for(let i=0;i<25;i++){
        const x=447+r(188);
        line(`M${x} 480 Q${x-24} 743 ${x+r(85)} 987`,'#4a222d59',3+r(8));
      }
      foliage(306,34,1.55,'#206356','#449353','#a7c846');
      R(237,328,500,346,15,G(333,674,'#763c36','#b16c3c'),ink,9);
      for(let j=0;j<3;j++){
        const y=468+j*81;
        R(271,y-69,307,71,3,'#442938');
        for(let i=0;i<19;i++){
          const x=275+i*16,h=42+r(24);
          R(x,y-h,15,h,2,pick(['#ec8042','#bd3a3a','#328e89','#87af79','#ffbb61','#8f5682']),ink,1.5);
          R(x+2,y-h+8,11,4,1,cream);
          R(x+2,y-10,11,3,1,gold);
        }
        R(260,y,325,11,2,gold);
      }
      sash(603,402,92,136);
      R(168,646,638,41,9,'#aa5f38',ink,7);
      P('M140 370 L428 152 L810 354 L745 384 L434 249 L181 404Z','#155861',ink,9);
      for(let i=0;i<6;i++) line(`M${196+i*12} ${351-i*3} L443 ${174+i*12} L${782-i*15} 351`,'#7bb583',3);
      C(443,301,86,ink,gold,8);
      P('M443 352 L384 326 V254 Q424 254 443 271 Q484 248 501 255 V325Z',cream,gold,4);
      line('M443 276 V348 M395 270 L428 282 M395 289 L428 300 M457 279 L489 268 M457 300 L489 289','#a2523e',4);
      A(352,661,1,16,()=>{
        for(const x of [-49,49]) line(`M${x} 0 V369`,ink,15);
        for(let i=0;i<9;i++) R(-65,i*41,130,14,5,'#f5a458',ink,3);
      });
      line('M697 680 Q703 754 809 816 M775 682 Q782 759 878 816',ink,6);
      R(797,802,111,23,7,'#d47836',ink,5);
    }else{
      foliage(537,8,1.47,'#306858','#62a049','#a6c552');
      pathHome(475,786,'#fbd273','#e68b4b');
      fungus(475,793,1.08,true);
      fungus(820,908,.45,false);
      fungus(140,919,.34,false);
      for(let i=0;i<47;i++){
        const x=r(1000),y=r(924);
        dot(x,y,10,'#ffec7c40');
        dot(x,y,3,cream);
      }
    }
    for(const x of [7,990]) foliage(x,148,1.24,'#174a48','#307656','#9fc54c');
    for(let i=0;i<62;i++){
      const s=i%2;
      leaf(s?996:5,290+r(715),.5+r(128)/100,(s?-1:1)*(18+r(96)),pick([pine,'#469b57','#92b94d']));
    }
    fringe(932,86,[gold,'#fa7a69',cream]);
  }

  function castle(){
    sky(['#5257ac','#ec83a9','#fed593'],271,313,true);
    for(let i=0;i<18;i++) cloud(r(1100)-50,407+r(579),.78+r(135)/100,'#ffe7de');
    P('M172 638 Q591 539 821 627 L731 780 L651 758 L560 913 L489 845 L426 906 L335 775 L280 780Z',G(583,901,'#21949b','#433583'),ink,8);
    for(let i=0;i<46;i++){
      const x=r(462)+262;
      P(`M${x} 649 L${x+33} 664 L${x-23} ${701+r(99)}Z`,pick(['#ce8ece77','#4d72aa','#ffbe9966']));
    }
    E(501,636,329,65,'#7fa669',ink,5);
    for(let i=0;i<13;i++) R(343+i*7,674,9,165+r(146),5,i%3?'#94e5f8':'#ddf7fe');
    function tower(x,y,k){
      A(x,y,k,0,()=>{
        R(-72,-282,144,282,9,H(-73,72,'#fdf6ca','#ffc69e','#be6991'),ink,5);
        for(let i=0;i<28;i++) R(r(106)-65,-r(246),16+r(19),7,1,'#a4476952');
        for(const j of [-206,-114]) arch(0,j+35,.41,'#4e4383');
        R(-84,-271,168,23,5,'#ef867b',ink,5);
        P('M-101 -271 Q-31 -308 0 -482 Q36 -311 101 -271Z',H(-80,77,'#46c4da','#526bcb','#53317b'),ink,6);
        for(let i=0;i<4;i++) line(`M${-64+i*13} ${-300-i*27} Q0 ${-281-i*27} ${64-i*13} ${-300-i*27}`,gold,5);
        ribbon(0,-502,1,'#f34767');
      });
    }
    tower(509,569,1.01);
    tower(339,618,.72);
    tower(674,591,.83);
    R(258,493,504,148,0,G(495,641,'#fce4bc','#d9837b'),ink,6);
    for(let i=0;i<10;i++) R(272+i*50,466,34,49,1,'#fff2cd',ink,4);
    for(const x of [323,402,617,691]){
      P(`M${x-21} 522 H${x+21} V578 L${x} 603 L${x-21} 578Z`,'#a03165',gold,3);
      star(x,550,1.48,gold);
    }
    line('M288 515 H725','#623453',6);
    arch(519,641,.89,'#6651a5');
    tower(244,642,.53);tower(775,651,.61);
    for(let i=0;i<32;i++) dot(194+r(616),645+r(23),7+r(18),pick(['#218a78','#8ac559','#e17ba0']));
    for(let i=0;i<8;i++) cloud(r(1024),922+r(119),1.45);
    for(const x of [74,907]) cloud(x,718,1.24);
  }

  function aurora(){
    sky(['#0b1743','#243579','#c15a9b'],null,0,true);
    const veil='M-50 449 C217 -71 554 723 1080 165';
    P(veil+' V-120 H-50Z',G(4,390,'#31bdb300','#45eac772','#66ffcfe6'));
    line(veil,'#80ffde90',6);
    P('M-20 26 C540 -179 675 578 1020 -76 V-90 H-20Z',G(0,207,'#63b7fc00','#b3adff83'));
    for(let i=0;i<156;i++){
      const x=r(1030),y=292+sin((x-415)*.007)*99;
      line(`M${x} ${y} L${x+54} ${y-99-r(274)}`,'#9fffc720',2+r(5));
    }
    mountains(399,'#8f7cbb','#25376c','#b6f5ff');
    grove(687,'#112849');
    lake(692,'#445d99','#091f44',678);
    for(let i=0;i<86;i++) R(r(887),700+r(211),20+r(144),5,3,'#56ebbb57');
    hill(926,'#b1d5ee','#484d98');
    for(let i=0;i<6;i++) fir(i*68,933,.4+(6-i)*.17,true);
    fir(987,1000,1.61,true);
    P('M365 929 L548 748 L778 808 L875 955Z','#e84745',ink,7);
    P('M365 929 L548 748 L683 946Z',G(778,946,'#ff9547','#ffed81'),ink,5);
    P('M469 932 L546 793 L574 938Z','#6b2832');
    line('M344 945 L570 728 M528 729 L704 962',ink,7);
    for(const y of [748,774,808,857]) line(`M${550+(y-748)*1.7} ${y} L${775+(y-807)*.63} ${y+61}`,'#ffce7744',4);
    for(let j=0;j<14;j++) dot(320+r(82),969+r(10),10,ink);
    dot(358,924,55,'#ff9b3239');
    P('M357 957 Q315 954 334 897 L346 917 L365 856 Q385 905 375 921 L386 908 Q403 951 357 957','#f86b28');
    P('M357 956 Q336 937 358 904 Q386 937 357 956',gold);
    for(let i=0;i<18;i++) dot(337+r(62),814+r(90),2+r(3),gold);
  }

  function tram(){
    sky(['#3389ae','#eece82','#efa573'],637,217);
    R(0,557,1000,443,0,G(576,1000,'#ffcf87','#874352'));
    for(let i=0;i<210;i++) R(r(1000),610+r(405),12+r(75),3+r(9),4,'#fbe5b444');
    for(const s of [1,-1]) A(s>0?0:1000,0,s,0,()=>{
      for(let i=4;i>=0;i--){
        const x=i*91,y=93+i*78;
        R(x,y,175,766-i*100,5,G(y,773,pick(['#faad61','#ffdd98','#df7757','#f08067']),'#985266'),ink,4);
        P(`M${x-12} ${y} L${x+90} ${y-100} L${x+193} ${y}Z`,'#30737a',ink,6);
        for(let j=0;j<3;j++) for(let k=0;k<2;k++) sash(x+24+k*70,y+34+j*125,47,81,ink,'#558c99');
        if(i<2){
          R(x+12,y+425,144,246,5,'#284257',ink,7);
          for(let j=0;j<3;j++) sash(x+21+j*46,y+458,36,176);
        }
        for(let j=0;j<8;j++) R(x-5+j*23,y+392,23,51,9,j%2?'#c33d41':cream);
      }
      for(let j=0;j<2;j++) line(`M${320+j*184} 643 L${80+j*314} 1050`,ink,9);
      line('M0 69 Q213 266 500 185 M0 180 Q135 253 500 185',ink,5);
    },1);
    E(536,858,492,60,'#3f204a88');
    P('M229 373 L447 301 L743 400 V760 L443 863Z','#a91d39',ink,11);
    line('M336 352 L451 198 L602 328 M601 336 L515 196 L390 360 M417 192 L554 192',ink,12);
    R(157,312,526,527,91,G(318,805,'#ff5a30','#b62130','#6d1c39'),ink,10);
    R(171,343,493,286,42,cream,ink,5);
    for(const x of [194,426]){
      R(x,408,209,177,24,G(404,581,'#245271','#65ada9'),ink,10);
      P(`M${x+33} 571 L${x+128} 425 H${x+178} L${x+75} 571Z`,'#ffffff42');
      line(`M${x} 460 H${x+204} M${x+186} 573 L${x+60} 534`,ink,6);
    }
    R(251,302,326,94,36,'#2c4654',ink,7);
    line('M324 352 H375 M462 352 H511',gold,5);
    C(417,351,33,'#eee4bc',gold,4);
    line('M405 338 H428 L411 371',ink,7);
    for(let j=0;j<3;j++) line(`M174 ${644+18*j} H652`,gold,5);
    for(const x of [235,604]){
      C(x,751,40,cream,ink,9);
      dot(x,751,23,gold);
      star(x,751,1.7,snow);
    }
    R(341,734,156,97,17,ink);
    for(let j=0;j<5;j++) R(356,747+j*14,127,5,2,'#609193');
    R(133,810,572,50,21,ink);
    R(185,863,473,14,4,pine);
    foliage(950,56,1.44,'#a74238','#ef7c32','#ffca55');
    line('M876 864 V347 Q876 268 805 276 V308',ink,14);
    P('M760 311 H850 L835 397 H775Z',gold,ink,8);
    dot(805,352,21,cream);
    for(let i=0;i<68;i++) leaf(r(1050),955+r(65),.16+r(31)/100,r(180)-90,pick(['#f98022',gold,'#9c332a']));
  }

  function windmill(){
    sky(['#2499bd','#9ce2d7','#fff8cc'],757,261);
    cloud(148,204,1.29);
    gulls(637,76);
    hill(612,'#a3cb53','#185357');
    for(let i=0;i<4;i++) house(650+i*126,606,.33+r(16)/100,'#fee6a4','#ba3a3d');
    P('M123 646 L244 291 H466 L548 646Z',H(166,529,'#f2b158','#a94334','#653649'),ink,8);
    for(let i=0;i<84;i++) R(241+r(208),337+r(222),8+r(29),6,1,'#ffb06165');
    P('M187 307 Q265 81 501 289 L488 324Z','#275b65',ink,9);
    arch(324,642,.88,'#256276');
    R(105,452,446,24,6,ink);
    for(let i=0;i<18;i++) R(123+i*24,400,6,55,2,ink);
    line('M102 397 H547',ink,9);
    for(let i=0;i<4;i++) A(333,318,1,32+90*i,()=>{
      P('M0 -62 V-319 H70 L51 -74Z',cream,ink,6);
      for(let j=0;j<11;j++) line(`M0 ${-83-j*21} H${51+j*1.7}`,'#874d3a',4);
      line('M30 -73 V-312 M0 0 V-332',ink,13);
    });
    C(333,318,35,'#df4237',ink,8);
    dot(333,318,14,gold);
    for(let i=0;i<8;i++){
      const c=['#f57d42','#ba294e','#f2ad22','#ed5987','#733c86','#f1ad25','#eb3c56','#ed7942'][i];
      P(`M${i*162-76} 623 H${i*162+66} L${i*216-413} 1010 H${i*216-599}Z`,c);
      for(let j=0;j<50;j++){
        const d=r(374),a=i*162-76+(i*54-523)*d/382+r(138),b=624+d;
        A(a,b,.12+d*.0024,0,()=>{
          line('M0 46 V2','#38724b',6);
          P('M0 20 Q-25 19 -22 -24 L-9 -13 L3 -33 L14 -12 L23 -25 Q26 16 0 20',G(-29,20,j%3?cream:'#ff9ca1',c),'#752941',3);
          line('M-13 -4 Q-12 9 -4 11','#ffeda4a0',4);
        });
      }
    }
  }

  function camper(){
    sky(['#ed8579','#ffb059','#fff2b0'],749,218);
    gulls(96,94);
    lake(442,'#20abad','#176880',748);
    boat(872,539,.58);
    hill(768,'#ffe390','#c47744');
    for(let i=0;i<70;i++) E(r(1000),797+r(205),r(13)+3,4,'#94573b55');
    line('M108 748 Q115 390 286 263','#593548',43);
    line('M94 690 Q120 377 280 257','#ce7451',13);
    for(let j=0;j<10;j++) A(292,250,.64+r(60)/100,j*36,()=>{
      P('M0 0 Q138 -136 284 24 L214 -3 L229 16 L150 -11 L164 12 L102 -10 L112 9Z',j%2?'#216768':'#24774d',pine,3);
      line('M13 -9 Q126 -77 247 4','#afc561',4);
    });
    E(477,847,401,37,'#67344b83');
    for(const x of [260,672]) wheel(x,794,70);
    R(97,407,703,380,93,G(402,753,snow,'#ffe594'),ink,8);
    R(161,369,507,42,19,'#fa8852',ink,7);
    P('M95 627 H803 V738 Q803 794 723 794 H164 Q95 791 95 742Z','#ec6543',ink,8);
    R(101,642,695,19,3,gold);
    R(479,453,166,333,32,'#2c918f',ink,7);
    for(const [x,w] of [[136,303],[499,125],[685,77]]){
      R(x,481,w,114,17,G(481,592,'#244e69','#6ec4c2'),ink,8);
      for(const a of [x,x+w-44]) P(`M${a} 483 H${a+46} L${a+7} 564Z`,cream);
    }
    line('M285 486 V592 M591 660 H617',ink,8);
    for(let j=0;j<7;j++) bloom(156+j*45,699,.65,j%2?gold:cream);
    for(let j=0;j<2;j++) A(770+j*86,944,1,-9+j*23,()=>{
      P('M0 0 C-68 -6 -62 -323 0 -377 C62 -323 68 -6 0 0Z',j?gold:'#60ccaf',ink,6);
      line('M-33 -195 H33 M-40 -163 H40 M-43 -131 H43',cream,15);
    });
    fringe(977,42,[cream,'#ef3936']);
  }

  function observatory(){
    sky(['#091d45','#3156a0','#c2739d'],793,310,true);
    const constellation=[[24,470],[124,487],[185,450],[273,491],[295,574],[424,552],[429,488],[273,491]];
    line('M'+constellation.map(pair=>pair.join(' ')).join(' L'),'#bde3ff80',3);
    for(const [x,y] of constellation){
      dot(x,y,15,'#fff7df26');
      star(x,y,1.2);
    }
    A(238,195,1,-24,()=>{
      E(0,0,224,46,null,'#f5c898',15);
      dot(0,0,117,G(-117,116,'#eabb85','#ff8e67','#972c67'));
      clip('M0 -117 C156 -117 156 117 0 117 C-156 117 -156 -117 0 -117Z',()=>{
        for(let i=0;i<12;i++) line(`M-125 ${-92+i*19} Q0 ${-43+i*19} 124 ${-93+i*19}`,i%2?'#ffc67b97':'#e3526788',5+r(9));
      });
      for(const d of [196,224,252]) line(`M${-d} 0 C${-d} 61 ${d} 61 ${d} 0`,cream,7);
    });
    for(let j=0;j<3;j++) A(518+j*113,89+r(104),1,-21,()=>{
      line('M0 0 H146','#dee6fc7b',3);
      star(0,0,1.35);
    });
    mountains(563,'#88578d','#403771','#f1b8d0');
    hill(873,'#508297',ink);
    R(330,627,529,231,16,H(330,849,'#984653','#70364a','#ef956e'),ink,7);
    for(let i=0;i<100;i++) R(349+r(454),669+r(169),12+r(32),6,2,'#ffc2696f');
    for(let i=0;i<6;i++) sash(361+i*83,713,48,86);
    P('M306 641 C306 246 887 246 887 641Z',H(310,885,'#192956','#497bb0','#c4e4ea'),ink,7);
    for(let i=0;i<7;i++){
      const x=335+i*89;
      line(`M595 347 Q${x} 363 ${x} 642`,'#202f61',5);
    }
    P('M475 664 Q476 383 620 350 Q682 356 708 371 Q553 452 578 662Z',ink);
    R(282,628,620,45,13,'#de944c',ink,8);
    A(546,522,1,-57,()=>{
      R(-53,-343,106,397,5,H(-47,50,'#f7954b','#fcca70','#b24931'),ink,7);
      for(const y of [-330,-198,-81]) R(-66,y,132,31,6,'#32677d',ink,5);
      E(0,-342,68,28,'#5dc8df',ink,8);
      C(0,-2,48,ink,gold,6);
    });
    for(const x of [16,140,889,993]) fir(x,992,.68+r(70)/100);
    hill(949,'#17364e','#0e1d36');
    for(let i=0;i<77;i++) dot(r(1000),919+r(87),2+r(5),gold);
  }

  function cottage(){
    sky(['#227cc0','#56c9dc','#ffeab6'],241,232);
    cloud(705,198,1.4);
    gulls(353,62);
    hill(487,'#9abb55','#246241');
    foliage(39,419,1.29,'#296554','#80a239','#ffcd43');
    foliage(988,317,1.12,'#174f52','#328350','#9ac557');
    R(186,453,604,297,5,G(452,741,'#83b4c8',snow,cream),ink,5);
    R(189,691,600,54,0,'#3878a1');
    R(585,232,74,190,6,snow,ink,6);
    R(576,218,92,30,3,'#944035',ink,4);
    P('M91 478 L292 267 L695 267 L904 493 Q551 527 91 478Z',G(266,504,'#f7c65d','#cb7630','#743338'),'#643034',9);
    for(let i=0;i<118;i++){
      const x=291+i*3.42,y=276+r(51);
      line(`M${x} ${y} L${107+i*6.61} ${471+r(24)}`,pick(['#fcdc6855','#f7b05282','#741f3f61']),3+r(6));
    }
    line('M277 264 H702','#733e28',13);
    for(let i=0;i<10;i++) line(`M${264+i*44} 289 L${291+i*44} 238`,'#72332c',7);
    for(const x of [267,614]){
      sash(x,534,94,114,'#20517a','#1d7c9a');
      for(const j of [-1,1]){
        const a=x+48+j*80;
        R(a-17,521,34,137,3,'#1c9db7',ink,4);
        bloom(a,571,.5,'#ce3137');
        leaf(a,624,.47,j*18,'#aec34c');
      }
      for(let i=0;i<6;i++) bloom(x+i*19,651,.42,'#ed3934');
    }
    arch(485,737,1.47,'#125782');
    hill(844,'#9bb847','#367047');
    pathHome(481,748,'#fec279','#ca7347');
    for(let j=0;j<9;j++){
      const x=690+j*45;
      R(x,758+r(25),18,175,7,'#672b29');
      for(let i=0;i<7;i++) line(`M${x-13} ${804+i*19} Q${x+14} ${786+i*19} ${x+39} ${803+i*19}`,i%2?'#e39945':'#aa5837',11);
    }
    for(let i=0;i<15;i++){
      const x=i<9?22+i*37:726+(i-9)*52,y=563+r(299);
      line(`M${x} 965 V${y}`,'#346044',9);
      for(const a of [-50,50]) leaf(x,y+153,1.15,a,'#599539');
      bloom(x,y,1.1+r(134)/100,i%2?gold:'#ffdd47',14);
    }
    fringe(957,98,['#ed2923','#e6422f','#398dd8',cream]);
  }

  switch(id){
    case 3: return winter(false);
    case 5: return beacon();
    case 9: return express();
    case 11: return forest(false);
    case 13: return castle();
    case 16: return tram();
    case 17: return aurora();
    case 20: return forest(true);
    case 26: return winter(true);
    case 28: return windmill();
    case 30: return camper();
    case 35: return observatory();
    case 39: return cottage();
  }
}
