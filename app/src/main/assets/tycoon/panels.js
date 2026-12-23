import {tr,shops,places,staff,seats,genres,themes,sizes,gameName} from './catalog.js';
import {chapters} from './story.js';
import {offer,level,trainPrice,mail,briefs,trend,sizeOpen,variety,tickPower,awards} from './model.js';
import * as inv from './inventory.js';
import * as business from './company.js';
import {button,icon} from './markup.js';

export const coins = price => icon('coin')+price.toLocaleString();
export function thumb(sheet,index) {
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
function team(s) {
  const count=(s.team+1)+'/'+inv.studio(s).desks;
  const info=tr('Місця|Seats')+' '+count+' · '+tr('Прогрес за 2 с|Work per 2s')+' +'+tickPower(s);
  const branches=business.unlocked(s) && !s.report?button('company',overview(s,business.totals(s))+icon('next'),'ty-wide')+
    '<h3>'+tr('Перша команда|Founding team')+'</h3>':'';
  const fit=s.line<0 && !s.report && s.software && s.team+1<seats[s.office] && inv.studio(s).pc.length<=s.team+1 ?
    workplaces(s)+button('fixtures',tr('Майно й склад|Inventory and storage'),'ty-wide'):'';
  return branches + note(info) + fit + staff.map(([name,role,bonus],i)=>{
    const title=tr(name)+' · '+tr(role);
    const image=thumb('cast',i);
    const value=[0,1,4,12,1,20][i]*Math.max(1,level(s,i));
    const stat=i ? '+'+value+' '+tr(bonus).toLowerCase() : tr(bonus);
    if (i>s.team) return product(s,'team',i,title,image,stat);
    const rank=i?' · '+tr('Рівень|Level')+' '+level(s,i):'';
    const train=i && level(s,i)<3 ? button('train-'+i,tr('Навчити|Train')+' '+coins(trainPrice(s,i)),'ty-train',s.coins<trainPrice(s,i)||s.line>=0||s.report?'disabled':'') : '';
    return item(title,stat+rank,image,owned,train);
  }).join('') + (s.team+1===seats[s.office] && s.office<3 ? button('office',tr('Переглянути офіси|Browse offices'),'ty-wide') : '');
}

function post(s) {
  const total=mail(s);
  const bank=note(tr('Продажі за час відсутності|Royalties')+' · '+total+'<br>'+
    tr('За кожну перемогу в каталозі студія одразу отримує 15 монет.|Each win in the game library adds 15 coins directly to your studio.'))+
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
    if (key==='manage') return [siteTitle(s.company),management(s,ui)];
    if (key==='markets') return [tr('Ринки|Markets'),markets(s)];
    if (Object.hasOwn(pages,key)) return [tr('Компанія|Company'),company(s,key,ui)];
  }
  switch (key) {
    case 'project':return [tr('Нова гра|New game'),project(s,draft)];
    case 'team':return [tr('Команда|Team'),team(s)];
    case 'post':return [tr(places.post),post(s)];
    case 'journal':return [tr('Щоденник|Journal'),journal(s)];
    default:return [tr(places[key]),shop(s,key)];
  }
}

const pages={company:'Офіси|Offices',market:'Купити|Buy',lab:'Наука|Research',deals:'Контракти|Contracts'};
const resourceIcons=['coin','fans','science'];
const amount=(i,n)=>icon(resourceIcons[i])+compact(n);
export const compact=n=>n<100000?n.toLocaleString():Intl.NumberFormat(document.documentElement.lang,{notation:'compact',maximumFractionDigits:1}).format(n);
export const metrics=(values,live=false)=>'<span class="ty-metrics"'+(live?' data-income':'')+'>'+
  values.map((n,i)=>'<span aria-label="'+tr(business.resources[i])+'">'+icon(resourceIcons[i])+'<span>'+compact(n)+'</span></span>').join('')+'</span>';
