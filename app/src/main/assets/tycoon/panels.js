import {tr,shops,places,staff,seats,genres,themes,sizes,gameName} from './catalog.js';
import {chapters} from './story.js';
import {offer,level,trainPrice,mail,briefs,trend,sizeOpen,variety,tickPower,pipPower,awards} from './model.js';
import {pip,hasPip,winCoins} from '../winter/catalog.js';
import * as inv from './inventory.js';
import * as business from './company.js';
import {button,icon} from './markup.js';

export const coins = price => icon('coin')+price.toLocaleString();
export function thumb(sheet,index) {
  if (sheet==='fair' || (sheet==='props' && index>=12)) {
    if (sheet==='props') index-=11;
    return `<span aria-hidden="true" class="ty-thumb ty-fair" style="background-position:${index%2*100}% ${Math.floor(index/2)*100}%"></span>`;
  }
  if (sheet==='props' && index>=9) return '<span class="ty-thumb ty-gift ty-gift-'+index+'"></span>';
  const cols=sheet==='rooms'?2:3,rows=sheet==='props'?3:2;
  return `<span aria-hidden="true" class="ty-thumb ty-${sheet}" style="background-position:${100*(index%cols)/(cols-1)}% ${100*Math.floor(index/cols)/(rows-1)}%"></span>`;
}
function item(name,desc,picture,action='',foot='') {
  return `<div class="ty-item">${picture}<div><strong>${name}</strong><small>${desc}</small></div>${action}${foot}</div>`;
}
function note(text) {return '<p class="ty-note">'+text+'</p>';}
const small = text => '<small class="ty-why">'+text+'</small>';
const owned = '<span class="ty-check">✓</span>';
function product(s,kind,i,name,picture,desc) {
  const {price,available,lock,owned:bought}=offer(s,kind,i);
  let foot = '';
  if (!bought && lock) foot=small(tr(lock));
  else if (!bought && !available) foot=small(tr('Бракує монет|Coins needed')+' · '+(price-s.coins));
  const label=tr(kind==='team'?'Найняти|Hire':'Купити|Buy')+' · '+name+' · '+price;
  const buy=button('buy-'+kind+'-'+i,coins(price),'ty-buy','aria-label="'+label+'" '+(available?'':'disabled'));
  return item(name,desc,picture,bought?owned:buy,foot);
}

function shop(s,kind) {
  const decorText=['+3 до оцінки|+3 review points','+10 % до продажів|+10% sales','+20 % до фанів|+20% fans'];
  let top='';
  if (kind==='hardware' && !inv.studio(s).desks) top=workplaces(s);
  if (kind==='office') top=(!s.depot.movers?service(s,'movers'):'')+
    note(tr('Ціна включає перевезення столів і техніки команди. Декор залишиться за старою адресою. Доставка|Price includes relocating team desks and computers. Décor stays behind. Moving fee')+' '+amount(0,inv.relocationCost(s)));
  return top+shops[kind].map(([name],i)=>{
    if (!i && kind!=='decor') return '';
    let art,desc;
    if(kind==='hardware') {
      art=thumb('props',i);
      desc=tr(i===1?'+1 за дотик|+1 per tap':'Модернізація ПК Рудика · +1 за дотик|Upgrade Rusty’s computer · +1 per tap');
    } else if(kind==='software') {
      art=icon('software');
      desc=tr('+5 до оцінки|+5 review points');
    } else if(kind==='office') {
      art=thumb('rooms',i);
      desc=tr('Ліміт столів|Desk limit')+' · '+seats[i]+' · '+(i<3?tr(sizes[i]):tr('Прем’єра|Premiere'));
    } else {
      art=thumb('props',5+i);
      desc=tr(decorText[i]);
    }
    return product(s,kind,i,tr(name),art,desc);
  }).join('');
}
function training(s,i) {
  const price=trainPrice(s,i);
  return button('train-'+i,tr('Навчити|Train')+' '+coins(price),'ty-train',s.coins<price||s.line>=0||s.report?'disabled':'');
}
function team(s) {
  const count=(s.team+1)+'/'+inv.studio(s).desks;
  const info=tr('Місця|Seats')+' '+count+' · '+tr('Прогрес за 2 с|Work per 2s')+' +'+tickPower(s);
  const branches=business.unlocked(s) && !s.report;
  const fit=s.line<0 && !s.report && s.software && s.team+1<seats[s.office] && inv.studio(s).pc.length<=s.team+1 ?
    workplaces(s)+button('fixtures',tr('Майно й склад|Inventory and storage'),'ty-wide'):'';
  const helper=hasPip(s)?item(tr(pip.name)+tr(' · Пінгвін-програміст| · Penguin coder'),
    tr('Зимовий пас · власний ноутбук|Winter pass · own laptop')+'<br>+'+pipPower(s)+tr(' за 2 с · Рівень | per 2s · Level ')+(1+s.pipTraining),
    thumb('fair',0),owned,s.pipTraining<2?training(s,pip.id):''):'';
  return (branches?'<h3>'+tr('Головна студія · розробка ігор|Main studio · game development')+'</h3>':'') + note(info) + fit + helper + staff.map(([name,role,bonus],i)=>{
    const title=tr(name)+' · '+tr(role);
    const image=thumb('cast',i);
    const value=[0,1,4,12,1,20][i]*Math.max(1,level(s,i));
    const stat=i ? '+'+value+' '+tr(bonus).toLowerCase() : tr(bonus);
    if (i>s.team) return product(s,'team',i,title,image,stat);
    const rank=i?' · '+tr('Рівень|Level')+' '+level(s,i):'';
    const train=i && level(s,i)<3 ? training(s,i) : '';
    return item(title,stat+rank,image,owned,train);
  }).join('') + (s.team+1===seats[s.office] && s.office<3 ? button('office',tr('Переглянути офіси|Browse offices'),'ty-wide') : '')+
    (branches?button('company',icon('company')+tr('Найм у філіях|Branch hiring')+icon('next'),'ty-wide'):'');
}

