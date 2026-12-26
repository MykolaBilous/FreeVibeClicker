// Characters are built from curves in the same coordinate space as the
// landscape. Reuse the reptile's curved silhouette for the baby dinosaur.
export function dragon(p){reptile(p,true);}
export function dinosaur(p){reptile(p,false);}
function reptile({path,circle,ellipse,gradient:g,at,clip,star,random:r},winged){
  const dark=winged?'#321945':'#103b43',skin=winged?'#d5315d':'#23b292';
  const light=winged?'#ff8461':'#b3ef7b',shade=winged?'#861958':'#166c76';
  const gold=g(0,285,0,704,'#fff79e','#ffaf38','#dc4f24');
  const rim=winged?'#ffb139':'#ffd051';
  const body=g(290,437,479,863,light,skin,shade);
  if(winged){
    // Bat-like wings with a warm translucent membrane.
    path('M573 502Q638 137 929 111Q846 204 926 302Q830 367 875 470Q733 431 665 567Z',g(838,125,756,526,'#ed3863','#983161','#4f2461'),dark,9);
    path('M605 494Q648 222 865 147Q740 175 801 452Q718 247 865 147Q766 183 917 298Q771 223 865 147',null,skin,17);
    path('M583 498Q632 185 912 111Q988 69 938 138L911 122Q685 182 613 484Z',body,dark,6);
    for(let i=0;i<18;i++) circle(635+i*9,352-11*i,3+r(5),'#ffdc677d');
  }
  // Tail curling behind the body.
  path('M475 694C657 718 825 748 827 589Q832 472 956 495Q891 524 901 613Q885 848 511 815Z',body,dark,8);
  path('M637 770Q854 765 862 628Q850 743 740 764Z',light);
  const spines=[[720,708,28],[775,670,39],[808,628,52],[822,574,64],[841,531,85],[876,503,103]];
  for(const [x,y,a] of spines)at(x,y,.7,a,()=>path('M-32 9Q-14 -64 24 -64Q18 -25 29 6Z',rim,dark,5));
  for(let j=0;j<9;j++) at(459+j*33,430+j*38,1,-34+j*3,()=>path('M-36 0Q-18 -63 24 -59Q12 -28 33 0Z',gold,dark,6));
  const torso='M310 398Q335 631 271 679Q197 754 273 821C336 878 664 889 735 773Q808 635 545 476L522 366Z';
  path(torso,body,dark,9);
  clip(torso,()=>{
    for(let i=0;i<130;i++){
      const x=409+r(343),y=473+r(317);
      at(x,y,.28+r(76)/100,23,()=>path('M-9 -3Q0 9 9 -4Q1 19 -9 -3',i%3?dark+'33':'#fffca663'));
    }
    path('M359 439C472 493 405 602 512 704Q596 802 433 879L197 871L282 436Z',g(328,615,406,827,'#fff4b6','#ffba52'));
    for(let j=0;j<8;j++) at(229,489+45*j,1,5,()=>path('M0 0Q108 65 266 7',null,'#c45e424f',4));
  });
  for(const x of [240,556]){
    ellipse(x+64,794,112,81,g(x,720,x+128,864,light,skin,shade),dark,7);
    for(let k=0;k<3;k++) at(x-22+51*k,832+r(10),.92,k*12-27,()=>path('M-19 10Q-11 -40 8 -24Q24 -16 18 16Z','#ffdb8c',dark,4));
  }
  path('M517 557Q560 590 490 644Q410 694 398 616L457 558',skin,dark,7);
  path('M463 619L439 663Q460 673 482 637M433 615L401 655Q427 666 452 633','#fff6b8',dark,4);
  for(const [x,y,s,a] of [[291,226,-.86,-36],[497,221,1,24]])at(x,y,Math.abs(s),a,()=>{
    path('M-51 19Q-2 -38 -20 -135Q55 -99 39 25Z',gold,dark,7);
    path('M-22 -45L39 -25M-14 -80L26 -69',null,'#b95736',4);
  });
  if(winged){
    path('M443 238Q615 111 676 211L645 214Q684 254 624 287L528 303Z',skin,dark,7);
    path('M524 247Q614 177 646 211L622 227L635 246L539 284Z','#8b214f');
  }
  const face='M202 298C228 101 553 101 566 328Q578 468 446 502C336 533 158 443 202 298Z';
  path(face,g(262,173,416,494,light,skin,shade),dark,8);
  for(let i=0;i<3;i++)at(341+i*35,209+Math.abs(i-1)*17,.72-i*.08,0,()=>path('M0 -29L17 0L0 22L-18 0Z',rim));
  for(const [x,y,s] of [[264,298,.76],[423,299,1]]){
    at(x,y,s,0,()=>{
      ellipse(0,0,49,64,'#fffbed',dark,6);
      ellipse(-9,8,35,50,g(0,-39,0,67,'#18132d','#146389','#54f5df'),dark,4);
      ellipse(-11,1,22,37,'#170e2a');
      circle(-21,-19,13,'#fffdee');
      circle(7,3,6,'#e9ffff');
      path('M-37 -72Q-14 -96 19 -82',null,dark,8);
    });
  }
  ellipse(503,375,36,20,'#fa7871a8');
  for(let i=0;i<3;i++)circle(486+i*13,367+(i%2)*12,3.5,'#ffdb96');
  path('M391 366Q405 471 296 487Q202 484 155 401Z','#69203f',dark,6);
  path('M234 468Q279 405 353 466Q306 503 234 468','#ff8290');
  path('M293 410L323 453L351 392','#fff6d3',dark,4);
  path('M396 363C379 305 275 332 213 320C126 306 86 415 194 438Q275 464 392 395',g(230,316,213,453,light,skin),dark,7);
  ellipse(173,363,11,16,dark);ellipse(269,363,14,19,dark);
  path('M138 376Q147 333 204 336M241 353Q253 333 281 342',null,'#fff8bbbf',6);
  if(!winged) return;
  for(let i=0;i<195;i++){
    const x=r(1100)-50,y=876+r(165)-Math.abs(x-500)*.17;
    at(x,y,.5+r(84)/100,r(36)-18,()=>{
      ellipse(0,6,33,16,'#cc501b','#742740',3);
      ellipse(0,0,33,16,'#ffcc3a','#87302c',2);
      ellipse(0,-1,26,11,'#ed8928','#fff598',3);
      path('M-11 0L0 -7L11 0L0 7Z','#fff575');
    });
  }
  for(const [x,y,c] of [[185,874,'#ff3466'],[693,828,'#37dfe1'],[852,888,'#c369ff'],[392,934,'#28de90']]){
    at(x,y,1,r(35)-17,()=>{
      path('M-68 0L-37 -34H37L68 0L0 74Z',c,dark,5);
      path('M-68 0L-25 -2L0 74L25 -2L68 0M-25 -2L0 -34L25 -2Z','#52105f60',cloudColor,2);
      star(-24,-11,2.3,'#fffddd');
    });
  }
}
const cloudColor='#fff7de';