export const flow=rate=>metrics(rate)+' '+tr('/ хв|/ min');
export const siteTitle=(c,i=c.active)=>tr(business.buildings[c.sites[i].type].name)+' №'+(i+1);
export const payout=()=>button('payout',tr('Зібрати з усіх|Collect all')+metrics([0,0,0],true),'ty-payout');
export const overview=(s,stats)=>tr('Офіси|Offices')+' · '+(1+s.company.sites.length)+' &nbsp; '+icon('team')+compact(stats.people)+' / '+compact(stats.seats);
const choose=(action,name,current,ready=false)=>button(action,tr(name),ready?'ty-reward':'','aria-pressed="'+current+'"');
export const choices=(action,names,selected)=>'<div class="ty-options">'+names.map((name,i)=>choose(action+'-'+i,name,i===selected)).join('')+'</div>';
function purchase(action,name,price,funds) {
  return button(action,amount(0,price),'ty-buy','aria-label="'+name+' · '+price+'" '+(funds<price?'disabled':''));
}
function offices(s,ui) {
  const c=s.company,stats=business.totals(s);
  const count=c.sites.length;
  const last=Math.max(0,Math.ceil(count/5)-1);
  const header='<div class="ty-summary"><strong>'+overview(s,stats)+'</strong>'+
    (count?'<div>'+flow(stats.rate)+'</div>'+payout()+'<small>'+tr('З усіх філій · до 24 год за час відсутності|All branches · up to 24 hours away')+'</small>':
      '<p>'+tr('Відкрий філію й найми фахівців. Вони працюватимуть і за твоєї відсутності.|Open a branch and hire specialists. They work while you’re away.')+'</p>')+
    '</div><div class="ty-expansion">'+button('market',icon('company')+tr('Купити офіс|Buy office'),'ty-main')+
    button('markets',icon('city')+tr('Ринки|Markets'))+'</div>';
  const hub=item(tr(shops.office[3][0]),tr('Головна студія · 6/6|Main studio · 6/6'),thumb('rooms',3),
    button('room',tr('Увійти|Visit'),'ty-buy'));
  const list=c.sites.slice(ui.page*5,ui.page*5+5).map((o,j)=>{
    const i=ui.page*5+j;
    const label=siteTitle(c,i);
    return '<button data-act="visit-'+i+'" class="ty-site">'+icon('company')+
      '<span><strong>'+label+'</strong><small>'+tr('Місця|Seats')+' '+business.people(o)+'/'+business.capacity(o)+
      ' · '+tr('Поверхи|Floors')+' '+o.floors+'</small><small>'+flow(business.rates(s,o))+'</small></span>'+icon('next')+'</button>';
  }).join('');
  const pager=last?'<div class="ty-line">'+button('page-'+(ui.page-1),icon('back'),'',
    ui.page?'':'disabled')+(ui.page+1)+' / '+(last+1)+button('page-'+(ui.page+1),icon('next'),'',
    ui.page===last?'disabled':'')+'</div>':'';
  return header+'<h3>'+tr('Мої офіси|My offices')+'</h3>'+list+pager+hub+
    button('team',icon('team')+tr('Перша команда|Founding team'),'ty-wide');
}
function market(s) {
  return note(tr('Продається порожній поверх. Купи робочі місця, постав комп’ютери й найми команду.|Buy an empty floor. Purchase workstations, install computers and hire your team.'))+
    business.buildings.map(({name},i)=>{
      const price=business.officePrice(s.company,i);
      const desc=business.perFloor(i)+' '+tr('столів максимум|desks per floor max')+'<br>'+tr(business.resources[i])+' +50%';
      return item(tr(name),desc,'<span class="ty-window ty-window-'+i+'"></span>',purchase('acquire-'+i,tr(name),price,s.coins),
        price>s.coins?small(tr('Бракує монет|Coins needed')+' · '+compact(price-s.coins)):'');
    }).join('')+button('project',icon('project')+tr('Розробити гру|Make a game'),'ty-wide');
}
function markets(s) {
  const staff=business.totals(s).people;
  return note(icon('team')+compact(staff)+' · '+amount(1,s.fans)+'<br>'+
    tr('Відкривай ринки збуту й підвищуй їхній рівень. Витрачаєш монети й підтримку фанів. Множник діє на нові релізи жанру, бонус — на всі філії.|Open markets and upgrade them. Spend coins and fan support. The multiplier applies to new releases in that genre. The bonus applies to all branches.'))+
    business.markets.map((_,i)=>{
      const {name,level,people,fans,price,next,bonus,ready}=business.marketOffer(s,i,staff);
      const desc=tr(genres[i])+' ×'+next+'<br>'+tr(business.resources[i%3])+' +'+bonus+'%';
      return item(tr(name)+' · '+tr('Рів. |Lv. ')+(level+1),desc,icon('city'),
        button('distribute-'+i,amount(0,price)+' '+amount(1,fans),'ty-buy ty-bill',ready?'':'disabled'),staff<people?small(tr('Команда|Staff')+' · '+compact(people)):'');
    }).join('')+button('company',tr('До компанії|Back to company'),'ty-wide');
}
function lab(s) {
  const c=s.company;
  const bonuses=['+20% монет від офісів|+20% branch income','+25% фанів від офісів|+25% branch fans',
    '+25% продажів ігор і +10% науки|+25% game sales and +10% research'];
  return note(amount(2,c.science)+' · '+tr('Наймай дослідників і забирай бали з доходом філій. Кожен рівень діє в усій компанії.|Hire researchers and collect points with branch income. Each level benefits the whole company.'))+
    business.technologies.map((name,i)=>{
      const price=business.techPrice(c,i);
      return item(tr(name)+' · '+c.tech[i],tr(bonuses[i]),icon(['hardware','fans','software'][i]),
        button('research-'+i,amount(2,price),'ty-buy',c.science>=price?'':'disabled'));
    }).join('')+note(tr('Бонус від фанів до доходу офісів|Fan bonus to branch income')+' +'+business.audienceBonus(s.fans)+'%<br>'+
      tr('Бонус компанії до продажів ігор|Company bonus to game sales')+' +'+business.releaseBonus(s)+'%');
}
function deals(s) {
  return '<h3>'+tr('Раунд|Round')+' '+(s.company.round+1)+'</h3>'+
    note(tr('Забери одну нагороду. Після цього всі три контракти зміняться, а відлік почнеться знову.|Claim one reward. All three contracts will change and progress will start over.'))+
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
  return '<div class="ty-options ty-pages">'+tabs+'</div>'+({company:offices,market,lab,deals})[key](s,ui);
}