function post(s) {
  const total=mail(s);
  const bank=note(tr('Продажі за час відсутності|Royalties')+' · '+total+'<br>'+
    tr('За кожну перемогу в каталозі студія отримує |Each win in the game library earns the studio ')+coins(winCoins(s)))+
    button('collect',tr('Забрати|Collect')+' '+coins(total),'ty-wide ty-main',total?'':'disabled');
  return bank + '<h3>'+tr('Замовлення|Commissions')+'</h3>'+
    note(tr('Обери замовлення замість власного задуму. Премія надійде разом із продажами.|Take a brief instead of starting your own idea. The bonus is paid at launch.'))+
    briefs(s).map(({order,genre,theme,bonus})=>{
      const info=tr(genres[genre])+' · '+tr(themes[theme]);
      const label=tr(sizes[order-1])+' · +'+bonus;
      const lock=s.project ? tr('Заверши поточну гру|Finish your current game') : !s.software ? tr('Потрібен Pixel Kit|Needs Pixel Kit') : !sizeOpen(s,order-1) ? tr('Потрібен лофт|Requires loft') : '';
      return item(info,label,icon('post'),button('brief-'+order,tr('Взяти|Take'),'ty-buy',lock?'disabled':''),lock?small(lock):'');
    }).join('');
}

function project(s,draft) {
  const {genre,theme,size}=draft;
  const group=(key,name,values,selected)=>'<h3>'+tr(name)+'</h3><div class="ty-options">'+values.map((label,i)=>{
    const locked=key==='size' && !sizeOpen(s,i);
    const hot=key==='genre' && trend(s)===i;
    return button('pick-'+key+'-'+i,(hot?icon('star'):'')+tr(label),'',
      'aria-pressed="'+(i===selected)+'" '+(locked?'disabled':''));
  }).join('')+'</div>';
  const benefits=[
    business.unlocked(s) && tr('Компанія · продажі +|Company · sales +')+business.releaseBonus(s)+'%',
    business.unlocked(s) && s.company.markets[genre] && tr(business.markets[genre][0])+' · '+tr('продажі ×|sales ×')+business.distribution(s.company,genre),
    trend(s)===genre && tr('Хіт сезону · продажі +25 %|Trending · sales +25%'),
    variety(s,genre,theme) && tr('Новинка · оцінка +7|New pairing · rating +7')
  ].filter(Boolean);
  return group('genre','Жанр|Genre',genres,genre)+group('theme','Тема|Theme',themes,theme)+
    group('size','Розмір|Size',sizes.slice(0,3),size)+
    note(benefits.join('<br>')||tr('Знайоме поєднання|Familiar pairing'))+
    (s.office<2?small(tr('Більші ігри відкриваються після переїзду.|Move to unlock larger games.')):'')+
    button('start',tr('Розпочати|Start')+' · '+tr(sizes[size]),'ty-main ty-wide');
}

