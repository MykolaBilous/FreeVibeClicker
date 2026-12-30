import {showDialog} from '../../shared/dialogs.js';
import {translator} from '../../shared/locale.js';
import {atlas} from '../../shared/scene.js';
import {label,resources} from './catalog.js';
import {icon} from './guide.js';

const names=[
  label('Дім лисеняти','Fox Cottage'),label('Пекарня','Bakery'),label('Вітряк','Windmill'),
  label('Годинникова вежа','Clock Tower'),label('Обсерваторія','Observatory'),label('Замок','Castle')
];
const title=label('Долина Аврори','Aurora Valley');
const build=label('Збудувати','Build'),upgrade=label('Покращити','Upgrade');
const done=label('Завершено','Complete');
const tip=label('Пройди новий рівень кампанії й отримай 1 вогник.','Beat a new campaign level to earn 1 light.');
const finale=label('Усі вогні долини сяють!','Every light in the valley shines!');
const lights=label('Вогники','Lights');
const previous=label('Попередня будівля','Previous building'),next=label('Наступна будівля','Next building');
const visit=label('Розбудувати долину','Build the valley');
const t=translator(resources);

// A first win lights one lantern. Six buildings at 1 + 4 + 9 each use all 84.
const spent=[0,1,5,14];
const price=tier=>spent[tier+1]-spent[tier];
const houses=atlas('aurora','village',3,2);
const landscape=new Image(),sprites=new Image();
landscape.src='games/aurora/valley.webp';
sprites.src=houses.url;
const sites=names.map((_,i)=>({x:200+300*(i%3),y:(i<3?470:760)-(i%3===1?28:0)}));

function star(ctx,x,y,r,bright){
  ctx.beginPath();
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5, radius=i%2 ? .52*r : r;
    ctx.lineTo(x+Math.sin(a)*radius,y-Math.cos(a)*radius);
  }
  ctx.closePath();
  ctx.fillStyle=bright?'#ffe676':'#6078a5';
  ctx.fill();
  ctx.strokeStyle=bright?'#e58719':'#243764';
  ctx.lineWidth=3;
  ctx.stroke();
}

function drawSite(ctx,i,tier,selected,ready){
  const {x,y}=sites[i];
  ctx.save();
  ctx.translate(x,y);
  const glow=ctx.createRadialGradient(0,0,18,0,0,173);
  glow.addColorStop(0,tier ? '#fffbb6' : '#77d7ff');
  glow.addColorStop(1,tier ? '#ffc74800' : '#78caff00');
  ctx.fillStyle=glow;
  ctx.fillRect(-174,-174,348,348);
  function oval(y,w,h,color){
    ctx.beginPath();
    ctx.ellipse(0,y,w,h,0,0,2*Math.PI);
    ctx.fillStyle=color;
    ctx.fill();
  }
  oval(103,139,37,'#1425588a');
  oval(95,137,38,'#507fc0');
  oval(86,137,39,tier?'#fffbf3':'#b7e1ff');
  ctx.lineWidth=selected?10:4;
  ctx.strokeStyle=selected?'#ffda59':'#ecfaff';
  ctx.stroke();
  if(selected){
    ctx.beginPath();
    ctx.moveTo(-22,-151);
    ctx.lineTo(22,-151);
    ctx.lineTo(0,-122);
    ctx.closePath();
    ctx.fillStyle='#ffe16e';
    ctx.fill();
    ctx.lineWidth=5;
    ctx.strokeStyle='#703e42';
    ctx.stroke();
  }
  const side=205+tier*15;
  if(!tier) ctx.globalAlpha=selected ? .83 : .56;
  houses.draw(ctx,sprites,i,-side/2,108-side,side,side);
  ctx.globalAlpha=1;
  if(tier>=2){
    star(ctx,-104,-52,17,true);
    star(ctx,100,-72,13,true);
    if(tier===3){
      star(ctx,129,-42,11,true);
      star(ctx,-80,-94,10,true);
    }
  }
  ctx.lineWidth=6;
  ctx.strokeStyle=selected?'#ffdb5b':'#fff5ca';
  if(tier){
    ctx.beginPath();
    ctx.roundRect(-71,86,142,52,26);
    ctx.fillStyle='#202f61';
    ctx.fill();
    ctx.stroke();
    for(let n=0;n<3;n++) star(ctx,(n-1)*42,112,19,n<tier);
  }else{
    oval(96,36,36,ready?'#00898a':'#334d80');
    ctx.stroke();
    ctx.fillStyle='#fff';
    ctx.fillRect(-20,90,40,12);
    ctx.fillRect(-6,76,12,40);
  }
  ctx.restore();
}