function management(s,ui) {
  const c=s.company,o=c.sites[c.active],free=business.freeSeats(o);
  const working=business.working(o),staff=business.people(o);
  const summary='<div class="ty-summary"><strong>'+tr('Працюють|Working')+' '+working+' / '+staff+
    '</strong><div>'+flow(business.rates(s,o))+'</div><small>'+tr('Поверх|Floor')+' '+(c.floor+1)+' · '+roomCounts(s)+'</small></div>';
  const focus='<h3>'+tr('Пріоритет · +50%|Focus · +50%')+'</h3>'+
    '<p class="ty-fee">'+tr('Зміна за підтримку фанів|Change with fan support')+' '+amount(1,business.focusPrice(o))+' / '+amount(1,s.fans)+'</p>'+
    '<div class="ty-options">'+business.resources.map((label,i)=>button('focus-'+i,tr(label),'','aria-pressed="'+(o.focus===i)+'" '+
      (o.focus!==i && s.fans<business.focusPrice(o)?'disabled':''))).join('')+'</div>';
  const expansion=item(tr('Новий поверх|New floor'),'+'+business.perFloor(o.type)+' '+tr('місць під столи|desk spaces'),icon('company'),
    purchase('expand',tr('Новий поверх|New floor'),business.floorPrice(o),s.coins));
  const setup='<h3>'+tr('Робочі місця|Workstations')+'</h3>'+choices('batch',['×1','×5','Макс.|Max'],ui.batch)+
    workplaces(s,[1,5,30][ui.batch])+button('fixtures',icon('depot')+tr('Техніка й склад|Equipment and storage'),'ty-wide');
  const hire=free?
    business.roles.map(({name,sprite},i)=>{
      const n=Math.min([1,5,free][ui.batch],free);
      const price=business.hirePrice(o,i,n);
      const crew=o.crew.slice();
      crew[i]+=n;
      const before=business.rates(s,o);
      const gain=business.rates(s,{...o,crew}).map((value,k)=>value-before[k]);
      return item(tr(name)+' · '+o.crew[i],'+'+flow(gain),thumb('cast',sprite),
        button('hire-'+i,'+'+n+'<br>'+amount(0,price),'ty-buy','aria-label="'+tr(name)+' +'+n+' · '+price+'" '+(s.coins<price?'disabled':'')));
    }).join('') : note(tr('Для найму потрібен вільний стіл із комп’ютером. Без ПК працівник чекає.|Hiring needs a free desk with a computer. Staff without a computer wait.'));
  return summary+setup+'<h3>'+tr('Найм|Recruitment')+'</h3>'+hire+focus+
    '<h3>'+tr('Розвиток|Expansion')+'</h3>'+expansion+
    item(tr('Мережа|Network')+' · '+o.gear,tr('+15% до всіх показників філії|+15% to all branch outputs'),icon('hardware'),
      purchase('upgrade',tr('Мережа|Network'),business.gearPrice(o),s.coins))+
    button('company',icon('company')+tr('Усі офіси|All offices'),'ty-wide');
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
  return button(action+'-'+sku+'-'+n,label+' '+price,'ty-buy ty-bill',q.ok?'':'disabled');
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
    item(tr(name),i===s.office?tr('Головна студія|Main studio'):tr('Моя кімната|My room'),thumb('rooms',i),
      button('studio-'+i,tr('Вибрати|Select'),'ty-buy'))).join('');
  const sites=c.sites.slice(ui.page*5,ui.page*5+5).map((o,j)=>{
    const i=ui.page*5+j;
    return item(siteTitle(c,i),tr('Поверхи|Floors')+' · '+o.floors,icon('company'),
      button('destination-'+i,tr('Вибрати|Select'),'ty-buy'));
  }).join('');
  const last=Math.ceil(c.sites.length/5)-1;
  const pager=last>0?'<div class="ty-line">'+button('addrPage-'+(ui.page-1),icon('back'),'',ui.page?'':'disabled')+
    (ui.page+1)+' / '+(last+1)+button('addrPage-'+(ui.page+1),icon('next'),'',ui.page===last?'disabled':'')+'</div>':'';
  return note(tr('Вибери адресу. Відправ речі на склад, потім зміни адресу й замов доставку.|Choose an address. Send items to storage, then switch locations and order delivery.'))+
    home+sites+pager;
}
function cargo(s,key,ui) {
  const d=s.depot,{room,limit}=inv.location(s);
  const buying=key==='supplies',shipping=key==='fixtures';
  const action=buying?(ui.stock?'stock':'install'):shipping?'send':'take';
  const info=[
    'Базовий ПК|Basic computer','+15% до виробітку|+15% output','+30% до виробітку|+30% output','+45% до виробітку|+45% output',
    'Студія +3 до оцінки · філія +5% науки|Studio +3 rating · branch +5% research',
    'Студія +10% продажів · філія +5% монет|Studio +10% sales · branch +5% coins',
    'Студія +20% фанів · філія +5% фанів|Studio +20% fans · branch +5% fans'
  ];
  const list=inv.goods.map(sku=>{
    if (buying && sku>=8) return '';
    const here=inv.here(s,sku),count=shipping?here:d.stock[sku];
    if (!buying && !count) return '';
    const space=action==='send'||action==='stock'?d.space-inv.used(d):inv.roomSpace(room,limit,sku);
    const n=Math.max(1,Math.min([1,5,30][ui.lot],space,buying?30:count));
    const q=inv.quote(s,action,sku,n);
    const name=tr(inv.product(sku)[0])+(!buying?' ×'+count:'');
    const desc=buying?tr(sku?info[sku-1]:'Стіл без техніки|Desk without a computer'):tr('Тут|Here')+' '+here+' · '+tr('Склад|Storage')+' '+d.stock[sku];
    const verb=buying?'Купити|Buy':shipping?'На склад|Store':'Сюди|Deliver';
    return item(name,desc,thumb('props',sku),bill(s,action,tr(verb)+' ×'+n,sku,n),q.reason?small(tr(q.reason)):'');
  }).join('');
  const batches=choices('lot',['×1','×5','Макс.|Max'],ui.lot);
  if (buying) return choices('stockMode',['У кімнату|To room','На склад|To storage'],ui.stock)+'<h3>'+
    tr('Кількість|Quantity')+'</h3>'+batches+list;
  if (shipping) return workplaces(s)+button('supplies',tr('Купити техніку й декор|Shop for equipment and décor'),'ty-wide ty-main')+
    '<h3>'+tr('Відправити на склад|Send to storage')+'</h3>'+
    (!d.movers?service(s,'movers'):'')+(inv.used(d)>=d.space?service(s,'rack'):'')+
    (list?batches+list:note(tr('У кімнаті ще немає техніки чи декору.|No equipment or décor in this room yet.')));
  return service(s,'rack')+service(s,'movers')+'<h3>'+tr('Доставка за вибраною адресою|Deliver to this address')+'</h3>'+
    (list?batches+list:note(tr('Склад порожній. У «Купити» вибери «На склад» або забери предмет із кімнати.|Storage is empty. Select Shop → To storage or send an item from a room.')))+
    button('supplies',tr('До крамниці|Go to shop'),'ty-wide');
}