function journal(s) {
  const medals=awards(s);
  const pending=medals.some(a=>a.earned && !a.paid);
  const prizes=medals.map(({name,current,target,prize,paid,earned},i)=>
    item(tr(name),current+' / '+target,icon('star'),paid?owned:button('claim-'+i,coins(prize),'ty-buy',earned?'':'disabled'))).join('');
  const chaptersList=chapters.slice(0,s.chapter+1).map(([name],i)=>
    button('replay-'+i,(i+1)+'. '+tr(name)+icon('next'),'ty-replay')).reverse().join('');
  const games=s.portfolio.map(p=>item(gameName(p),tr(sizes[p.size])+' · '+p.score+'/100 · +'+(p.sales+p.bonus),icon('project'))).join('');
  return note(tr('Релізи|Releases')+' '+s.releases+' · '+tr('Замовлення|Jobs')+' '+s.orders+
    ' · '+tr('Рекорд|Best')+' '+s.best+'/100')+
    '<details id="ty-medals" '+(pending?'open':'')+'><summary>'+tr('Нагороди|Awards')+' · '+medals.filter(a=>a.earned).length+'/'+medals.length+'</summary>'+prizes+'</details>'+
    '<details open><summary>'+tr('Сценки|Scenes')+' · '+(s.chapter+1)+'/'+chapters.length+'</summary>'+chaptersList+'</details>'+
    (games?'<h3>'+tr('Останні релізи|Recent launches')+'</h3>'+games:'');
}

export function panel(key,s,draft,ui) {
  if (key==='pack') {
    const {sku,slot}=ui.pack,q=inv.quote(s,'send',sku,1,slot);
    return [tr('Перевезення|Moving'),note(address(s)+' → '+tr('Склад|Storage'))+
      item(tr(inv.product(sku)[0]),tr('Послуги вантажників|Moving fee'),thumb('props',sku),
        button('dispatch',amount(0,q.coins),'ty-buy',q.ok?'':'disabled'),q.reason?small(tr(q.reason)):'')+
      (q.reason && inv.used(s.depot)>=s.depot.space?service(s,'rack'):'')];
  }
  if (key==='moving'||Object.hasOwn(inventoryTabs,key)) return inventory(s,key,ui);
  if (business.unlocked(s)) {
    if (['manage','upgrades','swap'].includes(key)) return [siteTitle(s.company),management(s,ui,key)];
    if (key==='market') return [tr('Нова філія|New branch'),market(s)];
    if (Object.hasOwn(pages,key)) return [tr('Компанія|Company'),company(s,key,ui)];
  }
  switch (key) {
    case 'project':return [tr('Нова гра|New game'),project(s,draft)];
    case 'team':return [tr('Команда й навчання|Team & training'),team(s)];
    case 'post':return [tr(places.post),post(s)];
    case 'journal':return [tr('Щоденник|Journal'),journal(s)];
    default:return [tr(places[key]),shop(s,key)];
  }
}

const pages={company:'Філії|Branches',lab:'Наука|Research',markets:'Ринки|Markets',deals:'Контракти|Contracts'};
const resourceIcons=['coin','fans','science'];
const amount=(i,n)=>icon(resourceIcons[i])+compact(n);
export const compact=n=>n<100000?n.toLocaleString():Intl.NumberFormat(document.documentElement.lang,{notation:'compact',maximumFractionDigits:1}).format(n);
export const metrics=(values,live=false)=>'<span class="ty-metrics"'+(live?' data-income':'')+'>'+
  values.map((n,i)=>'<span aria-label="'+tr(business.resources[i])+'">'+icon(resourceIcons[i])+'<span>'+compact(n)+'</span></span>').join('')+'</span>';