export function bicycle({path,circle,ellipse,rect,at,flower,gradient:g,random:r}){
  const dark='#372849', ivory='#ffedc8';
  for(let i=0;i<7;i++){
    const x=40+i*157,y=516-r(78);
    at(x,y,1,0,()=>{
      rect(-70,0,153,161,1,'#ffd395',dark,3);
      path('M-90 0L-25 -65H46L100 0Z','#d65c53',dark,3);
      rect(-17,58,40,100,8,'#5a4362');
      for(const j of [-52,40]) rect(j,22,23,34,2,'#8f5160');
    });
  }
  rect(0,685,1000,315,0,g(0,685,0,1000,'#ffbd73','#cb7589'));
  for(let i=0;i<48;i++) ellipse(r(1000),699+r(298),4+r(35),2+r(4),i%3?'#ffd89e':'#b15b79');
  for(const x of [259,750]){
    circle(x,692,178,null,dark,29);
    circle(x,692,183,null,'#88616a',4);
    circle(x,692,164,null,'#fff2bb',8);
    for(let j=0;j<40;j++) at(x,692,1,j*9,()=>{
      path('M-7 0L0 -161',null,dark,2);
      rect(-2,-164,5,11,1,ivory);
    });
    circle(x,692,19,'#ffcd67',dark,4);
    for(const [w,c] of [[16,dark],[9,ivory]])path('M'+(x-193)+' 641Q'+x+' 374 '+(x+178)+' 617',null,c,w);
  }
  function tube(d){
    for(const [w,c] of [[27,dark],[18,'#139f9d'],[6,'#80ecce']])path(d,null,c,w);
  }
  tube('M261 692L393 471L465 706L251 694M465 706Q646 624 667 445L750 692M415 541Q602 603 654 422');
  tube('M678 473L625 292L569 269L541 317M403 499L370 399');
  path('M304 382Q259 442 387 438Q493 416 438 398Z','#833643',dark,6);
  path('M291 403Q321 423 422 404',null,'#f09d6a',5);
  path('M564 283L531 323',null,dark,27);
  path('M565 284L533 321',null,'#af4a47',16);
  circle(462,704,55,dark);
  circle(462,704,41,'#f4d693');
  for(let i=0;i<10;i++) at(462,704,1,i*36,()=>circle(0,27,6,dark));
  path('M421 638L497 768M394 638H451M468 768H524',null,dark,17);
  for(let j=0;j<42;j++){
    const x=666+r(174), y=362-r(177);
    path('M758 401L'+x+' '+y,null,'#256659',6);
    flower(x,y,.37+r(52)/100,['#ffebcc','#e84854','#f69a22','#a83b85'][j%4]);
  }
  path('M628 333H895L862 467Q768 491 662 467Z','#dd8145',dark,6);
  for(let j=0;j<9;j++)at(660+j*25,336,1,(j-4)*-2,()=>path('M0 0V134',null,'#8e4140',6));
  for(let j=0;j<7;j++)rect(627+j*5,334+19*j,270-10*j,13,5,'#ffc178','#9b4939',2);
}

