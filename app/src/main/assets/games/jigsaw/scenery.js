import {animal} from './animals.js';
import {dragon,dinosaur,bicycle,carousel,airship} from './storybook.js';

// Layers for the animal portraits and the five storybook scenes. Keep
// details in the landscape as well as around the subject for small cuts.
const daylight=['#257cb8','#73d6e0','#ffedae','#63969e','#287882','#214f64','#b1c752','#378154'];
const amber=['#36629d','#f3a47a','#ffdc82','#be6370','#933e47','#48204e','#ffa43e','#ac323b'];
const snow=['#386dae','#83c5ed','#ffdaaa','#7179af','#43658e','#143e62','#fffaf0','#8bc3e9'];
const dusk=['#191341','#593595','#ff9679','#6f4789','#432572','#2c1a50','#974e94','#251850'];
const rose=['#564fb4','#eb88b5','#ffdd8c','#a25eab','#7b479d','#45377e','#ff9e90','#753575'];
const mist=['#22958f','#a1e6b1','#fff8ac','#77b982','#2b8862','#125257','#dbdd4b','#1b865a'];
const themes={0:amber,4:dusk,6:mist,7:dusk,8:daylight,19:mist,21:rose,22:amber,27:amber,
  29:mist,31:snow,32:amber,33:dusk,36:rose,37:mist,38:rose};
const special={4:dragon,22:airship,33:carousel,36:bicycle,37:dinosaur};