export const flow=rate=>metrics(rate)+' '+tr('/ хв|/ min');
export const siteTitle=(c,i=c.active)=>tr(business.buildings[c.sites[i].type].name)+' №'+(i+1);
export const payout=()=>button('payout',tr('Зібрати з усіх|Collect all')+metrics([0,0,0],true),'ty-payout');
const choose=(action,name,current,ready=false)=>button(action,tr(name),ready?'ty-reward':'','aria-pressed="'+current+'"');
export const choices=(action,names,selected)=>'<div class="ty-options">'+names.map((name,i)=>choose(action+'-'+i,name,i===selected)).join('')+'</div>';
function purchase(action,name,price,funds) {
  return button(action,'<span>'+name+'</span>'+amount(0,price),'ty-buy ty-cost',funds<price?'disabled':'');
}
function offices(s,ui) {
  const c=s.company,stats=business.totals(s);
  const count=c.sites.length;
  const last=Math.max(0,Math.ceil(count/5)-1);
  const header='<div class="ty-summary"><strong>'+tr('Дохід усіх філій|All branch income')+'</strong>'+
    (count?'<div>'+flow(stats.rate)+'</div>'+payout():
      '<p>'+tr('Найми команду у філії, щоб заробляти навіть поза грою.|Hire a branch team to earn while away.')+'</p>')+
    '</div>'+button('market',icon('company')+tr('Нова філія|New branch'),'ty-wide ty-main');
  const hub=item(tr(shops.office[s.office][0]),tr('Розробка ігор|Game development'),thumb('rooms',s.office),
    button('room',tr('Увійти|Visit'),'ty-buy'));
  const list=c.sites.slice(ui.page*5,ui.page*5+5).map((o,j)=>{
    const i=ui.page*5+j;
    const label=siteTitle(c,i);
    const working=business.working(o);
    return '<button data-act="visit-'+i+'" class="ty-site"><span class="ty-window ty-window-'+o.type+'"></span>'+
      '<span><strong>'+label+'</strong><small>'+tr('Працюють|Working')+' '+working+'/'+business.people(o)+
      ' · '+tr('Поверхи|Floors')+' '+o.floors+'</small><small>'+(working?flow(business.rates(s,o)):
        tr('Облаштувати поверх|Set up floor'))+'</small></span>'+icon('next')+'</button>';
  }).join('');
  const pager=last?'<div class="ty-line">'+button('page-'+(ui.page-1),icon('back'),'',
    ui.page?'':'disabled')+(ui.page+1)+' / '+(last+1)+button('page-'+(ui.page+1),icon('next'),'',
    ui.page===last?'disabled':'')+'</div>':'';
  return header+list+pager+'<h3>'+tr('Головна студія|Main studio')+'</h3>'+hub;
}
function market(s) {
  return note(tr('У ціні один порожній поверх. Столи й ПК купуються окремо.|Includes one empty floor. Desks and PCs cost extra.'))+
    business.buildings.map(({name},i)=>{
      const price=business.officePrice(s.company,i);
      const desc=icon(resourceIcons[i])+tr(business.resources[i])+' +50%<br>'+business.perFloor(i)+' '+tr('столів на поверх|desks per floor');
      return item(tr(name),desc,'<span class="ty-window ty-window-'+i+'"></span>',purchase('acquire-'+i,tr('Купити|Buy'),price,s.coins),
        price>s.coins?small(tr('Бракує монет|Coins needed')+' · '+compact(price-s.coins)):'');
    }).join('')+button('company',icon('back')+tr('Мої філії|My branches'),'ty-wide');
}
function markets(s) {
  const staff=business.totals(s).people;
  return note(icon('team')+compact(staff)+' · '+amount(1,s.fans)+'<br>'+
    tr('Множник діє на нові ігри жанру, відсоток — на всі філії.|The multiplier boosts new games in this genre. The percentage boosts all branches.'))+
    business.markets.map((_,i)=>{
      const {name,level,people,fans,price,next,bonus,ready}=business.marketOffer(s,i,staff);
      const desc=tr(genres[i])+' ×'+next+'<br>'+tr(business.resources[i%3])+' +'+bonus+'%';
      return item(tr(name)+' · '+tr('Рів. |Lv. ')+(level+1),desc,icon('city'),
        button('distribute-'+i,'<span>'+tr(level?'Покращити|Upgrade':'Відкрити|Open')+'</span><span>'+amount(0,price)+'</span><span>'+amount(1,fans)+'</span>','ty-buy ty-bill ty-cost',ready?'':'disabled'),
        staff<people?small(tr('Команда|Staff')+' · '+compact(staff)+' / '+compact(people)):'');
    }).join('');
}
function lab(s) {
  const c=s.company;
  const bonuses=['+20% монет від філій|+20% branch coins','+25% фанів від філій|+25% branch fans',
    '+25% продажів ігор і +10% науки|+25% game sales and +10% research'];
  return note(amount(2,c.science)+' · '+tr('Дослідники заробляють бали для всієї компанії.|Researchers earn points for the entire company.'))+
    (s.company.sites.length?payout():'')+'<h3>'+tr('Бонус за рівень|Bonus per level')+'</h3>'+
    business.technologies.map((name,i)=>{
      const price=business.techPrice(c,i);
      return item(tr(name)+' · '+c.tech[i],tr(bonuses[i]),icon(['hardware','fans','software'][i]),
        button('research-'+i,'<span>'+tr('Вивчити|Research')+'</span>'+amount(2,price),'ty-buy ty-cost',c.science>=price?'':'disabled'));
    }).join('');
}
function deals(s) {
  return '<h3>'+tr('Раунд|Round')+' '+(s.company.round+1)+'</h3>'+
    note(tr('Одна нагорода за раунд. Після вибору всі цілі оновляться.|One reward per round. Claim it to reset all goals.'))+
    business.contracts(s).map(({resource,genre,target,current,prize,amount:n},i)=>{
      const name=genre==null?tr('Збери з філій|Collect from branches')+' '+amount(resource,target):
        tr('Релізи|Launches')+' · '+tr(genres[genre]);
      return item(name,compact(Math.min(current,target))+' / '+compact(target),icon(genre==null?'post':'project'),
        button('deal-'+i,'+'+amount(prize,n),'ty-buy',current>=target?'':'disabled'),
        '<progress value="'+Math.min(current,target)+'" max="'+target+'"></progress>');
    }).join('')+button('project',tr('Розробити гру|Make a game'),'ty-wide');
}
function company(s,key,ui) {
  const ready=business.contracts(s).some(d=>d.current>=d.target);
  const tabs=Object.entries(pages).map(([id,name])=>choose(id,name,key===id,ready && id==='deals')).join('');
  return '<div class="ty-options ty-pages">'+tabs+'</div>'+({company:offices,markets,lab,deals})[key](s,ui);
}