export function airship({path,ellipse,circle,rect,at,clip,gradient:g,star}){
  const ink='#4d2046',gold='#ffcf65',mint='#78f2d3';
  for(const [x,y,s] of [[107,430,.23],[888,189,.16],[822,510,.36],[498,312,1]]){
    at(x,y,s,0,()=>{
      for(const x of [-270,-180,-73,73,180,270]){
        path('M'+x+' 63L'+x*.69+' 361',null,ink,6);
        path('M'+x+' 63L'+x*.69+' 361',null,gold,2);
      }
      const balloon='M-356 0C-353 -317 326 -321 353 -13C381 279 -369 295 -356 0Z';
      path(balloon,g(0,-243,0,245,'#ffca74','#ec3b42','#8f2055','#2a1c42'),ink,9);
      clip(balloon,()=>{
        for(let k=-4;k<=4;k++){
          const off=k*69;
          at(off,-30,1,-k*3,()=>{
            path('M-29 -241Q-55 0 -16 256H23Q-8 0 34 -241Z',k%2?g(0,-210,0,240,'#fffaaf','#f88e46','#8d2550'):g(0,-210,0,240,mint,'#158da4','#232151'),ink,4);
          });
        }
        ellipse(0,-13,378,95,null,ink,51);
        ellipse(0,-13,378,95,null,gold,39);
        for(let i=0;i<78;i++){
          const a=i*Math.PI/39;
          circle(Math.sin(a)*378,Math.cos(a)*95-13,6,'#da4343');
        }
        for(let i=-4;i<5;i++)at(i*71,83,1,0,()=>path('M-35 0Q0 112 35 0',null,gold,5));
        ellipse(-95,-139,145,36,'#fffed94f');
      });
      circle(0,12,84,ink,gold,10);
      circle(0,12,67,'#097288','#fff9d6',5);
      star(0,12,6.5,'#ffdf72');
      for(const x of [-150,72])rect(x,243,108,92,8,'#ab3944',ink,7);
      for(let i=0;i<9;i++)rect(-140+36*i,256,23,41,8,mint,ink,5);
      rect(-177,226,391,20,8,gold,ink,5);
      path('M-319 285L-132 319H163L314 276Q243 475 60 464H-123Q-254 451 -319 285Z',g(0,294,0,473,'#ff883c','#b03b41','#4b2853'),ink,8);
      path('M-310 295Q10 389 299 289M-244 399Q0 486 228 396',null,gold,12);
      for(let k=-4;k<=4;k++)circle(k*51,384-k*k*1.6,16,'#165675',gold,6);
      for(const x of [-302,302])at(x,238,1,0,()=>{
        path('M0 43V-85L83 -69L0 -39',null,ink,7);
        path('M4 -83L74 -68L4 -44','#ff4f44');
      });
      for(const x of [-106,110]){
        path('M'+x+' 458V514',null,ink,4);
        circle(x,515,17,'#fcce64',ink,4);
      }
    });
  }
}