export function scenery(p,id){
  const {path,ellipse,circle,rect,gradient:g,at,random:r}=p;
  const palette=themes[id]??daylight;
  const [sky,air,sun,mountain,pines,deep,grass,meadow]=palette;
  const lake=[12,14,19].includes(id);
  const flying=[1,22].includes(id);
  const jungle=[6,19,29,37].includes(id);
  const night=palette===dusk || palette===rose;
  const fall=palette===amber;
  const snowy=id===31;
  const cloud='#fff8de',pine='#124957';
  function star(x,y,s,c){
    at(x,y,s,0,()=>path('M0 -11Q1 -1 8 0Q1 1 0 11Q-1 1 -8 0Q-1 -1 0 -11',c));
  }
  function leaf(x,y,s,a,c,vein='#fcf2af'){
    at(x,y,s,a,()=>{
      path('M0 0C-27 -27 -23 -62 3 -93C15 -76 36 -30 0 0',c);
      path('M0 0C4 -28 -4 -59 3 -93C15 -76 36 -30 0 0','#07173d29');
      path('M0 0Q4 -32 1 -76M0 -19L-10 -35M1 -32L12 -48M1 -46L-9 -59M1 -57L9 -69',null,vein,1.6);
    });
  }
  function flower(x,y,s,c,large=false){
    const petals=large?19:7;
    at(x,y,s,r(90),()=>{
      for(let i=0;i<petals;i++) at(0,0,large?.85:1,i*360/petals,()=>{
        path('M0 -5Q-21 -34 0 -45Q21 -35 0 -5',c,'#56173247',.8);
        path('M0 -6Q-8 -23 0 -37Q6 -24 0 -6','#b0254a44');
      });
      circle(0,0,large?19:12,large?'#612d31':'#ffbb35','#943e3c',1.3);
      for(let j=0;j<(large?30:8);j++){
        const a=j*2.4,d=Math.sqrt(j)*(large?3.1:3.3);
        circle(Math.cos(a)*d,Math.sin(a)*d,large?1.5:1.7,large?'#dc763d':'#fff1a4');
      }
    });
  }
  function fir(x,y,s,color){
    at(x,y,s,0,()=>{
      path('M-3 0L0 -88L3 0',deep);
      path('M0 -118L-17 -78L-10 -80L-25 -54L-14 -57L-32 -28L-21 -31L-39 -8L0 -14L38 -8L20 -32L32 -28L14 -57L24 -54L10 -80L17 -78Z',color);
      path('M0 -113L-15 -79L-6 -83L-23 -54L-8 -60L-31 -28L-14 -34L-36 -9L-4 -16Z',snowy?'#c3ecff':'#cafcdb39');
      if(snowy) path('M-16 -80L0 -118L17 -79L0 -93ZM-25 -54L0 -78L24 -54L0 -65ZM-32 -28L0 -51L32 -28L0 -39','#fff8f0');
    });
  }
  function cloudBank(x,y,s){
    at(x,y,s,0,()=>{
      path('M-147 0Q-132 -16 -99 -15Q-76 -65 -45 -45C-34 -112 45 -125 66 -55Q107 -69 116 -26Q148 -25 176 1Q30 15 -147 0',cloud+'b5');
      path('M-52 -36C-25 -98 26 -109 56 -57Q78 -61 99 -45Q65 -55 55 -45Q9 -100 -52 -36',cloud);
      path('M-126 17Q-21 25 110 15M-61 29H58',null,cloud+'99',3);
    });
  }
  function skyLayer(){
    rect(0,0,1000,1000,0,g(0,0,0,650,sky,air,sun));
    const x=id%2?210:782,y=125+(id*67)%143;
    for(const d of [206,171,137,113]) circle(x,y,d,'#ffebb11a');
    circle(x,y,92,g(x,y-90,x,y+90,'#fffef5','#ffce60'));
    if(night || id===7){
      for(let i=0;i<170;i++){
        const a=r(1000),b=r(id===7?1000:540);
        if(i%6===0) star(a,b,.25+r(130)/100,i%3?'#94e8ff':cloud);
        else circle(a,b,1+r(24)/10,'#ffe7a2bb');
      }
    }
    if(id===7){
      rect(0,530,1000,470,0,g(0,530,0,1000,'#36136900','#310f67','#170e43'));
      for(const [a,b,s,c] of [[160,183,.84,'#ef4f74'],[844,516,.72,'#2aadc0'],[140,740,.55,'#ef9441']]){
        at(a,b,s,-23,()=>{
          ellipse(0,0,171,47,null,'#ffecb5',12);
          circle(0,0,100,g(-45,-84,62,95,'#ffefd2',c,'#502272'));
          path('M-94 -23Q0 -3 94 -23M-99 0Q15 24 99 0M-79 57Q0 74 79 57',null,'#fff9bb65',7);
          path('M-171 0C-170 66 170 66 171 0',null,'#ffda8f',14);
          circle(135,-88,16,'#edd78b');
        });
      }
      for(let i=0;i<64;i++) star(r(1000),580+r(420),.25+r(180)/100,cloud);
      return;
    }
    if(id===21){
      ['#ff778b','#ffb456','#fff79a','#77e7c9','#85cfff','#ddaeff'].forEach((c,i)=>
        circle(535,667,545-i*23,null,c+'a8',24));
    }
    for(let i=0;i<8;i++) cloudBank(r(1150)-75,65+r(340),.24+r(75)/100);
    if(!night) for(let i=0;i<9;i++){
      at(75+r(850),59+r(185),.4+r(70)/100,r(30)-15,()=>{
        path('M-24 -8Q-6 -9 0 2Q9 -12 23 -6Q10 -6 0 10Q-9 -5 -24 -8',deep);
      });
    }
  }
  function landscape(){
    const horizon=flying?855:592;
    for(let i=0;i<7;i++){
      const x=i*190-60,y=horizon-155-r(192);
      at(x,y,.85+r(45)/100,0,()=>{
        path('M-286 333L-102 111L-90 114L0 0L33 53L50 63L270 333Z',g(0,0,0,390,mountain,air));
        path('M0 0L33 53L50 63L270 333L38 230L58 201L-4 110L10 72L-15 61Z',deep+'80');
        path('M-107 122L0 0L33 53L50 63L96 122L31 79L42 124L-6 60L-37 85L-35 65',cloud+'d7');
        path('M-144 208L-65 117L-72 143L-32 99L-91 185L-84 163ZM73 131L142 241L91 185',cloud+'5c');
      });
    }
    path('M0 '+horizon+'Q200 '+(horizon-152)+' 470 '+horizon+'Q740 '+(horizon-25)+' 1000 '+(horizon-84)+'V1000H0Z',pines);
    if(flying){
      for(let i=0;i<12;i++)cloudBank(r(1100),800+r(195),.6+r(100)/100);
      return;
    }
    for(let i=-10;i<1020;i+=18+r(20)) fir(i,horizon+38+r(54),.3+r(110)/100,i%3?deep:pines);
    path('M0 587Q255 637 507 620Q784 647 1000 568V1000H0Z',g(0,600,0,980,grass,meadow));
    if(lake){
      path('M0 647Q315 604 612 633Q840 652 1000 626V1000H0Z',g(0,630,0,1010,'#b3f1db','#1cacc1','#13527d'));
      for(let i=0;i<138;i++){
        const x=r(1000),y=650+r(356);
        at(x,y,.2+r(130)/100,0,()=>path('M-54 0Q-21 -6 10 0Q33 3 47 -2',null,i%3?'#ebffc19a':'#13457273',1+r(4)));
      }
      if(id===12){
        ellipse(503,833,316,72,'#167382');
        ellipse(500,816,312,74,'#ab7641');
        ellipse(500,802,313,74,g(0,735,0,877,'#ceec68','#6dae40'));
        for(let i=0;i<46;i++){
          const x=227+r(546),y=828+r(23)-(x-500)**2/2100;
          at(x,y,.33+r(68)/100,r(30)-15,()=>path('M-10 0L-14 -15L-3 -4L4 -22L5 -3L16 -12L10 3','#488840'));
        }
      }
      if(id===19) for(let i=0;i<14;i++){
        const x=r(1000),y=865+r(135);
        ellipse(x,y,30+r(34),13,'#6bb347','#1d665a',2);
        if(i%4===0) flower(x,y-15,.56,'#fff6e2');
      }
    }else{
      path('M0 708Q500 878 1000 685V1000H0Z',snowy?'#d2f3ff':meadow+'80');
      path('M0 954Q256 785 550 874Q865 935 1000 812V1000H0Z',snowy?'#fffdf7':deep+'4e');
      for(let i=0;i<125;i++){
        const x=r(1010),y=640+r(365);
        ellipse(x,y,3+r(14),1+r(4),i%2?'#fff4bf66':deep+'42');
      }
    }
    if(id===36) return;
    if(!lake) ellipse(500,834,300,53,deep+'4e');
    if(snowy){
      for(let i=0;i<13;i++)fir(i%2?r(190):810+r(190),620+r(250),1.5+r(290)/100,i%3?deep:pines);
    }
  }
  function boughs(){
    for(const side of [0,1]){
      at(side*1000,0,side?-1:1,0,()=>{
        if(jungle){
          for(let i=0;i<4;i++){
            const x=i*63+r(37);
            at(x-30,-30,1,r(12)-5,()=>{
              rect(0,0,28,830,9,g(0,0,28,0,'#0d5961','#69bf6d','#297759'));
              for(let y=r(80);y<835;y+=110){
                rect(-3,y,34,9,4,'#b2d457');
                leaf(13,y,.7,60,'#429b58');
                leaf(11,y,.62,-70,'#246154');
              }
            });
          }
        }else{
          path('M-32 840Q22 407 -30 86L0 -10Q87 408 224 60Q175 220 91 250Q61 377 84 760Z',g(0,0,105,0,deep,'#925347','#502c40'));
          path('M8 562Q56 389 21 188M18 820Q75 670 47 521M48 424L67 286L162 175',null,'#e79b6e66',7);
        }
        for(let i=0;i<43;i++){
          const x=r(370),y=r(145)-x*.26;
          const shades=fall?['#ed5234','#ff9231','#ffc947','#c4333c']:[pine,pines,'#63aa4c','#a8cd4c'];
          leaf(x,y,.52+r(89)/100,80+r(174),shades[r(4)]);
        }
        for(let i=0;i<13;i++)circle(r(235),r(112),4+r(8),'#f96742','#902e39',2);
      },1);
    }
  }
  function bakery(){
    rect(0,0,1000,1000,0,g(0,0,0,1000,'#fcdca4','#ec9891'));
    for(let i=0;i<1000;i+=54)rect(i,0,25,960,0,'#fff7da4f');
    for(let i=0;i<4;i++){
      for(let j=0;j<9;j++){
        const x=20+j*110,y=68+i*199,h=63+r(73);
        rect(x,y+146-h,75,h,22,cloud,'#a95556',4);
        rect(x+5,y+159-h,65,h-20,16,['#e65d62','#ffaf4c','#93d7cd','#c37992'][r(4)]);
        rect(x+3,y+139-h,69,14,5,'#74384f');
        ellipse(x+37,y+150-h/2,25,16,cloud);
        star(x+37,y+151-h/2,.8,'#dd6947');
        path('M'+(x+12)+' '+(y+119)+'V'+(y+104),null,'#fffecc99',4);
      }
      rect(0,213+i*199,1000,22,4,'#7c4852');
      rect(0,210+i*199,1000,10,3,'#ffbd73');
    }
    for(let i=0;i<11;i++){
      rect(i*96-25,-80,96,185,47,i%2?'#fff4da':'#e7435c','#bf5260',2);
    }
    rect(0,805,1000,195,0,'#8ce2d7');
    for(let i=0;i<1000;i+=55)rect(i,805,24,195,0,'#f4fff078');
    for(let i=805;i<1000;i+=55)rect(0,i,1000,24,0,'#f4fff078');
  }
  function foreground(){
    if(flying || id===7){
      for(let i=0;i<7;i++)cloudBank(r(1070),964+r(70),.6+r(100)/100);
      return;
    }
    if(id===23){
      for(let i=0;i<10;i++){
        at(58+i*102,900+r(84),.5+r(56)/100,r(42)-21,()=>{
          circle(0,0,49,'#cd663a','#77344a',3);
          circle(0,-6,46,'#fcca76');
          for(let j=0;j<9;j++)circle(47-r(58)-14,19-r(53),3+r(6),'#652844');
        });
      }
      return;
    }
    if(snowy){
      for(let i=0;i<180;i++){
        const x=r(1000),y=r(1000);
        if(i%8 || x>270&&x<730) circle(x,y,1+r(5),'#fffdf0ab');
        else at(x,y,.35+r(100)/100,r(90),()=>{
          for(let k=0;k<6;k++)at(0,0,1,k*60,()=>path('M0 0V-19M-5 -14L0 -9L5 -14',null,cloud,1.8));
        });
      }
    }
    const bloom=id===8?'#ffce28':id===38?'#e84e80':fall?'#f87134':night?'#fba1c1':'#fff3ae';
    for(let i=0;i<75;i++){
      const x=r(1100)-50,d=Math.abs(500-x);
      if(lake && d<300) continue;
      const y=1037-r(48)-Math.pow(d/520,6)*(r(305)+95);
      const shades=snowy?[pine,'#5688a4','#7fbdc7']:fall?['#993547','#ee6b2d','#ffbc43']:[pine,'#2b9566','#6aba55'];
      leaf(x,y,.4+r(115)/100,(500-x)/14+r(90)-45,shades[r(3)]);
    }
    for(let i=0;i<19;i++){
      const x=i*56+r(27),d=Math.abs(500-x);
      if(lake && d<333 || snowy && d<280) continue;
      const y=989-r(78)-Math.pow(d/500,7)*r(460);
      if((id===37 && i%3!==0) || id===4 || id===33) continue;
      if(snowy || id===27){
        circle(x,y,12,'#b23246','#5e2742',2);
        circle(x-4,y-4,4,'#ffbe95');
      }else if(id===36){
        for(let j=0;j<6;j++){
          at(x+r(70)-35,y+90,1,r(52)-26,()=>{
            path('M0 0V-150',null,'#306646',3);
            for(let k=0;k<9;k++) ellipse(k%2?-4:5,-118-k*8,7,12,k%3?'#834399':'#b288f8','#563082',1);
          });
        }
      }else flower(x,y,.37+r(74)/100,i%3?bloom:cloud,id===8);
    }
    if([0,27,32].includes(id)){
      for(let i=0;i<18;i++){
        const x=i%2?r(175):825+r(175),y=164+r(633);
        at(x,y,.3+r(76)/100,r(340),()=>{
          path('M0 21L-32 23L-25 14L-45 -5L-27 -7L-25 -21L-10 -10L0 -39L10 -12L27 -22L27 -7L43 -5L27 16L32 23Z',i%2?'#ffc33b':'#f44c2c','#943339',1.5);
          path('M0 32V-26M-31 -4L0 14L29 -4',null,'#a1372a',2);
        });
      }
    }
  }
  if(id===23) bakery();
  else{
    skyLayer();
    if(id!==7) landscape();
    if([0,6,8,19,27,29,32,37,38].includes(id)) boughs();
  }
  const hero=special[id]??animal;
  hero({...p,leaf,flower,star},id);
  foreground();
}