export function floorState(s) {
  const {office:o,room,limit}=inv.location(s);
  const staff=inv.roster(room),free=business.freeSeats(room);
  const waiting=staff.length-room.pc.length,empty=room.desks-room.pc.length;
  const full=staff.length===limit.desks && !waiting;
  const step=waiting>0?1:(free||full)?2:empty?1:0;
  const hint=waiting>0?tr('Чекають на ПК|Waiting for PCs')+' · '+waiting:
    full?tr('Усі місця зайняті|Floor full'):
    free?tr('Місць для найму|Ready to hire')+' · '+free:
    empty?tr('Столів без ПК|Desks without PCs')+' · '+empty:
    tr('Місць під столи|Desk spaces')+' · '+(limit.desks-room.desks);
  return {o,room,limit,staff,free,full,step,hint};
}

const floorLabel=i=>tr('Поверх |Floor ')+(i+1);
function floorPicker(floor,total,caption,swap) {
  const index=swap?swap.other:floor,last=swap?swap.targets.length-1:total-1;
  return '<div class="ty-line ty-floor">'+
    button(swap?'swapDown':'floorDown','‹','','aria-label="'+tr('Поверх нижче|Floor below')+'" '+(index===0?'disabled':''))+
    '<div><strong>'+floorLabel(floor)+' / '+total+'</strong><small>'+caption+'</small></div>'+
    button(swap?'swapUp':'floorUp','›','','aria-label="'+tr('Поверх вище|Floor above')+'" '+(index===last?'disabled':''))+'</div>';
}
function gains(before,after) {
  return after.map((n,i)=>n===before[i]?'':'<span>'+icon(resourceIcons[i])+
    (n>before[i]?'+':'')+compact(n-before[i])+'</span>').join('');
}
function hireList(s,state,n) {
  const {o,room,staff,free}=state;
  const before=business.rates(s,o);
  return business.roles.map(({name,sprite},i)=>{
    const count=staff.split(String(i)).length-1;
    if (!free && !count) return '';
    let action='',desc=tr(business.resources[i]);
    if (free) {
      const price=business.hirePrice(o,i,n);
      const rooms=o.rooms.slice();
      rooms[s.company.floor]={...room,staff:inv.staffCode(staff+String(i).repeat(n))};
      desc='<span class="ty-metrics">'+gains(before,business.rates(s,{...o,rooms}))+'</span>';
      action=button('hire-'+i,tr('Найняти|Hire')+' ×'+n+'<br>'+amount(0,price),'ty-buy',
        'aria-label="'+tr('Найняти|Hire')+' · '+tr(name)+' ×'+n+' · '+price+'" '+(s.coins<price?'disabled':''));
    }
    return item(tr(name)+' · '+count,desc,thumb('cast',sprite),action);
  }).join('');
}