export function carousel({path,circle,rect,at,gradient:g,star}){
  const ink='#471336',gold='#ffcc63',red='#d6264a',white='#fff3c7';
  for(let i=0;i<13;i++){
    at(85*i,400+42*Math.sin(i*.72),1,0,()=>{
      path('M0 0Q40 28 85 0',null,ink,5);
      circle(22,12,9,white);circle(57,15,9,gold);
    });
  }
  path('M503 94V15L608 40L504 71',red,gold,7);
  rect(417,300,166,540,35,g(412,0,579,0,'#8b2450','#ffbe54','#b8373c'),ink,5);
  for(let y=393;y<817;y+=64){
    path('M421 '+y+'L582 '+(y+40),null,white,16);
  }
  rect(60,811,880,104,25,red,ink,10);
  for(let i=0;i<19;i++)circle(111+i*43,868,16,white,gold,7);
  for(const y of [790,912])rect(40,y,920,34,13,gold,ink,7);
  for(const [x,y,s,c] of [[141,598,.7,'#f79455'],[812,570,.78,'#ac93e9'],[594,648,.94,'#ff7a61'],[351,533,1,'#e4f7fe']]){
    rect(x-11,270,22,519,9,g(x-11,0,x+9,0,'#b25033',white,'#fbac43'),ink,4);
    at(x,y,s,0,()=>{
      path('M-69 -48Q-140 -65 -137 57Q-113 -3 -98 38Q-106 4 -61 -4Z',gold,ink,5);
      path('M-102 -15Q-90 -56 13 -34L31 -95Q7 -86 14 -139L42 -117Q87 -128 122 -61Q118 -33 91 -40L69 -54L77 2L135 37L127 76L102 66L100 43L39 29L-38 45L-88 82L-92 105L-126 95L-104 53L-68 20Q-112 11 -102 -15Z',c,ink,5);
      path('M40 -118Q-18 -114 -41 -54L-22 -62L-44 -30Q-5 -28 19 -58Z',gold,ink,5);
      path('M-79 -39L9 -36Q-12 22 -55 4Z',red,ink,4);
      star(-38,-18,1.55,gold);
      circle(71,-89,8,ink);
      circle(69,-92,3,white);
      path('M90 -92L82 -53M21 -17L73 -37',null,red,9);
    });
  }
  for(let i=0;i<9;i++){
    const x=32+104*i;
    const arc=x=>500+(x-500)*.53;
    path('M500 81Q'+arc(x+104)+' 213 '+(x+104)+' 272V328Q'+(x+52)+' 425 '+x+' 328V272Q'+arc(x)+' 213 500 81Z',i%2?white:red,ink,4);
    circle(x+52,320,22,'#1d8c9d',gold,6);
    star(x+52,317,1.6,white);
  }
  rect(21,260,956,34,17,gold,ink,7);
  for(let i=0;i<34;i++)circle(53+27*i,276,6,white);
  circle(500,94,32,gold,ink,5);
}