export function village({get,campaign,save,sound,pause}){
  const town=get('aurora-town');
  const win=document.createElement('button');
  win.id='aurora-village-win';
  win.hidden=true;
  win.innerHTML=icon(10,'villageWin')+'<span></span>';
  get('resume').after(win);
  const dialog=document.createElement('dialog');
  dialog.id='aurora-village';
  dialog.setAttribute('aria-labelledby','aurora-village-title');
  dialog.innerHTML=`
    <canvas id="aurora-valley" width="1000" height="1000"></canvas>
    <div class="aurora-village-panel">
      <header>
        <h2 id="aurora-village-title"></h2>
        <span class="aurora-lights">${icon(10,'balance')}<b></b></span>
        <button class="close-button" data-close autofocus></button>
      </header>
      <div class="aurora-site">
        <button id="aurora-prev-site"></button>
        <div aria-live="polite"><strong></strong><small></small></div>
        <button id="aurora-next-site"></button>
      </div>
      <button id="aurora-build"><span></span><b>${icon(10,'price')}<span></span></b></button>
      <p></p>
    </div>`;
  get('game').after(dialog);
  const canvas=get('aurora-valley');
  const ctx=canvas.getContext('2d');
  const purchase=get('aurora-build');
  const back=get('aurora-prev-site'),forward=get('aurora-next-site');
  const find=selector=>dialog.querySelector(selector);
  const tiers=names.map((_,i)=>{
    const level=campaign.village?.[i];
    return Number.isInteger(level) && level>=0 && level<=3 ? level : 0;
  });
  const balance=()=>Math.max(0,campaign.completed-tiers.reduce((sum,n)=>sum+spent[n],0));
  const affordable=tier=>tier<3 && price(tier)<=balance();
  let selected=0,won=false;
  function draw(){
    if(!dialog.open) return;
    ctx.clearRect(0,0,1000,1000);
    if(landscape.naturalWidth) ctx.drawImage(landscape,0,0,1000,1000);
    tiers.forEach((tier,i)=>drawSite(ctx,i,tier,i===selected,affordable(tier)));
  }
  function sync(game){
    won=game.status==='won' && campaign.preferredMode==='campaign';
    town.disabled=game.status!=='playing';
    refresh();
  }
  function refresh(){
    const count=balance();
    const ready=tiers.some(affordable);
    town.querySelector('b').textContent=count;
    town.dataset.ready=String(ready);
    win.hidden=!(ready && won);
    win.querySelector('span').textContent=t(visit);
    if(!dialog.open) return;
    const level=tiers[selected];
    const max=level===3;
    const meter=t('Рівень {level}',{level})+' / 3';
    get('aurora-village-title').textContent=t(title);
    find('.close-button').setAttribute('aria-label',t('Закрити'));
    find('.aurora-lights b').textContent=count;
    find('.aurora-lights').setAttribute('aria-label',t(lights)+' '+count);
    back.setAttribute('aria-label',t(previous));
    forward.setAttribute('aria-label',t(next));
    canvas.setAttribute('aria-label',t(names[selected])+' · '+meter);
    find('.aurora-site strong').textContent=t(names[selected]);
    find('.aurora-site small').textContent=meter;
    purchase.disabled=!affordable(level);
    const action=t(max?done:level?upgrade:build);
    find('#aurora-build > span').textContent=action;
    purchase.setAttribute('aria-label',max?action:action+' · '+t(lights)+' '+price(level));
    find('#aurora-build b').hidden=max;
    find('#aurora-build b span').textContent=max?'':price(level);
    find('p').textContent=t(tiers.every(n=>n===3)?finale:tip);
    draw();
  }
  function select(i){
    selected=(i+sites.length)%sites.length;
    refresh();
  }
  back.onclick=()=>select(selected-1);
  forward.onclick=()=>select(selected+1);
  dialog.onkeydown=e=>{
    if(e.key==='ArrowLeft' || e.key==='ArrowRight'){
      e.preventDefault();
      select(selected+(e.key==='ArrowLeft'?-1:1));
    }
  };
  canvas.onclick=e=>{
    const rect=canvas.getBoundingClientRect();
    const x=1000*(e.clientX-rect.left)/rect.width,y=1000*(e.clientY-rect.top)/rect.height;
    const i=sites.findIndex(s=>Math.abs(s.x-x)<150 && Math.abs(s.y-y)<145);
    if(i>=0) select(i);
  };
  purchase.onclick=()=>{
    if(!dialog.open || !affordable(tiers[selected])) return;
    tiers[selected]++;
    campaign.village=tiers;
    save();
    sound('match');
    refresh();
  };
  town.onclick=win.onclick=()=>{
    if(pause.paused) return;
    if(!affordable(tiers[selected])){
      const target=tiers.findIndex(affordable);
      if(target>=0) selected=target;
    }
    showDialog(dialog);
    pause.set('controls',true);
  };
  dialog.onclose=()=>pause.set('controls',dialog.open);
  for(const image of [sprites,landscape]) image.addEventListener('load',draw);
  return {
    sync,
    dispose(){
      for(const image of [sprites,landscape]) image.removeEventListener('load',draw);
      town.onclick=dialog.onclose=null;
      if(dialog.open) dialog.close();
      dialog.remove();
      win.remove();
    }
  };
}