const editButton=()=>button('edit',icon('edit')+tr('Редагувати кімнату|Edit room'),'ty-wide ty-room-edit');
function floorPanel(s,ui) {
  const state=floorState(s);
  const {o,room,limit,staff,free,full,hint}=state;
  const step=ui.step??state.step;
  const steps=[['Столи|Desks',room.desks+'/'+limit.desks,'desk'],['ПК|PCs',room.pc.length,'hardware'],
    ['Команда|Team',staff.length,'team']];
  const trail='<div class="ty-steps">'+steps.map(([label,count,key],i)=>
    button('step-'+i,icon(key)+'<span>'+tr(label)+'</span><b>'+count+'</b>','',
      'aria-pressed="'+(i===step)+'"')).join(icon('next'))+'</div>';
  const available=[limit.desks-room.desks,room.desks-room.pc.length,free][step];
  const n=Math.min([1,5,30][ui.batch],available);
  let content='';
  if (available) {
    if (step===2) {
      content='<h3>'+tr('Приріст доходу за хвилину|Added income per minute')+'</h3>'+hireList(s,state,n);
    } else {
      const desk=step===0;
      const q=inv.quote(s,desk?'seat':'install',step,n);
      content=item(tr(desk?'Стіл|Desk':shops.hardware[1][0]),
        tr(desk?'Далі встанови ПК|Next, install a PC':'Для одного працівника|For one worker'),thumb('props',step),
        bill(s,desk?'seat':'install',tr(desk?'Купити|Buy':'Встановити|Install')+' ×'+n,step,n),
        q.reason?small(tr(q.reason)):'');
    }
  } else if (full) {
    const other=o.rooms.findIndex(r=>inv.roster(r).length<limit.desks || r.pc.length<limit.desks);
    content=other<0?button('upgrades',tr('Додати поверх|Add a floor')+icon('next'),'ty-wide ty-main'):
      button('goFloor-'+other,tr('Є місце · |Room available · ')+floorLabel(other)+icon('next'),'ty-wide ty-main');
  } else {
    const labels=['Додати стіл|Add a desk','Встановити ПК|Install a PC','Найняти команду|Hire staff'];
    content=button('step-'+state.step,tr(labels[state.step])+icon('next'),'ty-wide ty-main');
  }
  if (step===2 && !free && staff.length) content+='<h3>'+tr('На цьому поверсі|On this floor')+'</h3>'+hireList(s,state,0);
  const swap=staff.length && o.rooms.some(r=>r!==room && inv.roster(r).length)?
    button('swap',icon('team')+tr('Обмін між поверхами|Swap between floors'),'ty-wide'):'';
  const batch=available?choices('batch',['×1','×5','Макс.|Max'],ui.batch):'';
  return '<div class="ty-workspace"><div>'+floorPicker(s.company.floor,o.floors,hint)+editButton()+trail+batch+
    '</div><div>'+content+swap+button('supplies',icon('hardware')+tr('Інші ПК та декор|More PCs and décor'),'ty-wide')+'</div></div>';
}

function exchangePanel(s,ui) {
  const {o,staff}=floorState(s),c=s.company;
  const floor=ui.targets[ui.other],other=inv.roster(o.rooms[floor]);
  function select(action,team,selected) {
    return '<div class="ty-options ty-roles">'+business.roles.map(({name,sprite},i)=>
      button(action+'-'+i,thumb('cast',sprite)+tr(name),'','aria-pressed="'+(selected===i)+'" '+(team.includes(i)?'':'disabled'))).join('')+'</div>';
  }
  const ready=staff.includes(ui.here) && other.includes(ui.there) && ui.here!==ui.there;
  return '<h3>'+floorLabel(c.floor)+tr(' · Кого перевести?| · Who moves?')+'</h3>'+select('here',staff,ui.here)+
    floorPicker(floor,o.floors,tr('З ким помінятися|Swap with'),ui)+
    select('there',other,ui.there)+
    button('exchange',tr('Поміняти двох місцями|Swap two workers'),'ty-wide ty-main',ready?'':'disabled');
}