function inventory(s,key,ui) {
  if (key==='moving') return [tr('Переїзд|Moving'),service(s,'movers')+
    note(tr('Вантажники потрібні для перестановки, переїзду й роботи зі складом. Перестановка за одне збереження|Movers handle rearrangements, relocations and storage deliveries. Per saved rearrangement')+' '+amount(0,inv.refit))];
  const d=s.depot,c=s.company;
  const {room,limit}=inv.location(s);
  const collection=inv.specials.filter(id=>inv.displayed(s,id)).length;
  const total=room.desks+room.pc.length+inv.decorCount(room)+collection;
  const cap=limit.desks*2+limit.decor+inv.specials.length;
  const tabs=Object.entries(inventoryTabs).map(([id,name])=>choose(id,name,key===id)).join('');
  const floors=c.active<0 || c.sites[c.active].floors===1?'':button('floorDown','‹','',!c.floor?'disabled':'')+
    button('floorUp','›','',c.floor===c.sites[c.active].floors-1?'disabled':'');
  return [tr('Майно|Inventory'),'<div class="ty-options ty-pages">'+tabs+'</div>'+
    '<div class="ty-summary ty-address"><div class="ty-line"><strong>'+address(s)+'</strong>'+floors+'</div><small>'+roomCounts(s)+'</small>'+
    '<small>'+tr('Колекція|Collection')+' '+collection+'/4 · '+tr('Усього предметів|Total items')+' '+total+'/'+cap+'</small>'+
    '<div>'+icon('depot')+' '+inv.used(d)+' / '+d.space+' &nbsp; '+amount(2,c.science)+'</div></div>'+
    (key==='addresses'?addresses(s,ui):cargo(s,key,ui))];
}