function upgrades(s) {
  const {office:o}=inv.location(s);
  const before=business.rates(s,o);
  const cost=business.focusPrice(o);
  const focus=business.resources.map((label,i)=>button('focus-'+i,icon(resourceIcons[i])+tr(label)+
    '<small>'+(o.focus===i?tr('Обрано|Active'):amount(1,cost))+'</small>','',
    'aria-pressed="'+(o.focus===i)+'" '+(o.focus===i||s.fans<cost?'disabled':''))).join('');
  return '<div class="ty-summary"><strong>'+tr('Усі поверхи філії|All branch floors')+'</strong><div>'+flow(before)+'</div></div>'+
    '<h3>'+tr('Більше місця|More space')+'</h3>'+
    item(tr('Новий поверх|New floor'),tr('До |Up to ')+business.perFloor(o.type)+tr(' столів · порожній| desks · empty'),icon('company'),
      purchase('expand',tr('Додати|Add'),business.floorPrice(o),s.coins))+
    '<h3>'+tr('Усі ресурси · +15%|All resources · +15%')+'</h3>'+
    item(tr('Мережа|Network')+' · '+o.gear,'<span class="ty-metrics">'+gains(before,business.rates(s,{...o,gear:o.gear+1}))+'</span>',
      icon('hardware'),purchase('upgrade',tr('Покращити|Upgrade'),business.gearPrice(o),s.coins))+
    '<h3>'+tr('Пріоритет · +50% до одного ресурсу|Focus · +50% to one resource')+'</h3>'+
    '<div class="ty-options ty-focus">'+focus+'</div><small>'+tr('Доступно |Available ')+amount(1,s.fans)+'</small>'+
    button('lab',icon('science')+tr('Наука для всіх філій|Research for all branches'),'ty-wide');
}
function management(s,ui,key) {
  const tabs=choose('manage','Поверх|Floor',key==='manage')+choose('upgrades','Розвиток|Upgrades',key==='upgrades');
  return '<div class="ty-options ty-local">'+button('company',icon('back')+tr('Філії|Branches'))+tabs+'</div>'+
    (key==='swap'?exchangePanel(s,ui):key==='upgrades'?upgrades(s):floorPanel(s,ui));
}
const inventoryTabs={fixtures:'Кімната|Room',supplies:'Купити|Shop',depot:'Склад|Storage',addresses:'Адреси|Locations'};
export function address(s) {
  const c=s.company;
  return c.active<0?tr(shops.office[inv.activeStudio(s)][0]):siteTitle(c)+' · '+tr('пов. |floor ')+(c.floor+1);
}
export function roomCounts(s) {
  const {room,limit}=inv.location(s);
  return tr('Столи|Desks')+' '+room.desks+'/'+limit.desks+' · '+tr('ПК|PCs')+' '+room.pc.length+'/'+room.desks+
    ' · '+tr('Декор|Décor')+' '+inv.decorCount(room)+'/'+limit.decor;
}
function bill(s,action,label,sku=0,n=1) {
  const q=inv.quote(s,action,sku,n);
  const price=amount(0,q.coins)+(q.science?' '+amount(2,q.science):'');
  return button(action+'-'+sku+'-'+n,(label?'<span>'+label+'</span>':'')+price,'ty-buy ty-bill',q.ok?'':'disabled');
}
function service(s,action) {
  const movers=action==='movers',d=s.depot;
  const title=movers?'Вантажники|Movers':d.space?'Розширити склад|Expand storage':'Купити склад|Buy storage';
  const desc=movers?tr('Найм один раз. Рейс за одиницю|One-time hire. Per item per trip')+' '+amount(0,inv.freight):
    tr('Ще 10 місць для зберігання|10 extra storage slots');
  return item(tr(title),desc,icon(movers?'truck':'depot'),movers && d.movers?owned:bill(s,action,''));
}
function workplaces(s,n=1) {
  const {room,limit}=inv.location(s);
  const desks=Math.min(n,limit.desks-room.desks),pcs=Math.min(n,room.desks-room.pc.length);
  return (desks?item(tr('Робоче місце|Workstation'),tr('Стіл без техніки|Desk without a computer'),thumb('props',0),bill(s,'seat','+'+desks,0,desks)):'')+
    (pcs && s.software?item(tr(shops.hardware[1][0]),tr('Встановити на стіл|Install on a desk'),thumb('props',1),bill(s,'install','+'+pcs,1,pcs)):'');
}

function addresses(s,ui) {
  const c=s.company;
  const home=shops.office.slice(0,s.office+1).map(([name],i)=>
    item(tr(name),i===s.office?tr('Головна студія|Main studio'):tr('Попередня студія|Former studio'),thumb('rooms',i),
      button('studio-'+i,tr('Вибрати|Select'),'ty-buy'))).join('');
  const sites=c.sites.slice(ui.page*5,ui.page*5+5).map((o,j)=>{
    const i=ui.page*5+j;
    return item(siteTitle(c,i),tr('Поверхи|Floors')+' · '+o.floors,icon('company'),
      button('destination-'+i,tr('Вибрати|Select'),'ty-buy'));
  }).join('');
  const last=Math.ceil(c.sites.length/5)-1;
  const pager=last>0?'<div class="ty-line">'+button('addrPage-'+(ui.page-1),icon('back'),'',ui.page?'':'disabled')+
    (ui.page+1)+' / '+(last+1)+button('addrPage-'+(ui.page+1),icon('next'),'',ui.page===last?'disabled':'')+'</div>':'';
  return '<h3>'+tr('Куди доставити?|Where to deliver?')+'</h3>'+
    (sites?'<h3>'+tr('Філії|Branches')+'</h3>'+sites+pager:'')+
    '<h3>'+tr('Студії|Studios')+'</h3>'+home;
}
function cargo(s,key,ui) {
  const d=s.depot,{room,limit,office}=inv.location(s);
  const buying=key==='supplies',shipping=key==='fixtures';
  const action=buying?(ui.stock?'stock':'install'):shipping?'send':'take';
  const decor=office?['+5% науки|+5% research','+5% монет|+5% coins','+5% фанів|+5% fans']:
    ['+3 до оцінки|+3 review points','+10% продажів|+10% sales','+20% фанів|+20% fans'];
  function benefit(sku) {
    if (!sku) return tr('Стіл без техніки|Desk without a computer');
    if (sku>=5) return tr(decor[sku-5]);
    if (sku===1) return tr('Базовий ПК|Basic PC');
    return office?'+'+(sku-1)*15+tr('% до виробітку|% output'):'+'+(sku-1)+tr(' до прогресу| progress');
  }
  const noDesk=action==='install' && room.pc.length>0 && room.desks===room.pc.length;
  const list=inv.goods.map(sku=>{
    if (buying && sku>=8) return '';
    const here=inv.here(s,sku),count=shipping?here:d.stock[sku];
    if (!buying && !count) return '';
    const space=action==='send'||action==='stock'?d.space-inv.used(d):inv.roomSpace(room,limit,sku);
    const n=Math.max(1,Math.min([1,5,30][ui.lot],space,buying?30:count));
    const q=inv.quote(s,action,sku,n);
    const name=tr(inv.product(sku)[0])+(!buying?' ×'+count:'');
    const desc=buying?benefit(sku):shipping?tr('На складі|In storage')+' · '+d.stock[sku]:tr('Тут|Here')+' · '+here;
    const verb=buying?'Купити|Buy':shipping?'На склад|Store':'Сюди|Deliver';
    const pc=sku>0 && sku<5;
    const reason=pc && noDesk && sku<=s.hardware?'':q.reason;
    const replace=sku===1 && noDesk?
      button('fixtures',tr('Для заміни відправ ПК на склад|Store a PC to replace it')+icon('next'),'ty-wide'):'';
    const group=!buying?'':sku===1?'<h3>'+tr('Комп’ютери|Computers')+'</h3>'+replace:
      sku===5?'<h3>'+tr(office?'Декор поверху|Floor décor':'Декор студії|Studio décor')+'</h3>':'';
    return group+item(name,desc,thumb('props',sku),bill(s,action,tr(verb)+' ×'+n,sku,n),reason?small(tr(reason)):'');
  }).join('');
  const batches=choices('lot',['×1','×5','Макс.|Max'],ui.lot);
  if (buying) return choices('stockMode',['У кімнату|To room','На склад|To storage'],ui.stock)+
    '<h3>'+tr('Кількість|Quantity')+'</h3>'+batches+list;
  if (shipping) return editButton()+workplaces(s)+button('supplies',tr('Купити техніку й декор|Shop for equipment and décor'),'ty-wide ty-main')+
    '<h3>'+tr('Відправити на склад|Send to storage')+'</h3>'+
    (!d.movers?service(s,'movers'):'')+(inv.used(d)>=d.space?service(s,'rack'):'')+
    (list?batches+list:note(tr('У кімнаті ще немає техніки чи декору.|No equipment or décor in this room yet.')));
  const delivery=list?'<h3>'+tr('Доставити сюди|Deliver here')+'</h3>'+batches+list:
    note(tr('Склад порожній. З кімнати можна відправити сюди речі.|Storage is empty. Send items here from a room.'));
  return (!d.space?service(s,'rack'):'')+(!d.movers?service(s,'movers'):'')+delivery+
    button('supplies',tr('Купити на склад|Shop for storage'),'ty-wide')+(d.space?service(s,'rack'):'');
}

function inventory(s,key,ui) {
  if (key==='moving') return [tr('Редагувати кімнату|Edit room'),service(s,'movers')+
    note(tr('Вантажники потрібні для перестановки, переїзду й роботи зі складом. Перестановка за одне збереження|Movers handle rearrangements, relocations and storage deliveries. Per saved rearrangement')+' '+amount(0,inv.refit))];
  const d=s.depot,c=s.company;
  const tabs=Object.entries(inventoryTabs).map(([id,name])=>choose(id,name,key===id)).join('');
  const floors=c.active<0 || c.sites[c.active].floors===1?'':button('floorDown','‹','',!c.floor?'disabled':'')+
    button('floorUp','›','',c.floor===c.sites[c.active].floors-1?'disabled':'');
  const heading=key==='addresses'?'':'<div class="ty-summary ty-address"><div class="ty-line"><strong>'+address(s)+'</strong>'+floors+'</div>'+
    '<small>'+roomCounts(s)+'</small>'+
    '<div>'+((key==='supplies'&&!ui.stock)?'':icon('depot')+' '+tr('Склад|Storage')+' · '+inv.used(d)+' / '+d.space)+
    (key==='supplies'?' '+amount(2,c.science):'')+'</div></div>';
  const back=c.active>=0 && key!=='addresses'?button('manage',icon('back')+tr('Керувати поверхом|Manage floor'),'ty-back-floor'):'';
  return [tr('Майно|Inventory'),'<div class="ty-options ty-pages">'+tabs+'</div>'+back+heading+
    (key==='addresses'?addresses(s,ui):cargo(s,key,ui))];
}
